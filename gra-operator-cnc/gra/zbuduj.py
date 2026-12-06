#!/usr/bin/env python3
"""Pakuje grafiki SVG do gra/zasoby.js (window.ZASOBY = {...}).

Dzięki temu gra działa po otwarciu index.html prosto z dysku (bez serwera).
Z postaci usuwamy cień pod stopami - gra rysuje własny cień na podłodze.
Uruchom po każdej zmianie grafik:  python3 zbuduj.py
"""
import json
import os
import re
import xml.dom.minidom

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FOLDERS = ["postac", "maszyny", "przeszkody", "ui", "tlo"]
SHADOW = re.compile(r'<ellipse[^>]*fill="#000" opacity="\.12"/>')

assets = {}
for folder in FOLDERS:
    for name in sorted(os.listdir(os.path.join(ROOT, folder))):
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
print(f"zapisano zasoby.js ({len(assets)} grafik, {os.path.getsize(out)//1024} KB)")
