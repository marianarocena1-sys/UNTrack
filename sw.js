/* Service Worker de UNTrack — Permite instalar la app en el celular y usarla sin conexión */
const CACHE_NAME = "untrack-pwa-v1";
const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./src/main.js",
  "./src/data/curricula/index.js",
  "./src/data/curricula/unpaz-comercio-electronico-191-2022.js",
  "./src/domain/courseRules.js",
  "./src/domain/analytics.js",
  "./src/domain/stateSchema.js",
  "./src/infrastructure/storageAdapter.js",
  "./src/infrastructure/shareCodec.js",
  "./src/infrastructure/browserIO.js",
  "./src/application/untrackService.js",
  "./src/presentation/icons.js",
  "./src/presentation/helpers.js",
  "./src/presentation/controller.js",
  "./src/presentation/components/dialogs.js",
  "./src/presentation/views/homeView.js",
  "./src/presentation/views/planView.js",
  "./src/presentation/views/correlationsView.js",
  "./src/presentation/views/profileView.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
