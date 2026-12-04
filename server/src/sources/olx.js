import { politeFetch } from '../http.js';
import { windowState, genericFromHtml } from '../extract.js';
import { otodomId } from './otodom.js';

// OLX: stan strony w window.__PRERENDERED_STATE__ (JSON zapisany jako string).
// Część ogłoszeń OLX to kopie ogłoszeń z Otodom — oznaczamy je przez externalRef,
// więc deduplikacja złączy je z oryginałem bez zgadywania.
export const olx = {
  name: 'olx',
  label: 'OLX',
  async *fetchCity(city, { maxPages }) {
    for (let page = 1; page <= maxPages; page++) {
      const url = `https://www.olx.pl/nieruchomosci/mieszkania/sprzedaz/${city.slug}/?page=${page}&search%5Border%5D=created_at:desc`;
      const html = await politeFetch(url);
      if (!html) return;
      const state = windowState(html, 'window.__PRERENDERED_STATE__');
      const ads = state?.listing?.listing?.ads;
      if (!ads) {
        const generic = genericFromHtml(html, 'https://www.olx.pl');
        if (!generic.length) return;
        yield* generic;
        continue;
      }
      if (!ads.length) return;
      for (const ad of ads) {
        const param = (key) => ad.params?.find((p) => p.key === key);
        const oid = /otodom\.pl/.test(ad.url) ? otodomId(ad.url) : null;
        yield {
          sourceId: ad.id,
          url: ad.url,
          title: ad.title,
          description: ad.description,
          price: ad.price?.regularPrice?.value,
          area: param('m')?.normalizedValue ?? param('m')?.value,
          rooms: param('rooms')?.normalizedValue,
          floor: param('floor_select')?.normalizedValue?.replace('floor_', ''),
          district: ad.location?.districtName,
          lat: ad.map?.lat,
          lng: ad.map?.lon,
          image: ad.photos?.[0],
          createdAt: ad.createdTime,
          externalRef: oid ? `otodom:${oid}` : null,
        };
      }
      if (state.listing?.listing?.totalPages && page >= state.listing.listing.totalPages) return;
    }
  },
};
