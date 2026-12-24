import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { hitungVersi } from './versi.mjs';

test('versi di sw.js sesuai isi aplikasi (kalau gagal, jalankan: npm run versi)', () => {
  const { seharusnya, tertulis } = hitungVersi();
  assert.equal(tertulis, seharusnya);
});

test('semua berkas aplikasi ikut disimpan untuk mode tanpa internet', () => {
  const { berkas } = hitungVersi();
  for (const folder of ['js', 'css', 'ikon']) {
    for (const f of readdirSync(new URL(`../${folder}`, import.meta.url))) assert.ok(berkas.includes(`${folder}/${f}`), `${folder}/${f} belum ada di daftar`);
  }
});
