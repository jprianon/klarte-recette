/* Service worker de Klarte Recette.
 * Stratégie : network-first pour la navigation (toujours le contenu frais),
 * cache-first pour les assets statiques, et dernière copie connue des recettes, de
 * la semaine et des courses quand il n'y a pas de réseau (au magasin, en cuisine).
 */
const CACHE = "klarte-recette-v3";
const APP_SHELL = ["/recettes", "/manifest.webmanifest", "/icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation → network-first
  if (request.mode === "navigate") {
    if (url.pathname !== "/recettes") return; // code d'accès, partage : jamais en cache
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/recettes", copy));
          }
          return res;
        })
        .catch(() => caches.match("/recettes")),
    );
    return;
  }

  // Données et photos → réseau d'abord, dernière copie connue sinon
  if (/^\/api\/(recipes|plan|shopping)(\/|$)/.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request).then((r) => r || Response.error())),
    );
    return;
  }

  // Assets statiques → cache-first
  if (url.pathname.startsWith("/icons/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
            return res;
          }),
      ),
    );
  }
});
