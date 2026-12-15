import { politeFetch } from '../http.js';
import { htmlText, sameCity } from '../extract.js';

// Sprzedawacz.pl: wyszukiwanie po nazwie miasta w kategorii „mieszkania na sprzedaż".
export function parseSprzedawaczList(html) {
  const parts = html.split(/<div class="title"><a href="(?=https:\/\/sprzedawacz\.pl\/ogloszenia\/[^"]+--)/).slice(1);
  return parts.map((p) => {
    const c = p.slice(0, 4000);
    const url = c.match(/^([^"]+)"/)?.[1];
    const ext = htmlText(c.match(/<div class="ext_i">([\s\S]*?)<\/div>/)?.[1] || '');
    const loc = htmlText((c.match(/fa-map-marker-alt"><\/i>([\s\S]*?)<i/)?.[1] || '').replace(/,\s*$/, ''));
    return {
      sourceId: url?.match(/--([A-Za-z0-9_-]+)\.html/)?.[1],
      url,
      title: htmlText(c.match(/title="([^"]+)"/)?.[1] || ''),
      price: htmlText(c.match(/<div class="price">([^<]+)<\/div>/)?.[1] || ''),
      area: ext.match(/Powierzchnia:\s*([\d.,]+)/)?.[1],
      rooms: ext.match(/Liczba pokoi:\s*(\d+)/)?.[1],
      floor: ext.match(/Piętro:\s*([^•]+)/)?.[1]?.trim(),
      locality: loc,
      createdAt: c.match(/fa-clock"><\/i>\s*(\d{4}-\d{2}-\d{2})/)?.[1],
    };
  }).filter((o) => o.sourceId && o.url);
}

// Zdjęcie jest przed tytułem karty, więc dopasowujemy je osobno po tytule (alt).
function imagesByTitle(html) {
  const map = new Map();
  for (const m of html.matchAll(/<img src="(https:\/\/img\d*\.sprzedawacz\.pl\/[^"]+)" alt="([^"]+)"/g)) map.set(htmlText(m[2]).replace(/\.\.\.$/, ''), m[1]);
  return map;
}

export const sprzedawacz = {
  name: 'sprzedawacz',
  label: 'Sprzedawacz',
  async *fetchCity(city, { maxPages }) {
    const seen = new Set();
    const seg = { mieszkanie: 'mieszkania', dom: 'domy', dzialka: 'dzialki' }[city.kind || 'mieszkanie'];
    const names = city.center ? city.anchorCities.map((c) => c.name) : [city.name];
    for (const name of names) for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`https://sprzedawacz.pl/nieruchomosci/${seg}/sprzedaz/?q=${encodeURIComponent(name)}${page > 1 ? `&page=${page}` : ''}`);
      if (!html) break;
      const imgs = imagesByTitle(html);
      const items = parseSprzedawaczList(html).filter((o) => !seen.has(o.sourceId));
      if (!items.length) break;
      for (const o of items) {
        seen.add(o.sourceId);
        if (!city.center && !sameCity(o.locality || o.title, city.name)) continue;
        const img = [...imgs].find(([t]) => o.title.startsWith(t))?.[1];
        yield { ...o, image: img || null };
      }
    }
  },
};
