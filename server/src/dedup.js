// Wykrywanie duplikatów: ta sama nieruchomość wystawiona w kilku serwisach
// (lub kilka razy w jednym, np. przez różne biura).
//
// Podejście:
//  1. Blokowanie — porównujemy tylko oferty z tego samego miasta i o zbliżonym metrażu.
//  2. Punktacja pary — metraż, cena, pokoje, piętro, ulica, lokalizacja, podobieństwo opisu.
//     Twarde sprzeczności (inna liczba pokoi, inne piętro) wykluczają duplikat.
//  3. Grupowanie (union-find) — pary powyżej progu łączymy w klastry.

import { shingles, jaccard, haversineMeters, normalizeStreet } from './normalize.js';

export const THRESHOLD_CROSS_SOURCE = 6;
export const THRESHOLD_SAME_SOURCE = 8.5;

export function pairScore(a, b, cache = new Map()) {
  // Jawne powiązanie (np. OLX przekierowuje do ogłoszenia Otodom) = pewny duplikat.
  if (a.externalRef && a.externalRef === b.id) return 100;
  if (b.externalRef && b.externalRef === a.id) return 100;

  if (!a.area || !b.area || !a.price || !b.price) return 0;

  let score = 0;

  // Domy i działki: różne miejscowości = różne nieruchomości.
  if (a.loc && b.loc && a.loc !== b.loc) return 0;

  // Metraż — portale często zaokrąglają (54.3 vs 54), stąd tolerancja; dla dużych działek względna.
  const dArea = Math.abs(a.area - b.area);
  const rel = dArea / Math.max(a.area, b.area);
  if (dArea <= 0.3 || rel <= 0.002) score += 3;
  else if (dArea <= 1.0 || rel <= 0.01) score += 2;
  else if (dArea <= 2.0 || rel <= 0.02) score += 0.5;
  else return 0;

  // Cena — różne biura potrafią wystawić z inną ceną; aktualizacje cen też się zdarzają.
  const dPrice = Math.abs(a.price - b.price) / Math.max(a.price, b.price);
  if (dPrice === 0) score += 3;
  else if (dPrice <= 0.01) score += 2.5;
  else if (dPrice <= 0.05) score += 1.5;
  else if (dPrice <= 0.10) score += 0;
  else score -= 3;

  if (a.rooms != null && b.rooms != null) {
    if (a.rooms !== b.rooms) return 0;
    score += 1;
  }
  if (a.floor != null && b.floor != null) {
    if (a.floor !== b.floor) return 0;
    score += 1;
  }
  const sa = normalizeStreet(a.street), sb = normalizeStreet(b.street);
  if (sa && sb) {
    score += sa === sb ? 2 : -1;
  }
  if (a.lat != null && b.lat != null && a.lng != null && b.lng != null) {
    const d = haversineMeters(a.lat, a.lng, b.lat, b.lng);
    // Portale często „rozmywają" lokalizację, więc karzemy tylko duże odległości.
    if (d < 150) score += 1.5;
    else if (d > 2000) return 0;
    else if (d > 800) score -= 2;
  }

  const sh = (o) => {
    if (!cache.has(o.id)) cache.set(o.id, shingles(`${o.title} ${o.description}`));
    return cache.get(o.id);
  };
  const sim = jaccard(sh(a), sh(b));
  // Biura używają szablonów opisów, więc tylko wysokie podobieństwo jest mocnym sygnałem.
  if (sim >= 0.6) score += 4;
  else if (sim >= 0.35) score += 1.5;

  return score;
}

class UnionFind {
  constructor(ids) { this.p = new Map(ids.map((id) => [id, id])); }
  find(x) {
    while (this.p.get(x) !== x) { this.p.set(x, this.p.get(this.p.get(x))); x = this.p.get(x); }
    return x;
  }
  union(a, b) {
    const ra = this.find(a), rb = this.find(b);
    if (ra !== rb) this.p.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }
}

/**
 * Zwraca Map<offerId, clusterId>. clusterId to najmniejsze (leksykograficznie) id w grupie,
 * dzięki czemu jest stabilne między kolejnymi importami.
 */
export function clusterOffers(offers) {
  const uf = new UnionFind(offers.map((o) => o.id));
  const cache = new Map();

  // Blokowanie po metrażu: kubełki logarytmiczne (~2% szerokości: ~1 m² dla mieszkań,
  // ~20 m² dla działki 1000 m²), porównujemy z kubełkiem sąsiednim.
  const bucketOf = (area) => Math.floor(Math.log(area) * 50);
  const buckets = new Map();
  for (const o of offers) {
    if (!o.area) continue;
    const k = `${o.city}|${bucketOf(o.area)}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  }

  const byId = new Map(offers.map((o) => [o.id, o]));
  for (const o of offers) {
    if (o.externalRef && byId.has(o.externalRef)) uf.union(o.id, o.externalRef);
  }

  for (const [key, list] of buckets) {
    const [city, a] = key.split('|');
    const neighbours = [...list, ...(buckets.get(`${city}|${Number(a) + 1}`) || [])];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < neighbours.length; j++) {
        const x = list[i], y = neighbours[j];
        if (x.id === y.id) continue;
        const threshold = x.source === y.source ? THRESHOLD_SAME_SOURCE : THRESHOLD_CROSS_SOURCE;
        if (pairScore(x, y, cache) >= threshold) uf.union(x.id, y.id);
      }
    }
  }

  const result = new Map();
  for (const o of offers) result.set(o.id, uf.find(o.id));
  return result;
}

const SOURCE_PRIORITY = ['otodom', 'morizon', 'gratka', 'nieruchomosci-online', 'domiporta', 'adresowo', 'gethome', 'olx', 'lento', 'sprzedawacz', 'sprzedajemy'];

/** Łączy oferty z jednej grupy w jeden rekord do wyświetlenia. */
export function mergeCluster(clusterId, members) {
  const sorted = [...members].sort(
    (a, b) => SOURCE_PRIORITY.indexOf(a.source) - SOURCE_PRIORITY.indexOf(b.source),
  );
  const pick = (field) => sorted.find((m) => m[field] != null && m[field] !== '')?.[field] ?? null;
  const prices = members.map((m) => m.price).filter(Boolean);
  const price = Math.min(...prices);
  const area = pick('area');
  const dates = members.map((m) => m.createdAt || m.firstSeen).filter(Boolean).sort();
  return {
    id: clusterId,
    city: sorted[0].city,
    kind: sorted[0].kind || 'mieszkanie',
    loc: pick('loc') || pick('locality'),
    dist: members.map((m) => m.dist).filter((d) => d != null).sort((x, y) => x - y)[0] ?? null,
    plot: pick('plot'),
    title: pick('title'),
    description: pick('description'),
    price,
    priceMax: Math.max(...prices),
    area,
    pricePerM2: area ? Math.round(price / area) : null,
    rooms: pick('rooms'),
    floor: pick('floor'),
    street: pick('street'),
    district: pick('district'),
    lat: pick('lat'),
    lng: pick('lng'),
    image: pick('image'),
    createdAt: dates[0] || null,
    // Kiedy agregator pierwszy raz zobaczył to mieszkanie (w którymkolwiek serwisie) — do oznaczania „NOWE".
    firstSeen: members.map((m) => m.firstSeen).filter(Boolean).sort()[0] || null,
    sources: sorted.map((m) => ({ source: m.source, url: m.url, price: m.price, offerId: m.id }))
      .sort((a, b) => a.price - b.price),
  };
}
