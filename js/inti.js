// Logika murni: tidak menyentuh layar maupun penyimpanan, supaya mudah diuji.

export const NOMINAL_MAKS = 999_999_999_999;
export const CATATAN_MAKS = 120;
export const NAMA_KATEGORI_MAKS = 24;
export const VERSI_CADANGAN = 1;

// Kunci warna yang sah di data kategori. Tidak dipakai di tampilan lagi, lihat ikonKategori.
export const WARNA = [
  ['merah', 'Merah'],
  ['biru', 'Biru'],
  ['hijau', 'Hijau'],
  ['ungu', 'Ungu'],
  ['cokelat', 'Cokelat'],
  ['abu', 'Abu-abu'],
  ['zaitun', 'Hijau zaitun'],
  ['toska', 'Toska'],
  ['jambu', 'Merah jambu'],
  ['oranye', 'Oranye'],
];
const KUNCI_WARNA = new Set(WARNA.map(([k]) => k));

export const KATEGORI_AWAL = [
  ['makan', 'keluar', 'Makan', 'merah'],
  ['transportasi', 'keluar', 'Transportasi', 'biru'],
  ['belanja', 'keluar', 'Belanja', 'ungu'],
  ['tagihan', 'keluar', 'Tagihan', 'oranye'],
  ['kesehatan', 'keluar', 'Kesehatan', 'toska'],
  ['hiburan', 'keluar', 'Hiburan', 'jambu'],
  ['lainnya-keluar', 'keluar', 'Lainnya', 'abu'],
  ['gaji', 'masuk', 'Gaji', 'hijau'],
  ['bonus', 'masuk', 'Bonus', 'zaitun'],
  ['lainnya-masuk', 'masuk', 'Lainnya', 'abu'],
].map(([id, jenis, nama, warna], urutan) => ({ id, jenis, nama, warna, anggaran: null, urutan }));

// Nama berkas ikon (tanpa .png) di folder ikon, sekaligus nama warnanya di gaya.css (.w-makan dan seterusnya).
// Kolom `warna` di data tetap disimpan demi cadangan lama, tetapi tampilan mengikuti ikon.
const IKON_KATEGORI = new Set(['makan', 'transportasi', 'belanja', 'tagihan', 'kesehatan', 'hiburan', 'gaji', 'bonus', 'tabungan', 'lainnya']);

// Nama dilihat dulu, lalu id kategori bawaan supaya ikonnya tetap walau namanya diubah.
export function ikonKategori({ id, nama }) {
  const n = nama.trim().toLowerCase();
  if (IKON_KATEGORI.has(n)) return n;
  return IKON_KATEGORI.has(id) ? id : 'lainnya';
}

/* ---------- Uang ---------- */

const beriTitik = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function rupiah(n) {
  return `${n < 0 ? '−' : ''}Rp${beriTitik(Math.abs(n))}`;
}

export function rupiahSingkat(n) {
  const satuan = [[1e9, 'M'], [1e6, 'jt'], [1e3, 'rb']];
  for (const [besar, nama] of satuan) {
    if (n >= besar) {
      const v = n / besar;
      // Dibulatkan ke bawah supaya 999.999 tidak tampil sebagai "1000rb".
      const teks = v < 10 ? Math.floor(v * 10) / 10 : Math.floor(v);
      return String(teks).replace('.', ',') + nama;
    }
  }
  return String(n);
}

// Mengubah ketikan atau tempelan ("Rp25.000,00") menjadi bilangan bulat. Kosong menjadi null.
export function bacaNominal(teks) {
  const angka = String(teks).replace(/,\d{0,2}\s*$/, '').replace(/\D/g, '');
  return angka === '' ? null : Number(angka.slice(0, 12));
}

export const tulisNominal = (n) => (n === null || n === undefined ? '' : beriTitik(n));

/* ---------- Tanggal (selalu teks YYYY-MM-DD menurut jam HP) ---------- */

export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const dua = (n) => String(n).padStart(2, '0');

export const keTanggal = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
export const hariIni = () => keTanggal(new Date());

export function tanggalSah(t) {
  if (typeof t !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const [y, m, d] = t.split('-').map(Number);
  return y >= 1970 && m >= 1 && m <= 12 && d >= 1 && d <= jumlahHari(t.slice(0, 7));
}

export function jumlahHari(bulan) {
  const [y, m] = bulan.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function geserBulan(bulan, selisih) {
  const [y, m] = bulan.split('-').map(Number);
  const d = new Date(y, m - 1 + selisih, 1);
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}`;
}

export function namaBulan(bulan) {
  const [y, m] = bulan.split('-').map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

export function namaTanggal(t, sekarang = hariIni()) {
  const [y, m, d] = t.split('-').map(Number);
  const [ys, ms, ds] = sekarang.split('-').map(Number);
  if (t === sekarang) return 'Hari ini';
  if (t === keTanggal(new Date(ys, ms - 1, ds - 1))) return 'Kemarin';
  const hari = HARI[new Date(y, m - 1, d).getDay()];
  return `${hari}, ${d} ${BULAN[m - 1]}${y === ys ? '' : ` ${y}`}`;
}

export function selisihHari(dari, sampai) {
  const ke = (t) => { const [y, m, d] = t.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ke(sampai) - ke(dari)) / 86_400_000);
}

/* ---------- Perhitungan ---------- */

const jumlah = (daftar) => daftar.reduce((a, t) => a + t.nominal, 0);
export const padaBulan = (transaksi, bulan) => transaksi.filter((t) => t.tanggal.startsWith(bulan));

export function hitungSaldo(transaksi, saldoAwal = 0) {
  return transaksi.reduce((s, t) => s + (t.jenis === 'masuk' ? t.nominal : -t.nominal), saldoAwal);
}

export function totalJenis(transaksi) {
  return {
    masuk: jumlah(transaksi.filter((t) => t.jenis === 'masuk')),
    keluar: jumlah(transaksi.filter((t) => t.jenis === 'keluar')),
  };
}

// Pengeluaran per kategori, terbesar dulu.
export function perKategori(transaksi, kategori) {
  const total = new Map();
  for (const t of transaksi) {
    if (t.jenis === 'keluar') total.set(t.kategoriId, (total.get(t.kategoriId) ?? 0) + t.nominal);
  }
  return kategori
    .filter((k) => total.has(k.id))
    .map((k) => ({ kategori: k, total: total.get(k.id) }))
    .sort((a, b) => b.total - a.total);
}

export function statusAnggaran(terpakai, batas) {
  const persen = Math.floor((terpakai / batas) * 100);
  const status = terpakai > batas ? 'lewat' : persen >= 80 ? 'hampir' : 'aman';
  return { persen, status, sisa: batas - terpakai };
}

export function ringkasAnggaran(transaksi, kategori, bulan) {
  const terpakai = new Map(perKategori(padaBulan(transaksi, bulan), kategori).map((x) => [x.kategori.id, x.total]));
  const baris = kategori
    .filter((k) => k.jenis === 'keluar')
    .map((k) => {
      const total = terpakai.get(k.id) ?? 0;
      return { kategori: k, total, ...(k.anggaran ? statusAnggaran(total, k.anggaran) : { status: null }) };
    });
  const dibatasi = baris.filter((b) => b.status);
  const bebas = baris.filter((b) => !b.status);
  const tambah = (d, f) => d.reduce((a, b) => a + f(b), 0);
  return {
    dibatasi,
    bebas,
    batas: tambah(dibatasi, (b) => b.kategori.anggaran),
    terpakai: tambah(dibatasi, (b) => b.total),
    diLuar: tambah(bebas, (b) => b.total),
  };
}

// Kategori yang melewati batasnya sendiri, dari yang lewatnya paling banyak.
export const kategoriLewat = (dibatasi) => dibatasi.filter((b) => b.status === 'lewat').sort((a, b) => a.sisa - b.sisa);

// Letak batas anggaran dan garis hari ini di pita, dalam persen lebar pita.
// Kalau pengeluaran lewat, pita memanjang sampai total pengeluaran dan porsi anggaran mengecil.
// Garis hari ini selalu dihitung dari porsi anggaran itu, bukan dari seluruh pita.
export function posisiPita({ terpakai, batas, hari, jumlahHari }) {
  const porsi = (batas / Math.max(batas, terpakai)) * 100;
  return { batas: porsi, hari: (hari / jumlahHari) * porsi };
}

export function urutkan(transaksi) {
  return [...transaksi].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.dibuat - a.dibuat);
}

export function saring(transaksi, kategori, { kata = '', jenis = '', bulan = '' }) {
  const nama = new Map(kategori.map((k) => [k.id, k.nama.toLowerCase()]));
  const cari = kata.trim().toLowerCase();
  // "25.000" dan "Rp25000" sama-sama menemukan nominal 25000.
  const angka = /^(rp)?\s*[\d.]+$/.test(cari) ? cari.replace(/\D/g, '') : '';
  return transaksi.filter((t) =>
    (!jenis || t.jenis === jenis) &&
    (!bulan || t.tanggal.startsWith(bulan)) &&
    (!cari ||
      t.catatan.toLowerCase().includes(cari) ||
      (nama.get(t.kategoriId) ?? '').includes(cari) ||
      (angka !== '' && String(t.nominal).includes(angka))));
}

/* ---------- Cadangan ---------- */

const nominalSah = (n, min) => Number.isSafeInteger(n) && n >= min && n <= NOMINAL_MAKS;
const teksSah = (s, maks, min = 0) => typeof s === 'string' && s.trim().length >= min && s.length <= maks;

export function buatCadangan({ transaksi, kategori, saldoAwal }, waktu = new Date()) {
  return { aplikasi: 'catatan-keuangan', versi: VERSI_CADANGAN, dibuat: waktu.toISOString(), saldoAwal, kategori, transaksi };
}

// Berkas ditolak seluruhnya kalau ada satu data yang rusak, supaya catatan tidak tercampur setengah jadi.
export function periksaCadangan(teks) {
  const gagal = (pesan) => ({ ok: false, pesan });
  let c;
  try { c = JSON.parse(teks); } catch { return gagal('Berkas ini tidak bisa dibaca. Pilih berkas .json hasil ekspor dari aplikasi ini.'); }
  if (!c || c.aplikasi !== 'catatan-keuangan' || !Array.isArray(c.kategori) || !Array.isArray(c.transaksi)) {
    return gagal('Ini bukan berkas cadangan Catatan Keuangan. Pilih berkas .json hasil ekspor dari aplikasi ini.');
  }
  if (c.versi !== VERSI_CADANGAN) return gagal('Cadangan ini dibuat oleh versi aplikasi yang lebih baru. Perbarui aplikasi dulu, lalu coba lagi.');
  if (!nominalSah(c.saldoAwal, 0)) return gagal('Saldo awal di berkas ini tidak sah, jadi tidak ada yang diimpor.');

  const jenisKategori = new Map();
  const kategori = [];
  for (const [i, k] of c.kategori.entries()) {
    const sah = k && teksSah(k.id, 64, 1) && !jenisKategori.has(k.id) && ['masuk', 'keluar'].includes(k.jenis) &&
      teksSah(k.nama, NAMA_KATEGORI_MAKS, 1) && KUNCI_WARNA.has(k.warna) && (k.anggaran === null || nominalSah(k.anggaran, 1));
    if (!sah) return gagal(`Kategori ke-${i + 1} di berkas ini rusak, jadi tidak ada yang diimpor.`);
    jenisKategori.set(k.id, k.jenis);
    kategori.push({ id: k.id, jenis: k.jenis, nama: k.nama, warna: k.warna, anggaran: k.jenis === 'keluar' ? k.anggaran : null, urutan: i });
  }
  for (const jenis of ['masuk', 'keluar']) {
    if (!kategori.some((k) => k.jenis === jenis)) return gagal('Daftar kategori di berkas ini tidak lengkap, jadi tidak ada yang diimpor.');
  }

  const idDipakai = new Set();
  const transaksi = [];
  for (const [i, t] of c.transaksi.entries()) {
    const sah = t && teksSah(t.id, 64, 1) && !idDipakai.has(t.id) && jenisKategori.has(t.kategoriId) &&
      jenisKategori.get(t.kategoriId) === t.jenis && nominalSah(t.nominal, 1) && tanggalSah(t.tanggal) &&
      teksSah(t.catatan, CATATAN_MAKS) && Number.isFinite(t.dibuat);
    if (!sah) return gagal(`Transaksi ke-${i + 1} di berkas ini rusak, jadi tidak ada yang diimpor.`);
    idDipakai.add(t.id);
    transaksi.push({ id: t.id, jenis: t.jenis, nominal: t.nominal, kategoriId: t.kategoriId, tanggal: t.tanggal, catatan: t.catatan, dibuat: t.dibuat });
  }
  const tanggal = keTanggal(new Date(c.dibuat)); // menurut jam HP, bukan jam dunia (UTC)
  return { ok: true, data: { saldoAwal: c.saldoAwal, kategori, transaksi }, tanggal: tanggalSah(tanggal) ? tanggal : null };
}

// Pengingat muncul kalau ada perubahan yang belum dicadangkan selama 14 hari.
export function perluCadangan({ jumlahTransaksi, cadanganTerakhir, perubahanPertama }, sekarang = hariIni()) {
  if (!jumlahTransaksi || !perubahanPertama) return false;
  return selisihHari(perubahanPertama, sekarang) >= 14 || (!cadanganTerakhir && jumlahTransaksi >= 20);
}
