// Natural voice: talks to the Kokoro worker and plays the audio it returns.

export const NATURAL_VOICES = [
  { id: 'am_michael', label: 'Michael', note: 'American, male' },
  { id: 'am_fenrir', label: 'Fenrir', note: 'American, male, deeper' },
  { id: 'am_puck', label: 'Puck', note: 'American, male, lively' },
  { id: 'bm_george', label: 'George', note: 'British, male' },
  { id: 'bm_fable', label: 'Fable', note: 'British, male, younger' },
  { id: 'af_heart', label: 'Heart', note: 'American, female' },
  { id: 'af_bella', label: 'Bella', note: 'American, female, bright' },
  { id: 'bf_emma', label: 'Emma', note: 'British, female' },
];

let worker = null;
let nextId = 1;
let loading = null;
let ready = false;
let onProgress = null;
const waiting = new Map();

function call(message, transfer) {
  if (!worker) {
    worker = new Worker(new URL('./tts-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') return onProgress?.(data.progress);
      const w = waiting.get(data.id);
      if (!w) return;
      waiting.delete(data.id);
      data.ok ? w.resolve(data) : w.reject(new Error(data.error));
    };
    worker.onerror = (e) => {
      for (const w of waiting.values()) w.reject(new Error(e.message || 'Voice worker failed'));
      waiting.clear();
    };
  }
  const id = nextId++;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker.postMessage({ ...message, id }, transfer || []);
  });
}

export function loadNaturalVoice(progress, { device = 'wasm' } = {}) {
  if (progress) onProgress = progress;
  if (!loading) {
    loading = call({ type: 'load', device }).then(() => {
      ready = true;
    });
    loading.catch(() => {
      loading = null;
    });
  }
  return loading;
}

export const naturalVoiceReady = () => ready;

export async function synthesize(text, { voice = 'am_michael', speed = 1 } = {}) {
  const { pcm, rate } = await call({ type: 'speak', text, voice, speed });
  return { pcm, rate };
}

let audioCtx = null;
let current = null;

// Call synchronously inside a tap handler so the browser allows playback later.
export function unlockAudio() {
  audioCtx ??= new AudioContext();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

export async function play({ pcm, rate }) {
  unlockAudio();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  stop();
  const buffer = audioCtx.createBuffer(1, pcm.length, rate);
  buffer.copyToChannel(pcm, 0);
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);
  current = source;
  return new Promise((resolve) => {
    source.onended = () => {
      if (current === source) current = null;
      resolve();
    };
    source.start();
  });
}

export function stop() {
  try {
    current?.stop();
  } catch {
    // already stopped
  }
  current = null;
}
