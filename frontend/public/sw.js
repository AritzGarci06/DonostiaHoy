const CACHE_NAME = "donostiahoy-shell-v3";
const SCOPE = self.registration.scope;
const urlEnScope = (ruta) => new URL(ruta, SCOPE).toString();
const SHELL = ["", "index.html", "manifest.json", "favicon.svg"].map(urlEnScope);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves
          .filter((clave) => clave.startsWith("donostiahoy-shell-") && clave !== CACHE_NAME)
          .map((clave) => caches.delete(clave))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/") || url.pathname.startsWith("/src/") || url.pathname.includes("/@")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(urlEnScope(""), copia));
          }
          return res;
        })
        .catch(() => caches.match(urlEnScope("")) || caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((enCache) => {
      const red = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
          }
          return res;
        })
        .catch(() => enCache);
      return enCache || red;
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("push", (event) => {
  let data = { title: "🌅 DonostiaHoy", body: "Qué hay hoy en Donostia" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {}

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: urlEnScope("favicon.svg"),
      badge: urlEnScope("favicon.svg"),
      data: { url: data.url || "" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || "", SCOPE).href;
  event.waitUntil(self.clients.openWindow(destino));
});
