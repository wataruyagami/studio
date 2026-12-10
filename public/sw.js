const CACHE_NAME = 'sentinel-v2';
const STATIC_ASSETS = [
  '/logo.png',
  '/favicon.ico',
];

const isLocalDev = () =>
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  self.location.hostname === '[::1]';

self.addEventListener('install', (event) => {
  event.waitUntil(
    isLocalDev()
      ? Promise.resolve()
      : caches.open(CACHE_NAME).then((cache) =>
          cache.addAll(STATIC_ASSETS).catch((err) => {
            console.warn('SW install caching error:', err);
          })
        )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => isLocalDev() || key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Never intercept in local dev or non-GET requests
  if (isLocalDev() || event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // NEVER intercept Next.js runtime/chunks/HMR, service worker itself, or API routes.
  // Caching /_next/ chunks causes stale module factory errors after rebuilds/deployments.
  if (
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/api/') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Only cache immutable static branding/media assets (images & fonts)
  const isCacheableStaticAsset = /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (!isCacheableStaticAsset) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
