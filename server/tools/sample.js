// Raport budowy stron wyników (do poprawiania odczytu ofert). Wypisuje go do logu.
// Nie zapisuje stron w całości; usuwa klucze/tokeny, które serwisy umieszczają w kodzie.
import { cityBySlug } from '../src/config.js';

const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const c = cityBySlug('radzyn-podlaski');
const only = process.argv[2];
const urls = {
  adresowo: `https://adresowo.pl/mieszkania/${c.adresowo}/`,
  morizon: 'https://www.morizon.pl/mieszkania/radzyn-podlaski/',
  gratka: 'https://gratka.pl/nieruchomosci/mieszkania/radzyn-podlaski/sprzedaz',
  nol: 'https://radzyn-podlaski.nieruchomosci-online.pl/mieszkania,sprzedaz/',
  domiporta: 'https://www.domiporta.pl/mieszkanie/sprzedam/lubelskie/radzyn-podlaski',
};

const redact = (s) => s
  .replace(/\b(pk|sk)\.[A-Za-z0-9._-]{20,}/g, '[klucz]')
  .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[klucz]')
  .replace(/[A-Za-z0-9+/_=-]{48,}/g, '[długi-ciąg]');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, '<script/>').replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<svg[\s\S]*?<\/svg>/gi, '<svg/>').replace(/\s+/g, ' ');

for (const [name, url] of Object.entries(urls)) {
  if (only && name !== only) continue;
  console.log(`\n######## ${name} ${url}`);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL,pl;q=0.9', Accept: 'text/html' } });
    const html = await res.text();
    console.log(`status=${res.status} final=${res.url} length=${html.length}`);
    const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const [, attrs, body] of scripts) {
      if (body.length < 200) continue;
      console.log(`-- script ${attrs.trim().slice(0, 120)} len=${body.length}: ${redact(body.slice(0, 300)).replace(/\s+/g, ' ')}`);
    }
    for (const [, , body] of scripts.filter(([, a]) => /ld\+json/.test(a))) {
      console.log(`== JSON-LD: ${redact(body).replace(/\s+/g, ' ').slice(0, 2500)}`);
    }
    const s = strip(html);
    let idx = -1, n = 0;
    while (n < 3 && (idx = s.indexOf(' zł', idx + 2000)) > 0) {
      console.log(`== fragment ${++n}: ${redact(s.slice(Math.max(0, idx - 1800), idx + 500))}`);
    }
    const hrefs = [...new Set([...s.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => /oferta|ogloszenie|\/o\/|\/mieszkanie|\d{6,}/.test(h)))].slice(0, 15);
    console.log(`== linki: ${hrefs.join(' | ')}`);
  } catch (e) {
    console.log(`BŁĄD ${e.message}`);
  }
  await new Promise((r) => setTimeout(r, 1500));
}
