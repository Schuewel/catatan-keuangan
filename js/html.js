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
  turun: garis('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  naik: garis('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  awas: garis('<path d="M12 4.5 21 19.5H3zM12 10v4.5M12 17v.1"/>'),
  cari: garis('<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4.5 4.5"/>'),
};

// Ikon menu bawah: bentuk padat satu warna, mengikuti warna tulisannya. .lubang dan .jarum sewarna latar menu.
const padat = (isi) => new Aman(`<svg class="ikon ikon-menu" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${isi}</svg>`);
export const ikonMenu = {
  beranda: padat('<path d="M14.5 3.7 3.3 13.3c-1.2 1-.6 2.9 1 2.9H6v10.3A2.5 2.5 0 0 0 8.5 29h15a2.5 2.5 0 0 0 2.5-2.5V16.2h1.7c1.6 0 2.2-1.9 1-2.9L17.5 3.7a2.3 2.3 0 0 0-3 0z"/><path class="lubang" d="M12.8 29v-5.8a3.2 3.2 0 0 1 6.4 0V29z"/>'),
  riwayat: padat('<circle cx="16" cy="16" r="13"/><path class="jarum" d="M16 8.8v7.7l4.8 3"/>'),
  anggaran: padat('<path d="M6.5 8.2 20.4 3.2a2.4 2.4 0 0 1 3.2 2.2v2.8z"/><rect x="3" y="9.8" width="26" height="19.2" rx="3.6"/><path class="lubang" d="M29.5 16h-5.8a3.4 3.4 0 0 0 0 6.8h5.8z"/><circle cx="24.3" cy="19.4" r="1.5"/>'),
  grafik: padat('<rect x="3.5" y="17" width="7" height="12" rx="1.8"/><rect x="12.5" y="10.5" width="7" height="18.5" rx="1.8"/><rect x="21.5" y="3.5" width="7" height="25.5" rx="1.8"/>'),
};

// Gambar kategori. Namanya selalu tertulis di sebelahnya, jadi alt dikosongkan.
export const gambarKategori = (nama) => new Aman(`<img class="ikon-kategori" src="ikon/${nama}.png" width="44" height="44" alt="">`);
