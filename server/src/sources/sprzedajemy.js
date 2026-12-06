import { politeFetch } from '../http.js';
import { htmlText } from '../extract.js';

// Sprzedajemy.pl: dział nieruchomości danego miasta; zostawiamy tylko ogłoszenia
// z kategorii „mieszkania na sprzedaż" (link lokalizacji karty).
export function parseSprzedajemyList(html) {
  const parts = html.split(/<li id="offer-(?=\d+")/).slice(1);
  return parts.map((p) => {
    const c = p.slice(0, 7000);
    const id = c.match(/^(\d+)/)?.[1];
    const href = c.match(/<h2 class="title[^"]*">\s*<a href="([^"]+)"/)?.[1];
    const area = c.match(/Pow\.:\s*<\/span>\s*([\d.,]+)\s*m/)?.[1];
    const rooms = c.match(/Liczba pokoi:\s*<\/span>\s*(\d+)/)?.[1] || c.match(/(\d+)\s*pok/)?.[1];
    return {
      sourceId: id,
      url: href ? new URL(href, 'https://sprzedajemy.pl').toString() : null,
      title: htmlText(c.match(/<h2 class="title[^"]*">\s*<a[^>]*>([\s\S]*?)<\/a>/)?.[1] || ''),
      price: htmlText(c.match(/<span class="price[^"]*">([^<]+)<\/span>/)?.[1] || ''),
      area,
      rooms,
      image: c.match(/<img src="(https:\/\/thumbs\.img-sprzedajemy\.pl\/[^"]+)"/)?.[1] || null,
      category: c.match(/<a class="location" href="([^"]+)"/)?.[1] || '',
      createdAt: c.match(/<time class="time" datetime="([^"]+)"/)?.[1]?.replace(' ', 'T'),
    };
  }).filter((o) => o.sourceId && o.url);
}

export const sprzedajemy = {
  name: 'sprzedajemy',
  label: 'Sprzedajemy',
  async *fetchCity(city, { maxPages }) {
    for (let page = 1; page <= maxPages; page++) {
      const html = await politeFetch(`https://sprzedajemy.pl/${city.slug}/nieruchomosci${page > 1 ? `?offset=${(page - 1) * 30}` : ''}`);
      if (!html) return;
      const all = parseSprzedajemyList(html);
      if (!all.length) return;
      yield* all.filter((o) => /\/nieruchomosci\/mieszkania\/sprzedaz/.test(o.category) && o.category.includes(`/${city.slug}/`));
      if (all.length < 30) return;
    }
  },
};
