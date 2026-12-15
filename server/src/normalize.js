// Normalizacja pól z różnych serwisów do wspólnego formatu.

export function stripDiacritics(s = '') {
  return String(s)
    .replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function toNumber(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const cleaned = String(v).replace(/ /g, ' ').replace(/[^\d,.\-]/g, '').replace(',', '.');
  // "1.250.000" -> kilka kropek to separatory tysięcy
  const dots = (cleaned.match(/\./g) || []).length;
  const n = Number(dots > 1 ? cleaned.replace(/\./g, '') : cleaned);
  return Number.isFinite(n) ? n : null;
}

export function normalizePrice(v) {
  const n = toNumber(v);
  return n && n > 1000 ? Math.round(n) : null;
}

export function normalizeArea(v, kind = 'mieszkanie') {
  let n = toNumber(v);
  if (typeof v === 'string' && /\bha\b/i.test(v)) n = n * 10000; // „1,5 ha"
  const max = kind === 'dzialka' ? 5e6 : 3000;
  return n && n > 5 && n < max ? Math.round(n * 100) / 100 : null;
}

const WORD_NUMBERS = {
  ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6, SEVEN: 7, EIGHT: 8, NINE: 9, TEN: 10,
  MORE: 10, MORE_THAN_TEN: 10, TEN_OR_MORE: 10,
};

export function normalizeRooms(v) {
  if (v == null) return null;
  if (typeof v === 'string') {
    const up = v.toUpperCase().replace(/^ROOMS?_/, '');
    if (WORD_NUMBERS[up] != null) return WORD_NUMBERS[up];
    const m = v.match(/\d+/);
    return m ? Number(m[0]) : null;
  }
  const n = toNumber(v);
  return n && n > 0 && n < 30 ? Math.round(n) : null;
}

const FLOOR_WORDS = {
  GROUND: 0, PARTER: 0, CELLAR: -1, SUTERENA: -1, GARRET: null, PODDASZE: null,
  FIRST: 1, SECOND: 2, THIRD: 3, FOURTH: 4, FIFTH: 5, SIXTH: 6, SEVENTH: 7,
  EIGHTH: 8, NINTH: 9, TENTH: 10, ABOVE_TENTH: 11, HIGHER_10: 11,
};

export function normalizeFloor(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v;
  const s = stripDiacritics(String(v)).toUpperCase().replace(/^FLOOR_/, '').trim();
  if (s in FLOOR_WORDS) return FLOOR_WORDS[s];
  if (/PARTER/.test(s)) return 0;
  const m = s.match(/-?\d+/);
  return m ? Number(m[0]) : null;
}

export function normalizeStreet(v) {
  if (!v) return null;
  let s = stripDiacritics(String(v)).toLowerCase();
  s = s.replace(/\b(ul|al|pl|os|ulica|aleja|aleje|plac|osiedle)\b\.?/g, ' ');
  s = s.replace(/\d+[a-z]?(\/\d+)?/g, ' '); // numery budynków
  s = s.replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  return s || null;
}

export function normalizeText(v) {
  return stripDiacritics(String(v || '')).toLowerCase().replace(/<[^>]+>/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Zbiór 3-wyrazowych „shingli" do porównania opisów (Jaccard). */
export function shingles(text, k = 3) {
  const words = normalizeText(text).split(' ').filter((w) => w.length > 1);
  const out = new Set();
  for (let i = 0; i + k <= words.length; i++) out.add(words.slice(i, i + k).join(' '));
  return out;
}

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const x of small) if (big.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Ujednolicona oferta. Każde źródło zwraca obiekty w tym kształcie. */
export function makeOffer(source, raw) {
  const kind = raw.kind || 'mieszkanie';
  const price = normalizePrice(raw.price);
  const area = normalizeArea(raw.area, kind);
  return {
    kind,
    locality: raw.locality ? String(raw.locality).trim().slice(0, 120) : null,
    loc: raw.loc || null,
    dist: raw.dist != null ? Math.round(raw.dist * 10) / 10 : null,
    plot: kind === 'dom' ? normalizeArea(raw.plot, 'dzialka') : null,
    id: `${source}:${raw.sourceId}`,
    source,
    sourceId: String(raw.sourceId),
    url: raw.url,
    city: raw.city,
    title: (raw.title || '').trim().slice(0, 300),
    description: (raw.description || '').slice(0, 5000),
    price,
    area,
    rooms: kind === 'dzialka' ? null : normalizeRooms(raw.rooms),
    floor: kind === 'mieszkanie' ? normalizeFloor(raw.floor) : null,
    street: raw.street ? String(raw.street).trim() : null, // do wyświetlenia; porównanie przez normalizeStreet()
    district: raw.district ? String(raw.district).trim() : null,
    lat: toNumber(raw.lat),
    lng: toNumber(raw.lng),
    image: raw.image || null,
    createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : null,
    // Np. ogłoszenie OLX, które jest kopią ogłoszenia z Otodom: "otodom:12345"
    externalRef: raw.externalRef || null,
    agency: raw.agency || null,
  };
}
