# Mieszkania — agregator ofert sprzedaży mieszkań w Polsce

Aplikacja mobilna (Android i iOS, Expo/React Native) i backend, który pobiera oferty z wielu serwisów,
łączy duplikaty (to samo mieszkanie w kilku serwisach = jedna karta) i udostępnia je z sortowaniem
i wyborem miasta.

```
web/      strona-aplikacja (PWA) do zainstalowania na telefonie — patrz INSTRUKCJA-TELEFON.md
server/   import ofert, deduplikacja, API i eksport danych (Node.js ≥ 22.13, bez zależności)
app/      aplikacja mobilna Expo (alternatywa dla strony)
.github/  automatyczny import co 3 godziny + publikacja strony na GitHub Pages
```

**Najprostszy sposób użycia na Androidzie: [INSTRUKCJA-TELEFON.md](INSTRUKCJA-TELEFON.md).**

## Funkcje aplikacji (v2)

- lista ofert bez duplikatów, sortowanie (najnowsze, cena, cena/m², metraż), zmiana miasta
- **filtry**: cena od–do (z szybkimi progami), liczba pokoi (1, 2, 3, 4+), piętro (parter, 1–4, 5+),
  data dodania (24 h, 3, 7, 30 dni); filtry są zapamiętywane
- **porównanie dwóch ofert**: „+ Porównaj” na karcie, potem „Porównaj” na dolnym pasku;
  tabela z wyróżnioną korzystniejszą ceną, ceną/m² i metrażem
- **aktywne linki** do ogłoszenia w każdym serwisie na karcie, w szczegółach i w porównaniu

## Szybki start (dane testowe, bez internetu)

```bash
cd server
npm run demo          # generuje oferty testowe dla 20 miast i startuje API na :3000
npm test              # testy normalizacji, deduplikacji i API
```

```bash
cd app
npm install && npx expo install --fix   # dopasowuje wersje paczek do bieżącego SDK Expo
EXPO_PUBLIC_API_URL=http://<IP-twojego-komputera>:3000 npx expo start
```
Zeskanuj kod QR aplikacją **Expo Go** na telefonie.

## Prawdziwe dane

```bash
cd server
npm run ingest -- warszawa krakow     # lub --all
npm start                             # API + automatyczne odświeżanie co REFRESH_MINUTES
```

Zmienne środowiskowe: `SOURCES` (lista źródeł), `MAX_PAGES`, `MIN_DELAY_MS`, `REFRESH_MINUTES`,
`STALE_AFTER_HOURS`, `ADMIN_TOKEN` (dla `POST /api/refresh?city=…`), `DB_PATH`, `PORT`.

### Źródła

| Serwis | Plik | Metoda |
|---|---|---|
| Otodom | `sources/otodom.js` | JSON z `__NEXT_DATA__` |
| OLX | `sources/olx.js` | JSON z `__PRERENDERED_STATE__`; ogłoszenia przekierowujące do Otodom są łączone po ID |
| Adresowo | `sources/adresowo.js` | karty HTML + strona ogłoszenia (piętro, mapa); tylko oferty z wybranego miasta |
| Morizon, Gratka | `sources/morizon.js` | `__NUXT_DATA__`; to samo ogłoszenie w obu serwisach łączone po wspólnym ID |
| Nieruchomości-online | `sources/nol.js` | JSON-LD strony wyników |
| Domiporta | `sources/domiporta.js` | karty HTML |
| Gethome | `sources/gethome.js` | JSON z `window.__INITIAL_STATE__` |
| Lento | `sources/lento.js` | karty HTML z subdomeny miasta (bez ofert z okolicy) |
| Sprzedawacz | `sources/sprzedawacz.js` | wyszukiwanie po nazwie miasta, karty HTML |
| Sprzedajemy | `sources/sprzedajemy.js` | dział nieruchomości miasta, tylko kategoria „mieszkania na sprzedaż” |

Sprawdzone i niedodane (grudzień 2026, dla Międzyrzeca i Radzynia): brak ofert w tych miastach —
szybko.pl, nieruchomosciowi.pl, wgn.pl, domplace.pl, freedom.pl, krn.pl, obido.pl, korter.com.pl,
noweinwestycje.pl, pinhome.pl; blokada automatów (Cloudflare) — tabelaofert.pl, rynekpierwotny.pl,
metrohouse.pl, okolica.pl; brak odpowiedzi — bezposrednio.com, alegratka.pl, trovit.pl, mitula.pl;
bez własnej listy ofert — domy.pl, oferty.net, odwlasciciela.pl, podkluczyk.pl (wymaga logowania),
remax-polska.pl (strona tylko w JavaScript), emmerson.pl.

Diagnostyka nowego serwisu: workflow „Próbki stron” (`server/tools/sample.js`) wypisuje do logu budowę stron.

Nowy serwis = obiekt `{ name, label, fetchCity(city, { maxPages }) }` zwracający surowe oferty,
dopisany w `sources/index.js`.

**Ważne:** adaptery nie były uruchamiane na żywych stronach (środowisko, w którym powstały, nie miało
dostępu do tych serwisów). Portale często zmieniają strukturę stron, więc przed wdrożeniem uruchom
`npm run ingest -- warszawa` i sprawdź log (liczba ofert per serwis). Jeśli serwis zwraca 0 ofert,
popraw adres URL lub dopisz dedykowany parser.

**Kwestie prawne:** regulaminy większości portali zabraniają automatycznego pobierania treści, a opisy
i zdjęcia ogłoszeń mogą być chronione prawem autorskim oraz prawem sui generis do baz danych.
Przed publikacją aplikacji skonsultuj to z prawnikiem i rozważ oficjalne kanały: umowy partnerskie
z portalami, feedy XML od biur nieruchomości (np. eksporty z systemów typu Asari, Galactica, EstiCRM)
lub pokazywanie tylko podstawowych parametrów z linkiem do oryginału (tak działa ta aplikacja —
pełna treść jest w serwisie źródłowym).

## Jak działa deduplikacja (`server/src/dedup.js`)

1. **Blokowanie** — porównywane są tylko oferty z tego samego miasta i o metrażu różniącym się o < 2 m².
2. **Punktacja pary** — zgodność metrażu, ceny (tolerancja kilku %), liczby pokoi, piętra, ulicy,
   współrzędnych i podobieństwa opisu (Jaccard na 3-wyrazowych fragmentach). Inna liczba pokoi,
   inne piętro lub odległość > 2 km wykluczają duplikat.
3. **Grupowanie** (union-find) — pary powyżej progu łączą się w jedną kartę. Wyższy próg dla
   ofert z tego samego serwisu (ponowne wystawienie przez inne biuro).
4. **Scalanie** — karta pokazuje najniższą cenę, najpełniejsze dane i listę wszystkich serwisów
   z cenami i linkami.

Testy na danych syntetycznych osiągają 100% precyzji i czułości; na prawdziwych danych warto
skalibrować progi (`THRESHOLD_*`) na ręcznie oznaczonej próbce. Możliwe rozszerzenie: porównywanie
zdjęć przez perceptual hash (dHash) — najsilniejszy sygnał przy ofertach bez opisu.

## API

- `GET /api/cities` — miasta z liczbą ofert
- `GET /api/listings?city=krakow&sort=price_asc&page=1&limit=20`
  sortowanie: `newest`, `price_asc`, `price_desc`, `ppm_asc`, `ppm_desc`, `area_asc`, `area_desc`;
  opcjonalne filtry: `minPrice`, `maxPrice`, `minArea`, `maxArea`, `rooms=2,4` (4 = 4+),
  `floors=0,5` (0 = parter, 5 = 5+), `minFloor`, `maxFloor`, `maxDays` (dodane w ciągu N dni)
- `GET /api/listings/:id` — szczegóły z opisem i wszystkimi źródłami
