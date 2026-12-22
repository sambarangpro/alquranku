/* Service worker Al-Qur'anku
   - Berkas aplikasi: network-first, jatuh ke cache saat offline.
   - Font Google: cache-first.
   - Data surah (equran.id) disimpan oleh app.js di cache 'alquranku-data-v1'. */
const VERSION = 'v87';
const SHELL = 'alquranku-shell-' + VERSION;
const FONTS = 'alquranku-fonts';
// Huruf halaman Mushaf Madinah (qpc/p1.woff2 … p604.woff2): tidak pernah berubah → cache-first, cache tetap
// (tidak ikut dihapus saat versi naik). Nama cache sama dengan QPC_CACHE di app.js.
const QPC = 'alquranku-qpc-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './tajwid.js',
  './falak.js',
  './makhraj.js',
  './setor.js',
  './kota.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './shouba.woff2',
  './hafs.woff2',
  './dk-madina.woff2',
  './surah-name-v1.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('alquranku-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(FONTS).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (/\/qpc\/p\d+\.woff2$/.test(url.pathname)) {
    e.respondWith(
      caches.open(QPC).then(async (c) => {
        const hit = await c.match(req, { ignoreSearch: true });
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      })
  );
});
