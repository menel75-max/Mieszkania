# Jak wychodzą nowe wersje gry

1. **Najpierw link „Automaty Gang”** (artefakt na claude.ai, slug `b418d6cc-e2a2-4dc2-9015-c14e4ea19b41`):
   każda nowa zmiana trafia tam od razu.
2. **Strona GitHub** (https://automatygang.github.io) dostaje nowości później, w zapowiedzianym dniu:
   - na `main` jest poprzednia wersja z banerem zapowiedzi (stała `ZAP` w `gra/gra.js`, data i tekst);
   - nowa wersja czeka na gałęzi `aktualizacja` repozytorium automatygang.github.io
     (każdą kolejną zmianę przed datą wydania trzeba też wgrać na tę gałąź);
   - workflow `.github/workflows/aktualizacja.yml` w tym repozytorium o zaplanowanej godzinie
     przenosi pliki z `aktualizacja` na `main` (da się go też uruchomić ręcznie: Actions → Run workflow).

Najbliższe wydanie na GitHubie: **10 grudnia 2026, 6:00** (wersja 026.12.07).
