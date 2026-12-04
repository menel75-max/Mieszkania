// Tryb „wszystko na telefonie" (np. Termux na Androidzie) lub na dowolnym komputerze:
// pobiera oferty, zapisuje je jako pliki JSON i serwuje stronę z folderu web/.
//
//   CITIES="warszawa krakow" npm run web       → http://localhost:8080
//   npm run web-demo                           → to samo na danych testowych
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { CITIES, CONFIG, cityBySlug } from './config.js';
import { ingestCity } from './ingest.js';
import { exportStatic } from './export.js';

const WEB = resolve(import.meta.dirname, '../../web');
const PORT = Number(process.env.WEB_PORT || 8080);
const mock = process.argv.includes('--mock');
const cities = mock ? CITIES : (process.env.CITIES || 'warszawa').split(/[\s,]+/).map(cityBySlug).filter(Boolean);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain',
};

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = normalize(join(WEB, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(WEB)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Nie znaleziono');
  }
}).listen(PORT, () => console.log(`Strona: http://localhost:${PORT}`));

let running = false;
async function refresh() {
  if (running) return;
  running = true;
  try {
    for (const c of cities) {
      const r = await ingestCity(c, mock ? { sources: ['mock'], log: () => {} } : {});
      console.log(`[${c.slug}] ${r.offers} ogłoszeń → ${r.listings} mieszkań`);
    }
    exportStatic(join(WEB, 'data'));
  } catch (e) {
    console.error('Błąd odświeżania:', e.message);
  } finally {
    running = false;
  }
}

await refresh();
if (CONFIG.refreshMinutes > 0 && !mock) setInterval(refresh, CONFIG.refreshMinutes * 60e3);
