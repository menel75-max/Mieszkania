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

// 1) Gethome: tablica ofert w __INITIAL_STATE__
{
  const html = await get('https://gethome.pl/mieszkania/na-sprzedaz/radzyn-podlaski/');
  const st = windowJson(html, 'window.__INITIAL_STATE__');
  console.log(`state keys: ${st ? Object.keys(st).join(',') : 'brak'}`);
  const r = st && findArr(st, (x) => Object.keys(x).some((k) => /price/i.test(k)) && Object.keys(x).some((k) => /area|size|rooms|slug|id/i.test(k)));
  if (r) { console.log(`oferty @ ${r[0]} n=${r[1].length}`); out('oferta[0]', JSON.stringify(r[1][0]), 3500); console.log('miasta: ' + r[1].map((x) => JSON.stringify(x).match(/"(?:city|town|locality)[^"]*":"([^"]+)"/)?.[1]).join(' | ')); }
}
// 2) Lento: karta oferty
{
  const html = await get('https://radzyn-podlaski.lento.pl/nieruchomosci/mieszkania/sprzedaz.html');
  const s = strip(html);
  const i = s.search(/href="https:\/\/radzyn-podlaski\.lento\.pl\/[^"]+,\d+\.html"/);
  out(`karta @${i}`, s.slice(Math.max(0, i - 1500), i + 2500), 4000);
  console.log('linki: ' + [...new Set([...html.matchAll(/href="(https:\/\/[a-z-]+\.lento\.pl\/[^"]+,\d+\.html)"/g)].map((m) => m[1]))].join(' | '));
}
// 3) Szybko: lista /o/ z miastami
{
  const html = await get('https://m.szybko.pl/l/na-sprzedaz/mieszkanie/radzyn-podlaski');
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="([^"]*\/o\/na-sprzedaz\/[^"]+)"/g)].map((m) => decodeURIComponent(m[1])))].slice(0, 25).join(' | '));
  const s = strip(html); const i = s.search(/\/o\/na-sprzedaz\//);
  out(`karta @${i}`, s.slice(Math.max(0, i - 800), i + 2000), 2800);
}
// 4) WGN: czy są oferty z miasta
for (const u of ['https://wgn.pl/sprzedaz/mieszkanie/radzyn-podlaski', 'https://wgn.pl/sprzedaz/mieszkanie/miedzyrzec-podlaski']) {
  const html = await get(u);
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) if (m[2].length > 3000) console.log(`  -- script ${m[1].trim().slice(0, 60)} len=${m[2].length}: ${redact(m[2].slice(0, 200)).replace(/\s+/g, ' ')}`);
  console.log('oferty: ' + [...new Set([...html.matchAll(/href="([^"]*\/(?:oferta|nieruchomosc|sprzedaz\/mieszkanie\/[^"]+\/)[^"]*\d{4,}[^"]*)"/g)].map((m) => m[1]))].slice(0, 15).join(' | '));
  const s = strip(html); const i = s.search(/ zł/);
  out(`fragment @${i}`, s.slice(Math.max(0, i - 1500), i + 1200), 2700);
}
// 5) Wzorce adresów pozostałych serwisów
for (const u of [
  'https://sprzedajemy.pl/radzyn-podlaski/nieruchomosci/mieszkania/sprzedaz',
  'https://sprzedajemy.pl/miedzyrzec-podlaski/nieruchomosci/mieszkania/sprzedaz',
  'https://sprzedawacz.pl/nieruchomosci/mieszkania/sprzedaz/radzyn-podlaski/',
  'https://sprzedawacz.pl/nieruchomosci/mieszkania/sprzedaz/?q=Radzy%C5%84+Podlaski',
  'https://www.krn.pl/mieszkania/sprzedaz/radzyn-podlaski',
  'https://nieruchomosciowi.pl/oferty/radzyn-podlaski/mieszkania/na-sprzedaz',
  'https://nieruchomosciowi.pl/oferty/miedzyrzec-podlaski/mieszkania/na-sprzedaz',
  'https://domplace.pl/sprzedaz/mieszkanie/radzyn-podlaski',
  'https://freedom.pl/mieszkania/radzyn-podlaski/lu/', 'https://freedom.pl/mieszkania/miedzyrzec-podlaski/lu/', 'https://freedom.pl/mieszkania/miedzyrzec-podlaski/lb/',
]) {
  const html = await get(u);
  const f = fold(strip(html));
  const i = f.search(/(radzyn|miedzyrzec) podl/);
  if (i >= 0) out('wokół nazwy', strip(html).slice(Math.max(0, i - 300), i + 500), 800);
}
