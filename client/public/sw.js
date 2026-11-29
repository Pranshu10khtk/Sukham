/**
 * Sukham Service Worker
 * Handles Progressive Web App (PWA) lifecycle, offline/navigation resilience,
 * Web Push events, and notification interaction.
 */

const CACHE_NAME = 'sukham-pwa-v2';

// Core assets to precache for instant startup and navigation resilience
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
];

// Install event - precache core shell assets and activate immediately
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn('[Sukham SW] Precache warning:', err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - claim all open clients and purge older caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      }),
    ])
  );
});

// Fetch event listener - handle navigation fallback and asset caching
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Never intercept or cache API requests or external backend endpoints
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  // 1. Navigation requests (PWA desktop launch, direct URL access, refresh)
  // Network-First with cached index.html fallback to eliminate 404s
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            // Update cache with fresh index.html
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', responseClone);
            });
            return networkResponse;
          }

          // If network returned 404 or error status on a SPA route, fall back to index.html
          return caches.match('/index.html').then((cached) => cached || networkResponse);
        })
        .catch(() => {
          // If offline or network connection interrupted on desktop wake, serve cached shell
          return caches.match('/index.html');
        })
    );
    return;
  }

  // 2. Static assets (images, styles, scripts, fonts)
  // Cache-First with background revalidation (stale-while-revalidate)
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Asynchronously revalidate cache in background
        fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(request);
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
