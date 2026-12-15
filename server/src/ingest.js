import { CITIES, AREAS, CONFIG, cityBySlug } from './config.js';
import { SOURCES } from './sources/index.js';
import { makeOffer } from './normalize.js';
import { upsertOffers, deactivateStale, activeOffers, replaceListings, logIngest } from './db.js';
import { clusterOffers, mergeCluster } from './dedup.js';
import { locate } from './geo.js';

/** Pobiera oferty danego miasta ze wszystkich włączonych źródeł. */
export async function ingestCity(city, { sources = CONFIG.sources, maxPages = CONFIG.maxPages, log = console.log } = {}) {
  let anyOk = false;
  for (const name of sources) {
    const src = SOURCES[name];
    if (!src) { log(`[pomijam] nieznane źródło: ${name}`); continue; }
    const startedAt = new Date().toISOString();
    const batch = [];
    let error, outside = 0, unknown = 0;
    try {
      for await (const raw of src.fetchCity(city, { maxPages })) {
        let extra = {};
        if (city.center) {
          // Domy/działki: tylko oferty w promieniu od środka obszaru.
          const pos = locate(raw, city.center);
          if (pos) {
            if (pos.dist > city.radiusKm + 0.5) { outside++; continue; }
            extra = { dist: pos.dist, loc: pos.loc };
          } else if (!raw._withinRadius) {
            if (unknown++ < 3) log(`   [${city.slug}] ${src.label}: nieznane położenie: "${raw.locality ?? ''}" | ${String(raw.title || '').slice(0, 60)}`);
            continue;
          }
        }
        const offer = makeOffer(raw._source || src.name, { ...raw, ...extra, city: city.slug, kind: city.kind });
        if (city.center) {
          // Obszary mogą się nakładać (np. Kąkolewnica jest i przy Międzyrzecu, i przy Szóstce),
          // więc każda oferta ma osobny rekord w każdym obszarze.
          offer.id = `${city.slug}/${offer.id}`;
          if (offer.externalRef) offer.externalRef = `${city.slug}/${offer.externalRef}`;
        }
        if (offer.price && offer.area && offer.url) batch.push(offer);
      }
      anyOk = anyOk || batch.length > 0;
    } catch (e) {
      error = e.message;
    }
    // Zapisujemy to, co udało się pobrać, nawet jeśli dalsze strony zawiodły.
    if (batch.length) upsertOffers(batch);
    logIngest({ city: city.slug, source: name, startedAt, finishedAt: new Date().toISOString(), fetched: batch.length, error });
    log(`[${city.slug}] ${src.label}: ${batch.length} ofert${city.center ? ` (poza promieniem: ${outside}, nieznane położenie: ${unknown})` : ''}${error ? ` (błąd: ${error})` : ''}`);
  }
  if (anyOk) deactivateStale(city.slug, CONFIG.staleAfterHours);
  return rebuildListings(city.slug);
}

/** Przelicza grupy duplikatów i odświeża tabelę wyświetlanych ofert. */
export function rebuildListings(citySlug) {
  const offers = activeOffers(citySlug);
  const clusters = clusterOffers(offers);
  const groups = new Map();
  for (const o of offers) {
    const cid = clusters.get(o.id);
    if (!groups.has(cid)) groups.set(cid, []);
    groups.get(cid).push(o);
  }
  const listings = [...groups].map(([cid, members]) => mergeCluster(cid, members));
  replaceListings(citySlug, listings);
  return { offers: offers.length, listings: listings.length };
}

// Uruchomienie z linii poleceń: node src/ingest.js warszawa krakow | --all
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const cities = args.includes('--all') || !args.length ? [...CITIES, ...AREAS].map((c) => cityBySlug(c.slug)) : args.map(cityBySlug).filter(Boolean);
  for (const c of cities) {
    const r = await ingestCity(c);
    console.log(`[${c.slug}] ${r.offers} ofert → ${r.listings} unikalnych nieruchomości`);
  }
}
