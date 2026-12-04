// Raport: co Adresowo zwraca dla Międzyrzeca Podlaskiego (diagnostyka).
import { parseAdresowoList } from '../src/sources/adresowo.js';
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
for (const url of ['https://adresowo.pl/mieszkania/miedzyrzec-podlaski-t/', 'https://adresowo.pl/mieszkania/miedzyrzec-podlaski/', 'https://adresowo.pl/nieruchomosci/miedzyrzec-podlaski-t/']) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pl-PL', Accept: 'text/html' } });
  const html = await res.text();
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const list = parseAdresowoList(html);
  console.log(`\n### ${url} status=${res.status} final=${res.url} h1=${h1} kart=${list.length}`);
  for (const o of list.slice(0, 12)) console.log(`  ${o.locality} | ${o.street} | ${o.price} | ${o.url}`);
  await new Promise((r) => setTimeout(r, 1500));
}
