// Raport budowy stron (do poprawiania odczytu ofert), wypisywany do logu zadania.
// Nie zapisuje stron w całości; usuwa klucze/tokeny, które serwisy umieszczają w kodzie.
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const redact = (s) => s
  .replace(/\b(pk|sk)\.[A-Za-z0-9._-]{20,}/g, '[klucz]')
  .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[klucz]')
  .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]+/g, '[token]')
  .replace(/\b[A-Za-z0-9+_=]{48,}\b/g, '[długi-ciąg]');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, '<script/>').replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<svg[\s\S]*?<\/svg>/gi, '<svg/>').replace(/<path[^>]*>/gi, '').replace(/\s+/g, ' ');
const get = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL,pl;q=0.9', Accept: 'text/html' } });
  const html = await res.text();
  console.log(`\n######## ${url}\nstatus=${res.status} final=${res.url} length=${html.length}`);
  await new Promise((r) => setTimeout(r, 1200));
  return html;
};
const out = (label, s, n = 4000) => console.log(`== ${label}: ${redact(s).slice(0, n)}`);

// Nuxt (devalue): tablica z odwołaniami po indeksach.
function devalue(arr) {
  const memo = new Map();
  const r = (i) => {
    if (typeof i !== 'number' || i < 0) return i === -1 ? undefined : null;
    if (memo.has(i)) return memo.get(i);
    const v = arr[i];
    if (Array.isArray(v)) {
      if (typeof v[0] === 'string' && ['ShallowReactive', 'Reactive', 'Ref', 'ShallowRef', 'EmptyRef'].includes(v[0])) { const x = r(v[1]); memo.set(i, x); return x; }
      if (v[0] === 'Date') return v[1];
      const a = []; memo.set(i, a); for (const x of v) a.push(r(x)); return a;
    }
    if (v && typeof v === 'object') { const o = {}; memo.set(i, o); for (const k in v) o[k] = r(v[k]); return o; }
    return v;
  };
  return r(0);
}

// --- Adresowo
{
  const html = await get('https://adresowo.pl/mieszkania/radzyn-podlaski-t/');
  const s = strip(html);
  const i = s.indexOf('data-track="offer-link"');
  out('pierwsza karta', s.slice(Math.max(0, i - 3500), i + 2500), 6500);
  for (const k of ['najbliższej okolicy', 'okolicy', 'pagination', '_l2', 'Następna']) console.log(`pozycja "${k}": ${s.indexOf(k)} (pierwsza karta: ${i})`);
  const links = [...s.matchAll(/href="([^"]+)"[^>]*data-track="offer-link"/g)].map((m) => m[1]);
  console.log(`== linki ofert (${links.length}): ${links.join(' | ')}`);
  if (links[0]) {
    const d = await get(new URL(links[0], 'https://adresowo.pl').toString());
    for (const m of d.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) out('szczegóły JSON-LD', m[1].replace(/\s+/g, ' '), 2500);
    const og = [...d.matchAll(/<meta[^>]+property="og:[^"]+"[^>]*>/g)].map((m) => m[0]).join(' ');
    out('og', og, 1500);
    const ds = strip(d);
    const j = ds.search(/piętro/);
    out('szczegóły wokół "piętro"', ds.slice(Math.max(0, j - 2500), j + 1500), 4000);
  }
}

// --- Morizon / Gratka: obiekty ofert z __NUXT_DATA__
for (const url of ['https://www.morizon.pl/mieszkania/radzynski/miasto-radzyn-podlaski/', 'https://gratka.pl/nieruchomosci/mieszkania/radzyn-podlaski']) {
  const html = await get(url);
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) { console.log('brak __NUXT_DATA__'); continue; }
  const tree = devalue(JSON.parse(m[1]));
  const found = [];
  const seen = new Set();
  const walk = (v, path) => {
    if (!v || typeof v !== 'object' || seen.has(v) || found.length > 2) return;
    seen.add(v);
    if (!Array.isArray(v) && JSON.stringify(v).length < 20000 && Object.keys(v).some((k) => /price/i.test(k)) && Object.keys(v).some((k) => /area|surface|size|rooms/i.test(k))) { found.push([path, v]); return; }
    for (const k in v) walk(v[k], `${path}.${k}`);
  };
  walk(tree, '$');
  for (const [p, v] of found) out(`oferta ${p}`, JSON.stringify(v), 5000);
  if (!found.length) out('klucze data', JSON.stringify(Object.keys(tree?.data || {})), 1000);
}

// --- Nieruchomości-online: JSON-LD CollectionPage
{
  const html = await get('https://radzyn-podlaski.nieruchomosci-online.pl/mieszkania,sprzedaz/');
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (m[1].includes('CollectionPage')) out('CollectionPage', m[1].replace(/\s+/g, ' '), 6000);
  }
}

// --- Domiporta: karty HTML
{
  const html = await get('https://www.domiporta.pl/mieszkanie/sprzedam/lubelskie/radzyn-podlaski');
  const s = strip(html);
  for (const k of ['sneakpeak', 'listing__item', 'data-id', 'zł', '&nbsp;zł', 'm2', 'm²', 'nieruchomosci/']) console.log(`pozycja "${k}": ${s.indexOf(k)}`);
  const i = s.search(/href="\/nieruchomosci\/[^"]+\d+"/);
  out('fragment karty', s.slice(Math.max(0, i - 1500), i + 3500), 5000);
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) out('JSON-LD', m[1].replace(/\s+/g, ' '), 1500);
}
