"""Wspólna paleta i pomocnicze funkcje rysunkowe dla grafik gry.

Kreska: grube czarne kontury, płaskie kolory, bez cieniowania, lekkie
"brudy" i zacieki - jak w postaci operatora (postac/generuj.py).
"""
import math
import random

INK = "#1b1714"
W = 6
WHITE = "#f4f3ee"
WHITE2 = "#e3e5e8"      # boki obudów
GREY = "#b7bcc4"
GREY_D = "#7d838c"
DARK = "#3b3e44"
GLASS = "#cfe3ee"
GLASS_D = "#a9c6d6"
DIRT = "#b9a68e"
SKIN = "#f0b98f"
POLISH = "#ffffff"      # biały poler (zawiesina tlenku ceru)
HOSE = "#2f5fa8"        # niebieski wąż loc-line


def poly(points, fill, w=W, extra=""):
    p = " ".join(f"{x:.1f},{y:.1f}" for x, y in points)
    return (f'<polygon points="{p}" fill="{fill}" stroke="{INK}" stroke-width="{w}" '
            f'stroke-linejoin="round" {extra}/>')


def rect(x, y, w, h, fill, sw=W, rx=0, extra=""):
    return (f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" '
            f'fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>')


def path(d, fill="none", sw=W, extra=""):
    # atrybuty podane w `extra` nadpisują domyślne (bez duplikatów w XML)
    attrs = {"fill": fill, "stroke": INK, "stroke-width": sw}
    for k in list(attrs):
        if f' {k}="' in f" {extra}":
            del attrs[k]
    a = " ".join(f'{k}="{v}"' for k, v in attrs.items())
    return f'<path d="{d}" {a} stroke-linecap="round" stroke-linejoin="round" {extra}/>'


def text(x, y, s, size, fill=INK, weight="bold", rot=0, anchor="middle", family="Arial, Helvetica, sans-serif"):
    tr = f' transform="rotate({rot} {x} {y})"' if rot else ""
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}"{tr}>{s}</text>')


def blob(cx, cy, r, seed, n=11, jitter=0.35):
    """Nieregularna plama (zamknięta, wygładzona ścieżka)."""
    rnd = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        rr = r * (1 + rnd.uniform(-jitter, jitter))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d = ""
    for i in range(n):
        p0, p1 = pts[i], pts[(i + 1) % n]
        mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
        if i == 0:
            m0 = ((pts[-1][0] + p0[0]) / 2, (pts[-1][1] + p0[1]) / 2)
            d += f"M {m0[0]:.1f},{m0[1]:.1f} "
        d += f"Q {p0[0]:.1f},{p0[1]:.1f} {mid[0]:.1f},{mid[1]:.1f} "
    return d + "Z"


def dirt_drips(x, y, seed, n=3, length=40):
    """Brudne zacieki spływające w dół od (x, y)."""
    rnd = random.Random(seed)
    s = ""
    for i in range(n):
        dx = x + rnd.uniform(-14, 14)
        l = rnd.uniform(length * 0.4, length)
        w = rnd.uniform(3, 6)
        s += (f'<path d="M {dx:.1f},{y:.1f} l 0,{l:.1f}" stroke="{DIRT}" stroke-width="{w:.1f}" '
              f'stroke-linecap="round" opacity=".85"/>')
    return s


def splash(cx, cy, r, seed):
    """Biały poler chlapiący na szybę: plama + zacieki + kropelki."""
    rnd = random.Random(seed)
    s = f'<path d="{blob(cx, cy, r, seed, 13, 0.45)}" fill="{POLISH}" stroke="#c9d4dc" stroke-width="2"/>'
    for _ in range(3):
        dx = cx + rnd.uniform(-r * 0.6, r * 0.6)
        l = rnd.uniform(r * 0.8, r * 2.2)
        w = rnd.uniform(4, 8)
        s += (f'<path d="M {dx:.1f},{cy:.1f} l 0,{l:.1f}" stroke="{POLISH}" stroke-width="{w:.1f}" '
              f'stroke-linecap="round"/>')
    for _ in range(7):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(r * 1.2, r * 2.0)
        s += (f'<circle cx="{cx + d*math.cos(a):.1f}" cy="{cy + d*math.sin(a):.1f}" '
              f'r="{rnd.uniform(2, 5):.1f}" fill="{POLISH}"/>')
    return s


def svg(w, h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>{title}</title>{body}</svg>\n')
