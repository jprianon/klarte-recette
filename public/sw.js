/* Service worker de Klarte Recette.
 * Stratégie : network-first pour la navigation (toujours le contenu frais),
 * cache-first pour les assets statiques, et dernière copie connue des recettes, de
 * la semaine et des courses quand il n'y a pas de réseau (au magasin, en cuisine).
 */
const CACHE = "klarte-recette-v5";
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

/* Notification envoyée par le serveur : toujours affichée, iOS coupe sinon l'abonnement. */
self.addEventListener("push", (event) => {
  let m = {};
  try {
    m = event.data.json();
  } catch {
    /* message illisible : on affiche quand même quelque chose */
  }
  event.waitUntil(
    self.registration.showNotification(m.title || "Klarte Recette", {
      body: m.body || "",
      tag: m.tag,
      renotify: Boolean(m.tag),
      icon: "/icons/icon-192.png",
      data: { url: m.url || "/recettes" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/recettes", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = wins.find((c) => new URL(c.url).pathname === "/recettes");
      if (!open) return self.clients.openWindow(url.href);
      await open.focus();
      open.postMessage({ type: "ouvrir", url: url.href });
    })(),
  );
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
