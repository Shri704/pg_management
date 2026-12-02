// PG Mate Service Worker (v3 - Purges stale caches & never blocks CSS/JS assets)
const CACHE_NAME = 'pg-mate-v3';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  const url = event.request.url;
  // Never intercept API calls or hashed Vite static assets (CSS/JS/images)
  if (
    url.includes('/api/') ||
    url.includes('/assets/') ||
    url.includes('onrender.com') ||
    url.endsWith('manifest.json') ||
    url.endsWith('.css') ||
    url.endsWith('.js') ||
    url.endsWith('.svg') ||
    url.endsWith('.png') ||
    url.endsWith('.jpg') ||
    url.endsWith('.jpeg') ||
    url.endsWith('.webp') ||
    url.endsWith('.ico')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response('Network unavailable. Please check your internet connection.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' }),
        })
    )
  );
});
