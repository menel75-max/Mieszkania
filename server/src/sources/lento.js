import { politeFetch } from '../http.js';
import { htmlText } from '../extract.js';

// Lento.pl: ogłoszenia lokalne na subdomenie miasta, np. radzyn-podlaski.lento.pl.
// Lista zawiera też oferty z okolicy (Łuków, Biała Podlaska…) — zostawiamy tylko z subdomeny miasta.
export function parseLentoList(html, citySlug) {
  const parts = html.split(/<div class="tablelist-tr[^"]*" data-id="/).slice(1);
  return parts.map((p) => {
    const c = p; // jedna karta (bez limitu — galeria zdjęć potrafi mieć kilkadziesiąt kB)
    const id = c.match(/^(\d+)/)?.[1];
    const a = c.match(/<a href="(https:\/\/([a-z0-9-]+)\.lento\.pl\/[^"]+,\d+\.html)" class="title-list-item">([^<]+)<\/a>/);
    const attrs = [...c.matchAll(/<span class="list-atrr-item-tab">([^<]*)<\/span>/g)].map((m) => htmlText(m[1]));
    const area = attrs.find((t) => /m2|m²/.test(t));
    const rooms = attrs.find((t) => /pok/.test(t));
    return {
      sourceId: id,
      url: a?.[1],
      sub: a?.[2],
      title: htmlText(a?.[3] || ''),
      price: htmlText(c.match(/<span class="price-list-item">([^<]+)<\/span>/)?.[1] || ''),
      area: area?.replace(/m2|m²/, ''),
      rooms,
      description: htmlText(c.match(/<p class="hidden-xs[^"]*">([\s\S]*?)<\/p>/)?.[1] || ''),
      image: c.match(/data-src="(https:\/\/st-lento\.pl\/adpics\/[^"]+\.jpg)"/)?.[1] || null,
      agency: /Oferta pośrednika/.test(c) ? 'pośrednik' : null,
    };
  }).filter((o) => o.sourceId && o.url && (!citySlug || o.sub === citySlug));
}

export const lento = {
  name: 'lento',
  label: 'Lento',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    const path = { mieszkanie: 'mieszkania/sprzedaz', dom: 'domy/sprzedaz', dzialka: 'dzialki' }[city.kind || 'mieszkanie'];
    // Domy/działki: lista obejmuje też okoliczne miejscowości (subdomena ogłoszenia = miejscowość).
    const subs = city.center ? city.anchors : [city.slug];
    for (const sub of subs) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`https://${sub}.lento.pl/nieruchomosci/${path}.html${page > 1 ? `?page=${page}` : ''}`);
      if (!html) break;
      const items = parseLentoList(html, city.center ? null : city.slug).filter((o) => !seen.has(o.sourceId));
      if (!items.length) break;
      for (const o of items) { seen.add(o.sourceId); yield { ...o, locality: o.sub }; }
    }
  },
};
