import { politeFetch } from '../http.js';
import { nextData, genericFromHtml } from '../extract.js';

// Otodom (Next.js): lista ogłoszeń w __NEXT_DATA__ → props.pageProps.data.searchAds.items
export const otodom = {
  name: 'otodom',
  label: 'Otodom',
  async *fetchCity(city, { maxPages }) {
    // Domy/działki: wyszukiwanie Otodom w promieniu od miejscowości (distanceRadius).
    const anchor = city.center ? city.anchorCities[0] : city;
    const path = city.otodomPath || anchor.otodomPath || `${anchor.voiv}/${anchor.slug}/${anchor.slug}/${anchor.slug}`;
    const seg = { mieszkanie: 'mieszkanie', dom: 'dom', dzialka: 'dzialka' }[city.kind || 'mieszkanie'];
    const radius = city.center ? `&distanceRadius=${city.radiusKm}` : '';
    for (let page = 1; page <= maxPages; page++) {
      const url = `https://www.otodom.pl/pl/wyniki/sprzedaz/${seg}/${path}?limit=72&page=${page}&by=LATEST&direction=DESC${radius}`;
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
          locality: it.location?.address?.city?.name
            || it.location?.reverseGeocoding?.locations?.find((l) => /city|village|town|district/i.test(l.locationLevel))?.name
            || it.location?.reverseGeocoding?.locations?.at?.(-1)?.name,
          plot: it.terrainAreaInSquareMeters ?? it.plotArea ?? null,
          _withinRadius: !!city.center, // Otodom sam ograniczył wyniki do promienia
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
