import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../js/inti.js';

const t = (x) => ({ id: Math.random().toString(36), jenis: 'keluar', nominal: 1000, kategoriId: 'makan', tanggal: '2026-12-10', catatan: '', dibuat: 1, ...x });

test('format Rupiah tanpa desimal', () => {
  assert.equal(I.rupiah(25000), 'Rp25.000');
  assert.equal(I.rupiah(0), 'Rp0');
  assert.equal(I.rupiah(-1234567), '−Rp1.234.567');
  assert.equal(I.rupiahSingkat(999999), '999rb');
  assert.equal(I.rupiahSingkat(1250000), '1,2jt');
  assert.equal(I.rupiahSingkat(500), '500');
});

test('membaca nominal dari ketikan dan tempelan', () => {
  assert.equal(I.bacaNominal('25.000'), 25000);
  assert.equal(I.bacaNominal('Rp 25.000,00'), 25000);
  assert.equal(I.bacaNominal('25000,'), 25000);
  assert.equal(I.bacaNominal('abc'), null);
  assert.equal(I.bacaNominal('9'.repeat(20)), I.NOMINAL_MAKS);
});

test('tanggal dan bulan', () => {
  assert.equal(I.tanggalSah('2026-02-29'), false);
  assert.equal(I.tanggalSah('2028-02-29'), true);
  assert.equal(I.tanggalSah('2026-13-01'), false);
  assert.equal(I.geserBulan('2026-01', -1), '2025-12');
  assert.equal(I.geserBulan('2026-12', 1), '2027-01');
  assert.equal(I.jumlahHari('2026-02'), 28);
  assert.equal(I.namaTanggal('2025-12-31', '2026-01-01'), 'Kemarin');
  assert.equal(I.namaTanggal('2026-12-20', '2026-12-25'), 'Minggu, 20 Desember');
  assert.equal(I.selisihHari('2026-02-28', '2026-03-01'), 1);
});

test('saldo memakai saldo awal, tetapi saldo awal bukan pemasukan bulan ini', () => {
  const d = [t({ jenis: 'masuk', nominal: 500000, kategoriId: 'gaji' }), t({ nominal: 20000 })];
  assert.equal(I.hitungSaldo(d, 100000), 580000);
  assert.deepEqual(I.totalJenis(d), { masuk: 500000, keluar: 20000 });
});

test('anggaran: batas status dan pengeluaran di luar anggaran', () => {
  assert.equal(I.statusAnggaran(79, 100).status, 'aman');
  assert.equal(I.statusAnggaran(80, 100).status, 'hampir');
  assert.equal(I.statusAnggaran(100, 100).status, 'hampir');
  assert.equal(I.statusAnggaran(101, 100).status, 'lewat');
  const kat = I.KATEGORI_AWAL.map((k) => (k.id === 'makan' ? { ...k, anggaran: 50000 } : k));
  const r = I.ringkasAnggaran([t({ nominal: 60000 }), t({ kategoriId: 'belanja', nominal: 7000 }), t({ tanggal: '2026-11-30', nominal: 99 })], kat, '2026-12');
  assert.equal(r.terpakai, 60000);
  assert.equal(r.batas, 50000);
  assert.equal(r.diLuar, 7000);
  assert.equal(r.dibatasi[0].sisa, -10000);
});

test('garis hari ini di pita dihitung dari porsi anggaran', () => {
  const p = (terpakai) => I.posisiPita({ terpakai, batas: 1000, hari: 15, jumlahHari: 30 });
  assert.deepEqual(p(400), { batas: 100, hari: 50 });
  assert.deepEqual(p(1000), { batas: 100, hari: 50 });
  assert.deepEqual(p(2000), { batas: 50, hari: 25 }); // pita = 2000, anggaran separuhnya, hari ini di tengah separuh itu
});

test('peringatan memuat kategori yang lewat walaupun total belum lewat', () => {
  const batas = { makan: 100000, belanja: 50000, hiburan: 20000 };
  const kat = I.KATEGORI_AWAL.map((k) => ({ ...k, anggaran: batas[k.id] ?? null }));
  const r = I.ringkasAnggaran([t({ nominal: 10000 }), t({ kategoriId: 'belanja', nominal: 51000 }), t({ kategoriId: 'hiburan', nominal: 45000 })], kat, '2026-12');
  assert.ok(r.terpakai < r.batas);
  assert.deepEqual(I.kategoriLewat(r.dibatasi).map((b) => [b.kategori.nama, -b.sisa]), [['Hiburan', 25000], ['Belanja', 1000]]);
  assert.deepEqual(I.kategoriLewat(I.ringkasAnggaran([t({ nominal: 100000 })], kat, '2026-12').dibatasi), []);
});

test('pencarian lewat catatan, kategori, dan nominal', () => {
  const d = [t({ catatan: 'Nasi goreng', nominal: 25000 }), t({ kategoriId: 'tagihan', nominal: 300000, tanggal: '2026-11-02' })];
  const cari = (f) => I.saring(d, I.KATEGORI_AWAL, f).length;
  assert.equal(cari({ kata: 'NASI' }), 1);
  assert.equal(cari({ kata: 'tagih' }), 1);
  assert.equal(cari({ kata: '25.000' }), 1);
  assert.equal(cari({ kata: '.' }), 0);
  assert.equal(cari({ bulan: '2026-11' }), 1);
  assert.equal(cari({ jenis: 'masuk' }), 0);
  assert.equal(cari({}), 2);
});

test('cadangan bisa dibaca kembali persis sama', () => {
  const asal = { saldoAwal: 5000, kategori: I.KATEGORI_AWAL, transaksi: [t({ catatan: '<b>"kutip"</b>' })] };
  const hasil = I.periksaCadangan(JSON.stringify(I.buatCadangan(asal)));
  assert.equal(hasil.ok, true);
  assert.deepEqual(hasil.data, asal);
});

test('cadangan rusak ditolak seluruhnya', () => {
  const tolak = (ubah) => {
    const c = JSON.parse(JSON.stringify(I.buatCadangan({ saldoAwal: 0, kategori: I.KATEGORI_AWAL, transaksi: [t(), t()] })));
    ubah(c);
    assert.equal(I.periksaCadangan(JSON.stringify(c)).ok, false);
  };
  assert.equal(I.periksaCadangan('bukan json').ok, false);
  assert.equal(I.periksaCadangan('null').ok, false);
  tolak((c) => { c.transaksi[1].nominal = '1000'; });
  tolak((c) => { c.transaksi[1].nominal = 10.5; });
  tolak((c) => { c.transaksi[1].nominal = -5; });
  tolak((c) => { c.transaksi[1].kategoriId = 'tidak-ada'; });
  tolak((c) => { c.transaksi[1].jenis = 'masuk'; });
  tolak((c) => { c.transaksi[1].id = c.transaksi[0].id; });
  tolak((c) => { c.transaksi[1].tanggal = '2026-02-31'; });
  tolak((c) => { c.kategori[0].warna = 'red;background:url(x)'; });
  tolak((c) => { c.kategori = []; c.transaksi = []; });
  tolak((c) => { c.versi = 2; });
});

test('ikon kategori', () => {
  const cek = (id, nama, harusnya) => assert.equal(I.ikonKategori({ id, nama }), harusnya);
  for (const k of I.KATEGORI_AWAL) cek(k.id, k.nama, k.nama.toLowerCase());
  cek('makan', 'Jajan', 'makan');
  cek('acak-1', 'Kucing', 'lainnya');
  cek('acak-2', ' tabungan ', 'tabungan');
  assert.ok(!I.KATEGORI_AWAL.some((k) => k.nama === 'Tabungan'));
});

test('pengingat cadangan', () => {
  const p = (x) => I.perluCadangan({ jumlahTransaksi: 5, cadanganTerakhir: null, perubahanPertama: '2026-12-01', ...x }, '2026-12-14');
  assert.equal(p({}), false);
  assert.equal(p({ perubahanPertama: '2026-11-30' }), true);
  assert.equal(p({ jumlahTransaksi: 20 }), true);
  assert.equal(p({ jumlahTransaksi: 20, cadanganTerakhir: '2026-12-01' }), false);
  assert.equal(p({ perubahanPertama: undefined }), false);
});

test('tanggal cadangan mengikuti jam setempat', () => {
  const asal = { saldoAwal: 0, kategori: I.KATEGORI_AWAL, transaksi: [] };
  const diniHari = new Date(2026, 11, 25, 0, 30);
  const malam = new Date(2026, 11, 25, 23, 30);
  for (const w of [diniHari, malam]) assert.equal(I.periksaCadangan(JSON.stringify(I.buatCadangan(asal, w))).tanggal, '2026-12-25');
  assert.equal(I.periksaCadangan(JSON.stringify({ ...I.buatCadangan(asal), dibuat: 'rusak' })).tanggal, null);
});
