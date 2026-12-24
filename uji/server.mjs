// Server kecil untuk mencoba aplikasi di laptop: node uji/server.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const akar = fileURLToPath(new URL('..', import.meta.url));
const jenis = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const port = Number(process.env.PORT) || 4173;

createServer(async (req, res) => {
  const jalur = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const berkas = normalize(join(akar, jalur.endsWith('/') ? `${jalur}index.html` : jalur));
  try {
    if (!berkas.startsWith(akar) || berkas.includes(`${sep}.`)) throw new Error('di luar folder');
    const isi = await readFile(berkas);
    res.writeHead(200, { 'content-type': `${jenis[extname(berkas)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' }).end(isi);
  } catch {
    res.writeHead(404).end('Tidak ditemukan');
  }
}).listen(port, '127.0.0.1', () => console.log(`Buka http://localhost:${port}`));
