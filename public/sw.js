// sw.js — Service Worker real para el Dashboard Personal.
// Estrategia "stale-while-revalidate": sirve desde caché al instante (para que
// funcione offline y cargue rápido), y en segundo plano intenta traer la
// versión más reciente de la red para la próxima vez.

const CACHE_NAME = 'dashboard-personal-v1';
const PRECACHE_URLS = [
  './DashboardPersonal.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {}) // si algún recurso externo falla, el resto se sigue cacheando
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cachedResponse) => {
        const networkFetch = fetch(event.request)
          .then((networkResponse) => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          })
          .catch(() => cachedResponse); // sin conexión: nos quedamos con lo cacheado

        // Responde con lo cacheado al instante si existe; si no, espera a la red.
        return cachedResponse || networkFetch;
      })
    )
  );
});
