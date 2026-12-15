// Eksport ofert do statycznych plików JSON, które czyta strona (web/index.html).
// Użycie: node src/export.js [katalog]   (domyślnie ../web/data)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CITIES, AREAS } from './config.js';
import { getDb } from './db.js';
import { SOURCE_LABELS } from './sources/index.js';

export function exportStatic(outDir = resolve(import.meta.dirname, '../../web/data')) {
  const db = getDb();
  mkdirSync(outDir, { recursive: true });
  const updatedAt = new Date().toISOString();
  const cities = [];

  const targets = [...CITIES.map((c) => ({ ...c, kind: 'mieszkanie' })), ...AREAS];
  for (const c of targets) {
    const rows = db.prepare('SELECT * FROM listings WHERE city = ?').all(c.slug);
    // Miasta z mieszkaniami pokazujemy tylko z ofertami; obszary domów/działek zawsze (nawet puste).
    if (!rows.length && !c.center) continue;
    const items = rows.map((r) => ({
      id: r.id,
      t: r.title,
      d: (r.description || '').replace(/\s+/g, ' ').slice(0, 700),
      p: r.price,
      pm: r.price_max,
      a: r.area,
      ppm: r.price_per_m2,
      r: r.rooms,
      f: r.floor,
      s: r.street,
      ds: r.district,
      at: r.created_at || r.first_seen,
      n: r.first_seen,
      img: r.image,
      k: r.kind || 'mieszkanie',
      loc: r.loc || null,
      km: r.dist != null ? Math.round(r.dist * 10) / 10 : null,
      pl: r.plot || null,
      src: JSON.parse(r.sources_json).map((s) => [SOURCE_LABELS[s.source] || s.source, s.price, s.url]),
    }));
    writeFileSync(join(outDir, `${c.slug}.json`), JSON.stringify({ city: c.slug, updatedAt, items }));
    cities.push({ slug: c.slug, name: c.name, count: items.length, kind: c.kind, ...(c.center ? { radius: c.radiusKm } : {}) });
  }

  // Stan ostatniego importu z każdego serwisu — strona pokazuje go w „Status danych".
  const sources = db.prepare(`
    SELECT source, SUM(fetched) fetched, MAX(finished_at) at,
      GROUP_CONCAT(DISTINCT CASE WHEN error IS NOT NULL THEN city || ': ' || error END) errors
    FROM ingest_log l
    WHERE finished_at = (SELECT MAX(finished_at) FROM ingest_log WHERE source = l.source AND city = l.city)
    GROUP BY source`).all().map((s) => ({
    source: SOURCE_LABELS[s.source] || s.source, fetched: s.fetched, at: s.at, errors: s.errors || null,
  }));

  writeFileSync(join(outDir, 'cities.json'), JSON.stringify(cities));
  writeFileSync(join(outDir, 'meta.json'), JSON.stringify({ updatedAt, sources }));
  return { cities: cities.length, dir: outDir };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = exportStatic(process.argv[2] ? resolve(process.argv[2]) : undefined);
  console.log(`Zapisano dane ${r.cities} miast do ${r.dir}`);
}
