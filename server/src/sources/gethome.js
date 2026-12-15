import { politeFetch } from '../http.js';
import { windowState } from '../extract.js';

// Gethome.pl: oferty w window.__INITIAL_STATE__.offerList.offers.offers.
const pick = (o, re) => { for (const k of Object.keys(o)) if (re.test(k) && o[k] != null && typeof o[k] !== 'object') return o[k]; return null; };
const val = (v) => (v && typeof v === 'object' ? v.value ?? v.amount ?? v.total ?? null : v);

export function parseGethome(state, kind = 'mieszkanie') {
  const list = state?.offerList?.offers?.offers || [];
  return list.map((x) => {
    const p = x.property || {};
    const price = val(x.price) ?? pick(x, /^(price|total_price|price_value)$/i);
    const area = kind === 'dzialka' ? (p.lot_size ?? p.size ?? val(x.size)) : (p.size ?? val(x.size) ?? val(x.area));
    const slug = x.slug || pick(x, /slug/i);
    return {
      sourceId: String(x.id ?? slug),
      url: slug ? `https://gethome.pl/oferta/${slug}/` : null,
      title: x.name || x.title || null,
      description: x.description,
      price,
      area,
      rooms: p.room_number ?? x.room_number ?? x.rooms,
      floor: p.floor ?? x.floor,
      street: p.address_details?.street || null,
      locality: p.address_details?.city || p.location?.short_name || '',
      plot: kind === 'dom' ? p.lot_size : null,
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
    const bases = city.center
      ? city.powiats.map((p) => (city.kind === 'dom' ? `https://gethome.pl/domy/na-sprzedaz/${p}/` : `https://gethome.pl/dzialki/${p}/`))
      : [`https://gethome.pl/mieszkania/na-sprzedaz/${city.slug}/`];
    for (const b of bases) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`${b}${page > 1 ? `?page=${page}` : ''}`);
      if (!html) break;
      const st = windowState(html, 'window.__INITIAL_STATE__');
      const items = parseGethome(st, city.kind).filter((o) => !seen.has(o.sourceId));
      if (!items.length) break;
      for (const o of items) {
        seen.add(o.sourceId);
        yield o;
      }
      if (page >= (st?.offerList?.offers?.pageCount || 1)) break;
    }
  },
};
