#!/usr/bin/env python3
"""Elementy interfejsu (HUD):

  soczewka_pelna.svg    - życie
  soczewka_stluczona.svg - utracone życie
  licznik_maszyn.svg    - panel licznika uruchomionych maszyn; pole
                          wyświetlacza ma id="wyswietlacz" (cyfry rysuje gra)
  ikona_maszyny.svg     - mała maszyna (np. do ekranu wyniku)

Uruchom:  python3 generuj.py
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from styl import *  # noqa: E402,F401,F403

OUT = os.path.dirname(os.path.abspath(__file__))


def lens_full():
    s = f'<circle cx="48" cy="50" r="40" fill="{GLASS}" stroke="{INK}" stroke-width="{W}"/>'
    # fioletowo-zielony refleks powłoki antyrefleksyjnej
    s += f'<circle cx="48" cy="50" r="32" fill="none" stroke="#b9a6e0" stroke-width="5" opacity=".8"/>'
    s += path("M 26,62 C 30,72 44,78 56,76", sw=0, extra='stroke="#8fd1a8" stroke-width="5" fill="none"')
    # błysk
    s += path("M 24,42 C 26,30 36,22 48,20", sw=0, extra='stroke="#fff" stroke-width="7" fill="none"')
    s += f'<circle cx="62" cy="24" r="4" fill="#fff"/>'
    s += path("M 76,10 l 0,14 M 69,17 l 14,0", sw=0, extra='stroke="#fff" stroke-width="3.5"')
    s += path("M 76,10 l 0,14 M 69,17 l 14,0", sw=1.2)
    return svg(96, 96, s, "Soczewka - życie")


def lens_broken():
    # soczewka z wyłamanym kawałkiem
    s = path("M 48,10 A 40,40 0 1 0 86,38 L 62,50 L 70,22 Z", "#c7ccd2")
    s += path("M 22,36 C 24,28 32,20 42,18", sw=0, extra='stroke="#eef1f4" stroke-width="6" fill="none"')
    # pęknięcia
    s += path("M 62,50 L 40,58 L 22,52 M 40,58 L 34,80 M 62,50 L 64,74 M 50,54 L 46,36 L 32,30", sw=3)
    # odłamek, który odpadł
    s += path("M 74,14 L 92,30 L 80,40 Z", "#c7ccd2", 4)
    s += path("M 72,6 l -4,-4 M 88,10 l 4,-4", sw=3)
    return svg(96, 96, s, "Soczewka - stracone życie")


def machine_icon(x=0, y=0, sc=1.0):
    g = f'<g transform="translate({x},{y}) scale({sc})">'
    g += poly([(4, 18), (14, 12), (14, 74), (4, 70)], WHITE2, 4)
    g += rect(14, 12, 56, 62, WHITE, 4)
    g += f'<rect x="34" y="14" width="16" height="58" fill="#e1302b"/>'
    g += path("M 34,12 L 34,74 M 50,12 L 50,74", sw=3)
    g += rect(24, 26, 36, 20, DARK, 3)
    g += f'<circle cx="42" cy="40" r="7" fill="#a98f86" stroke="{INK}" stroke-width="2"/>'
    # zielona lampka
    g += rect(60, -4, 10, 16, "#4cc35a", 3, rx=2)
    g += path("M 76,0 l 6,-4 M 76,6 l 7,0", sw=0, extra='stroke="#4cc35a" stroke-width="3"')
    g += "</g>"
    return g


def counter():
    s = rect(6, 6, 268, 92, "#9aa0a8", W, rx=10)
    s += rect(14, 14, 252, 76, "#b7bcc4", 3, rx=6)
    for sx, sy in ((20, 20), (254, 20), (20, 84), (254, 84)):
        s += f'<circle cx="{sx}" cy="{sy}" r="4" fill="#d5d9de" stroke="{INK}" stroke-width="2"/>'
        s += path(f"M {sx-2.5},{sy-2.5} l 5,5", sw=1.5)
    s += machine_icon(26, 20, 0.85)
    s += text(150, 40, "URUCHOMIONE", 11, INK)
    # wyświetlacz (cyfry wstawia gra)
    s += rect(108, 46, 146, 38, "#152018", 5, rx=4, extra='id="wyswietlacz"')
    s += f'<rect x="114" y="51" width="134" height="6" fill="#2a3a2c"/>'
    # brud
    s += dirt_drips(250, 92, 3, 2, 8)
    return svg(280, 104, s, "Licznik uruchomionych maszyn")


def counter_preview(n):
    """Licznik z przykładową liczbą (podgląd) - w grze cyfry rysuje kod."""
    base = counter().split("<title>")[1].split("</title>", 1)[1].rsplit("</svg>", 1)[0]
    digits = (f'<text x="244" y="77" font-family="\'Courier New\', monospace" font-size="34" '
              f'font-weight="bold" fill="#3dff6a" text-anchor="end" letter-spacing="3">{n:03d}</text>')
    return svg(280, 104, base + digits, "Licznik - podgląd")


def woda():
    """Butelka zimnej wody (upał) - do złapania w skoku."""
    s = ""
    s += path("M 38,30 L 62,30 L 64,48 C 82,58 86,74 86,92 L 86,206 C 86,216 80,222 70,222 L 30,222 C 20,222 14,216 14,206 "
              "L 14,92 C 14,74 18,58 36,48 Z", "#bfe6fb", W)
    s += path("M 24,100 L 24,200", sw=0, extra='stroke="#ffffff" stroke-width="7" opacity="0.8"')
    s += rect(30, 10, 40, 24, "#2f6fd6", W, rx=5)
    s += rect(14, 120, 72, 52, "#2f6fd6", 5)
    s += text(50, 154, "WODA", 22, "#ffffff")
    for (x, y) in ((70, 96), (30, 190), (62, 196)):
        s += path(f"M {x},{y} c -5,7 -5,12 0,12 c 5,0 5,-5 0,-12 Z", "#ffffff", 2.5)
    # szron / mgiełka zimna
    for (x, y) in ((92, 60), (98, 110), (4, 70)):
        s += path(f"M {x},{y-8} L {x},{y+8} M {x-8},{y} L {x+8},{y} M {x-6},{y-6} L {x+6},{y+6} M {x-6},{y+6} L {x+6},{y-6}", sw=0,
                  extra='stroke="#7fc8ea" stroke-width="3"')
    return svg(104, 230, s, "Zimna woda")


def pilot():
    """Pilot od klimatyzacji."""
    s = ""
    s += rect(14, 10, 112, 230, "#f4f3ee", W, rx=26)
    s += rect(30, 32, 80, 54, "#9fd8c8", 5, rx=6)
    s += text(70, 70, "?!\u00b0C", 26, INK)
    s += f'<circle cx="70" cy="122" r="22" fill="#e1302b" stroke="{INK}" stroke-width="{W}"/>'
    s += path("M 70,108 L 70,122 M 60,113 C 52,124 58,136 70,136 C 82,136 88,124 80,113", sw=4, extra='stroke="#ffffff"')
    for i, (col, lab) in enumerate((("#7fd3ff", "\u2744"), ("#ff8a1e", "\u2668"))):
        x = 44 + i * 52
        s += rect(x - 20, 158, 40, 34, col, 4, rx=8)
        s += text(x, 184, lab, 22, INK)
    for i in range(3):
        s += rect(34 + i * 26, 206, 20, 14, "#c9ced6", 3, rx=4)
    return svg(140, 250, s, "Pilot od klimatyzacji")


def glowa_nvg():
    """Gogle noktowizyjne na oczach (efekt NVG)."""
    s = path("M -64,-40 C -30,-58 10,-60 40,-54", sw=0, extra=f'stroke="{INK}" stroke-width="16"')
    s += path("M -64,-40 C -30,-58 10,-60 40,-54", sw=0, extra='stroke="#3b4038" stroke-width="9"')
    s += path("M -40,-50 C -30,-110 20,-120 40,-80", sw=0, extra=f'stroke="{INK}" stroke-width="14"')
    s += path("M -40,-50 C -30,-110 20,-120 40,-80", sw=0, extra='stroke="#3b4038" stroke-width="7"')
    s += rect(22, -82, 52, 50, "#4a5046", W, rx=10)
    s += rect(66, -76, 48, 20, "#2e322c", W, rx=4) + rect(66, -54, 48, 20, "#2e322c", W, rx=4)
    s += f'<ellipse cx="114" cy="-66" rx="7" ry="10" fill="#7dff6a" stroke="{INK}" stroke-width="4"/>'
    s += f'<ellipse cx="114" cy="-44" rx="7" ry="10" fill="#7dff6a" stroke="{INK}" stroke-width="4"/>'
    s += f'<circle cx="34" cy="-72" r="4" fill="#e1302b"/>'
    return _head_item(s, "Gogle noktowizyjne na oczach")


def nvg():
    """Gogle noktowizyjne do złapania."""
    s = path("M 20,60 C 0,40 0,100 30,96 M 160,60 C 180,40 180,100 150,96", sw=0, extra=f'stroke="{INK}" stroke-width="14" fill="none"')
    s += path("M 20,60 C 0,40 0,100 30,96 M 160,60 C 180,40 180,100 150,96", sw=0, extra='stroke="#3b4038" stroke-width="7" fill="none"')
    s += rect(24, 40, 132, 62, "#4a5046", W, rx=16)
    s += rect(80, 18, 20, 26, "#2e322c", W, rx=4)
    for cx in (56, 124):
        s += f'<circle cx="{cx}" cy="78" r="30" fill="#2e322c" stroke="{INK}" stroke-width="{W}"/>'
        s += f'<circle cx="{cx}" cy="78" r="18" fill="#7dff6a" stroke="{INK}" stroke-width="4"/>'
        s += f'<circle cx="{cx-6}" cy="72" r="5" fill="#eaffe4"/>'
    s += text(90, 122, "NVG", 18, INK)
    return svg(180, 132, s, "Gogle noktowizyjne")


def prezent():
    """Prezent od Mikołaja (Mikołajki)."""
    s = rect(10, 46, 120, 84, "#e1302b", W, rx=6)
    s += rect(4, 30, 132, 26, "#c8231f", W, rx=5)
    s += rect(60, 30, 20, 100, "#f2c230", 4)
    s += path("M 70,30 C 40,0 20,14 34,28 C 44,36 60,32 70,30 C 80,32 96,36 106,28 C 120,14 100,0 70,30 Z", "#f2c230", 5)
    s += f'<circle cx="70" cy="30" r="8" fill="#e0ac1c" stroke="{INK}" stroke-width="4"/>'
    return svg(140, 136, s, "Prezent")


def rozga():
    """Rózga dla niegrzecznych (Mikołajki)."""
    s = ""
    for x1, y1, x2, y2 in ((70, 140, 20, 14), (70, 140, 46, 6), (70, 140, 74, 4), (70, 140, 100, 10), (70, 140, 122, 22)):
        s += path(f"M {x1},{y1} L {x2},{y2}", sw=0, extra=f'stroke="{INK}" stroke-width="9"')
        s += path(f"M {x1},{y1} L {x2},{y2}", sw=0, extra='stroke="#7a4a26" stroke-width="4"')
    s += path("M 30,52 l -12,-6 M 56,40 l -10,-10 M 92,44 l 12,-8 M 110,60 l 12,-4", sw=0, extra=f'stroke="{INK}" stroke-width="6"')
    s += rect(50, 96, 40, 22, "#e1302b", W, rx=4)
    s += path("M 70,107 C 50,90 40,112 58,112 M 70,107 C 90,90 100,112 82,112", sw=4, fill="none")
    return svg(140, 150, s, "Rózga")


if __name__ == "__main__":
    files = {
        "soczewka_pelna.svg": lens_full(),
        "soczewka_stluczona.svg": lens_broken(),
        "licznik_maszyn.svg": counter(),
        "ikona_maszyny.svg": svg(90, 80, machine_icon(0, 4), "Ikona maszyny"),
    }
    for name, content in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
    # podgląd z liczbą trzymamy poza folderem zasobów
    with open(os.path.join(OUT, "..", "podglad_licznik.svg"), "w", encoding="utf-8") as f:
        f.write(counter_preview(7))


# ---------------------------------------------------------------- rzeczy do złapania
def cig_pack():
    """Paczka fajek (bez marki) - do złapania w skoku."""
    s = ""
    # otwarte wieczko (z tyłu)
    s += poly([(18, 44), (104, 44), (114, 6), (28, 6)], "#d6312b")
    # wystające papierosy
    for i, (x, h) in enumerate(((32, 30), (52, 40), (72, 26))):
        s += rect(x, 40 - h, 15, h + 10, "#ffffff", 4)
        s += rect(x, 40 - h, 15, 12, "#d98b3a", 4)
    # pudełko
    s += rect(14, 40, 92, 112, "#ffffff", W, rx=4)
    s += rect(14, 40, 92, 30, "#d6312b", W, rx=2)
    s += text(60, 100, "FAJKI", 22, "#d6312b")
    s += rect(22, 112, 76, 32, INK, 0)
    s += text(60, 126, "PALENIE", 11, "#fff")
    s += text(60, 139, "ZABIJA", 11, "#fff")
    return svg(120, 160, s, "Paczka papierosów")


def coffee_cup():
    """Kawa na wynos - do złapania w skoku."""
    s = ""
    for x in (40, 62, 84):
        s += path(f"M {x},30 c -8,-8 8,-12 0,-20 c -8,-8 8,-12 0,-18", sw=4, extra='stroke="#9aa0a6"')
    s += path("M 22,56 L 104,56 L 94,170 L 32,170 Z", "#fffffd")   # kubek (odcień do przemalowania)
    s += rect(14, 40, 98, 20, "#5b3b26", W, rx=6)
    s += rect(36, 36, 54, 8, "#5b3b26", 4, rx=3)
    s += path("M 27,96 L 99,96 L 96,132 L 30,132 Z", "#c9a074", 4)
    s += text(63, 120, "KAWA", 18, "#5b3b26")
    s += dirt_drips(40, 60, 9, 2, 22)
    return svg(126, 180, s, "Kawa na wynos")


if __name__ == "__main__":
    for name, content in (("paczka_papierosow.svg", cig_pack()), ("kawa.svg", coffee_cup()), ("woda.svg", woda()), ("pilot.svg", pilot())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)


def karczer():
    """Myjka ciśnieniowa (żółta, na kółkach)."""
    Y = "#f2c230"
    s = ""
    # rączka
    s += path("M 70,150 L 70,30 L 160,30", sw=0, extra=f'stroke="{INK}" stroke-width="22" fill="none"')
    s += path("M 70,150 L 70,30 L 160,30", sw=0, extra='stroke="#2b2b2b" stroke-width="10" fill="none"')
    # zwinięty wąż na boku
    s += f'<circle cx="70" cy="128" r="40" fill="none" stroke="{INK}" stroke-width="20"/>'
    s += f'<circle cx="70" cy="128" r="40" fill="none" stroke="#2b2b2b" stroke-width="10"/>'
    s += f'<circle cx="70" cy="128" r="26" fill="none" stroke="#3a3a3a" stroke-width="6"/>'
    # korpus
    s += path("M 40,170 C 40,120 80,104 140,104 C 200,104 226,128 226,176 L 226,246 C 226,262 214,270 198,270 "
              "L 62,270 C 48,270 40,262 40,248 Z", Y)
    s += path("M 92,104 C 110,86 180,86 206,112", "#2b2b2b", W)
    s += rect(64, 176, 148, 40, INK, 0, rx=6)
    s += text(138, 203, "KARCZER", 22, Y)
    s += f'<circle cx="196" cy="140" r="12" fill="#e1302b" stroke="{INK}" stroke-width="4"/>'   # włącznik
    s += path("M 226,232 L 246,232", sw=0, extra=f'stroke="{INK}" stroke-width="14"')            # wylot
    # kółka
    for cx in (84, 190):
        s += f'<circle cx="{cx}" cy="270" r="26" fill="#2b2b2b" stroke="{INK}" stroke-width="{W}"/>'
        s += f'<circle cx="{cx}" cy="270" r="9" fill="#9aa0a8" stroke="{INK}" stroke-width="3"/>'
    s += dirt_drips(110, 270, 4, 2, 10)
    return svg(256, 300, s, "Myjka ciśnieniowa")


def materac():
    """Stary materac z poduszką - do drzemki na nocnej zmianie."""
    s = ""
    s += path("M 14,70 C 14,46 30,40 60,40 L 680,40 C 706,40 712,50 712,72 L 712,118 C 712,138 700,144 680,144 "
              "L 44,144 C 22,144 14,136 14,118 Z", "#cfe0ec")
    for x in range(80, 700, 70):
        s += path(f"M {x},44 L {x-10},140", sw=0, extra='stroke="#a9c3d6" stroke-width="12"')
    s += path("M 14,92 L 712,92", sw=3)
    for x in range(70, 700, 90):
        s += f'<circle cx="{x}" cy="66" r="4" fill="{INK}"/>'
    # plamy (lepiej nie pytać)
    s += f'<ellipse cx="420" cy="70" rx="46" ry="14" fill="#d9cc9c" opacity=".8"/>'
    s += f'<ellipse cx="560" cy="118" rx="30" ry="10" fill="#d9cc9c" opacity=".8"/>'
    # poduszka
    s += path("M 26,34 C 20,14 40,6 80,8 L 170,10 C 206,12 210,30 204,44 C 198,58 180,60 150,58 L 60,58 C 36,58 30,50 26,34 Z", "#ffffff")
    s += path("M 60,22 c 20,6 50,6 80,0", sw=3)
    return svg(726, 150, s, "Materac")


if __name__ == "__main__":
    for name, content in (("karczer.svg", karczer()), ("materac.svg", materac())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)


def paczek():
    """Pączek z lukrem i skórką pomarańczową."""
    s = f'<ellipse cx="60" cy="58" rx="52" ry="44" fill="#d9903e" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<path d="M 12,60 C 14,96 106,96 108,60" fill="none" stroke="#f1d6a0" stroke-width="10"/>'
    s += f'<path d="M 12,60 C 14,96 106,96 108,60" fill="none" stroke="{INK}" stroke-width="3"/>'
    s += path("M 14,50 C 16,16 104,16 106,50 C 98,56 94,46 86,54 C 78,62 72,50 62,56 C 52,62 46,50 36,56 C 28,62 22,50 14,50 Z", "#fff6ef", 4)
    for x, y in ((40, 34), (60, 28), (78, 36), (52, 44), (70, 46)):
        s += f'<rect x="{x}" y="{y}" width="9" height="5" rx="2" fill="#f08a24" stroke="{INK}" stroke-width="1.5" transform="rotate({x % 50 - 20} {x} {y})"/>'
    return svg(120, 110, s, "Pączek")


def koperta():
    """Koperta z premią."""
    s = rect(8, 26, 144, 92, "#f4ecd8", W, rx=4)
    s += path("M 8,30 L 80,80 L 152,30", "none", 4)
    s += path("M 8,116 L 64,70 M 152,116 L 96,70", "none", 3)
    s += f'<circle cx="80" cy="80" r="14" fill="#c8322c" stroke="{INK}" stroke-width="4"/>'
    s += text(80, 85, "zł", 13, "#fff")
    # banknoty wystające z góry
    s += rect(30, 6, 60, 30, "#8fcf8f", 4, rx=2) + text(60, 27, "500", 14, "#2e6b2e")
    s += rect(72, 12, 56, 26, "#9fd8a6", 4, rx=2)
    s += rect(40, 96, 80, 18, INK, 0, rx=2) + text(80, 110, "PREMIA", 14, "#f2c230")
    return svg(160, 124, s, "Koperta z premią")


def kanapka():
    """Kanapka: chleb, sałata, szynka, ser, pomidor."""
    s = path("M 10,76 C 8,64 18,62 30,62 L 146,58 C 160,58 166,68 160,80 L 154,94 C 150,100 142,102 132,102 L 26,104 C 14,104 8,94 10,76 Z", "#d9a55a", W)
    s += path("M 8,58 C 20,80 28,62 40,78 C 52,90 58,66 72,80 C 84,92 90,68 104,80 C 116,92 122,68 134,78 C 146,88 152,66 164,70 L 160,52 L 10,54 Z", "#6fbf4a", 4)
    s += path("M 14,48 L 150,44 L 152,58 L 120,60 L 108,80 L 96,60 L 14,62 Z", "#f4cf4a", 4)
    s += path("M 6,42 L 160,36 C 170,40 170,50 160,54 L 10,56 C 0,54 -2,44 6,42 Z", "#f29a9a", 4)
    s += f'<ellipse cx="150" cy="44" rx="16" ry="9" fill="#e1302b" stroke="{INK}" stroke-width="4"/>'
    s += path("M 14,44 C 10,22 26,10 44,14 L 136,8 C 156,6 168,22 160,38 L 20,46 Z", "#e8b86a", W)
    for x, y in ((50, 24), (80, 20), (110, 18), (136, 20)):
        s += f'<ellipse cx="{x}" cy="{y}" rx="5" ry="2.5" fill="#fff4d6" stroke="{INK}" stroke-width="1.5"/>'
    return svg(174, 110, s, "Kanapka")


if __name__ == "__main__":
    for name, content in (("paczek.svg", paczek()), ("koperta.svg", koperta()), ("kanapka.svg", kanapka())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)


# ---------------------------------------------------------------- szafka: nakrycia głowy
# Rysowane w układzie głowy operatora (środek głowy w 0,0, czubek czaszki ok. y=-112,
# twarz patrzy w prawo). Obrazek 260x260, środek głowy w (130,190).
def _head_item(body, title):
    return svg(260, 260, f'<g transform="translate(130,190)">{body}</g>', title)


def glowa_kask():
    s = path("M -70,-70 C -74,-150 70,-160 78,-70 Z", "#f2c230", W)
    s += path("M -20,-140 C -10,-100 -8,-84 -8,-72 M 18,-142 C 22,-110 22,-90 20,-72", sw=4)
    s += path("M -84,-72 C -40,-80 60,-82 116,-64 C 118,-56 112,-52 104,-52 C 60,-62 -40,-62 -84,-60 Z", "#e0ac1c", W)
    s += rect(-24, -116, 34, 20, "#fff", 3, rx=3) + text(-7, -101, "BHP", 11, "#2e8b3a")
    return _head_item(s, "Kask BHP")


def glowa_czapka():
    s = path("M -66,-66 C -70,-138 64,-146 70,-66 Z", "#d6312b", W)
    s += path("M 60,-70 C 88,-74 116,-68 124,-58 C 112,-52 88,-53 62,-56 Z", "#b3262a", W)
    s += f'<circle cx="0" cy="-128" r="7" fill="#b3262a" stroke="{INK}" stroke-width="3"/>'
    s += text(6, -88, "CNC", 24, "#fff", weight="900")
    return _head_item(s, "Czapka z daszkiem CNC")


def glowa_gogle():
    s = path("M -66,-66 C -30,-80 30,-84 66,-74", sw=0, extra=f'stroke="{INK}" stroke-width="16"')
    s += path("M -66,-66 C -30,-80 30,-84 66,-74", sw=0, extra='stroke="#3a7a46" stroke-width="9"')
    s += rect(34, -98, 50, 34, "#7fd3ff", W, rx=12)
    s += path("M 44,-90 l 12,0", sw=0, extra='stroke="#fff" stroke-width="5"')
    return _head_item(s, "Gogle ochronne na czole")


def glowa_nauszniki():
    s = path("M -56,-14 C -76,-150 70,-170 54,-50", sw=0, extra=f'stroke="{INK}" stroke-width="16"')
    s += path("M -56,-14 C -76,-150 70,-170 54,-50", sw=0, extra='stroke="#2b2b30" stroke-width="8"')
    s += f'<ellipse cx="-52" cy="2" rx="22" ry="30" fill="#e1302b" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<ellipse cx="-52" cy="2" rx="10" ry="16" fill="#b3262a"/>'
    return _head_item(s, "Nauszniki")


def jajko():
    """Pisanka (Wielkanoc) - zamiast pączka."""
    s = f'<path d="M 50,6 C 82,6 96,60 96,86 C 96,116 76,134 50,134 C 24,134 4,116 4,86 C 4,60 18,6 50,6 Z" fill="#ff9ec7" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<path d="M 8,64 C 30,54 70,54 92,64 L 95,80 C 70,70 30,70 5,80 Z" fill="#f2c230" stroke="{INK}" stroke-width="3"/>'
    s += f'<path d="M 6,98 C 30,88 70,88 94,98 L 92,110 C 70,102 30,102 8,110 Z" fill="#4cc35a" stroke="{INK}" stroke-width="3"/>'
    for x, y in ((30, 34), (50, 24), (70, 34), (40, 122), (62, 122)):
        s += f'<circle cx="{x}" cy="{y}" r="5" fill="#2f6fd6" stroke="{INK}" stroke-width="2"/>'
    for x in (20, 40, 60, 80):
        s += f'<path d="M {x-6},84 L {x},76 L {x+6},84" fill="none" stroke="#ffffff" stroke-width="3"/>'
    s += path("M 26,30 C 30,20 36,16 42,14", sw=0, extra='stroke="#ffffff" stroke-width="5" opacity="0.7"')
    return svg(100, 140, s, "Pisanka")


def cukierek():
    """Cukierek (Halloween) - zamiast pączka."""
    s = path("M 34,46 L 4,22 L 10,50 L 2,78 L 34,58 Z", "#e35bd8", W - 1)
    s += path("M 106,46 L 136,22 L 130,50 L 138,78 L 106,58 Z", "#e35bd8", W - 1)
    s += f'<ellipse cx="70" cy="52" rx="40" ry="30" fill="#ff8a1e" stroke="{INK}" stroke-width="{W}"/>'
    for x in (48, 66, 84):
        s += path(f"M {x},26 C {x+10},40 {x-6},62 {x+6},80", sw=0, extra='stroke="#1b1714" stroke-width="5" fill="none"')
    s += path("M 46,38 C 52,32 60,30 66,30", sw=0, extra='stroke="#ffffff" stroke-width="5" opacity="0.7"')
    return svg(140, 100, s, "Cukierek")


def dynia():
    """Dynia z wyciętą buzią (Halloween)."""
    s = path("M 92,30 C 92,16 100,8 112,4 L 116,14 C 106,18 104,24 104,32 Z", "#4a7a3a", 4)
    for cx, rx in ((60, 46), (140, 46), (100, 50)):
        s += f'<ellipse cx="{cx}" cy="96" rx="{rx}" ry="66" fill="#f07a1a" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<ellipse cx="100" cy="96" rx="34" ry="64" fill="#f58a2a" stroke="{INK}" stroke-width="3"/>'
    s += poly([(48, 82), (82, 82), (66, 56)], "#ffd84d", 4)
    s += poly([(118, 82), (152, 82), (134, 56)], "#ffd84d", 4)
    s += poly([(92, 104), (108, 104), (100, 90)], "#ffd84d", 3)
    s += path("M 40,116 L 56,132 L 68,118 L 82,136 L 100,120 L 118,136 L 132,118 L 144,132 L 160,116 C 140,150 60,150 40,116 Z", "#ffd84d", 4)
    return svg(200, 170, s, "Dynia")


def serce():
    s = path("M 60,104 C 20,76 4,52 8,32 C 12,10 40,2 60,26 C 80,2 108,10 112,32 C 116,52 100,76 60,104 Z", "#e1302b", W)
    s += path("M 26,30 C 30,20 40,18 46,22", sw=0, extra='stroke="#ffffff" stroke-width="6" opacity="0.8"')
    s += text(60, 62, "AG", 22, "#ffffff")
    return svg(120, 112, s, "Serduszko")


def tulipan():
    s = path("M 50,90 C 48,120 52,140 50,170", sw=0, extra='stroke="#1b1714" stroke-width="14" fill="none"')
    s += path("M 50,90 C 48,120 52,140 50,170", sw=0, extra='stroke="#4cc35a" stroke-width="7" fill="none"')
    s += path("M 50,150 C 30,140 16,120 18,102 C 36,110 46,126 50,146 Z", "#4cc35a", 4)
    s += path("M 50,140 C 70,128 84,110 84,92 C 66,100 54,116 50,136 Z", "#4cc35a", 4)
    s += path("M 22,40 L 34,58 L 50,28 L 66,58 L 78,40 C 84,70 76,94 50,96 C 24,94 16,70 22,40 Z", "#e1302b", W)
    return svg(100, 176, s, "Tulipan")


def kielbaska():
    s = path("M 10,70 L 150,30", sw=0, extra='stroke="#9aa0a6" stroke-width="6"')
    s += path("M 26,58 C 20,40 34,30 50,36 L 120,22 C 138,18 150,30 144,46 C 138,60 124,62 112,62 L 46,76 C 34,80 28,70 26,58 Z", "#a8432d", W)
    for x in (56, 76, 96, 116):
        s += path(f"M {x},34 L {x+6},60", sw=0, extra='stroke="#6b2418" stroke-width="4"')
    s += path("M 46,42 C 70,36 100,30 124,28", sw=0, extra='stroke="#ffffff" stroke-width="4" opacity="0.5"')
    return svg(160, 90, s, "Kiełbaska z grilla")


def lody():
    s = path("M 26,70 L 74,70 L 50,150 Z", "#e0a65a", W)
    for i in range(3):
        s += path(f"M {32+i*10},76 L {58+i*6},120", sw=0, extra='stroke="#a8743a" stroke-width="3"')
    s += f'<circle cx="38" cy="56" r="22" fill="#ff9ec7" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<circle cx="64" cy="56" r="22" fill="#fff3c4" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<circle cx="50" cy="32" r="22" fill="#8a5a3a" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<circle cx="54" cy="10" r="8" fill="#e1302b" stroke="{INK}" stroke-width="3"/>'
    return svg(100, 156, s, "Lody")


def grzyb():
    s = path("M 40,70 C 38,96 36,112 44,120 L 76,120 C 84,112 82,96 80,70 Z", "#f4ecd8", W)
    s += path("M 8,74 C 4,30 40,8 60,8 C 80,8 116,30 112,74 C 90,82 30,82 8,74 Z", "#8a4a22", W)
    s += path("M 26,30 C 34,22 44,18 52,18", sw=0, extra='stroke="#ffffff" stroke-width="5" opacity="0.5"')
    s += path("M 30,120 C 50,126 70,126 90,120", sw=4, extra='stroke="#4cc35a"')
    return svg(120, 130, s, "Prawdziwek")


def rogal():
    s = path("M 10,70 C 6,40 30,14 70,12 C 110,14 134,40 130,70 C 120,56 108,50 96,52 C 90,40 80,34 70,34 C 60,34 50,40 44,52 C 32,50 20,56 10,70 Z", "#d9903e", W)
    for x in (40, 70, 100):
        s += path(f"M {x},20 C {x-6},34 {x-4},44 {x},52", sw=3)
    s += path("M 24,40 C 40,22 100,22 116,40", sw=0, extra='stroke="#ffffff" stroke-width="6" stroke-dasharray="6 8" opacity="0.9"')
    for x, y in ((48, 30), (70, 24), (92, 30), (60, 40), (82, 40)):
        s += f'<circle cx="{x}" cy="{y}" r="3" fill="#ffffff"/>'
    return svg(140, 80, s, "Rogal świętomarciński")


def wosk():
    s = path("M 30,40 C 20,10 60,4 70,24 C 80,4 120,14 104,44 C 130,56 120,90 96,86 C 100,110 64,116 60,94 C 44,116 10,104 24,80 C 0,70 6,44 30,40 Z", "#f6e7a6", W)
    s += f'<circle cx="64" cy="56" r="10" fill="#ffffff" stroke="{INK}" stroke-width="3"/>'
    s += path("M 46,30 C 52,26 58,26 62,30", sw=0, extra='stroke="#ffffff" stroke-width="5"')
    return svg(130, 120, s, "Wosk andrzejkowy")


def glowa_mikolaj():
    s = path("M -20,-148 C -60,-162 -104,-140 -114,-98 L -96,-94 C -86,-122 -54,-134 -4,-124 Z", "#c42a25", W)
    s += path("M -74,-62 C -76,-128 -10,-160 40,-140 C 70,-128 84,-100 80,-68 Z", "#d6312b", W)
    s += f'<circle cx="-108" cy="-92" r="16" fill="#fff" stroke="{INK}" stroke-width="5"/>'
    s += path("M -76,-62 C -40,-84 40,-88 82,-70 C 86,-58 82,-48 74,-46 C 40,-62 -40,-60 -74,-42 C -82,-48 -82,-56 -76,-62 Z", "#fff", W)
    return _head_item(s, "Czapka Mikołaja")


def glowa_korona():
    s = path("M -60,-92 L -66,-168 L -36,-132 L -10,-182 L 14,-134 L 42,-176 L 58,-120 L 70,-160 L 66,-88 Z", "#f2c94c", W)
    for x, y, c in ((-36, -118, "#e1302b"), (14, -120, "#2a64b8"), (50, -110, "#3fae5a")):
        s += f'<circle cx="{x}" cy="{y}" r="7" fill="{c}" stroke="{INK}" stroke-width="3"/>'
    s += path("M -62,-100 L 68,-96", sw=3)
    return _head_item(s, "Papierowa korona Legendy")


def glowa_dynia():
    """Dynia zamiast czapki (Halloween, Mietek)."""
    s = path("M -6,-170 C -6,-178 0,-184 8,-188 L 12,-180 C 6,-176 4,-172 4,-166 Z", "#4a7a3a", 4)
    for cx, rx in ((-34, 40), (34, 40), (0, 44)):
        s += f'<ellipse cx="{cx}" cy="-112" rx="{rx}" ry="56" fill="#f07a1a" stroke="{INK}" stroke-width="{W}"/>'
    s += poly([(-50, -122), (-22, -122), (-36, -144)], "#ffd84d", 4)
    s += poly([(22, -122), (50, -122), (36, -144)], "#ffd84d", 4)
    s += path("M -44,-98 L -30,-86 L -18,-98 L 0,-84 L 18,-98 L 30,-86 L 44,-98 C 30,-68 -30,-68 -44,-98 Z", "#ffd84d", 4)
    return _head_item(s, "Dynia na głowie")


def glowa_uszy():
    """Uszy zajączka (Wielkanoc, Mietek)."""
    s = ""
    for sx, rot in ((-1, -14), (1, 12)):
        s += (f'<g transform="translate({sx*30},-104) rotate({rot})">'
              f'<ellipse cx="0" cy="-34" rx="19" ry="48" fill="#ffffff" stroke="{INK}" stroke-width="{W}"/>'
              f'<ellipse cx="0" cy="-30" rx="8" ry="34" fill="#ff9ec7"/></g>')
    s += path("M -62,-92 C -30,-114 30,-114 62,-92", sw=10)
    return _head_item(s, "Uszy zajączka")


if __name__ == "__main__":
    for name, fn in (("glowa_kask", glowa_kask), ("glowa_czapka", glowa_czapka), ("glowa_gogle", glowa_gogle),
                     ("glowa_nauszniki", glowa_nauszniki), ("glowa_korona", glowa_korona), ("glowa_mikolaj", glowa_mikolaj),
                     ("glowa_dynia", glowa_dynia), ("glowa_uszy", glowa_uszy), ("glowa_nvg", glowa_nvg)):
        with open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8") as f:
            f.write(fn())
        print("zapisano", name + ".svg")
    for name, content in (("jajko.svg", jajko()), ("cukierek.svg", cukierek()), ("dynia.svg", dynia()),
                          ("serce.svg", serce()), ("nvg.svg", nvg()), ("prezent.svg", prezent()), ("rozga.svg", rozga()), ("tulipan.svg", tulipan()), ("kielbaska.svg", kielbaska()), ("lody.svg", lody()),
                          ("grzyb.svg", grzyb()), ("rogal.svg", rogal()), ("wosk.svg", wosk())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
