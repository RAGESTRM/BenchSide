"""The experimental tools with real taps: import, results against known values, stock, freezer, search, Bin, sync kinds."""

import sys, os, base64

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/tmp/x")
pg = h.pg
R = []


def ok(n, c, x=""):
    R.append(bool(c))
    print("ok " if c else "BAD", n, "" if c else x)


def tap(s, w=350, n=0):
    pg.locator(s).nth(n).click()
    pg.wait_for_timeout(w)


def txt():
    return pg.evaluate("document.querySelector('#main').innerText")


def paste(t):
    pg.locator("#sheetBg textarea").fill(t)
    tap("#sheetBg [data-go]", 500)


def new(r):
    h.go("#" + r, 350)
    tap("[data-x=new]", 450)


SAVED = "() => { window.__f = []; window.__c = ''; document.addEventListener('copy', e => { window.__c = String(getSelection()) || (document.activeElement.value || ''); }, true); const n = navigator.clipboard; if (n) Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__c = t; return Promise.resolve(); } } }); const c = URL.createObjectURL; URL.createObjectURL = b => { if (b.type) window.__f.push([b.type, b.size]); return c(b); }; }"
pg.evaluate(SAVED)
# qPCR: hand-worked. Ref 18, target 25 then 22: ddCt -3, fold 8. The file has no group column.
new("qpcr")
tap("[data-x=import]")
paste(
    "Well,Sample Name,Target Name,CT\n"
    + "\n".join(
        f"A{i},{s} {n},{t},{c}"
        for i, (s, n, t, c) in enumerate(
            [
                (s, n, t, (18 if t == "GAPDH" else 25 if s == "ctrl" else 22) + d)
                for s in ("ctrl", "drug")
                for n, d in ((1, 0), (2, 0.1), (3, -0.1))
                for t in ("GAPDH", "MYC")
            ]
        )
    )
)
tap(".dttabs button", 400, 1)
t = txt()
ok("qPCR fold from a machine file, groups guessed", "8.00" in t and "drug" in t and "MYC" in t, t)
ok(
    "qPCR found the reference and the control",
    pg.locator("[data-x=ref][aria-pressed=true]").inner_text() == "GAPDH"
    and pg.locator("[data-x=ctl][aria-pressed=true]").inner_text() == "ctrl",
)
tap("[data-x=copy]")
c = pg.evaluate("window.__c")
ok("qPCR copy has the fold", "\t8\t" in c, c)
tap("[data-x=png]", 900)
ok(
    "qPCR picture is saved",
    any(x[0].startswith("image/png") or x[1] > 5000 for x in pg.evaluate("window.__f")),
    pg.evaluate("window.__f"),
)
tap("summary")
pg.locator('[data-f="eff.MYC"]').fill("1.9")
pg.wait_for_timeout(700)
t = txt()
ok("measured efficiency changes the fold (1.9^3 = 6.86)", "6.86" in t, t)
ok("typing an efficiency keeps the cursor", pg.evaluate("document.activeElement.dataset.f") == "eff.MYC")
tap("[data-x=effm]")
pg.locator("#sheetBg textarea").fill("1000, 20.034\n100, 23.356\n10, 26.678\n1, 30")
pg.wait_for_timeout(200)
ok("efficiency from a dilution series", "2.00 per cycle" in pg.locator("#sheetBg [data-o]").inner_text())
pg.keyboard.press("Escape")
# growth: a doubling every 30 min after a 2 h lag
new("growth")
tap("[data-x=import]")
paste(
    "Time (h)\tWT\n"
    + "\n".join(
        f"{i * 0.25}\t{0.02 if i * 0.25 < 2 else min(0.7, 0.02 * 2 ** ((i * 0.25 - 2) / 0.5)):.6f}" for i in range(25)
    )
)
tap(".dttabs button", 400, 1)
t = txt()
ok("growth doubling time and lag", "30 min" in t and "2 h" in t and "1.39 /h" in t, t)
h.go("#growth", 300)
for k, v in (("n0", "1e5"), ("n1", "8e5"), ("hr", "72")):
    pg.locator(f"[data-f={k}]").fill(v)
pg.wait_for_timeout(200)
ok("doubling time from two counts", "24 h" in pg.locator("[data-o]").inner_text())
# typing in the table: a new row appears, Enter goes down, results follow
new("growth")
for i, (a, b) in enumerate((("0", ".1"), ("1", ".2"), ("2", ".4"), ("3", ".8"))):
    pg.locator(f'[data-r="{i}"][data-c="0"]').fill(a)
    pg.locator(f'[data-r="{i}"][data-c="1"]').fill(b)
pg.locator('[data-r="0"][data-c="1"]').press("Enter")
ok("Enter moves down", pg.evaluate("document.activeElement.dataset.r") == "1")
tap(".dttabs button", 500, 1)
ok("typed readings give 1 h", "60 min" in txt(), txt())
# kinetics: Km 20 uM, Vmax 100 uM/min, enzyme 100 nM: kcat = 100/60/0.1 = 16.7 /s, kcat/Km 8.33e5
new("kinetics")
tap("[data-x=import]")
paste("\n".join(f"{s}\t{100 * s / (20 + s):.5f}" for s in (2, 5, 10, 20, 40, 80, 160)))
pg.locator("[data-f=enz]").fill("100")
pg.wait_for_timeout(400)
tap(".dttabs button", 400, 1)
t = txt()
ok("kinetics Km, Vmax, kcat", "20\n" in t and "100\n" in t and "16.7 /s" in t and "833" in t.replace(",", ""), t)
# restriction
new("digest")
tap("[data-x=import]")
seq = "A" * 300 + "GAATTC" + "C" * 494 + "GGATCC" + "T" * 194
paste(">insert 1\n" + seq)
ok("digest took the FASTA name", pg.locator(".xpname").input_value() == "insert 1")
tap(".dttabs button", 300, 0)
tap('[data-x=circ][data-v="0"]')
tap(".dttabs button", 300, 1)
pg.locator("[data-q]").fill("EcoRI")
pg.wait_for_timeout(250)
ok("enzyme search keeps the cursor", pg.evaluate("document.activeElement.dataset.q!==undefined"))
tap("[data-x=pick][data-v=EcoRI]")
pg.locator("[data-q]").fill("ggatcc")
pg.wait_for_timeout(250)
tap("[data-x=pick][data-v=BamHI]")
tap(".dttabs button", 400, 2)
t = txt()
ok("linear digest: 301, 500, 199", all(x in t for x in ("500 bp", "301 bp", "199 bp")), t)
tap(".dttabs button", 300, 0)
tap('[data-x=circ][data-v="1"]')
tap(".dttabs button", 300, 2)
ok("circular digest: 500, 500", txt().count("500 bp") >= 2 and "2 fragments" in txt(), txt())
h.go("#digest", 300)
tap("[data-x=new]")
tap("[data-x=import]")
paste("MKVLAAGIVGLLLAQWERTYIP")
ok("a protein is refused with words", "not a DNA sequence" in pg.locator("#sheetBg").inner_text())
pg.keyboard.press("Escape")
pg.wait_for_timeout(200)
# plate reader
new("reader")
tap("[data-x=import]")
g = (
    "\t"
    + "\t".join(str(i + 1) for i in range(12))
    + "\n"
    + "\n".join(
        "ABCDEFGH"[r]
        + "\t"
        + "\t".join("0.1" if c == 0 else f"{(r + 1) / 10 + (0.02 if c == 2 else 0):.2f}" for c in range(12))
        for r in range(8)
    )
)
paste(g)
ok("96 wells drawn", pg.locator(".xpw").count() == 96)
tap("[data-x=mode][data-v=blank]")
tap("[data-x=line][data-v=c0]")
ok("a column header marks 8 blanks", "8 blanks, mean 0.1" in txt(), txt())
tap("[data-x=mode][data-v=label]")
pg.locator("[data-lab]").fill("Low")
tap("[data-x=well][data-v=B2]")
tap("[data-x=well][data-v=B3]")
tap(".dttabs button", 300, 1)
t = txt()
ok("blank off, repeats averaged: 0.11", "Low\t0.11" in t or "0.11" in t, t)
tap("[data-x=table]", 700)
ok(
    "opens as a table",
    pg.evaluate("location.hash").startswith("#ds-")
    and "Repeat 1" in pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.value).join()"),
)
# reagents
h.go("#stock", 350)
tap("[data-x=import]")
paste(
    "Item\tQty\tUnit\tExp date\tLocation\nTrypsin\t2\tbottles\t31/01/2020\tFridge\nEthanol\t500 mL\t\t2099-12\tCabinet\nOdd\t1\ttube\tsoon\tBox"
)
t = txt()
ok(
    "stock import, odd amounts and dates",
    "Expired" in t and "500 mL" in t and "Expires Dec 31, 2099" in t and "Odd" in t,
    t,
)
ok("expired comes first", t.index("Trypsin") < t.index("Ethanol"))
tap('[data-step="-1"]')
ok("minus takes one", "1\nbottles" in txt().replace("\n\n", "\n"), txt())
tap("[data-ed]", 350, 0)
pg.locator("#sheetBg [name=low]").fill("1")
tap("#sheetBg [type=submit]")
ok("low is said", "Running low" in txt())
pg.locator("[data-q]").fill("cabinet")
pg.wait_for_timeout(250)
ok("stock search", "Ethanol" in txt() and "Trypsin" not in txt())
pg.locator("[data-q]").fill("")
ok(
    "dates",
    pg.evaluate(
        "['5/6/2027','12/31/2027','2027-02-30','02/2027','31 May 2027','x'].map(BSExp.store.readDate).join('|')"
    )
    == "2027-06-05|2027-12-31||2027-02-28|2027-05-31|",
)
# freezer
h.go("#freezer", 350)
tap("[data-x=new]")
pg.locator("#sheetBg [name=name]").fill("Box A")
tap("#sheetBg [type=submit]", 500)
tap("[data-cell=A8]")
pg.locator("#sheetBg [name=name]").fill("HeLa P5")
pg.locator("#sheetBg [name=n]").fill("4")
tap("#sheetBg [type=submit]")
ks = pg.evaluate("Object.keys(BSExp.item(location.hash.slice(1)).cells).join()")
ok("four tubes run over to the next row", ks == "A8,A9,B1,B2", ks)
tap("[data-cell=B2]")
tap("[data-mv]")
tap("[data-cell=B1]")
ok("a taken place is refused", "B1 is taken" in pg.inner_text("body"))
tap("[data-cell=I9]")
tap("[data-cell=A8]")
tap("[data-out]")
ks = pg.evaluate("Object.keys(BSExp.item(location.hash.slice(1)).cells).sort().join()")
ok("move, then take out", ks == "A9,B1,I9", ks)
h.go("#freezer", 300)
pg.locator("[data-q]").fill("hela 4")
pg.wait_for_timeout(250)
ok("find a tube in any box", "I9" in txt() and txt().count("HeLa") == 1, txt())
tap("[data-open]", 400)
ok("the found tube is ringed", pg.locator(".xpc.hit").get_attribute("data-cell") == "I9")
# the rest of the app knows them
h.go("#search", 300)
pg.locator("#q").fill("hela")
pg.wait_for_timeout(300)
ok("app search finds the tube", "Box A" in txt(), txt())
pg.locator("#q").fill("michaelis")
pg.wait_for_timeout(300)
ok("app search finds the tool", "Enzyme kinetics" in txt())
h.go("#qpcr", 300)
tap("[data-open]")
n = pg.evaluate("BSExp.item(location.hash.slice(1)).id")
tap("#hdrMenu")
tap("[data-mact=bin-proj]", 600)
ok(
    "moved to the Bin and back at the list",
    pg.evaluate("location.hash") == "#qpcr" and pg.locator("[data-open]").count() == 0,
    pg.evaluate("location.hash"),
)
h.go("#bin", 400)
ok("the Bin names it", "Analysis" in txt(), txt())
tap("[data-bin=restore]")
h.go("#x-" + n, 400)
ok("restored", pg.locator(".xpname").count() == 1)
h.go("#x-nothere", 500)
ok("a dead link goes to Tools", pg.evaluate("location.hash") == "#tools")
ok("synced", pg.evaluate("['assay','reagent','freezer'].every(k => BenchSync.SYNCED_KINDS.includes(k))"))
h.go("#growth", 500)
pg.evaluate(
    "()=>([...document.querySelectorAll('#main button')].find(b=>/example/i.test(b.innerText))||document.querySelector('#main [data-open]')).click()"
)
pg.wait_for_timeout(700)
pg.get_by_role("tab", name="Readings").click()
pg.wait_for_timeout(300)
f = pg.locator("[data-f=blank]").first
f.fill("5")
f.blur()
pg.wait_for_timeout(500)
pg.get_by_role("tab", name="Result").click()
pg.wait_for_timeout(400)
ok(
    "a blank above every reading is explained, not an empty chart",
    "at or below the blank" in txt() and not pg.locator("[data-x=png]").count(),
    txt(),
)
ok("no page errors", not h.errs, h.errs)
print(sum(R), "of", len(R))
h.close()
