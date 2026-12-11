// HuisQuest service worker: de app opent ook zonder internet.
// Altijd eerst het netwerk (zodat je meteen de nieuwste versie hebt), en de bewaarde kopie alleen als er geen verbinding is.
var CACHE = 'huisquest-v15';
var FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  // Alleen eigen bestanden; gegevens uit de Google Sheet en meldingen gaan altijd gewoon via het netwerk
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // cache:'no-cache' = altijd even bij GitHub navragen of er een nieuwe versie is (anders kan je telefoon tot 10 minuten een oude versie tonen)
  e.respondWith(fetch(req, {cache: 'no-cache'}).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, {ignoreSearch: true}).then(function (hit) { return hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined); });
  }));
});
