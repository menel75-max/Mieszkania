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
def g_shoe(x, y):
    # czarne czółenka na małym obcasie
    return (f'<path d="M {x-18},{y+4} C {x-18},{y-10} {x+26},{y-10} {x+40},{y+8} L {x+38},{y+18} L {x-16},{y+18} Z" '
            f'fill="{INK}" stroke="{INK}" stroke-width="{W-2}" stroke-linejoin="round"/>'
            f'<path d="M {x-16},{y+18} L {x-14},{y+30} L {x-6},{y+30} L {x-4},{y+18} Z" fill="{INK}"/>')


def g_leg(hip, knee, ankle):
    s = g.limb([hip, knee, ankle], TROUSERS, 36) + g_shoe(*ankle)
    return g.npc_leg(s, [hip, knee, ankle], TROUSERS, [36] * 3, g_shoe(0, 0))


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
    b += g.npc_leg(g.leg((178, 410), (170, 492), (166, 560), 0), [(178, 410), (170, 492), (166, 560)], g.PANTS, [42, 35, 30], g.slipper((0, 0), 0), True).replace(g.PANTS, "#3b4f75")
    b += g.npc_leg(g.leg((218, 410), (232, 492), (240, 560), 0), [(218, 410), (232, 492), (240, 560)], g.PANTS, [42, 35, 30], g.slipper((0, 0), 0), True).replace(g.PANTS, "#3b4f75")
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


# ---------------------------------------------------------------- audytor ISO
def audytor():
    SUIT, SUIT_D, SHIRT = "#5d6470", "#454b55", "#f4f4f0"
    b = ""
    def shoe(x, y):
        return path_(f"M {x-18},{y+2} C {x-18},{y-12} {x+30},{y-10} {x+44},{y+6} L {x+44},{y+18} L {x-18},{y+18} Z", "#1c1c1c", W - 1)
    b += g.npc_leg(g.limb([(176, 410), (168, 488), (164, 552)], SUIT_D, 36) + shoe(164, 552), [(176, 410), (168, 488), (164, 552)], SUIT_D, [36] * 3, shoe(0, 0))
    b += g.npc_leg(g.limb([(220, 410), (236, 488), (244, 552)], SUIT, 36) + shoe(244, 552), [(220, 410), (236, 488), (244, 552)], SUIT, [36] * 3, shoe(0, 0))
    # teczka w tylnej ręce
    t = path_("M 108,388 L 176,388 L 176,440 L 108,440 Z", "#6b3e1f")
    t += path_("M 128,388 C 128,370 156,370 156,388", "none", 5)
    t += f'<rect x="138" y="404" width="10" height="8" fill="#d8a92c" stroke="{INK}" stroke-width="2"/>'
    t += g.arm((160, 272), (150, 330), (150, 382), "fist").replace(g.SHIRT, SUIT_D)
    b += g.npc_back(t, (160, 272))
    # marynarka, koszula, krawat
    b += path_("M 148,262 C 172,248 236,248 258,262 C 268,320 264,384 260,424 L 146,424 C 140,384 140,320 148,262 Z", SUIT)
    b += path_("M 186,254 L 206,300 L 226,254 Z", SHIRT, W - 1)
    b += path_("M 200,262 L 212,262 L 216,330 L 206,344 L 196,330 Z", "#b3262a", 4)
    b += path_("M 184,254 L 206,312 L 192,326 L 168,272 Z M 228,254 L 206,312 L 220,326 L 244,272 Z", SUIT_D, W - 1)
    for y in (350, 384):
        b += f'<circle cx="210" cy="{y}" r="5" fill="{INK}"/>'
    b += f'<rect x="222" y="292" width="26" height="6" fill="#fff" stroke="{INK}" stroke-width="2"/>'
    b += f'<text x="186" y="402" font-family="Arial Black, Arial" font-size="12" font-weight="900" fill="#fff">ISO</text>'
    # głowa: przylizany przedziałek, okulary w cienkich oprawkach, wąsik
    hx, hy = 210, 178
    b += path_(f"M {hx-14},{hy+58} L {hx+16},{hy+58} L {hx+18},{hy+84} L {hx-12},{hy+84} Z", g.SKIN)
    b += path_(f"M {hx-54},{hy-34} C {hx-50},{hy-96} {hx+50},{hy-98} {hx+58},{hy-34} C {hx+64},{hy+8} "
               f"{hx+56},{hy+56} {hx+22},{hy+72} C {hx-16},{hy+84} {hx-56},{hy+50} {hx-58},{hy} Z", g.SKIN)
    b += path_(f"M {hx-60},{hy-8} C {hx-70},{hy-90} {hx+30},{hy-112} {hx+64},{hy-50} C {hx+40},{hy-70} {hx},{hy-72} {hx-20},{hy-62} "
               f"C {hx-34},{hy-54} {hx-44},{hy-36} {hx-48},{hy-10} Z", "#2f2a26")
    b += path_(f"M {hx-20},{hy-62} C {hx-6},{hy-84} {hx+20},{hy-92} {hx+40},{hy-88}", "none", 3).replace(f'stroke="{INK}"', 'stroke="#8a7e70"', 1)
    b += f'<ellipse cx="{hx-48}" cy="{hy+4}" rx="12" ry="18" fill="{g.SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
    b += (f'<rect x="{hx-4}" y="{hy-16}" width="28" height="20" rx="4" fill="#fff" fill-opacity=".4" stroke="{INK}" stroke-width="3.5"/>'
          f'<rect x="{hx+32}" y="{hy-15}" width="24" height="19" rx="4" fill="#fff" fill-opacity=".4" stroke="{INK}" stroke-width="3.5"/>'
          f'<path d="M {hx+24},{hy-8} L {hx+32},{hy-8} M {hx-4},{hy-10} L {hx-44},{hy-4}" stroke="{INK}" stroke-width="3"/>'
          f'<circle cx="{hx+12}" cy="{hy-5}" r="3.5" fill="{INK}"/><circle cx="{hx+46}" cy="{hy-4}" r="3.2" fill="{INK}"/>'
          f'<path d="M {hx-2},{hy-26} L {hx+24},{hy-24} M {hx+32},{hy-24} L {hx+56},{hy-28}" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
    b += path_(f"M {hx+34},{hy+6} C {hx+44},{hy+14} {hx+46},{hy+24} {hx+38},{hy+28}", "none", 4)
    b += path_(f"M {hx+16},{hy+36} C {hx+26},{hy+30} {hx+44},{hy+30} {hx+52},{hy+36} C {hx+42},{hy+40} {hx+26},{hy+40} {hx+16},{hy+36} Z", "#2f2a26", 3)
    b += path_(f"M {hx+20},{hy+48} L {hx+48},{hy+46}", "none", 4)
    # podkładka z listą kontrolną i długopis w przedniej ręce
    b += path_("M 262,300 L 330,292 L 340,384 L 272,392 Z", "#c8a26a")
    b += path_("M 270,308 L 324,302 L 333,378 L 279,384 Z", "#fff", 3)
    for i in range(4):
        y = 322 + i * 15
        b += f'<path d="M 280,{y} l 6,6 l 10,-12 M 300,{y-1} l 26,-3" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
    b += path_("M 292,290 L 312,288 L 313,298 L 293,300 Z", "#9aa0a8", 3)
    b += g.arm((250, 272), (280, 340), (300, 372), "fist").replace(g.SHIRT, SUIT)
    return b

# ---------------------------------------------------------------- prezes
def prezes():
    SUIT, SUIT_D, SHIRT = "#1f2f4e", "#16223a", "#f4f4f0"
    b = ""
    def shoe(x, y):
        return path_(f"M {x-18},{y+2} C {x-18},{y-12} {x+30},{y-10} {x+44},{y+6} L {x+44},{y+18} L {x-18},{y+18} Z", "#3a2416", W - 1)
    b += g.npc_leg(g.limb([(172, 410), (166, 488), (164, 552)], SUIT_D, 40) + shoe(164, 552), [(172, 410), (166, 488), (164, 552)], SUIT_D, [40] * 3, shoe(0, 0))
    b += g.npc_leg(g.limb([(224, 410), (238, 488), (244, 552)], SUIT, 40) + shoe(244, 552), [(224, 410), (238, 488), (244, 552)], SUIT, [40] * 3, shoe(0, 0))
    b += g.npc_back(g.arm((152, 272), (136, 334), (150, 388), "fist").replace(g.SHIRT, SUIT_D), (152, 272))
    # marynarka na wielkim brzuchu
    b += path_("M 146,258 C 176,246 236,246 262,258 C 300,300 306,380 268,428 L 142,428 C 128,380 132,300 146,258 Z", SUIT)
    b += path_("M 186,252 L 208,306 L 230,252 Z", SHIRT, W - 1)
    b += path_("M 202,260 L 214,260 L 220,338 L 208,352 L 196,338 Z", "#c9a227", 4)
    b += path_("M 184,252 L 208,316 L 192,330 L 166,272 Z M 232,252 L 208,316 L 224,330 L 250,272 Z", SUIT_D, W - 1)
    for y in (360, 396):
        b += f'<circle cx="232" cy="{y}" r="6" fill="#c9a227" stroke="{INK}" stroke-width="2.5"/>'
    # złoty łańcuszek od zegarka
    b += path_("M 236,372 C 252,388 272,384 280,368", "none", 4).replace(f'stroke="{INK}"', 'stroke="#d8b23a"', 1)
    # poszetka
    b += path_("M 238,286 L 254,286 L 250,276 L 244,282 L 240,276 Z", "#d6312b", 3)
    # głowa: łysina z zaczeskiem, siwe boki, krzaczaste brwi, ciemne okulary
    hx, hy = 210, 178
    b += path_(f"M {hx-16},{hy+56} L {hx+18},{hy+56} L {hx+20},{hy+82} L {hx-14},{hy+82} Z", g.SKIN)
    b += path_(f"M {hx-56},{hy-30} C {hx-52},{hy-98} {hx+52},{hy-100} {hx+60},{hy-30} C {hx+68},{hy+14} "
               f"{hx+60},{hy+64} {hx+22},{hy+76} C {hx-18},{hy+88} {hx-60},{hy+56} {hx-60},{hy} Z", g.SKIN)
    b += path_(f"M {hx-60},{hy-4} C {hx-66},{hy-40} {hx-56},{hy-60} {hx-44},{hy-66} L {hx-38},{hy-30} C {hx-44},{hy-20} {hx-50},{hy-10} {hx-52},{hy+4} Z", "#c9c9c9")
    b += path_(f"M {hx-40},{hy-66} C {hx-10},{hy-88} {hx+30},{hy-86} {hx+52},{hy-60}", "none", 6).replace(f'stroke="{INK}"', 'stroke="#c9c9c9"', 1)
    b += f'<ellipse cx="{hx-50}" cy="{hy+6}" rx="12" ry="18" fill="{g.SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
    b += (f'<path d="M {hx-4},{hy-14} L {hx+26},{hy-14} L {hx+22},{hy+4} L {hx},{hy+4} Z M {hx+32},{hy-14} L {hx+58},{hy-16} L {hx+54},{hy+2} L {hx+34},{hy+4} Z" '
          f'fill="#1b1714" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
          f'<path d="M {hx+26},{hy-12} L {hx+32},{hy-12} M {hx-4},{hy-12} L {hx-46},{hy-6}" stroke="{INK}" stroke-width="3"/>'
          f'<path d="M {hx+4},{hy-10} l 8,0" stroke="#fff" stroke-width="2.5"/>'
          f'<path d="M {hx-6},{hy-26} C {hx+4},{hy-36} {hx+18},{hy-34} {hx+28},{hy-26} M {hx+32},{hy-28} C {hx+40},{hy-36} {hx+52},{hy-36} {hx+60},{hy-28}" '
          f'fill="none" stroke="#9a9a9a" stroke-width="9" stroke-linecap="round"/>')
    b += path_(f"M {hx+36},{hy+8} C {hx+52},{hy+16} {hx+54},{hy+30} {hx+40},{hy+34}", "#e29a7a", 4)
    b += path_(f"M {hx+14},{hy+52} C {hx+28},{hy+58} {hx+44},{hy+56} {hx+54},{hy+48}", "none", 4)
    # telefon przy uchu? nie - trzyma go przed sobą
    b += g.arm((252, 272), (286, 338), (306, 360), "fist").replace(g.SHIRT, SUIT)
    b += path_("M 298,330 L 320,326 L 326,370 L 304,374 Z", "#2b2b30", 4)
    b += f'<rect x="304" y="334" width="14" height="28" fill="#7fd3ff" transform="rotate(-8 311 348)"/>'
    return b


# ---------------------------------------------------------------- wariat z BHP
def wariat(pose):
    OVR, OVR_D, VEST, REFL = "#3a6fb8", "#2c5592", "#ff8a1e", "#e6e9ee"
    b = ""
    def boot(x, y):
        return path_(f"M {x-20},{y-40} L {x+16},{y-40} L {x+18},{y-4} C {x+36},{y-2} {x+46},{y+6} {x+46},{y+18} L {x-20},{y+18} Z", "#2b2b2b", W - 1)
    b += g.limb([(176, 410), (160, 484), (150, 552)], OVR_D, 38) + boot(150, 552)
    b += g.limb([(222, 410), (246, 482), (258, 552)], OVR, 38) + boot(258, 552)
    if pose == "wysoko":
        back = ((160, 272), (128, 180), (184, 40))
        front = ((250, 272), (296, 176), (244, 36))
        roll = (214, 28)
    else:
        back = ((160, 272), (170, 344), (232, 384))
        front = ((250, 272), (282, 336), (300, 378))
        roll = (290, 384)
    b += g.arm(*back, "fist").replace(g.SHIRT, OVR_D)
    # kombinezon i kamizelka odblaskowa
    b += path_("M 150,262 C 172,250 234,250 256,262 C 266,320 264,384 262,424 L 144,424 C 140,384 140,320 150,262 Z", OVR)
    b += path_("M 150,262 C 172,252 234,252 256,262 C 264,300 262,340 258,372 L 148,372 C 144,340 142,300 150,262 Z", VEST)
    b += path_("M 186,256 L 206,280 L 226,256", "none", 4)
    for y in (318, 346):
        b += path_(f"M 148,{y} L 258,{y} L 258,{y+12} L 148,{y+12} Z", REFL, 3)
    b += f'<text x="206" y="306" font-family="Arial Black, Arial" font-size="20" font-weight="900" fill="{INK}" text-anchor="middle">BHP</text>'
    # gwizdek na sznurku
    b += path_("M 190,258 C 196,280 212,282 222,266", "none", 3)
    # głowa: wybałuszone oczy, siwe kłaki, krzywy kask, szeroki uśmiech
    hx, hy = 210, 178
    b += path_(f"M {hx-14},{hy+58} L {hx+16},{hy+58} L {hx+18},{hy+84} L {hx-12},{hy+84} Z", g.SKIN)
    for d in (f"M {hx-50},{hy-20} l -34,-20 l 10,22 l -26,0 l 30,18", f"M {hx-46},{hy+20} l -36,6 l 26,12 l -20,16 l 34,-10",
              f"M {hx+50},{hy-40} l 30,-16 l -6,22 l 24,2 l -30,14"):
        b += path_(d + " Z", "#d8d8d8", 4)
    b += path_(f"M {hx-54},{hy-34} C {hx-50},{hy-96} {hx+50},{hy-98} {hx+58},{hy-34} C {hx+64},{hy+8} "
               f"{hx+56},{hy+56} {hx+22},{hy+72} C {hx-16},{hy+84} {hx-56},{hy+50} {hx-58},{hy} Z", g.SKIN)
    b += f'<ellipse cx="{hx-48}" cy="{hy+4}" rx="12" ry="18" fill="{g.SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
    b += (f'<circle cx="{hx+12}" cy="{hy-8}" r="19" fill="#fff" stroke="{INK}" stroke-width="4"/>'
          f'<circle cx="{hx+48}" cy="{hy-4}" r="12" fill="#fff" stroke="{INK}" stroke-width="4"/>'
          f'<circle cx="{hx+18}" cy="{hy-14}" r="5" fill="{INK}"/><circle cx="{hx+44}" cy="{hy}" r="4" fill="{INK}"/>'
          f'<path d="M {hx-10},{hy-40} L {hx+30},{hy-30} M {hx+36},{hy-22} L {hx+62},{hy-34}" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>')
    b += path_(f"M {hx+30},{hy+6} C {hx+42},{hy+12} {hx+44},{hy+24} {hx+34},{hy+28}", "#e88a70", 4)
    b += path_(f"M {hx-6},{hy+36} C {hx+14},{hy+70} {hx+50},{hy+66} {hx+60},{hy+32} Z", "#5a1717", 4)
    b += path_(f"M {hx-2},{hy+38} L {hx+56},{hy+36} L {hx+52},{hy+48} L {hx+4},{hy+50} Z", "#fff", 3)
    b += path_(f"M {hx+18},{hy+38} L {hx+18},{hy+50} M {hx+34},{hy+37} L {hx+34},{hy+49}", "none", 2.5)
    # krzywo założony kask
    b += (f'<g transform="rotate(-16 {hx} {hy-60})">'
          + path_(f"M {hx-58},{hy-58} C {hx-60},{hy-132} {hx+62},{hy-138} {hx+66},{hy-58} Z", "#ffffff")
          + path_(f"M {hx-70},{hy-60} L {hx+90},{hy-56} L {hx+88},{hy-46} L {hx-70},{hy-50} Z", "#e8e8e8")
          + path_(f"M {hx-4},{hy-126} L {hx+2},{hy-60}", "none", 4) + '</g>')
    b += g.arm(*front, "fist").replace(g.SHIRT, OVR)
    # rolka taśmy ostrzegawczej
    x, y = roll
    b += f'<circle cx="{x}" cy="{y}" r="22" fill="#fff" stroke="{INK}" stroke-width="5"/>'
    b += f'<circle cx="{x}" cy="{y}" r="22" fill="none" stroke="#d6312b" stroke-width="7" stroke-dasharray="10 10"/>'
    b += f'<circle cx="{x}" cy="{y}" r="8" fill="#9aa0a8" stroke="{INK}" stroke-width="3"/>'
    return b



# ---------------------------------------------------------------- sprzątaczka z mopem
def sprzataczka():
    APRON, APRON_D, SCARF = "#4f7fc4", "#355d99", "#d6312b"
    b = ""
    # mop: kij w obu rękach, frędzle na podłodze przed nią
    b += path_("M 372,236 L 300,566", "none", 14)
    b += path_("M 372,236 L 300,566", "none", 8).replace(f'stroke="{INK}"', 'stroke="#c9a56b"', 1)
    b += path_("M 248,556 C 262,540 340,540 352,556 L 366,596 L 234,596 Z", "#e9e4d8")
    for x in range(260, 350, 12):
        b += f'<path d="M {x},566 L {x-4+(x%3)*3},594" stroke="#b7b1a2" stroke-width="3" stroke-linecap="round"/>'
    b += g_arm((160, 270), (214, 352), (318, 420), "fist")
    b += g_leg((180, 418), (176, 500), (176, 560)).replace(TROUSERS, "#2f3442")
    b += g_leg((224, 418), (232, 500), (238, 560)).replace(TROUSERS, "#2f3442")
    t = g_torso().replace(JACKET_D, APRON_D).replace(JACKET, APRON).replace(">BHP<", "><").replace("#2e8b3a", APRON)
    b += t
    # fartuch z kieszenią
    b += path_("M 168,330 L 240,330 L 244,416 L 164,416 Z", "#6f9be0", W - 1)
    b += path_("M 180,366 L 228,366 L 228,396 L 180,396 Z", "none", 3)
    h = g_head(204, 168, "mila").replace(HAIR_D, "#9c9c9c").replace(HAIR, "#bdbdbd")
    b += h
    # chustka na głowie (czerwona w białe kropki), zawiązana z tyłu
    b += path_("M 136,150 C 128,70 210,40 266,92 C 276,104 280,118 276,132 C 240,104 190,100 140,150 Z", SCARF)
    for x, y in ((170, 92), (204, 78), (236, 90), (156, 122), (252, 112), (190, 106)):
        b += f'<circle cx="{x}" cy="{y}" r="5" fill="#fff"/>'
    b += path_("M 136,148 L 112,168 L 122,176 L 140,160 Z", SCARF, 4)
    # żółte gumowe rękawice + przednia ręka na kiju
    b += g_arm((246, 270), (290, 320), (344, 336), "fist")
    b = b.replace(g.SKIN, SKIN).replace(JACKET, APRON)
    b += f'<circle cx="344" cy="336" r="15" fill="#f2d13a" stroke="{INK}" stroke-width="{W-1}"/>'
    b += f'<circle cx="318" cy="420" r="15" fill="#f2d13a" stroke="{INK}" stroke-width="{W-1}"/>'
    return b


# ---------------------------------------------------------------- gość wycieczki: garnitur, biały kask, kamizelka odblaskowa
def gosc(suit, suit_d, hair):
    b = audytor()
    b = b.replace("#5d6470", suit).replace("#454b55", suit_d).replace("#2f2a26", hair)
    b = b.replace('>ISO<', '><')
    # bez teczki: zamiast niej zwykła dłoń
    b = re.sub(r'<path d="M 108,388 L 176,388.*?</rect>', '', b, count=1, flags=re.S)
    # kamizelka odblaskowa (pod przednią ręką - wstawiamy przed nią)
    vest = (path_("M 150,268 L 186,256 L 204,330 L 226,256 L 258,268 C 266,330 262,380 260,424 L 146,424 C 142,380 142,330 150,268 Z", "#ffb31a", W - 1)
            + f'<path d="M 148,372 L 262,372 M 147,396 L 262,396" stroke="#e8e8e8" stroke-width="9"/>')
    i = b.rfind('<path d="M 262,300')
    b = b[:i] + vest + b[i:]
    # biały kask
    b += path_("M 148,150 C 146,82 270,74 272,146 L 284,150 C 286,160 280,164 270,162 L 150,162 C 140,162 138,152 148,150 Z", "#ffffff")
    b += path_("M 210,92 L 210,150", "none", 3)
    return b


if __name__ == "__main__":
    files = {
        "grazyna.svg": svg(grazyna("mila"), "Grażyna z BHP"),
        "grazyna_zla.svg": svg(grazyna("zla"), "Grażyna z BHP - zakaz palenia!"),
        "fotograf.svg": svg(fotograf(), "Fotograf"),
        "audytor.svg": svg(audytor(), "Audytor ISO"),
        "prezes.svg": svg(prezes(), "Prezes"),
        "wariat_wysoko.svg": svg(wariat("wysoko"), "Wariat z BHP - taśma wysoko"),
        "wariat_nisko.svg": svg(wariat("nisko"), "Wariat z BHP - taśma nisko"),
        "sprzataczka.svg": svg(sprzataczka(), "Sprzątaczka z mopem"),
        "gosc.svg": svg(gosc("#3c4a63", "#2c374b", "#2f2a26"), "Gość wycieczki"),
        "gosc2.svg": svg(gosc("#6b4f3a", "#523b2b", "#9c9c9c"), "Gość wycieczki"),
    }
    for name, content in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
    with open(os.path.join(OUT, "..", "tlo", "zasluzony.svg"), "w", encoding="utf-8") as f:
        f.write(zasluzony())
    print("zapisano ../tlo/zasluzony.svg")

    POSES = g.poses()
    # operatorka: blond kucyk, bez zarostu i bez czerwonego nochala
    g.FEMALE, g.HAIR = True, "#b8902e"
    g.write_all("k_", replace="Operatorka CNC")
    g.write_parts("k_")
    with open(os.path.join(OUT, "..", "tlo", "zasluzona.svg"), "w", encoding="utf-8") as f:
        f.write(zasluzony("k_stoi.svg").replace("ZASŁUŻONY", "ZASŁUŻONA"))
    print("zapisano k_*.svg i ../tlo/zasluzona.svg")
    # kolega z drugiej zmiany: rudy, z wąsem, w niebieskim kombinezonie
    g.FEMALE, g.MUSTACHE, g.HAIR = False, True, "#a8582c"
    g.SHIRT, g.PANTS, g.NOSE = "#5b8fd6", "#3a5f9e", "#e88a70"
    g.write_all("kolega_", names=g.RUN_NAMES + ["skacze"], replace="Kolega z drugiej zmiany")
    g.write_parts("kolega_", extra=("tors",))
    for fr in (0, 1):
        with open(os.path.join(OUT, f"kolega_niesie{fr + 1}.svg"), "w", encoding="utf-8") as f:
            f.write(g.pose_carry(fr))
    print("zapisano kolega_*.svg")
