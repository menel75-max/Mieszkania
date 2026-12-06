// Rozpoznanie nowych serwisów: dla każdego próbuje kilku adresów i raportuje,
// czy strona działa i czy zawiera ogłoszenia z Radzynia / Międzyrzeca. Wynik w logu.
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const R = 'radzyn-podlaski', M = 'miedzyrzec-podlaski';
const SITES = {
  'domy.pl': [`https://domy.pl/mieszkania-sprzedaz-${R}-pl`, `https://domy.pl/mieszkania-sprzedaz-${M}-pl`],
  'tabelaofert.pl': [`https://tabelaofert.pl/sprzedaz/mieszkania/${R}`, `https://tabelaofert.pl/sprzedaz/mieszkania/${M}`],
  'szybko.pl': [`https://szybko.pl/l/na-sprzedaz/mieszkanie/${R}`, `https://szybko.pl/mieszkania/sprzedaz/${R}`, 'https://szybko.pl/'],
  'gethome.pl': [`https://gethome.pl/mieszkania/na-sprzedaz/${R}/`, `https://gethome.pl/mieszkania/na-sprzedaz/${M}/`, 'https://gethome.pl/'],
  'rynekpierwotny.pl': [`https://rynekpierwotny.pl/s/nowe-mieszkania-${R}/`, `https://rynekpierwotny.pl/s/nowe-mieszkania-${M}/`],
  'obido.pl': [`https://obido.pl/mieszkania-na-sprzedaz/${R}`, 'https://obido.pl/'],
  'korter.com.pl': [`https://korter.com.pl/nowe-mieszkania-${R}`, 'https://korter.com.pl/'],
  'noweinwestycje.pl': [`https://www.noweinwestycje.pl/${R}`, 'https://www.noweinwestycje.pl/'],
  'bezposrednio.com': ['https://bezposrednio.com/', `https://bezposrednio.com/mieszkania/sprzedaz/${R}`],
  'odwlasciciela.pl': ['https://odwlasciciela.pl/', `https://odwlasciciela.pl/mieszkania/sprzedaz/${R}`],
  'sprzedajemy.pl': [`https://sprzedajemy.pl/${R}/nieruchomosci/mieszkania`, `https://sprzedajemy.pl/${M}/nieruchomosci/mieszkania`, `https://sprzedajemy.pl/nieruchomosci/mieszkania/sprzedaz/${R}`],
  'lento.pl': [`https://${R}.lento.pl/nieruchomosci/mieszkania.html`, `https://${M}.lento.pl/nieruchomosci/mieszkania.html`, 'https://www.lento.pl/'],
  'alegratka.pl': ['https://alegratka.pl/'],
  'sprzedawacz.pl': [`https://sprzedawacz.pl/nieruchomosci/mieszkania/${R}/`, 'https://sprzedawacz.pl/'],
  'okolica.pl': ['https://okolica.pl/', `https://okolica.pl/${R}`],
  'krn.pl': [`https://krn.pl/sprzedaz/mieszkania/${R}/`, 'https://krn.pl/'],
  'oferty.net': ['https://www.oferty.net/', `https://www.oferty.net/mieszkania/${R}`],
  'domplace.pl': ['https://domplace.pl/', `https://domplace.pl/mieszkania/sprzedaz/${R}`],
  'nieruchomosciowi.pl': ['https://nieruchomosciowi.pl/'],
  'pinhome.pl': ['https://pinhome.pl/', `https://pinhome.pl/mieszkania-na-sprzedaz/${R}`],
  'trovit.pl': [`https://nieruchomosci.trovit.pl/mieszkania-radzyn-podlaski`, 'https://nieruchomosci.trovit.pl/'],
  'mitula.pl': [`https://nieruchomosci.mitula.pl/nieruchomosci/mieszkania-radzyn-podlaski`, 'https://nieruchomosci.mitula.pl/'],
  'podkluczyk.pl': ['https://podkluczyk.pl/', `https://podkluczyk.pl/mieszkania/${R}`],
  'metrohouse.pl': [`https://metrohouse.pl/na-sprzedaz/mieszkanie/${R}`, 'https://metrohouse.pl/'],
  'freedom.pl': ['https://freedom.pl/', `https://freedom.pl/oferty/mieszkania/sprzedaz/${M}`],
  'wgn.pl': ['https://www.wgn.pl/', `https://www.wgn.pl/oferty/mieszkania-na-sprzedaz/${R}`],
  'emmerson.pl': ['https://emmerson-realty.pl/', 'https://emmerson.pl/'],
  'remax-polska.pl': ['https://www.remax-polska.pl/', `https://www.remax-polska.pl/nieruchomosci/mieszkania/sprzedaz/${R}`],
};
const fold = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
const only = process.argv[2];
for (const [site, urls] of Object.entries(SITES)) {
  if (only && !site.includes(only)) continue;
  console.log(`\n######## ${site}`);
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL,pl;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
      const html = await res.text();
      const f = fold(html);
      const title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').replace(/\s+/g, ' ').trim().slice(0, 90);
      const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => /radzyn|miedzyrzec/i.test(h)))].slice(0, 4);
      const kinds = ['__NEXT_DATA__', '__NUXT', 'ld+json', 'cf-chl', 'captcha'].filter((k) => html.includes(k));
      console.log(`  ${res.status} ${url} -> ${res.url === url ? '=' : res.url} | len=${html.length} | radzyn=${(f.match(/radzyn/g) || []).length} miedzyrzec=${(f.match(/miedzyrze/g) || []).length} zl=${(f.match(/ zl\b|\bzl</g) || []).length} | ${kinds.join(',')} | "${title}"`);
      if (hrefs.length) console.log(`     linki: ${hrefs.join(' | ')}`);
    } catch (e) {
      console.log(`  ERR ${url} ${e.message}`);
    }
    await new Promise((r) => setTimeout(r, 800));
  }
}
