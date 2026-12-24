// Menyimpan berkas aplikasi di HP supaya bisa dibuka tanpa internet.
// VERSI diisi otomatis oleh `npm run versi`. Jalankan setiap selesai mengubah aplikasi.
const VERSI = '9787dafbfa';
const AWALAN = 'catatan-keuangan-';
const BERKAS = [
  './',
  'manifest.webmanifest',
  'css/gaya.css',
  'js/aplikasi.js',
  'js/html.js',
  'js/inti.js',
  'js/simpanan.js',
  'ikon/ikon-192.png',
  'ikon/ikon-512.png',
  'ikon/ikon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(AWALAN + VERSI).then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((semua) =>
    Promise.all(semua.filter((n) => n.startsWith(AWALAN) && n !== AWALAN + VERSI).map((n) => caches.delete(n)))));
});

self.addEventListener('message', (e) => { if (e.data === 'pakai-sekarang') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const simpanan = await caches.open(AWALAN + VERSI);
    const ada = await simpanan.match(e.request, { ignoreSearch: true });
    return ada ?? fetch(e.request);
  })());
});
