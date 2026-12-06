#!/usr/bin/env python3
"""Maszyny operatora (tło gry) - każda w dwóch stanach:

  <nazwa>_otwarta.svg  - drzwiczki otwarte, maszyna czeka (lampka żółta)
  <nazwa>_pracuje.svg  - drzwiczki zamknięte, maszyna chodzi, biały poler
                         chlapie na szybę (lampka zielona)

Wzorowane na zdjęciach: SLP 120 (czerwony pas), SPM-140 (żółty pas),
SM 80 CNC (bordowy pas). Uruchom:  python3 generuj.py
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from styl import *  # noqa: E402,F401,F403

OUT = os.path.dirname(os.path.abspath(__file__))


# ---------------------------------------------------------------- wnętrze

def interior(x, y, w, h, cid, running):
    """Komora robocza: tarcza, wrzeciono, niebieski wąż chłodziwa, soczewka."""
    cx = x + w / 2
    s = f'<clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>'
    s += f'<g clip-path="url(#{cid})">'
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{DARK}"/>'
    # tylna ściana z blachy
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h*0.18:.1f}" fill="#55595f"/>'
    # wielka tarcza (narzędzie polerskie) z tyłu
    r = min(w, h) * 0.62
    s += (f'<circle cx="{cx - w*0.08:.1f}" cy="{y + h*0.62:.1f}" r="{r:.1f}" fill="#a98f86" '
          f'stroke="{INK}" stroke-width="{W}"/>'
          f'<circle cx="{cx - w*0.08:.1f}" cy="{y + h*0.62:.1f}" r="{r*0.8:.1f}" fill="#c4a89c" '
          f'stroke="{INK}" stroke-width="3"/>'
          f'<circle cx="{cx - w*0.08:.1f}" cy="{y + h*0.62:.1f}" r="{r*0.18:.1f}" fill="{GREY}" '
          f'stroke="{INK}" stroke-width="4"/>')
    # uchwyty / pinole na dole
    for px in (cx - w * 0.26, cx + w * 0.08):
        s += rect(px - 16, y + h * 0.72, 32, h * 0.3, GREY, 4)
        s += rect(px - 24, y + h * 0.66, 48, 16, "#d5d9de", 4, rx=3)
    # soczewka na uchwycie pod wrzecionem
    lx, ly = cx + w * 0.08, y + h * 0.645
    s += (f'<path d="M {lx-26},{ly} Q {lx},{ly-16} {lx+26},{ly} Q {lx},{ly+8} {lx-26},{ly} Z" '
          f'fill="{GLASS}" stroke="{INK}" stroke-width="3"/>'
          f'<path d="M {lx-10},{ly-5} q 8,-4 16,-2" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
    # wrzeciono z góry
    sx = lx
    s += rect(sx - 22, y - 10, 44, h * 0.36, "#c9ced4", 5)
    s += rect(sx - 14, y + h * 0.36 - 10, 28, h * 0.2, "#e2e5e8", 5)
    s += path(f"M {sx-22},{y + h*0.18:.1f} L {sx+22},{y + h*0.18:.1f}", sw=3)
    s += f'<ellipse cx="{sx}" cy="{y + h*0.57:.1f}" rx="28" ry="7" fill="#9aa1aa" stroke="{INK}" stroke-width="4"/>'
    # wąż loc-line - łańcuch koralików
    hx0, hy0 = x + w * 0.12, y + h * 0.05
    hx1, hy1 = lx - 12, ly - 14
    n = 16
    for i in range(n + 1):
        t = i / n
        bx = hx0 + (hx1 - hx0) * t + math.sin(t * math.pi) * w * -0.05
        by = hy0 + (hy1 - hy0) * t - math.sin(t * math.pi) * h * 0.05
        s += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="6.5" fill="{HOSE}" stroke="{INK}" stroke-width="2.5"/>'
    if running:
        # wirujący poler w środku + strumień
        s += (f'<path d="M {hx1:.1f},{hy1:.1f} l 4,26" stroke="{POLISH}" stroke-width="7" stroke-linecap="round"/>')
        for i in range(10):
            a = math.radians(200 + i * 14)
            s += (f'<path d="M {lx + 30*math.cos(a):.1f},{ly + 8*math.sin(a):.1f} '
                  f'l {28*math.cos(a):.1f},{-18 - 10*(i % 3):.1f}" stroke="{POLISH}" stroke-width="4" '
                  f'stroke-linecap="round" opacity=".9"/>')
    s += "</g>"
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{INK}" stroke-width="{W}"/>'
    return s


def glass_pane(x, y, w, h, tint=GLASS, frame="#8e8780"):
    return (rect(x, y, w, h, frame, W, rx=3)
            + rect(x + 10, y + 10, w - 20, h - 20, tint, 4)
            + f'<path d="M {x+22},{y+h*0.55:.1f} L {x+w*0.55:.1f},{y+22} M {x+30},{y+h*0.78:.1f} '
              f'L {x+w*0.75:.1f},{y+30}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>')


def splashes(x, y, w, h, seed, n=7):
    rnd = random.Random(seed)
    s = ""
    for i in range(n):
        s += splash(x + rnd.uniform(0.15, 0.85) * w, y + rnd.uniform(0.15, 0.65) * h,
                    rnd.uniform(10, 24), seed * 31 + i)
    return s


def stack_light(x, y, running):
    """Kolumna sygnalizacyjna: żółta = czeka na operatora, zielona = pracuje."""
    colors = [("#e04a3a", False), ("#f2c230", not running), ("#4cc35a", running)]
    s = rect(x - 4, y + 96, 8, 30, GREY_D, 3)
    for i, (c, on) in enumerate(colors):
        s += rect(x - 15, y + i * 32, 30, 32, c if on else "#5b5f66", 4, rx=4)
    lit_y = y + (64 if running else 32) + 16
    for a in range(0, 360, 45):
        r = math.radians(a)
        if 90 < a < 270 or a in (90, 270):
            pass
        s += (f'<path d="M {x + 24*math.cos(r):.1f},{lit_y + 24*math.sin(r):.1f} '
              f'l {12*math.cos(r):.1f},{12*math.sin(r):.1f}" stroke="{colors[2 if running else 1][0]}" '
              f'stroke-width="4" stroke-linecap="round"/>')
    return s


def vibration(x0, x1, y0, y1):
    """Kreski drgań wokół pracującej maszyny."""
    s = ""
    for yy in (y0, (y0 + y1) / 2, y1):
        s += (f'<path d="M {x0-18},{yy-12} q -8,12 0,24 M {x0-32},{yy-8} q -6,8 0,16 '
              f'M {x1+18},{yy-12} q 8,12 0,24 M {x1+32},{yy-8} q 6,8 0,16" fill="none" '
              f'stroke="{INK}" stroke-width="4" stroke-linecap="round"/>')
    return s


def screen(x, y, w, h, running, curve_color="#d6312b"):
    s = rect(x, y, w, h, "#2c3e57", 5, rx=4)
    s += rect(x + 8, y + 8, w - 16, h - 16, "#cfe1f5" if running else "#b9cbe0", 3)
    if running:
        s += rect(x + 16, y + h - 34, w - 32, 14, "#fff", 3)
        s += f'<rect x="{x+17}" y="{y+h-33}" width="{(w-34)*0.62:.1f}" height="12" fill="#4cc35a"/>'
        s += text(x + w / 2, y + 30, "PRACA", 16, "#2c3e57")
    else:
        s += (f'<path d="M {x+22},{y+h*0.65:.1f} L {x+w*0.45:.1f},{y+h*0.65:.1f} L {x+w*0.55:.1f},'
              f'{y+h*0.3:.1f} L {x+w-22},{y+h*0.3:.1f}" fill="none" stroke="{curve_color}" stroke-width="5"/>')
    return s


def buttons(x, y, cols, rows, gap=18):
    s = ""
    pal = ["#e04a3a", "#f2c230", "#4cc35a", "#ffffff", "#e04a3a"]
    for r in range(rows):
        for c in range(cols):
            col = pal[(r * cols + c) % len(pal)] if (r + c) % 3 == 0 else "#ffffff"
            s += f'<circle cx="{x + c*gap}" cy="{y + r*gap}" r="6" fill="{col}" stroke="{INK}" stroke-width="2.5"/>'
    return s


def estop(x, y):
    return (f'<circle cx="{x}" cy="{y}" r="15" fill="#f2c230" stroke="{INK}" stroke-width="4"/>'
            f'<circle cx="{x}" cy="{y}" r="9" fill="#e04a3a" stroke="{INK}" stroke-width="3"/>')


# ---------------------------------------------------------------- SLP 120

def slp120(running):
    RED = "#e1302b"
    s = ""
    if running:
        s += vibration(60, 610, 200, 560)
    # bok (perspektywa)
    s += poly([(60, 130), (150, 90), (150, 650), (60, 620)], WHITE2)
    s += rect(80, 180, 46, 380, WHITE2, 4, rx=4)
    for hy in (150, 560):
        s += rect(140, hy, 16, 40, GREY_D, 4, rx=3)
    # front
    s += rect(150, 90, 460, 560, WHITE)
    s += f'<rect x="310" y="93" width="140" height="554" fill="{RED}"/>'
    s += path("M 310,90 L 310,650 M 450,90 L 450,650", sw=W)
    s += path("M 150,410 L 610,410", sw=3)
    s += rect(360, 520, 40, 16, INK, 0, rx=2)
    s += text(170, 132, "SLP 120", 32, INK, "normal", anchor="start")
    # brud
    s += dirt_drips(600, 100, 1) + dirt_drips(160, 412, 2) + dirt_drips(330, 412, 3, 2, 30)
    s += dirt_drips(590, 600, 4, 2, 30) + dirt_drips(170, 600, 5, 2, 30)
    # komora
    ox, oy, ow, oh = 270, 230, 220, 180
    s += interior(ox, oy, ow, oh, "slp_int", running)
    if running:
        s += rect(ox - 6, oy - 66, ow + 12, 66, "#8e8780", W, rx=3)
        s += rect(ox + 6, oy - 56, ow - 12, 46, "#e89a92", 4)
        s += glass_pane(ox - 6, oy, ow / 2 + 6, oh)
        s += glass_pane(ox + ow / 2, oy, ow / 2 + 6, oh)
        s += splashes(ox, oy, ow, oh, 11, 8)
        s += path(f"M {ox+ow/2-10},{oy+oh/2} l 0,20 M {ox+ow/2+10},{oy+oh/2} l 0,20", sw=5)
    else:
        # lewe i prawe drzwiczki otwarte na zewnątrz
        s += poly([(ox, oy), (ox - 70, oy - 26), (ox - 70, oy + oh + 26), (ox, oy + oh)], "#8e8780")
        s += poly([(ox - 10, oy + 10), (ox - 60, oy - 10), (ox - 60, oy + oh + 10), (ox - 10, oy + oh - 10)], GLASS, 4)
        s += poly([(ox + ow, oy), (ox + ow + 70, oy - 26), (ox + ow + 70, oy + oh + 26), (ox + ow, oy + oh)], "#8e8780")
        s += poly([(ox + ow + 10, oy + 10), (ox + ow + 60, oy - 10), (ox + ow + 60, oy + oh + 10),
                   (ox + ow + 10, oy + oh - 10)], GLASS, 4)
        # górna klapa z czerwonym szkłem podniesiona do góry
        s += poly([(ox - 4, oy), (ox + ow + 4, oy), (ox + ow + 24, oy - 92), (ox - 24, oy - 82)], "#8e8780")
        s += poly([(ox + 10, oy - 10), (ox + ow - 10, oy - 10), (ox + ow + 10, oy - 80), (ox - 8, oy - 72)], "#e89a92", 4)
        s += path(f"M {ox+30},{oy-24} L {ox+ow-40},{oy-66}", sw=4, extra='stroke="#fff"')
    # pulpit na ramieniu
    s += poly([(610, 520), (690, 520), (720, 470), (740, 470), (712, 540), (610, 540)], GREY)
    s += poly([(650, 300), (770, 285), (775, 470), (650, 470)], WHITE)
    s += screen(665, 305, 95, 90, running)
    s += rect(665, 405, 100, 52, "#5b5f66", 4, rx=3)
    s += estop(683, 422) + buttons(706, 420, 4, 2, 15)
    s += path("M 618,330 q -12,0 -12,20 l 0,30 q 0,20 12,20", sw=6)
    # nóżki
    for fx in (110, 220, 540):
        s += rect(fx - 6, 650, 12, 40, GREY_D, 4) + rect(fx - 22, 688, 44, 10, GREY_D, 4, rx=5)
    s += stack_light(585, 10, running)
    return svg(820, 710, s, f"SLP 120 - {'pracuje' if running else 'otwarta'}")


# ---------------------------------------------------------------- SPM-140

def spm140(running):
    YEL = "#f2b72a"
    s = ""
    if running:
        s += vibration(110, 670, 200, 600)
    # wieżyczki u góry
    s += poly([(140, 170), (150, 90), (190, 70), (330, 70), (330, 170)], WHITE)
    s += poly([(470, 170), (470, 70), (610, 70), (650, 90), (660, 170)], WHITE)
    s += rect(330, 80, 140, 60, YEL)
    s += text(400, 122, "SPM-140", 30, "#ffffff", "normal")
    # korpus
    s += rect(130, 160, 540, 520, WHITE)
    s += rect(140, 170, 520, 270, "#9aa0a8", 5)
    ox, oy, ow, oh = 160, 185, 480, 240
    s += interior(ox, oy, ow, oh, "spm_int", running)
    pw = ow / 4
    if running:
        for i in range(4):
            s += glass_pane(ox + i * pw, oy, pw, oh, "#bcd4e0")
        s += splashes(ox, oy, ow, oh, 22, 11)
    else:
        # szyby rozsunięte na boki (podwójne)
        for i, dx in ((0, 0), (1, -pw + 22), (2, pw - 22), (3, 0)):
            s += glass_pane(ox + i * pw + dx, oy, pw, oh, "#bcd4e0")
    # blat z przodu
    s += poly([(110, 440), (690, 440), (690, 500), (110, 500)], WHITE)
    s += f'<rect x="330" y="443" width="140" height="54" fill="{YEL}"/>'
    s += path("M 330,440 L 330,500 M 470,440 L 470,500", sw=W)
    s += f'<rect x="330" y="503" width="140" height="174" fill="{YEL}"/>'
    s += path("M 330,500 L 330,680 M 470,500 L 470,680", sw=W)
    s += f'<circle cx="400" cy="470" r="5" fill="{INK}"/>'
    s += rect(330, 680, 340, 0.1, INK, 0)
    # wycięcie na nogi u dołu
    s += poly([(250, 680), (270, 660), (530, 660), (550, 680)], "#d0d4d8", 4)
    # brud
    for i, (dx, dy) in enumerate(((140, 180), (660, 180), (140, 505), (640, 505), (480, 600), (160, 640))):
        s += dirt_drips(dx, dy, 30 + i, 2, 34)
    # wisząca konsola z przodu po prawej
    s += path("M 560,120 L 560,200", sw=10)
    s += poly([(500, 200), (660, 190), (668, 420), (510, 430)], "#c9ced4")
    s += screen(520, 210, 130, 110, running, "#3a4a5a")
    s += estop(536, 352) + buttons(560, 345, 5, 3, 18)
    # mieszek pod konsolą
    for i in range(6):
        s += rect(560 + i * 2, 430 + i * 14, 50 - i * 4, 14, "#8d939b", 3, rx=4)
    # wąż powietrzny z lewej
    s += path("M 130,520 C 90,540 90,640 140,650 C 180,660 150,600 120,610", sw=9, extra=f'stroke="{HOSE}"')
    s += stack_light(690, 20, running)
    return svg(800, 720, s, f"SPM-140 - {'pracuje' if running else 'otwarta'}")


# ---------------------------------------------------------------- SM 80 CNC

def sm80(running):
    BORDO = "#7d1a2c"
    s = ""
    if running:
        s += vibration(60, 640, 220, 560)
    # bok
    s += poly([(60, 140), (140, 100), (140, 660), (60, 630)], WHITE2)
    s += rect(80, 200, 44, 140, WHITE2, 4, rx=3)
    s += rect(80, 420, 44, 70, WHITE2, 4, rx=3)
    # front
    s += rect(140, 100, 470, 560, WHITE)
    s += f'<rect x="300" y="103" width="150" height="554" fill="{BORDO}"/>'
    s += path("M 300,100 L 300,660 M 450,100 L 450,660", sw=W)
    s += rect(300, 100, 150, 150, BORDO)
    s += rect(350, 118, 50, 18, "#5a1220", 4, rx=6)
    s += path("M 300,250 L 450,250", sw=3)
    s += text(388, 548, "SM 80 CNC", 34, "#ffffff", "bold", rot=-90)
    # okrągły znaczek producenta (bez logo)
    s += f'<circle cx="190" cy="140" r="18" fill="#fff" stroke="{BORDO}" stroke-width="5"/>'
    s += path("M 176,140 L 204,140", sw=4, extra=f'stroke="{BORDO}"')
    for i, (dx, dy) in enumerate(((150, 110), (600, 110), (300, 255), (600, 520), (160, 600), (450, 620))):
        s += dirt_drips(dx, dy, 50 + i, 2, 34)
    # komora
    ox, oy, ow, oh = 300, 260, 150, 140
    s += interior(ox, oy, ow, oh, "sm_int", running)
    if running:
        # drzwi z przyciemnianej szyby zjechały w dół
        s += rect(ox - 6, oy - 6, ow + 12, oh + 12, "#5a1220", W, rx=3)
        s += rect(ox + 6, oy + 6, ow - 12, oh - 12, "#d8b9c0", 4)
        s += path(f"M {ox+16},{oy+oh-30} L {ox+ow-50},{oy+18}", sw=4, extra='stroke="#fff"')
        s += splashes(ox, oy, ow, oh, 33, 6)
    else:
        # drzwi podniesione do góry - widać ich dolną krawędź pod okapem
        s += rect(ox - 6, oy - 16, ow + 12, 22, "#5a1220", W, rx=3)
    # zielona listwa czujnika pod komorą
    s += rect(ox - 10, oy + oh + 6, ow + 20, 28, "#2b2b2e", 4, rx=3)
    s += f'<circle cx="{ox+14}" cy="{oy+oh+20}" r="5" fill="#4cc35a"/><circle cx="{ox+ow-14}" cy="{oy+oh+20}" r="5" fill="#4cc35a"/>'
    # panel z prawej (przyklejony do obudowy)
    s += rect(470, 250, 130, 190, WHITE, W, rx=4)
    s += screen(482, 262, 106, 76, running, "#2f5fa8")
    for r in range(4):
        for c in range(6):
            s += rect(484 + c * 13, 360 + r * 13, 10, 10, "#ffffff", 2)
    s += estop(578, 372)
    s += f'<circle cx="578" cy="410" r="7" fill="#e04a3a" stroke="{INK}" stroke-width="2.5"/>'
    # schowek na dokumenty
    s += rect(560, 460, 34, 70, WHITE, 4)
    # lewe drzwiczki serwisowe
    s += rect(160, 160, 120, 200, WHITE, 3)
    s += rect(160, 420, 120, 120, WHITE, 3)
    for py in (180, 340, 440, 520):
        s += f'<circle cx="172" cy="{py}" r="3.5" fill="{INK}"/>'
    s += stack_light(560, 10, running)
    return svg(720, 690, s, f"SM 80 CNC - {'pracuje' if running else 'otwarta'}")


# ---------------------------------------------------------------- RSP 20 (trzy wrzeciona, stół)

RSP_X = (250, 470, 690)        # osie wrzecion - gra rysuje na nich ruch (gra.js: RSP_SPX)


def rsp20():
    """Polerka RSP 20: biały stół na nóżkach, ciemny blat, trzy głowice z niebieskimi kopułami,
    ekran na słupku. Jeden plik - wrzeciona, lampki i poler animuje gra."""
    s = ""
    # rama i nóżki
    for x in (110, 840):
        s += rect(x, 620, 50, 70, WHITE2, 5)
        s += rect(x - 14, 684, 78, 16, GREY_D, 4, rx=3)
    s += rect(150, 640, 700, 20, GREY, 4)                       # poprzeczka przy podłodze
    # szafka pod blatem
    s += poly([(80, 360), (110, 330), (110, 640), (80, 620)], WHITE2)
    s += rect(110, 360, 780, 270, WHITE)
    s += path("M 110,470 L 890,470", sw=3)
    for i, x in enumerate(RSP_X):
        # manometr pod każdym wrzecionem
        s += f'<circle cx="{x}" cy="{415}" r="24" fill="#f4f3ee" stroke="{INK}" stroke-width="5"/>'
        s += path(f"M {x},{415} l {12 if i != 1 else -10},-12", sw=4)
        s += f'<circle cx="{x}" cy="{415}" r="4" fill="{INK}"/>'
        # pokrętło i rurka
        s += f'<circle cx="{x + 60}" cy="{430}" r="11" fill="{GREY}" stroke="{INK}" stroke-width="4"/>'
        s += path(f"M {x - 50},{480} C {x - 40},{540} {x + 30},{520} {x + 40},{600}", sw=7, extra=f'stroke="{HOSE}"')
    # tabliczka
    s += rect(130, 500, 120, 40, "#2a2f3a", 4, rx=4)
    s += text(190, 529, "RSP 20", 26, "#ffffff", "bold")
    s += rect(780, 520, 80, 60, WHITE2, 4, rx=4)
    s += f'<circle cx="820" cy="550" r="14" fill="#c43b30" stroke="{INK}" stroke-width="4"/>'
    # blat
    s += poly([(80, 360), (110, 330), (890, 330), (900, 360)], "#55595f")
    s += rect(80, 340, 830, 26, "#3b3e44", 5)
    for x0 in (130, 520, 860):
        s += dirt_drips(x0, 368, x0, 2, 30)
    # głowice
    for x in RSP_X:
        # podstawa stanowiska
        s += rect(x - 80, 296, 160, 44, GREY, 5, rx=4)
        s += rect(x - 64, 304, 30, 20, "#2b2b2b", 3, rx=2)       # gniazdo lampki (gra ją zapala)
        # kolumna wrzeciona
        s += rect(x - 26, 120, 52, 120, "#c9ced4", 5)
        s += path(f"M {x - 26},{170} L {x + 26},{170}", sw=3)
        # silnik u góry z czerwonym paskiem
        s += rect(x - 46, 70, 92, 58, "#e3e5e8", 5, rx=6)
        s += rect(x - 46, 92, 92, 14, "#c43b30", 4)
        s += rect(x - 12, 52, 24, 20, GREY_D, 4, rx=3)
        # uchwyt soczewki pod kopułą
        s += rect(x - 18, 262, 36, 36, GREY_D, 4)
        s += (f'<path d="M {x - 30},{262} Q {x},{248} {x + 30},{262} Q {x},{270} {x - 30},{262} Z" '
              f'fill="{GLASS}" stroke="{INK}" stroke-width="3"/>')
        # niebieska kopuła (przezroczysta)
        s += (f'<path d="M {x - 74},{298} L {x - 74},{232} Q {x - 74},{178} {x},{178} Q {x + 74},{178} {x + 74},{232} '
              f'L {x + 74},{298} Z" fill="#5b86d6" fill-opacity=".55" stroke="{INK}" stroke-width="5"/>')
        s += path(f"M {x - 52},{278} L {x - 52},{236} Q {x - 52},{200} {x - 20},{196}", sw=0,
                  extra='stroke="#ffffff" stroke-width="6" opacity=".75"')
    # słupek z ekranem
    s += rect(880, 120, 18, 214, GREY_D, 4)
    s += rect(800, 20, 180, 130, "#2c3e57", 5, rx=6)
    s += rect(812, 32, 156, 100, "#b9cbe0", 3)
    s += estop(950, 166)
    s += text(890, 92, "RSP 20", 22, "#2c3e57", "bold")
    return svg(1000, 720, s, "RSP 20 - polerka trzywrzecionowa")


if __name__ == "__main__":
    for name, fn in (("slp120", slp120), ("spm140", spm140), ("sm80", sm80)):
        for running, suffix in ((False, "otwarta"), (True, "pracuje")):
            with open(os.path.join(OUT, f"{name}_{suffix}.svg"), "w", encoding="utf-8") as f:
                f.write(fn(running))
            print("zapisano", f"{name}_{suffix}.svg")
    with open(os.path.join(OUT, "rsp20.svg"), "w", encoding="utf-8") as f:
        f.write(rsp20())
    print("zapisano rsp20.svg")
