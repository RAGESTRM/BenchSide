"""Photograph every screen with example content. usage: states.py WxH outdir [dark]"""

import sys, os

sys.path.insert(0, "/home/claude/tap")
from harness import H
from PIL import Image

W, HH = map(int, sys.argv[1].split("x"))
out = sys.argv[2]
dark = len(sys.argv) > 3 and sys.argv[3] == "dark"
only = [a for a in sys.argv[3:] if a != "dark"]
os.makedirs(out, exist_ok=True)
EX = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&/^(Example |Load example|\+ ?Example)/.test((e.textContent||'').trim())); if(b){ b.click(); return true} return false }"""
LISTS = [
    "protocols",
    "cells",
    "blood",
    "calc-mix",
    "calc-buffer",
    "culture",
    "plates",
    "counter",
    "eq",
    "curve",
    "notes",
    "gel",
    "photo-measure",
]
OTHER = [
    "home",
    "tools",
    "settings",
    "calc-molarity",
    "calc-dilution",
    "calc-serial",
    "timer",
    "calc-convert",
    "lib-aa",
    "lib-codon",
    "lib-ladder",
    "lib-ptable",
    "colonies",
    "seq",
    "data",
    "scan",
    "ask",
    "sync",
    "search",
    "calendar",
    "calc-sci",
    "bin",
]
h = H("/tmp/x")
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
if dark:
    pg.evaluate(
        "()=>{localStorage['benchside.theme']='\"dark\"'; document.documentElement.setAttribute('data-theme','dark')}"
    )
names = []


def snap(n):
    pg.screenshot(path=f"{out}/{n}.png")
    names.append(n)


for r in LISTS:
    if only and r not in only:
        continue
    h.go("#" + r, 500)
    ok = pg.evaluate(EX)
    pg.wait_for_timeout(900)
    snap(r + "_open")
    for i in range(2 if r in ("gel", "photo-measure") else 3):
        pg.evaluate("()=>BSApp.back()")
        pg.wait_for_timeout(100)
    h.go("#tools", 250)
    h.go("#" + r, 700)
    snap(r + "_list")
for r in OTHER:
    if only and r not in only:
        continue
    h.go("#" + r, 700)
    if r in ("data",):
        pg.evaluate(EX)
        pg.wait_for_timeout(500)
    snap(r)
print(h.errs[:4])
h.close()
tw = W // 2 if W > 700 else W // 2
cols = 4 if W >= 900 else 6
ims = [Image.open(f"{out}/{n}.png").convert("RGB").resize((tw, HH * tw // W)) for n in names]
from PIL import ImageDraw

per = cols * 3
for k in range(0, len(ims), per):
    part = ims[k : k + per]
    th = ims[0].height + 16
    s = Image.new("RGB", (cols * (tw + 8), ((len(part) + cols - 1) // cols) * th), (120, 120, 120))
    d = ImageDraw.Draw(s)
    for i, im in enumerate(part):
        s.paste(im, ((i % cols) * (tw + 8), (i // cols) * th + 14))
        d.text(((i % cols) * (tw + 8) + 4, (i // cols) * th), names[k + i], fill=(255, 255, 255))
    s.save(f"{out}/sheet{k // per}.png")
