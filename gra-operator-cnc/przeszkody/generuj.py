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
    """Bęben z wężem ogrodowym (pomarańczowo-czarny) przykręcony wysoko do ściany;
    wąż zwisa z prowadnicy i układa się na podłodze aż do pistoletu."""
    OR, OR_D, BK, BK2, HS, HS_D = "#f07a1a", "#c85e0e", "#2a2a2c", "#45454a", "#e9e2cf", "#c9bfa4"
    def hose(d, w=13):
        return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+10}" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<path d="{d}" fill="none" stroke="{HS}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<path d="{d}" fill="none" stroke="{HS_D}" stroke-width="3" stroke-dasharray="6 9" stroke-linecap="round"/>')
    s = ""
    # cień bębna na ścianie
    s += f'<ellipse cx="146" cy="176" rx="104" ry="104" fill="#000" opacity="0.18"/>'
    # płyta montażowa przykręcona do ściany (wystaje nad i pod bębnem)
    s += rect(84, 10, 112, 286, "#8f979f", W, rx=10)
    for (cx, cy) in ((100, 26), (180, 26), (100, 280), (180, 280)):
        s += f'<circle cx="{cx}" cy="{cy}" r="7" fill="#c9d0d6" stroke="{INK}" stroke-width="3"/>'
        s += path(f"M {cx-4},{cy} L {cx+4},{cy}", sw=2)
    # wąż zwisający z prowadnicy i leżący na podłodze (za bębnem zaczyna się prowadnica)
    s += hose("M 62,262 C 52,330 70,420 66,500 C 62,552 86,574 132,576 C 196,578 226,560 276,566 "
              "C 330,572 340,586 380,578 C 404,573 412,574 420,574")
    # pistolet zraszający na końcu węża (pomarańczowy z czarnymi pierścieniami)
    s += path("M 418,566 L 434,564 L 434,586 L 418,584 Z", BK, 4)
    s += path("M 434,562 L 464,568 L 462,582 L 434,588 Z", OR, 4)
    s += path("M 452,566 L 452,584", sw=3)
    s += f'<ellipse cx="442" cy="592" rx="26" ry="5" fill="#bfe3f2" stroke="{INK}" stroke-width="2.5"/>'
    # bęben (ten sam co na zdjęciu) - przesunięty na płytę na ścianie
    g = ""
    g += f'<circle cx="310" cy="124" r="100" fill="{BK}" stroke="{INK}" stroke-width="{W}"/>'
    g += path("M 230,70 C 260,26 340,16 384,52 C 414,80 420,140 396,180 C 372,218 300,232 254,204 "
              "C 222,184 208,120 230,70 Z", OR, W)
    g += path("M 250,96 C 282,72 346,70 372,104 L 352,122 C 330,98 290,98 266,116 Z", BK2, 4)
    g += path("M 236,150 C 250,190 300,214 350,200", sw=4, extra=f'stroke="{OR_D}"')
    for i in range(5):
        for j in range(3):
            g += f'<circle cx="{352 + j*11 - i*3}" cy="{130 + i*11}" r="3" fill="{BK}"/>'
    for i in range(4):
        g += f'<circle cx="{262 + i*10}" cy="{176 + i*6}" r="3" fill="{BK}"/>'
    g += f'<circle cx="306" cy="136" r="50" fill="{BK}" stroke="{INK}" stroke-width="{W}"/>'
    g += f'<circle cx="306" cy="136" r="38" fill="{OR}" stroke="{INK}" stroke-width="5"/>'
    g += rect(290, 120, 32, 32, OR_D, 4, rx=6)
    g += hose("M 254,182 C 220,150 236,62 300,56 C 362,50 392,100 380,150 C 370,196 320,214 284,200", 11)
    g += hose("M 262,170 C 238,140 252,78 304,72 C 352,68 374,108 364,146", 11)
    # prowadnica, z której wąż schodzi w dół
    g += rect(222, 196, 30, 34, BK, 4, rx=6)
    g += path("M 262,34 C 266,14 352,8 360,28 L 352,40 C 340,26 280,30 272,44 Z", BK, 5)
    g += rect(332, 16, 22, 10, OR, 3, rx=3)
    s += f'<g transform="translate(-170,40)">{g}</g>'
    # kapiąca woda z pistoletu
    s += path("M 470,574 C 474,582 478,582 476,590", sw=0, extra='stroke="#7fc8ea" stroke-width="3" fill="none"')
    return svg(480, 600, s, "Bęben z wężem ogrodowym na ścianie")


def sopel():
    """Oszroniona rura z soplami (mróz z klimatyzacji) - wisi nad przejściem."""
    s = ""
    import random
    rnd = random.Random(7)
    for i in range(11):
        x = 14 + i * 22 + rnd.uniform(-4, 4)
        L = rnd.uniform(110, 196) if i % 2 == 0 else rnd.uniform(60, 120)
        s += path(f"M {x-16},28 L {x+16},28 L {x+1},{28+L} Z", "#d6f1ff", 3.5)
        s += path(f"M {x-6},34 L {x-1},{20+L*0.7}", sw=0, extra='stroke="#ffffff" stroke-width="4"')
    s += rect(0, 0, 260, 34, "#9aa7b4", W, rx=12)
    s += path("M 6,6 C 30,-6 60,14 90,2 C 120,-8 150,12 180,2 C 210,-6 236,10 254,4 L 254,16 L 6,16 Z", "#ffffff", 4)
    s += text(130, 28, "MRÓZ!", 14, "#2f6fd6")
    return svg(260, 230, s, "Sople na rurze")


def pajak():
    """Wielki pająk na nitce (Halloween) - wisi nad przejściem."""
    s = ""
    for sx in (-1, 1):
        for i, (a, b) in enumerate(((40, -40), (56, -6), (58, 30), (44, 62))):
            x0 = 120 + sx * 30
            s += path(f"M {x0},{100 + i*12} C {x0 + sx*a},{70 + i*14 + b*0.3} {x0 + sx*(a+30)},{80 + i*16} {x0 + sx*(a+44)},{120 + i*22 + b*0.4}", sw=9)
    s += f'<ellipse cx="120" cy="150" rx="58" ry="52" fill="#2a2a2e" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<ellipse cx="120" cy="88" rx="40" ry="34" fill="#3a3a40" stroke="{INK}" stroke-width="{W}"/>'
    s += path("M 92,158 L 148,158 M 120,130 L 120,186", sw=0, extra='stroke="#e1302b" stroke-width="8"')
    for x in (104, 136):
        s += f'<circle cx="{x}" cy="84" r="13" fill="#ffffff" stroke="{INK}" stroke-width="4"/><circle cx="{x+3}" cy="88" r="6" fill="{INK}"/>'
    s += path("M 106,108 L 112,118 M 134,108 L 128,118", sw=4)
    s += rect(84, 196, 72, 30, "#f2c230", 4, rx=4)
    s += text(120, 218, "BHP!", 18, INK)
    s += path("M 120,186 L 120,196", sw=3)
    return svg(240, 232, s, "Pająk na nitce")


def grill():
    """Grill na majówkę (dymi i skwierczy) - stoi na trasie."""
    s = ""
    for x0, x1 in ((40, 20), (160, 180), (100, 100)):
        s += path(f"M {x0+0},120 L {x1},226", sw=8)
    s += path("M 14,70 L 186,70 C 186,120 150,140 100,140 C 50,140 14,120 14,70 Z", "#2a2a2e", W)
    s += rect(8, 58, 184, 16, "#9aa0a6", 4, rx=4)
    for x in range(20, 186, 16):
        s += path(f"M {x},58 L {x},74", sw=2)
    for x, c in ((50, "#a8432d"), (92, "#a8432d"), (134, "#c96a3a")):
        s += rect(x - 16, 44, 32, 16, c, 4, rx=8)
    for x in (40, 100, 150):
        s += path(f"M {x},38 c -10,-10 10,-14 0,-24 c -10,-10 10,-14 0,-24", sw=0, extra='stroke="#9aa0a6" stroke-width="5" fill="none"')
    s += rect(60, 96, 80, 24, "#f2c230", 4, rx=4)
    s += text(100, 114, "MAJÓWKA", 14, INK)
    return svg(200, 232, s, "Grill majówkowy")


def basen():
    """Dmuchany basen (wakacje) na środku hali."""
    s = f'<ellipse cx="160" cy="96" rx="150" ry="52" fill="#ff9ec7" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<ellipse cx="160" cy="88" rx="122" ry="34" fill="#5ec8f2" stroke="{INK}" stroke-width="4"/>'
    s += path("M 70,84 C 90,78 110,92 130,86 M 180,90 C 200,84 220,96 240,88", sw=0, extra='stroke="#ffffff" stroke-width="4" fill="none"')
    s += f'<ellipse cx="160" cy="118" rx="150" ry="30" fill="none" stroke="#e35bd8" stroke-width="8"/>'
    # kaczuszka
    s += f'<ellipse cx="220" cy="74" rx="20" ry="13" fill="#f2c230" stroke="{INK}" stroke-width="4"/>'
    s += f'<circle cx="234" cy="58" r="10" fill="#f2c230" stroke="{INK}" stroke-width="4"/>'
    s += poly([(242, 58), (254, 62), (242, 64)], "#ff8a1e", 3)
    s += f'<circle cx="236" cy="55" r="2.5" fill="{INK}"/>'
    return svg(320, 150, s, "Dmuchany basen")


def suwnica():
    """Ładunek na haku suwnicy: skrzynia z bloczkami szkła (łańcuch do sufitu dorysowuje gra)."""
    s = ""
    # hak i zawiesia
    s += rect(132, 0, 36, 30, "#f2c230", 5, rx=4)
    s += path("M 150,30 L 150,48 C 150,66 172,66 172,52", sw=8)
    s += path("M 150,56 L 44,128 M 150,56 L 256,128", sw=5)
    s += path("M 150,56 L 44,128 M 150,56 L 256,128", sw=0, extra='stroke="#d6312b" stroke-width="2"')
    # skrzynia
    s += rect(30, 124, 240, 120, "#c89a5c", W)
    for y in (156, 188, 220):
        s += path(f"M 30,{y} L 270,{y}", sw=3)
    s += path("M 36,130 L 264,238 M 264,130 L 36,238", sw=4, extra='stroke="#8a6232"')
    s += rect(66, 146, 168, 66, "#f4ecd8", 4)
    s += text(150, 172, "SZKŁO OPTYCZNE", 16, "#d6312b")
    s += text(150, 198, "NIE STAĆ POD!", 17, INK)
    # żółto-czarne pasy
    for i in range(8):
        s += poly([(30 + i*30, 244), (46 + i*30, 244), (60 + i*30, 230), (44 + i*30, 230)], "#1b1714" if i % 2 else "#f2c230", 2)
    return svg(300, 250, s, "Ładunek na suwnicy")


def kabel():
    """Zwisające kable z kartką 400V i iskrą (pionowe odcinki do sufitu dorysowuje gra)."""
    s = ""
    for col, dx, dy in (("#2b2b30", 0, 0), ("#2f5fa8", 10, 18), ("#d6312b", -8, 34)):
        d = f"M {30+dx},0 C {30+dx},{150+dy} {250-dx},{150+dy} {250-dx},0"
        s += path(d, sw=18) + path(d, sw=0, extra=f'stroke="{col}" stroke-width="9"')
    # luźny koniec z iskrą
    s += path("M 150,140 C 150,170 136,186 120,196", sw=16) + path("M 150,140 C 150,170 136,186 120,196", sw=0, extra='stroke="#f2c230" stroke-width="8"')
    s += poly([(120, 196), (100, 186), (112, 206), (92, 214), (114, 214), (106, 232), (124, 212)], "#ffe14d", 3)
    # kartka ostrzegawcza
    s += path("M 196,108 L 196,128", sw=3)
    s += poly([(176, 128), (216, 128), (216, 176), (176, 176)], "#f2c230", 4)
    s += poly([(196, 134), (210, 160), (182, 160)], "#1b1714", 0)
    s += text(196, 156, "!", 18, "#f2c230", weight="900")
    s += text(196, 172, "400V", 12, INK, weight="900")
    return svg(280, 236, s, "Zwisające kable")


def rura():
    """Przeciekająca rura chłodziwa nisko nad przejściem (pion do sufitu dorysowuje gra)."""
    PC, PD = "#9aa7b4", "#6e7a86"
    s = ""
    s += rect(36, 0, 48, 150, PC, W)
    s += path("M 36,150 C 36,206 64,214 96,214 L 96,166 C 84,166 84,160 84,150 Z", PC, W)
    s += rect(96, 166, 140, 48, PC, W)
    for x in (100, 224):
        s += rect(x - 8, 158, 20, 64, PD, 5, rx=3)
    s += rect(150, 156, 26, 68, "#c9302c", 5, rx=3)                              # zawór
    s += path("M 163,156 L 163,136 M 146,136 L 180,136", sw=7)
    # taśma klejąca na nieszczelności i kapiące chłodziwo
    s += poly([(196, 164), (216, 162), (220, 218), (198, 220)], "#d9d2bf", 4)
    for x, y in ((206, 236), (196, 250)):
        s += path(f"M {x},{y-12} C {x+8},{y-2} {x+8},{y+6} {x},{y+6} C {x-8},{y+6} {x-8},{y-2} {x},{y-12} Z", "#5ad1c4", 3)
    s += text(66, 70, "CHŁODZIWO", 13, INK, rot=-90)
    return svg(250, 262, s, "Przeciekająca rura")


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
                     ("segregatory_iso", segregatory), ("kubek_kierownika", kubek),
                     ("waz_myjacy", waz), ("skrzynka", skrzynka), ("wozek_soczewki", wozek),
                     ("suwnica", suwnica), ("kabel", kabel), ("rura_cieknaca", rura), ("sopel", sopel), ("pajak", pajak), ("grill", grill), ("basen", basen)):
        with open(os.path.join(OUT, f"{name}.svg"), "w", encoding="utf-8") as f:
            f.write(fn())
        print("zapisano", name + ".svg")
