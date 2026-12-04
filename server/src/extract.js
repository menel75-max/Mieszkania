// Wyciąganie danych strukturalnych osadzonych w HTML (bez zewnętrznych bibliotek).
// Większość dużych portali to aplikacje Next.js/Nuxt, które wkładają cały stan strony
// do <script> jako JSON — to dużo stabilniejsze niż parsowanie znaczników HTML.

export function scriptById(html, id) {
  const re = new RegExp(`<script[^>]*id=["']${id}["'][^>]*>([\\s\\S]*?)</script>`, 'i');
  const m = html.match(re);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

export function nextData(html) { return scriptById(html, '__NEXT_DATA__'); }

/** window.__X__ = {...}; lub window.__X__ = "{\"...\"}"; */
export function windowState(html, name) {
  const idx = html.indexOf(`${name}`);
  if (idx < 0) return null;
  const start = html.indexOf('=', idx) + 1;
  let s = html.slice(start).trimStart();
  try {
    if (s.startsWith('"')) {
      const end = findStringEnd(s);
      return JSON.parse(JSON.parse(s.slice(0, end + 1)));
    }
    if (s.startsWith('{')) return JSON.parse(s.slice(0, findObjectEnd(s) + 1));
  } catch { /* ignore */ }
  return null;
}

function findStringEnd(s) {
  for (let i = 1; i < s.length; i++) {
    if (s[i] === '\\') { i++; continue; }
    if (s[i] === '"') return i;
  }
  return -1;
}

function findObjectEnd(s) {
  let depth = 0, inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

export function jsonLd(html) {
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const v = JSON.parse(m[1].trim());
      out.push(...(Array.isArray(v) ? v : [v]));
    } catch { /* ignore */ }
  }
  return out;
}

/** Przechodzi po dowolnym JSON-ie i zbiera obiekty spełniające predykat. */
export function deepCollect(root, predicate, limit = 2000) {
  const found = [];
  const seen = new Set();
  const stack = [root];
  while (stack.length && found.length < limit) {
    const v = stack.pop();
    if (!v || typeof v !== 'object' || seen.has(v)) continue;
    seen.add(v);
    if (!Array.isArray(v) && predicate(v)) { found.push(v); continue; }
    for (const k in v) stack.push(v[k]);
  }
  return found;
}

const first = (...vals) => vals.find((v) => v != null && v !== '');
const num = (v) => (v && typeof v === 'object' ? first(v.value, v.amount, v.price) : v);

/**
 * Uniwersalny „wykrywacz ogłoszeń": szuka obiektów, które mają cenę, metraż i adres URL.
 * Używany przez adaptery serwisów, które nie mają stabilnego, znanego formatu.
 */
export function genericListings(root, baseUrl) {
  const items = deepCollect(root, (o) => {
    const price = num(first(o.price, o.totalPrice, o.offers?.price, o.priceValue));
    const area = num(first(o.area, o.areaInSquareMeters, o.floorSize, o.size, o.surface));
    const url = first(o.url, o.link, o.href, o.offers?.url);
    return price && area && typeof url === 'string';
  });
  return items.map((o) => {
    const url = first(o.url, o.link, o.href, o.offers?.url);
    return {
      sourceId: first(o.id, o.offerId, o.adId, o.identifier, url),
      url: url.startsWith('http') ? url : new URL(url, baseUrl).toString(),
      title: first(o.title, o.name, o.headline),
      description: first(o.description, o.shortDescription, ''),
      price: num(first(o.price, o.totalPrice, o.offers?.price, o.priceValue)),
      area: num(first(o.area, o.areaInSquareMeters, o.floorSize, o.size, o.surface)),
      rooms: first(o.rooms, o.roomsNumber, o.numberOfRooms, o.roomsNum),
      floor: first(o.floor, o.floorNumber, o.floorNo),
      street: first(o.street, o.address?.streetAddress, o.location?.street?.name),
      district: first(o.district, o.location?.district?.name, o.address?.addressLocality),
      lat: first(o.lat, o.latitude, o.geo?.latitude, o.location?.coordinates?.latitude),
      lng: first(o.lng, o.lon, o.longitude, o.geo?.longitude, o.location?.coordinates?.longitude),
      image: first(o.image?.url, Array.isArray(o.image) ? o.image[0] : o.image, o.photo, o.images?.[0]?.url, o.images?.[0]),
      createdAt: first(o.createdAt, o.dateCreated, o.datePosted, o.date),
    };
  });
}

export function genericFromHtml(html, baseUrl) {
  const roots = [nextData(html), scriptById(html, '__NUXT_DATA__'), windowState(html, 'window.__NUXT__'),
    windowState(html, 'window.__INITIAL_STATE__'), jsonLd(html)].filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const r of roots) {
    for (const item of genericListings(r, baseUrl)) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      out.push(item);
    }
  }
  return out;
}
