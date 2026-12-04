import { politeFetch } from '../http.js';
import { nextData, genericFromHtml } from '../extract.js';

// Otodom (Next.js): lista ogłoszeń w __NEXT_DATA__ → props.pageProps.data.searchAds.items
export const otodom = {
  name: 'otodom',
  label: 'Otodom',
  async *fetchCity(city, { maxPages }) {
    for (let page = 1; page <= maxPages; page++) {
      const path = city.otodomPath || `${city.voiv}/${city.slug}/${city.slug}/${city.slug}`;
      const url = `https://www.otodom.pl/pl/wyniki/sprzedaz/mieszkanie/${path}?limit=72&page=${page}&by=LATEST&direction=DESC`;
      const html = await politeFetch(url);
      if (!html) return;
      const data = nextData(html);
      const search = data?.props?.pageProps?.data?.searchAds;
      const items = search?.items;
      if (!items) {
        // Fallback, gdyby struktura się zmieniła.
        const generic = genericFromHtml(html, 'https://www.otodom.pl');
        if (!generic.length) return;
        yield* generic.map((g) => ({ ...g, sourceId: otodomId(g.url) || g.sourceId }));
        continue;
      }
      if (!items.length) return;
      for (const it of items) {
        const link = `https://www.otodom.pl/pl/oferta/${it.slug}`;
        yield {
          sourceId: otodomId(link) || it.id,
          url: link,
          title: it.title,
          description: it.shortDescription,
          price: it.totalPrice?.value,
          area: it.areaInSquareMeters,
          rooms: it.roomsNumber,
          floor: it.floorNumber,
          street: it.location?.address?.street?.name,
          district: it.location?.reverseGeocoding?.locations?.find((l) => l.locationLevel === 'district')?.name,
          image: it.images?.[0]?.medium || it.images?.[0]?.large,
          createdAt: it.dateCreated,
          agency: it.agency?.name,
        };
      }
      if (search.pagination && page >= search.pagination.totalPages) return;
    }
  },
};

/** Publiczny identyfikator Otodom z końcówki adresu, np. ...-ID4uK9z → 4uK9z */
export function otodomId(url = '') {
  const m = String(url).match(/-ID([A-Za-z0-9]+)(?:[/?#]|$)/);
  return m ? m[1] : null;
}
