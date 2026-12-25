// Πάντα η τελευταία έκδοση όταν υπάρχει σύνδεση, και τα κουπόνια ανοίγουν και χωρίς ίντερνετ.
const CACHE = 'stromeno-app';
const SHELL = ['./', 'style.css', 'js/app.js', 'js/data.js', 'js/time.js', 'js/coupons.js', 'js/stage.js', '../fonts/commissioner-greek.woff2', '../fonts/commissioner-latin.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request.url, { cache: 'no-cache' });
      if (response.ok) e.waitUntil(cache.put(request.url, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(request.url, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});
