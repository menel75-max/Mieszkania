"""Składa grę w folder gotowy do wrzucenia na GitHub Pages.

Użycie (z folderu gra-operator-cnc):
    python3 strona/zbuduj_strone.py [adres_strony]

Domyślny adres: https://automatygang.github.io/
Adres jest potrzebny tylko do podglądu linku (Messenger, Facebook itp.).
Wynik: strona/gotowa_strona/ oraz strona/automaty_gang_strona.zip
"""
import os, shutil, sys, json, zipfile, hashlib

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.join(TU, '..', 'gra')
OUT = os.path.join(TU, 'gotowa_strona')
ZIP = os.path.join(TU, 'automaty_gang_strona.zip')

URL = (sys.argv[1] if len(sys.argv) > 1 else 'https://automatygang.github.io/').rstrip('/') + '/'
TYTUL = 'Automaty Gang'
OPIS = ('Gra o operatorze CNC: biegnij przez halę, włączaj maszyny, łap kawę i pączki, '
        'uciekaj przed Grażyną z BHP. Ile maszyn uruchomisz na jednej zmianie?')

HEAD = f'''<meta name="description" content="{OPIS}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pl_PL">
<meta property="og:title" content="{TYTUL}">
<meta property="og:description" content="{OPIS}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}obrazki/podglad.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="obrazki/ikona_32.png">
<link rel="apple-touch-icon" href="obrazki/ikona_180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="{TYTUL}">
'''

MANIFEST = {
    'name': TYTUL, 'short_name': TYTUL, 'lang': 'pl', 'description': OPIS,
    'start_url': './', 'scope': './', 'display': 'fullscreen', 'orientation': 'landscape',
    'background_color': '#1b1714', 'theme_color': '#1b1714',
    'icons': [{'src': 'obrazki/ikona_192.png', 'sizes': '192x192', 'type': 'image/png'},
              {'src': 'obrazki/ikona_512.png', 'sizes': '512x512', 'type': 'image/png'}],
}


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    html = open(os.path.join(GRA, 'index.html'), encoding='utf-8').read()
    assert '</title>' in html
    html = html.replace('</title>\n', '</title>\n' + HEAD, 1)
    # wersja w adresie plików: przeglądarka nie użyje starej kopii z pamięci podręcznej
    for f in ('zasoby.js', 'gra.js'):
        v = hashlib.sha1(open(os.path.join(GRA, f), 'rb').read()).hexdigest()[:10]
        assert f'src="{f}"' in html
        html = html.replace(f'src="{f}"', f'src="{f}?v={v}"')
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
    for f in ('gra.js', 'zasoby.js'):
        shutil.copy(os.path.join(GRA, f), OUT)
    shutil.copytree(os.path.join(TU, 'obrazki'), os.path.join(OUT, 'obrazki'))
    json.dump(MANIFEST, open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    open(os.path.join(OUT, '.nojekyll'), 'w').close()      # GitHub Pages: pliki podaje bez przetwarzania
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(OUT):
            for f in sorted(files):
                p = os.path.join(root, f)
                z.write(p, os.path.relpath(p, OUT))
    print('gotowe:', OUT, '| adres:', URL, '| zip:', ZIP, f'({os.path.getsize(ZIP) // 1024} KB)')


if __name__ == '__main__':
    main()
