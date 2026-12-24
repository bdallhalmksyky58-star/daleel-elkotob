/* دليلك للكتب — service worker
   الشبكة أولًا للصفحات (عشان أي تحديث يظهر فورًا)، والكاش للطوارئ بس. */
var C = "dlk-v4";
var INDEX = new URL("index.html", self.registration.scope).href;
var ASSETS = ["./manifest.json", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(C)
      .then(function (c) { return c.addAll(ASSETS); })
      .catch(function () {})
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== C; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

function isAsset(u) {
  return /\/icon-[^\/]*\.png$/.test(u) || /\/icon-maskable-[^\/]*\.png$/.test(u) || /\/manifest\.json$/.test(u);
}
function skip(u) {
  return u.indexOf("firebaseio") > -1 || u.indexOf("googleapis.com") > -1 ||
         u.indexOf("gstatic.com") > -1 || u.indexOf("identitytoolkit") > -1 ||
         u.indexOf("firestore") > -1;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = req.url;
  if (skip(u)) return;

  // 1) الصفحات: شبكة أولًا مع تجاهل كاش المتصفح، والكاش للطوارئ فقط
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-store" }).then(function (res) {
        var cp = res.clone();
        caches.open(C).then(function (c) { c.put(INDEX, cp); });
        return res;
      }).catch(function () {
        return caches.match(INDEX).then(function (hit) { return hit || caches.match(req); });
      })
    );
    return;
  }

  // 2) الأيقونات والمانيفست: من الكاش فورًا مع تحديث في الخلفية
  if (isAsset(u)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          var cp = res.clone();
          caches.open(C).then(function (c) { c.put(req, cp); });
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
    return;
  }

  // 3) أي حاجة تانية: شبكة، ولو مفيش نت من الكاش
  e.respondWith(fetch(req).catch(function () { return caches.match(req); }));
});
