// Offline support: app files are network-first (so updates show up),
// fonts and the WebLLM library are cache-first. WebLLM caches model weights itself.
const CACHE = 'halfway-v10';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'assets/icon.svg',
  'src/app.js', 'src/profile.js', 'src/speech.js',
  'src/engine/context.js', 'src/engine/fallback.js', 'src/engine/llm.js', 'src/engine/llm-worker.js',
  'src/engine/merge.js', 'src/engine/parse.js', 'src/engine/vocab.js', 'src/engine/quality.js', 'src/engine/memory.js', 'src/engine/choice.js',
  'src/voice/cache.js', 'src/voice/natural.js', 'src/voice/tts-worker.js', 'src/voice/store.js',
];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^halfway-v\d+$/.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('index.html'))),
    );
    return;
  }

  if (CDN.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok || res.type === 'opaque') {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
