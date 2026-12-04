const CACHE_NAME = 'atlas-keep-v67';
const CONFIG_CACHE = 'atlas-keep-config-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

const OFFLINE_FIRST_RUN = `<!doctype html>
<html dir="rtl" lang="fa"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>کارت‌های اطلس</title></head>
<body style="font-family:Vazirmatn,Tahoma,sans-serif;text-align:center;padding:48px 24px;background:#0f1117;color:#e5e7eb">
<h2 style="color:#fbbf24">📡 اتصال اینترنت برقرار نیست</h2>
<p>این اولین راه‌اندازی روی این دستگاه است، پس یک‌بار باید با اینترنت باز شود.</p>
<p>از دفعهٔ بعد، اپ <b>کاملاً آفلاین و بدونِ انتظار</b> باز می‌شود؛<br>به‌روزرسانیِ فایل‌ها هم فقط با دکمهٔ «🔄 همگام‌سازی» انجام می‌شود.</p>
</body></html>`;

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

  const isNav = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');

  if (isNav) {
    // Cache-first + به‌روزرسانیِ پس‌زمینه: صفحه فوراً از کش.open می‌شود
    // (حتی کاملاً آفلاین) و نسخهٔ تازه بی‌صدا برای باز شدنِ بعدی ذخیره می‌شود.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = (await cache.match(req)) || (await cache.match('./index.html'));
      const keyFor = (r) => (r.mode === 'navigate' || new URL(r.url).pathname.endsWith('/') ? './index.html' : r);
      if (cached) {
        event.waitUntil(
          fetch(req).then(async (res) => {
            if (res && res.status === 200) await cache.put(keyFor(req), res.clone());
          }).catch(() => {})
        );
        return cached;
      }
      // اولین بازدید روی این دستگاه: فقط راهِ شبکه
      try {
        const res = await fetch(req);
        if (res && res.status === 200) await cache.put(keyFor(req), res.clone());
        return res;
      } catch (e) {
        return new Response(OFFLINE_FIRST_RUN, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // سایر فایل‌های هم‌مبدأ: cache-first + کشِ زمانِ اجرا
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
