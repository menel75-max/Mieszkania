import { politeFetch } from '../http.js';
import { jsonLd, htmlText, sameCity } from '../extract.js';

// Nieruchomości-online: lista ofert w JSON-LD (CollectionPage → mainEntity.offers[].offers[]).
// Strona obejmuje też okolice, więc filtrujemy po addressLocality.
export function parseNolList(html) {
  const out = [];
  for (const ld of jsonLd(html)) {
    if (ld['@type'] !== 'CollectionPage') continue;
    for (const agg of [].concat(ld.mainEntity?.offers || [])) {
      for (const o of agg.offers || []) {
        if (/OutOfStock/i.test(o.availability || '')) continue;
        const it = o.itemOffered || {};
        out.push({
          sourceId: o.url?.match(/(\d+)\.html/)?.[1] || o.url,
          url: o.url,
          title: htmlText(o.name || ''),
          description: htmlText(it.description || ''),
          price: o.price,
          area: it.floorSize?.value,
          rooms: it.numberOfRooms,
          street: it.address?.streetAddress || null,
          locality: it.address?.addressLocality || '',
          image: o.image || null,
        });
      }
    }
  }
  return out;
}

export const nieruchomosciOnline = {
  name: 'nieruchomosci-online',
  label: 'Nieruchomości-online',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    const seg = { mieszkanie: 'mieszkania', dom: 'domy', dzialka: 'dzialki' }[city.kind || 'mieszkanie'];
    // Strona miasta obejmuje też okolice — dla domów/działek bierzemy wszystko (filtr odległości w ingest).
    const subs = city.center ? city.anchors : [city.slug];
    for (const sub of subs) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`https://${sub}.nieruchomosci-online.pl/${seg},sprzedaz/${page > 1 ? `?p=${page}` : ''}`);
      if (!html) break;
      const all = parseNolList(html).filter((o) => !seen.has(o.sourceId));
      if (!all.length) break;
      all.forEach((o) => seen.add(o.sourceId));
      yield* city.center ? all : all.filter((o) => sameCity(o.locality, city.name));
    }
  },
};
