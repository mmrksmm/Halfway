import { test, assert } from './harness.js';
import { createAudioCache } from '../src/voice/cache.js';

// A fake synthesizer whose calls we can resolve by hand, in any order.
function fakeSynth() {
  const calls = [];
  const synthesize = (text) =>
    new Promise((resolve, reject) => calls.push({ text, resolve: () => resolve(`audio:${text}`), reject }));
  return { calls, synthesize };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('audio cache: the same text requested twice is synthesized once', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  const a = cache.get('Hello.');
  const b = cache.get('Hello.');
  await tick();
  assert.equal(f.calls.length, 1);
  f.calls[0].resolve();
  assert.equal(await a, 'audio:Hello.');
  assert.equal(await b, 'audio:Hello.');
  assert.equal(await cache.get('Hello.'), 'audio:Hello.');
  assert.equal(f.calls.length, 1, 'served from cache afterwards');
});

test('audio cache: synthesizes one text at a time', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  cache.prepare(['One.', 'Two.']);
  await tick();
  assert.equal(f.calls.length, 1, 'second waits for the first');
  f.calls[0].resolve();
  await tick();
  await tick();
  assert.equal(f.calls.length, 2);
});

test('audio cache: a tapped phrase jumps ahead of background preparation', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  cache.prepare(['A.', 'B.', 'C.']);
  await tick();
  const tapped = cache.get('Now!');
  f.calls[0].resolve();
  await tick();
  await tick();
  assert.equal(f.calls[1].text, 'Now!');
  f.calls[1].resolve();
  assert.equal(await tapped, 'audio:Now!');
});

test('audio cache: a new preparation drops queued phrases that are no longer on screen', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  cache.prepare(['Old 1.', 'Old 2.', 'Old 3.']);
  await tick();
  cache.prepare(['New 1.', 'New 2.']);
  f.calls[0].resolve(); // Old 1 was already running, it finishes
  await tick();
  await tick();
  assert.equal(f.calls[1].text, 'New 1.', 'Old 2 and Old 3 were dropped');
  f.calls[1].resolve();
  await tick();
  await tick();
  assert.equal(f.calls[2].text, 'New 2.');
  assert.equal(f.calls.length, 3);
});

test('audio cache: a tapped phrase is never dropped by a later preparation', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  cache.prepare(['Busy.']);
  await tick();
  const tapped = cache.get('Tapped.');
  cache.prepare(['Other.']);
  f.calls[0].resolve();
  await tick();
  await tick();
  assert.equal(f.calls[1].text, 'Tapped.');
  f.calls[1].resolve();
  assert.equal(await tapped, 'audio:Tapped.');
});

test('audio cache: a failed synthesis is not cached and can be retried', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  const first = cache.get('Oops.');
  await tick();
  f.calls[0].reject(new Error('boom'));
  let failed = false;
  try { await first; } catch { failed = true; }
  assert.ok(failed, 'first call rejects');
  const second = cache.get('Oops.');
  await tick();
  assert.equal(f.calls.length, 2, 'retried');
  f.calls[1].resolve();
  assert.equal(await second, 'audio:Oops.');
});

test('audio cache: prepare never rejects, even when synthesis fails', async () => {
  const cache = createAudioCache({ synthesize: () => Promise.reject(new Error('no model')) });
  await cache.prepare(['X.', 'Y.']);
  assert.ok(true);
});

test('audio cache: keeps only the most recent entries', async () => {
  let n = 0;
  const cache = createAudioCache({ synthesize: async (t) => { n++; return t; }, limit: 2 });
  await cache.get('a');
  await cache.get('b');
  await cache.get('c');
  assert.equal(n, 3);
  await cache.get('c');
  assert.equal(n, 3, 'c still cached');
  await cache.get('a');
  assert.equal(n, 4, 'a was evicted');
});

test('audio cache: while paused, background preparation waits but a tapped phrase still runs', async () => {
  const f = fakeSynth();
  const cache = createAudioCache({ synthesize: f.synthesize });
  cache.pause();
  cache.prepare(['Later.']);
  await tick();
  assert.equal(f.calls.length, 0, 'background work waits');
  const tapped = cache.get('Now.');
  await tick();
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].text, 'Now.');
  f.calls[0].resolve();
  assert.equal(await tapped, 'audio:Now.');
  await tick();
  assert.equal(f.calls.length, 1, 'still waiting after the tap');
  cache.resume();
  await tick();
  assert.equal(f.calls[1].text, 'Later.');
});

function fakeStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    load: async (text) => data.get(text) ?? null,
    save: async (text, audio) => { data.set(text, audio); },
  };
}

test('audio cache: uses audio saved on an earlier visit instead of synthesizing', async () => {
  let n = 0;
  const store = fakeStore({ 'Yes.': 'saved:Yes.' });
  const cache = createAudioCache({ synthesize: async (t) => { n++; return t; }, store });
  assert.equal(await cache.get('Yes.'), 'saved:Yes.');
  assert.equal(n, 0);
  assert.ok(cache.has('Yes.'), 'kept in memory too');
});

test('audio cache: saves newly synthesized audio for the next visit', async () => {
  const store = fakeStore();
  const cache = createAudioCache({ synthesize: async (t) => `audio:${t}`, store });
  await cache.get('Hi Anna.');
  await tick();
  assert.equal(store.data.get('Hi Anna.'), 'audio:Hi Anna.');
});

test('audio cache: a broken store never stops speech', async () => {
  const store = { load: () => Promise.reject(new Error('quota')), save: () => Promise.reject(new Error('quota')) };
  const cache = createAudioCache({ synthesize: async (t) => `audio:${t}`, store });
  assert.equal(await cache.get('Help.'), 'audio:Help.');
  await cache.prepare(['Other.']);
  assert.ok(cache.has('Other.'));
});

test('audio cache: clear forgets everything', async () => {
  let n = 0;
  const cache = createAudioCache({ synthesize: async (t) => { n++; return t; } });
  await cache.get('a');
  cache.clear();
  await cache.get('a');
  assert.equal(n, 2);
});
