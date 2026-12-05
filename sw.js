// Pocket Shelf service worker. Its scope is the site root, so until a game registers its own
// (more specific) worker this one also sees the games' requests. It only ever answers for the
// shelf page and the shelf's own files; everything else passes straight through to the network
// untouched, so the games' own workers and caches stay in charge of the games.
const CACHE = "pocket-shelf-v3";
const SHELF_FILES = ["./", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png",
  "lantern-deep/icon-192.png", "terrarium-cards/icon-192.png", "shotgun/icon-192.png"];
const ROOT = new URL("./", self.location).href;
const isShelfPage = url => url === ROOT || url === ROOT + "index.html";
const OWN = new Set(SHELF_FILES.map(f => new URL(f, self.location).href).concat(ROOT + "index.html"));

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELF_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // Only clean up this worker's own old caches; the games' caches live on the same origin.
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("pocket-shelf-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = req.url.split("#")[0].split("?")[0];
  if (req.mode === "navigate") {
    if (!isShelfPage(url)) return; // a game page: let the network (or the game's own worker) handle it
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./", copy)); }
      return res;
    }).catch(() => caches.match("./")));
    return;
  }
  // Only the shelf's own files (network-first, cached for offline). Everything else, including
  // fonts and anything a game page asks for, is not intercepted at all.
  if (!OWN.has(url)) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url, copy)); }
    return res;
  }).catch(() => caches.match(url)));
});
