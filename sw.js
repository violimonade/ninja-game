const MANIFEST_URL = new URL("./manifest.webmanifest", self.location.href).href;
// When the artwork changes, update the icon URLs here, in index.html, and in the manifest.
const APP_SHELL = [
  "./", "./index.html", "./accounts.js", "./weapons.js", MANIFEST_URL,
  "./icon.svg?v=0.11.3", "./icon-192.png?v=0.11.3", "./icon-512.png?v=0.11.3",
  "./ninja.svg", "./difficulty-skulls.png", "./zombie.png", "./Defender_zombie.png", "./shield.png", "./baton.png", "./Shurican.svg"
];
const CACHE_NAME = "ninja-head-survival-shell-v33";
const INDEX_URL = new URL("./index.html", self.location.href).href;

self.addEventListener("install", event => {
  const requests = APP_SHELL.map(path => new Request(new URL(path, self.location.href), { cache: "reload" }));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(requests)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(names => Promise.all(
      names.filter(name => name.startsWith("ninja-head-survival-shell-") && name !== CACHE_NAME)
        .map(name => caches.delete(name))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).then(response => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(INDEX_URL, copy));
      return response;
    }).catch(() => caches.match(INDEX_URL)));
    return;
  }

  const options = event.request.url === MANIFEST_URL ? { cache: "no-cache" } : undefined;
  event.respondWith(fetch(event.request, options).then(response => {
    if (response.ok && new URL(event.request.url).origin === self.location.origin) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});
