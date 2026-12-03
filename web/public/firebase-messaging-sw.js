// PG Mate — Firebase Cloud Messaging Background Service Worker
self.addEventListener('push', (event) => {
  let payload = {
    title: 'PG Mate Notification',
    body: 'You have a new update from your PG residence.',
  };

  try {
    if (event.data) {
      const data = event.data.json();
      payload = {
        title: data.notification?.title || data.title || payload.title,
        body: data.notification?.body || data.body || payload.body,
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
      icon: '/logo.png',
      badge: '/logo.png',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/student/dashboard');
    })
  );
});
