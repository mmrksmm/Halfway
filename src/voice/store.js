// Keeps synthesized phrases in the browser's Cache Storage between visits,
// separately for each voice and speed.

const CACHE_NAME = 'halfway-audio-1';

export function createVoiceStore(variant) {
  const key = (text) => `/__voice__/${encodeURIComponent(variant())}/${encodeURIComponent(text)}`;
  const available = () => typeof caches !== 'undefined';
  return {
    async load(text) {
      if (!available()) return null;
      const hit = await (await caches.open(CACHE_NAME)).match(key(text));
      if (!hit) return null;
      const rate = Number(hit.headers.get('x-rate')) || 24000;
      return { pcm: new Float32Array(await hit.arrayBuffer()), rate };
    },
    async save(text, { pcm, rate }) {
      if (!available()) return;
      const body = pcm.slice().buffer;
      await (await caches.open(CACHE_NAME)).put(
        key(text),
        new Response(body, { headers: { 'content-type': 'application/octet-stream', 'x-rate': String(rate) } }),
      );
    },
  };
}
