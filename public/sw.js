// MiuLingo service worker: makes the app installable and shows a friendly page when offline.
// Pages are always fetched from the network (they are per-user); only the offline page is cached.
const CACHE = "miulingo-v2";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    return;
  }
  // The offline page's picture: serve it from the cache when the network is gone.
  if (new URL(request.url).pathname === "/icons/icon-192.png") {
    event.respondWith(fetch(request).catch(() => caches.match("/icons/icon-192.png")));
  }
});

// Study reminders.
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // An empty or unreadable push still has to show something.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Tới giờ học với Miu rồi", {
      body: message.body || "Học một chút cùng Miu nhé.",
      icon: "/icons/icon-192.png",
      tag: "nhac-hoc",
      data: { url: message.url || "/home" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/home", self.location.origin);
  if (url.origin === self.location.origin) event.waitUntil(self.clients.openWindow(url.href));
});
