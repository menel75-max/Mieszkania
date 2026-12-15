// Próbny import domów i działek (bez publikacji) + podgląd pól Otodom.
process.env.DB_PATH = ':memory:';
const { AREAS, cityBySlug } = await import('../src/config.js');
const { politeFetch } = await import('../src/http.js');
const { nextData } = await import('../src/extract.js');
{
  const html = await politeFetch('https://www.otodom.pl/pl/wyniki/sprzedaz/dom/lubelskie/bialski/drelow/szostka?limit=72&distanceRadius=10');
  const it = nextData(html)?.props?.pageProps?.data?.searchAds?.items?.[0];
  if (it) { const c = { ...it }; delete c.images; console.log('OTODOM ' + JSON.stringify(c).slice(0, 2500)); }
}
const { ingestCity } = await import('../src/ingest.js');
const { getDb } = await import('../src/db.js');
for (const a of AREAS) {
  const r = await ingestCity(cityBySlug(a.slug));
  console.log(`== ${a.slug}: ${r.offers} ogłoszeń → ${r.listings} nieruchomości`);
  const rows = getDb().prepare('SELECT title, price, area, plot, rooms, loc, dist, source_count FROM listings WHERE city=? ORDER BY source_count DESC, dist LIMIT 5').all(a.slug);
  for (const x of rows) console.log(`   ${x.dist?.toFixed(1)} km | ${x.loc} | ${x.price} zł | ${x.area} m² | dz. ${x.plot ?? '-'} | pok. ${x.rooms ?? '-'} | ${x.source_count} serw. | ${String(x.title).slice(0, 55)}`);
}
