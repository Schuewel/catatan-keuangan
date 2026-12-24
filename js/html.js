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
  beranda: garis('<path d="M4 11 12 4.5 20 11v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  riwayat: garis('<path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4 6.5h.5M4 12h.5M4 17.5h.5"/>'),
  tambah: garis('<path d="M12 5v14M5 12h14"/>'),
  anggaran: garis('<path d="M4.5 18a8.5 8.5 0 1 1 15 0M12 14.5l3.5-4.5"/><circle cx="12" cy="15.5" r="1.2"/>'),
  grafik: garis('<path d="M4 20h16M7 16.5v-5M12 16.5V5M17 16.5V9"/>'),
  setelan: garis('<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="8.8" cy="17" r="2.3"/>'),
  kembali: garis('<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>'),
  kiri: garis('<path d="m14.5 6-6 6 6 6"/>'),
  kanan: garis('<path d="m9.5 6 6 6-6 6"/>'),
  cari: garis('<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4.5 4.5"/>'),
};

// Lembar kecil berwarna sebagai penanda kategori.
export const lembar = (warna) => new Aman(
  `<svg class="lembar w-${warna}" viewBox="0 0 30 19" aria-hidden="true" focusable="false"><rect width="30" height="19" rx="3"/><circle cx="19.5" cy="9.5" r="4.6"/><path d="M4 5.2h6M4 13.8h3.5"/></svg>`);
