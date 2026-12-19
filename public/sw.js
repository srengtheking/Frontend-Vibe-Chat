self.addEventListener('push', (event) => {
  if (!event.data) return;
  const { title, body, tag, url, icon } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, icon, tag, data: { url } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = new URL(event.notification.data.url, self.location.origin);
      if (url.origin !== self.location.origin) return;
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const tab = tabs.find((c) => new URL(c.url).origin === url.origin);
      if (tab) {
        await tab.focus();
        return tab.navigate(url.href);
      }
      return self.clients.openWindow(url.href);
    })(),
  );
});
