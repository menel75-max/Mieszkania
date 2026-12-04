#!/usr/bin/env python3
"""Absurdalne przeszkody na hali - do przeskoczenia.

Skala zgodna z postacią (operator ma ok. 510 j. wysokości), podłoga przy
dolnej krawędzi rysunku. Przeszkody patrzą w lewo - na nadbiegającego
operatora. Uruchom:  python3 generuj.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from styl import *  # noqa: E402,F401,F403

OUT = os.path.dirname(os.path.abspath(__file__))


def eye(x, y, r=9, px=-3, py=1, lid=None):
    s = f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="3.5"/>'
    s += f'<circle cx="{x+px}" cy="{y+py}" r="{r*0.38:.1f}" fill="{INK}"/>'
    if lid:
        s += path(f"M {x-r-2},{y-r*0.2} L {x+r+2},{y-r*0.2-lid}", sw=4)
    return s


def hard_hat(x, y, w, color="#f2c230", rot=0):
    """Kask BHP (środek dolnej krawędzi w x,y)."""
    return (f'<g transform="translate({x},{y}) rotate({rot})">'
            + path(f"M {-w/2},0 C {-w/2},{-w*0.75} {w/2},{-w*0.75} {w/2},0 Z", color, 5)
            + rect(-w / 2 - 10, -6, w + 20, 10, color, 5, rx=4)
            + path(f"M 0,{-w*0.55} L 0,-6", sw=3)
            + "</g>")


# ---------------------------------------------------------------- 1. kałuża poleru

def kaluza():
    s = ""
    # kałuża
    s += (f'<g transform="translate(150,184) scale(1,0.24)">'
          f'<path d="{blob(0, 0, 100, 5, 14, 0.3)}" fill="{POLISH}" stroke="{INK}" stroke-width="{W*3}"/>'
          f'</g>')
    s += f'<ellipse cx="100" cy="172" rx="34" ry="5" fill="#dde6ee"/>'
    s += f'<path d="M 60,178 q 20,-6 50,-2" stroke="#fff" stroke-width="3" fill="none"/>'
    for cx, cy, r in ((30, 150, 4), (250, 158, 5), (200, 146, 3)):
        s += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{POLISH}" stroke="{INK}" stroke-width="2.5"/>'
    # przewrócone wiaderko z polerem
    s += (f'<g transform="translate(58,146) rotate(-100)">'
          + path("M -26,-30 L 26,-30 L 20,30 L -20,30 Z", "#3d7fd1", 5)
          + f'<ellipse cx="0" cy="-30" rx="26" ry="7" fill="{POLISH}" stroke="{INK}" stroke-width="5"/>'
          + text(0, 6, "CER", 13, "#fff", rot=0)
          + "</g>")
    s += path("M 48,160 C 66,170 84,174 104,174", sw=0, extra=f'stroke="{POLISH}" stroke-width="12"')
    # żółty potykacz "UWAGA ŚLISKO"
    s += poly([(160, 178), (198, 30), (228, 30), (266, 178)], "#f2c230")
    s += poly([(266, 178), (228, 30), (242, 36), (280, 176)], "#d7a51f")
    s += path("M 198,30 L 228,30", sw=8)
    s += text(213, 146, "UWAGA!", 15)
    s += text(213, 166, "ŚLISKO", 13)
    # ludzik, który się wywala
    s += (f'<g transform="translate(213,92)" stroke="{INK}" stroke-width="4" stroke-linecap="round" fill="none">'
          f'<circle cx="-12" cy="-16" r="6" fill="{INK}"/>'
          f'<path d="M -6,-10 L 10,6 M 10,6 L 20,-6 M 10,6 L 2,22 M 0,-4 L -14,4 M 2,-2 L 14,-16"/>'
          f'</g>')
    s += path("M 190,104 q -6,6 0,12 M 236,104 q 6,6 0,12", sw=3)
    return svg(300, 212, s, "Kałuża poleru")


# ---------------------------------------------------------------- 2. gołąb kontroler jakości

def golab():
    s = ""
    # ogon
    s += poly([(150, 128), (205, 120), (212, 150), (150, 150)], "#7d8494")
    s += path("M 160,134 L 205,130 M 160,142 L 208,141", sw=2.5)
    # nogi
    s += path("M 100,170 L 96,204 M 126,170 L 128,204", sw=0, extra='stroke="#e0703a" stroke-width="7"')
    s += path("M 96,204 l -14,0 M 96,204 l -10,-6 M 128,204 l -14,0 M 128,204 l -10,-6", sw=0,
              extra='stroke="#e0703a" stroke-width="5"')
    # tułów (wydęta pierś)
    s += path("M 54,110 C 50,70 96,64 130,80 C 170,96 180,140 150,164 C 124,182 72,178 58,150 Z", "#a3a9b6")
    # opalizująca szyja
    s += path("M 56,96 C 70,82 92,84 100,100 C 90,112 66,116 56,96 Z", "#5ea88a", 0)
    s += path("M 62,104 C 74,96 88,98 94,106", sw=0, extra='stroke="#8a5aa8" stroke-width="7" fill="none"')
    # skrzydło
    s += path("M 104,100 C 140,96 168,118 160,146 C 140,152 112,140 104,100 Z", "#8d94a3", 5)
    s += path("M 120,128 L 150,134 M 116,116 L 148,122", sw=2.5)
    # głowa
    s += f'<circle cx="62" cy="62" r="30" fill="#a3a9b6" stroke="{INK}" stroke-width="{W}"/>'
    s += path("M 34,66 L 14,74 L 34,78 Z", "#e0b04a", 4)
    s += f'<ellipse cx="38" cy="64" rx="5" ry="4" fill="#f2f2f2" stroke="{INK}" stroke-width="2"/>'
    # okulary ochronne
    s += path("M 88,54 L 92,54", sw=5)
    s += rect(34, 44, 50, 22, "#cfe3ee", 4, rx=8, extra='fill-opacity=".85"')
    s += eye(48, 56, 6, -2, 1) + eye(70, 56, 6, -2, 1)
    s += path("M 40,42 L 58,48 M 64,48 L 80,44", sw=4)  # groźne brwi
    s += hard_hat(64, 36, 46, "#ffffff", -8)
    # podkładka z listą kontrolną
    s += (f'<g transform="translate(18,112) rotate(-10)">'
          + rect(0, 0, 58, 74, "#9b6b3e", 5, rx=4)
          + rect(6, 10, 46, 58, "#ffffff", 3)
          + rect(18, -6, 22, 12, GREY_D, 3, rx=2)
          + text(29, 26, "NOK", 14, "#d6312b")
          + path("M 12,38 l 6,6 l 10,-12 M 12,56 l 14,0 M 32,56 l 14,0", sw=3)
          + "</g>")
    # długopis w skrzydle
    s += path("M 80,150 L 104,124", sw=0, extra='stroke="#2f5fa8" stroke-width="6"')
    return svg(220, 212, s, "Gołąb - kontroler jakości")


# ---------------------------------------------------------------- 3. ślimak z soczewką

def slimak():
    s = ""
    # śluzowy ślad
    s += path("M 150,162 L 280,162", sw=0, extra='stroke="#dfeef3" stroke-width="10"')
    s += path("M 170,160 l 30,0 M 230,160 l 20,0", sw=0, extra='stroke="#fff" stroke-width="3"')
    # ciało
    s += path("M 20,166 C 10,150 20,110 40,96 C 54,88 66,100 66,120 L 70,140 L 220,140 "
              "C 240,140 250,166 220,168 Z", "#c9b06a")
    s += path("M 44,160 l 0,-6 M 90,162 l 0,-6 M 140,162 l 0,-6 M 190,162 l 0,-6", sw=3)
    # czułki z oczami
    s += path("M 34,100 L 20,46 M 50,96 L 56,40", sw=5)
    s += eye(18, 40, 11, -4, 2, lid=4) + eye(58, 34, 11, -4, 2, lid=-4)
    s += path("M 26,128 q 8,8 18,2", sw=4)  # krzywy uśmieszek
    # muszla = wielka soczewka dwuwypukła
    s += f'<circle cx="150" cy="86" r="70" fill="{GLASS}" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<circle cx="150" cy="86" r="58" fill="none" stroke="{GLASS_D}" stroke-width="6"/>'
    s += path("M 150,86 m -6,0 a 6,6 0 1 1 12,0 a 14,14 0 1 1 -26,0 a 24,24 0 1 1 46,0 "
              "a 36,36 0 1 1 -68,0", sw=0, extra=f'stroke="{GLASS_D}" stroke-width="3" fill="none"')
    s += path("M 104,64 C 112,40 134,26 160,24", sw=0, extra='stroke="#fff" stroke-width="9"')
    s += f'<circle cx="182" cy="34" r="6" fill="#fff"/>'
    s += text(150, 132, "+2,50 dpt", 15, "#2c3e57")
    # odcisk palca na soczewce
    s += path("M 176,92 q 10,-12 20,0 M 172,96 q 14,-18 28,0 M 170,101 q 18,-24 34,0", sw=0,
              extra=f'stroke="{GREY_D}" stroke-width="1.8" fill="none" opacity=".7"')
    return svg(290, 178, s, "Ślimak z soczewką")


# ---------------------------------------------------------------- 4. wieża segregatorów ISO

def segregatory():
    s = ""
    lying = [("#2f5fa8", "ISO 9001", 0), ("#d6312b", "ZLECENIA 2019", 6),
             ("#4c9a5a", "KARTY POMIAROWE", -4), ("#f2c230", "BHP", 8)]
    y = 230
    for i, (c, lab, dx) in enumerate(lying):
        y -= 34
        s += rect(20 + dx, y, 180, 34, c, 5, rx=3)
        s += rect(30 + dx, y + 8, 130, 18, "#fff", 3)
        s += text(95 + dx, y + 22, lab, 12)
        s += f'<circle cx="{180+dx}" cy="{y+17}" r="7" fill="#fff" stroke="{INK}" stroke-width="3"/>'
    # stojące, przechylone na górze
    tops = [(40, "#8a5aa8", "AUDYT", -6), (82, "#e0703a", "REKLAMACJE", 4), (124, "#2f5fa8", "ISO", 16)]
    for x, c, lab, rot in tops:
        s += (f'<g transform="translate({x},{y}) rotate({rot})">'
              + rect(0, -120, 40, 120, c, 5, rx=3)
              + rect(8, -104, 24, 70, "#fff", 3)
              + text(20, -69, lab, 11, INK, rot=-90)
              + f'<circle cx="20" cy="-18" r="7" fill="#fff" stroke="{INK}" stroke-width="3"/>'
              + "</g>")
    # fruwające kartki
    for x, yy, r in ((20, 40, -20), (190, 30, 18), (175, 80, -8)):
        s += (f'<g transform="translate({x},{yy}) rotate({r})">'
              + rect(-14, -18, 28, 36, "#fff", 3)
              + path("M -8,-8 l 16,0 M -8,0 l 16,0 M -8,8 l 10,0", sw=2)
              + "</g>")
    s += path("M 4,60 q 8,-6 4,-14 M 210,56 q -6,-8 0,-14", sw=3)
    # pieczątka na wierzchu
    return svg(230, 280, f'<g transform="translate(4,44)">{s}</g>', "Wieża segregatorów ISO")


# ---------------------------------------------------------------- 5. kret w goglach

def kret():
    s = ""
    # potrzaskane płytki podłogi
    s += poly([(10, 150), (40, 118), (80, 128), (60, 154)], "#c2c6cc")
    s += poly([(170, 154), (176, 116), (214, 124), (220, 154)], "#c2c6cc")
    s += poly([(56, 112), (70, 92), (96, 108), (84, 124)], "#d2d6dc", 4)
    # kopiec ziemi
    s += path("M 30,156 C 40,104 180,100 200,156 Z", "#7a5a3a")
    for cx, cy in ((70, 136), (120, 128), (160, 140), (100, 148)):
        s += f'<circle cx="{cx}" cy="{cy}" r="5" fill="#5c4128"/>'
    # kret
    s += path("M 70,130 C 60,60 150,40 160,120 Z", "#4a4a52")
    s += path("M 92,78 l -4,-8 M 110,70 l 0,-9 M 128,74 l 5,-8", sw=3)
    # pazury
    for bx in (68, 150):
        s += path(f"M {bx},126 C {bx-6},112 {bx+20},106 {bx+24},124 Z", "#f0a3a3", 4)
        s += path(f"M {bx+2},126 l -4,8 M {bx+10},126 l -2,9 M {bx+18},126 l 0,9", sw=3)
    # ryjek
    s += f'<ellipse cx="86" cy="104" rx="14" ry="10" fill="#f0a3a3" stroke="{INK}" stroke-width="4"/>'
    s += f'<circle cx="80" cy="102" r="2.5" fill="{INK}"/><circle cx="88" cy="101" r="2.5" fill="{INK}"/>'
    s += path("M 74,108 l -16,-4 M 74,112 l -16,4", sw=2)
    # gogle
    s += path("M 92,86 L 156,90", sw=0, extra='stroke="#e0703a" stroke-width="7"')
    s += rect(90, 74, 54, 26, "#f2c230", 4, rx=10, extra='fill-opacity=".9"')
    s += eye(105, 87, 7, -3, 0) + eye(128, 87, 7, -3, 0)
    s += hard_hat(118, 64, 50, "#f2c230", -12)
    # tabliczka
    s += path("M 186,152 L 186,96", sw=5)
    s += rect(160, 70, 52, 30, "#fff", 4, rx=2)
    s += text(186, 90, "ROBOTY", 10)
    return svg(230, 162, s, "Kret w goglach")


# ---------------------------------------------------------------- 6. kubek kierownika

def kubek():
    s = ""
    # rozlana kawa
    s += (f'<g transform="translate(96,192) scale(1,0.22)">'
          f'<path d="{blob(0, 0, 90, 9, 12, 0.3)}" fill="#6b4226" stroke="{INK}" stroke-width="{W*3}"/></g>')
    # para
    for x in (60, 92, 124):
        s += path(f"M {x},44 c -10,-10 10,-16 0,-26 c -10,-10 10,-16 0,-24", sw=4,
                  extra='stroke="#9aa0a6"')
    # ucho kubka (z lewej, bo patrzy na gracza)
    s += path("M 36,80 C -4,80 -4,150 36,150", sw=0, extra=f'stroke="{INK}" stroke-width="30" fill="none"')
    s += path("M 36,80 C -4,80 -4,150 36,150", sw=0, extra=f'stroke="#fff" stroke-width="18" fill="none"')
    # kubek
    s += path("M 34,56 L 158,56 L 152,186 C 150,196 42,196 40,186 Z", "#ffffff")
    s += f'<ellipse cx="96" cy="56" rx="62" ry="12" fill="#6b4226" stroke="{INK}" stroke-width="{W}"/>'
    # zacieki kawy i odprysk
    s += path("M 60,62 l 0,22 M 132,62 l 0,14", sw=0, extra='stroke="#8a5a36" stroke-width="6"')
    s += poly([(140, 50), (152, 48), (150, 60)], "#d7dade", 3)
    # napis
    s += text(96, 112, "NAJLEPSZY", 17, "#d6312b")
    s += text(96, 136, "KIEROWNIK", 17, "#d6312b")
    s += path("M 86,156 c -10,-12 -2,-20 10,-10 c 12,-10 20,-2 10,10 l -10,10 Z", "#d6312b", 3)
    # sznurek od herbaty, choć to kawa
    s += path("M 146,58 C 160,70 166,90 166,110", sw=2)
    s += rect(156, 108, 22, 26, "#f2c230", 3)
    s += text(167, 125, "ex", 10)
    return svg(240, 214, f'<g transform="translate(34,0)">{s}</g>', "Kubek kierownika")


def waz():
    """Wąż do mycia maszyn: zwinięty smętnie zwisa z haka na ścianie i ciągnie się po podłodze."""
    HC = "#f08a24"
    def hose(d, w=14):
        return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+12}" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<path d="{d}" fill="none" stroke="{HC}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    s = ""
    # uchwyt na ścianie
    s += rect(62, 30, 90, 46, "#9aa0a8", 5, rx=6)
    for x in (76, 138):
        s += f'<circle cx="{x}" cy="53" r="5" fill="#d5d9de" stroke="{INK}" stroke-width="2.5"/>'
    s += path("M 107,70 L 107,96 C 107,110 124,110 126,98", sw=9)
    # zwoje (smętnie zwisają, każdy trochę inaczej)
    for i, (dx, rx, ry, rot) in enumerate(((0, 58, 96, -6), (8, 64, 104, 4), (-6, 54, 92, -14), (4, 60, 100, 10))):
        s += hose(f"M {107+dx-rx},{196} a {rx},{ry} 0 1 0 {2*rx},0 a {rx},{ry} 0 1 0 {-2*rx},0", 12).replace(
            '<path', f'<path transform="rotate({rot} 107 196)"', 2)
    # z dołu zwojów schodzi po ścianie na podłogę i ciągnie się w prawo
    s += hose("M 118,294 C 124,350 104,400 126,450 C 146,500 150,540 200,552 C 250,564 280,548 330,556 "
              "C 380,564 410,548 460,556 L 500,556")
    # końcówka (pistolet)
    s += rect(496, 544, 30, 24, "#c9a040", 5, rx=4)
    s += rect(522, 548, 14, 16, "#7a7f86", 4, rx=2)
    # kapiąca woda i mała kałuża
    s += f'<ellipse cx="548" cy="574" rx="26" ry="7" fill="#bfe3f2" stroke="{INK}" stroke-width="3"/>'
    s += path("M 544,566 l 0,4", sw=3, extra='stroke="#5aa9d6"')
    return svg(580, 600, s, "Wąż do mycia maszyn")


def skrzynka():
    """Pojedyncza drewniana skrzynka na szkło."""
    WD, WD2 = "#c89a5c", "#a97c43"
    s = ""
    s += poly([(20, 50), (50, 22), (214, 22), (186, 50)], "#d9b27a")          # wieko
    s += poly([(186, 50), (214, 22), (214, 156), (186, 186)], WD2)           # bok
    s += rect(20, 50, 166, 136, WD, W)                                         # front
    for y in (84, 118, 152):
        s += path(f"M 20,{y} L 186,{y}", sw=3)
    s += path("M 26,56 L 180,180 M 180,56 L 26,180", sw=4, extra='stroke="#8a6232"')   # zastrzały
    s += rect(52, 92, 102, 52, "#f4ecd8", 4)
    s += text(103, 112, "SZKŁO!", 18, "#d6312b")
    s += text(103, 134, "NIE RZUCAĆ", 11, INK)
    # ikonka kieliszka
    s += path("M 162,100 l 14,0 l -3,14 c -1,5 -7,5 -8,0 Z M 169,116 l 0,12 M 163,128 l 12,0", "#fff", 3)
    # gwoździe, drzazga i pęknięcie
    for x, y in ((28, 58), (178, 58), (28, 178), (178, 178)):
        s += f'<circle cx="{x}" cy="{y}" r="3" fill="{INK}"/>'
    s += path("M 186,96 l 18,-10 l -2,8 Z", WD, 3)
    s += path("M 60,186 l 10,-20 l -6,-8", sw=3)
    return svg(230, 196, s, "Skrzynka")


def wozek():
    """Wózek z soczewkami - sam jedzie na operatora (rączka z tyłu, po prawej)."""
    ST, ST2 = "#b7bec6", "#8a939c"
    s = ""
    # rączka
    s += path("M 262,150 L 262,40 C 262,22 284,22 284,40 L 284,64", "none", 0, extra=f'stroke="{INK}" stroke-width="13"')
    s += path("M 262,150 L 262,40 C 262,22 284,22 284,40 L 284,64", "none", 0, extra=f'stroke="{ST}" stroke-width="6"')
    # słupki
    for x in (34, 252):
        s += rect(x - 6, 52, 12, 136, ST2, 4)
    # półki (tace) z soczewkami
    for y, n in ((64, 5), (128, 5)):
        s += rect(20, y, 248, 16, ST, W, rx=3)
        for i in range(n):
            cx = 52 + i * 46
            s += f'<ellipse cx="{cx}" cy="{y-6}" rx="20" ry="9" fill="#bfe3f2" stroke="{INK}" stroke-width="3.5"/>'
            s += f'<ellipse cx="{cx-6}" cy="{y-9}" rx="6" ry="2.5" fill="#fff"/>'
    # jedna soczewka podskakuje i zaraz wypadnie
    s += f'<g transform="rotate(-20 46 30)"><ellipse cx="46" cy="30" rx="20" ry="9" fill="#bfe3f2" stroke="{INK}" stroke-width="3.5"/>' \
         f'<ellipse cx="40" cy="27" rx="6" ry="2.5" fill="#fff"/></g>'
    s += path("M 20,40 l -10,-6 M 26,22 l -8,-10 M 72,18 l 4,-10", sw=3)
    # dolna półka z naklejką
    s += rect(20, 182, 248, 16, ST, W, rx=3)
    s += rect(80, 146, 128, 28, "#fff", 4)
    s += text(144, 165, "OSTROŻNIE!", 15, "#d6312b")
    # kółka (jedno krzywe)
    for x, r in ((42, 0), (128, 0), (226, 18)):
        s += path(f"M {x},198 l 0,10", sw=5)
        s += f'<g transform="rotate({r} {x} 214)"><circle cx="{x}" cy="214" r="12" fill="#2b2b2b" stroke="{INK}" stroke-width="4"/>' \
             f'<circle cx="{x}" cy="214" r="4" fill="{ST}"/></g>'
    # linie pędu (jedzie w lewo)
    s += path("M 292,96 l 0,0 M 292,110 l 0,0", sw=0)
    for y in (80, 110, 140):
        s += path(f"M 300,{y} l 0,0", sw=0)
    return svg(300, 230, s, "Wózek z soczewkami")


if __name__ == "__main__":
    for name, fn in (("kaluza_poleru", kaluza), ("golab_kontroler", golab), ("slimak_soczewka", slimak),
                     ("segregatory_iso", segregatory), ("kret_bhp", kret), ("kubek_kierownika", kubek),
                     ("waz_myjacy", waz), ("skrzynka", skrzynka), ("wozek_soczewki", wozek)):
        with open(os.path.join(OUT, f"{name}.svg"), "w", encoding="utf-8") as f:
            f.write(fn())
        print("zapisano", name + ".svg")
