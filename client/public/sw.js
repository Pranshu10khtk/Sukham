/**
 * Sukham Service Worker
 * Handles Progressive Web App (PWA) lifecycle, Web Push events, and notification interaction.
 */

const CACHE_NAME = 'sukham-pwa-v1';

// Install event - activate service worker immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Activate event - claim all open clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    clients.claim().then(() => {
      // Clean up older caches if necessary
      return caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      });
    })
  );
});

// Web Push event listener
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = {
        title: 'Sukham Notification',
        body: event.data.text() || 'You have a mindful reminder.',
      };
    }
  } else {
    data = {
      title: 'Sukham Notification',
      body: 'You have a mindful reminder.',
    };
  }

  const title = data.title || 'Sukham Reminder';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icon-192.png',
    badge: data.badge || '/favicon-32x32.png',
    tag: data.tag || `sukham-${data.data?.taskId || Date.now()}`,
    renotify: true,
    requireInteraction: false,
    silent: false,
    vibrate: [150, 80, 150],
    data: data.data || { url: '/dashboard' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click listener
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl =
    event.notification.data && event.notification.data.url
      ? event.notification.data.url
      : '/dashboard';

  // Construct absolute target URL
  const absoluteUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If a Sukham tab is already open, focus it and navigate
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if ('navigate' in client) {
            client.navigate(absoluteUrl);
          }
          return client.focus();
        }
      }

      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow(absoluteUrl);
      }
    })
  );
});
