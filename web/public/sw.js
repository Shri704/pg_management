// PG Management Portal Service Worker
const CACHE_NAME = 'pg-manager-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests and http/https schemes
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  // Do not intercept API requests or static manifest/svg assets
  const url = event.request.url;
  if (
    url.includes('/api/') ||
    url.includes('onrender.com') ||
    url.endsWith('manifest.json') ||
    url.endsWith('.svg') ||
    url.endsWith('.png') ||
    url.endsWith('.ico')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => response)
      .catch(async () => {
        try {
          const cached = await caches.match(event.request);
          if (cached) return cached;
        } catch (_) {}
        return new Response('Network unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' }),
        });
      })
  );
});
