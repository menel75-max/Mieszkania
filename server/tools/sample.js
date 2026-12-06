// Rozpoznanie serwisów, runda 2: adresy z linków na stronach głównych + budowa stron z ofertami.
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const fold = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
const redact = (s) => s.replace(/\b(pk|sk)\.[A-Za-z0-9._-]{20,}/g, '[k]').replace(/AIza[0-9A-Za-z_-]{20,}/g, '[k]')
  .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9._-]+/g, '[t]').replace(/\b[A-Za-z0-9+_=]{48,}\b/g, '[d]');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, '<script/>').replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<svg[\s\S]*?<\/svg>/gi, '<svg/>').replace(/\s+/g, ' ');
async function get(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL,pl;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
    const html = await res.text();
    const f = fold(html);
    console.log(`  ${res.status} ${url} -> ${res.url === url ? '=' : res.url} len=${html.length} radzyn=${(f.match(/radzyn/g) || []).length} miedzyrzec=${(f.match(/miedzyrze/g) || []).length} title="${(html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim().slice(0, 80)}"`);
    await new Promise((r) => setTimeout(r, 800));
    return html;
  } catch (e) { console.log(`  ERR ${url} ${e.message}`); return ''; }
}
const links = (html, re, n = 15) => [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => re.test(h)))].slice(0, n);

// A) Szukanie wzorców adresów (linki z kategorią mieszkań na stronie głównej)
const discover = {
  'sprzedajemy.pl': ['https://sprzedajemy.pl/radzyn-podlaski', 'https://sprzedajemy.pl/nieruchomosci/mieszkania/sprzedaz'],
  'sprzedawacz.pl': ['https://sprzedawacz.pl/'],
  'krn.pl': ['https://www.krn.pl/'],
  'pinhome.pl': ['https://pinhome.pl/'],
  'nieruchomosciowi.pl': ['https://nieruchomosciowi.pl/'],
  'domplace.pl': ['https://domplace.pl/'],
  'freedom.pl': ['https://freedom.pl/'],
  'podkluczyk.pl': ['https://podkluczyk.pl/'],
  'wgn.pl': ['https://wgn.pl/sprzedaz/mieszkanie/radzyn-podlaski', 'https://wgn.pl/sprzedaz/mieszkanie/miedzyrzec-podlaski', 'https://wgn.pl/sprzedaz/mieszkanie/radzyn'],
  'szybko.pl': ['https://m.szybko.pl/l/na-sprzedaz/mieszkanie/miedzyrzec-podlaski'],
};
for (const [site, urls] of Object.entries(discover)) {
  console.log(`\n######## ${site}`);
  for (const u of urls) {
    const h = await get(u);
    if (h) console.log(`     linki: ${links(h, /mieszkan|mieszkanie|radzyn|miedzyrzec|sprzedaz|oferta|ogloszeni/i).join(' | ')}`);
  }
}

// B) Budowa stron z ofertami (do napisania odczytów)
const pages = {
  gethome: 'https://gethome.pl/mieszkania/na-sprzedaz/miedzyrzec-podlaski/',
  lento: 'https://miedzyrzec-podlaski.lento.pl/nieruchomosci/mieszkania/sprzedaz.html',
  szybko: 'https://m.szybko.pl/l/na-sprzedaz/mieszkanie/radzyn-podlaski',
};
for (const [name, url] of Object.entries(pages)) {
  console.log(`\n######## STRUKTURA ${name}`);
  const html = await get(url);
  if (!html) continue;
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (m[2].length > 400) console.log(`  -- script ${m[1].trim().slice(0, 80)} len=${m[2].length}: ${redact(m[2].slice(0, 220)).replace(/\s+/g, ' ')}`);
  }
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) console.log(`  == JSON-LD: ${redact(m[1]).replace(/\s+/g, ' ').slice(0, 1500)}`);
  const s = strip(html);
  const offerRe = { gethome: /href="\/oferta\//, lento: /href="https:\/\/[a-z-]+\.lento\.pl\/[^"]+\.html"[^>]*>[^<]{10,}/, szybko: /href="[^"]*\/ogloszenie\// }[name];
  const i = s.search(offerRe);
  console.log(`  == fragment (oferta @${i}): ${redact(s.slice(Math.max(0, i - 2500), i + 3000))}`);
  console.log(`  == linki ofert: ${links(html, /\/oferta\/|\/ogloszenie\/|lento\.pl\/[a-z0-9-]+,\d+|\d{6,}\.html/).join(' | ')}`);
}
