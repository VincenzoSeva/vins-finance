/* Vins Finance - Service Worker per installazione PWA e uso offline */
const CACHE = 'vins-finance-v16';
const ASSETS = [
  './index.html',
  './style.css',
  './manifest.json',
  './js/config.js',
  './js/core.js',
  './js/ui-helpers.js',
  './js/charts.js',
  './js/views-dashboard.js',
  './js/views-movimenti.js',
  './js/views-budget.js',
  './js/views-analisi.js',
  './js/views-dati.js',
  './js/app.js',
  './js/initial-data.js',
  './js/original-import.js',
  './js/sync.js',
  './js/sync-config.js',
  './vendor/xlsx.full.min.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-180.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
          return caches.delete(k);
        })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  event.respondWith(
    caches.match(event.request).then(function (response) {
      return response || fetch(event.request);
    })
  );
});


