import { politeFetch } from '../http.js';
import { htmlText, sameCity } from '../extract.js';
import { resolveLocality, km } from '../geo.js';

// Adresowo: karty ofert w HTML (<div data-offer-card data-id="…">). Strona wyników dokłada
// oferty z okolicznych miejscowości, więc zostawiamy tylko te z wybranego miasta.
// Piętro, współrzędne i pełny opis są na stronie ogłoszenia (JSON-LD typu Place).
const BASE = 'https://adresowo.pl';
const MAX_DETAILS = Number(process.env.ADRESOWO_MAX_DETAILS || 40);

export function parseAdresowoList(html) {
  const parts = html.split(/<div[^>]*data-offer-card/).slice(1);
  return parts.map((p) => {
    const card = p.slice(0, 8000);
    const id = card.match(/data-id="(\d+)"/)?.[1];
    const href = card.match(/href="([^"]+)"[^>]*data-track="offer-link"/)?.[1];
    const num = (unit) => card.match(new RegExp(`font-bold">([^<]+)</span>\\s*<span[^>]*>\\s*${unit}`))?.[1];
    const lines = [...card.matchAll(/<span class="line-clamp-1[^"]*">([^<]*)<\/span>/g)].map((m) => htmlText(m[1]));
    return {
      sourceId: id,
      url: href ? new URL(href, BASE).toString() : null,
      price: num('zł') && htmlText(num('zł')),
      area: num('m²') && htmlText(num('m²')),
      rooms: num('pok') && htmlText(num('pok')),
      locality: lines[0] || '',
      street: lines[1] || null,
      description: htmlText(card.match(/<p class="mb-3 line-clamp-4[^"]*">([\s\S]*?)<\/p>/)?.[1] || ''),
      image: card.match(/<img[^>]+src="([^"]+)"/)?.[1] || null,
      title: htmlText(card.match(/<img[^>]+alt="([^"]+)"/)?.[1] || ''),
    };
  }).filter((o) => o.sourceId && o.url);
}

export function parseAdresowoDetail(html) {
  const out = {};
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    for (const node of j['@graph'] || [j]) {
      if (node['@type'] === 'Place') {
        out.lat = node.geo?.latitude;
        out.lng = node.geo?.longitude;
        out.description = node.description;
        const name = node.name || '';
        const fl = name.match(/(\d+)\s*piętro/) || (/parter/i.test(name) ? ['', '0'] : null);
        if (fl) out.floor = Number(fl[1]);
      }
    }
  }
  const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  if (og) out.image = og;
  const title = html.match(/<meta property="og:title" content="([^"]+)"/)?.[1];
  if (title) out.title = htmlText(title);
  return out;
}

export const adresowo = {
  name: 'adresowo',
  label: 'Adresowo',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    let details = 0;
    const seg = { mieszkanie: 'mieszkania', dom: 'domy', dzialka: 'dzialki' }[city.kind || 'mieszkanie'];
    // Strona miasta/wsi zawiera też „oferty z najbliższej okolicy" — dla domów/działek to zaleta.
    const slugs = city.center ? (city.adresowo ? [city.adresowo] : city.anchorCities.map((c) => c.adresowo || c.slug)) : [city.adresowo || city.slug];
    for (const slug of slugs) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`${BASE}/${seg}/${slug}/${page > 1 ? `_l${page}` : ''}`);
      if (!html) break;
      const all = parseAdresowoList(html).filter((o) => !seen.has(o.sourceId));
      all.forEach((o) => seen.add(o.sourceId));
      // Mieszkania: tylko z miasta. Domy/działki: odrzucamy to, co na pewno jest za daleko (reszta po szczegółach).
      const local = city.center
        ? all.filter((o) => { const g = resolveLocality(o.locality, city.center); return !g || km(g, city.center) <= city.radiusKm + 3; })
        : all.filter((o) => sameCity(o.locality, city.name));
      for (const o of local) {
        let extra = {};
        if (details < MAX_DETAILS) {
          details++;
          try { extra = parseAdresowoDetail((await politeFetch(o.url)) || ''); } catch { /* lista wystarczy */ }
        }
        yield { ...o, ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v != null && v !== '')) };
      }
      // Koniec, gdy na stronie nie ma już ofert z tego miasta (dalej są tylko okoliczne).
      if (!local.length || all.length < 20) break;
    }
  },
};
