// PG Mate Service Worker (v5 - Background Push Notifications + No-Stale-HTML Fetch)
const CACHE_NAME = 'pg-mate-v5';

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

  const fetchPromise =
    event.request.mode === 'navigate'
      ? fetch(event.request, { cache: 'no-store' })
      : fetch(event.request);

  event.respondWith(
    fetchPromise.catch(
      () =>
        new Response('Network unavailable. Please check your internet connection.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' }),
        })
    )
  );
});

// ─── TRUE BACKGROUND PUSH NOTIFICATIONS (WORKS WHEN SCREEN IS LOCKED / BROWSER CLOSED) ───
self.addEventListener('push', (event) => {
  let payload = {
    title: 'PG Mate Alert',
    body: 'You have a new update in PG Mate.',
    url: '/',
    icon: '/logo.png',
    badge: '/logo.png',
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        url: parsed.url || payload.url,
        icon: parsed.icon || '/logo.png',
        badge: parsed.badge || '/logo.png',
      };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      vibrate: [200, 100, 200],
      data: { url: payload.url },
      requireInteraction: false,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
