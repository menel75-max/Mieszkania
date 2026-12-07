#!/usr/bin/env python3
"""Buda do kontroli soczewek (stanowisko z hali) i krzesło biurowe przed nią.

Zapisuje maszyny/buda.svg (tło przy ścianie, jak maszyny) i przeszkody/krzeslo.svg (przeszkoda do przeskoczenia).
Uruchom:  python3 maszyny/buda.py
"""
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
INK = "#1b1714"


def rect(x, y, w, h, fill, sw=6, rx=0, stroke=INK, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'


def poly(pts, fill, sw=6, stroke=INK, extra=""):
    p = " ".join(f"{x},{y}" for x, y in pts)
    return f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'


def path(d, stroke=INK, sw=6, fill="none", extra=""):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def card(x, y, rot):
    return (f'<g transform="translate({x},{y}) rotate({rot})">'
            + rect(-13, -19, 26, 38, "#efe4cf", 2, 2, "#5a2b24")
            + f'<circle cx="0" cy="-5" r="5" fill="#5a2b24"/><rect x="-5" y="2" width="10" height="11" fill="#5a2b24"/></g>')


def buda():
    W, H = 760, 640
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><title>Buda do kontroli soczewek</title>']
    # stół: jasnoszare nogi z ramą, blat
    for x in (70, 664):
        o.append(rect(x, 352, 26, 270, "#d5d9dd", 5))
        o.append(rect(x - 8, 612, 42, 18, "#9aa0a6", 4, 3))
    o.append(rect(96, 560, 568, 18, "#c9ced3", 4))
    # kontener z szufladami (niebieskie fronty) pod prawą stroną blatu
    o.append(rect(470, 352, 180, 150, "#dfe3e7", 5))
    for i in range(3):
        o.append(rect(484, 362 + i * 46, 152, 38, "#2f7fd6", 4, 3))
        o.append(rect(536, 376 + i * 46, 48, 8, "#e8eef3", 2, 3))
    o.append(rect(40, 330, 680, 26, "#e6e9ec", 5, 3))
    # buda: czarna skrzynia ze skośnym dachem, otwarta z przodu
    o.append(poly([(60, 330), (60, 110), (120, 40), (640, 40), (700, 110), (700, 330)], "#151517", 6))
    o.append(rect(92, 112, 576, 218, "#24262a", 4))                       # tylna ściana wnętrza
    o.append(poly([(92, 112), (120, 72), (640, 72), (668, 112)], "#1c1d20", 4))   # sufit wnętrza
    o.append(rect(96, 112, 568, 7, "#d9f2ff", 0, 0, "none"))               # led
    o.append(f'<rect x="96" y="119" width="568" height="70" fill="#d9f2ff" opacity=".08"/>')
    for x, y in ((100, 60), (660, 60), (380, 50)):
        o.append(f'<circle cx="{x}" cy="{y}" r="4" fill="#4a4c50"/>')
    # karty z czaszkami, tabliczka UWAGA
    for x, y, r in ((220, 168, -8), (282, 190, 10), (450, 160, 6), (500, 208, -12), (560, 172, 8)):
        o.append(card(x, y, r))
    o.append(rect(604, 140, 50, 66, "#f5d01e", 2, 2))
    o.append(poly([(611, 158), (619, 146), (627, 158)], INK, 0))
    o.append(f'<text x="640" y="157" font-family="Arial" font-size="9" font-weight="900" fill="{INK}" text-anchor="middle">UWAGA</text>')
    for i in range(3):
        o.append(rect(610, 168 + i * 11, 38, 5, INK, 0))
    # lampa: ramię + czarny cylinder z zielonym przyciskiem
    o.append(path("M 140,150 Q 260,160 352,190", "#0c0c0d", 12))
    o.append(rect(340, 180, 50, 46, "#141516", 4, 6))
    o.append('<ellipse cx="370" cy="181" rx="7" ry="3" fill="#4cd964"/>')
    o.append('<polygon points="345,226 385,226 430,322 300,322" fill="#fffbe0" opacity=".22"/>')
    o.append('<ellipse cx="365" cy="227" rx="18" ry="4" fill="#fffbe8"/>')
    # regał po lewej, roślinka, czujnik
    o.append(rect(110, 200, 80, 130, "none", 4, 0, "#0c0c0d"))
    o.append(rect(110, 250, 80, 6, "#3fae6a", 0, 0, "none"))
    o.append(rect(110, 296, 80, 6, "#3fae6a", 0, 0, "none"))
    o.append(rect(118, 270, 60, 24, "#6aa7e0", 2, 4))
    o.append(rect(138, 230, 22, 20, "#f4f2ee", 2, 3))
    o.append(path("M 149,230 l -6,-14 M 149,230 l 0,-16 M 149,230 l 7,-13", "#3d8a4a", 4))
    o.append(rect(100, 130, 8, 190, "#b9c0c6", 0, 0, "none"))
    o.append(f'<circle cx="104" cy="200" r="17" fill="#e9ecef" stroke="{INK}" stroke-width="3"/>')
    # blat budy: zielona mata, kartka, soczewki, pędzel, kubki, butelka
    o.append(rect(92, 312, 576, 18, "#1b1b1d", 0, 0, "none"))
    o.append(poly([(250, 312), (520, 312), (536, 330), (232, 330)], "#14957a", 2, "#0c5f4c"))
    o.append(path("M 262,318 L 524,318 M 256,324 L 530,324", "#e2d64b", 1.2))
    o.append(poly([(330, 314), (430, 314), (434, 328), (326, 328)], "#eef0f5", 1, "#9aa6b4"))
    o.append('<ellipse cx="380" cy="320" rx="13" ry="5" fill="#cfe3ee" stroke="#6a8496" stroke-width="1.5"/>')
    o.append(path("M 300,326 L 352,318", "#d8c49a", 4))
    o.append('<ellipse cx="352" cy="317" rx="9" ry="5" fill="#3a2a20"/>')
    o.append('<ellipse cx="410" cy="320" rx="8" ry="5" fill="#1c1d20"/>')
    o.append(rect(212, 286, 26, 28, "#3b6fd6", 3))
    o.append(f'<circle cx="225" cy="300" r="5" fill="#f2c230"/>')
    o.append(path("M 218,286 l -2,-16 M 226,286 l 0,-18 M 233,286 l 3,-15", "#e1302b", 3))
    o.append(rect(446, 286, 26, 28, "#d6312b", 3))
    o.append(path("M 472,292 q 9,7 0,15", "#d6312b", 4))
    o.append(rect(482, 248, 22, 66, "#d7ebf5", 2, 6, "#5a6670"))
    o.append(rect(482, 268, 22, 20, "#d98fd0", 0, 0, "none"))
    o.append(rect(486, 240, 14, 9, "#7b3fb0", 0, 2, "none"))
    o.append(rect(540, 290, 26, 26, "#f08a24", 3))
    o.append(path("M 566,296 q 9,7 0,14", "#f08a24", 4))
    # biała ściereczka zawieszona na prawym rogu budy
    o.append(path("M 696,112 C 730,150 726,230 744,300 L 708,300 C 712,240 690,170 682,120 Z", INK, 4, "#f3f1ea"))
    o.append(path("M 700,150 C 710,200 712,240 718,290", "#d6d3c8", 3))
    o.append(path("M 712,150 C 724,200 728,250 734,292", "#d6d3c8", 2))
    o.append('<rect x="210" y="44" width="40" height="12" fill="#f4f2ee" stroke="#888" stroke-width="1"/>')
    o.append("</svg>")
    return "".join(o)


def krzeslo():
    # czarne krzesło biurowe z siatkowym oparciem, widziane z boku (oparcie po prawej)
    W, H = 260, 400
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><title>Krzesło</title>']
    o.append('<ellipse cx="130" cy="392" rx="118" ry="8" fill="#000" opacity=".12"/>')
    # podstawa: chromowane ramiona i kółka
    o.append(path("M 130,338 L 34,368 M 130,338 L 226,368 M 130,338 L 96,374 M 130,338 L 168,374", INK, 16))
    o.append(path("M 130,338 L 34,368 M 130,338 L 226,368 M 130,338 L 96,374 M 130,338 L 168,374", "#c9ced3", 9))
    for x in (34, 226, 96, 168):
        o.append(f'<circle cx="{x}" cy="376" r="13" fill="#232326" stroke="{INK}" stroke-width="5"/>')
    o.append(rect(120, 270, 20, 72, "#c9ced3", 5))                       # siłownik
    o.append(rect(114, 250, 32, 40, "#232326", 5, 4))
    # siedzisko
    o.append(rect(24, 222, 196, 38, "#232326", 6, 16))
    o.append(path("M 40,230 L 200,230", "#3a3b3f", 5))
    # oparcie siatkowe
    o.append(poly([(196, 236), (236, 236), (250, 34), (212, 22)], "#26272a", 6))
    for i in range(1, 7):
        y = 40 + i * 28
        o.append(path(f"M {212 - i * 2.2},{y} L {246 - i * 1.2},{y + 4}", "#3d3f44", 2))
    o.append(path("M 222,40 L 216,228 M 236,44 L 228,230", "#3d3f44", 2))
    o.append(rect(200, 150, 48, 22, "#1b1b1d", 4, 6))                      # podparcie lędźwi
    # podłokietnik
    o.append(rect(168, 176, 18, 52, "#232326", 5, 3))
    o.append(rect(96, 164, 110, 18, "#232326", 5, 8))
    o.append("</svg>")
    return "".join(o)


if __name__ == "__main__":
    with open(os.path.join(ROOT, "maszyny", "buda.svg"), "w", encoding="utf-8") as f:
        f.write(buda())
    with open(os.path.join(ROOT, "przeszkody", "krzeslo.svg"), "w", encoding="utf-8") as f:
        f.write(krzeslo())
    print("zapisano maszyny/buda.svg i przeszkody/krzeslo.svg")
