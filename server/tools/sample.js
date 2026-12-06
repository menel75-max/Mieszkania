// Rozpoznanie serwisów, runda 3.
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
    console.log(`\n### ${res.status} ${url} -> ${res.url === url ? '=' : res.url} len=${html.length} radzyn=${(f.match(/radzyn/g) || []).length} miedzyrzec=${(f.match(/miedzyrze/g) || []).length} title="${(html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim().slice(0, 80)}"`);
    await new Promise((r) => setTimeout(r, 800));
    return html;
  } catch (e) { console.log(`\n### ERR ${url} ${e.message}`); return ''; }
}
const out = (label, s, n) => console.log(`== ${label}: ${redact(s).slice(0, n)}`);
function windowJson(html, name) {
  const i = html.indexOf(name); if (i < 0) return null;
  let s = html.slice(html.indexOf('=', i) + 1).trimStart();
  let depth = 0, inStr = false, end = -1;
  for (let k = 0; k < s.length; k++) { const c = s[k];
    if (inStr) { if (c === '\\') k++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) { end = k; break; } } }
  try { return JSON.parse(s.slice(0, end + 1)); } catch { return null; }
}
function findArr(o, pred, path = '$', seen = new Set()) {
  if (!o || typeof o !== 'object' || seen.has(o)) return null; seen.add(o);
  if (Array.isArray(o) && o.length && o.every((x) => x && typeof x === 'object') && pred(o[0])) return [path, o];
  for (const k in o) { const r = findArr(o[k], pred, `${path}.${k}`, seen); if (r) return r; }
  return null;
}


// Runda 4
{
  const html = await get('https://gethome.pl/mieszkania/na-sprzedaz/radzyn-podlaski/');
  const st = windowJson(html, 'window.__INITIAL_STATE__');
  const ol = st?.offerList;
  out('offerList', JSON.stringify(ol).slice(0, 300), 300);
  const r = findArr(ol, (x) => typeof x === 'object' && Object.keys(x).length > 5);
  if (r) { console.log(`oferty @ ${r[0]} n=${r[1].length}`); out('oferta[0]', JSON.stringify(r[1][0]), 4000); }
}
{
  const html = await get('https://m.szybko.pl/l/na-sprzedaz/mieszkanie/miedzyrzec-podlaski');
  console.log('not-found: ' + html.includes('not-found'));
}
for (const u of ['https://sprzedajemy.pl/radzyn-podlaski/nieruchomosci/mieszkania', 'https://sprzedajemy.pl/radzyn-podlaski/nieruchomosci']) {
  const html = await get(u);
  const s = strip(html); const i = s.search(/href="\/[a-z0-9-]+-nr\d+"/);
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="(\/[^"]+-nr\d+)"/g)].map((m) => m[1]))].slice(0, 12).join(' | '));
  if (i > 0) out('karta', s.slice(Math.max(0, i - 600), i + 2200), 2800);
}
{
  const html = await get('https://sprzedawacz.pl/nieruchomosci/mieszkania/sprzedaz/?q=Radzy%C5%84+Podlaski');
  const s = strip(html); const i = s.search(/href="https:\/\/sprzedawacz\.pl\/ogloszenia\//);
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="(https:\/\/sprzedawacz\.pl\/ogloszenia\/[^"]+)"/g)].map((m) => m[1]))].slice(0, 12).join(' | '));
  out('karta', s.slice(Math.max(0, i - 800), i + 2200), 3000);
}
{
  const html = await get('https://www.krn.pl/mieszkania/sprzedaz/miedzyrzec-podlaski');
  const s = strip(html); const i = s.search(/href="https:\/\/www\.krn\.pl\/oferta\//);
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="(https:\/\/www\.krn\.pl\/oferta\/[^"]+)"/g)].map((m) => m[1]))].slice(0, 12).join(' | '));
  if (i > 0) out('karta', s.slice(Math.max(0, i - 800), i + 2200), 3000);
}
{
  const html = await get('https://domplace.pl/wyniki/sprzedaz/mieszkanie/lubelskie/radzynski/radzyn-podlaski');
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="(\/ogloszenie\/[^"]+)"/g)].map((m) => m[1]))].slice(0, 12).join(' | '));
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) out('JSON-LD', m[1].replace(/\s+/g, ' '), 2000);
  const s = strip(html); const i = s.search(/href="\/ogloszenie\//);
  if (i > 0) out('karta', s.slice(Math.max(0, i - 800), i + 2000), 2800);
}
for (const u of ['https://freedom.pl/mieszkania/radzyn-podlaski/lu/', 'https://freedom.pl/mieszkania/miedzyrzec-podlaski/lu/']) {
  const html = await get(u);
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="(https:\/\/freedom\.pl\/oferta\/[^"]+)"/g)].map((m) => m[1]))].slice(0, 12).join(' | '));
  for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) if (/Offer|Product|Residence|Apartment/.test(m[1])) out('JSON-LD', m[1].replace(/\s+/g, ' '), 1500);
  const s = strip(html); const i = s.search(/href="https:\/\/freedom\.pl\/oferta\/[^"]*(radzyn|miedzyrzec)/);
  if (i > 0) out('karta', s.slice(Math.max(0, i - 1200), i + 2000), 3200);
}
