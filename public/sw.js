// Push only. No fetch handler and no caching: the app is always live and API responses are private.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* plain text payload */ }
  const title = typeof d.title === "string" && d.title ? d.title.slice(0, 120) : "tasky";
  const body = typeof d.body === "string" ? d.body.slice(0, 240) : "";
  // Only same-site paths: a payload can never send a tap to another origin. Browsers read a backslash as a slash, so "/\evil.test" is refused too.
  const url = typeof d.url === "string" && /^\/(?![\/\\])/.test(d.url) ? d.url : "/notifications";
  // Open windows refresh their list and badge on this message, so a push shows up without waiting for the next poll.
  const tell = self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => {
    for (const c of all) { try { c.postMessage({ type: "tasky:push" }); } catch { /* window closed meanwhile */ } }
  }).catch(() => {});
  e.waitUntil(Promise.all([self.registration.showNotification(title, { body, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", data: { url } }), tell]));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data && e.notification.data.url ? e.notification.data.url : "/notifications";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); if ("navigate" in c) await c.navigate(url); return; }
    }
    await self.clients.openWindow(url);
  })());
});
