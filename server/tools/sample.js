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



// Runda 5: Gethome — obiekt oferty
{
  const html = await get('https://gethome.pl/mieszkania/na-sprzedaz/miedzyrzec-podlaski/');
  const st = windowJson(html, 'window.__INITIAL_STATE__');
  const o = st?.offerList?.offers;
  out('meta', JSON.stringify(o?.meta), 400);
  console.log(`n=${o?.offers?.length} pageCount=${o?.pageCount}`);
  for (const x of (o?.offers || []).slice(0, 2)) out('oferta', JSON.stringify(x), 5000);
}
