import * as I from './inti.js';
import * as D from './simpanan.js';
import { gambarKategori, html, ikon } from './html.js';

const { rupiah } = I;
const layar = document.querySelector('#layar');
const kabar = document.querySelector('#kabar');
const dialog = document.querySelector('#dialog');

let S = { transaksi: [], kategori: [], pengaturan: {} };
let hariTampil = I.hariIni();
let saringan = { kata: '', jenis: '', bulan: '' };
let batasBaris = 100;
let bulanGrafik = I.hariIni().slice(0, 7);
let cadanganSiap = null;
let ajakanPasang = null;
let kategoriDihapus = null;
const gulir = new Map();

const saldoAwal = () => S.pengaturan.saldoAwal ?? 0;
const kategoriJenis = (jenis) => S.kategori.filter((k) => k.jenis === jenis);
const ikonUntuk = (k) => gambarKategori(I.ikonKategori(k));
const cariKategori = (id) => S.kategori.find((k) => k.id === id);
// "Kemarin" menjadi "kemarin" di tengah kalimat; nama hari dan bulan tetap berhuruf besar.
const tanggalKalimat = (t) => I.namaTanggal(t).replace(/^(Hari ini|Kemarin)$/, (x) => x.toLowerCase());
const idBaru = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/* ---------- Perpindahan halaman ---------- */

const TAB = [
  ['beranda', 'Beranda', ikon.beranda],
  ['riwayat', 'Riwayat', ikon.riwayat],
  ['tambah', 'Tambah', ikon.tambah],
  ['anggaran', 'Anggaran', ikon.anggaran],
  ['grafik', 'Grafik', ikon.grafik],
];

const ruteSekarang = () => location.hash.replace(/^#\/?/, '') || 'beranda';
const kedalaman = () => history.state?.dalam ?? 0;
let ruteTampil = '';

function pindah(rute, { ganti = false } = {}) {
  gulir.set(ruteTampil, scrollY);
  const dalam = ganti ? kedalaman() : kedalaman() + 1;
  history[ganti ? 'replaceState' : 'pushState']({ dalam }, '', `#/${rute}`);
  gambar();
}

// Tombol kembali Android: dari tab mana pun kembali dulu ke Beranda, baru keluar.
function bukaTab(rute) {
  const kini = ruteSekarang();
  if (rute === kini) return scrollTo({ top: 0 });
  gulir.delete(rute);
  if (rute === 'tambah' || kini === 'beranda') return pindah(rute);
  if (rute === 'beranda' && kedalaman() > 0) return history.go(-kedalaman());
  return pindah(rute, { ganti: true });
}

function kembali() {
  if (kedalaman() > 0) history.back();
  else pindah('beranda', { ganti: true });
}

function gambar({ jagaGulir = false } = {}) {
  const rute = ruteSekarang();
  const [halaman, param] = rute.split('/').map(decodeURIComponent);
  const y = scrollY;
  const pindahHalaman = rute !== ruteTampil;
  const buat = HALAMAN[halaman] ?? HALAMAN.beranda;
  const isi = buat(param);
  if (!isi) return pindah('beranda', { ganti: true });

  hariTampil = I.hariIni();
  layar.innerHTML = html`
    ${isi.kepala}
    <main class="${isi.kelas ?? ''}">${isi.badan}</main>
    ${isi.tab !== false && html`<nav class="tab" aria-label="Menu utama">${TAB.map(([r, nama, gbr]) => html`
      <a href="#/${r}" data-tab="${r}" class="${r === 'tambah' ? 'tab-tambah' : ''}" ${r === halaman && html`aria-current="page"`}>${gbr}<span>${nama}</span></a>`)}</nav>`}`;
  document.title = `${isi.judul} · Catatan Keuangan`;
  isi.sesudah?.();
  ruteTampil = rute;
  if (jagaGulir || !pindahHalaman) scrollTo(0, y);
  else {
    scrollTo(0, gulir.get(rute) ?? 0);
    if (!layar.contains(document.activeElement)) layar.querySelector('h1')?.focus({ preventScroll: true });
  }
}

async function segarkan() {
  S = await D.muat();
}

/* ---------- Potongan tampilan ---------- */

const kepala = (judul, { balik = false, logo = false } = {}) => html`
  <header class="kepala">
    ${balik && html`<button class="tombol-ikon" type="button" data-aksi="kembali" aria-label="Kembali">${ikon.kembali}</button>`}
    ${logo && html`<img class="logo" src="ikon/logo-aplikasi-192.png" width="40" height="40" alt="">`}
    <h1 tabindex="-1">${judul}</h1>
    ${!balik && html`<a class="tombol-ikon" href="#/pengaturan" aria-label="Pengaturan">${ikon.setelan}</a>`}
  </header>`;

function barisTransaksi(t, { tanggal = false } = {}) {
  const k = cariKategori(t.kategoriId);
  const rincian = [t.catatan && k.nama, tanggal && I.namaTanggal(t.tanggal).replace(/^.*, /, '')].filter(Boolean).join(' · ');
  return html`<li><a class="baris" href="#/ubah/${encodeURIComponent(t.id)}">
    ${ikonUntuk(k)}
    <span class="baris-teks"><span class="baris-nama">${t.catatan || k.nama}</span>${rincian && html`<span class="redup">${rincian}</span>`}</span>
    <span class="uang ${t.jenis}">${t.jenis === 'masuk' ? '+' : '−'}${rupiah(t.nominal)}</span>
  </a></li>`;
}

const persenLebar = (n, total) => `${total > 0 ? Math.min(100, (n / total) * 100).toFixed(2) : 0}%`;

/* ---------- Beranda ---------- */

// Kotak kategori, pengeluaran terbesar dulu. Ketuk untuk mengatur batasnya.
function kotakKategori(r, bulan) {
  const isi = [...r.dibatasi, ...r.bebas].filter((b) => b.total > 0).sort((a, b) => b.total - a.total);
  const kotak = (b, i) => {
    const uang = rupiah(b.total);
    return html`<li class="${i === 0 ? 'petak-besar' : ''}"><a class="petak w-${I.ikonKategori(b.kategori)} ${b.status}" href="#/anggaran-ubah/${encodeURIComponent(b.kategori.id)}">
      ${ikonUntuk(b.kategori)}
      <span class="petak-teks"><span class="petak-nama">${b.kategori.nama}</span><span class="uang" style="--huruf:${uang.length}">${uang}</span>
      ${b.status
        ? html`<span class="batang" aria-hidden="true"><span style="width:${persenLebar(b.total, b.kategori.anggaran)}"></span></span><span class="petak-sisa">${b.status === 'lewat' ? `Lewat ${rupiah(-b.sisa)}` : `Sisa ${rupiah(b.sisa)}`}</span>`
        : html`<span class="petak-sisa">Belum diberi batas</span>`}</span></a></li>`;
  };
  return html`
    <section aria-labelledby="j-kotak">
      <h2 id="j-kotak">Uang keluar ke mana saja</h2>
      ${isi.length
        ? html`<p class="redup">${I.namaBulan(bulan)}, dari yang paling besar</p><ul class="petak-grup">${isi.map(kotak)}</ul>`
        : html`<p class="redup">Belum ada pengeluaran di ${I.namaBulan(bulan)}.</p>`}
    </section>`;
}

// Tetap muncul walaupun total anggaran belum lewat.
function peringatanLewat(r) {
  const lewat = I.kategoriLewat(r.dibatasi);
  return lewat.length > 0 && html`
    <div class="peringatan">${ikon.awas}<div><h2>Lewat batas anggaran</h2>
      <ul>${lewat.map((b) => html`<li><strong>${b.kategori.nama}</strong> lewat <strong class="uang">${rupiah(-b.sisa)}</strong> dari batas <span class="uang">${rupiah(b.kategori.anggaran)}</span></li>`)}</ul></div></div>`;
}

// Pita bulan ini: tiap potong = satu kategori, garis tegak = hari ini.
// Lebar pita = seluruh anggaran, atau total pengeluaran kalau sudah lewat.
function pitaBulan(r, bulan) {
  const hari = Number(I.hariIni().slice(8));
  const jumlahHari = I.jumlahHari(bulan);
  const adaBatas = r.batas > 0;
  const potongan = (adaBatas ? r.dibatasi : r.bebas).filter((b) => b.total > 0).sort((a, b) => b.total - a.total);
  const terbesar = [...r.dibatasi, ...r.bebas].filter((b) => b.total > 0).sort((a, b) => b.total - a.total).slice(0, 4);
  const terpakai = adaBatas ? r.terpakai : r.diLuar;
  if (!adaBatas && !terpakai) return null;
  const penuh = Math.max(r.batas, terpakai);
  const lewat = adaBatas && terpakai > r.batas;
  const persen = adaBatas ? Math.floor((terpakai / r.batas) * 100) : 0;
  const posisi = adaBatas && I.posisiPita({ terpakai, batas: r.batas, hari, jumlahHari });

  return html`
    <section aria-labelledby="j-pita">
      <h2 id="j-pita">${adaBatas ? 'Anggaran' : 'Pengeluaran'} ${I.namaBulan(bulan)}</h2>
      ${adaBatas
        ? html`<p class="pita-angka"><strong>${rupiah(terpakai)}</strong> terpakai dari anggaran ${rupiah(r.batas)}</p>`
        : html`<p class="pita-angka"><strong>${rupiah(terpakai)}</strong> keluar bulan ini</p>`}
      <div class="pita-bungkus">
        <div class="pita" aria-hidden="true">${potongan.map((b) => html`<span class="w-${I.ikonKategori(b.kategori)}" style="width:${persenLebar(b.total, penuh)}"></span>`)}</div>
        ${posisi && html`<span class="pita-hari" style="left:${posisi.hari.toFixed(2)}%" aria-hidden="true"></span>`}
      </div>
      ${lewat && html`<p class="pita-batas" style="width:${posisi.batas.toFixed(2)}%" aria-hidden="true"><span>Batas anggaran</span></p>
        <p class="pesan-lewat">Lewat ${rupiah(terpakai - r.batas)} dari anggaran bulan ini.</p>`}
      ${adaBatas && html`<p class="redup">${persen}% anggaran terpakai. Garis tegak menandai hari <span class="uang">ke-${hari}</span> dari ${jumlahHari}${lewat && ', dihitung sampai batas anggaran'}.</p>`}
      ${terbesar.length > 0 && html`<h3>Pengeluaran terbesar</h3>
        <ul class="legenda">${terbesar.map((b) => html`<li>${ikonUntuk(b.kategori)}<span>${b.kategori.nama}${!b.status && html` <span class="redup">tanpa batas</span>`}</span><span class="uang">${rupiah(b.total)}</span></li>`)}</ul>`}
      ${adaBatas && r.diLuar > 0 && html`<p class="redup">Di luar anggaran: ${rupiah(r.diLuar)}, dari kategori yang belum dibatasi.</p>`}
      <a class="tautan" href="#/anggaran">${adaBatas ? 'Lihat anggaran per kategori' : 'Atur batas anggaran'}</a>
    </section>`;
}

function halamanBeranda() {
  const bulan = I.hariIni().slice(0, 7);
  const total = I.totalJenis(I.padaBulan(S.transaksi, bulan));
  const anggaran = I.ringkasAnggaran(S.transaksi, S.kategori, bulan);
  const saldo = rupiah(I.hitungSaldo(S.transaksi, saldoAwal()));
  const terakhir = I.urutkan(S.transaksi).slice(0, 5);
  const p = S.pengaturan;
  const ingatkan = I.perluCadangan({ jumlahTransaksi: S.transaksi.length, cadanganTerakhir: p.cadanganTerakhir, perubahanPertama: p.perubahanPertama });
  return {
    judul: 'Beranda',
    kelas: 'beranda',
    kepala: html`<div class="kop">${kepala('Catatan Keuangan', { logo: true })}
      <p class="saldo"><span>Saldo</span><strong class="${saldo.length > 15 ? 'panjang' : ''}">${saldo}</strong></p></div>`,
    badan: html`
      <dl class="arus"><div><dt>Masuk bulan ini</dt><dd class="uang">${rupiah(total.masuk)}</dd></div><div><dt>Keluar bulan ini</dt><dd class="uang">${rupiah(total.keluar)}</dd></div></dl>
      ${peringatanLewat(anggaran)}
      ${ingatkan && html`<div class="ingatkan"><p>${p.cadanganTerakhir ? `Cadangan terakhir ${tanggalKalimat(p.cadanganTerakhir)}.` : 'Catatanmu belum pernah dicadangkan.'} Kalau data browser terhapus, catatan yang belum dicadangkan ikut hilang.</p><button class="tombol" type="button" data-aksi="ekspor">Ekspor sekarang</button></div>`}
      ${S.transaksi.length === 0
        ? html`<section class="mulai"><h2>Mulai mencatat</h2>
            <ol><li><strong>Isi saldo awal.</strong> Jumlahkan uang tunai, rekening, dan e-wallet yang kamu punya sekarang. <a class="tautan" href="#/pengaturan">${saldoAwal() ? 'Ubah saldo awal' : 'Isi saldo awal'}</a></li>
            <li><strong>Catat transaksi pertama.</strong> Cukup nominal dan kategori, sisanya boleh kosong. <a class="tautan" href="#/tambah">Tambah transaksi</a></li></ol></section>`
        : html`${kotakKategori(anggaran, bulan)}
          ${pitaBulan(anggaran, bulan)}
          <section aria-labelledby="j-akhir"><h2 id="j-akhir">Transaksi terakhir</h2>
          <ul class="daftar">${terakhir.map((t) => barisTransaksi(t, { tanggal: true }))}</ul>
          <a class="tautan" href="#/riwayat" data-tab="riwayat">Lihat semua riwayat</a></section>`}`,
  };
}

/* ---------- Riwayat ---------- */

function isiRiwayat() {
  const cocok = I.urutkan(I.saring(S.transaksi, S.kategori, saringan));
  const menyaring = saringan.kata.trim() || saringan.jenis || saringan.bulan;
  if (!cocok.length) {
    return menyaring
      ? html`<div class="kosong"><p>Tidak ada transaksi yang cocok.</p><button class="tombol" type="button" data-aksi="hapus-saringan">Hapus saringan</button></div>`
      : html`<div class="kosong"><p>Belum ada transaksi. Semua yang kamu catat akan muncul di sini, terbaru di atas.</p><a class="tombol" href="#/tambah">Tambah transaksi</a></div>`;
  }
  const total = I.totalJenis(cocok);
  const perHari = new Map();
  for (const t of cocok.slice(0, batasBaris)) perHari.set(t.tanggal, [...(perHari.get(t.tanggal) ?? []), t]);
  return html`
    <p class="hasil" role="status">${cocok.length} transaksi${total.masuk > 0 && html` · masuk ${rupiah(total.masuk)}`}${total.keluar > 0 && html` · keluar ${rupiah(total.keluar)}`}</p>
    ${[...perHari].map(([tgl, daftar]) => html`<section class="hari"><h2>${I.namaTanggal(tgl)}</h2><ul class="daftar">${daftar.map((t) => barisTransaksi(t))}</ul></section>`)}
    ${cocok.length > batasBaris && html`<button class="tombol lebar" type="button" data-aksi="lebih-banyak">Tampilkan ${Math.min(100, cocok.length - batasBaris)} lagi</button>`}`;
}

function halamanRiwayat() {
  const bulanAda = [...new Set(S.transaksi.map((t) => t.tanggal.slice(0, 7)))].sort().reverse();
  if (saringan.bulan && !bulanAda.includes(saringan.bulan)) saringan.bulan = '';
  const pilih = (v, kini) => v === kini && html`selected`;
  return {
    judul: 'Riwayat',
    kepala: kepala('Riwayat'),
    badan: html`
      <form class="saring" role="search" data-form="cari">
        <label class="kotak-cari">${ikon.cari}<span class="sembunyi">Cari transaksi</span><input id="cari" type="search" enterkeyhint="search" autocomplete="off" placeholder="Catatan, kategori, atau nominal" value="${saringan.kata}"></label>
        <label><span class="sembunyi">Jenis</span><select id="saring-jenis"><option value="">Semua jenis</option><option value="keluar" ${pilih('keluar', saringan.jenis)}>Pengeluaran</option><option value="masuk" ${pilih('masuk', saringan.jenis)}>Pemasukan</option></select></label>
        <label><span class="sembunyi">Bulan</span><select id="saring-bulan"><option value="">Semua bulan</option>${bulanAda.map((b) => html`<option value="${b}" ${pilih(b, saringan.bulan)}>${I.namaBulan(b)}</option>`)}</select></label>
      </form>
      <div id="hasil">${isiRiwayat()}</div>`,
  };
}

const gambarHasil = () => { const h = document.querySelector('#hasil'); if (h) h.innerHTML = isiRiwayat(); };

/* ---------- Tambah / ubah transaksi ---------- */

const pilihanKategori = (jenis, dipilih) => kategoriJenis(jenis).map((k) => html`
  <label class="pilihan"><input type="radio" name="kategori" value="${k.id}" ${k.id === dipilih && html`checked`}>${ikonUntuk(k)}<span>${k.nama}</span></label>`);

function halamanForm(id) {
  const t = id ? S.transaksi.find((x) => x.id === id) : null;
  if (id && !t) return null;
  const jenis = t?.jenis ?? 'keluar';
  const hari = I.hariIni();
  return {
    judul: t ? 'Ubah transaksi' : 'Tambah transaksi',
    kepala: kepala(t ? 'Ubah transaksi' : 'Tambah transaksi', { balik: true }),
    tab: false,
    kelas: 'halaman-form',
    badan: html`
      <form data-form="transaksi" data-id="${t?.id ?? ''}" novalidate>
        <fieldset class="saklar"><legend class="sembunyi">Jenis transaksi</legend>
          <label><input type="radio" name="jenis" value="keluar" ${jenis === 'keluar' && html`checked`}><span>Pengeluaran</span></label>
          <label><input type="radio" name="jenis" value="masuk" ${jenis === 'masuk' && html`checked`}><span>Pemasukan</span></label>
        </fieldset>
        <div class="isian"><label for="nominal">Nominal</label>
          <div class="kotak-uang besar"><span aria-hidden="true">Rp</span><input id="nominal" name="nominal" data-uang inputmode="numeric" autocomplete="off" placeholder="0" value="${I.tulisNominal(t?.nominal)}" aria-describedby="salah-nominal"></div>
          <p class="salah" id="salah-nominal" hidden></p></div>
        <fieldset class="isian"><legend>Kategori</legend><p class="salah" id="salah-kategori" tabindex="-1" hidden></p>
          <div class="pilihan-grup" id="pilihan-kategori">${pilihanKategori(jenis, t?.kategoriId)}</div></fieldset>
        <div class="isian"><label for="tanggal">Tanggal</label><input id="tanggal" name="tanggal" type="date" max="${hari}" value="${t?.tanggal ?? hari}" aria-describedby="salah-tanggal"><p class="salah" id="salah-tanggal" hidden></p></div>
        <div class="isian"><label for="catatan">Catatan <span class="redup">(boleh kosong)</span></label><input id="catatan" name="catatan" maxlength="${I.CATATAN_MAKS}" autocomplete="off" enterkeyhint="done" value="${t?.catatan ?? ''}"></div>
        ${t && html`<button class="tombol bahaya" type="button" data-aksi="hapus-transaksi" data-id="${t.id}">Hapus transaksi</button>`}
        <div class="kaki"><button class="tombol utama lebar" type="submit">${t ? 'Simpan perubahan' : 'Simpan pengeluaran'}</button></div>
      </form>`,
    sesudah: () => { if (!t) layar.querySelector('#nominal').focus({ preventScroll: true }); },
  };
}

function tandaiSalah(form, nama, pesan) {
  const p = form.querySelector(`#salah-${nama}`);
  const input = form.querySelector(`#${nama}`);
  p.textContent = pesan ?? '';
  p.hidden = !pesan;
  if (input) pesan ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  return Boolean(pesan);
}

async function kirimTransaksi(form) {
  const f = new FormData(form);
  const lama = S.transaksi.find((x) => x.id === form.dataset.id);
  const nominal = I.bacaNominal(f.get('nominal'));
  const tanggal = f.get('tanggal');
  const salah = [
    tandaiSalah(form, 'nominal', nominal ? null : 'Isi nominal lebih dari 0.') && '#nominal',
    tandaiSalah(form, 'kategori', f.get('kategori') ? null : 'Pilih satu kategori.') && '#salah-kategori',
    tandaiSalah(form, 'tanggal', !I.tanggalSah(tanggal) ? 'Isi tanggal transaksi.' : tanggal > I.hariIni() && tanggal !== lama?.tanggal ? 'Tanggal ini belum tiba. Pilih hari ini atau sebelumnya.' : null) && '#tanggal',
  ].filter(Boolean);
  if (salah.length) {
    form.querySelector(salah[0]).focus();
    // Pesan kategori harus terlihat, juga saat layar tergulir atau nominalnya ikut salah.
    if (salah.includes('#salah-kategori')) form.querySelector('#salah-kategori').scrollIntoView({ block: 'nearest' });
    return;
  }

  const t = {
    id: lama?.id ?? idBaru(),
    jenis: f.get('jenis'),
    nominal,
    kategoriId: f.get('kategori'),
    tanggal,
    catatan: f.get('catatan').trim(),
    dibuat: lama?.dibuat ?? Date.now(),
  };
  await D.simpanTransaksi(t);
  navigator.storage?.persist?.().catch(() => {});
  await segarkan();
  kembali();
  kabari(lama ? 'Perubahan disimpan.' : `${t.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran'} ${rupiah(nominal)} disimpan.`);
}

/* ---------- Anggaran ---------- */

function halamanAnggaran() {
  const bulan = I.hariIni().slice(0, 7);
  const r = I.ringkasAnggaran(S.transaksi, S.kategori, bulan);
  const urutan = { lewat: 0, hampir: 1, aman: 2 };
  const dibatasi = [...r.dibatasi].sort((a, b) => urutan[a.status] - urutan[b.status] || b.persen - a.persen);
  const sisaTotal = r.batas - r.terpakai;
  return {
    judul: 'Anggaran',
    kepala: kepala('Anggaran'),
    badan: html`
      ${dibatasi.length > 0
        ? html`<section aria-labelledby="j-batas"><h2 id="j-batas">${I.namaBulan(bulan)}</h2>
            <p class="pita-angka">${sisaTotal >= 0 ? html`Sisa <strong>${rupiah(sisaTotal)}</strong> dari ${rupiah(r.batas)}` : html`Lewat <strong>${rupiah(-sisaTotal)}</strong> dari ${rupiah(r.batas)}`}</p>
            <ul class="daftar">${dibatasi.map((b) => html`<li><a class="baris baris-anggaran ${b.status}" href="#/anggaran-ubah/${encodeURIComponent(b.kategori.id)}">
              ${ikonUntuk(b.kategori)}
              <span class="baris-teks"><span class="baris-nama">${b.kategori.nama}</span></span>
              <span class="status">${b.status === 'lewat' ? `Lewat ${rupiah(-b.sisa)}` : `Sisa ${rupiah(b.sisa)}`}</span>
              <span class="batang w-${I.ikonKategori(b.kategori)}" aria-hidden="true"><span style="width:${persenLebar(b.total, b.kategori.anggaran)}"></span></span>
              <span class="redup rincian">${rupiah(b.total)} dari ${rupiah(b.kategori.anggaran)} (${b.persen}%)</span>
            </a></li>`)}</ul></section>`
        : html`<div class="kosong"><p>Belum ada batas anggaran. Kamu yang menentukan angkanya: pilih kategori di bawah, lalu isi berapa paling banyak yang boleh keluar tiap bulan.</p></div>`}
      ${r.bebas.length > 0 && html`<section aria-labelledby="j-bebas"><h2 id="j-bebas">Belum dibatasi</h2>
        <ul class="daftar">${r.bebas.map((b) => html`<li><a class="baris" href="#/anggaran-ubah/${encodeURIComponent(b.kategori.id)}">${ikonUntuk(b.kategori)}
          <span class="baris-teks"><span class="baris-nama">${b.kategori.nama}</span>${b.total > 0 && html`<span class="redup">${rupiah(b.total)} bulan ini</span>`}</span><span class="ajakan">Atur batas</span></a></li>`)}</ul></section>`}
      <p class="redup catatan-kaki">Batas ini kamu tentukan sendiri. Ketuk kategori untuk mengubahnya. Hitungannya mulai lagi dari nol setiap tanggal 1.</p>`,
  };
}

/* ---------- Grafik ---------- */

function halamanGrafik() {
  const kini = I.hariIni().slice(0, 7);
  const bulan = bulanGrafik;
  const data = I.perKategori(I.padaBulan(S.transaksi, bulan), S.kategori);
  const total = data.reduce((a, d) => a + d.total, 0);
  const akhir = bulan > I.geserBulan(kini, -6) ? kini : bulan;
  const deret = [-5, -4, -3, -2, -1, 0].map((g) => {
    const b = I.geserBulan(akhir, g);
    return { b, total: I.totalJenis(I.padaBulan(S.transaksi, b)).keluar };
  });
  const tertinggi = Math.max(...deret.map((d) => d.total));
  return {
    judul: 'Grafik',
    kepala: kepala('Grafik'),
    badan: html`
      <div class="pilih-bulan"><button class="tombol-ikon" type="button" data-aksi="geser-bulan" data-geser="-1" aria-label="Bulan sebelumnya">${ikon.kiri}</button>
        <p aria-live="polite">${I.namaBulan(bulan)}</p>
        <button class="tombol-ikon" type="button" data-aksi="geser-bulan" data-geser="1" aria-label="Bulan berikutnya" ${bulan >= kini && html`disabled`}>${ikon.kanan}</button></div>
      <section aria-labelledby="j-kategori"><h2 id="j-kategori">Pengeluaran per kategori</h2>
        ${total > 0
          ? html`<p class="pita-angka"><strong>${rupiah(total)}</strong> keluar</p>
            <ul class="batang-daftar">${data.map((d) => html`<li class="w-${I.ikonKategori(d.kategori)}">
              <span class="baris-nama">${d.kategori.nama}</span><span class="uang">${rupiah(d.total)} <span class="redup persen">${d.total / total < 0.01 ? '<1' : Math.round((d.total / total) * 100)}%</span></span>
              <span class="batang" aria-hidden="true"><span style="width:${persenLebar(d.total, data[0].total)}"></span></span></li>`)}</ul>`
          : html`<p class="kosong">Tidak ada pengeluaran di bulan ini.</p>`}
      </section>
      <section aria-labelledby="j-bulanan"><h2 id="j-bulanan">Pengeluaran per bulan</h2>
        ${tertinggi > 0
          ? html`<ul class="kolom">${deret.map((d) => html`<li><button type="button" data-aksi="pilih-bulan" data-bulan="${d.b}" ${d.b === bulan && html`aria-current="true"`} aria-label="${I.namaBulan(d.b)}, keluar ${rupiah(d.total)}">
              <span class="kolom-ruang"><span class="kolom-angka">${d.total > 0 ? I.rupiahSingkat(d.total) : '0'}</span><span class="kolom-batang" style="height:${persenLebar(d.total * 0.86, tertinggi)}"></span></span>
              <span class="kolom-nama">${I.BULAN[Number(d.b.slice(5)) - 1].slice(0, 3)}</span></button></li>`)}</ul>
            <p class="redup">Ketuk satu bulan untuk melihat rinciannya.</p>`
          : html`<p class="kosong">Grafik muncul setelah ada pengeluaran yang dicatat.</p>`}
      </section>`,
  };
}

/* ---------- Kategori ---------- */

function halamanKategori(id, { fokusAnggaran = false } = {}) {
  const baru = id === 'baru-keluar' || id === 'baru-masuk';
  const k = baru ? null : cariKategori(id);
  if (!baru && !k) return null;
  const jenis = baru ? id.slice(5) : k.jenis;
  const judul = baru ? `Kategori ${jenis === 'keluar' ? 'pengeluaran' : 'pemasukan'} baru` : 'Ubah kategori';
  const lain = kategoriJenis(jenis).filter((x) => x.id !== id);
  return {
    judul,
    kepala: kepala(judul, { balik: true }),
    tab: false,
    kelas: 'halaman-form',
    badan: html`
      <form data-form="kategori" data-id="${k?.id ?? ''}" data-jenis="${jenis}" novalidate>
        <div class="isian"><label for="nama">Nama</label><input id="nama" name="nama" maxlength="${I.NAMA_KATEGORI_MAKS}" autocomplete="off" value="${k?.nama ?? ''}" aria-describedby="salah-nama"><p class="salah" id="salah-nama" hidden></p></div>
        ${jenis === 'keluar' && html`<div class="isian"><label for="anggaran">Batas per bulan</label>
          <div class="kotak-uang"><span aria-hidden="true">Rp</span><input id="anggaran" name="anggaran" data-uang inputmode="numeric" autocomplete="off" placeholder="Tanpa batas" value="${I.tulisNominal(k?.anggaran)}" aria-describedby="bantu-anggaran"></div>
          <p class="redup" id="bantu-anggaran">Tentukan sendiri berapa paling banyak yang boleh keluar tiap bulan. Kosongkan kalau tidak perlu dibatasi.</p></div>`}
        ${k && (lain.length > 0
          ? html`<button class="tombol bahaya" type="button" data-aksi="tanya-hapus-kategori" data-id="${k.id}">Hapus kategori</button>`
          : html`<p class="redup">Kategori ini tidak bisa dihapus karena tinggal satu-satunya.</p>`)}
        <div class="kaki"><button class="tombol utama lebar" type="submit">Simpan kategori</button></div>
      </form>`,
    sesudah: () => {
      if (baru) layar.querySelector('#nama').focus({ preventScroll: true });
      else if (fokusAnggaran) layar.querySelector('#anggaran')?.focus({ preventScroll: true });
    },
  };
}

async function kirimKategori(form) {
  const f = new FormData(form);
  const lama = cariKategori(form.dataset.id);
  const jenis = form.dataset.jenis;
  const nama = f.get('nama').trim();
  const kembar = kategoriJenis(jenis).some((k) => k.id !== lama?.id && k.nama.toLowerCase() === nama.toLowerCase());
  if (tandaiSalah(form, 'nama', !nama ? 'Isi nama kategori.' : kembar ? `Sudah ada kategori bernama ${nama}. Pakai nama lain.` : null)) return form.querySelector('#nama').focus();
  await D.simpanKategori({
    id: lama?.id ?? idBaru(),
    jenis,
    nama,
    warna: lama?.warna ?? 'abu',
    anggaran: jenis === 'keluar' ? I.bacaNominal(f.get('anggaran')) || null : null,
    urutan: lama?.urutan ?? Math.max(...S.kategori.map((k) => k.urutan)) + 1,
  });
  await segarkan();
  kembali();
  kabari(`Kategori ${nama} disimpan.`);
}

/* ---------- Pengaturan ---------- */

function halamanPengaturan() {
  const daftar = (jenis, judul) => html`<h3>${judul}</h3><ul class="daftar">${kategoriJenis(jenis).map((k) => html`<li><a class="baris" href="#/kategori/${encodeURIComponent(k.id)}">${ikonUntuk(k)}<span class="baris-teks"><span class="baris-nama">${k.nama}</span></span>${ikon.kanan}</a></li>`)}</ul>
    <a class="tautan" href="#/kategori/baru-${jenis}">Tambah kategori ${judul.toLowerCase()}</a>`;
  const c = S.pengaturan.cadanganTerakhir;
  return {
    judul: 'Pengaturan',
    kepala: kepala('Pengaturan', { balik: true }),
    tab: false,
    badan: html`
      <section aria-labelledby="j-saldo"><h2 id="j-saldo">Saldo awal</h2>
        <form data-form="saldo" novalidate><div class="isian"><label for="saldo-awal">Uang yang sudah ada sebelum mulai mencatat</label>
          <div class="sejajar"><div class="kotak-uang"><span aria-hidden="true">Rp</span><input id="saldo-awal" name="saldo" data-uang inputmode="numeric" autocomplete="off" placeholder="0" value="${I.tulisNominal(saldoAwal() || null)}" aria-describedby="bantu-saldo"></div><button class="tombol" type="submit">Simpan</button></div>
          <p class="redup" id="bantu-saldo">Gabungan tunai, rekening, dan e-wallet. Tidak dihitung sebagai pemasukan bulan ini.</p></div></form></section>
      <section aria-labelledby="j-cadangan"><h2 id="j-cadangan">Cadangan</h2>
        <p>Catatanmu hanya ada di HP ini. Ekspor secara berkala, lalu simpan berkasnya di luar HP, misalnya di Google Drive.</p>
        <p class="redup">${c ? `Cadangan terakhir: ${tanggalKalimat(c)}.` : 'Belum pernah dicadangkan.'}</p>
        <div class="tombol-grup"><button class="tombol utama" type="button" data-aksi="ekspor">Ekspor cadangan</button>
          <button class="tombol" type="button" data-aksi="pilih-berkas">Impor cadangan</button>
          <input type="file" id="berkas" accept=".json,application/json" hidden></div>
        <p class="salah" id="salah-berkas" role="alert" hidden></p></section>
      <section aria-labelledby="j-kat"><h2 id="j-kat">Kategori</h2>${daftar('keluar', 'Pengeluaran')}${daftar('masuk', 'Pemasukan')}</section>
      ${ajakanPasang && html`<section aria-labelledby="j-pasang"><h2 id="j-pasang">Pasang aplikasi</h2><p>Supaya bisa dibuka dari ikon di layar utama, seperti aplikasi biasa.</p><button class="tombol" type="button" data-aksi="pasang">Pasang di layar utama</button></section>`}
      <section aria-labelledby="j-hapus"><h2 id="j-hapus">Hapus semua data</h2><p>Mengosongkan transaksi, anggaran, dan saldo awal, lalu mengembalikan kategori bawaan.</p><button class="tombol bahaya" type="button" data-aksi="tanya-hapus-semua">Hapus semua data</button></section>`,
  };
}

const HALAMAN = {
  beranda: halamanBeranda,
  riwayat: halamanRiwayat,
  tambah: () => halamanForm(),
  ubah: (id) => (id ? halamanForm(id) : null),
  anggaran: halamanAnggaran,
  'anggaran-ubah': (id) => halamanKategori(id, { fokusAnggaran: true }),
  grafik: halamanGrafik,
  kategori: (id) => halamanKategori(id),
  pengaturan: halamanPengaturan,
};

/* ---------- Kabar singkat dan dialog ---------- */

let jedaKabar;
let aksiKabar = null;
function kabari(teks, { tombol, aksi, lama = 4000 } = {}) {
  clearTimeout(jedaKabar);
  aksiKabar = aksi ?? null;
  kabar.innerHTML = html`<div class="kabar-isi"><span>${teks}</span>${tombol && html`<button type="button" data-aksi="aksi-kabar">${tombol}</button>`}</div>`;
  jedaKabar = setTimeout(() => { kabar.innerHTML = ''; aksiKabar = null; }, tombol ? 8000 : lama);
}

function tanya({ judul, isi, tombol, aksi, bahaya = false }) {
  dialog.innerHTML = html`<h2 id="dialog-judul">${judul}</h2>${isi}
    <div class="tombol-grup"><button class="tombol" type="button" data-aksi="tutup-dialog" autofocus>Batal</button><button class="tombol ${bahaya ? 'bahaya' : 'utama'}" type="button" data-aksi="${aksi}">${tombol}</button></div>`;
  dialog.showModal();
}

/* ---------- Tindakan ---------- */

function unduh(nama, isi) {
  const url = URL.createObjectURL(new Blob([isi], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function bacaBerkas(input) {
  const berkas = input.files[0];
  input.value = '';
  if (!berkas) return;
  const p = layar.querySelector('#salah-berkas');
  const hasil = berkas.size > 50_000_000
    ? { ok: false, pesan: 'Berkas ini terlalu besar untuk cadangan Catatan Keuangan.' }
    : I.periksaCadangan(await berkas.text());
  p.hidden = hasil.ok;
  p.textContent = hasil.pesan ?? '';
  if (!hasil.ok) return;
  cadanganSiap = hasil;
  const baru = hasil.data.transaksi;
  const urut = I.urutkan(baru);
  tanya({
    judul: 'Ganti catatan di HP ini?',
    isi: html`<p>Berkas ini berisi ${baru.length} transaksi${urut.length > 0 && html`, dari ${tanggalKalimat(urut.at(-1).tanggal)} sampai ${tanggalKalimat(urut[0].tanggal)}`}.</p>
      <p>${S.transaksi.length > 0 ? `${S.transaksi.length} transaksi yang ada di HP ini akan diganti dan tidak bisa dikembalikan.` : 'Kategori, anggaran, dan saldo awal ikut diganti.'}</p>`,
    tombol: 'Ganti dengan cadangan',
    aksi: 'impor',
  });
}

const AKSI = {
  kembali,
  'tutup-dialog': () => dialog.close(),
  'aksi-kabar': () => { const a = aksiKabar; kabar.innerHTML = ''; aksiKabar = null; return a?.(); },
  'lebih-banyak': () => { batasBaris += 100; gambarHasil(); },
  'hapus-saringan': () => { saringan = { kata: '', jenis: '', bulan: '' }; gambar(); },
  'geser-bulan': (el) => {
    bulanGrafik = I.geserBulan(bulanGrafik, Number(el.dataset.geser));
    gambar();
    const tombol = layar.querySelector(`[data-geser="${el.dataset.geser}"]`);
    (tombol.disabled ? layar.querySelector('[data-geser="-1"]') : tombol).focus({ preventScroll: true });
  },
  'pilih-bulan': (el) => {
    bulanGrafik = el.dataset.bulan;
    gambar();
    layar.querySelector(`[data-bulan="${bulanGrafik}"]`)?.focus({ preventScroll: true });
  },
  'hapus-transaksi': async (el) => {
    const t = S.transaksi.find((x) => x.id === el.dataset.id);
    await D.hapusTransaksi(t.id);
    await segarkan();
    kembali();
    kabari('Transaksi dihapus.', {
      tombol: 'Urungkan',
      aksi: async () => {
        // Kategorinya bisa saja sudah dihapus di sela waktu ini.
        const kategoriId = cariKategori(t.kategoriId)?.id ?? kategoriJenis(t.jenis)[0].id;
        await D.simpanTransaksi({ ...t, kategoriId });
        await segarkan();
        if (!layar.querySelector('form[data-form="transaksi"], form[data-form="kategori"]')) gambar({ jagaGulir: true });
        kabari('Transaksi dikembalikan.');
      },
    });
  },
  'tanya-hapus-kategori': (el) => {
    const k = cariKategori(el.dataset.id);
    const lain = kategoriJenis(k.jenis).filter((x) => x.id !== k.id);
    const dipakai = S.transaksi.filter((t) => t.kategoriId === k.id).length;
    kategoriDihapus = k.id;
    tanya({
      judul: `Hapus kategori ${k.nama}?`,
      isi: dipakai > 0
        ? html`<p>${dipakai} transaksi di kategori ini tidak ikut terhapus, dan saldomu tetap sama. Pilih kategori barunya.</p>
          <div class="isian"><label for="pindah">Pindahkan transaksi ke</label><select id="pindah">${lain.map((x) => html`<option value="${x.id}" ${x.nama === 'Lainnya' && html`selected`}>${x.nama}</option>`)}</select></div>`
        : html`<p>Kategori ini belum dipakai di transaksi mana pun.</p>`,
      tombol: dipakai > 0 ? 'Pindahkan dan hapus' : 'Hapus kategori',
      aksi: 'hapus-kategori',
      bahaya: true,
    });
  },
  'hapus-kategori': async () => {
    const k = cariKategori(kategoriDihapus);
    const tujuan = dialog.querySelector('#pindah')?.value ?? kategoriJenis(k.jenis).find((x) => x.id !== k.id).id;
    await D.hapusKategori(k.id, tujuan);
    dialog.close();
    await segarkan();
    kembali();
    kabari(`Kategori ${k.nama} dihapus.`);
  },
  ekspor: async () => {
    unduh(`catatan-keuangan-${I.hariIni()}.json`, JSON.stringify(I.buatCadangan({ ...S, saldoAwal: saldoAwal() }), null, 1));
    await D.catatCadangan();
    await segarkan();
    gambar({ jagaGulir: true });
    kabari('Cadangan masuk ke folder Download. Pindahkan salinannya ke luar HP, misalnya ke Google Drive.', { lama: 8000 });
  },
  'pilih-berkas': () => layar.querySelector('#berkas').click(),
  impor: async () => {
    await D.gantiSemua(cadanganSiap.data, cadanganSiap.tanggal);
    const n = cadanganSiap.data.transaksi.length;
    cadanganSiap = null;
    dialog.close();
    await segarkan();
    gambar({ jagaGulir: true });
    kabari(`${n} transaksi diimpor.`);
  },
  'tanya-hapus-semua': () => tanya({
    judul: 'Hapus semua data?',
    isi: html`<p>${S.transaksi.length} transaksi, anggaran, dan saldo awal akan hilang dari HP ini dan tidak bisa dikembalikan, kecuali kamu punya berkas cadangan.</p>`,
    tombol: 'Hapus semua',
    aksi: 'hapus-semua',
    bahaya: true,
  }),
  'hapus-semua': async () => {
    await D.hapusSemua();
    dialog.close();
    await segarkan();
    gambar();
    kabari('Semua data dihapus.');
  },
  pasang: async () => {
    const a = ajakanPasang;
    ajakanPasang = null;
    await a?.prompt();
    gambar({ jagaGulir: true });
  },
  'muat-ulang': () => location.reload(),
};

const FORM = {
  transaksi: kirimTransaksi,
  kategori: kirimKategori,
  cari: () => document.activeElement?.blur(),
  saldo: async (form) => {
    await D.simpanSaldoAwal(I.bacaNominal(new FormData(form).get('saldo')) ?? 0);
    await segarkan();
    document.activeElement?.blur();
    kabari('Saldo awal disimpan.');
  },
};

// Menjalankan tindakan sekali saja walaupun tombol diketuk berkali-kali.
let sibuk = false;
async function jalankan(kerja) {
  if (sibuk) return;
  sibuk = true;
  try { await kerja(); } catch (e) {
    console.error(e);
    kabari(e?.name === 'QuotaExceededError'
      ? 'Belum tersimpan karena penyimpanan HP penuh. Kosongkan sedikit ruang, lalu coba lagi.'
      : 'Belum tersimpan. Coba lagi, atau tutup dan buka kembali aplikasi.', { lama: 8000 });
  } finally { sibuk = false; }
}

document.addEventListener('click', (e) => {
  const tombol = e.target.closest('[data-aksi]');
  if (tombol) return void jalankan(() => AKSI[tombol.dataset.aksi](tombol));
  const a = e.target.closest('a[href^="#/"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  if (a.dataset.tab) bukaTab(a.dataset.tab);
  else pindah(a.getAttribute('href').slice(2));
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const kirim = FORM[e.target.dataset.form];
  if (kirim) jalankan(() => kirim(e.target));
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.matches('[data-uang]')) {
    // Beri titik ribuan sambil mengetik tanpa membuat kursor melompat.
    const angkaKanan = el.value.slice(el.selectionEnd).replace(/\D/g, '').length;
    el.value = I.tulisNominal(I.bacaNominal(el.value));
    let pos = el.value.length;
    for (let sisa = angkaKanan; sisa > 0 && pos > 0; pos--) if (/\d/.test(el.value[pos - 1])) sisa--;
    el.setSelectionRange(pos, pos);
  }
  if (el.id === 'cari') { saringan.kata = el.value; batasBaris = 100; gambarHasil(); }
  if (el.hasAttribute('aria-invalid')) tandaiSalah(el.form, el.id, null);
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'saring-jenis') { saringan.jenis = el.value; batasBaris = 100; gambarHasil(); }
  if (el.id === 'saring-bulan') { saringan.bulan = el.value; batasBaris = 100; gambarHasil(); }
  if (el.id === 'berkas') jalankan(() => bacaBerkas(el));
  if (el.name === 'kategori') tandaiSalah(el.form, 'kategori', null);
  if (el.name === 'jenis') {
    const asal = S.transaksi.find((t) => t.id === el.form.dataset.id);
    layar.querySelector('#pilihan-kategori').innerHTML = html`${pilihanKategori(el.value, asal?.kategoriId)}`;
    if (!asal) el.form.querySelector('[type=submit]').textContent = el.value === 'masuk' ? 'Simpan pemasukan' : 'Simpan pengeluaran';
  }
});

addEventListener('popstate', () => {
  gulir.set(ruteTampil, scrollY);
  if (dialog.open) dialog.close();
  gambar();
});

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  ajakanPasang = e;
  if (ruteSekarang() === 'pengaturan') gambar({ jagaGulir: true });
});

// Aplikasi yang dibiarkan terbuka semalaman harus tahu kalau hari sudah berganti.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || hariTampil === I.hariIni()) return;
  if (!layar.querySelector('form:not([role=search])')) gambar({ jagaGulir: true });
});

async function mulai() {
  history.scrollRestoration = 'manual';
  if (!history.state) history.replaceState({ dalam: 0 }, '', location.hash || '#/beranda');
  try {
    await D.buka(async () => {
      await segarkan();
      if (!layar.querySelector('form:not([role=search])')) gambar({ jagaGulir: true });
    });
    await segarkan();
    gambar();
  } catch (e) {
    console.error(e);
    layar.innerHTML = html`<main class="kosong gagal-buka"><h1>Catatan tidak bisa dibuka</h1><p>Browser menolak akses ke penyimpanan. Pastikan kamu tidak memakai mode samaran dan ruang penyimpanan HP masih ada, lalu muat ulang.</p><button class="tombol utama" type="button" data-aksi="muat-ulang">Muat ulang</button></main>`;
  }
}

// Mode tanpa internet. Di laptop hanya aktif lewat alamat ?sw supaya tidak mengganggu saat mengubah kode.
async function siapkanTanpaInternet() {
  const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!('serviceWorker' in navigator) || (lokal && !new URLSearchParams(location.search).has('sw'))) return;
  const sudahAda = Boolean(navigator.serviceWorker.controller);
  const daftar = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const tawarkan = (sw) => kabari('Versi baru aplikasi sudah siap.', { tombol: 'Muat ulang', aksi: () => sw.postMessage('pakai-sekarang') });
  if (daftar.waiting && sudahAda) tawarkan(daftar.waiting);
  daftar.addEventListener('updatefound', () => {
    const sw = daftar.installing;
    sw?.addEventListener('statechange', () => { if (sw.state === 'installed' && navigator.serviceWorker.controller) tawarkan(sw); });
  });
  if (sudahAda) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
}

mulai();
siapkanTanpaInternet().catch(console.error);
