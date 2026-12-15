import { politeFetch } from '../http.js';
import { nuxtData, jsonLd, sameCity } from '../extract.js';

// Morizon i Gratka (ta sama firma i baza ogłoszeń): oferty w __NUXT_DATA__
// → data["property-listing-data-…-offers"].data.searchResult.properties.nodes.
// To samo ogłoszenie ma w obu serwisach to samo pole "id" → łączymy je przez externalRef.
function nodesFrom(html) {
  const tree = nuxtData(html);
  const data = tree?.data || {};
  const key = Object.keys(data).find((k) => k.startsWith('property-listing-data-'));
  const props = data[key]?.data?.searchResult?.properties;
  return { nodes: props?.nodes || [], total: props?.totalCount ?? props?.pageInfo?.totalCount ?? null };
}

function imagesByUrl(html, base) {
  const map = new Map();
  for (const ld of jsonLd(html)) {
    for (const g of ld['@graph'] || [ld]) {
      for (const o of g?.offers?.offers || []) if (o.url && o.image) map.set(new URL(o.url, base).pathname, o.image);
    }
  }
  return map;
}

export function parseMorizonFamily(html, base) {
  const { nodes } = nodesFrom(html);
  const imgs = imagesByUrl(html, base);
  return nodes.map((n) => {
    const fl = String(n.floorFormatted || '');
    const floor = /parter/i.test(fl) ? 0 : fl.match(/piętro\s*(-?\d+)/i)?.[1];
    return {
      sourceId: String(n.id),
      url: new URL(n.url, base).toString(),
      title: n.advertisementText || n.title,
      description: n.description,
      price: n.price?.amount,
      area: n.area,
      rooms: n.numberOfRooms,
      floor: floor != null ? Number(floor) : null,
      street: n.location?.street || null,
      locality: (n.location?.location || []).join(', '),
      district: (n.location?.location || [])[3] || null,
      image: imgs.get(new URL(n.url, base).pathname) || null,
      createdAt: n.addedAt,
      agency: n.contact?.company?.name,
    };
  }).filter((o) => o.url && o.price);
}

function makeSource({ name, label, base, url, refTo }) {
  return {
    name,
    label,
    async *fetchCity(city, { maxPages }) {
      const seen = new Set();
      // Domy/działki: lista całego powiatu (filtr odległości robi ingest). Gratka ma te same ogłoszenia co Morizon.
      if (city.center && refTo) return;
      const seg = { dom: 'domy', dzialka: 'dzialki' }[city.kind];
      const pages = city.center ? city.powiats.map((p) => (n) => `${base}/${seg}/${p}/${n > 1 ? `?page=${n}` : ''}`) : [(n) => url(city, n)];
      for (const pageUrl of pages) for (let page = 1; page <= maxPages; page++) {
        const html = await politeFetch(pageUrl(page));
        if (!html) break;
        const items = parseMorizonFamily(html, base).filter((o) => !seen.has(o.sourceId) && (city.center || sameCity(o.locality, city.name)));
        if (!items.length) break;
        for (const o of items) {
          seen.add(o.sourceId);
          yield { ...o, locality: city.center ? (o.locality.split(', ').slice(2).join(', ') || o.locality) : o.locality, externalRef: refTo ? `${refTo}:${o.sourceId}` : null };
        }
      }
    },
  };
}

export const morizon = makeSource({
  name: 'morizon', label: 'Morizon', base: 'https://www.morizon.pl',
  url: (c, p) => `https://www.morizon.pl/mieszkania/${c.slug}/${p > 1 ? `?page=${p}` : ''}`,
});

export const gratka = makeSource({
  name: 'gratka', label: 'Gratka', base: 'https://gratka.pl', refTo: 'morizon',
  url: (c, p) => `https://gratka.pl/nieruchomosci/mieszkania/${c.slug}${p > 1 ? `?page=${p}` : ''}`,
});
