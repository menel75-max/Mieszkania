# Automaty Gang na GitHub Pages

Docelowy adres: **https://automatygang.github.io**

Gotowe pliki strony są w folderze `gotowa_strona/` i w archiwum `automaty_gang_strona.zip`.

## Krok po kroku

1. **Załóż darmową organizację o nazwie `automatygang`.**
   Na github.com kliknij „+” w prawym górnym rogu, wybierz „New organization”, a potem plan „Free”.
   Organizacja należy do Twojego konta i nic nie kosztuje.
2. **W tej organizacji utwórz repozytorium o nazwie dokładnie `automatygang.github.io`.**
   Wybierz opcję **Public**.
3. **Wgraj pliki.**
   - Rozpakuj `automaty_gang_strona.zip`.
   - W nowym repozytorium kliknij „uploading an existing file”.
   - Przeciągnij całą zawartość rozpakowanego folderu:
     - `index.html`
     - `gra.js`
     - `zasoby.js`
     - `manifest.webmanifest`
     - folder `obrazki`
   - Kliknij „Commit changes”.
   - Plik `.nojekyll` jest ukryty i nie jest konieczny. Jeśli się nie przeciągnie, nic się nie stanie.
4. **Włącz Pages, jeśli nie włączyły się same.**
   Wejdź w Settings, potem Pages, a następnie ustaw kolejno:
   - Source: „Deploy from a branch”
   - Branch: `main`
   - folder: `/ (root)`
   - kliknij „Save”.
5. **Po 1–2 minutach gra działa pod adresem https://automatygang.github.io**

## Inny adres

Jeśli nazwa `automatygang` jest zajęta albo wolisz inną, przebuduj stronę z nowym adresem:

    python3 strona/zbuduj_strone.py https://TWOJA-NAZWA.github.io/

Adres jest wpisany tylko w podgląd linku (obrazek i opis w Messengerze czy na Facebooku). Sama gra działa pod każdym adresem.

## Aktualizacje gry

Po zmianach w grze uruchom ponownie `python3 strona/zbuduj_strone.py`.
Potem wgraj do repozytorium nowe `gra.js` i `zasoby.js`, nadpisując stare.

Możesz też dodać repozytorium do sesji z Claude, a wtedy aktualizacje będą wgrywane bezpośrednio.

## Uwaga o wynikach

Rekordy, tablica „Pracownik Miesiąca”, osiągnięcia i szafka zapisują się w przeglądarce, osobno dla każdego adresu strony.
Pod nowym adresem wszystko startuje od zera. Wyniki z wersji na claude.ai się nie przeniosą.
