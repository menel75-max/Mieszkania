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

import { parseLentoList } from '../src/sources/lento.js';
import { parseSprzedawaczList } from '../src/sources/sprzedawacz.js';
import { parseSprzedajemyList } from '../src/sources/sprzedajemy.js';
import { parseGethome } from '../src/sources/gethome.js';

test('Lento: karty, tylko z subdomeny miasta', () => {
  const card = (id, sub, title, price, area, rooms) => `<div class="tablelist-tr hash" data-id="${id}" id="x"><div class="thumb-list-row"><img class="lazy" alt="" data-src="https://st-lento.pl/adpics/original/12_2026/02/${id}.jpg"/>${'<source media="(max-width: 419px)" data-srcset="https://st-lento.pl/adpics/middle/x.webp"/>'.repeat(200)}</div>
  <a href="https://${sub}.lento.pl/oferta,${id}.html" class="title-list-item">${title}</a><div class="param-list-atrr-item"><a href="#">Radzyń Podlaski</a></div>
  <p class="hidden-xs margin-bottom-5 text-14 hyphens-auto">Szukasz przestronnego mieszkania ...</p><div class="price-list-row nowrap"><span class="price-list-item">${price}</span></div>
  <div class="param-list-row"><div class="param-list-item param-list-atrr-item"><span class="list-atrr-item-tab">&nbsp;${area}&nbsp;m2</span><span class="list-atrr-item-tab">${rooms} pokoje</span><span class="list-atrr-item-tab">Blok</span></div><div class="margin-top-5 text-ggg">Oferta pośrednika</div></div></div>`;
  const html = card('16380355', 'radzyn-podlaski', '3 pokoje | Radzyń Podlaski | 59,70 m²', '360 000 zł', '59', 3) + card('16381555', 'lukow', 'Mieszkanie Łuków', '300 000 zł', '50', 2);
  const list = parseLentoList(html, 'radzyn-podlaski');
  assert.equal(list.length, 1);
  const o = makeOffer('lento', { ...list[0], city: 'radzyn-podlaski' });
  assert.equal(o.price, 360000);
  assert.equal(o.area, 59);
  assert.equal(o.rooms, 3);
  assert.equal(o.url, 'https://radzyn-podlaski.lento.pl/oferta,16380355.html');
  assert.match(o.image, /st-lento\.pl/);
});

test('Sprzedawacz: karta z wyszukiwania', () => {
  const html = `<div class="ann"><figure><img src="https://img1.sprzedawacz.pl/images/202612/02/1280_x.jpg" alt="3 pokoje | Radzyń Podlaski | 59,70..."></figure>
  <div class="title"><a href="https://sprzedawacz.pl/ogloszenia/3-pokoje-radzyn-podlaski-5970-radzyn-podlaski--50S2iFh3.html" title="3 pokoje | Radzyń Podlaski | 59,70 m²" style="x">3 pokoje | Radzyń Podlaski | 59,70 m²</a></div> <div class="price">360 000 zł</div>
  <div class="swap-mobile"><div class="lead"></div><div class="ext_i">Powierzchnia: 60 m2 &#8226; Liczba pokoi: 3 &#8226; Cena za m2: 6030.15 &#8226; </div></div>
  <div class="ann-footer text-right"> <i class="far fa-map-marker-alt"></i> Radzyń Podlaski, <i class="far fa-clock"></i> 2026-12-02</div></div>`;
  const [o] = parseSprzedawaczList(html);
  assert.equal(o.sourceId, '50S2iFh3');
  assert.equal(o.locality, 'Radzyń Podlaski');
  const n = makeOffer('sprzedawacz', { ...o, city: 'radzyn-podlaski' });
  assert.equal(n.price, 360000);
  assert.equal(n.area, 60);
  assert.equal(n.rooms, 3);
});

test('Sprzedajemy: tylko mieszkania na sprzedaż z miasta', () => {
  const card = (id, title, price, cat, extra = '') => `<li id="offer-${id}" class="odd "> <article class="element "> <ul> <li class="has photo"> <a href="/x-nr${id}" class="picture offerLink"> <span class="listImgWrp "> <img src="https://thumbs.img-sprzedajemy.pl/350x250c/${id}.jpg" loading="lazy" alt="a" /> </span> </a> </li>
  <li class="details"> <h2 class="title "> <a href="/x-nr${id}" class="offerLink" title="t"> ${title} </a> </h2> <div class="pricing "> <span class="price "> ${price} </span> </div>
  <div class="attributes-and-delivery"> <p class="attributes g1"> ${extra} </p> </div>
  <div class="offer-list-item-footer"> <time class="time" datetime="2026-12-06 12:25:40">Dzisiaj</time> <div class="address"> <a class="location" href="${cat}"> <strong class="city"> Radzyń Podlaski </strong> </a> </div> </div> </li> </ul> </article> </li>`;
  const html = card('1', 'Blaszak 5x5', '9 400 zł', 'https://sprzedajemy.pl/radzyn-podlaski/nieruchomosci/garaze-i-miejsca-postojowe/sprzedaz')
    + card('2', 'Mieszkanie 48 m2', '250 000 zł', 'https://sprzedajemy.pl/radzyn-podlaski/nieruchomosci/mieszkania/sprzedaz', '<span class="attribute first"> <span>Pow.: </span>48 m² </span>');
  const all = parseSprzedajemyList(html);
  assert.equal(all.length, 2);
  const flats = all.filter((o) => /\/nieruchomosci\/mieszkania\/sprzedaz/.test(o.category));
  assert.equal(flats.length, 1);
  const n = makeOffer('sprzedajemy', { ...flats[0], city: 'radzyn-podlaski' });
  assert.equal(n.price, 250000);
  assert.equal(n.area, 48);
  assert.equal(n.url, 'https://sprzedajemy.pl/x-nr2');
});

test('Gethome: oferty ze stanu strony', () => {
  const st = { offerList: { offers: { pageCount: 1, offers: [{ id: 'a1', slug: 'sprzedam-mieszkanie-miedzyrzec-podlaski-brzeska-49m2-2112281', price: { total: 299000 }, property: { size: 48.8, room_number: 2, floor: 0, address_details: { city: 'Międzyrzec Podlaski', street: 'Brzeska' } },
    coordinates: { lon: 22.8, lat: 51.99 }, created_at: '2025-08-22T12:32:10Z', description: 'opis', pictures: [{ o_img_500: 'https://thumbs.gethome.pl/x.jpg' }], agency: { name: 'SBN' } }] } } };
  const [o] = parseGethome(st);
  assert.equal(o.url, 'https://gethome.pl/oferta/sprzedam-mieszkanie-miedzyrzec-podlaski-brzeska-49m2-2112281/');
  const n = makeOffer('gethome', { ...o, city: 'miedzyrzec-podlaski' });
  assert.equal(n.price, 299000);
  assert.equal(n.area, 48.8);
  assert.equal(n.rooms, 2);
  assert.equal(n.floor, 0);
  assert.equal(n.street, 'Brzeska');
});

import { resolveLocality, locate } from '../src/geo.js';
import { cityBySlug, AREAS } from '../src/config.js';

test('Słownik miejscowości i odległość', () => {
  const szostka = cityBySlug('dom-szostka');
  assert.equal(AREAS.length, 6);
  assert.equal(resolveLocality('Szóstka', szostka.center).name, 'Szóstka');
  assert.equal(resolveLocality('dom Kąkolewnica, gm. Kąkolewnica', szostka.center).name, 'Kąkolewnica');
  assert.equal(resolveLocality('radzyn-podlaski', szostka.center).name, 'Radzyń Podlaski');
  assert.equal(resolveLocality('Warszawa, Mokotów', szostka.center), null);
  const d = locate({ locality: 'Drelów' }, szostka.center);
  assert.ok(d.dist > 5 && d.dist < 10, `Drelów ${d.dist}`);
  const mz = locate({ locality: 'Międzyrzec Podlaski' }, szostka.center);
  assert.ok(mz.dist > 10, `Międzyrzec od Szóstki ${mz.dist}`);
  // Współrzędne mają pierwszeństwo przed nazwą; błędne (daleko) są pomijane.
  assert.ok(locate({ lat: 51.8805, lng: 22.783, locality: 'Radzyń Podlaski' }, szostka.center).dist < 0.1);
  assert.equal(locate({ lat: 52.23, lng: 21.01, locality: 'Szóstka' }, szostka.center).loc, 'Szóstka');
});
