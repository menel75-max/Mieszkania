import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeOffer, normalizeFloor, normalizeRooms, normalizePrice, normalizeStreet } from '../src/normalize.js';
import { pairScore, clusterOffers, THRESHOLD_CROSS_SOURCE } from '../src/dedup.js';
import { generateMock } from '../src/sources/mock.js';
import { CITIES } from '../src/config.js';
import { nextData, windowState } from '../src/extract.js';
import { otodomId } from '../src/sources/otodom.js';

const base = {
  sourceId: '1', url: 'u', city: 'warszawa', title: '3 pokoje Mokotów',
  description: 'Przestronne mieszkanie trzypokojowe z balkonem na Mokotowie, blisko metra i parku.',
  price: 850000, area: 54.3, rooms: 3, floor: 2, street: 'ul. Puławska 12',
};

test('normalizacja pól', () => {
  assert.equal(normalizePrice('1 250 000 zł'), 1250000);
  assert.equal(normalizePrice('1.250.000'), 1250000);
  assert.equal(normalizeRooms('THREE'), 3);
  assert.equal(normalizeRooms('3 pokoje'), 3);
  assert.equal(normalizeFloor('GROUND'), 0);
  assert.equal(normalizeFloor('parter'), 0);
  assert.equal(normalizeFloor('FLOOR_4'), 4);
  assert.equal(normalizeStreet('ul. Puławska 12/4'), 'pulawska');
  assert.equal(normalizeStreet('Aleja Jana Pawła II'), 'jana pawla ii');
});

test('to samo mieszkanie w dwóch serwisach = duplikat', () => {
  const a = makeOffer('otodom', base);
  const b = makeOffer('olx', { ...base, sourceId: '2', price: 849000, area: 54, title: 'Mieszkanie 3 pok 54m2' });
  assert.ok(pairScore(a, b) >= THRESHOLD_CROSS_SOURCE);
});

test('inna liczba pokoi = nie duplikat', () => {
  const a = makeOffer('otodom', base);
  const b = makeOffer('olx', { ...base, sourceId: '2', rooms: 2 });
  assert.equal(pairScore(a, b), 0);
});

test('podobny metraż i cena, ale inna ulica i opis = nie duplikat', () => {
  const a = makeOffer('otodom', base);
  const b = makeOffer('gratka', {
    ...base, sourceId: '3', street: 'ul. Grochowska 5', price: 860000,
    title: 'Kawalerka w kamienicy', description: 'Inne mieszkanie na Pradze w odnowionej kamienicy przy parku Skaryszewskim.',
  });
  assert.ok(pairScore(a, b) < THRESHOLD_CROSS_SOURCE);
});

test('jawne powiązanie OLX → Otodom', () => {
  const a = makeOffer('otodom', { ...base, sourceId: 'ABC' });
  const b = makeOffer('olx', { ...base, sourceId: '9', area: 70, externalRef: 'otodom:ABC' });
  const c = clusterOffers([a, b]);
  assert.equal(c.get(a.id), c.get(b.id));
});

test('identyfikator Otodom z adresu', () => {
  assert.equal(otodomId('https://www.otodom.pl/pl/oferta/mieszkanie-3-pok-ID4uK9z'), '4uK9z');
  assert.equal(otodomId('https://www.otodom.pl/pl/oferta/mieszkanie-ID4uK9z?x=1'), '4uK9z');
});

test('ekstrakcja danych osadzonych w HTML', () => {
  const html = `<script id="__NEXT_DATA__" type="application/json">{"props":{"a":1}}</script>`;
  assert.deepEqual(nextData(html), { props: { a: 1 } });
  const inner = JSON.stringify({ listing: { listing: { ads: [{ id: 1 }] } } });
  const html2 = `<script>window.__PRERENDERED_STATE__= ${JSON.stringify(inner)};</script>`;
  assert.equal(windowState(html2, 'window.__PRERENDERED_STATE__').listing.listing.ads[0].id, 1);
});

test('skuteczność deduplikacji na danych testowych (wszystkie miasta)', () => {
  let tp = 0, fp = 0, fn = 0;
  for (const city of CITIES) {
    const offers = generateMock(city).map((r) => makeOffer(r.source, r));
    const clusters = clusterOffers(offers);
    const truth = (o) => o.sourceId.slice(city.slug.length + 1).split('-')[0]; // indeks mieszkania
    for (let i = 0; i < offers.length; i++) {
      for (let j = i + 1; j < offers.length; j++) {
        const same = truth(offers[i]) === truth(offers[j]);
        const merged = clusters.get(offers[i].id) === clusters.get(offers[j].id);
        if (same && merged) tp++; else if (!same && merged) fp++; else if (same && !merged) fn++;
      }
    }
  }
  const precision = tp / (tp + fp), recall = tp / (tp + fn);
  console.log(`precyzja ${(precision * 100).toFixed(1)}%, czułość ${(recall * 100).toFixed(1)}%`);
  assert.ok(precision > 0.98, `precyzja ${precision}`);
  assert.ok(recall > 0.95, `czułość ${recall}`);
});
