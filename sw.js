const CACHE = "merky-offline-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(e.request, { ignoreSearch: true }).then((cached) => {
          const networkFetch = fetch(e.request).then((res) => {
            if (res && res.ok) {
              cache.put(e.request, res.clone());
            }
            return res;
          }).catch(() => cached || cache.match("./index.html"));

          return cached || networkFetch;
        })
      )
    );
    return;
  }

  if (url.hostname.includes("googleapis.com") || url.hostname.includes("gstatic.com")) {
    e.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(e.request).then((cached) => {
          if (cached) return cached;
          return fetch(e.request).then((res) => {
            if (res && res.ok) cache.put(e.request, res.clone());
            return res;
          }).catch(() => new Response("", { status: 200, headers: { "Content-Type": "text/css" } }));
        })
      )
    );
  }
});
