// Service worker de la PWA. Precarga los ficheros de la app en la instalación
// y después sirve SÓLO desde la caché: si algo no está precargado responde 503
// en lugar de salir a la red. Es la misma garantía que la CSP `connect-src
// 'none'` de la extensión, aplicada a la modalidad web.

const CACHE = 'rootcause-chromeos-inspector-__VERSION__';
const ASSETS = __ASSETS__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then((hit) => hit ?? caches.match('./index.html'))
      .then((hit) => hit ?? new Response('offline-only-build', {
        status: 503,
        headers: { 'content-type': 'text/plain;charset=utf-8' },
      })),
  );
});
