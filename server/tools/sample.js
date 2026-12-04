// Zapisuje surowy HTML stron wyników (i jednej oferty z każdej) do analizy parserów.
// Użycie: node tools/sample.js <katalog>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cityBySlug } from '../src/config.js';

const out = process.argv[2] || 'samples';
mkdirSync(out, { recursive: true });
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const c = cityBySlug('radzyn-podlaski');
const m = cityBySlug('miedzyrzec-podlaski');
const urls = {
  'adresowo-radzyn': `https://adresowo.pl/mieszkania/${c.adresowo}/`,
  'adresowo-miedzyrzec': `https://adresowo.pl/mieszkania/${m.adresowo}/`,
  'adresowo-warszawa-p2': 'https://adresowo.pl/mieszkania/warszawa/_l2',
  'morizon-radzyn': 'https://www.morizon.pl/mieszkania/radzyn-podlaski/',
  'morizon-miedzyrzec': 'https://www.morizon.pl/mieszkania/miedzyrzec-podlaski/',
  'gratka-radzyn': 'https://gratka.pl/nieruchomosci/mieszkania/radzyn-podlaski/sprzedaz',
  'gratka-miedzyrzec': 'https://gratka.pl/nieruchomosci/mieszkania/miedzyrzec-podlaski/sprzedaz',
  'nol-radzyn': 'https://radzyn-podlaski.nieruchomosci-online.pl/mieszkania,sprzedaz/',
  'nol-miedzyrzec': 'https://miedzyrzec-podlaski.nieruchomosci-online.pl/mieszkania,sprzedaz/',
  'domiporta-radzyn': 'https://www.domiporta.pl/mieszkanie/sprzedam/lubelskie/radzyn-podlaski',
  'domiporta-miedzyrzec': 'https://www.domiporta.pl/mieszkanie/sprzedam/lubelskie/miedzyrzec-podlaski',
  'olx-radzyn': 'https://www.olx.pl/nieruchomosci/mieszkania/sprzedaz/radzyn-podlaski/',
};
const log = [];
for (const [name, url] of Object.entries(urls)) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL,pl;q=0.9', Accept: 'text/html' }, redirect: 'follow' });
    const html = await res.text();
    writeFileSync(join(out, `${name}.html`), html);
    log.push(`${name}\t${res.status}\t${res.url}\t${html.length}`);
  } catch (e) {
    log.push(`${name}\tERR\t${url}\t${e.message}`);
  }
  await new Promise((r) => setTimeout(r, 1500));
}
writeFileSync(join(out, 'log.tsv'), log.join('\n'));
console.log(log.join('\n'));
