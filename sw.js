// Caches the app so it opens offline. Bump VERSION when any file changes.
const VERSION = "s78-v25";
const FILES = [
  "./", "index.html", "app.js", "planner.js", "layouts.css", "manifest.webmanifest", "vendor/jszip.min.js",
  "vendor/html-to-image.js", "fonts/fonts.css",
  "fonts/BebasNeue-400-normal.woff2", "fonts/DMSans-400-normal.woff2", "fonts/DMSans-700-normal.woff2",
  "fonts/InstrumentSerif-400-normal.woff2", "fonts/InstrumentSerif-400-italic.woff2",
  "fonts/PermanentMarker-400-normal.woff2", "fonts/SpaceMono-400-normal.woff2", "fonts/SpaceMono-700-normal.woff2",
  "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// App files: network first, so updates show at once; the cache is only for offline use.
// Everything else (YouTube) goes to the network.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && !url.search) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
