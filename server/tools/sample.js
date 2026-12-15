// Rozpoznanie: Szóstka (Nominatim), słownik miejscowości (Overpass), adresy domów/działek w serwisach.
const UA = 'Mieszkania-agregator/1.0 (prywatny projekt; github.com/menel75-max/Mieszkania)';
const BUA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const fold = (s) => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) Szóstka
const nom = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=pl&q=Sz%C3%B3stka', { headers: { 'User-Agent': UA } }).then((r) => r.json()).catch((e) => [{ err: e.message }]);
for (const x of nom) console.log(`SZOSTKA ${x.lat} ${x.lon} | ${x.display_name} | ${x.addresstype}`);
await sleep(1500);

// 2) Słownik miejscowości w promieniu 25 km od Międzyrzeca i Radzynia (Szóstka dopisana w kolejnej rundzie)
const q = `[out:json][timeout:60];(node["place"~"^(city|town|village|hamlet|suburb|neighbourhood|isolated_dwelling)$"](around:30000,51.9853,22.7848);node["place"~"^(city|town|village|hamlet|suburb|neighbourhood|isolated_dwelling)$"](around:30000,51.7828,22.6242););out body;`;
const ov = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }).then((r) => r.json()).catch((e) => ({ err: e.message }));
console.log(`OVERPASS elements=${ov.elements?.length} err=${ov.err || ''}`);
console.log('GAZ ' + JSON.stringify((ov.elements || []).map((e) => [e.tags.name, +e.lat.toFixed(5), +e.lon.toFixed(5), e.tags.place[0]])));

// 3) Adresy domów i działek
async function get(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': BUA, 'Accept-Language': 'pl-PL', Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
    const html = await res.text(); const f = fold(html);
    console.log(`URL ${res.status} ${url} -> ${res.url === url ? '=' : res.url} len=${html.length} zl=${(f.match(/ zl\b|zl</g) || []).length} radzyn=${(f.match(/radzyn/g) || []).length} miedzyrzec=${(f.match(/miedzyrze/g) || []).length} szostk=${(f.match(/szostk/g) || []).length} title="${(html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim().slice(0, 70)}"`);
  } catch (e) { console.log(`URL ERR ${url} ${e.message}`); }
  await sleep(900);
}
const R = 'radzyn-podlaski', M = 'miedzyrzec-podlaski';
for (const u of [
  `https://www.otodom.pl/pl/wyniki/sprzedaz/dom/lubelskie/radzynski/gmina-miejska--radzyn-podlaski/radzyn-podlaski?distanceRadius=10`,
  `https://www.otodom.pl/pl/wyniki/sprzedaz/dzialka/lubelskie/bialski/gmina-miejska--miedzyrzec-podlaski/miedzyrzec-podlaski?distanceRadius=10`,
  `https://www.otodom.pl/pl/wyniki/sprzedaz/dom/lubelskie/bialski/drelow/szostka?distanceRadius=10`,
  `https://www.otodom.pl/pl/wyniki/sprzedaz/dom/lubelskie/bialski?limit=72`,
  `https://www.olx.pl/nieruchomosci/domy/sprzedaz/${R}/?search%5Bdist%5D=10`,
  `https://www.olx.pl/nieruchomosci/dzialki/sprzedaz/${M}/?search%5Bdist%5D=15`,
  `https://www.olx.pl/nieruchomosci/domy/sprzedaz/szostka/`,
  `https://adresowo.pl/domy/${R}-t/`, `https://adresowo.pl/dzialki/${M}-g/`, `https://adresowo.pl/domy/szostka/`, `https://adresowo.pl/domy/powiat-bialski/`,
  `https://www.morizon.pl/domy/radzynski/`, `https://www.morizon.pl/dzialki/bialski/`,
  `https://${R}.nieruchomosci-online.pl/domy,sprzedaz/`, `https://${M}.nieruchomosci-online.pl/dzialki,sprzedaz/`,
  `https://www.domiporta.pl/dom/sprzedam/lubelskie/radzynski`, `https://www.domiporta.pl/dzialka/sprzedam/lubelskie/bialski`,
  `https://gethome.pl/domy/na-sprzedaz/radzynski/`, `https://gethome.pl/dzialki/na-sprzedaz/bialski/`,
  `https://${R}.lento.pl/nieruchomosci/domy/sprzedaz.html`, `https://${M}.lento.pl/nieruchomosci/dzialki/sprzedaz.html`,
  `https://sprzedawacz.pl/nieruchomosci/domy/sprzedaz/?q=Radzy%C5%84+Podlaski`, `https://sprzedawacz.pl/nieruchomosci/dzialki/sprzedaz/?q=Mi%C4%99dzyrzec+Podlaski`,
]) await get(u);
