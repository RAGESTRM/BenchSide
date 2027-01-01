"""Sequence tool, used the way a person would: every tab, field, button and warning."""

import sys, re

sys.path.insert(0, "/home/claude/tap")
from harness import H

W, HH = (int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else "390x844").split("x"))
shots = "/home/claude/work/seq"
import os

os.makedirs(shots, exist_ok=True)
tag = sys.argv[1] if len(sys.argv) > 1 else "390x844"
h = H("/tmp/x")
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
bad = []
n = 0


def ok(c, m):
    global n
    n += 1
    if not c:
        bad.append(m)


def text():
    return pg.evaluate(
        "()=>{let o='';const f=r=>{for(const e of r.children){if(e.localName==='style'||e.localName==='script')continue;if(e.shadowRoot)f(e.shadowRoot);else if(e.querySelector&&[...e.querySelectorAll('*')].some(x=>x.shadowRoot))f(e);else o+='\\n'+(e.innerText||'')}};f(document.body);return o}"
    ).replace("\u00a0", " ")


def tap(name, role="button", exact=True):
    pg.get_by_role(role, name=name, exact=exact).first.click()
    pg.wait_for_timeout(260)


def typ(t, label="Sequence"):
    pg.get_by_label(label, exact=True).first.fill(t)
    pg.wait_for_timeout(220)


def pad(label, val):
    pg.locator(f'button[aria-label^="{label}"]').first.click()
    pg.wait_for_timeout(320)
    for c in str(val):
        pg.get_by_role("button", name={".": "Decimal point"}.get(c, c), exact=True).last.click()
        pg.wait_for_timeout(40)
    pg.get_by_role("button", name="Done", exact=True).click()
    pg.wait_for_timeout(300)


def snap(k):
    pg.screenshot(path=f"{shots}/{tag}_{k}.png")


def full(k):
    m = pg.evaluate(
        "()=>{const f=r=>{for(const e of r.querySelectorAll('*')){if(e.localName==='main'&&e.getClientRects().length&&e.id!=='main')return e;if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}}};return f(document)?.scrollHeight||0}"
    )
    pg.set_viewport_size({"width": W, "height": min(4200, m + 140)})
    pg.wait_for_timeout(250)
    snap(k + "_full")
    pg.set_viewport_size({"width": W, "height": HH})
    pg.wait_for_timeout(150)


h.go("#seq", 800)
snap("empty")
ok("Paste a primer" in text(), "empty message")
tap("M13 forward")
t = text()
ok("17 nt" in t, "length")
tm0 = pg.evaluate("()=>BenchCore.tmNN('GTAAAACGACGGCCAGT',{naMM:50,mgMM:1.5,dntpMM:.8,primerNM:250}).toFixed(1)")
ok(tm0 in t, "Tm " + tm0)
snap("primer")
pad("Mg²⁺", "3")
tm1 = pg.evaluate("()=>BenchCore.tmNN('GTAAAACGACGGCCAGT',{naMM:50,mgMM:3,dntpMM:.8,primerNM:250}).toFixed(1)")
ok(tm1 != tm0 and tm1 in text(), "Tm after Mg " + tm1)
pad("Mg²⁺", "0")
ok(pg.evaluate("()=>BenchCore.tmNN('GTAAAACGACGGCCAGT',{naMM:50,primerNM:250}).toFixed(1)") in text(), "Mg can be zero")
pad("On the tube", "25")
ok("250 µL" in text(), "25 nmol at 100 µM is 250 µL")
typ("CAGGAAACAGCTATGACC", "Partner primer")
ok("Difference" in text(), "partner")
full("primer")
tap("Copy results")
clip = pg.evaluate("()=>window.__clip||''")
typ("GGGGGGCCCCCC")
ok("primer dimers are likely" in text() or "form dimers" in text(), "dimer warning")
typ("MKVLAAGIVGLLLAAC")
ok("looks like a protein" in text(), "protein pasted")
tap("Open it in Protein")
ok("kDa" in text() and "1.543" in text(), "moved to protein 1.543 kDa")
typ("ACGTACGTACGTACGT")
ok("looks like DNA" in text(), "dna pasted in protein")
tap("Clear the sequence")
ok("Hen egg lysozyme" in text(), "cleared")
tap("Hen egg lysozyme")
t = text()
ok("14.313" in t, "lysozyme 14.313 kDa")
ok("9.32" in t, "pI 9.32")
ok("37,970" in t, "eps")
pad("A280", "0.5")
r = pg.evaluate(
    "()=>{const p=BenchCore.proteinStats('KVFGRCELAAAMKRHGLDNYRGYSLGNWVCAAKFESNFNTQATNRNTDGSTDYGILQINSRWWCNDGRTPGSRNLCNIPCSALLSSDITASVNCAKKIVSDGNGMNAWVAWRNRCKGTDVQAWIRGCRL');return [0.5/p.ext280[0]*p.mw,0.5/p.ext280[1]*p.mw]}"
)
ok(f"{r[0]:.4g} mg/mL" in text(), f"conc {r[0]:.4g}")
pg.get_by_role("switch").first.click()
pg.wait_for_timeout(350)
ok(f"{r[1]:.4g} mg/mL" in text(), f"conc with disulphides {r[1]:.4g}")
snap("protein")
full("protein")
typ("MKVXBAAGIVGLL")
ok("Not standard amino acids" in text(), "X and B")
tap("DNA", "tab")
tap("Aβ42 gene (made-up codons)")
t = text()
ok("45 amino acids" in t or "amino acids" in t, "orf found")
snap("dna")
full("dna")
import json

o = pg.evaluate(
    "()=>{const s=BSBoards.current().state.seq.dna;return [BenchCore.findORFs(s,30).map(x=>x.protein),BenchCore.translate(s,0)]}"
)
ok(any("DAEFRHDSGYEVHHQKLVFFAEDVGSNKGAIIGLMVGGVVIA" in x for x in o[0]), "example really codes for Abeta42")
tap("Complement", "radio")
tap("As RNA", "radio")
ok("GGAUCCAUGG" in text(), "as RNA")
tap("−2", "radio")
ok("*" in text() or "stop" in text(), "frame -2")
tap("Open in Protein")
ok("kDa" in text() or "Too short" in text() or "standard" in text(), "translation opens in protein")
tap("DNA", "tab")
pg.locator('button[aria-label^="Reading frame of"]').first.click()
pg.wait_for_timeout(350)
ok("ORF, frame" in text(), "orf opens in protein")
tap("Use in Molarity")
pg.wait_for_timeout(500)
ok("calc-molarity" in pg.url, "to Molarity")
h.go("#seq", 600)
ok("ORF, frame" in text(), "kept after leaving")
tap("DNA", "tab")
typ("AUGGCUUAA")
t = text()
ok("U" in t, "RNA read")
typ(">a\nACGTACGT\n>b\nGGGG")
ok("Only the first of 2" in text(), "two records")
typ("ACGTRYKM" * 3)
ok("stand for more than one base" in text() or "looks like a protein" in text(), "odd letters")
typ("ACGT" * 5000)
pg.wait_for_timeout(500)
ok("20,000" in text(), "20 kb")
pg.get_by_role("button", name="More options").last.click()
pg.wait_for_timeout(250)
pg.get_by_text("Tool guide").last.click()
pg.wait_for_timeout(350)
ok("Which tab do I need" in text(), "guide")
snap("guide")
print(tag, f"{n - len(bad)} of {n}", bad, h.errs[:3])
h.close()
