# Mieszkania na telefonie: strona-aplikacja (Android)

Strona z folderu `web/` instaluje się na telefonie jak zwykła aplikacja: ma ikonę na ekranie głównym,
otwiera się na pełnym ekranie i działa też bez internetu (pokazuje ostatnio pobrane oferty).
Oferty pobiera i łączy automat na GitHubie co 3 godziny, więc komputer nie jest potrzebny.

Funkcje: lista bez duplikatów, sortowanie, zmiana miasta, filtry (cena, pokoje, piętro, data dodania),
porównanie dwóch ofert, linki do ogłoszeń w każdym serwisie, znacznik **NOWE** dla ofert, które
pojawiły się od Twojej poprzedniej wizyty.

---

## Wariant A: GitHub (zalecany)

Wszystkie kroki 1–5 najwygodniej zrobić w przeglądarce na komputerze; krok 6 na telefonie.

### 1. Utwórz repozytorium
github.com → **New repository** → nazwa np. `mieszkania` → **Public** → **Create repository**.
(Darmowe GitHub Pages działa tylko dla repozytoriów publicznych. Strona ma blokadę indeksowania
przez wyszukiwarki, więc trafi na nią tylko ktoś, kto zna adres.)

### 2. Wgraj pliki
Na stronie nowego repozytorium kliknij **uploading an existing file** i przeciągnij **zawartość**
rozpakowanego folderu `mieszkania` (foldery `server`, `web`, `app`, `.github` i pliki z głównego
katalogu — nie cały folder `mieszkania`). Kliknij **Commit changes**.

Sprawdź, czy w repozytorium jest plik `.github/workflows/import.yml`. Jeśli go nie ma
(niektóre systemy ukrywają foldery zaczynające się od kropki): **Add file → Create new file**,
wpisz nazwę `.github/workflows/import.yml`, wklej zawartość tego pliku z paczki i zatwierdź.

### 3. Włącz GitHub Pages
**Settings → Pages → Build and deployment → Source: GitHub Actions.**

### 4. Wybierz miasta
**Settings → Secrets and variables → Actions → zakładka Variables → New repository variable**
- Name: `CITIES`
- Value: np. `warszawa krakow` (małe litery, bez polskich znaków, oddzielone spacją)

Dostępne: warszawa, krakow, wroclaw, poznan, gdansk, gdynia, sopot, lodz, katowice, lublin,
szczecin, bydgoszcz, torun, bialystok, rzeszow, olsztyn, kielce, opole, zielona-gora, gorzow-wielkopolski.

Opcjonalnie `MAX_PAGES` (domyślnie 5 stron wyników na serwis; więcej = więcej ofert, dłuższy import).

### 5. Pierwsze uruchomienie
**Actions → Import ofert → Run workflow.**
1. Najpierw zaznacz **„Użyj danych testowych”** — po 1–2 minutach strona powinna działać na danych przykładowych.
2. Potem uruchom jeszcze raz **bez** zaznaczenia — to pobierze prawdziwe oferty
   (kilka minut na miasto). Dalej import uruchamia się sam co 3 godziny.

Adres strony: `https://TWOJA-NAZWA.github.io/mieszkania/` (widać go też w Settings → Pages).

### 6. Zainstaluj na telefonie
Otwórz adres w **Chrome** na Androidzie → menu **⋮** → **Zainstaluj aplikację**
(albo **Dodaj do ekranu głównego**).

### Jeśli brakuje ofert z któregoś serwisu
W aplikacji stuknij **Status**. Widać tam, ile ogłoszeń pobrano z każdego serwisu.
- **0 i błąd „HTTP 403”** → serwis blokuje zapytania z serwerów GitHuba. Wtedy użyj wariantu B.
- **0 bez błędu** → serwis zmienił budowę strony; adapter w `server/src/sources/` wymaga poprawki.

Uwaga: GitHub wyłącza automatyczne uruchamianie po 60 dniach bez żadnej zmiany w repozytorium —
wystarczy wtedy w zakładce Actions kliknąć „Enable workflow”.

---

## Wariant B: wszystko na telefonie (Termux)

Zapytania idą z Twojego telefonu jak zwykłe przeglądanie, więc portale ich nie blokują.

1. Zainstaluj **Termux** z F-Droid (wersja ze Sklepu Play jest przestarzała).
2. W Termux:
   ```
   pkg update
   pkg install nodejs-lts git
   git clone https://github.com/TWOJA-NAZWA/mieszkania
   cd mieszkania/server
   termux-wake-lock
   CITIES="warszawa krakow" npm run web
   ```
   (Bez GitHuba: skopiuj rozpakowany folder do telefonu i wejdź do niego poleceniem `cd`.)
3. W Chrome otwórz `http://localhost:8080` → **⋮ → Zainstaluj aplikację**.

Termux musi działać w tle (powiadomienie Termux zostaje na pasku). Oferty odświeżają się co 3 godziny,
dopóki Termux jest uruchomiony. Najpierw możesz sprawdzić działanie na danych testowych: `npm run web-demo`.
