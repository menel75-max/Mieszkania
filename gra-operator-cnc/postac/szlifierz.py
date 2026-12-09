#!/usr/bin/env python3
"""Łysy szlifierz noży (ozdobnik hali, ta sama kreska co operator).

Stoi przy stole ze szlifierką stołową (przykręconą do blatu) i ostrzy duży nóż.
Gdy operator przebiega obok, odwraca się i rzuca tekstem.

  szlifierz1.svg, szlifierz2.svg - ostrzy nóż (dwie klatki: nóż przesuwa się po tarczy)
  szlifierz_krzyczy.svg          - odwrócony do gracza (gra odbija go w lewo), usta otwarte
  ../maszyny/szlifierka.svg      - stół ze szlifierką (to samo płótno co postać, stopy w (205,590))

Biała koszulka, białe spodnie, białe klapki; łysy, siwy zarost, zmarszczki, zwykły nos.
Uruchom:  python3 postac/szlifierz.py
"""
import math
import os

import generuj as g

OUT = os.path.dirname(os.path.abspath(__file__))
INK, W = g.INK, g.W
SKIN, SKIN_D = g.SKIN, g.SKIN_DARK
GREY = "#b4b1aa"         # siwe włosy / zarost
GREY_D = "#8c8880"
STEEL = "#dfe4ea"
STEEL_D = "#9aa3ad"
WOOD = "#8a5a32"
CONTACT = (424, 330)     # punkt styku noża z tarczą (iskry) - współrzędne płótna


def svg(body, title, w=440, h=600):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>{title}</title>{body}</svg>\n')


def grey_stubble():
    import random
    r = random.Random(11)
    out = [f'<path d="M -46,18 C -20,32 26,30 66,14 L 64,34 C 56,66 20,80 -10,74 '
           f'C -36,68 -52,46 -46,18 Z" fill="{GREY}" opacity=".45"/>']
    for _ in range(70):
        x, y = r.uniform(-42, 62), r.uniform(20, 72)
        if y > 70 - abs(x - 12) * 0.35 or (36 < x < 74 and y < 34):
            continue
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.5" fill="{GREY_D}"/>')
    return "".join(out)


GINGER = "#d0622a"       # rude włosy / broda
GINGER_D = "#9e4419"


def ginger_hair():
    """Krótko ostrzyżone rude włosy, przystrzyżona ruda broda i wąsy (układ głowy)."""
    return (f'<path d="M -60,-40 C -56,-104 44,-118 62,-58 C 52,-74 20,-84 -8,-80 C -30,-76 -46,-66 -52,-40 '
            f'C -54,-24 -58,-10 -62,2 C -66,-14 -64,-28 -60,-40 Z" fill="{GINGER}" stroke="{INK}" '
            f'stroke-width="{W-1}" stroke-linejoin="round"/>'
            f'<path d="M -30,-88 l 4,-8 M -6,-94 l 3,-8 M 18,-94 l 2,-8 M 38,-86 l 4,-7" stroke="{GINGER_D}" '
            f'stroke-width="3" stroke-linecap="round"/>'
            # broda: krótka, wzdłuż żuchwy
            f'<path d="M -46,16 C -44,40 -30,62 -10,72 C 16,82 52,68 62,34 L 64,20 C 58,30 50,34 44,32 '
            f'C 40,54 22,62 14,56 C 4,50 -2,40 -10,34 C -24,30 -36,24 -46,16 Z" fill="{GINGER}" stroke="{INK}" '
            f'stroke-width="{W-2}" stroke-linejoin="round"/>'
            # wąsy przystrzyżone
            f'<path d="M 14,34 C 24,26 50,26 60,32 C 52,40 22,40 14,34 Z" fill="{GINGER}" stroke="{INK}" '
            f'stroke-width="{W-2}" stroke-linejoin="round"/>'
            f'<path d="M -30,48 l 3,4 M -16,60 l 2,5 M 4,66 l 1,5 M 30,62 l 1,5 M 50,48 l 3,4" stroke="{GINGER_D}" '
            f'stroke-width="2.5" stroke-linecap="round"/>')


def head(center, rot, mood, stubble=True, ginger=False):
    """mood: 'focus' (patrzy w dół na nóż), 'shout' (krzyczy), 'smoke' (pali, oczy przymknięte), 'ask' (pyta: jaramy?)."""
    x, y = center
    s = f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
    # siwy wianuszek z tyłu głowy (łysy na czubku)
    if not ginger:
        s += (f'<path d="M -58,-30 C -74,-24 -76,0 -68,10 C -74,22 -62,34 -50,30 L -44,-26 Z" fill="{GREY}" '
          f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>')
    # czaszka
    s += (f'<path d="M -56,-56 C -48,-112 46,-116 60,-56 C 68,-26 70,8 64,34 '
          f'C 56,66 20,80 -10,74 C -42,68 -62,42 -64,2 C -64,-24 -62,-40 -56,-56 Z" '
          f'fill="{SKIN}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>')
    if stubble:
        s += grey_stubble()
    if ginger:
        s += ginger_hair()
    # połysk łysiny i piegi
    if not ginger:
        s += (f'<path d="M -22,-96 C -8,-104 12,-104 24,-98" fill="none" stroke="#fff" stroke-width="6" '
          f'stroke-linecap="round" opacity=".7"/>'
          f'<ellipse cx="-14" cy="-78" rx="6" ry="4" fill="{SKIN_D}" opacity=".5"/>'
          f'<ellipse cx="30" cy="-84" rx="4" ry="3" fill="{SKIN_D}" opacity=".5"/>')
    # ucho z siwymi kłakami
    s += (f'<ellipse cx="-50" cy="2" rx="13" ry="19" fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
          f'<path d="M -46,-8 C -54,-6 -54,10 -46,12" fill="none" stroke="{INK}" stroke-width="2.5"/>'
          f'<path d="M -60,-16 l -6,-6 M -62,-8 l -8,-2" stroke="{GINGER_D if ginger else GREY_D}" stroke-width="2.5" stroke-linecap="round"/>')
    BR = GINGER_D if ginger else GREY_D
    # zmarszczki na czole
    fh = -62 if mood == "focus" else -72
    s += (f'<path d="M -8,{fh} q 30,-8 60,0 M -2,{fh-12} q 24,-7 48,0 M 4,{fh-24} q 18,-5 34,0" fill="none" '
          f'stroke="{SKIN_D}" stroke-width="2.8" stroke-linecap="round"/>')
    # oczy
    if mood == "smoke":      # przymknięte z błogości
        s += (f'<ellipse cx="16" cy="-16" rx="11" ry="10" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="44" cy="-14" rx="9" ry="9" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="19" cy="-11" r="4" fill="{INK}"/><circle cx="46" cy="-9" r="4" fill="{INK}"/>'
              f'<path d="M 4,-13 C 6,-30 26,-30 28,-13 Z M 34,-11 C 36,-26 52,-26 54,-11 Z" fill="{SKIN}" '
              f'stroke="{INK}" stroke-width="{W-2}" stroke-linejoin="round"/>'
              f'<path d="M 2,-40 Q 16,-46 30,-38 M 34,-38 Q 48,-44 60,-36" fill="none" stroke="{BR}" stroke-width="6" stroke-linecap="round"/>')
    elif mood == "ask":      # jedna brew w górze, patrzy na operatora
        s += (f'<ellipse cx="16" cy="-18" rx="12" ry="13" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="44" cy="-16" rx="10" ry="12" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="22" cy="-16" r="4.5" fill="{INK}"/><circle cx="49" cy="-14" r="4.5" fill="{INK}"/>'
              f'<path d="M 34,-28 C 36,-34 52,-34 54,-26 L 54,-22 L 34,-24 Z" fill="{SKIN}" stroke="{INK}" stroke-width="{W-2}" stroke-linejoin="round"/>'
              f'<path d="M 0,-46 Q 14,-60 30,-46 M 34,-36 L 60,-34" fill="none" stroke="{BR}" stroke-width="6" stroke-linecap="round"/>')
    elif mood == "focus":
        s += (f'<ellipse cx="16" cy="-16" rx="11" ry="10" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="44" cy="-14" rx="9" ry="9" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="21" cy="-11" r="4" fill="{INK}"/><circle cx="48" cy="-9" r="4" fill="{INK}"/>'
              # zmrużone, skupione - górne powieki
              f'<path d="M 4,-16 C 6,-28 26,-28 28,-16 Z M 34,-14 C 36,-24 52,-24 54,-14 Z" fill="{SKIN}" '
              f'stroke="{INK}" stroke-width="{W-2}" stroke-linejoin="round"/>'
              f'<path d="M 0,-34 L 30,-26 M 34,-26 L 60,-32" fill="none" stroke="{BR}" stroke-width="7" stroke-linecap="round"/>')
    else:
        s += (f'<ellipse cx="16" cy="-22" rx="14" ry="16" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="46" cy="-20" rx="12" ry="15" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="22" cy="-21" r="4.5" fill="{INK}"/><circle cx="51" cy="-19" r="4.5" fill="{INK}"/>'
              f'<path d="M -2,-50 Q 14,-60 30,-48 M 34,-48 Q 48,-58 62,-46" fill="none" stroke="{BR}" '
              f'stroke-width="7" stroke-linecap="round"/>')
    # kurze łapki, wory, bruzdy
    s += (f'<path d="M -4,-24 l -10,-5 M -4,-16 l -11,0 M -4,-8 l -10,5" fill="none" stroke="{SKIN_D}" '
          f'stroke-width="2.6" stroke-linecap="round"/>'
          f'<path d="M 4,0 Q 16,9 28,0 M 36,2 Q 46,9 54,2" fill="none" stroke="{SKIN_D}" stroke-width="3" stroke-linecap="round"/>'
          f'<path d="M 46,28 Q 36,42 42,58 M 2,36 q -4,12 2,22" fill="none" stroke="{SKIN_D}" stroke-width="2.8" stroke-linecap="round"/>')
    # usta
    if mood == "smoke":
        s += (f'<path d="M 18,48 C 28,44 40,46 50,46" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
              # pet w kąciku ust
              f'<g transform="translate(44,46) rotate(10)">'
              f'<rect x="0" y="-3.5" width="26" height="7" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="0" y="-3.5" width="8" height="7" fill="#d98b3a" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="24" y="-3.5" width="4" height="7" fill="#e05a2a" stroke="{INK}" stroke-width="2.5"/></g>')
    elif mood == "ask":
        s += (f'<path d="M 22,40 C 30,34 46,36 50,44 C 50,56 42,62 34,62 C 26,62 20,52 22,40 Z" fill="#5a1717" '
              f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 28,58 q 6,-5 14,0" fill="#d45a5a"/>'
              # pet przyklejony do wargi
              f'<g transform="translate(46,48) rotate(32)">'
              f'<rect x="0" y="-3.5" width="24" height="7" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="0" y="-3.5" width="8" height="7" fill="#d98b3a" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="22" y="-3.5" width="4" height="7" fill="#e05a2a" stroke="{INK}" stroke-width="2.5"/></g>')
    elif mood == "focus":
        s += (f'<path d="M 16,48 C 26,44 40,44 52,50" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/>'
              # język w kąciku ust z wysiłku
              f'<path d="M 50,49 c 8,0 12,6 6,10 c -4,2 -8,-2 -8,-6" fill="#d45a5a" stroke="{INK}" stroke-width="2.5"/>')
    else:
        s += (f'<path d="M 10,38 C 20,26 52,26 60,40 C 62,62 48,76 34,76 C 18,76 6,60 10,38 Z" '
              f'fill="#5a1717" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 18,36 L 26,33 L 26,41 L 18,42 Z M 40,32 L 48,34 L 47,41 L 40,41 Z" fill="#f3eccf" '
              f'stroke="{INK}" stroke-width="2"/>'
              f'<path d="M 20,70 C 26,60 44,60 50,70 C 44,76 26,76 20,70 Z" fill="#d45a5a"/>')
    # nos: zwykły, lekko zakrzywiony (nie czerwony)
    s += (f'<path d="M 46,-14 C 56,-10 74,8 74,20 C 74,30 64,32 54,30 C 48,30 44,26 46,22" fill="{SKIN}" '
          f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round" stroke-linecap="round"/>'
          f'<path d="M 58,24 q 5,3 9,0" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>')
    return s + "</g>"


def knife(p, ang, scale=1.0):
    """Duży nóż: rękojeść w (p), ostrze w kierunku ang."""
    x, y = p
    k = scale
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f}) scale({k})">'
            # rękojeść z nitami
            f'<rect x="-26" y="-9" width="50" height="18" rx="6" fill="{WOOD}" stroke="{INK}" stroke-width="4"/>'
            f'<circle cx="-12" cy="0" r="2.6" fill="{STEEL}"/><circle cx="8" cy="0" r="2.6" fill="{STEEL}"/>'
            # jelec
            f'<rect x="22" y="-12" width="8" height="24" rx="2" fill="{STEEL_D}" stroke="{INK}" stroke-width="3.5"/>'
            # ostrze (grzbiet u góry, ostrze u dołu, szpic)
            f'<path d="M 30,-10 L 124,-10 C 136,-8 146,-2 150,4 C 120,20 60,20 30,16 Z" fill="{STEEL}" '
            f'stroke="{INK}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<path d="M 36,10 C 70,14 112,13 140,5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M 44,-3 L 110,-3" stroke="{STEEL_D}" stroke-width="2" stroke-linecap="round"/>'
            f'</g>')


def body(hip, rot, legs=True):
    b = ""
    if legs:
        b += g.leg((178, 410), (176, 482), (172, 548), 0)
    b += g.torso(hip, rot)
    if legs:
        b += g.leg((216, 410), (224, 482), (226, 548), 0)
    b += g.neck_collar(hip, rot)
    return b


def pose_grind(frame):
    hip, rot, hr = (190, 392), 9, 20
    SB, SF = g.tf(hip, rot, (-18, -116)), g.tf(hip, rot, (34, -112))
    dx, dy = (0, 0) if frame == 0 else (16, -3)
    hb = (300 + dx, 336 + dy)          # tylna dłoń - dociska grzbiet ostrza
    hf = (318 + dx, 330 + dy)          # przednia dłoń - trzyma rękojeść
    kang = 4 if frame == 0 else 1
    b = g.shadow(205, 80)
    b += g.arm(SB, (SB[0] + 30, SB[1] + 62), hb, "fist")
    b += body(hip, rot)
    b += head(g.head_on_neck(hip, rot, hr), hr, "focus")
    b += knife((hf[0] + 4, hf[1]), kang)
    b += g.arm(SF, (SF[0] + 18, SF[1] + 66), hf, "fist")
    return svg(b, f"Szlifierz - ostrzy nóż ({frame + 1})", 640)


def pose_shout():
    hip, rot, hr = (190, 392), 1, -6
    SB, SF = g.tf(hip, rot, (-18, -116)), g.tf(hip, rot, (34, -112))
    b = g.shadow(205, 80)
    b += g.arm(SB, (SB[0] - 6, SB[1] + 66), (SB[0] + 2, SB[1] + 128), "limp")
    b += body(hip, rot)
    b += head(g.head_on_neck(hip, rot, hr), hr, "shout")
    # przednia ręka uniesiona, nóż sterczy w górę (wymachuje)
    hf = (SF[0] + 70, SF[1] - 40)
    b += knife((hf[0], hf[1] - 4), -70, 0.95)
    b += g.arm(SF, (SF[0] + 54, SF[1] + 34), hf, "fist")
    return svg(b, "Szlifierz - krzyczy", 640)


def grinder():
    """Stół ze szlifierką stołową; płótno 640x600, układ jak postaci (stopy w (205,590))."""
    o = []
    # stół: blat, nogi, półka
    for x in (318, 596):
        o.append(f'<rect x="{x}" y="380" width="20" height="206" fill="#7d858e" stroke="{INK}" stroke-width="5"/>')
        o.append(f'<rect x="{x-8}" y="580" width="36" height="12" rx="3" fill="#545b63" stroke="{INK}" stroke-width="4"/>')
    o.append(f'<rect x="326" y="500" width="290" height="14" fill="#9aa0a6" stroke="{INK}" stroke-width="4"/>')
    o.append(f'<path d="M 360,500 l 0,-22 l 46,0 l 0,22 Z" fill="#3f6fb5" stroke="{INK}" stroke-width="4"/>')   # skrzynka narzędziowa
    o.append(f'<path d="M 372,478 q 11,-12 22,0" fill="none" stroke="{INK}" stroke-width="4"/>')
    o.append(f'<rect x="300" y="368" width="330" height="20" rx="3" fill="#b08254" stroke="{INK}" stroke-width="5"/>')
    o.append(f'<path d="M 306,380 L 624,380" stroke="#8a5a32" stroke-width="3"/>')
    # ścisk stolarski: szlifierka przykręcona do blatu
    o.append(f'<path d="M 500,356 L 500,404 L 530,404" fill="none" stroke="#c8322c" stroke-width="9" stroke-linejoin="round"/>'
             f'<path d="M 500,356 L 500,404 L 530,404" fill="none" stroke="{INK}" stroke-width="2"/>'
             f'<rect x="522" y="396" width="14" height="22" fill="#9aa0a6" stroke="{INK}" stroke-width="3"/>')
    # korpus silnika (zielony, przemysłowy) za tarczą
    o.append(f'<rect x="440" y="262" width="118" height="84" rx="30" fill="#4f7a55" stroke="{INK}" stroke-width="6"/>')
    o.append(f'<path d="M 470,280 L 540,280 M 470,296 L 540,296 M 470,312 L 540,312" stroke="#3a5c40" stroke-width="4" stroke-linecap="round"/>')
    # podstawa z wyłącznikiem
    o.append(f'<path d="M 436,368 L 448,336 L 552,336 L 566,368 Z" fill="#4f7a55" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')
    o.append(f'<rect x="530" y="344" width="18" height="14" rx="3" fill="#e1302b" stroke="{INK}" stroke-width="3"/>')
    o.append(f'<rect x="512" y="344" width="14" height="14" rx="3" fill="#4cc35a" stroke="{INK}" stroke-width="3"/>')
    # śruby mocujące
    for x in (452, 548):
        o.append(f'<circle cx="{x}" cy="362" r="5" fill="#cfd4da" stroke="{INK}" stroke-width="3"/>')
    # tarcza szlifierska (z boku: koło) - wolny środek dla animacji obrotu w grze
    cx, cy, r = 470, 300, 56
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#a9a49a" stroke="{INK}" stroke-width="6"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{r-12}" fill="none" stroke="#8b867c" stroke-width="3"/>')
    for i in range(14):   # ziarno
        a = i * 2.39
        rr = 14 + (i * 13) % 36
        o.append(f'<circle cx="{cx + rr*math.cos(a):.1f}" cy="{cy + rr*math.sin(a):.1f}" r="2" fill="#7a756c"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="#cfd4da" stroke="{INK}" stroke-width="4"/>'
             f'<circle cx="{cx}" cy="{cy}" r="5" fill="{INK}"/>')
    # osłona tarczy (od góry z prawej)
    o.append(f'<path d="M {cx-48},{cy-50} A 70 70 0 0 1 {cx+64},{cy+30} L {cx+50},{cy+26} '
             f'A 56 56 0 0 0 {cx-40},{cy-40} Z" fill="#6b737c" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
    # podpórka narzędzia
    o.append(f'<path d="M 402,346 L 440,346 L 440,334" fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>'
             f'<path d="M 402,346 L 440,346 L 440,334" fill="none" stroke="#9aa0a6" stroke-width="5" stroke-linecap="round"/>')
    # przyłbica/szybka ochronna na ramieniu (podniesiona - oczywiście nieużywana)
    o.append(f'<path d="M 428,236 L 494,224 L 500,248 L 432,258 Z" fill="#bfe3f2" fill-opacity=".75" stroke="{INK}" stroke-width="4"/>'
             f'<path d="M 494,236 L 530,250" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
    # kubeł z wodą do chłodzenia
    o.append(f'<path d="M 576,322 L 616,322 L 610,368 L 582,368 Z" fill="#9fb4c8" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'
             f'<path d="M 580,330 L 612,330" stroke="#5b8fd0" stroke-width="5"/>'
             f'<path d="M 576,322 q 20,-26 40,0" fill="none" stroke="{INK}" stroke-width="3"/>')
    # przewód do gniazdka
    o.append(f'<path d="M 556,330 C 600,330 626,400 622,470 C 620,520 640,560 640,560" fill="none" stroke="{INK}" stroke-width="5"/>')
    # opiłki/pył na blacie
    o.append(f'<path d="M 400,366 l 6,0 M 418,364 l 4,0 M 386,365 l 5,0" stroke="#5d5a55" stroke-width="3" stroke-linecap="round"/>')
    return svg("".join(o), "Szlifierka stołowa przykręcona do stołu", 640, 600)


def pose_lean(mood):
    """Palacz oparty plecami o maszynę (maszyna z lewej, za plecami; gra go odbija, żeby patrzył w lewo).
    Jedna noga zgięta, stopa oparta o maszynę; ręka przy ustach (smoke) albo wyciągnięta w geście 'chodź' (ask)."""
    hip, rot = (192, 396), -7
    hr = -4 if mood == "smoke" else 4
    SB, SF = g.tf(hip, rot, (-18, -116)), g.tf(hip, rot, (34, -112))
    b = g.shadow(205, 80)
    # tylna ręka: dłoń na biodrze, łokieć do tyłu
    b += g.arm(SB, (SB[0] - 34, SB[1] + 52), (hip[0] - 18, hip[1] - 18), "fist")
    # noga zgięta, stopa płasko na maszynie za plecami
    b += g.leg((176, 410), (226, 470), (150, 488), 96)
    b += g.torso(hip, rot)
    b += g.leg((214, 410), (212, 482), (210, 548), 0)
    b += g.neck_collar(hip, rot)
    hc = g.head_on_neck(hip, rot, hr)
    b += head(hc, hr, mood, stubble=False)
    if mood == "smoke":
        # dłoń przy ustach (papieros w kąciku ust), dym
        a = math.radians(hr)
        mx, my = hc[0] + 40*math.cos(a) - 48*math.sin(a), hc[1] + 40*math.sin(a) + 48*math.cos(a)
        b += g.arm(SF, (SF[0] + 56, SF[1] + 62), (mx + 30, my + 26), "limp")
    else:
        # ręka wyciągnięta do przodu z paczką gestem "częstuj się"
        hand = (SF[0] + 120, SF[1] + 30)
        b += g.arm(SF, (SF[0] + 60, SF[1] + 46), hand, "open")
    return svg(b, "Palacz oparty o maszynę - " + ("pali" if mood == "smoke" else "jaramy?"))


def spray_can(p, ang):
    x, y = p
    return (f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f})">'
            f'<rect x="-15" y="-40" width="30" height="62" rx="6" fill="#d6312b" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="-15" y="-18" width="30" height="16" fill="#f2c230" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M -11,-40 C -10,-52 10,-52 11,-40 Z" fill="#cfd4da" stroke="{INK}" stroke-width="3.5"/>'
            f'<rect x="-5" y="-58" width="10" height="9" rx="2" fill="#fff" stroke="{INK}" stroke-width="3"/>'
            f'<rect x="4" y="-56" width="6" height="4" fill="{INK}"/>'
            f'<path d="M -9,10 L -9,-34" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/></g>')


def pose_spray(frame):
    """Rudy malarz na podeście: ręka w górze ze sprejem (dysza w prawo, na ścianę)."""
    hip, rot, hr = (192, 394), -4, -12 if frame == 0 else -6
    SB, SF = g.tf(hip, rot, (-18, -116)), g.tf(hip, rot, (34, -112))
    b = g.shadow(205, 80)
    b += g.arm(SB, (SB[0] - 10, SB[1] + 64), (SB[0] + 6, SB[1] + 126), "limp")
    b += body(hip, rot)
    b += head(g.head_on_neck(hip, rot, hr), hr, "focus", stubble=False, ginger=True)
    hand = (SF[0] + 96, SF[1] - 150) if frame == 0 else (SF[0] + 108, SF[1] - 118)
    elb = (SF[0] + 66, SF[1] - 46) if frame == 0 else (SF[0] + 78, SF[1] - 30)
    b += spray_can((hand[0] + 4, hand[1] - 4), 0)
    b += g.arm(SF, elb, hand, "fist")
    return svg(b, f"Rudy operator maluje sprejem ({frame + 1})")


if __name__ == "__main__":
    files = {
        "szlifierz1.svg": pose_grind(0),
        "szlifierz2.svg": pose_grind(1),
        "szlifierz_krzyczy.svg": pose_shout(),
        "palacz.svg": pose_lean("smoke"),
        "palacz_pyta.svg": pose_lean("ask"),
        "malarz1.svg": pose_spray(0),
        "malarz2.svg": pose_spray(1),
    }
    for name, s in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(s)
    with open(os.path.join(OUT, "..", "maszyny", "szlifierka.svg"), "w", encoding="utf-8") as f:
        f.write(grinder())
    print("zapisano:", ", ".join(files), "+ maszyny/szlifierka.svg")
