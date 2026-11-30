const CACHE_NAME = 'atlas-keep-v15';
const CONFIG_CACHE = 'atlas-keep-config-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './fonts/Vazirmatn-Regular.woff2',
  './fonts/Vazirmatn-Bold.woff2',
  './fonts/BNazanin.woff2',
  './fonts/BNazanin-Bold.woff2',
  './fonts/Sahel.woff2',
  './fonts/Sahel-Bold.woff2',
  './fonts/Shabnam.woff2',
  './fonts/Shabnam-Bold.woff2',
  './fonts/Samim-Bold.woff2',
  './fonts/Parastoo-Bold.woff2',
  './fonts/Tanha.woff2',
  './fonts/Lalezar.woff2',
  './fonts/Gulzar.woff2',
  './fonts/ElMessiri-Bold.woff2',
  './fonts/Marhey-Bold.woff2',
  './fonts/Baloo-Bold.woff2',
  './fonts/Rubik-Bold.woff2',
  './fonts/Amiri-Bold.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== CONFIG_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
