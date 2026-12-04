#!/usr/bin/env python3
"""Tło hali produkcyjnej - dwie warstwy zapętlające się w poziomie:

  hala_sciana.svg   1600 x 760  - ściana z olejną lamperią, okna, rury,
                                  świetlówki (jedna mruga), tablice BHP
  hala_podloga.svg  1600 x 160  - wylewka z żółto-czarną linią i plamami

Ekran gry: 1600 x 900 j. -> ściana y 0..760, podłoga y 740..900
(podłoga zachodzi 20 j. na ścianę). Maszyny stoją na y ~ 760.
Nic nie przecina lewej/prawej krawędzi, więc kafelki łączą się bez szwu.
Uruchom:  python3 generuj.py
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from styl import *  # noqa: E402,F401,F403

OUT = os.path.dirname(os.path.abspath(__file__))
WW, WH = 1600, 760
WALL = "#e6dfc8"
WALL_D = "#d3caae"
LAMPERIA = "#4e7558"
LAMPERIA_D = "#3f6048"
LAMP_TOP = 470


def window(x, y, w, h):
    s = rect(x, y, w, h, "#6d7177", W)
    cols, rows = 4, 3
    pw, ph = (w - 20) / cols, (h - 20) / rows
    rnd = random.Random(x)
    for r in range(rows):
        for c in range(cols):
            px, py = x + 10 + c * pw, y + 10 + r * ph
            broken = rnd.random() < 0.12
            fill = "#a9b9a0" if rnd.random() < 0.3 else "#b9cdd8"
            s += rect(px + 3, py + 3, pw - 6, ph - 6, "#c9b98a" if broken else fill, 3)
            if broken:  # zabite dyktą
                s += path(f"M {px+8},{py+10} L {px+pw-8},{py+ph-10}", sw=2)
            else:
                s += path(f"M {px+10},{py+ph-12} L {px+pw*0.5:.1f},{py+10}", sw=0,
                          extra='stroke="#fff" stroke-width="3" opacity=".6"')
    # brudny parapet i zacieki
    s += rect(x - 12, y + h, w + 24, 14, "#b0aa98", 4)
    for i in range(4):
        s += dirt_drips(x + 30 + i * (w - 60) / 3, y + h + 14, x + i, 2, 50)
    return s


def tube_lamp(x, broken=False):
    s = path(f"M {x+20},0 L {x+20},70 M {x+180},0 L {x+180},70", sw=3)
    s += rect(x, 70, 200, 22, "#c9ced4", 5, rx=4)
    on = "#fffbe0"
    s += rect(x + 10, 92, 180, 12, "#6b6f75" if broken else on, 4, rx=6)
    if broken:
        s += rect(x + 10, 92, 70, 12, on, 4, rx=6)
        s += path(f"M {x+84},108 l -6,14 l 8,-2 l -6,14 M {x+110},104 l 10,12", sw=3)
    else:
        for i in range(5):
            a = math.radians(30 + i * 30)
            cx, cy = x + 100, 104
            s += (f'<path d="M {cx + 110*math.cos(a)*0.9:.1f},{cy + 26*math.sin(a):.1f} '
                  f'l {18*math.cos(a):.1f},{14*math.sin(a):.1f}" stroke="#f2c230" stroke-width="4" '
                  f'stroke-linecap="round"/>')
    return s


def clock(x, y):
    s = f'<circle cx="{x}" cy="{y}" r="44" fill="#fff" stroke="{INK}" stroke-width="{W}"/>'
    for i in range(12):
        a = math.radians(i * 30)
        s += path(f"M {x + 34*math.cos(a):.1f},{y + 34*math.sin(a):.1f} L {x + 40*math.cos(a):.1f},"
                  f"{y + 40*math.sin(a):.1f}", sw=3)
    # zawsze za pięć szósta - do fajrantu daleko
    s += path(f"M {x},{y} L {x},{y+26} M {x},{y} L {x-8},{y-30}", sw=5)
    s += f'<circle cx="{x}" cy="{y}" r="4" fill="{INK}"/>'
    s += path(f"M {x-30},{y-22} L {x+12},{y+30}", sw=0, extra='stroke="#9aa0a6" stroke-width="2"')  # pęknięta szybka
    return s


def board_no_accident(x, y):
    s = rect(x, y, 200, 120, "#2e6a3e", W, rx=4)
    s += text(x + 100, y + 30, "DNI BEZ", 18, "#fff")
    s += text(x + 100, y + 52, "WYPADKU:", 18, "#fff")
    s += rect(x + 70, y + 62, 60, 46, "#fff", 4)
    s += text(x + 100, y + 98, "0", 36, "#d6312b")
    return s


def sign_glasses(x, y):
    s = f'<circle cx="{x}" cy="{y}" r="44" fill="#2a64b8" stroke="{INK}" stroke-width="{W}"/>'
    # głowa w goglach
    s += f'<circle cx="{x}" cy="{y+2}" r="24" fill="#fff"/>'
    s += f'<rect x="{x-30}" y="{y-8}" width="60" height="20" rx="9" fill="#2a64b8" stroke="#fff" stroke-width="4"/>'
    s += f'<rect x="{x-24}" y="{y-4}" width="20" height="12" rx="5" fill="#fff"/>'
    s += f'<rect x="{x+4}" y="{y-4}" width="20" height="12" rx="5" fill="#fff"/>'
    s += f'<path d="M {x-14},{y+18} q 14,8 28,0" stroke="#2a64b8" stroke-width="4" fill="none" stroke-linecap="round"/>'
    s += rect(x - 70, y + 52, 140, 40, "#fff", 4)
    s += text(x, y + 69, "OKULARY", 14)
    s += text(x, y + 86, "OBOWIĄZKOWE", 12)
    return s


def extinguisher(x, y):
    s = rect(x - 30, y - 12, 60, 110, "#fff", 4)
    s += path(f"M {x-20},{y+8} C {x-20},{y-6} {x+20},{y-6} {x+20},{y+8} L {x+20},{y+86} L {x-20},{y+86} Z", "#d6312b")
    s += rect(x - 8, y - 14, 16, 12, INK, 0)
    s += path(f"M {x+8},{y-8} C {x+40},{y} {x+36},{y+40} {x+24},{y+60}", sw=5)
    s += rect(x - 14, y + 30, 28, 30, "#fff", 3)
    s += text(x, y + 50, "GP", 12)
    s += text(x, y + 118, "GAŚNICA", 13, "#d6312b")
    return s


def el_box(x, y):
    s = rect(x, y, 90, 120, "#9aa0a8", W, rx=4)
    s += path(f"M {x+80},{y+50} l 0,20", sw=5)
    s += poly([(x + 45, y + 22), (x + 72, y + 70), (x + 18, y + 70)], "#f2c230", 4)
    s += path(f"M {x+48},{y+34} l -8,16 l 10,0 l -8,14", sw=3)
    s += path(f"M {x+30},{y+120} C {x+30},{y+180} {x+60},{y+200} {x+60},{y+290}", sw=0,
              extra=f'stroke="{INK}" stroke-width="7" fill="none"')
    return s


def brick_patch(x, y, w, h, seed):
    """Odpadnięty tynk - widać cegły."""
    d = blob(x + w / 2, y + h / 2, min(w, h) / 2, seed, 10, 0.3)
    cid = f"cegly{seed}"
    s = f'<clipPath id="{cid}"><path d="{d}"/></clipPath><g clip-path="url(#{cid})">'
    s += f'<rect x="{x-20}" y="{y-20}" width="{w+40}" height="{h+40}" fill="#cfc3a7"/>'
    bh, bw = 16, 40
    for r in range(int((h + 40) / bh) + 1):
        off = (r % 2) * bw / 2
        for c in range(int((w + 40) / bw) + 2):
            s += (f'<rect x="{x - 20 - off + c*bw + 2:.1f}" y="{y - 20 + r*bh + 2:.1f}" width="{bw-4}" '
                  f'height="{bh-4}" fill="#b5553e" stroke="{INK}" stroke-width="2"/>')
    s += "</g>" + path(d, "none", 4)
    return s


def wall():
    s = f'<rect width="{WW}" height="{WH}" fill="{WALL}"/>'
    # zawilgocenia
    for i, (cx, cy, r) in enumerate(((240, 380, 70), (900, 150, 60), (1380, 330, 80))):
        s += f'<path d="{blob(cx, cy, r, 40 + i, 12, 0.35)}" fill="{WALL_D}" opacity=".8"/>'
    # rury pod sufitem (ciągłe przez całą szerokość)
    s += f'<rect x="-10" y="0" width="{WW+20}" height="22" fill="#8d939b" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<rect x="-10" y="30" width="{WW+20}" height="18" fill="#c43b30" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<rect x="-10" y="54" width="{WW+20}" height="12" fill="#e0b54a" stroke="{INK}" stroke-width="4"/>'
    for bx in range(100, WW, 400):
        s += rect(bx - 8, 26, 16, 44, "#5b5f66", 3)
        s += rect(bx + 180, 28, 30, 22, "#c43b30", 4, rx=3)  # mufa
    # kapiąca rura
    s += path("M 1240,48 l 0,14", sw=0, extra='stroke="#7fb0d8" stroke-width="5"')
    s += f'<path d="M 1240,74 q -6,10 0,12 q 6,-2 0,-12 Z" fill="#7fb0d8" stroke="{INK}" stroke-width="2"/>'
    # okna wysoko
    s += window(110, 120, 320, 220)
    s += window(1010, 120, 320, 220)
    # świetlówki (jedna mruga)
    s += tube_lamp(560) + tube_lamp(1360 - 40, broken=True)
    # tablice
    s += clock(720, 250)
    s += board_no_accident(800, 190)
    s += sign_glasses(1480, 200)
    # odpadnięty tynk
    s += brick_patch(620, 330, 120, 80, 3) + brick_patch(1460, 400, 90, 60, 4)
    # rysy
    s += path("M 470,140 l 20,30 l -10,24 l 16,30 M 1350,380 l -14,24 l 8,20", sw=2.5)
    # lamperia olejna
    s += f'<rect x="-10" y="{LAMP_TOP}" width="{WW+20}" height="{WH-LAMP_TOP+10}" fill="{LAMPERIA}"/>'
    s += path(f"M -10,{LAMP_TOP} L {WW+10},{LAMP_TOP}", sw=W)
    s += f'<rect x="-10" y="{LAMP_TOP+4}" width="{WW+20}" height="6" fill="#6f9a78"/>'
    # obtłuczenia lamperii
    for i, (cx, cy) in enumerate(((180, 560), (560, 640), (1120, 600), (1520, 680))):
        s += f'<path d="{blob(cx, cy, 16, 60 + i, 9, 0.4)}" fill="{WALL}" stroke="{INK}" stroke-width="2"/>'
    for x0 in (80, 700, 1250):
        s += dirt_drips(x0, LAMP_TOP + 10, x0, 3, 60)
    # coś na lamperii
    s += extinguisher(470, 560)
    s += el_box(1180, 500)
    # cokolik
    s += f'<rect x="-10" y="{WH-30}" width="{WW+20}" height="40" fill="{LAMPERIA_D}" stroke="{INK}" stroke-width="{W}"/>'
    return svg(WW, WH, s, "Hala - ściana")


def floor():
    FH = 160
    s = f'<rect width="{WW}" height="{FH}" fill="#a7abb1"/>'
    rnd = random.Random(9)
    # kropki "lastryko"
    for _ in range(260):
        s += (f'<circle cx="{rnd.uniform(6, WW-6):.1f}" cy="{rnd.uniform(36, FH-4):.1f}" '
              f'r="{rnd.uniform(1.2, 3):.1f}" fill="{rnd.choice(["#8d9197", "#c3c6cb", "#7a7e84"])}"/>')
    # żółto-czarna linia ostrzegawcza
    s += f'<rect x="-10" y="6" width="{WW+20}" height="22" fill="#f2c230"/>'
    for x in range(0, WW, 40):
        s += f'<polygon points="{x},6 {x+20},6 {x+4},28 {x-16},28" fill="{INK}"/>'
    s += f'<rect x="-10" y="6" width="{WW+20}" height="22" fill="none" stroke="{INK}" stroke-width="4"/>'
    # dylatacje (co 400 - pasuje do kafelka)
    for x in range(200, WW, 400):
        s += path(f"M {x},28 L {x-40},{FH}", sw=3)
    # plamy: poler, olej
    for i, (cx, cy, r, col) in enumerate(((320, 90, 34, "#fff"), (760, 120, 26, "#5a5650"),
                                           (1100, 80, 20, "#fff"), (1450, 118, 40, "#6b675f"))):
        s += (f'<g transform="translate({cx},{cy}) scale(1,0.35)"><path d="{blob(0, 0, r, 80 + i, 11, 0.35)}" '
              f'fill="{col}" stroke="{INK}" stroke-width="5" opacity=".85"/></g>')
    # pęknięcie
    s += path("M 520,40 l 30,24 l -10,20 l 24,30 l -6,30", sw=2.5)
    # guma do żucia
    s += f'<ellipse cx="960" cy="140" rx="9" ry="5" fill="#f08cb4" stroke="{INK}" stroke-width="2.5"/>'
    s += path(f"M -10,0 L {WW+10},0", sw=W * 2)
    return svg(WW, FH, s, "Hala - podłoga")


if __name__ == "__main__":
    for name, content in (("hala_sciana.svg", wall()), ("hala_podloga.svg", floor())):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)


# ---------------------------------------------------------------- zdjęcie w ramce
def photo_frame():
    """Krzywo wiszące zdjęcie w drewnianej ramce (pojawia się co jakiś czas na ścianie)."""
    import base64
    with open(os.path.join(OUT, "zdjecie", "zdjecie.jpg"), "rb") as f:
        b64 = base64.b64encode(f.read()).decode()
    s = ""
    # gwóźdź i sznurek
    s += path("M 44,150 L 210,26 L 376,150", sw=3)
    s += f'<circle cx="210" cy="24" r="7" fill="#8d939b" stroke="{INK}" stroke-width="3"/>'
    # rama
    s += rect(14, 130, 392, 290, "#8a5a32", W, rx=4)
    s += rect(26, 142, 368, 266, "#a8713f", 3)
    for x0 in (40, 120, 240, 330):
        s += path(f"M {x0},134 q 10,4 22,0", sw=0, extra='stroke="#6e4524" stroke-width="2.5"')
    # passe-partout i zdjęcie
    s += rect(36, 152, 348, 246, "#efe7d4", 3)
    s += f'<image x="46" y="160" width="328" height="224" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,{b64}"/>'
    s += rect(46, 160, 328, 224, "none", 3)
    # odblask na szybce i pęknięty róg
    s += path("M 52,250 L 100,166 M 56,290 L 120,172", sw=0, extra='stroke="#fff" stroke-width="6" opacity=".3"')
    s += path("M 374,160 l -26,22 l 8,14 M 348,182 l -16,-4", sw=2)
    s += dirt_drips(380, 420, 77, 2, 30)
    return svg(420, 450, s, "Zdjęcie w ramce")


if __name__ == "__main__":
    with open(os.path.join(OUT, "zdjecie_ramka.svg"), "w", encoding="utf-8") as f:
        f.write(photo_frame())
    print("zapisano zdjecie_ramka.svg")
