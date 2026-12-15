import { politeFetch } from '../http.js';
import { htmlText, sameCity } from '../extract.js';

// Domiporta: karty <article class="sneakpeak …" data-detail-id="…" data-href="…">.
const BASE = 'https://www.domiporta.pl';

export function parseDomiportaList(html) {
  return html.split(/<article class="sneakpeak/).slice(1).map((p) => {
    const c = p.slice(0, 9000);
    const id = c.match(/data-detail-id="(\d+)"/)?.[1];
    const href = c.match(/data-href="([^"]+)"/)?.[1];
    const span = (cls) => c.match(new RegExp(`class="${cls}"[^>]*>([\\s\\S]*?)</span>`))?.[1];
    const img = c.match(/<img[^>]+(?:data-src|src)="?([^"\s>]+)/)?.[1];
    return {
      sourceId: id,
      url: href ? new URL(href, BASE).toString() : null,
      title: htmlText(c.match(/sneakpeak__title--bold">([\s\S]*?)<\/h2>/)?.[1] || ''),
      price: htmlText(span('sneakpeak__price_value') || ''),
      area: htmlText((span('sneakpeak__details_item sneakpeak__details_item--area') || '').replace(/<abbr[\s\S]*/, '')),
      rooms: htmlText(span('sneakpeak__details_item sneakpeak__details_item--room') || ''),
      locality: htmlText(c.match(/sneakpeak__localization">([\s\S]*?)<\/span>/)?.[1] || ''),
      image: img ? img.replace('/small/', '/big/') : null,
    };
  }).filter((o) => o.sourceId && o.url).map((o) => ({
    ...o,
    street: o.locality.split(',').slice(1).join(',').trim() || null,
    floor: /parter/i.test(o.title) ? 0 : null,
  }));
}

export const domiporta = {
  name: 'domiporta',
  label: 'Domiporta',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    const seg = { dom: 'dom', dzialka: 'dzialke' }[city.kind];
    const bases = city.center
      ? city.powiats.map((p) => `${BASE}/${seg}/sprzedam/lubelskie/${p}`)
      : [`${BASE}/mieszkanie/sprzedam/${city.voiv.replace('--', '-')}/${city.slug}`];
    for (const b of bases) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`${b}${page > 1 ? `?PageNumber=${page}` : ''}`);
      if (!html) break;
      const all = parseDomiportaList(html).filter((o) => !seen.has(o.sourceId));
      if (!all.length) break;
      all.forEach((o) => seen.add(o.sourceId));
      yield* city.center ? all : all.filter((o) => sameCity(o.locality, city.name));
    }
  },
};
