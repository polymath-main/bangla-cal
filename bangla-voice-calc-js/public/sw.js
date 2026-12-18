const CACHE_NAME = 'bangla-cal-pwa-v18';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css?v=18',
  './js/app.js?v=18',
  './js/client-controller.js',
  './js/analysis-controller.js',
  './js/data.js',
  './js/db.js',
  './js/engine.js',
  './js/formatter.js',
  './js/memo-export.js',
  './js/normalizer.js',
  './js/parser.js',
  './js/ttm-engine.js',
  './js/models/index.js',
  './js/models/db.js',
  './js/models/client-model.js',
  './js/models/deed-model.js',
  './js/models/expense-model.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for app shell so updates deploy quickly while still working offline
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
  );
});
