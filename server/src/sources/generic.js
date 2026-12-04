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
