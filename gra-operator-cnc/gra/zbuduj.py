#!/usr/bin/env python3
"""Pakuje grafiki SVG (i zdjęcia .jpg) do gra/zasoby.js (window.ZASOBY = {...}).

Dzięki temu gra działa po otwarciu index.html prosto z dysku (bez serwera).
Z postaci usuwamy cień pod stopami - gra rysuje własny cień na podłodze.
Uruchom po każdej zmianie grafik:  python3 zbuduj.py
"""
import json
import os
import re
import xml.dom.minidom

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FOLDERS = ["postac", "maszyny", "przeszkody", "ui", "tlo", "wsparcie"]
SHADOW = re.compile(r'<ellipse[^>]*fill="#000" opacity="\.12"/>')

assets = {}
for folder in FOLDERS:
    for name in sorted(os.listdir(os.path.join(ROOT, folder))):
        if name.endswith(".jpg"):        # zdjęcie: owinięte w SVG 1600x900 (ładuje się tak samo jak reszta grafik)
            import base64
            with open(os.path.join(ROOT, folder, name), "rb") as f:
                b64 = base64.b64encode(f.read()).decode()
            assets[f"{folder}/{name[:-4]}"] = (
                '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1600 900" width="1600" height="900">'
                f'<image width="1600" height="900" xlink:href="data:image/jpeg;base64,{b64}" href="data:image/jpeg;base64,{b64}"/></svg>')
            continue
        if folder == "wsparcie" and name.endswith(".png"):     # logo i kubek wsparcia: PNG z przezroczystością w SVG
            import base64, struct
            with open(os.path.join(ROOT, folder, name), "rb") as f:
                raw = f.read()
            pw, ph = struct.unpack(">II", raw[16:24])
            b64 = base64.b64encode(raw).decode()
            assets[f"{folder}/{name[:-4]}"] = (
                f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {pw} {ph}" width="{pw}" height="{ph}">'
                f'<image width="{pw}" height="{ph}" xlink:href="data:image/png;base64,{b64}" href="data:image/png;base64,{b64}"/></svg>')
            continue
        if not name.endswith(".svg"):
            continue
        with open(os.path.join(ROOT, folder, name), encoding="utf-8") as f:
            svg = f.read().strip()
        xml.dom.minidom.parseString(svg)   # błędny SVG = gra by nie ruszyła; lepiej zatrzymać budowanie
        if folder == "postac":
            svg = SHADOW.sub("", svg)
        assets[f"{folder}/{name[:-4]}"] = svg

out = os.path.join(ROOT, "gra", "zasoby.js")
with open(out, "w", encoding="utf-8") as f:
    f.write("// Plik generowany przez zbuduj.py - nie edytuj ręcznie.\n")
    f.write("window.ZASOBY = " + json.dumps(assets, ensure_ascii=False) + ";\n")
    # pozy i części animacji szkieletowej (z postac/generuj.py)
    with open(os.path.join(ROOT, "postac", "rig.json"), encoding="utf-8") as r:
        f.write("window.RIG_DANE = " + r.read().strip() + ";\n")
    # szkielet postaci pobocznych (z postac/npc_rig.py)
    with open(os.path.join(ROOT, "postac", "npc.json"), encoding="utf-8") as r:
        f.write("window.RIG_NPC = " + r.read().strip() + ";\n")
print(f"zapisano zasoby.js ({len(assets)} grafik, {os.path.getsize(out)//1024} KB)")
