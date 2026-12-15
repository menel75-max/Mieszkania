// Próbny import domów i działek (bez publikacji): liczby ofert per serwis i przykładowe wyniki.
process.env.DB_PATH = ':memory:';
const { AREAS, cityBySlug } = await import('../src/config.js');
const { ingestCity } = await import('../src/ingest.js');
const { getDb } = await import('../src/db.js');
for (const a of AREAS) {
  const r = await ingestCity(cityBySlug(a.slug));
  console.log(`== ${a.slug}: ${r.offers} ogłoszeń → ${r.listings} nieruchomości`);
  const rows = getDb().prepare('SELECT title, price, area, plot, rooms, loc, dist, source_count FROM listings WHERE city=? ORDER BY dist LIMIT 6').all(a.slug);
  for (const x of rows) console.log(`   ${x.dist?.toFixed(1)} km | ${x.loc} | ${x.price} zł | ${x.area} m² | dz. ${x.plot ?? '-'} | pok. ${x.rooms ?? '-'} | ${x.source_count} serw. | ${String(x.title).slice(0, 60)}`);
}
