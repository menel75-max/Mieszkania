#!/usr/bin/env python3
"""Pozostałe postacie (ta sama kreska co operator):

  grazyna.svg      - Grażyna, kierowniczka BHP: białe spodnie, żółty żakiet, długie blond
                     włosy przetykane siwymi; uśmiechnięta, z podkładką (patrzy w prawo)
  grazyna_zla.svg  - ta sama, wściekła, wskazuje palcem (przyłapała na papierosie)
  fotograf.svg     - fotograf z aparatem przy oku (patrzy w prawo; gra go odbija)
  ../tlo/zasluzony.svg - portret operatora w złotej ramce z napisem ZASŁUŻONY

Wszystkie postacie: płótno 440x600, stopy w (205, 590) - pivot wychylenia.
Uruchom:  python3 ludzie.py
"""
import os
import re

import generuj as g
import kierownik as k

OUT = os.path.dirname(os.path.abspath(__file__))
INK, W = g.INK, g.W
SKIN = "#f2c2a0"
SKIN_D = "#d9946a"
JACKET = "#f2c230"
JACKET_D = "#c99a14"
BLOUSE = "#ffffff"
TROUSERS = "#f4f4f0"
HAIR = "#e9cf74"
HAIR_D = "#c9a845"
GREY = "#d3d5d8"
LIPS = "#c8322c"


def svg(body, title, w=440, h=600):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>{title}</title>{body}</svg>\n')


# ---------------------------------------------------------------- Grażyna
def g_leg(hip, knee, ankle):
    s = g.limb([hip, knee, ankle], TROUSERS, 36)
    x, y = ankle
    # czarne czółenka na małym obcasie
    s += (f'<path d="M {x-18},{y+4} C {x-18},{y-10} {x+26},{y-10} {x+40},{y+8} L {x+38},{y+18} L {x-16},{y+18} Z" '
          f'fill="{INK}" stroke="{INK}" stroke-width="{W-2}" stroke-linejoin="round"/>'
          f'<path d="M {x-16},{y+18} L {x-14},{y+30} L {x-6},{y+30} L {x-4},{y+18} Z" fill="{INK}"/>')
    return s


def g_arm(shoulder, elbow, hand, kind):
    s = g.limb([shoulder, elbow, hand], JACKET, 28)
    s += g.limb([g.lerp(elbow, hand, 0.74), g.lerp(elbow, hand, 0.84)], BLOUSE, 26)   # mankiet bluzki
    ang = g.angle(elbow, hand)
    s += k.pointing_hand(hand, ang).replace(k.SKIN, SKIN) if kind == "point" else g.hand_svg(hand, ang, kind)
    return s


def g_torso():
    s = ""
    # żakiet: dopasowany, rozszerza się w biodrach
    s += path_("M 150,262 C 170,250 230,248 254,262 C 266,300 262,330 250,356 C 262,380 268,404 266,420 "
               "L 140,420 C 136,404 142,380 154,356 C 142,330 138,300 150,262 Z", JACKET)
    # bluzka w serek
    s += path_("M 180,256 L 204,316 L 228,256 Z", BLOUSE, W - 1)
    # klapy
    s += path_("M 178,256 L 204,318 L 190,330 L 168,276 Z M 230,256 L 204,318 L 218,330 L 240,276 Z", JACKET_D, W - 1)
    # guziki i kieszonka z długopisem
    for y in (346, 380):
        s += f'<circle cx="206" cy="{y}" r="6" fill="#fff" stroke="{INK}" stroke-width="3"/>'
    s += path_("M 222,300 l 26,0", "none", 3)
    s += f'<rect x="236" y="284" width="5" height="20" fill="#2f5fa8" stroke="{INK}" stroke-width="2"/>'
    # identyfikator BHP
    s += f'<rect x="160" y="296" width="30" height="20" rx="2" fill="#fff" stroke="{INK}" stroke-width="3"/>'
    s += f'<text x="175" y="311" font-family="Arial, sans-serif" font-size="11" font-weight="900" text-anchor="middle" fill="#2e8b3a">BHP</text>'
    return s


def path_(d, fill, sw=W):
    return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'


def g_head(cx, cy, mood):
    s = f'<g transform="translate({cx},{cy})">'
    # długie włosy z tyłu, do ramion - blond przetykany siwymi
    s += path_("M -70,-30 C -80,-100 60,-120 76,-30 C 84,20 80,70 90,108 C 60,118 30,100 20,96 "
               "L -40,96 C -60,110 -86,112 -96,100 C -76,60 -76,20 -70,-30 Z", HAIR)
    for x0, c in ((-80, GREY), (-60, HAIR_D), (-40, GREY), (50, GREY), (66, HAIR_D), (78, GREY)):
        s += f'<path d="M {x0},-20 C {x0-6},30 {x0+6},60 {x0-2},100" fill="none" stroke="{c}" stroke-width="5" stroke-linecap="round"/>'
    # szyja
    s += path_("M -18,58 L 18,58 L 20,92 L -16,92 Z", SKIN)
    # twarz
    s += path_("M -50,-40 C -44,-96 52,-100 60,-40 C 66,0 62,40 44,64 C 28,84 -4,88 -26,72 "
               "C -48,56 -56,20 -54,-6 C -54,-20 -52,-30 -50,-40 Z", SKIN)
    # grzywka i przedziałek (siwe pasemka)
    s += path_("M -58,-20 C -64,-90 10,-116 62,-74 C 72,-60 74,-44 70,-30 C 54,-54 20,-66 -6,-60 "
               "C -26,-56 -40,-42 -48,-14 Z", HAIR)
    s += path_("M -20,-92 C -4,-80 20,-70 40,-66", "none", 4).replace(f'stroke="{INK}"', f'stroke="{GREY}"', 1)
    s += path_("M 10,-98 C 28,-88 50,-72 60,-56", "none", 4).replace(f'stroke="{INK}"', f'stroke="{HAIR_D}"', 1)
    # kolczyk
    s += f'<circle cx="-48" cy="30" r="7" fill="#f2c230" stroke="{INK}" stroke-width="3"/>'
    # okulary
    s += (f'<circle cx="8" cy="-6" r="17" fill="#ffffff" fill-opacity=".35" stroke="{INK}" stroke-width="4.5"/>'
          f'<circle cx="48" cy="-4" r="15" fill="#ffffff" fill-opacity=".35" stroke="{INK}" stroke-width="4.5"/>'
          f'<path d="M 25,-6 L 33,-6 M -9,-8 L -44,-14" stroke="{INK}" stroke-width="4"/>')
    if mood == "zla":
        s += (f'<circle cx="11" cy="-4" r="5" fill="{INK}"/><circle cx="50" cy="-2" r="4.5" fill="{INK}"/>'
              f'<path d="M -6,-30 L 26,-20 M 34,-20 L 62,-30" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>')
        # usta: krzyczy
        s += path_("M 14,40 C 22,30 46,30 52,40 C 50,58 40,64 32,64 C 22,64 14,56 14,40 Z", "#5a1717", 4)
        s += f'<path d="M 14,40 C 22,30 46,30 52,40" fill="none" stroke="{LIPS}" stroke-width="5"/>'
    else:
        # oczy z rzęsami, przymrużone w uśmiechu
        s += (f'<path d="M 0,-4 Q 9,-14 18,-4 M 41,-2 Q 49,-11 57,-2" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
              f'<path d="M 2,-8 l -5,-5 M 6,-11 l -3,-6 M 43,-6 l -5,-5 M 47,-9 l -2,-6" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
              f'<path d="M -4,-28 Q 10,-36 22,-28 M 36,-26 Q 48,-34 60,-26" fill="none" stroke="{HAIR_D}" stroke-width="5" stroke-linecap="round"/>')
        # czerwona szminka, uśmiech
        s += path_("M 12,38 C 24,48 44,48 54,36 C 50,52 40,58 32,58 C 22,58 14,50 12,38 Z", LIPS, 4)
        s += f'<path d="M 16,41 C 26,47 42,47 50,40" fill="none" stroke="#fff" stroke-width="3"/>'
    # nos
    s += path_("M 30,4 C 40,12 44,22 38,26 C 34,28 30,26 28,24", "none", 4)
    # rumieńce
    s += f'<ellipse cx="-14" cy="24" rx="13" ry="8" fill="#e2675a" opacity=".35"/>'
    return s + "</g>"


def grazyna(mood):
    b = ""
    if mood == "zla":
        b += g_arm((160, 270), (128, 330), (120, 392), "fist")                # ręka z tyłu, na biodrze
    else:
        b += g_arm((160, 270), (140, 336), (160, 392), "limp")
    b += g_leg((180, 418), (176, 500), (176, 560))
    b += g_leg((224, 418), (230, 500), (232, 560))
    b += g_torso()
    b += g_head(204, 168, mood)
    if mood == "zla":
        b += g_arm((246, 270), (306, 290), (360, 262), "point")              # wskazuje palcem
    else:
        # podkładka z listą kontrolną BHP
        b += g_arm((246, 270), (268, 332), (300, 330), "fist")
        b += (f'<g transform="rotate(-8 300 320)"><rect x="272" y="270" width="70" height="92" rx="4" fill="#a97c43" '
              f'stroke="{INK}" stroke-width="{W-1}"/>'
              f'<rect x="280" y="282" width="54" height="72" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="294" y="264" width="26" height="12" rx="3" fill="#9aa0a8" stroke="{INK}" stroke-width="3"/>'
              + "".join(f'<path d="M 286,{y} l 6,6 l 10,-12 M 306,{y+2} l 22,0" fill="none" stroke="#2e8b3a" stroke-width="3"/>'
                        for y in (298, 316, 334)) + "</g>")
        b += g.hand_svg((300, 330), -30, "fist")
    return b


# ---------------------------------------------------------------- fotograf
def fotograf():
    VEST = "#8f8a5a"
    b = ""
    b += g.leg((178, 410), (170, 492), (166, 560), 0).replace(g.PANTS, "#3b4f75")
    b += g.leg((218, 410), (232, 492), (240, 560), 0).replace(g.PANTS, "#3b4f75")
    # tułów: koszula + kamizelka z kieszeniami
    b += path_("M 150,262 C 176,248 236,248 258,262 C 266,320 262,380 256,420 L 150,420 C 144,380 142,320 150,262 Z", "#e9e2d0")
    b += path_("M 150,262 L 182,256 L 196,420 L 150,420 C 144,380 142,320 150,262 Z", VEST)
    b += path_("M 258,262 L 226,256 L 214,420 L 256,420 C 262,380 266,320 258,262 Z", VEST)
    for x, y in ((156, 330), (160, 372), (222, 330), (220, 372)):
        b += path_(f"M {x},{y} l 28,0 l 0,24 l -28,0 Z", "#7a7548", 3)
    # głowa: beret, wąsy, oko przy wizjerze
    hx, hy = 210, 180
    b += path_(f"M {hx-46},{hy+60} L {hx+10},{hy+60} L {hx+12},{hy+84} L {hx-44},{hy+84} Z", g.SKIN)
    b += path_(f"M {hx-60},{hy-30} C {hx-56},{hy-92} {hx+50},{hy-96} {hx+60},{hy-30} C {hx+66},{hy+10} "
               f"{hx+56},{hy+60} {hx+20},{hy+74} C {hx-20},{hy+86} {hx-62},{hy+50} {hx-62},{hy} Z", g.SKIN)
    b += path_(f"M {hx-74},{hy-46} C {hx-60},{hy-100} {hx+40},{hy-110} {hx+72},{hy-60} C {hx+40},{hy-48} {hx-30},{hy-40} {hx-74},{hy-46} Z", "#1f1f24")
    b += f'<circle cx="{hx-4}" cy="{hy-96}" r="7" fill="#1f1f24" stroke="{INK}" stroke-width="3"/>'
    b += path_(f"M {hx+6},{hy+42} C {hx+20},{hy+30} {hx+46},{hy+30} {hx+58},{hy+44} C {hx+46},{hy+50} {hx+20},{hy+52} {hx+6},{hy+42} Z", "#5b4a3c", 4)
    b += f'<ellipse cx="{hx-50}" cy="{hy+6}" rx="12" ry="18" fill="{g.SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
    # aparat przy oku z lampą błyskową na górze
    cx, cy = hx + 70, hy + 6
    b += path_(f"M {cx-34},{cy-26} L {cx+40},{cy-26} L {cx+40},{cy+28} L {cx-34},{cy+28} Z", "#2b2b30")
    b += path_(f"M {cx-10},{cy-26} L {cx-6},{cy-40} L {cx+18},{cy-40} L {cx+22},{cy-26} Z", "#2b2b30", 4)
    b += path_(f"M {cx-14},{cy-74} L {cx+26},{cy-74} L {cx+26},{cy-46} L {cx-14},{cy-46} Z", "#2b2b30", 4)
    b += f'<rect x="{cx-8}" y="{cy-70}" width="28" height="18" fill="#f4f4f4" stroke="{INK}" stroke-width="2.5"/>'
    b += f'<rect x="{cx-2}" y="{cy-46}" width="16" height="8" fill="#555" stroke="{INK}" stroke-width="2"/>'
    b += f'<circle cx="{cx+40}" cy="{cy+2}" r="24" fill="#3a3a40" stroke="{INK}" stroke-width="{W}"/>'
    b += f'<circle cx="{cx+46}" cy="{cy+2}" r="13" fill="#6fa6d8" stroke="{INK}" stroke-width="3"/>'
    b += f'<circle cx="{cx+50}" cy="{cy-3}" r="4" fill="#fff"/>'
    b += f'<circle cx="{cx-24}" cy="{cy-16}" r="5" fill="#e1302b" stroke="{INK}" stroke-width="2"/>'
    # ręce trzymające aparat
    b += g.arm((160, 272), (196, 330), (cx - 30, cy + 26), "fist")
    b += g.arm((250, 272), (300, 320), (cx + 30, cy + 34), "fist")
    return b


# ---------------------------------------------------------------- ZASŁUŻONY
def zasluzony(src="stoi.svg"):
    with open(os.path.join(OUT, src), encoding="utf-8") as f:
        stoi = f.read()
    inner = re.sub(r"^.*?<title>.*?</title>", "", stoi, flags=re.S).rsplit("</svg>", 1)[0]
    inner = re.sub(r'<ellipse[^>]*fill="#000" opacity="\.12"/>', "", inner)
    s = ""
    # sznurek i gwóźdź
    s += f'<path d="M 60,64 L 150,14 L 240,64" fill="none" stroke="{INK}" stroke-width="3"/>'
    s += f'<circle cx="150" cy="14" r="7" fill="#9aa0a8" stroke="{INK}" stroke-width="3"/>'
    # złota rama
    s += f'<rect x="14" y="52" width="272" height="330" rx="6" fill="#d8a92c" stroke="{INK}" stroke-width="{W}"/>'
    s += f'<rect x="30" y="68" width="240" height="298" fill="#f2c94c" stroke="{INK}" stroke-width="3"/>'
    for x, y in ((22, 60), (270, 60), (22, 366), (270, 366)):
        s += f'<circle cx="{x+4}" cy="{y+4}" r="6" fill="#fff3b0" stroke="{INK}" stroke-width="2"/>'
    # portret (tło + operator)
    s += f'<rect x="44" y="82" width="212" height="226" fill="#8fb3d1" stroke="{INK}" stroke-width="4"/>'
    s += (f'<svg x="44" y="82" width="212" height="226" viewBox="96 70 250 266" preserveAspectRatio="xMidYMid slice">'
          f'{inner}</svg>')
    # tabliczka
    s += f'<rect x="56" y="318" width="188" height="38" rx="4" fill="{INK}" stroke="{INK}" stroke-width="3"/>'
    s += (f'<text x="150" y="345" font-family="\'Arial Black\', Arial, sans-serif" font-size="25" font-weight="900" '
          f'text-anchor="middle" fill="#f2c94c" letter-spacing="1">ZASŁUŻONY</text>')
    return svg(s, "Portret: ZASŁUŻONY", 300, 392)


if __name__ == "__main__":
    files = {
        "grazyna.svg": svg(grazyna("mila"), "Grażyna z BHP"),
        "grazyna_zla.svg": svg(grazyna("zla"), "Grażyna z BHP - zakaz palenia!"),
        "fotograf.svg": svg(fotograf(), "Fotograf"),
    }
    for name, content in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
    with open(os.path.join(OUT, "..", "tlo", "zasluzony.svg"), "w", encoding="utf-8") as f:
        f.write(zasluzony())
    print("zapisano ../tlo/zasluzony.svg")

    POSES = {"stoi": g.pose_stand, "biegnie": g.pose_run, "biegnie2": g.pose_run2, "skacze": g.pose_jump,
             "pali": lambda: g.pose_treat("pali"), "pije": lambda: g.pose_treat("pije"),
             "myje": g.pose_wash, "spi": g.pose_sleep}
    # operatorka: blond kucyk, bez zarostu i bez czerwonego nochala
    g.FEMALE, g.HAIR = True, "#b8902e"
    for name, fn in POSES.items():
        with open(os.path.join(OUT, f"k_{name}.svg"), "w", encoding="utf-8") as f:
            f.write(fn().replace("Operator CNC", "Operatorka CNC"))
    with open(os.path.join(OUT, "..", "tlo", "zasluzona.svg"), "w", encoding="utf-8") as f:
        f.write(zasluzony("k_stoi.svg").replace("ZASŁUŻONY", "ZASŁUŻONA"))
    print("zapisano k_*.svg i ../tlo/zasluzona.svg")
    # kolega z drugiej zmiany: rudy, z wąsem, w niebieskim kombinezonie
    g.FEMALE, g.MUSTACHE, g.HAIR = False, True, "#a8582c"
    g.SHIRT, g.PANTS, g.NOSE = "#5b8fd6", "#3a5f9e", "#e88a70"
    for name in ("biegnie", "biegnie2", "skacze"):
        with open(os.path.join(OUT, f"kolega_{name}.svg"), "w", encoding="utf-8") as f:
            f.write(POSES[name]().replace("Operator CNC", "Kolega z drugiej zmiany"))
    print("zapisano kolega_*.svg")
