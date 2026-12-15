// Źródło testowe: generuje realistyczne oferty, w tym celowo te same mieszkania
// wystawione w kilku serwisach z drobnymi różnicami (cena, zaokrąglony metraż, inny tytuł).
// Pozwala uruchomić całą aplikację i sprawdzić deduplikację bez dostępu do sieci.

const DISTRICTS = {
  warszawa: ['Mokotów', 'Wola', 'Śródmieście', 'Praga-Południe', 'Bemowo', 'Ursynów', 'Bielany', 'Wilanów'],
  krakow: ['Stare Miasto', 'Krowodrza', 'Podgórze', 'Nowa Huta', 'Bronowice', 'Dębniki'],
  wroclaw: ['Krzyki', 'Fabryczna', 'Śródmieście', 'Psie Pole', 'Stare Miasto'],
  poznan: ['Jeżyce', 'Grunwald', 'Wilda', 'Nowe Miasto', 'Stare Miasto'],
  gdansk: ['Wrzeszcz', 'Oliwa', 'Przymorze', 'Śródmieście', 'Jasień'],
  lodz: ['Bałuty', 'Polesie', 'Śródmieście', 'Widzew', 'Górna'],
};
const STREETS = ['Mickiewicza', 'Słowackiego', 'Kościuszki', 'Polna', 'Lipowa', 'Ogrodowa', 'Sienkiewicza',
  'Kwiatowa', 'Szkolna', 'Długa', 'Leśna', 'Grunwaldzka', 'Wojska Polskiego', 'Piękna', 'Słoneczna', 'Jasna'];
const PRICE_PER_M2 = { warszawa: 17500, krakow: 16000, gdansk: 15000, wroclaw: 13500, sopot: 22000,
  gdynia: 13000, poznan: 11500, lodz: 9000, katowice: 9500, lublin: 10500 };
const FEATURES = ['z balkonem', 'po remoncie', 'w nowej inwestycji', 'blisko metra', 'z widokiem na park',
  'z miejscem postojowym', 'w kamienicy', 'z ogródkiem', 'rozkładowe', 'słoneczne'];
const SOURCES = ['otodom', 'olx', 'morizon', 'gratka', 'nieruchomosci-online', 'domiporta', 'adresowo'];

// W danych testowych link prowadzi do wyników wyszukiwania mieszkań w danym mieście w danym serwisie,
// żeby był klikalny i działał (prawdziwe oferty mają link do konkretnego ogłoszenia).
const SEARCH_URL = {
  otodom: (c) => `https://www.otodom.pl/pl/wyniki/sprzedaz/mieszkanie/${c.otodomPath || `${c.voiv}/${c.slug}/${c.slug}/${c.slug}`}`,
  olx: (c) => `https://www.olx.pl/nieruchomosci/mieszkania/sprzedaz/${c.slug}/`,
  morizon: (c) => `https://www.morizon.pl/mieszkania/${c.slug}/`,
  gratka: (c) => `https://gratka.pl/nieruchomosci/mieszkania/${c.slug}/sprzedaz`,
  'nieruchomosci-online': (c) => `https://${c.slug}.nieruchomosci-online.pl/mieszkania,sprzedaz/`,
  domiporta: (c) => `https://www.domiporta.pl/mieszkanie/sprzedam/${c.voiv.replace('--', '-')}/${c.slug}`,
  adresowo: (c) => `https://adresowo.pl/mieszkania/${c.adresowo || c.slug}/`,
};

function rng(seed) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const pickFrom = (r, arr) => arr[Math.floor(r() * arr.length)];

import { readFileSync } from 'node:fs';
const GAZ = JSON.parse(readFileSync(new URL('../gazetteer.json', import.meta.url), 'utf8'));
const kmTo = (a, b) => Math.hypot((a[1] - b.lat) * 111, (a[2] - b.lng) * 68.7);

// Domy i działki wokół środka obszaru (wsie ze słownika, część celowo poza promieniem).
function generateAreaMock(area, count = 40) {
  const r = rng(area.slug);
  const places = GAZ.filter((g) => kmTo(g, area.center) <= area.radiusKm + 4);
  const out = [];
  for (let i = 0; i < count; i++) {
    const [name, lat, lng] = places[Math.floor(r() * places.length)];
    const isPlot = area.kind === 'dzialka';
    const size = isPlot ? Math.round(500 + r() * 4000) : Math.round(70 + r() * 150);
    const plot = isPlot ? null : Math.round(600 + r() * 2500);
    const price = Math.round((isPlot ? size * (30 + r() * 90) : size * (3500 + r() * 2500)) / 1000) * 1000;
    const createdAt = new Date(Date.now() - Math.floor(r() * 40) * 86400e3).toISOString();
    const n = r() < 0.5 ? 1 : 2;
    for (const source of [...SOURCES].sort(() => r() - 0.5).slice(0, n)) {
      const id = `${area.slug}-${i}-${source}`;
      out.push({
        source, sourceId: id, url: `https://example.com/${source}/${id}`,
        title: isPlot ? `Działka ${r() < 0.5 ? 'budowlana' : 'rolno-budowlana'} ${size} m² – ${name}` : `Dom ${Math.round(size)} m² na działce ${plot} m² – ${name}`,
        description: `${isPlot ? 'Działka' : 'Dom'} w miejscowości ${name}. Nr ref ${i}.`,
        price: Math.round(price * (1 + (r() - 0.5) * 0.01) / 100) * 100,
        area: size, plot, rooms: isPlot ? null : 3 + Math.floor(r() * 4),
        locality: name, lat: source === 'olx' ? lat : null, lng: source === 'olx' ? lng : null,
        image: null, createdAt,
      });
    }
  }
  return out;
}

export function generateMock(city, count = 60) {
  if (city.center) return generateAreaMock(city);
  const r = rng(city.slug);
  const out = [];
  const districts = DISTRICTS[city.slug] || ['Centrum', 'Stare Miasto', 'Osiedle Północ', 'Zatorze'];
  const basePpm = PRICE_PER_M2[city.slug] || 8000;
  for (let i = 0; i < count; i++) {
    const rooms = 1 + Math.floor(r() * 4);
    const area = Math.round((18 + rooms * 14 + r() * 20) * 10) / 10;
    const price = Math.round((area * basePpm * (0.8 + r() * 0.45)) / 1000) * 1000;
    const floor = Math.floor(r() * 8);
    const street = pickFrom(r, STREETS);
    const district = pickFrom(r, districts);
    const feat = pickFrom(r, FEATURES);
    const daysAgo = Math.floor(r() * 30);
    const createdAt = new Date(Date.now() - daysAgo * 86400e3).toISOString();
    const description = `Na sprzedaż ${rooms}-pokojowe mieszkanie ${feat}, ${area} m², ${floor === 0 ? 'parter' : `${floor} piętro`}, ` +
      `ul. ${street}, ${district}. Mieszkanie składa się z ${rooms} pokoi, kuchni i łazienki. ` +
      `Budynek z ${1960 + Math.floor(r() * 64)} roku. W pobliżu sklepy, szkoły i komunikacja miejska. Nr ref ${i}.`;
    const lat = 52 + r(), lng = 19 + r();
    // W ilu serwisach jest ta sama nieruchomość (1–4)
    const n = r() < 0.4 ? 1 : 2 + Math.floor(r() * 3);
    const sources = [...SOURCES].sort(() => r() - 0.5).slice(0, n);
    for (const source of sources) {
      const jitter = 1 + (r() - 0.5) * 0.02;
      const id = `${city.slug}-${i}-${source}`;
      out.push({
        source,
        sourceId: id,
        url: `${SEARCH_URL[source](city)}#${id}`,
        city: city.slug,
        title: source === 'olx'
          ? `Mieszkanie ${rooms} pok. ${Math.round(area)}m2 ${district}`
          : `${rooms}-pokojowe mieszkanie ${feat} – ${district}`,
        description: source === 'olx' ? description.replace('Na sprzedaż', 'Sprzedam') : description,
        price: Math.round((price * jitter) / 100) * 100,
        area: source === 'olx' ? Math.round(area) : area,
        rooms,
        floor: source === 'adresowo' ? null : floor,
        street: source === 'gratka' ? null : `ul. ${street}`,
        district,
        lat: lat + (r() - 0.5) * 0.0005,
        lng: lng + (r() - 0.5) * 0.0005,
        image: null,
        createdAt,
      });
    }
  }
  return out;
}

export const mock = {
  name: 'mock',
  label: 'Dane testowe',
  async *fetchCity(city) {
    yield* generateMock(city).map((o) => ({ ...o, _source: o.source }));
  },
};
