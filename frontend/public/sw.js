const CACHE_NAME = "donostiahoy-shell-v4";
const TILES_CACHE = "donostiahoy-tiles-v1";
const SCOPE = self.registration.scope;
const urlEnScope = (ruta) => new URL(ruta, SCOPE).toString();
const SHELL = ["", "index.html", "manifest.json", "favicon.svg"].map(urlEnScope);
const MAX_TILES = 400;

const OFFLINE_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0E6F66">
<title>DonostiaHoy — Sin conexión</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    background: #F2F3EE; color: #10242E; font-family: system-ui, sans-serif; }
  main { max-width: 420px; text-align: center; }
  h1 { font-size: 1.75rem; margin: 0 0 8px; color: #0E6F66; }
  p { line-height: 1.6; color: #10242E; }
  button { margin-top: 16px; border: 0; border-radius: 12px; background: #0E6F66;
    color: #F2F3EE; padding: 12px 22px; font-size: 0.95rem; font-weight: 700; cursor: pointer; }
</style>
</head>
<body>
<main>
  <h1>Sin conexión</h1>
  <p>No hay red y todavía no se ha guardado la agenda en este dispositivo. Conéctate una vez para poder consultarla también sin conexión.</p>
  <button onclick="location.reload()">Reintentar</button>
</main>
</body>
</html>`;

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

async function cacheTile(req) {
  const cache = await caches.open(TILES_CACHE);
  const enCache = await cache.match(req);
  if (enCache) return enCache;
  const res = await fetch(req);
  if (!res.ok) return res;
  const copia = res.clone();
  const claves = await cache.keys();
  if (claves.length >= MAX_TILES) await cache.delete(claves[0]);
  await cache.put(req, copia);
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Tiles de OpenStreetMap: caché del área visitada para usar el mapa sin conexión
  if (/(^|\.)tile\.openstreetmap\.org$/.test(url.hostname)) {
    event.respondWith(cacheTile(req).catch(() => caches.match(req)));
    return;
  }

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
        .catch(async () =>
          (await caches.match(urlEnScope(""))) ||
          (await caches.match(req)) ||
          new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })
        )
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
