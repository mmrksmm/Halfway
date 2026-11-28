// Prepares speech audio ahead of time so a tap plays instantly.
// One synthesis runs at a time (the voice model is single-threaded); a phrase
// the person actually tapped jumps ahead of background preparation.
// An optional store ({ load(text), save(text, audio) }) keeps audio between
// visits, so common phrases are instant from the first tap next time.

export function createAudioCache({ synthesize, limit = 12, store = null }) {
  const ready = new Map(); // text -> audio, oldest first
  const pending = new Map(); // text -> promise
  const queue = []; // jobs waiting to run
  let running = false;
  // Paused while the language model is thinking: both compete for the CPU.
  // A phrase the person tapped is still spoken right away.
  let paused = false;

  function remember(text, audio) {
    ready.delete(text);
    ready.set(text, audio);
    while (ready.size > limit) ready.delete(ready.keys().next().value);
  }

  async function pump() {
    if (running) return;
    running = true;
    while (queue.length) {
      if (paused && !queue[0].urgent) break;
      const job = queue.shift();
      try {
        const audio = await synthesize(job.text);
        remember(job.text, audio);
        if (store) Promise.resolve().then(() => store.save(job.text, audio)).catch(() => {});
        job.resolve(audio);
      } catch (e) {
        job.reject(e);
      } finally {
        pending.delete(job.text);
      }
    }
    running = false;
  }

  function request(text, urgent) {
    if (ready.has(text)) {
      const audio = ready.get(text);
      remember(text, audio);
      return Promise.resolve(audio);
    }
    if (pending.has(text)) {
      if (urgent) {
        const i = queue.findIndex((j) => j.text === text);
        if (i >= 0) {
          queue[i].urgent = true;
          if (i > 0) queue.unshift(...queue.splice(i, 1));
        }
      }
      return pending.get(text);
    }
    if (store) {
      const promise = Promise.resolve()
        .then(() => store.load(text))
        .catch(() => null)
        .then((saved) => {
          pending.delete(text);
          if (saved) {
            remember(text, saved);
            return saved;
          }
          return enqueue(text, urgent);
        });
      pending.set(text, promise);
      return promise;
    }
    return enqueue(text, urgent);
  }

  function enqueue(text, urgent) {
    let job;
    const promise = new Promise((resolve, reject) => {
      job = { text, resolve, reject, urgent };
    });
    if (urgent) queue.unshift(job);
    else queue.push(job);
    pending.set(text, promise);
    pump();
    return promise;
  }

  // Background work only matters for what is on screen now: drop queued
  // background jobs that the new list no longer contains.
  function prepare(texts) {
    const wanted = new Set(texts);
    for (let i = queue.length - 1; i >= 0; i--) {
      const job = queue[i];
      if (!job.urgent && !wanted.has(job.text)) {
        queue.splice(i, 1);
        pending.delete(job.text);
        job.reject(new Error('No longer needed'));
      }
    }
    return Promise.all(texts.map((t) => request(t, false).catch(() => null))).then(() => undefined);
  }

  return {
    get: (text) => request(text, true),
    prepare,
    has: (text) => ready.has(text),
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
      pump();
    },
    clear: () => ready.clear(),
  };
}
