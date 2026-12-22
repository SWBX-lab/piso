/* SWBX — Service Worker
   Cache "app-shell" saja (file statis), supaya tombol/ikon muncul cepat & bisa dibuka
   walau koneksi lemot. Data (lewat Google Apps Script) TETAP selalu online, tidak dicache,
   supaya data yang ditampilkan selalu yang terbaru. */
const CACHE_NAME = 'swbx-shell-v1'; // ganti angka v1 → v2 dst tiap kali mau paksa update cache
const SHELL_FILES = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Request ke Google Apps Script (data) & non-GET selalu lewat jaringan langsung, tidak dicache.
  if (req.method !== 'GET' || req.url.includes('script.google.com')) return;

  // App shell: cache-first, lalu update cache di background (stale-while-revalidate)
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.status === 200) {
          caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
