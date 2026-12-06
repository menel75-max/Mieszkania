import { politeFetch } from '../http.js';
import { windowState } from '../extract.js';

// Gethome.pl: oferty w window.__INITIAL_STATE__.offerList.offers.offers.
const pick = (o, re) => { for (const k of Object.keys(o)) if (re.test(k) && o[k] != null && typeof o[k] !== 'object') return o[k]; return null; };
const val = (v) => (v && typeof v === 'object' ? v.value ?? v.amount ?? v.total ?? null : v);

export function parseGethome(state) {
  const list = state?.offerList?.offers?.offers || [];
  return list.map((x) => {
    const price = val(x.price) ?? pick(x, /^(price|total_price|price_value)$/i);
    const area = val(x.size) ?? val(x.area) ?? pick(x, /^(size|area|surface|size_value)$/i);
    const slug = x.slug || pick(x, /slug/i);
    const loc = x.location || {};
    return {
      sourceId: String(x.id ?? x.uuid ?? slug),
      url: slug ? `https://gethome.pl/oferta/${slug}/` : null,
      title: x.name || x.title || pick(x, /title|name/i),
      description: x.description,
      price,
      area,
      rooms: x.room_number ?? x.rooms ?? pick(x, /room/i),
      floor: x.floor ?? pick(x, /^floor$/i),
      street: loc.street?.name || loc.street || null,
      locality: [loc.city?.name, loc.town?.name, loc.name, loc.short_name, typeof loc === 'string' ? loc : null, x.location_name, JSON.stringify(loc)].filter(Boolean).join(' '),
      lat: x.coordinates?.lat,
      lng: x.coordinates?.lon,
      image: x.pictures?.[0]?.o_img_500 || null,
      createdAt: x.created_at,
      agency: x.agency?.name,
    };
  }).filter((o) => o.url);
}

export const gethome = {
  name: 'gethome',
  label: 'Gethome',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`https://gethome.pl/mieszkania/na-sprzedaz/${city.slug}/${page > 1 ? `?page=${page}` : ''}`);
      if (!html) return;
      const st = windowState(html, 'window.__INITIAL_STATE__');
      const items = parseGethome(st).filter((o) => !seen.has(o.sourceId));
      if (!items.length) return;
      for (const o of items) {
        seen.add(o.sourceId);
        yield o;
      }
      if (page >= (st?.offerList?.offers?.pageCount || 1)) return;
    }
  },
};
