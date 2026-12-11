#!/usr/bin/env python3
"""Kierownik zmiany - wychyla się zza maszyny, której operator nie włączył.

Starszy facet w czerwonym sweterku, z dużym brzuchem, wielkim kartoflanym
czerwonym nosem i krótkimi siwymi włosami. Ta sama kreska co operator.
Dwie wersje: kierownik.svg (patrzy w prawo) i kierownik_lewo.svg (w lewo).
W grze wychyla się zza krawędzi maszyny; pivot wychylenia to stopy.

Uruchom:  python3 kierownik.py
"""
import os

import generuj as g

OUT = os.path.dirname(os.path.abspath(__file__))
INK, W = g.INK, g.W
SKIN = "#efb48e"
SKIN_DARK = "#d58c66"
SWEATER = "#c8322c"
SWEATER_D = "#9e231f"
SHIRT = "#f4f4f0"
TROUSERS = "#7c8088"
SHOE = "#5a3a24"
GREY_HAIR = "#c6c9cd"
GREY_HAIR_D = "#9a9ea3"
NOSE = "#d9534a"


def limb(points, color, width):
    return g.limb(points, color, width)


def pointing_hand(p, ang):
    x, y = p
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f})">'
        # wyprostowany palec wskazujący
        f'<path d="M 10,-6 L 44,-8" stroke="{INK}" stroke-width="{10 + 2*W - 4}" stroke-linecap="round"/>'
        f'<path d="M 10,-6 L 44,-8" stroke="{SKIN}" stroke-width="10" stroke-linecap="round"/>'
        # pięść
        f'<path d="M -6,-15 C 10,-20 24,-14 24,0 C 24,14 10,19 -6,15 C -14,10 -14,-10 -6,-15 Z" '
        f'fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        f'<path d="M 12,2 Q 16,8 12,12" fill="none" stroke="{INK}" stroke-width="2.5"/>'
        f'<path d="M 42,-12 l 0,-6" stroke="{INK}" stroke-width="2"/>'
        f'</g>')


def sleeve_arm(shoulder, elbow, hand, kind):
    s = limb([shoulder, elbow, hand], SWEATER, 30)
    # mankiet
    cuff = g.lerp(elbow, hand, 0.86)
    s += limb([g.lerp(elbow, hand, 0.78), cuff], SWEATER_D, 30)
    ang = g.angle(elbow, hand)
    s += pointing_hand(hand, ang) if kind == "point" else g.hand_svg(hand, ang, kind)
    return s


def shoe(x, y):
    return (f'<path d="M {x-24},{y+2} C {x-24},{y-14} {x+20},{y-16} {x+46},{y+4} C {x+56},{y+12} '
            f'{x+50},{y+22} {x+36},{y+22} L {x-20},{y+22} C {x-28},{y+22} {x-28},{y+10} {x-24},{y+2} Z" '
            f'fill="{SHOE}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
            f'<path d="M {x+6},{y-6} q 8,6 18,4" fill="none" stroke="#8a6040" stroke-width="3"/>')


def leg(hip, knee, ankle):
    s = limb([hip, knee, ankle], TROUSERS, 40) + shoe(*ankle)
    return g.npc_leg(s, [hip, knee, ankle], TROUSERS, [40] * 3, shoe(0, 0))


def torso(hip):
    x, y = hip
    return (
        f'<g transform="translate({x},{y})">'
        # sweter z wielkim brzuchem
        f'<path d="M -42,-140 C -16,-154 34,-154 56,-138 C 86,-108 112,-60 104,-18 '
        f'C 100,12 76,22 42,22 L -46,22 C -62,-14 -64,-100 -42,-140 Z" '
        f'fill="{SWEATER}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
        # ściągacz na dole
        f'<path d="M -48,2 L 92,2 C 96,10 96,18 90,24 L -46,24 Z" fill="{SWEATER_D}" '
        f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        + "".join(f'<path d="M {i},5 l 0,16" stroke="{INK}" stroke-width="1.8"/>' for i in range(-38, 90, 10))
        # oczka dzianiny
        + "".join(f'<path d="M {cx-4},{cy-3} l 4,5 l 4,-5" fill="none" stroke="{SWEATER_D}" stroke-width="2.2"/>'
                  for cx, cy in ((-20, -100), (10, -86), (40, -96), (-26, -50), (60, -60), (14, -40),
                                 (76, -30), (-10, -16), (40, -10)))
        # łata na łokciu? - plama z kawy na brzuchu
        + f'<path d="M 64,-42 c 8,-6 18,0 14,8 c -4,8 -16,6 -16,0 Z" fill="#7b3a22" opacity=".55"/>'
        # dekolt w serek z kołnierzykiem koszuli
        f'<path d="M -10,-146 L 14,-104 L 38,-146 Z" fill="{SHIRT}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        f'<path d="M -12,-148 L 2,-128 L 14,-140 Z M 40,-148 L 26,-128 L 14,-140 Z" fill="{SHIRT}" '
        f'stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/>'
        f'<path d="M -14,-148 L 14,-100 L 42,-148" fill="none" stroke="{SWEATER_D}" stroke-width="6"/>'
        f'<path d="M -14,-148 L 14,-100 L 42,-148" fill="none" stroke="{INK}" stroke-width="2.5"/>'
        # długopis w... sweterku? identyfikator!
        f'<rect x="56" y="-120" width="30" height="20" rx="2" fill="#fff" stroke="{INK}" stroke-width="3" '
        f'transform="rotate(14 70 -110)"/>'
        f'<path d="M 62,-112 l 14,4" stroke="#2f5fa8" stroke-width="3" transform="rotate(14 70 -110)"/>'
        f'</g>')


def head(center, rot, mood="angry"):
    x, y = center
    s = f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
    # siwe włosy z tyłu
    s += (f'<path d="M -50,-64 C -72,-56 -76,-20 -70,4 C -66,18 -58,22 -50,20 L -40,-40 Z" '
          f'fill="{GREY_HAIR}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>')
    # czaszka z obwisłymi policzkami
    s += (f'<path d="M -56,-50 C -50,-110 50,-114 62,-52 C 70,-20 74,14 68,42 '
          f'C 60,76 24,92 -8,88 C -44,82 -66,52 -66,6 C -66,-20 -62,-36 -56,-50 Z" '
          f'fill="{SKIN}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>')
    # podwójny podbródek
    s += (f'<path d="M -20,84 C -6,104 40,102 58,76" fill="{SKIN}" stroke="{INK}" '
          f'stroke-width="{W-1}" stroke-linecap="round"/>')
    # krótkie siwe włosy na czubku (jeżyk)
    s += (f'<path d="M -58,-36 C -64,-92 -8,-122 40,-104 C 58,-96 64,-82 64,-66 '
          f'C 40,-80 2,-86 -28,-74 C -42,-66 -50,-54 -52,-34 Z" fill="{GREY_HAIR}" '
          f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>')
    for hx in range(-46, 56, 9):
        s += f'<path d="M {hx},{-88 + abs(hx)*0.25:.1f} l 2,-8" stroke="{GREY_HAIR_D}" stroke-width="2.5" stroke-linecap="round"/>'
    # ucho
    s += (f'<ellipse cx="-54" cy="4" rx="14" ry="21" fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
          f'<path d="M -50,-8 C -58,-6 -58,12 -50,14" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    # zmarszczki na czole
    s += (f'<path d="M -10,-62 q 30,-10 62,0 M -4,-50 q 26,-8 52,0 M 4,-40 q 18,-5 36,0" fill="none" '
          f'stroke="{SKIN_DARK}" stroke-width="2.8" stroke-linecap="round"/>')
    if mood == "angry":
        # wściekłe oczka
        s += (f'<ellipse cx="18" cy="-14" rx="11" ry="11" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="46" cy="-12" rx="9" ry="10" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="23" cy="-11" r="4.5" fill="{INK}"/><circle cx="50" cy="-9" r="4" fill="{INK}"/>'
              f'<path d="M 4,-22 L 32,-14 L 32,-26 L 6,-30 Z M 36,-14 L 58,-22 L 58,-28 L 36,-24 Z" fill="{SKIN}"/>')
        # krzaczaste siwe brwi
        s += (f'<path d="M 0,-32 L 32,-18 M 36,-18 L 62,-32" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>'
              f'<path d="M 0,-32 L 32,-18 M 36,-18 L 62,-32" fill="none" stroke="{GREY_HAIR}" stroke-width="7" stroke-linecap="round"/>')
    else:
        # zadowolone oczka (łuki) i uniesione brwi
        s += (f'<path d="M 8,-12 Q 18,-24 30,-12 M 38,-10 Q 47,-21 56,-10" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
        s += (f'<path d="M 4,-36 Q 18,-46 32,-36 M 38,-36 Q 50,-44 62,-36" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>'
              f'<path d="M 4,-36 Q 18,-46 32,-36 M 38,-36 Q 50,-44 62,-36" fill="none" stroke="{GREY_HAIR}" stroke-width="7" stroke-linecap="round"/>')
    # wory i kurze łapki
    s += (f'<path d="M 6,2 Q 18,10 30,2 M 38,2 Q 46,9 56,2" fill="none" stroke="#8d6a86" stroke-width="3.5" stroke-linecap="round"/>'
          f'<path d="M -6,-18 l -9,-5 M -6,-10 l -10,0 M -6,-2 l -9,5" stroke="{SKIN_DARK}" stroke-width="2.6" stroke-linecap="round"/>')
    # czerwone policzki
    s += f'<ellipse cx="-6" cy="26" rx="16" ry="10" fill="{NOSE}" opacity=".4"/>'
    if mood == "angry":
        # rozdarta gęba
        s += (f'<path d="M 18,50 C 28,40 58,40 68,52 C 66,72 54,82 40,82 C 26,82 16,70 18,50 Z" '
              f'fill="#5a1717" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 24,47 L 62,47 L 61,54 L 25,55 Z" fill="#f3eccf" stroke="{INK}" stroke-width="2"/>'
              f'<path d="M 28,76 C 34,66 50,66 56,76 C 48,82 36,82 28,76 Z" fill="#d45a5a"/>'
              f'<path d="M 12,46 q -6,14 4,26" fill="none" stroke="{SKIN_DARK}" stroke-width="2.6" stroke-linecap="round"/>')
    else:
        # szeroki uśmiech
        s += (f'<path d="M 14,50 C 30,58 56,58 70,46 C 66,70 52,80 40,80 C 26,80 16,68 14,50 Z" '
              f'fill="#5a1717" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 20,53 C 34,59 54,59 66,50 L 64,57 C 52,63 34,63 22,59 Z" fill="#f3eccf" stroke="{INK}" stroke-width="2"/>'
              f'<path d="M 10,44 q -6,4 -4,10 M 72,40 q 6,2 6,8" fill="none" stroke="{SKIN_DARK}" stroke-width="2.6" stroke-linecap="round"/>')
    # wielki kartoflany czerwony nochal
    s += (f'<path d="M 44,-16 C 54,-30 98,-26 106,0 C 114,28 98,46 76,46 '
          f'C 58,48 42,40 38,24 C 34,8 36,-6 44,-16 Z" fill="{NOSE}" stroke="{INK}" '
          f'stroke-width="{W}" stroke-linejoin="round"/>'
          f'<ellipse cx="80" cy="-4" rx="8" ry="5" fill="#fff" opacity=".7"/>'
          f'<path d="M 58,34 q 8,5 16,0" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
          f'<path d="M 56,6 l 6,4 l 4,-3 M 86,22 l 6,2 l 3,-3 M 70,30 l 5,-2" fill="none" stroke="#9e2a24" stroke-width="1.8"/>'
          f'<circle cx="64" cy="14" r="1.6" fill="#9e2a24"/><circle cx="92" cy="8" r="1.6" fill="#9e2a24"/>')
    return s + "</g>"


def kierownik():
    hip = (190, 396)
    SB, SF = (166, 268), (226, 264)
    b = ""
    # ręka z tyłu - pięść podniesiona
    b += sleeve_arm(SB, (124, 222), (112, 140), "fist")
    b += leg((176, 414), (172, 498), (170, 568))
    b += leg((214, 414), (224, 498), (228, 568))
    b += torso(hip)
    # szyja i kołnierzyk
    b += (f'<path d="M 176,258 L 214,258 L 216,236 L 172,236 Z" fill="{SKIN}" stroke="{INK}" '
          f'stroke-width="{W}" stroke-linejoin="round"/>')
    b += head((206, 172), 6)
    # ręka z przodu - wskazuje palcem
    b += sleeve_arm(SF, (286, 304), (338, 290), "point")
    return b


def kierownik_dobry():
    """Zadowolony kierownik: jedna ręka wyciągnięta (wręcza medal / klepie), druga na brzuchu."""
    hip = (190, 396)
    SB, SF = (166, 268), (226, 264)
    b = sleeve_arm(SB, (150, 330), (204, 352), "limp")
    b += leg((176, 414), (172, 498), (170, 568))
    b += leg((214, 414), (224, 498), (228, 568))
    b += torso(hip)
    b += (f'<path d="M 176,258 L 214,258 L 216,236 L 172,236 Z" fill="{SKIN}" stroke="{INK}" '
          f'stroke-width="{W}" stroke-linejoin="round"/>')
    b += head((206, 172), 2, "happy")
    b += sleeve_arm(SF, (290, 306), (352, 288), "open")
    return b


def svg(body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 600" width="440" height="600">'
            f'<title>{title}</title>{body}</svg>\n')


if __name__ == "__main__":
    b = kierownik()
    files = {
        "kierownik.svg": svg(b, "Kierownik (patrzy w prawo)"),
        # lustrzane odbicie: patrzy w lewo, pivot stóp ~ (235, 590)
        "kierownik_lewo.svg": svg(f'<g transform="translate(440,0) scale(-1,1)">{b}</g>', "Kierownik (patrzy w lewo)"),
    }
    files["kierownik_dobry.svg"] = svg(kierownik_dobry(), "Kierownik zadowolony (patrzy w prawo, dłoń ok. 352,288)")
    for name, content in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(content)
        print("zapisano", name)
