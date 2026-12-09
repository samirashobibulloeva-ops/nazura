// Nazura çevrimdışı desteği: sayfa önce internetten alınır (güncel sürüm), internet yoksa son kayıtlı kopya açılır.
// Veriler bu dosyada değil, tarayıcının kendi kaydında (localStorage) durur; güncelleme verilere dokunmaz.
const CACHE = "nazura-v2";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./manifest.webmanifest", "./icon-192.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  // Sunucu (Supabase) isteklerine dokunulmaz
  if (u.hostname.endsWith("supabase.co")) return;
  if (u.pathname.endsWith("version.json")) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res.ok && (u.origin === location.origin || /cdnjs|fonts\.(googleapis|gstatic)/.test(u.hostname))) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(r, copy));
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || (r.mode === "navigate" ? caches.match("./") : Response.error()))),
  );
});

// Personel telefonuna gelen bildirim (sipariş hazır, garson çağırıyor)
self.addEventListener("push", e => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (x) {
    d = { title: "Nazura", body: e.data ? e.data.text() : "" };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || "Nazura", {
      body: d.body || "",
      tag: d.tag || undefined,
      renotify: !!d.tag,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      vibrate: [200, 100, 200, 100, 200],
      requireInteraction: true,
    }),
  );
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      const c = list.find(w => w.url.startsWith(self.registration.scope));
      return c ? c.focus() : self.clients.openWindow(self.registration.scope);
    }),
  );
});
