// Menghitung sidik isi berkas aplikasi. Kalau isinya berubah, versinya ikut berubah
// sehingga HP tahu ada pembaruan. Pakai: npm run versi
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const akar = new URL('../', import.meta.url);
const baca = (b) => readFileSync(new URL(b, akar));

export function hitungVersi() {
  const sw = baca('sw.js').toString();
  const berkas = [...sw.match(/const BERKAS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => (m[1] === './' ? 'index.html' : m[1]));
  const h = createHash('sha256');
  for (const b of berkas) h.update(b).update(b.endsWith('.png') ? baca(b) : baca(b).toString().replaceAll('\r\n', '\n'));
  h.update(sw.replace(/const VERSI = '.*';/, '').replaceAll('\r\n', '\n'));
  return { seharusnya: h.digest('hex').slice(0, 10), tertulis: sw.match(/const VERSI = '(.*)';/)[1], berkas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { seharusnya } = hitungVersi();
  writeFileSync(new URL('sw.js', akar), baca('sw.js').toString().replace(/const VERSI = '.*';/, `const VERSI = '${seharusnya}';`));
  console.log(`Versi aplikasi: ${seharusnya}`);
}
