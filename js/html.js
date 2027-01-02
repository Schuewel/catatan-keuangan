// Penyusun HTML yang otomatis mengamankan teks dari pengguna.
class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }

const GANTI = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const olah = (v) => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (Array.isArray(v)) return v.map(olah).join('');
  if (v instanceof Aman) return v.s;
  return String(v).replace(/[&<>"']/g, (c) => GANTI[c]);
};

export const html = (potongan, ...nilai) =>
  new Aman(potongan.reduce((a, p, i) => a + p + (i < nilai.length ? olah(nilai[i]) : ''), ''));

const garis = (isi) => new Aman(`<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${isi}</svg>`);

export const ikon = {
  tambah: garis('<path d="M12 5v14M5 12h14"/>'),
  setelan: garis('<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="8.8" cy="17" r="2.3"/>'),
  kembali: garis('<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>'),
  kiri: garis('<path d="m14.5 6-6 6 6 6"/>'),
  kanan: garis('<path d="m9.5 6 6 6-6 6"/>'),
  awas: garis('<path d="M12 4.5 21 19.5H3zM12 10v4.5M12 17v.1"/>'),
  cari: garis('<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4.5 4.5"/>'),
};

// Ikon menu bawah: .i1 isi utama, .i2 isi terang, .sela jarak antarbagian, .pita garis tebal berwarna.
// Warnanya diatur di gaya.css.
const isian = (isi) => new Aman(`<svg class="ikon ikon-menu" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${isi}</svg>`);
export const ikonMenu = {
  // Rumah bercerobong
  beranda: isian(`<path class="i2" d="M22 11V5.3a1 1 0 0 1 1-1h2.2a1 1 0 0 1 1 1V14"/>
    <path class="i2" d="M6 14v13a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V14L16 5.5z"/>
    <path class="i1" d="M12.3 29v-5.3a3.7 3.7 0 0 1 7.4 0V29z"/>
    <path class="i1" d="M14.5 3.6 2.7 13.7a2 2 0 0 0 2.6 3L16 7.6l10.7 9.1a2 2 0 0 0 2.6-3L17.5 3.6a2.3 2.3 0 0 0-3 0z"/>
    <circle class="i1" cx="16" cy="14.6" r="2.1"/>`),
  // Jam dan struk
  riwayat: isian(`<path class="tepi" d="M13.5 27a10.3 10.3 0 1 1 8.6-16"/><path class="pita" d="M13.5 27a10.3 10.3 0 1 1 8.6-16"/>
    <path class="i1" d="M25.3 14.3 18.7 12.3l5.6-4.5z"/>
    <rect class="i1" x="10.6" y="1.4" width="5.8" height="2.8" rx="1"/>
    <path d="M13.5 11.3v5.5l-2.7 2.5"/>
    <path class="sela" d="M17.3 17.3h11.2v12.2H17.3z"/>
    <path class="i2" d="M17 18.3a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5v10.6a1.5 1.5 0 0 1-1.5 1.5h-10a1.5 1.5 0 0 1-1.5-1.5z"/>
    <path d="M20.3 20.7h6.4M20.3 23.7h6.4M20.3 26.7h3.6"/>`),
  // Kantong uang, koin, dan sasaran
  anggaran: isian(`<circle class="i1" cx="13.5" cy="6.7" r="5"/><path d="m12 7.9 3-3"/>
    <path class="i2" d="M6.7 13.5C3.4 16.2 1.8 19.2 1.8 22.5c0 4.6 3.7 7 11.7 7s11.7-2.4 11.7-7c0-3.3-1.6-6.3-4.9-9z"/>
    <path class="i2" d="M5 10h17c1 0 1.5 1 .9 1.8l-1.3 1.7a1.5 1.5 0 0 1-1.2.6H6.6a1.5 1.5 0 0 1-1.2-.6l-1.3-1.7C3.5 11 4 10 5 10z"/>
    <circle class="sela" cx="23.7" cy="23.3" r="5.8"/><circle class="i1" cx="23.7" cy="23.3" r="6"/><circle class="i2" cx="23.7" cy="23.3" r="2.7"/>
    <path d="m23.7 23.3 6.3-6.3"/>`),
  // Batang dan garis naik
  grafik: isian(`<path class="i2" d="M3.8 28.8v-5.3a1.2 1.2 0 0 1 1.2-1.2h2.3a1.2 1.2 0 0 1 1.2 1.2v5.3z"/>
    <path class="i1" d="M10.4 28.8V17.6a1.2 1.2 0 0 1 1.2-1.2h2.3a1.2 1.2 0 0 1 1.2 1.2v11.2z"/>
    <path class="i2" d="M17 28.8v-8.6a1.2 1.2 0 0 1 1.2-1.2h2.3a1.2 1.2 0 0 1 1.2 1.2v8.6z"/>
    <path class="i1" d="M23.6 28.8V13.4a1.2 1.2 0 0 1 1.2-1.2h2.3a1.2 1.2 0 0 1 1.2 1.2v15.4z"/>
    <path d="M1.8 28.8h28.4M4 16.2c2.7-3.3 5.2-5.9 8-5.2 3.2.8 6.3 2.6 11.3-3.6"/>
    <circle class="i1" cx="25" cy="5.2" r="2.7"/>`),
};

// Gambar kategori. Namanya selalu tertulis di sebelahnya, jadi alt dikosongkan.
export const gambarKategori = (nama) => new Aman(`<img class="ikon-kategori" src="ikon/${nama}.png" width="44" height="44" alt="">`);
