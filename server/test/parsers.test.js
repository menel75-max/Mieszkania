// Testy parserów na fragmentach prawdziwych stron (grudzień 2026), skróconych do jednej–dwóch ofert.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAdresowoList, parseAdresowoDetail } from '../src/sources/adresowo.js';
import { parseMorizonFamily } from '../src/sources/morizon.js';
import { parseNolList } from '../src/sources/nol.js';
import { parseDomiportaList } from '../src/sources/domiporta.js';
import { makeOffer } from '../src/normalize.js';
import { clusterOffers } from '../src/dedup.js';

const adresowoCard = (id, price, area, rooms, city, street, href) => `
<div data-offer-card data-id="${id}" class="relative flex"> <div class="h-48"> <picture>
<img src="https://s2.adresowa.pl/oi/${id}.webp" class="h-48" alt="Mieszkanie ${rooms}-pokojowe ${city}, ${street}" fetchpriority="high"> </picture> </div>
<div class="isolate"> <div class="flex pb-1"> <div class="flex w-full items-center text-sm">
<p class="flex-auto text-base text-neutral-900"> <span class="font-bold">${price}</span> <span class="text-xs text-neutral-700">zł</span> </p>
<p class="flex-auto text-base text-neutral-900"> <span class="font-bold">${area}</span> <span class="text-xs text-neutral-700">m²</span> </p>
<p class="flex-auto text-base text-neutral-900"> <span class="font-bold">${rooms}</span><span class="text-xs text-neutral-700"> pok.</span> </p>
</div> </div> <div class="flex pb-3"> <h2 class="block flex-1 text-sm text-neutral-900"> <a href="${href}" data-track="offer-link">
<span aria-hidden="true" class="absolute inset-0"></span> <span class="line-clamp-1 text-base leading-6 font-medium lg:text-sm">${city} </span>
<span class="line-clamp-1 text-base leading-6 text-neutral-600 lg:text-sm">${street}</span> </a> </h2> </div>
<div class="opacity-0"> <p class="mb-3 line-clamp-4 text-sm leading-relaxed text-neutral-600"> Mieszkanie do remontu, niski czynsz </p> </div> </div> </div>`;

test('Adresowo: lista ofert', () => {
  const html = `<main>${adresowoCard('4363718', '140&nbsp;000', '30', '2', 'Radzyń Podlaski', 'ul. Budowlanych 4', '/o/mieszkanie-radzyn-podlaski-ul-budowlanych-2-pokojowe-n6h3x8')}
    ${adresowoCard('4351111', '320&nbsp;000', '45', '2', 'Biała Podlaska', 'ul. Janowska', '/o/mieszkanie-biala-podlaska-ul-janowska-2-pokojowe-h5p9a8')}</main>`;
  const list = parseAdresowoList(html);
  assert.equal(list.length, 2);
  const o = makeOffer('adresowo', { ...list[0], city: 'radzyn-podlaski' });
  assert.equal(o.price, 140000);
  assert.equal(o.area, 30);
  assert.equal(o.rooms, 2);
  assert.equal(o.street, 'ul. Budowlanych 4');
  assert.equal(o.url, 'https://adresowo.pl/o/mieszkanie-radzyn-podlaski-ul-budowlanych-2-pokojowe-n6h3x8');
  assert.equal(list[0].locality, 'Radzyń Podlaski');
  assert.equal(list[1].locality, 'Biała Podlaska');
  assert.match(list[0].description, /do remontu/);
});

test('Adresowo: szczegóły (piętro, współrzędne)', () => {
  const html = `<meta property="og:image" content="https://s2.adresowa.pl/oi/75/65/4295c6_d8fe_xbig.jpg">
  <script type="application/ld+json">{ "@context": "http://schema.org", "@graph": [ { "@type": "Place", "address": { "@type": "PostalAddress", "streetAddress": "ul. Budowlanych" }, "geo": { "@type": "GeoCoordinates", "latitude": 51.803926, "longitude": 22.641308 }, "name": "Radzy\\u0144 Podlaski, ul. Budowlanych Mieszkanie - 2 pokoje - 30 m\\u00b2 - 2 pi\\u0119tro", "description": "pełny opis" } ] }</script>`;
  const d = parseAdresowoDetail(html);
  assert.equal(d.floor, 2);
  assert.equal(d.lat, 51.803926);
  assert.equal(d.description, 'pełny opis');
  assert.match(d.image, /xbig/);
});

const nuxt = (url, id) => {
  // Ten sam format co prawdziwa strona: obiekty wskazują wartości po indeksach tablicy.
  const arr = [
    ['ShallowReactive', 1], { data: 2 }, ['ShallowReactive', 3],
    { [`property-listing-data-${url}-offers`]: 4 }, { data: 5 }, { searchResult: 6 }, { properties: 7 }, { nodes: 8 }, [9],
    { id: 10, area: 11, price: 12, numberOfRooms: 14, floorFormatted: 15, location: 16, url: 19, advertisementText: 20, addedAt: 21, description: 22 },
    id, '52', { amount: 13 }, '295000.00', '2 pokoje', 'piętro 1/2', { location: 17, street: 18 },
    [23, 24, 25], 'Kocka', `/oferta/sprzedaz-mieszkanie-radzyn-${id}`,
    'Mieszkanie na sprzedaż, 52 m², 2 pokoje Radzyń Podlaski', '2026-04-16', 'Na sprzedaż mieszkanie Radzyń Podlaski, ul. Kocka',
    'lubelskie', 'radzyński', 'Radzyń Podlaski',
  ];
  return `<script type="application/json" id="__NUXT_DATA__">${JSON.stringify(arr)}</script>`;
};

test('Morizon/Gratka: oferty z __NUXT_DATA__ i łączenie po wspólnym id', () => {
  const m = parseMorizonFamily(nuxt('/mieszkania/radzyn/', 1542216927), 'https://www.morizon.pl');
  assert.equal(m.length, 1);
  assert.equal(m[0].sourceId, '1542216927');
  assert.equal(m[0].floor, 1);
  assert.equal(m[0].street, 'Kocka');
  assert.match(m[0].locality, /Radzyń Podlaski/);
  const a = makeOffer('morizon', { ...m[0], city: 'radzyn-podlaski' });
  const g = makeOffer('gratka', { ...m[0], city: 'radzyn-podlaski', externalRef: 'morizon:1542216927' });
  assert.equal(a.price, 295000);
  assert.equal(a.rooms, 2);
  const c = clusterOffers([a, g]);
  assert.equal(c.get(a.id), c.get(g.id));
});

test('Nieruchomości-online: JSON-LD, pomija nieaktualne i inne miejscowości', () => {
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    mainEntity: { '@type': 'Product', offers: [{ '@type': 'AggregateOffer', offers: [
      { availability: 'InStock', price: '295000', url: 'https://radzyn-podlaski.nieruchomosci-online.pl/mieszkanie/26604568.html', image: 'https://i.st/x.jpg',
        itemOffered: { description: 'opis', address: { streetAddress: 'Kocka', addressLocality: 'Radzyń Podlaski' }, floorSize: { value: '52.40' }, numberOfRooms: 2 }, name: 'Sprzedam Mieszkanie Radzyń Podlaski - 52,40 m²' },
      { availability: 'OutOfStock', price: '360000', url: 'https://x/26868823.html', itemOffered: { address: { addressLocality: 'Radzyń Podlaski' }, floorSize: { value: '59.70' } } },
      { availability: 'InStock', price: '200000', url: 'https://x/1111.html', itemOffered: { address: { addressLocality: 'Kock' }, floorSize: { value: '40' } } },
    ] }] },
  };
  const list = parseNolList(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  assert.equal(list.length, 2);
  assert.equal(list[0].sourceId, '26604568');
  assert.equal(makeOffer('nieruchomosci-online', { ...list[0], city: 'x' }).area, 52.4);
  assert.equal(list[1].locality, 'Kock');
});

test('Domiporta: karty ofert', () => {
  const html = `<ul class="grid"><li class="grid-item"> <article class="sneakpeak sneakpeak__listing" data-detail-id="156447729" data-href="/nieruchomosci/sprzedam-mieszkanie-dwupokojowe-radzyn-podlaski-kocka-52m2/156447729">
  <figure class="sneakpeak__picture"><picture><img loading="eager" class="sneakpeak__picture_cover " src=https://galeria.domiporta.pl/pictures/small/14/0e/abc.jpg data-src="https://galeria.domiporta.pl/pictures/small/14/0e/abc.jpg" alt="x" /></picture></figure>
  <div class="sneakpeak__data"><div class="sneakpeak__data_row"> <div class="sneakpeak__priceRolled"> <span class="sneakpeak__price_value"> 295&#xA0;000 z&#x142; </span> </div>
  <div class="sneakpeak__details"> <span class="sneakpeak__details_item sneakpeak__details_item--area" title="Powierzchnia"> 52,40&nbsp;<abbr>m<sup>2</sup></abbr> </span>
  <span class="sneakpeak__details_item sneakpeak__details_item--room" title="Liczba pokoi"> 2 </span> </div>
  <a class="sneakpeak__title"> <h2 class="sneakpeak__title--bold">Przestronne 2-pokojowe mieszkanie na parterze w Radzyniu</h2> <span class="sneakpeak__localization">mieszkanie Radzy&#x144; Podlaski, Kocka</span> </a> </div></div></article></li></ul>`;
  const [o] = parseDomiportaList(html);
  const n = makeOffer('domiporta', { ...o, city: 'radzyn-podlaski' });
  assert.equal(n.price, 295000);
  assert.equal(n.area, 52.4);
  assert.equal(n.rooms, 2);
  assert.equal(n.floor, 0);
  assert.equal(n.street, 'Kocka');
  assert.equal(o.locality, 'mieszkanie Radzyń Podlaski, Kocka');
  assert.match(o.image, /\/big\//);
});

test('To samo mieszkanie z 4 serwisów łączy się w jedną kartę', () => {
  const base = { city: 'radzyn-podlaski', price: 295000, rooms: 2, street: 'Kocka',
    description: 'Na sprzedaż mieszkanie Radzyń Podlaski, ul. Kocka Oferuję na sprzedaż mieszkanie o powierzchni 52 m², usytuowane na parterze w spokojnej, zielonej okolicy' };
  const offers = [
    makeOffer('otodom', { ...base, sourceId: 'a', url: 'u1', area: 52.4, floor: 1 }),
    makeOffer('morizon', { ...base, sourceId: 'b', url: 'u2', area: 52, floor: 1 }),
    makeOffer('nieruchomosci-online', { ...base, sourceId: 'c', url: 'u3', area: 52.4 }),
    makeOffer('domiporta', { ...base, sourceId: 'd', url: 'u4', area: 52.4, title: 'Przestronne 2-pokojowe mieszkanie' }),
  ];
  const c = clusterOffers(offers);
  assert.equal(new Set(c.values()).size, 1);
});
