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
    s += path("M 22,56 L 104,56 L 94,170 L 32,170 Z", "#ffffff")
    s += rect(14, 40, 98, 20, "#5b3b26", W, rx=6)
    s += rect(36, 36, 54, 8, "#5b3b26", 4, rx=3)
    s += path("M 27,96 L 99,96 L 96,132 L 30,132 Z", "#c9a074", 4)
    s += text(63, 120, "KAWA", 18, "#5b3b26")
    s += dirt_drips(40, 60, 9, 2, 22)
    return svg(126, 180, s, "Kawa na wynos")


if __name__ == "__main__":
    for name, content in (("paczka_papierosow.svg", cig_pack()), ("kawa.svg", coffee_cup())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
