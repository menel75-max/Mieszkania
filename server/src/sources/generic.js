import { politeFetch } from '../http.js';
import { genericFromHtml } from '../extract.js';

/**
 * Adapter dla serwisów bez dedykowanego parsera. Pobiera kolejne strony wyników
 * i wyciąga ogłoszenia z danych strukturalnych (Next/Nuxt state, JSON-LD).
 * Gdy serwis zmieni układ, wystarczy poprawić `url` lub dopisać dedykowany parser.
 */
export function makeGenericSource({ name, label, base, url }) {
  return {
    name,
    label,
    async *fetchCity(city, { maxPages }) {
      const seen = new Set();
      for (let page = 1; page <= maxPages; page++) {
        const html = await politeFetch(url(city, page));
        if (!html) return;
        const items = genericFromHtml(html, base).filter((i) => !seen.has(i.url));
        if (!items.length) return; // koniec wyników lub nieobsługiwany format
        for (const i of items) { seen.add(i.url); yield i; }
      }
    },
  };
}

const noDash = (v) => v.replace('--', '-');

export const morizon = makeGenericSource({
  name: 'morizon', label: 'Morizon', base: 'https://www.morizon.pl',
  url: (c, p) => `https://www.morizon.pl/mieszkania/${c.slug}/?page=${p}`,
});

export const gratka = makeGenericSource({
  name: 'gratka', label: 'Gratka', base: 'https://gratka.pl',
  url: (c, p) => `https://gratka.pl/nieruchomosci/mieszkania/${c.slug}/sprzedaz?page=${p}`,
});

export const nieruchomosciOnline = makeGenericSource({
  name: 'nieruchomosci-online', label: 'Nieruchomości-online', base: 'https://www.nieruchomosci-online.pl',
  url: (c, p) => `https://${c.slug}.nieruchomosci-online.pl/mieszkania,sprzedaz/?p=${p}`,
});

export const domiporta = makeGenericSource({
  name: 'domiporta', label: 'Domiporta', base: 'https://www.domiporta.pl',
  url: (c, p) => `https://www.domiporta.pl/mieszkanie/sprzedam/${noDash(c.voiv)}/${c.slug}?PageNumber=${p}`,
});

export const adresowo = makeGenericSource({
  name: 'adresowo', label: 'Adresowo', base: 'https://adresowo.pl',
  url: (c, p) => `https://adresowo.pl/mieszkania/${c.adresowo || c.slug}/${p > 1 ? `_l${p}` : ''}`,
});
