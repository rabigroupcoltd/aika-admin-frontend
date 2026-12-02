/* Aiko Admin — web push service worker.
 *
 * The backend sends data-only FCM messages ({ title, body, link, tag, ... }).
 * When a dashboard tab has focus the socket already showed the alert in the
 * page, so we stay quiet; otherwise we show a desktop notification.
 * Deliberately has no Firebase import: FCM delivers through the standard Push
 * API, and the page uses this registration to get its FCM token.
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = {};
  }
  const data = payload.data || {};
  const fallback = payload.notification || {};

  const title = data.title || fallback.title || 'Aiko Admin';
  const options = {
    body: data.body || fallback.body || '',
    tag: data.tag || data.id || undefined,
    renotify: Boolean(data.tag),
    icon: '/logo-mark.png',
    badge: '/logo-mark.png',
    timestamp: data.at ? Date.parse(data.at) : Date.now(),
    data: { link: data.link || '/' },
  };

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      // Only stay quiet when the admin is actually using the dashboard. A window
      // left open behind another app still reports "visible", so check focus.
      const inUse = windows.some((client) => client.focused);
      if (inUse) return undefined;
      return self.registration.showNotification(title, options);
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        existing.postMessage({ type: 'aiko-admin:open', link });
        return existing.focus();
      }
      return self.clients.openWindow(link);
    }),
  );
});
