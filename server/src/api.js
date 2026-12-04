import { createServer } from 'node:http';
import { CITIES, CONFIG, cityBySlug } from './config.js';
import { getDb } from './db.js';
import { ingestCity } from './ingest.js';
import { SOURCE_LABELS } from './sources/index.js';

const SORTS = {
  newest: 'created_at DESC',
  price_asc: 'price ASC',
  price_desc: 'price DESC',
  ppm_asc: 'price_per_m2 ASC',
  ppm_desc: 'price_per_m2 DESC',
  area_asc: 'area ASC',
  area_desc: 'area DESC',
};

const rowToListing = (r, full = false) => ({
  id: r.id,
  city: r.city,
  title: r.title,
  ...(full ? { description: r.description, lat: r.lat, lng: r.lng } : {}),
  price: r.price,
  priceMax: r.price_max,
  area: r.area,
  pricePerM2: r.price_per_m2,
  rooms: r.rooms,
  floor: r.floor,
  street: r.street,
  district: r.district,
  image: r.image,
  createdAt: r.created_at,
  sources: JSON.parse(r.sources_json).map((s) => ({ ...s, label: SOURCE_LABELS[s.source] || s.source })),
});

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': status === 200 ? 'public, max-age=60' : 'no-store',
  });
  res.end(JSON.stringify(body));
}

export function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const db = getDb();
  const p = url.searchParams;

  if (req.method === 'GET' && url.pathname === '/api/cities') {
    const counts = Object.fromEntries(
      db.prepare('SELECT city, COUNT(*) n FROM listings GROUP BY city').all().map((r) => [r.city, r.n]),
    );
    return send(res, 200, CITIES.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] || 0 })));
  }

  if (req.method === 'GET' && url.pathname === '/api/listings') {
    const city = p.get('city') || 'warszawa';
    if (!cityBySlug(city)) return send(res, 400, { error: 'Nieznane miasto' });
    const order = SORTS[p.get('sort')] || SORTS.newest;
    const limit = Math.min(Number(p.get('limit')) || 20, 100);
    const page = Math.max(Number(p.get('page')) || 1, 1);

    const where = ['city = ?'];
    const args = [city];
    const range = (param, col, op) => {
      const v = Number(p.get(param));
      if (p.get(param) && Number.isFinite(v)) { where.push(`${col} ${op} ?`); args.push(v); }
    };
    range('minPrice', 'price', '>='); range('maxPrice', 'price', '<=');
    range('minArea', 'area', '>='); range('maxArea', 'area', '<=');
    // Wielokrotny wybór, np. rooms=2,3,4 — najwyższa wartość oznacza „i więcej" (4+ pokoi, 5+ piętro).
    const multi = (param, col, plusFrom) => {
      if (!p.get(param)) return;
      const vals = p.get(param).split(',').map(Number).filter(Number.isFinite);
      if (!vals.length) return;
      const plus = vals.includes(plusFrom);
      where.push(`(${col} IN (${vals.map(() => '?').join(',')})${plus ? ` OR ${col} > ${plusFrom}` : ''})`);
      args.push(...vals);
    };
    multi('rooms', 'rooms', 4);
    multi('floors', 'floor', 5);
    range('minFloor', 'floor', '>='); range('maxFloor', 'floor', '<=');
    range('maxDays', "julianday('now') - julianday(created_at)", '<=');

    const w = where.join(' AND ');
    const total = db.prepare(`SELECT COUNT(*) n FROM listings WHERE ${w}`).get(...args).n;
    const rows = db.prepare(`SELECT * FROM listings WHERE ${w} ORDER BY ${order} NULLS LAST, id LIMIT ? OFFSET ?`)
      .all(...args, limit, (page - 1) * limit);
    return send(res, 200, { total, page, pages: Math.ceil(total / limit), items: rows.map((r) => rowToListing(r)) });
  }

  const m = url.pathname.match(/^\/api\/listings\/(.+)$/);
  if (req.method === 'GET' && m) {
    const row = db.prepare('SELECT * FROM listings WHERE id = ?').get(decodeURIComponent(m[1]));
    return row ? send(res, 200, rowToListing(row, true)) : send(res, 404, { error: 'Nie znaleziono' });
  }

  if (req.method === 'POST' && url.pathname === '/api/refresh') {
    if (!CONFIG.adminToken || req.headers.authorization !== `Bearer ${CONFIG.adminToken}`) {
      return send(res, 401, { error: 'Brak uprawnień' });
    }
    const city = cityBySlug(p.get('city'));
    if (!city) return send(res, 400, { error: 'Nieznane miasto' });
    ingestCity(city).catch((e) => console.error(e));
    return send(res, 202, { status: 'started' });
  }

  if (url.pathname === '/health') return send(res, 200, { ok: true });
  return send(res, 404, { error: 'Nie znaleziono' });
}

async function refreshAll() {
  for (const c of CITIES) {
    try { await ingestCity(c); } catch (e) { console.error(`[${c.slug}]`, e.message); }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer((req, res) => {
    try { handle(req, res); } catch (e) { console.error(e); send(res, 500, { error: 'Błąd serwera' }); }
  }).listen(CONFIG.port, () => console.log(`API: http://localhost:${CONFIG.port}/api/listings?city=warszawa`));
  if (CONFIG.refreshMinutes > 0) {
    setInterval(refreshAll, CONFIG.refreshMinutes * 60e3);
  }
}
