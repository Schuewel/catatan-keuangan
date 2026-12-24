// Membuat contoh/data-contoh.json: data karangan untuk menguji tampilan, bukan catatan asli.
import { writeFileSync } from 'node:fs';
import { KATEGORI_AWAL, buatCadangan, geserBulan, hariIni, jumlahHari } from '../js/inti.js';

let benih = 7;
const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
const antara = (a, b) => Math.round((a + acak() * (b - a)) / 500) * 500;
const batas = { makan: 1500000, transportasi: 400000, belanja: 500000, hiburan: 200000 };
const kategori = KATEGORI_AWAL.map((k) => ({ ...k, anggaran: batas[k.id] ?? null }));
const pola = [
  ['makan', 24, 12000, 65000, ['Nasi padang', 'Kopi', 'Sarapan bubur', 'Belanja sayur', 'Ayam geprek', '']],
  ['transportasi', 9, 10000, 60000, ['Bensin', 'Ojek', 'Parkir', '']],
  ['belanja', 4, 45000, 190000, ['Sabun dan sampo', 'Kaus', 'Alat tulis']],
  ['hiburan', 3, 35000, 95000, ['Bioskop', 'Langganan musik']],
  ['kesehatan', 1, 30000, 150000, ['Vitamin']],
];
const hari = hariIni();
const transaksi = [];
const catat = (jenis, kategoriId, nominal, tanggal, catatan) => {
  if (tanggal <= hari) transaksi.push({ id: `contoh-${transaksi.length + 1}`, jenis, nominal, kategoriId, tanggal, catatan, dibuat: transaksi.length });
};
for (let g = -7; g <= 0; g++) {
  const bulan = geserBulan(hari.slice(0, 7), g);
  const tgl = (n) => `${bulan}-${String(n).padStart(2, '0')}`;
  catat('masuk', 'gaji', 5000000, tgl(1), 'Gaji bulanan');
  catat('keluar', 'tagihan', 850000, tgl(2), 'Sewa kamar');
  catat('keluar', 'tagihan', antara(180000, 260000), tgl(5), 'Listrik dan internet');
  if (g % 3 === 0) catat('masuk', 'bonus', 750000, tgl(15), 'Bonus proyek');
  for (const [id, kali, a, b, catatan] of pola) {
    for (let i = 0; i < kali; i++) catat('keluar', id, antara(a, b), tgl(1 + Math.floor(acak() * jumlahHari(bulan))), catatan[Math.floor(acak() * catatan.length)]);
  }
}
writeFileSync(new URL('../contoh/data-contoh.json', import.meta.url), JSON.stringify(buatCadangan({ saldoAwal: 2500000, kategori, transaksi }), null, 1));
console.log(`${transaksi.length} transaksi contoh dibuat.`);
