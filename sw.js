// Keeps Answer Pad working offline: try the network first, fall back to the saved copy.
// `no-cache` makes the browser check for a newer version every time instead of reusing
// a copy it fetched a few minutes ago.
const CACHE = 'answer-pad-v5';
const FILES = ['./', 'index.html', 'receive.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'extension/link.js', 'extension/crop.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
