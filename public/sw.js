const notificationIcon = "https://res.cloudinary.com/pjszdkk9/image/upload/v1796983870/a1liquidation/storefront/logo.jpg";

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const { title, body, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: notificationIcon,
      badge: notificationIcon,
      data: { url },
      requireInteraction: true,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/admin";
  event.waitUntil(clients.openWindow(url));
});
