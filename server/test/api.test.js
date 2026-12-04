import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.DB_PATH = ':memory:';
const { cityBySlug } = await import('../src/config.js');
const { ingestCity } = await import('../src/ingest.js');
const { handle } = await import('../src/api.js');

test('API: import testowy, sortowanie, zmiana miasta, szczegóły', async () => {
  for (const slug of ['warszawa', 'krakow']) {
    await ingestCity(cityBySlug(slug), { sources: ['mock'], log: () => {} });
  }
  const server = createServer(handle).listen(0);
  const port = server.address().port;
  const get = (p) => fetch(`http://localhost:${port}${p}`).then((r) => r.json());
  try {
    const cities = await get('/api/cities');
    assert.ok(cities.find((c) => c.slug === 'warszawa').count > 0);

    const asc = await get('/api/listings?city=warszawa&sort=price_asc&limit=100');
    const prices = asc.items.map((i) => i.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
    assert.ok(asc.items.some((i) => i.sources.length > 1), 'powinny być oferty z wielu źródeł');

    const ppm = await get('/api/listings?city=krakow&sort=ppm_desc&limit=100');
    const v = ppm.items.map((i) => i.pricePerM2);
    assert.deepEqual(v, [...v].sort((a, b) => b - a));
    assert.ok(ppm.items.every((i) => i.city === 'krakow'));

    const rooms = await get('/api/listings?city=warszawa&rooms=2');
    assert.ok(rooms.items.every((i) => i.rooms === 2));

    const f = await get('/api/listings?city=warszawa&floors=0,5&minPrice=500000&maxPrice=1200000&limit=100');
    assert.ok(f.items.length > 0);
    assert.ok(f.items.every((i) => (i.floor === 0 || i.floor >= 5) && i.price >= 500000 && i.price <= 1200000));

    const multiRooms = await get('/api/listings?city=warszawa&rooms=1,4&limit=100');
    assert.ok(multiRooms.items.every((i) => i.rooms === 1 || i.rooms >= 4));

    const fresh = await get('/api/listings?city=warszawa&maxDays=3&limit=100');
    assert.ok(fresh.items.every((i) => Date.now() - new Date(i.createdAt) <= 3.01 * 864e5));
    assert.ok(fresh.total < asc.total);

    assert.ok(asc.items.every((i) => i.sources.every((s) => /^https:\/\//.test(s.url))));

    const detail = await get(`/api/listings/${encodeURIComponent(asc.items[0].id)}`);
    assert.ok(detail.description);
    assert.ok(detail.sources[0].label);
  } finally {
    server.close();
  }
});
