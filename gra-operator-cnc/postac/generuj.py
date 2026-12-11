#!/usr/bin/env python3
"""Generator ilustracji operatora CNC (szlifierz-polerownik szkła optycznego).

Styl: prosta, celowo "toporna" kreska w duchu polskiej animacji flashowej
(Blok Ekipa / Kapitan Bomba): grube czarne kontury, płaskie kolory bez
cieniowania, wielka głowa, kartoflany czerwony nos, zarost z kropek,
kończyny jak wycinanki (cut-out). Postać zawsze zwrócona w prawo.

Uruchom:  python3 generuj.py   -> stoi.svg, biegnie.svg, skacze.svg
"""
import math
import os

OUT = os.path.dirname(os.path.abspath(__file__))

INK = "#1b1714"        # kontur
SKIN = "#f0b98f"       # skóra
SKIN_DARK = "#d9946a"  # zmarszczki / knykcie
NOSE = "#e2675a"       # czerwony nochal
SHIRT = "#f7f6f0"      # biały t-shirt
STAIN = "#d9cc9c"      # plamy (pot, chłodziwo, poler)
PANTS = "#eceef2"      # białe spodnie robocze
SLIPPER = "#fefefe"    # białe klapki (unikalny odcień - gra przemalowuje klapki z szafki)
SOLE = "#c9ced6"
HAIR = "#3e3127"
STUBBLE = "#5b4a3c"
BAGS = "#8d6a86"
W = 6                  # grubość konturu
FEMALE = False         # operatorka (blond kucyk, bez zarostu)
MUSTACHE = False       # wąsy (kolega z drugiej zmiany)
FHAIR = "#e6c35c"      # blond
FHAIR_D = "#b8902e"


def pts(points):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in points)


MARK = False           # True: npc_rig.py wycina nogi i tylną rękę postaci pobocznych (znaczniki w komentarzach)
SHADE = True           # cieniowanie (cień i blask jako półprzezroczysta czerń/biel - działa z każdym kolorem z szafki)
_CID = [0]


def cid():
    _CID[0] += 1
    return f"c{_CID[0]}"


def _norm(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy) or 1.0
    return (-dy / l, dx / l)


def _capsules(points, widths, fill):
    """Kończyna ze zwężaniem: kółka w stawach + trapezy między nimi (jedna ścieżka, bez obrysu)."""
    d = ""
    for (a, wa), (b, wb) in zip(zip(points, widths), zip(points[1:], widths[1:])):
        n = _norm(a, b)
        q = [(a[0] + n[0]*wa/2, a[1] + n[1]*wa/2), (b[0] + n[0]*wb/2, b[1] + n[1]*wb/2),
             (b[0] - n[0]*wb/2, b[1] - n[1]*wb/2), (a[0] - n[0]*wa/2, a[1] - n[1]*wa/2)]
        d += "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in q) + " Z "
    for (x, y), w in zip(points, widths):
        r = w / 2
        d += f"M {x - r:.1f},{y:.1f} a {r:.1f},{r:.1f} 0 1,0 {2*r:.1f},0 a {r:.1f},{r:.1f} 0 1,0 {-2*r:.1f},0 Z "
    return f'<path d="{d.strip()}" fill="{fill}" fill-rule="nonzero"/>'


def _side_line(points, widths, k, sign):
    """Linia równoległa do kończyny po stronie cienia (sign=1) albo światła (sign=-1)."""
    out = []
    for i, (p, w) in enumerate(zip(points, widths)):
        ns = []
        if i > 0:
            ns.append(_norm(points[i - 1], p))
        if i < len(points) - 1:
            ns.append(_norm(p, points[i + 1]))
        nx, ny = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
        l = math.hypot(nx, ny) or 1.0
        nx, ny = nx / l, ny / l
        # światło z prawej-góry (lampy hali): cień po stronie lewo-dół
        if nx * -0.45 + ny * 1.0 < 0:
            nx, ny = -nx, -ny
        out.append((p[0] + sign * nx * w * k, p[1] + sign * ny * w * k))
    return out


def limb(points, color, width, outline=W, widths=None):
    """Kończyna-wycinanka: obrys + kolor, zwężana (widths) i z cieniem po jednej stronie."""
    if widths is None and not SHADE:
        d = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in points)
        return (
            f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{width + 2 * outline}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>'
        )
    ws = list(widths) if widths else [width] * len(points)
    s = _capsules(points, [w + 2 * outline for w in ws], INK) + _capsules(points, ws, color)
    if SHADE and min(ws) >= 12:
        sh = _side_line(points, ws, 0.27, 1)
        hl = _side_line(points, ws, 0.27, -1)
        d1 = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in sh)
        d2 = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in hl)
        s += (f'<path d="{d1}" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="{min(ws)*0.38:.1f}" '
              f'stroke-linecap="round" stroke-linejoin="round"/>'
              f'<path d="{d2}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="{min(ws)*0.12:.1f}" '
              f'stroke-linecap="round" stroke-linejoin="round"/>')
    return s


def npc_leg(s, pts, color, ws, shoe0, crease=False):
    """Noga postaci pobocznej. s: gotowy SVG nogi (bez zmian, gdy MARK wyłączone), shoe0: but w punkcie (0,0) = kostka."""
    if not MARK:
        return s
    import json
    spec = json.dumps({"pts": [list(p) for p in pts], "col": color, "ws": list(ws), "crease": crease})
    return f"<!--noga {spec}-->{s}<!--but-->{shoe0}<!--/noga-->"


def npc_back(s, sh):
    """Tylna ręka postaci pobocznej (kołysze się przy chodzie wokół barku sh)."""
    return f'<!--tyl {{"sh": [{sh[0]}, {sh[1]}]}}-->{s}<!--/tyl-->' if MARK else s


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def angle(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


# ---------------------------------------------------------------- ręce

def arm(shoulder, elbow, hand, hand_kind):
    s = limb([shoulder, elbow, hand], SKIN, 20, widths=(23, 20, 15))
    # owłosienie przedramienia - kilka kresek
    for t in (0.35, 0.55, 0.75):
        p = lerp(elbow, hand, t)
        a = math.radians(angle(elbow, hand) + 90)
        s += (f'<path d="M {p[0]:.1f},{p[1]:.1f} l {4*math.cos(a):.1f},{4*math.sin(a):.1f}" '
              f'stroke="{INK}" stroke-width="1.6" stroke-linecap="round"/>')
    # rękaw t-shirtu
    sleeve_end = lerp(shoulder, elbow, 0.55)
    # długi rękaw bluzy (ukryty; gra odsłania go, gdy operator założy bluzę)
    s += f'<g opacity="0" data-bluza="1">' + limb([shoulder, elbow, lerp(elbow, hand, 0.8)], "#2c3b6a", 30, widths=(31, 28, 24)) + '</g>'
    s += limb([shoulder, sleeve_end], SHIRT, 32)
    s += hand_svg(hand, angle(elbow, hand), hand_kind)
    return s


def hand_svg(p, ang, kind):
    x, y = p
    g = f'<g transform="translate({x:.1f},{y:.1f}) rotate({ang:.1f})">'
    if kind == "fist":
        g += (f'<path d="M -6,-15 C 10,-20 24,-14 24,0 C 24,14 10,19 -6,15 C -14,10 -14,-10 -6,-15 Z" '
              f'fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 12,-12 Q 16,-4 12,0 M 12,0 Q 16,7 12,12" fill="none" stroke="{INK}" stroke-width="2.5"/>'
              f'<path d="M 0,-14 C 6,-8 8,-2 4,4" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>')
    elif kind == "open":
        # rozczapierzona dłoń (palce w kierunku przedramienia)
        g += (f'<g stroke-linecap="round">'
              + "".join(
                  f'<path d="M 8,0 L {8+30*math.cos(math.radians(a)):.1f},{30*math.sin(math.radians(a)):.1f}" '
                  f'stroke="{INK}" stroke-width="{8+2*W-5}"/>'
                  for a in (-38, -13, 12, 36))
              + f'<path d="M 4,6 L 14,30" stroke="{INK}" stroke-width="{8+2*W-5}"/>'
              + "".join(
                  f'<path d="M 8,0 L {8+30*math.cos(math.radians(a)):.1f},{30*math.sin(math.radians(a)):.1f}" '
                  f'stroke="{SKIN}" stroke-width="8"/>'
                  for a in (-38, -13, 12, 36))
              + f'<path d="M 4,6 L 14,30" stroke="{SKIN}" stroke-width="8"/>'
              f'</g>'
              f'<ellipse cx="6" cy="0" rx="13" ry="14" fill="{SKIN}"/>'
              f'<path d="M -6,-12 C 6,-18 16,-10 14,-4" fill="none" stroke="{INK}" stroke-width="2"/>')
    else:  # luźno zwisająca "łapa"
        g += (f'<path d="M -4,-13 C 14,-16 30,-10 32,2 C 33,12 22,16 8,15 C -4,14 -10,8 -8,-4 Z" '
              f'fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 30,-2 L 16,-1 M 31,6 L 17,6" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
              f'<path d="M 6,-12 C 14,-24 22,-20 18,-10" fill="{SKIN}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    return g + "</g>"


# ---------------------------------------------------------------- nogi

def leg(hip, knee, ankle, foot_rot):
    s = limb([hip, knee, ankle], PANTS, 38, widths=(42, 35, 30))
    # zagniecenie na kolanie
    a = math.radians(angle(hip, knee) + 90)
    s += (f'<path d="M {knee[0]-9*math.cos(a):.1f},{knee[1]-9*math.sin(a):.1f} '
          f'q 4,4 9,2" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>')
    s += slipper(ankle, foot_rot)
    return s


def slipper(p, rot):
    x, y = p
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
        # podeszwa klapka
        f'<path d="M -22,14 C -24,22 -14,26 0,26 L 44,26 C 58,26 62,14 50,10 L -16,10 Z" '
        f'fill="{SOLE}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        # bosa stopa
        f'<path d="M -18,-6 C -20,6 -18,14 -10,15 L 46,15 C 56,15 56,4 46,0 C 30,-4 14,-6 8,-14 Z" '
        f'fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        # paluchy
        f'<path d="M 40,2 q 4,6 2,12 M 34,1 q 3,6 1,13 M 28,0 q 3,7 1,14" fill="none" '
        f'stroke="{INK}" stroke-width="2.2" stroke-linecap="round"/>'
        # pasek klapka (biały, z plamą)
        f'<path d="M 0,-9 C 12,-8 22,-4 26,2 L 26,16 L -4,16 Z" '
        f'fill="{SLIPPER}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
        f'<ellipse cx="10" cy="8" rx="5" ry="3" fill="{STAIN}" opacity=".8"/>'
        f'</g>'
        # nogawka ląduje na kostce - mankiet
        + f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="5" ry="5" fill="none"/>'
    )


# ---------------------------------------------------------------- tułów

SHIRT_D = ("M -34,-128 C -12,-140 30,-140 48,-124 C 66,-98 84,-60 78,-24 "
           "C 74,2 56,10 32,10 L -36,10 C -48,-18 -52,-92 -34,-128 Z")
SKULL_D = ("M -56,-56 C -48,-112 46,-116 60,-56 C 68,-26 70,8 64,34 "
           "C 56,66 20,80 -10,74 C -42,68 -62,42 -64,2 C -64,-24 -62,-40 -56,-56 Z")


def torso_shade():
    if not SHADE:
        return ""
    c = cid()
    return (f'<clipPath id="{c}"><path d="{SHIRT_D}"/></clipPath><g clip-path="url(#{c})">'
            # plecy i dół brzucha w cieniu, pierś w świetle
            f'<path d="M -60,-140 C -30,-120 -30,-20 -14,14 L -60,14 Z" fill="#000" opacity=".11"/>'
            f'<path d="M -40,14 C 0,-6 50,-8 90,-30 L 90,14 Z" fill="#000" opacity=".10"/>'
            f'<ellipse cx="44" cy="-98" rx="22" ry="11" transform="rotate(32 44 -98)" fill="#fff" opacity=".45"/>'
            f'<path d="M 58,-112 C 72,-90 82,-62 78,-36" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>'
            f'</g>')


def torso(hip, rot):
    x, y = hip
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
        # pas spodni
        f'<path d="M -40,-8 L 56,-8 L 54,26 L -42,26 Z" fill="{PANTS}" stroke="{INK}" '
        f'stroke-width="{W}" stroke-linejoin="round"/>'
        f'<path d="M 30,-6 L 30,20" stroke="{INK}" stroke-width="2.5"/>'
        # t-shirt z brzuszkiem do przodu
        f'<path d="{SHIRT_D}" '
        f'fill="{SHIRT}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
        + torso_shade() +
        # plamy
        f'<path d="M 46,-60 c 10,-4 20,4 16,14 c -4,10 -18,8 -20,0 c -4,-6 -2,-12 4,-14 Z" fill="{STAIN}"/>'
        f'<path d="M -20,-40 c 6,-6 16,-2 14,6 c -2,8 -14,8 -16,2 Z" fill="{STAIN}"/>'
        f'<path d="M 10,-18 c 8,-2 22,0 26,8 c -8,6 -24,6 -28,-2 Z" fill="{STAIN}"/>'
        f'<path d="M 20,-104 c 6,-2 12,2 10,8 c -4,4 -12,2 -10,-8 Z" fill="{STAIN}" opacity=".8"/>'
        # dziura w koszulce
        f'<ellipse cx="-18" cy="-86" rx="4" ry="3" fill="{SKIN}" stroke="{INK}" stroke-width="2"/>'
        # fałdy na brzuchu
        f'<path d="M 30,-38 q 18,-2 34,-12 M 26,-8 q 22,0 44,-8" fill="none" stroke="{INK}" '
        f'stroke-width="2.6" stroke-linecap="round"/>'
        # pępek prześwituje + zakładka koszulki
        f'<path d="M -36,10 L 32,10" stroke="{INK}" stroke-width="{W}"/>'
        f'</g>'
    )


def neck_collar(hip, rot):
    x, y = hip
    return (
        f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
        f'<path d="M -6,-150 L 30,-150 L 32,-128 L -8,-128 Z" fill="{SKIN}" stroke="{INK}" '
        f'stroke-width="{W}" stroke-linejoin="round"/>'
        # dekolt
        f'<path d="M -14,-132 C -6,-116 26,-114 36,-130" fill="{SKIN}" stroke="{INK}" '
        f'stroke-width="{W}" stroke-linejoin="round"/>'
        f'<path d="M -12,-131 C -4,-120 24,-118 34,-129" fill="none" stroke="{STAIN}" stroke-width="2"/>'
        f'</g>'
    )


# ---------------------------------------------------------------- głowa

def stubble_dots():
    import random
    r = random.Random(7)
    out = []
    for _ in range(50):
        x = r.uniform(-40, 60)
        y = r.uniform(22, 70)
        # tylko w obrębie żuchwy (z grubsza)
        if y > 68 - abs(x - 12) * 0.35 or (x > 44 and y < 28) or (40 < x < 74 and y < 30):
            continue
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.3" fill="{INK}"/>')
    return "".join(out)


def head(center, rot, mood):
    x, y = center
    chill = mood == "chill"          # znudzona mina bez peta w ustach (papieros jest w dłoni)
    if chill:
        mood = "bored"
    s = f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.1f})">'
    if FEMALE:
        # kucyk z tyłu, z gumką
        s += (f'<path d="M -46,-52 C -96,-46 -112,10 -96,62 C -90,80 -76,84 -74,70 C -86,30 -78,-6 -48,-20 Z" '
              f'fill="{FHAIR}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M -88,0 C -92,24 -90,44 -84,62 M -78,-14 C -86,10 -84,34 -80,52" fill="none" stroke="{FHAIR_D}" stroke-width="3"/>'
              f'<ellipse cx="-56" cy="-38" rx="9" ry="13" fill="#e1302b" stroke="{INK}" stroke-width="4" transform="rotate(-30 -56 -38)"/>')
    # włosy z tyłu głowy (pod czaszką)
    if not FEMALE:
        s += (f'<path d="M -50,-62 C -70,-60 -76,-36 -70,-24 C -80,-18 -76,0 -66,4 '
          f'C -72,14 -64,28 -52,26 L -40,-40 Z" fill="{HAIR}" stroke="{INK}" '
          f'stroke-width="{W-1}" stroke-linejoin="round"/>')
    # czaszka - jajowata, duża
    s += (f'<path d="{SKULL_D}" '
          f'fill="{SKIN}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>')
    if SHADE:
        c = cid()
        s += (f'<clipPath id="{c}"><path d="{SKULL_D}"/></clipPath><g clip-path="url(#{c})">'
              f'<path d="M -70,-70 C -40,-40 -40,40 0,80 L -70,80 Z" fill="#000" opacity=".10"/>'
              f'<path d="M -64,60 C -20,56 30,58 70,40 L 70,90 L -64,90 Z" fill="#000" opacity=".08"/>'
              f'<ellipse cx="18" cy="-92" rx="26" ry="9" transform="rotate(-8 18 -92)" fill="#fff" opacity=".42"/>'
              f'</g>')
    # zarost - cień + kropki
    if not FEMALE:
      s += (f'<path d="M -46,18 C -20,32 26,30 66,14 L 64,34 C 56,66 20,80 -10,74 '
          f'C -36,68 -52,46 -46,18 Z" fill="{STUBBLE}" opacity=".22"/>')
      s += stubble_dots()
    # ucho
    s += (f'<ellipse cx="-50" cy="2" rx="13" ry="19" fill="{SKIN}" stroke="{INK}" stroke-width="{W-1}"/>'
          f'<path d="M -46,-8 C -54,-6 -54,10 -46,12" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    if FEMALE:
        s += (f'<path d="M -62,-20 C -70,-100 22,-130 64,-66 C 68,-58 68,-50 66,-44 C 46,-70 10,-74 -20,-66 '
              f'C -38,-58 -52,-44 -56,-10 Z" fill="{FHAIR}" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M -30,-96 C -10,-84 20,-80 50,-74 M -40,-80 C -30,-70 -10,-64 10,-64" fill="none" stroke="{FHAIR_D}" stroke-width="3" stroke-linecap="round"/>'
              f'<circle cx="-50" cy="26" r="6" fill="#f2c230" stroke="{INK}" stroke-width="3"/>')
    # rzadkie włosy na czubku (zaczesanie "na pożyczkę")
    if not FEMALE:
      s += (f'<path d="M -40,-80 C -20,-104 10,-104 22,-94 M -34,-88 C -16,-108 0,-112 14,-108 '
          f'M -44,-70 C -40,-90 -30,-96 -22,-98" fill="none" stroke="{HAIR}" stroke-width="5" '
          f'stroke-linecap="round"/>')
      s += (f'<path d="M -30,-104 C -26,-114 -18,-112 -14,-118 M 0,-110 C 6,-118 14,-114 16,-122" '
          f'fill="none" stroke="{HAIR}" stroke-width="3" stroke-linecap="round"/>')
    # plamy na łysinie
    if not FEMALE:
      s += (f'<ellipse cx="4" cy="-86" rx="7" ry="4" fill="{SKIN_DARK}" opacity=".55"/>'
          f'<ellipse cx="22" cy="-76" rx="4" ry="3" fill="{SKIN_DARK}" opacity=".55"/>')

    # ---- oczy
    if mood == "scared":
        s += (f'<ellipse cx="16" cy="-24" rx="15" ry="18" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="46" cy="-22" rx="13" ry="17" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<circle cx="20" cy="-24" r="3.5" fill="{INK}"/><circle cx="50" cy="-22" r="3.5" fill="{INK}"/>'
              # brwi wysoko
              f'<path d="M 0,-54 Q 14,-64 28,-56 M 36,-56 Q 48,-64 60,-54" fill="none" stroke="{HAIR}" '
              f'stroke-width="6" stroke-linecap="round"/>'
              # zmarszczki na czole
              f'<path d="M -6,-70 q 26,-8 56,0 M 2,-80 q 20,-6 40,0" fill="none" stroke="{SKIN_DARK}" '
              f'stroke-width="2.5" stroke-linecap="round"/>')
    elif mood == "bliss":
        # oczy zamknięte z rozkoszy, brwi uniesione
        s += (f'<path d="M 5,-16 Q 16,-8 28,-16 M 35,-14 Q 45,-7 55,-14" fill="none" stroke="{INK}" '
              f'stroke-width="4.5" stroke-linecap="round"/>'
              f'<path d="M 3,-40 Q 14,-48 28,-42 M 36,-42 Q 46,-48 58,-40" fill="none" stroke="{HAIR}" '
              f'stroke-width="5" stroke-linecap="round"/>')
    else:
        s += (f'<ellipse cx="16" cy="-18" rx="12" ry="13" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>'
              f'<ellipse cx="44" cy="-16" rx="10" ry="12" fill="#fff" stroke="{INK}" stroke-width="{W-1}"/>')
        if mood == "bored":
            s += (f'<circle cx="21" cy="-13" r="4" fill="{INK}"/><circle cx="48" cy="-11" r="4" fill="{INK}"/>'
                  # ciężkie, opadnięte powieki
                  f'<path d="M 3,-18 C 4,-34 28,-34 29,-18 Z" fill="{SKIN}" stroke="{INK}" '
                  f'stroke-width="{W-1}" stroke-linejoin="round"/>'
                  f'<path d="M 33,-15 C 34,-30 54,-30 55,-15 Z" fill="{SKIN}" stroke="{INK}" '
                  f'stroke-width="{W-1}" stroke-linejoin="round"/>'
                  f'<path d="M 2,-42 Q 14,-46 28,-38 M 36,-38 Q 46,-44 58,-36" fill="none" stroke="{HAIR}" '
                  f'stroke-width="5" stroke-linecap="round"/>')
        else:  # angry
            s += (f'<circle cx="22" cy="-15" r="4.5" fill="{INK}"/><circle cx="48" cy="-13" r="4.5" fill="{INK}"/>'
                  f'<path d="M 2,-28 L 30,-20 L 30,-30 L 4,-36 Z M 34,-20 L 58,-30 L 58,-36 L 34,-28 Z" '
                  f'fill="{SKIN}"/>'
                  f'<path d="M 0,-36 L 30,-22 M 34,-22 L 60,-36" fill="none" stroke="{HAIR}" '
                  f'stroke-width="7" stroke-linecap="round"/>'
                  # zmarszczka między brwiami
                  f'<path d="M 31,-34 l 1,-10" stroke="{SKIN_DARK}" stroke-width="2.5" stroke-linecap="round"/>')
    # bruzda nosowo-wargowa i kurze łapki
    s += (f'<path d="M 42,30 Q 34,42 40,56 M -6,-22 l -8,-4 M -6,-14 l -9,0 M -6,-6 l -8,4" fill="none" '
          f'stroke="{SKIN_DARK}" stroke-width="2.6" stroke-linecap="round"/>')
    if FEMALE:   # rzęsy
        s += (f'<path d="M 4,-30 l -6,-6 M 10,-33 l -3,-7 M 34,-28 l -5,-6 M 40,-30 l -2,-7" stroke="{INK}" '
              f'stroke-width="2.6" stroke-linecap="round"/>')
    # wory pod oczami
    s += (f'<path d="M 4,-2 Q 16,8 28,-2 M 36,0 Q 46,8 54,0" fill="none" stroke="{BAGS}" '
          f'stroke-width="3.5" stroke-linecap="round" opacity=".85"/>')

    # ---- usta
    if mood == "bored":
        s += (f'<path d="M 14,46 C 24,40 40,40 52,46" fill="none" stroke="{INK}" stroke-width="4" '
              f'stroke-linecap="round"/>'
              f'<path d="M 18,52 q 10,4 22,1" fill="none" stroke="{SKIN_DARK}" stroke-width="2.5" '
              f'stroke-linecap="round"/>')
        # pet w kąciku ust (operatorka bez peta - pali tylko na przerwie)
        if not FEMALE and not chill:
          s += (f'<g transform="translate(48,44) rotate(14)">'
              f'<rect x="0" y="-3.5" width="26" height="7" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="0" y="-3.5" width="8" height="7" fill="#d98b3a" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="24" y="-3.5" width="4" height="7" fill="#e05a2a" stroke="{INK}" stroke-width="2.5"/>'
              f'</g>'
              f'<path d="M 82,40 c -6,-8 6,-12 0,-20 c -6,-8 6,-12 0,-20" fill="none" stroke="#9aa0a6" '
              f'stroke-width="3" stroke-linecap="round" opacity=".8"/>')
    elif mood == "angry":
        s += (f'<path d="M 8,40 C 20,30 50,30 60,40 C 58,58 46,66 32,66 C 18,66 8,56 8,40 Z" '
              f'fill="#5a1717" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              # krzywe zęby z dziurą
              f'<path d="M 14,38 L 22,35 L 22,44 L 14,44 Z M 30,34 L 38,34 L 38,44 L 30,44 Z '
              f'M 44,35 L 52,37 L 51,45 L 44,44 Z" fill="#f3eccf" stroke="{INK}" stroke-width="2"/>'
              f'<path d="M 24,62 C 30,54 42,54 46,62" fill="#d45a5a"/>')
    elif mood == "bliss":
        # usta w dzióbek - zaciąga się / pije
        s += (f'<ellipse cx="40" cy="48" rx="9" ry="8" fill="#5a1717" stroke="{INK}" stroke-width="4"/>'
              f'<path d="M 22,56 q 16,8 34,0" fill="none" stroke="{SKIN_DARK}" stroke-width="2.5" stroke-linecap="round"/>')
    else:  # scared
        s += (f'<path d="M 14,36 C 22,26 48,26 54,38 C 58,58 50,74 34,74 C 18,74 10,58 14,36 Z" '
              f'fill="#5a1717" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<path d="M 22,34 L 46,33 L 45,40 L 23,41 Z" fill="#f3eccf" stroke="{INK}" stroke-width="2"/>'
              f'<path d="M 20,68 C 26,56 44,56 48,68 C 42,74 26,74 20,68 Z" fill="#d45a5a"/>')

    if FEMALE and mood == "bored":   # szminka
        s += f'<path d="M 14,46 C 24,40 40,40 52,46" fill="none" stroke="#c8322c" stroke-width="5" stroke-linecap="round"/>'
    if FEMALE:
        s += (f'<path d="M 50,-6 C 58,-14 76,-8 78,6 C 80,20 70,26 60,24 C 50,22 46,10 50,-6 Z" fill="#f0a08a" '
              f'stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<ellipse cx="0" cy="20" rx="12" ry="7" fill="#e2675a" opacity=".35"/>')
        return s + "</g>"
    # ---- nos: wielki, czerwony kartofel (rysowany na końcu, wystaje za twarz)
    s += (f'<path d="M 48,-10 C 56,-20 86,-16 92,4 C 98,24 88,36 72,36 '
          f'C 60,38 48,32 44,22 C 40,12 42,-2 48,-10 Z" fill="{NOSE}" stroke="{INK}" '
          f'stroke-width="{W}" stroke-linejoin="round"/>'
          f'<ellipse cx="72" cy="2" rx="6" ry="4" fill="#fff" opacity=".7"/>'
          f'<path d="M 58,24 q 6,4 12,0" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
          # popękane naczynka
          f'<path d="M 60,8 l 5,3 l 3,-2 M 76,18 l 4,2" fill="none" stroke="#a8322b" stroke-width="1.6"/>')
    # rumieniec na policzku
    s += f'<ellipse cx="0" cy="20" rx="12" ry="7" fill="{NOSE}" opacity=".35"/>'
    if MUSTACHE:   # sumiaste wąsy pod nochalem
        s += (f'<path d="M 6,40 C 14,26 44,24 60,34 C 70,28 84,30 90,40 C 80,52 66,46 58,42 C 46,50 18,54 6,40 Z" fill="{HAIR}" '
              f'stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    return s + "</g>"


# ---------------------------------------------------------------- efekty

def speed_lines():
    lines = [(40, 250, 110), (20, 300, 120), (50, 360, 90), (10, 420, 110), (60, 470, 70)]
    return "".join(
        f'<path d="M {x},{y} l {l},0" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
        for x, y, l in lines)


def jump_ticks():
    return (f'<path d="M 150,560 l -10,26 M 175,566 l -6,24 M 250,566 l -6,24 M 275,560 l -10,26" '
            f'stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')


def shadow(cx, rx):
    return f'<ellipse cx="{cx}" cy="592" rx="{rx}" ry="9" fill="#000" opacity=".12"/>'


def tf(hip, rot, p):
    a = math.radians(rot)
    return (hip[0] + p[0]*math.cos(a) - p[1]*math.sin(a), hip[1] + p[0]*math.sin(a) + p[1]*math.cos(a))


def head_on_neck(hip, rot, head_rot):
    nx, ny = tf(hip, rot, (12, -146))
    a = math.radians(head_rot)
    # punkt (0,62) w układzie głowy ma leżeć na szczycie szyi
    return (nx + 62*math.sin(a), ny - 62*math.cos(a))


# ---------------------------------------------------------------- pozy

def svg(body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 610" width="420" height="610">'
            f'<title>{title}</title>{body}</svg>\n')


def pose_treat(kind):
    """Przerwa: 'pali' (papieros przy ustach) albo 'pije' (kubek kawy)."""
    hip, rot = (190, 392), 2
    hr = 6 if kind == "pali" else -10          # przy kawie odchyla głowę do tyłu
    SB, SF = tf(hip, rot, (-18, -116)), tf(hip, rot, (34, -112))
    hc = head_on_neck(hip, rot, hr)
    b = shadow(205, 80)
    b += arm(SB, (SB[0]-4, SB[1]+66), (SB[0]+2, SB[1]+128), "limp")
    b += leg((178, 410), (174, 482), (172, 548), 0)
    b += torso(hip, rot)
    b += leg((214, 410), (220, 482), (222, 548), 0)
    b += neck_collar(hip, rot)
    b += head(hc, hr, "bliss")
    a = math.radians(hr)
    mx, my = hc[0] + 40*math.cos(a) - 48*math.sin(a), hc[1] + 40*math.sin(a) + 48*math.cos(a)   # usta
    if kind == "pali":
        hand = (mx + 34, my + 22)
        b += arm(SF, (SF[0]+58, SF[1]+70), hand, "limp")
        # papieros między palcami, filtr w ustach
        b += (f'<g transform="translate({mx:.1f},{my:.1f}) rotate(-12)">'
              f'<rect x="-2" y="-4" width="46" height="8" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="-2" y="-4" width="13" height="8" fill="#d98b3a" stroke="{INK}" stroke-width="2.5"/>'
              f'<rect x="40" y="-4" width="6" height="8" fill="#ff5a1f" stroke="{INK}" stroke-width="2.5"/>'
              f'<circle cx="48" cy="0" r="3" fill="#ffd34d"/></g>'
              f'<path d="M {mx+52:.1f},{my-14:.1f} c -8,-10 8,-14 0,-24 c -8,-10 8,-14 0,-24" fill="none" '
              f'stroke="#9aa0a6" stroke-width="3.5" stroke-linecap="round"/>')
    else:
        hand = (mx + 30, my + 28)
        b += arm(SF, (SF[0]+60, SF[1]+64), hand, "limp")
        # papierowy kubek przy ustach
        b += (f'<g transform="translate({mx+6:.1f},{my+2:.1f}) rotate(-28)">'
              f'<path d="M 0,-22 L 40,-22 L 35,28 L 5,28 Z" fill="#fffffd" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
              f'<rect x="-3" y="-30" width="46" height="10" rx="3" fill="#6b4a33" stroke="{INK}" stroke-width="4"/>'
              f'<rect x="3" y="-6" width="34" height="16" fill="#c9a074" stroke="{INK}" stroke-width="3"/>'
              f'</g>')
    return svg(b, "Operator CNC - " + kind)


def pose_run():
    hip, rot, hr = (196, 396), 16, 16
    SB, SF = tf(hip, rot, (-14, -114)), tf(hip, rot, (30, -110))
    b = speed_lines() + shadow(220, 110)
    b += arm(SB, (SB[0]+54, SB[1]+62), (SB[0]+100, SB[1]+36), "fist")     # do przodu
    b += leg((184, 412), (132, 452), (82, 492), -40)
    b += torso(hip, rot)
    b += leg((218, 408), (284, 452), (278, 536), 8)
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "angry")
    b += arm(SF, (SF[0]-62, SF[1]+40), (SF[0]-104, SF[1]-4), "fist")     # do tyłu
    return svg(b, "Operator CNC - biegnie")


def pose_run2():
    """Druga klatka biegu - nogi i ręce w przeciwnej fazie."""
    hip, rot, hr = (196, 384), 14, 14
    SB, SF = tf(hip, rot, (-14, -114)), tf(hip, rot, (30, -110))
    b = speed_lines() + shadow(220, 90)
    b += arm(SB, (SB[0]-52, SB[1]+50), (SB[0]-94, SB[1]+16), "fist")      # do tyłu
    b += leg((184, 400), (146, 452), (96, 430), -62)                      # noga zgięta z tyłu
    b += torso(hip, rot)
    b += leg((218, 396), (252, 454), (240, 536), 4)                       # noga podporowa
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "angry")
    b += arm(SF, (SF[0]+48, SF[1]+66), (SF[0]+98, SF[1]+30), "fist")      # do przodu
    return svg(b, "Operator CNC - biegnie (klatka 2)")


def pose_run3():
    """Trzecia klatka biegu - lustro klatki 1: dalsza noga z przodu, bliższa wyrzucona do tyłu."""
    hip, rot, hr = (196, 396), 16, 16
    SB, SF = tf(hip, rot, (-14, -114)), tf(hip, rot, (30, -110))
    b = speed_lines() + shadow(220, 110)
    b += arm(SB, (SB[0]-56, SB[1]+48), (SB[0]-98, SB[1]+10), "fist")      # do tyłu
    b += leg((184, 412), (246, 452), (242, 536), 6)                       # dalsza noga ląduje z przodu
    b += torso(hip, rot)
    b += leg((218, 408), (168, 454), (114, 486), -42)                     # bliższa noga z tyłu
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "angry")
    b += arm(SF, (SF[0]+52, SF[1]+64), (SF[0]+102, SF[1]+30), "fist")     # do przodu
    return svg(b, "Operator CNC - biegnie (klatka 3)")


def pose_run4():
    """Czwarta klatka biegu - lustro klatki 2: dalsza noga podporowa, bliższa zgięta z tyłu."""
    hip, rot, hr = (196, 384), 14, 14
    SB, SF = tf(hip, rot, (-14, -114)), tf(hip, rot, (30, -110))
    b = speed_lines() + shadow(220, 90)
    b += arm(SB, (SB[0]+12, SB[1]+70), (SB[0]+56, SB[1]+66), "fist")      # w połowie drogi do przodu
    b += leg((184, 400), (222, 454), (208, 536), 4)                       # dalsza noga podporowa
    b += torso(hip, rot)
    b += leg((218, 396), (176, 452), (128, 428), -62)                     # bliższa noga zgięta z tyłu
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "angry")
    b += arm(SF, (SF[0]-20, SF[1]+68), (SF[0]-56, SF[1]+56), "fist")      # w połowie drogi do tyłu
    return svg(b, "Operator CNC - biegnie (klatka 4)")


def pose_wash():
    """Myje maszynę z myjki ciśnieniowej: oburącz trzyma lancę wycelowaną w prawo-w górę."""
    hip, rot, hr = (186, 392), -2, 4
    SB, SF = tf(hip, rot, (-18, -116)), tf(hip, rot, (34, -112))
    grip = (262, 318)
    b = shadow(205, 90)
    # wąż od pistoletu do myjki (za postacią, schodzi w lewo w dół)
    b += (f'<path d="M {grip[0]-6},{grip[1]+30} C 230,420 120,470 120,540 S 60,600 8,600" fill="none" '
          f'stroke="{INK}" stroke-width="16" stroke-linecap="round"/>'
          f'<path d="M {grip[0]-6},{grip[1]+30} C 230,420 120,470 120,540 S 60,600 8,600" fill="none" '
          f'stroke="#2b2b2b" stroke-width="8" stroke-linecap="round"/>')
    b += arm(SB, (SB[0]+40, SB[1]+70), (grip[0]+30, grip[1]-8), "fist")
    b += leg((178, 410), (150, 482), (138, 548), -6)
    b += torso(hip, rot)
    b += leg((214, 410), (240, 480), (252, 548), 4)
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "bored")
    # pistolet + lanca
    b += (f'<g transform="translate({grip[0]},{grip[1]}) rotate(-14)">'
          f'<path d="M -10,0 L 40,0 L 40,-18 L -16,-18 Z" fill="#f2c230" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
          f'<path d="M -6,0 L -14,34 L 4,34 L 10,0 Z" fill="#2b2b2b" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
          f'<rect x="38" y="-13" width="90" height="8" fill="#9aa0a8" stroke="{INK}" stroke-width="4"/>'
          f'<rect x="122" y="-17" width="16" height="16" fill="#2b2b2b" stroke="{INK}" stroke-width="4"/>'
          f'</g>')
    b += arm(SF, (SF[0]+50, SF[1]+56), (grip[0]+4, grip[1]+4), "fist")
    return svg(b, "Operator CNC - myje maszynę")


def pose_sleep():
    """Śpi na plecach (materac rysuje gra). Głowa po lewej, stopy po prawej."""
    hip, rot, hr = (190, 392), 0, 0
    SB, SF = tf(hip, rot, (-18, -116)), tf(hip, rot, (34, -112))
    b = arm(SB, (SB[0]-10, SB[1]+66), (SB[0]-6, SB[1]+128), "limp")
    b += leg((178, 410), (174, 482), (172, 548), 0)
    b += torso(hip, rot)
    b += leg((214, 410), (224, 482), (230, 548), 0)
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "bliss")
    b += arm(SF, (SF[0]+40, SF[1]+50), (SF[0]+20, SF[1]+104), "limp")   # ręka na brzuchu
    g = f'<g transform="translate(626,158) rotate(-90) translate(-205,-574)">{b}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 250" width="660" height="250">'
            f'<title>Operator CNC - śpi</title>{g}</svg>\n')



def pose_carry(frame):
    """Idzie i niesie przed sobą płaską skrzynkę z soczewkami (kolega z drugiej zmiany)."""
    hip, rot, hr = (190, 392 + (4 if frame else 0)), 3, 4
    SB, SF = tf(hip, rot, (-18, -116)), tf(hip, rot, (34, -112))
    b = shadow(215, 100)
    b += arm(SB, (SB[0]+30, SB[1]+70), (SB[0]+96, SB[1]+74), "fist")
    if frame:
        b += leg((178, 412), (196, 484), (206, 548), 0)
    else:
        b += leg((178, 410), (150, 480), (130, 544), -18)
    b += torso(hip, rot)
    if frame:
        b += leg((214, 412), (212, 484), (206, 548), 0)
    else:
        b += leg((214, 410), (246, 480), (266, 546), 6)
    b += neck_collar(hip, rot)
    b += head(head_on_neck(hip, rot, hr), hr, "bored")
    # płaska skrzynka: szara plastikowa taca z rzędem soczewek
    cy = SF[1] + 66
    b += (f'<path d="M 168,{cy} L 396,{cy} L 388,{cy+40} L 176,{cy+40} Z" fill="#59606b" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
          f'<path d="M 172,{cy+12} L 392,{cy+12}" stroke="#3d434c" stroke-width="4"/>')
    for i in range(6):
        x = 190 + i * 35
        b += (f'<ellipse cx="{x}" cy="{cy-4}" rx="15" ry="7" fill="#cfe3ee" stroke="{INK}" stroke-width="3"/>'
              f'<path d="M {x-8},{cy-6} q 5,-3 10,-2" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
    b += arm(SF, (SF[0]+52, SF[1]+56), (SF[0]+120, SF[1]+56), "fist")
    return svg(b, "Kolega niesie skrzynkę z soczewkami")


# ---------------------------------------------------------------- bieg i skok (klatki liczone z trajektorii stopy)

ANCH = {}              # punkty zaczepienia dla gry: głowa (czapki z szafki) i pierś (medal, naklejka)
_LAST = [None]
MEDAL_LOCAL = ((-5.6, -138.0), (30.4, -138.5), (14.3, -84.2))
THIGH, SHIN = 76, 80
UPPER, FORE = 78, 62
GROUND = 548           # kostka stopy stojącej na podłodze


def anchor(hip, rot, hr):
    hc = head_on_neck(hip, rot, hr)
    m = [tf(hip, rot, q) for q in MEDAL_LOCAL]
    _LAST[0] = {"head": [round(hc[0], 1), round(hc[1], 1), round(hr, 1)],
                "medal": [round(v) for q in m for v in q]}
    return hc


def ik(hip, ankle, l1=THIGH, l2=SHIN, forward=1):
    """Kolano dla biodra i kostki (dwie kości); kolano wypchnięte do przodu (w prawo)."""
    dx, dy = ankle[0] - hip[0], ankle[1] - hip[1]
    d = min(math.hypot(dx, dy), l1 + l2 - 0.5)
    base = math.atan2(dy, dx)
    a = math.acos(max(-1, min(1, (l1*l1 + d*d - l2*l2) / (2*l1*d))))
    k1 = (hip[0] + l1*math.cos(base + a), hip[1] + l1*math.sin(base + a))
    k2 = (hip[0] + l1*math.cos(base - a), hip[1] + l1*math.sin(base - a))
    knee = k1 if (k1[0] - k2[0]) * forward > 0 else k2
    # kostka dokładnie na końcu goleni
    ang = math.atan2(ankle[1] - knee[1], ankle[0] - knee[0])
    return knee, (knee[0] + l2*math.cos(ang), knee[1] + l2*math.sin(ang))


def catmull(keys, p):
    """Gładka, zapętlona interpolacja klatek kluczowych [(faza, (x, y, obrót)), ...]."""
    n = len(keys)
    p %= 1.0
    for i in range(n):
        t0, t1 = keys[i][0], keys[(i + 1) % n][0] + (1.0 if i == n - 1 else 0.0)
        if t0 <= p < t1 or (i == n - 1 and (p >= t0 or p < keys[0][0])):
            pp = p if p >= t0 else p + 1.0
            u = (pp - t0) / (t1 - t0)
            P0, P1, P2, P3 = (keys[(i + j) % n][1] for j in (-1, 0, 1, 2))
            return tuple(0.5 * ((2*b) + (-a + c)*u + (2*a - 5*b + 4*c - d)*u*u + (-a + 3*b - 3*c + d)*u*u*u)
                         for a, b, c, d in zip(P0, P1, P2, P3))
    return keys[0][1]


# stopa względem stawu biodrowego (x) i podłogi (y): 0 = pięta dotyka z przodu, 0-0.38 podpór, potem wymach
FOOT = [(0.00, (74, GROUND - 4, -14)), (0.10, (46, GROUND, 0)), (0.24, (-4, GROUND, 0)),
        (0.38, (-58, GROUND - 10, 26)), (0.50, (-104, 492, 58)), (0.62, (-96, 440, 74)),
        (0.74, (-34, 436, 36)), (0.86, (44, 462, -4)), (0.94, (80, 516, -18))]


def inv_tf(hip, rot, p):
    a = math.radians(rot)
    dx, dy = p[0] - hip[0], p[1] - hip[1]
    return (dx*math.cos(a) + dy*math.sin(a), -dx*math.sin(a) + dy*math.cos(a))


def J_arm(sh, el, hd, kind):
    """Ręka: bark w układzie tułowia, łokieć i dłoń względem barku."""
    return {"sh": list(sh), "el": list(el), "hd": list(hd), "kind": kind}


def J_leg(hip, rot, hj_abs, kn, an, fr):
    """Noga: staw biodrowy w układzie tułowia, kolano i kostka w układzie obrazka."""
    return {"hj": list(inv_tf(hip, rot, hj_abs)), "kn": list(kn), "an": list(an), "fr": fr}


def render(J, title):
    """Obrazek postaci z pozy zapisanej jako stawy (ta sama poza, którą gra animuje na żywo)."""
    hip, rot, hr = tuple(J["hip"]), J["rot"], J["hr"]
    hc = anchor(hip, rot, hr)
    b = shadow(210, 80)
    A, L = J["arms"][0], J["legs"][0]
    S_ = tf(hip, rot, A["sh"])
    b += arm(S_, (S_[0] + A["el"][0], S_[1] + A["el"][1]), (S_[0] + A["hd"][0], S_[1] + A["hd"][1]), A["kind"])
    b += leg(tf(hip, rot, L["hj"]), tuple(L["kn"]), tuple(L["an"]), L["fr"])
    b += torso(hip, rot)
    L = J["legs"][1]
    b += leg(tf(hip, rot, L["hj"]), tuple(L["kn"]), tuple(L["an"]), L["fr"])
    b += neck_collar(hip, rot)
    b += head(hc, hr, J["mood"])
    A = J["arms"][1]
    S_ = tf(hip, rot, A["sh"])
    b += arm(S_, (S_[0] + A["el"][0], S_[1] + A["el"][1]), (S_[0] + A["hd"][0], S_[1] + A["hd"][1]), A["kind"])
    return svg(b, title)


def J_stand():
    hip, rot = (190, 392), 4
    return {"hip": list(hip), "rot": rot, "hr": 8, "mood": "bored",
            "arms": [J_arm((-18, -116), (-4, 66), (2, 128), "limp"), J_arm((34, -112), (16, 64), (20, 128), "limp")],
            "legs": [J_leg(hip, rot, (178, 410), (174, 482), (172, 548), 0), J_leg(hip, rot, (214, 410), (220, 482), (222, 548), 0)]}


def J_apex():
    hip, rot = (200, 340), -4
    return {"hip": list(hip), "rot": rot, "hr": -6, "mood": "scared",
            "arms": [J_arm((-20, -116), (-72, -40), (-96, -112), "open"), J_arm((32, -114), (84, -30), (112, -104), "open")],
            "legs": [J_leg(hip, rot, (186, 356), (176, 430), (128, 470), -20), J_leg(hip, rot, (216, 354), (286, 362), (276, 446), 0)]}


def _ik_leg(hip, rot, local, dx, dy=None, y=None, fr=0):
    hj = tf(hip, rot, local)
    kn, an = ik(hj, (hj[0] + dx, y if y is not None else hj[1] + dy))
    return J_leg(hip, rot, hj, kn, an, fr)


def J_up():
    hip, rot = (198, 346), 8
    return {"hip": list(hip), "rot": rot, "hr": 2, "mood": "angry",
            "arms": [J_arm((-20, -116), (-52, -46), (-72, -112), "fist"), J_arm((32, -114), (56, -50), (86, -104), "fist")],
            "legs": [_ik_leg(hip, rot, (-14, 18), -50, dy=150, fr=34), _ik_leg(hip, rot, (20, 16), 30, dy=96, fr=-10)]}


def J_down():
    hip, rot = (200, 352), -6
    return {"hip": list(hip), "rot": rot, "hr": -10, "mood": "scared",
            "arms": [J_arm((-20, -116), (-66, -20), (-108, -76), "open"), J_arm((32, -114), (76, -8), (126, -58), "open")],
            "legs": [_ik_leg(hip, rot, (-14, 18), -22, dy=146, fr=14), _ik_leg(hip, rot, (20, 16), 40, dy=140, fr=-14)]}


def J_land():
    hip, rot = (194, 436), 24
    return {"hip": list(hip), "rot": rot, "hr": 20, "mood": "angry",
            "arms": [J_arm((-14, -114), (58, 40), (112, 34), "fist"), J_arm((30, -110), (66, 26), (120, 6), "fist")],
            "legs": [_ik_leg(hip, rot, (-14, 18), -30, y=GROUND), _ik_leg(hip, rot, (20, 16), 40, y=GROUND)]}


def swing(fw):
    """Ręka w biegu (fw = 1 do przodu, -1 do tyłu): łokieć i dłoń względem barku."""
    tu = math.radians(8 + 66 * fw)
    tf_ = tu + math.radians(80 + 18 * fw)
    el = (UPPER*math.sin(tu), UPPER*math.cos(tu))
    return el, (el[0] + FORE*math.sin(tf_), el[1] + FORE*math.cos(tf_))


def J_run(ph):
    """Faza biegu ph (0..1). Dalsza noga w fazie ph, bliższa przesunięta o pół kroku. Gra liczy to samo na żywo."""
    bob = math.cos(4 * math.pi * (ph - 0.25))
    hip = (196, 392 + 5 * bob)
    rot = 15 + 2.2 * bob
    fw = math.cos(2 * math.pi * (ph - 0.90))
    legs = []
    for local, p in (((-14, 18), ph), ((20, 16), ph + 0.5)):
        hj = tf(hip, rot, local)
        x, y, r = catmull(FOOT, p)
        kn, an = ik(hj, (hj[0] + x, y))
        legs.append(J_leg(hip, rot, hj, kn, an, r))
    eb, hb = swing(fw)
    ef, hf = swing(-fw)
    return {"hip": list(hip), "rot": rot, "hr": 13 - 3 * bob, "mood": "angry",
            "arms": [J_arm((-14, -114), eb, hb, "fist"), J_arm((30, -110), ef, hf, "fist")], "legs": legs}


def pose_stand():
    return render(J_stand(), "Operator CNC - stoi")


def pose_jump():
    return render(J_apex(), "Operator CNC - skacze")


def pose_jump_up():
    return render(J_up(), "Operator CNC - wybicie")


def pose_jump_down():
    return render(J_down(), "Operator CNC - opada")


def pose_land():
    return render(J_land(), "Operator CNC - ląduje")


def pose_run_phase(ph, title):
    return render(J_run(ph), title)


# ---------------------------------------------------------------- części do animacji szkieletowej w grze
# (offset x, offset y, szerokość, wysokość): część narysowana w (0,0) i przesunięta o offset
PARTS = {"tors": (60, 150, 160, 190), "szyja": (26, 160, 72, 56), "klapek": (30, 22, 100, 56),
         "dlon_fist": (22, 40, 68, 80), "dlon_open": (22, 40, 68, 80), "dlon_limp": (22, 40, 68, 80),
         "glowa_angry": (122, 132, 244, 234), "glowa_scared": (122, 132, 244, 234), "glowa_bored": (122, 132, 244, 234),
         "glowa_chill": (122, 132, 244, 234), "glowa_bliss": (122, 132, 244, 234),
         "papieros": (6, 10, 62, 20), "kubek_pije": (8, 36, 58, 70), "lanca": (20, 24, 164, 64),
         "skrzynka": (6, 18, 242, 66),
         # kariera operatora: rękawice nitrylowe, fartuch laboratoryjny, marynarka z krawatem
         "rek_fist": (22, 40, 68, 80), "rek_open": (22, 40, 68, 80), "rek_limp": (22, 40, 68, 80),
         "fartuch": (62, 152, 160, 256), "marynarka": (62, 152, 160, 256)}

GLOVE, GLOVE_D = "#7cbcf0", "#3f86c4"
COAT_D = ("M -40,-134 C -16,-146 30,-146 54,-130 C 72,-102 90,-62 86,-24 "
          "C 84,10 84,52 90,94 L -46,94 C -54,40 -58,-92 -40,-134 Z")
JACKET_D = ("M -40,-134 C -16,-146 30,-146 54,-130 C 72,-102 90,-62 86,-24 "
            "C 84,0 82,22 84,40 L -44,40 C -52,6 -58,-92 -40,-134 Z")


def _overlay_shade(d):
    c = cid()
    return (f'<clipPath id="{c}"><path d="{d}"/></clipPath><g clip-path="url(#{c})">'
            f'<path d="M -64,-150 C -34,-120 -34,-10 -20,100 L -64,100 Z" fill="#000" opacity=".12"/>'
            f'<ellipse cx="46" cy="-100" rx="22" ry="11" transform="rotate(32 46 -100)" fill="#fff" opacity=".35"/></g>')


def part_fartuch():
    """Biały fartuch laboratoryjny (na tułów, sięga do połowy ud)."""
    return (f'<path d="{COAT_D}" fill="#fbfbf8" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
            + _overlay_shade(COAT_D) +
            # rozcięcie z guzikami, kołnierz, kieszenie, długopis, identyfikator
            f'<path d="M 40,-136 C 54,-90 60,-40 58,94" fill="none" stroke="{INK}" stroke-width="3"/>'
            + "".join(f'<circle cx="{54 + i * 1.2:.1f}" cy="{-80 + i * 40}" r="4" fill="#d8d8d8" stroke="{INK}" stroke-width="2"/>' for i in range(4)) +
            f'<path d="M -4,-142 L 16,-104 L 26,-140 M 30,-140 L 40,-104 L 50,-132" fill="#fff" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M -30,-96 L 4,-96 L 4,-70 L -30,-70 Z" fill="none" stroke="{INK}" stroke-width="2.6"/>'
            f'<path d="M -20,-110 L -18,-90" stroke="#2a62c9" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M -34,30 L 8,30 L 8,62 L -34,62 Z" fill="none" stroke="{INK}" stroke-width="2.6"/>'
            f'<rect x="8" y="-66" width="34" height="16" rx="2" fill="#e8f0ff" stroke="{INK}" stroke-width="2"/>'
            f'<path d="M 12,-58 l 26,0" stroke="#2a62c9" stroke-width="3"/>')


def part_marynarka():
    """Granatowa marynarka: biała koszula w dekolcie, czerwony krawat, poszetka."""
    NAVY, NAVY_D = "#26324a", "#1a2336"
    return (f'<path d="{JACKET_D}" fill="{NAVY}" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
            + _overlay_shade(JACKET_D) +
            f'<path d="M -2,-142 L 36,-142 L 22,-84 Z" fill="#fbfbf8" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M 12,-140 L 24,-140 L 22,-128 L 30,-70 L 20,-58 L 12,-72 L 16,-128 Z" fill="#c8322c" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M -6,-142 L 18,-84 L 4,-72 L -22,-126 Z M 40,-140 L 22,-84 L 36,-72 L 58,-120 Z" fill="{NAVY_D}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M 22,-84 C 30,-40 34,0 32,40" fill="none" stroke="{INK}" stroke-width="3"/>'
            f'<circle cx="38" cy="-30" r="4.5" fill="#c9a227" stroke="{INK}" stroke-width="2"/>'
            f'<circle cx="38" cy="0" r="4.5" fill="#c9a227" stroke="{INK}" stroke-width="2"/>'
            f'<path d="M -30,-96 L 0,-96" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M -26,-96 L -22,-106 L -16,-98 L -10,-108 L -6,-96 Z" fill="#fbfbf8" stroke="{INK}" stroke-width="2"/>')


def prop_papieros():
    """Papieros: początek układu = koniec filtra."""
    return (f'<rect x="-2" y="-4" width="46" height="8" fill="#fff" stroke="{INK}" stroke-width="2.5"/>'
            f'<rect x="-2" y="-4" width="13" height="8" fill="#d98b3a" stroke="{INK}" stroke-width="2.5"/>'
            f'<rect x="40" y="-4" width="6" height="8" fill="#ff5a1f" stroke="{INK}" stroke-width="2.5"/>'
            f'<circle cx="48" cy="0" r="3" fill="#ffd34d"/>')


def prop_kubek():
    """Papierowy kubek kawy (kolor #fffffd gra podmienia na kubek z szafki)."""
    return (f'<path d="M 0,-22 L 40,-22 L 35,28 L 5,28 Z" fill="#fffffd" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
            f'<rect x="-3" y="-30" width="46" height="10" rx="3" fill="#6b4a33" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="3" y="-6" width="34" height="16" fill="#c9a074" stroke="{INK}" stroke-width="3"/>')


def prop_skrzynka():
    """Płaska szara taca z rzędem soczewek (kolega niesie ją przed sobą): początek = lewy górny róg."""
    b = (f'<path d="M 0,0 L 228,0 L 220,40 L 8,40 Z" fill="#59606b" stroke="{INK}" stroke-width="{W}" stroke-linejoin="round"/>'
         f'<path d="M 4,12 L 224,12" stroke="#3d434c" stroke-width="4"/>')
    for i in range(6):
        x = 22 + i * 35
        b += (f'<ellipse cx="{x}" cy="-4" rx="15" ry="7" fill="#cfe3ee" stroke="{INK}" stroke-width="3"/>'
              f'<path d="M {x-8},-6 q 5,-3 10,-2" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
    return b


def J_carry():
    """Chód ze skrzynką: tułów i ręce; nogi gra liczy na żywo (WALK)."""
    hip, rot = (190, 392), 3
    SB, SF = tf(hip, rot, (-18, -116)), tf(hip, rot, (34, -112))
    cy = SF[1] + 66
    return {"hip": list(hip), "rot": rot, "hr": 4, "mood": "bored",
            "arms": [J_arm((-18, -116), (30, 70), (96, 74), "fist"), J_arm((34, -112), (52, 56), (120, 56), "fist")],
            "legs": [J_leg(hip, rot, (178, 410), (174, 482), (172, 548), 0), J_leg(hip, rot, (214, 410), (220, 482), (222, 548), 0)],
            "crate": list(inv_tf(hip, rot, (168, cy)))}


# chód (stopa względem biodra i podłogi): długi podpór, niskie przeniesienie
WALK = [(0.00, (40, GROUND - 2, -8)), (0.15, (20, GROUND, 0)), (0.45, (-26, GROUND, 0)), (0.58, (-40, GROUND - 6, 16)),
        (0.72, (-20, GROUND - 26, 10)), (0.86, (18, GROUND - 22, -6))]


def prop_lanca():
    """Pistolet myjki z lancą: początek układu = chwyt."""
    return (f'<path d="M -10,0 L 40,0 L 40,-18 L -16,-18 Z" fill="#f2c230" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
            f'<path d="M -6,0 L -14,34 L 4,34 L 10,0 Z" fill="#2b2b2b" stroke="{INK}" stroke-width="{W-1}" stroke-linejoin="round"/>'
            f'<rect x="38" y="-13" width="90" height="8" fill="#9aa0a8" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="122" y="-17" width="16" height="16" fill="#2b2b2b" stroke="{INK}" stroke-width="4"/>')


def J_treat():
    """Przerwa (papieros / kawa): stoi; przednią rękę gra liczy na żywo."""
    hip, rot = (190, 392), 2
    return {"hip": list(hip), "rot": rot, "hr": 6, "mood": "chill",
            "arms": [J_arm((-18, -116), (-4, 66), (2, 128), "limp"), J_arm((34, -112), (16, 64), (20, 128), "limp")],
            "legs": [J_leg(hip, rot, (178, 410), (174, 482), (172, 548), 0), J_leg(hip, rot, (214, 410), (220, 482), (222, 548), 0)]}


def J_wash():
    """Mycie Karczerem: rozkrok; ręce do pistoletu gra liczy na żywo."""
    hip, rot = (186, 392), -2
    return {"hip": list(hip), "rot": rot, "hr": 4, "mood": "bored",
            "arms": [J_arm((-18, -116), (40, 70), (106, -74), "fist"), J_arm((34, -112), (50, 56), (32, 4), "fist")],
            "legs": [J_leg(hip, rot, (178, 410), (150, 482), (138, 548), -6), J_leg(hip, rot, (214, 410), (240, 480), (252, 548), 4)]}


def J_sleep():
    """Drzemka (gra obraca całość o -90 stopni, jak obrazek spi.svg)."""
    hip, rot = (190, 392), 0
    return {"hip": list(hip), "rot": rot, "hr": 0, "mood": "bliss",
            "arms": [J_arm((-18, -116), (-10, 66), (-6, 128), "limp"), J_arm((34, -112), (40, 50), (20, 104), "limp")],
            "legs": [J_leg(hip, rot, (178, 410), (174, 482), (172, 548), 0), J_leg(hip, rot, (214, 410), (224, 482), (230, 548), 0)]}


def part_svg(name):
    if name == "tors":
        body = torso((0, 0), 0)
    elif name == "szyja":
        body = neck_collar((0, 0), 0)
    elif name == "klapek":
        body = slipper((0, 0), 0)
    elif name.startswith("dlon_"):
        body = hand_svg((0, 0), 0, name[5:])
    elif name == "papieros":
        body = prop_papieros()
    elif name == "kubek_pije":
        body = prop_kubek()
    elif name == "lanca":
        body = prop_lanca()
    elif name == "skrzynka":
        body = prop_skrzynka()
    elif name.startswith("rek_"):
        body = hand_svg((0, 0), 0, name[4:]).replace(SKIN_DARK, GLOVE_D).replace(SKIN, GLOVE)
    elif name == "fartuch":
        body = part_fartuch()
    elif name == "marynarka":
        body = part_marynarka()
    else:
        body = head((0, 0), 0, name[6:])
    ox, oy, w, h = PARTS[name]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>Część postaci: {name}</title><g transform="translate({ox},{oy})">{body}</g></svg>\n')


def _rnd(o):
    if isinstance(o, float):
        return round(o, 2)
    if isinstance(o, dict):
        return {k: _rnd(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_rnd(v) for v in o]
    return o


def write_parts(prefix="", extra=()):
    """Części szkieletu: wspólne (tułów, szyja, klapek, dłonie, rekwizyty) i głowy z prefiksem
    (k_ = operatorka, kolega_ = kolega z drugiej zmiany; extra = dodatkowe części z prefiksem, np. tors)."""
    for name in PARTS:
        if prefix and not (name.startswith("glowa") or name in extra):
            continue
        _CID[0] = 0
        with open(os.path.join(OUT, f"{prefix}rig_{name}.svg"), "w", encoding="utf-8") as f:
            f.write(part_svg(name))
    if not prefix:
        import json
        data = {"parts": PARTS,
                "poses": {"stand": J_stand(), "apex": J_apex(), "up": J_up(), "down": J_down(), "land": J_land(),
                          "treat": J_treat(), "wash": J_wash(), "sleep": J_sleep(), "carry": J_carry()},
                "walk": [[t, list(v)] for t, v in WALK],
                "run": {"foot": [[t, list(v)] for t, v in FOOT], "thigh": THIGH, "shin": SHIN, "upper": UPPER, "fore": FORE},
                "medal": [list(q) for q in MEDAL_LOCAL]}
        with open(os.path.join(OUT, "rig.json"), "w", encoding="utf-8") as f:
            json.dump(_rnd(data), f, separators=(",", ":"), ensure_ascii=False)


RUN_N = 8
RUN_NAMES = ["biegnie"] + [f"biegnie{i}" for i in range(2, RUN_N + 1)]


def poses():
    """Wszystkie pozy operatora: nazwa -> funkcja."""
    out = {"stoi": pose_stand}
    for i, n in enumerate(RUN_NAMES):
        out[n] = (lambda i=i: pose_run_phase(i / RUN_N, f"Operator CNC - biegnie (klatka {i + 1})"))
    out.update({"skacze": pose_jump, "skacze_w": pose_jump_up, "skacze_o": pose_jump_down, "laduje": pose_land,
                "pali": lambda: pose_treat("pali"), "pije": lambda: pose_treat("pije"),
                "myje": pose_wash, "spi": pose_sleep})
    return out


def write_all(prefix="", names=None, replace=None):
    ps = poses()
    for name in (names or ps):
        _LAST[0] = None
        _CID[0] = 0
        body = ps[name]()
        if replace:
            body = body.replace("Operator CNC", replace)
        with open(os.path.join(OUT, f"{prefix}{name}.svg"), "w", encoding="utf-8") as f:
            f.write(body)
        if _LAST[0] and not prefix:
            ANCH[name] = _LAST[0]
    if not prefix:
        import json
        with open(os.path.join(OUT, "kotwice.json"), "w", encoding="utf-8") as f:
            json.dump(ANCH, f, indent=1)


if __name__ == "__main__":
    write_all()
    write_parts()
    print("zapisano pozy operatora, części szkieletu, kotwice.json i rig.json")
