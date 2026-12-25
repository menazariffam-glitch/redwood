/* Red wood - Schedule & Training: offline shell */
var CACHE = "redwood-1.0.42-1";
var ASSETS = ["./", "./index.html", "./manifest.webmanifest",
  "./croupier-icon-192.png", "./croupier-icon-512.png", "./croupier-apple-touch-180.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS).catch(function () {}); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;            /* the sheet server is never cached */
  if (req.mode === "navigate") {
    e.respondWith(fetch(req, { cache: "no-store" }).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put("./index.html", copy); }).catch(function () {});
      return res;
    }).catch(function () {
      return caches.match("./index.html").then(function (r) { return r || new Response("", { status: 504 }); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      return res;
    });
  }));
});
