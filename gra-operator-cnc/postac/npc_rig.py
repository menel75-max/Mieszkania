#!/usr/bin/env python3
"""Szkielet postaci pobocznych, które chodzą po hali (kierownik, fotograf, audytor, prezes, goście, sprzątaczka).

Generatory rysują postać jak zwykle, ale z włączonym generuj.MARK nogi i tylna ręka są otoczone znacznikami.
Stąd powstają:
  npc_<postać>_gora.svg   - wszystko poza nogami (i tylną ręką), w tym samym układzie co pełny obrazek 440x600,
  npc_<postać>_tyl.svg    - tylna ręka (obraca się wokół barku),
  npc_<postać>_but<i>.svg - but z kostką w punkcie (0,0),
  npc.json                - biodra, kolana, kostki, kolory i grubości nóg; gra rysuje z tego chód.
"""
import json
import os
import re

import generuj as g

g.MARK = True
import kierownik as kier  # noqa: E402
import ludzie as lu       # noqa: E402

OUT = os.path.dirname(os.path.abspath(__file__))
BUT = (40, 50, 110, 90)          # układ buta: (0,0) = kostka, obrazek od (-40,-50), 110x90

NOGA = re.compile(r"<!--noga (.*?)-->(.*?)<!--but-->(.*?)<!--/noga-->", re.S)
TYL = re.compile(r"<!--tyl (.*?)-->(.*?)<!--/tyl-->", re.S)


def svg(body, title, w=440, h=600):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<title>{title}</title>{body}</svg>\n')


def split(name, body, title):
    legs, shoes = [], []
    for m in NOGA.finditer(body):
        spec = json.loads(m.group(1))
        legs.append(spec)
        shoes.append(m.group(3))
    assert len(legs) == 2, (name, len(legs))
    rest = NOGA.sub("", body)
    back = None
    m = TYL.search(rest)
    if m:
        back = json.loads(m.group(1))["sh"]
        files = {f"npc_{name}_tyl.svg": svg(m.group(2), f"{title} - tylna ręka")}
        rest = TYL.sub("", rest)
    else:
        files = {}
    assert "<!--" not in rest, name
    files[f"npc_{name}_gora.svg"] = svg(rest, f"{title} - tułów")
    for i, sh in enumerate(shoes):
        files[f"npc_{name}_but{i}.svg"] = svg(f'<g transform="translate({BUT[0]},{BUT[1]})">{sh}</g>', f"{title} - but", BUT[2], BUT[3])
    for fn, content in files.items():
        with open(os.path.join(OUT, fn), "w", encoding="utf-8") as f:
            f.write(content)
    return {"legs": [{"pts": L["pts"], "col": L["col"], "ws": L["ws"], "crease": L["crease"]} for L in legs],
            "back": back}


if __name__ == "__main__":
    chars = {
        "kierownik": (kier.kierownik(), "Kierownik"),
        "kierownik_dobry": (kier.kierownik_dobry(), "Kierownik zadowolony"),
        "fotograf": (lu.fotograf(), "Fotograf"),
        "audytor": (lu.audytor(), "Audytor ISO"),
        "prezes": (lu.prezes(), "Prezes"),
        "sprzataczka": (lu.sprzataczka(), "Sprzątaczka z mopem"),
        "gosc": (lu.gosc("#3c4a63", "#2c374b", "#2f2a26"), "Gość wycieczki"),
        "gosc2": (lu.gosc("#6b4f3a", "#523b2b", "#9c9c9c"), "Gość wycieczki"),
    }
    data = {"but": list(BUT), "npc": {}}
    for name, (body, title) in chars.items():
        data["npc"][name] = split(name, body, title)
        print("szkielet", name, "tylna ręka" if data["npc"][name]["back"] else "")
    with open(os.path.join(OUT, "npc.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
