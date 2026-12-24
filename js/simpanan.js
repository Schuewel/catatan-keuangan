// Penyimpanan di dalam browser (IndexedDB). Tidak ada data yang dikirim ke mana pun.
import { KATEGORI_AWAL, hariIni } from './inti.js';

const NAMA = 'catatan-keuangan';
const RUANG = ['transaksi', 'kategori', 'pengaturan'];
let db;
let saluran;

export function buka(saatBerubahDiTabLain) {
  if ('BroadcastChannel' in window) {
    saluran = new BroadcastChannel(NAMA);
    saluran.onmessage = saatBerubahDiTabLain;
  }
  return new Promise((berhasil, gagal) => {
    const minta = indexedDB.open(NAMA, 1);
    minta.onupgradeneeded = () => {
      const d = minta.result;
      d.createObjectStore('transaksi', { keyPath: 'id' });
      const kategori = d.createObjectStore('kategori', { keyPath: 'id' });
      d.createObjectStore('pengaturan', { keyPath: 'kunci' });
      for (const k of KATEGORI_AWAL) kategori.put(k);
    };
    minta.onsuccess = () => {
      db = minta.result;
      db.onversionchange = () => db.close();
      berhasil();
    };
    minta.onerror = () => gagal(minta.error);
  });
}

const isi = (minta) => new Promise((ya, tidak) => {
  minta.onsuccess = () => ya(minta.result);
  minta.onerror = () => tidak(minta.error);
});

export async function muat() {
  const tx = db.transaction(RUANG);
  const [transaksi, kategori, pengaturan] = await Promise.all(RUANG.map((r) => isi(tx.objectStore(r).getAll())));
  kategori.sort((a, b) => a.urutan - b.urutan);
  return { transaksi, kategori, pengaturan: Object.fromEntries(pengaturan.map((p) => [p.kunci, p.nilai])) };
}

// Semua perubahan lewat sini: berhasil seluruhnya atau batal seluruhnya.
function tulis(kerja, { tandai = true } = {}) {
  return new Promise((berhasil, gagal) => {
    const tx = db.transaction(RUANG, 'readwrite');
    const ruang = (n) => tx.objectStore(n);
    tx.oncomplete = () => { saluran?.postMessage('berubah'); berhasil(); };
    tx.onabort = () => gagal(tx.error ?? new Error('Penyimpanan dibatalkan'));
    kerja(ruang);
    if (tandai) {
      // Mencatat kapan perubahan pertama yang belum dicadangkan terjadi.
      const p = ruang('pengaturan');
      p.get('perubahanPertama').onsuccess = (e) => {
        if (!e.target.result?.nilai) p.put({ kunci: 'perubahanPertama', nilai: hariIni() });
      };
    }
  });
}

export const simpanTransaksi = (t) => tulis((r) => r('transaksi').put(t));
export const hapusTransaksi = (id) => tulis((r) => r('transaksi').delete(id));
export const simpanKategori = (k) => tulis((r) => r('kategori').put(k));
export const simpanSaldoAwal = (nilai) => tulis((r) => r('pengaturan').put({ kunci: 'saldoAwal', nilai }));

export const hapusKategori = (id, pindahKe) => tulis((r) => {
  r('transaksi').openCursor().onsuccess = (e) => {
    const kursor = e.target.result;
    if (!kursor) return;
    if (kursor.value.kategoriId === id) kursor.update({ ...kursor.value, kategoriId: pindahKe });
    kursor.continue();
  };
  r('kategori').delete(id);
});

export const catatCadangan = () => tulis((r) => {
  r('pengaturan').put({ kunci: 'cadanganTerakhir', nilai: hariIni() });
  r('pengaturan').delete('perubahanPertama');
}, { tandai: false });

export const gantiSemua = ({ saldoAwal, kategori, transaksi }, tanggalCadangan = null) => tulis((r) => {
  for (const n of RUANG) r(n).clear();
  for (const k of kategori) r('kategori').put(k);
  for (const t of transaksi) r('transaksi').put(t);
  r('pengaturan').put({ kunci: 'saldoAwal', nilai: saldoAwal });
  if (tanggalCadangan) r('pengaturan').put({ kunci: 'cadanganTerakhir', nilai: tanggalCadangan });
}, { tandai: false });

export const hapusSemua = () => gantiSemua({ saldoAwal: 0, kategori: KATEGORI_AWAL, transaksi: [] });
