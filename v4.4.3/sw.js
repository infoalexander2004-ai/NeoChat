self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(clients.claim());
});

self.addEventListener('push', (e) => {
  const data = e.data?.json() || { title: 'NeoChat', body: 'Новое уведомление' };
  const options = {
    body: data.body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || '/' }
  };
  e.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data?.url || '/'));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((response) => {
        if (e.request.url.startsWith(self.location.origin) && e.request.method === 'GET') {
          const copy = response.clone();
          caches.open('neochat-v1').then((cache) => {
            if (e.request.url.match(/\.(html|js|css|png|jpg|svg|ico|json)$/)) {
              cache.put(e.request, copy);
            }
          });
        }
        return response;
      });
    })
  );
});
