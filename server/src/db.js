import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { CONFIG } from './config.js';

let db;

export function getDb(path = CONFIG.dbPath) {
  if (db) return db;
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY, source TEXT NOT NULL, source_id TEXT NOT NULL, url TEXT,
      city TEXT NOT NULL, title TEXT, description TEXT, price INTEGER, area REAL,
      rooms INTEGER, floor INTEGER, street TEXT, district TEXT, lat REAL, lng REAL,
      image TEXT, created_at TEXT, external_ref TEXT, agency TEXT,
      first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
      kind TEXT DEFAULT 'mieszkanie', locality TEXT, loc TEXT, dist REAL, plot REAL
    );
    CREATE INDEX IF NOT EXISTS offers_city ON offers(city, active);

    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY, city TEXT NOT NULL, title TEXT, description TEXT,
      price INTEGER, price_max INTEGER, area REAL, price_per_m2 INTEGER, rooms INTEGER,
      floor INTEGER, street TEXT, district TEXT, lat REAL, lng REAL, image TEXT,
      created_at TEXT, first_seen TEXT, source_count INTEGER, sources_json TEXT,
      kind TEXT DEFAULT 'mieszkanie', loc TEXT, dist REAL, plot REAL
    );
    CREATE INDEX IF NOT EXISTS listings_city_price ON listings(city, price);
    CREATE INDEX IF NOT EXISTS listings_city_ppm ON listings(city, price_per_m2);
    CREATE INDEX IF NOT EXISTS listings_city_date ON listings(city, created_at);

    CREATE TABLE IF NOT EXISTS ingest_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT, city TEXT, source TEXT, started_at TEXT,
      finished_at TEXT, fetched INTEGER, error TEXT
    );
  `);
  // Migracje starszych baz (dodawanie brakujących kolumn).
  for (const sql of ['ALTER TABLE listings ADD COLUMN first_seen TEXT',
    "ALTER TABLE offers ADD COLUMN kind TEXT DEFAULT 'mieszkanie'", 'ALTER TABLE offers ADD COLUMN locality TEXT',
    'ALTER TABLE offers ADD COLUMN loc TEXT', 'ALTER TABLE offers ADD COLUMN dist REAL', 'ALTER TABLE offers ADD COLUMN plot REAL',
    "ALTER TABLE listings ADD COLUMN kind TEXT DEFAULT 'mieszkanie'", 'ALTER TABLE listings ADD COLUMN loc TEXT',
    'ALTER TABLE listings ADD COLUMN dist REAL', 'ALTER TABLE listings ADD COLUMN plot REAL']) {
    try { db.exec(sql); } catch { /* już istnieje */ }
  }
  return db;
}

export function resetDbForTests() { db = undefined; }

export function upsertOffers(offers, now = new Date().toISOString()) {
  const d = getDb();
  const stmt = d.prepare(`
    INSERT INTO offers (id, source, source_id, url, city, title, description, price, area, rooms,
      floor, street, district, lat, lng, image, created_at, external_ref, agency, first_seen, last_seen, active,
      kind, locality, loc, dist, plot)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET
      url=excluded.url, title=excluded.title,
      description=COALESCE(NULLIF(excluded.description,''), offers.description),
      price=excluded.price, area=COALESCE(excluded.area, offers.area),
      rooms=COALESCE(excluded.rooms, offers.rooms), floor=COALESCE(excluded.floor, offers.floor),
      street=COALESCE(excluded.street, offers.street), district=COALESCE(excluded.district, offers.district),
      lat=COALESCE(excluded.lat, offers.lat), lng=COALESCE(excluded.lng, offers.lng),
      image=COALESCE(excluded.image, offers.image), external_ref=COALESCE(excluded.external_ref, offers.external_ref),
      last_seen=excluded.last_seen, active=1, kind=excluded.kind,
      locality=COALESCE(excluded.locality, offers.locality), loc=COALESCE(excluded.loc, offers.loc),
      dist=COALESCE(excluded.dist, offers.dist), plot=COALESCE(excluded.plot, offers.plot)
  `);
  d.exec('BEGIN');
  try {
    for (const o of offers) {
      stmt.run(o.id, o.source, o.sourceId, o.url, o.city, o.title, o.description, o.price, o.area,
        o.rooms, o.floor, o.street, o.district, o.lat, o.lng, o.image, o.createdAt, o.externalRef,
        o.agency, now, now, o.kind || 'mieszkanie', o.locality, o.loc, o.dist, o.plot);
    }
    d.exec('COMMIT');
  } catch (e) { d.exec('ROLLBACK'); throw e; }
}

export function deactivateStale(city, hours) {
  const cutoff = new Date(Date.now() - hours * 3600e3).toISOString();
  getDb().prepare('UPDATE offers SET active=0 WHERE city=? AND last_seen < ?').run(city, cutoff);
}

export function activeOffers(city) {
  return getDb().prepare('SELECT * FROM offers WHERE city=? AND active=1').all(city).map((r) => ({
    id: r.id, source: r.source, sourceId: r.source_id, url: r.url, city: r.city, title: r.title,
    description: r.description, price: r.price, area: r.area, rooms: r.rooms, floor: r.floor,
    street: r.street, district: r.district, lat: r.lat, lng: r.lng, image: r.image,
    createdAt: r.created_at, externalRef: r.external_ref, firstSeen: r.first_seen,
    kind: r.kind || 'mieszkanie', locality: r.locality, loc: r.loc, dist: r.dist, plot: r.plot,
  }));
}

export function replaceListings(city, listings) {
  const d = getDb();
  const stmt = d.prepare(`INSERT INTO listings (id, city, title, description, price, price_max, area,
    price_per_m2, rooms, floor, street, district, lat, lng, image, created_at, first_seen, source_count, sources_json,
    kind, loc, dist, plot)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  d.exec('BEGIN');
  try {
    d.prepare('DELETE FROM listings WHERE city=?').run(city);
    for (const l of listings) {
      stmt.run(l.id, l.city, l.title, l.description, l.price, l.priceMax, l.area, l.pricePerM2,
        l.rooms, l.floor, l.street, l.district, l.lat, l.lng, l.image, l.createdAt, l.firstSeen,
        l.sources.length, JSON.stringify(l.sources), l.kind || 'mieszkanie', l.loc, l.dist, l.plot);
    }
    d.exec('COMMIT');
  } catch (e) { d.exec('ROLLBACK'); throw e; }
}

export function logIngest(entry) {
  getDb().prepare(`INSERT INTO ingest_log (city, source, started_at, finished_at, fetched, error)
    VALUES (?,?,?,?,?,?)`).run(entry.city, entry.source, entry.startedAt, entry.finishedAt,
    entry.fetched, entry.error || null);
}
