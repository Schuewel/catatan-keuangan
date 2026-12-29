// Menyimpan berkas aplikasi di HP supaya bisa dibuka tanpa internet.
// VERSI diisi otomatis oleh `npm run versi`. Jalankan setiap selesai mengubah aplikasi.
const VERSI = 'a6d49ead7a';
const AWALAN = 'catatan-keuangan-';
const BERKAS = [
  './',
  'manifest.webmanifest',
  'css/gaya.css',
  'js/aplikasi.js',
  'js/html.js',
  'js/inti.js',
  'js/simpanan.js',
  'ikon/belanja.png',
  'ikon/bonus.png',
  'ikon/gaji.png',
  'ikon/hiburan.png',
  'ikon/kesehatan.png',
  'ikon/lainnya.png',
  'ikon/logo-aplikasi-180.png',
  'ikon/logo-aplikasi-192.png',
  'ikon/logo-aplikasi-512.png',
  'ikon/logo-babi-180.png',
  'ikon/logo-babi-192.png',
  'ikon/logo-babi-512.png',
  'ikon/logo-babi-bulat-512.png',
  'ikon/makan.png',
  'ikon/maskot-babi.png',
  'ikon/tabungan.png',
  'ikon/tagihan.png',
  'ikon/transportasi.png',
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
