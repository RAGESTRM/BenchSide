"""Importing keeps the original files; a shared protocol file brings its photos along."""

import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H
from PIL import Image
from reportlab.pdfgen import canvas

h = H("/tmp/x")
pg = h.pg
ck = h.check
pg.set_default_timeout(6000)
Image.new("RGB", (1200, 900), (200, 220, 210)).save("/tmp/page1.jpg")
c = canvas.Canvas("/tmp/orig.pdf")
c.drawString(60, 700, "1. Spin 5 min. " * 12)
c.save()
pg.evaluate(
    """()=>{ setPref('ai',null); window.aiReady=()=>true; aiReady=()=>true; BenchAI.complete=async()=>JSON.stringify({title:'From paper',notes:'n',materials:[{name:'Tris',amount:'1 M'}],steps:[{title:'Spin',text:'Spin 5 min at 300 x g',timers:[{label:'Spin',seconds:300}]}]}) }"""
)
h.go("scan", 600)
t = pg.inner_text("#main")
ck("says who reads it", "The assistant turns it into" in t and "Claude" not in t, t[:300])
pg.set_input_files("#scanFile", ["/tmp/page1.jpg", "/tmp/orig.pdf"])
pg.click("#scanGo")
pg.wait_for_timeout(3500)
p = pg.evaluate("Store.list('protocol').find(p=>p.title==='From paper'||p.name==='From paper')")
ck(
    "both originals are kept",
    p and [o["name"] for o in p.get("originals", [])] == ["page1.jpg", "orig.pdf"],
    p and p.get("originals"),
)
ck("they show on the protocol", "The original, 1 of 2" in h.text() and "orig.pdf" in h.text(), h.text()[:300])
h.click("~The original, 2 of 2", 1500)
ck("the PDF opens", pg.locator(".bsv canvas").count() == 1)
pg.keyboard.press("Escape")
pg.wait_for_timeout(200)
ck("Escape closes it", pg.locator(".bsv").count() == 0)
h.setval("Rename this protocol", "x") if False else None
pg.evaluate("()=>{ window.__f=[]; saveFile=async(n,c)=>{__f.push([n,c]); return true} }")
pg.evaluate("shareProtocolFile(Store.list('protocol').find(p=>p.originals))")
pg.wait_for_timeout(700)
f = pg.evaluate("__f[0]")
ck("the shared file carries both", f[1].count('"app":"step"') == 2, len(f[1]))
k = p["originals"][0]["key"]
pg.evaluate(
    "async()=>{ Object.keys(Store.items).forEach(k=>delete Store.items[k]); await BenchProjects.clear(); BSFiles.url }"
)
pg.evaluate("async t=>restoreBackup(new File([t],'p.json'))", f[1])
pg.wait_for_timeout(700)
ck(
    "and someone else gets them",
    pg.evaluate("async k=>!!(await BSFiles.blob(k))&&Store.list('protocol').length===1", k),
)
h.go("p-" + p["id"], 700)
h.click("Back", 400)
ck("Back works after all that", "Protocols" in h.text())
ck("no errors", not h.errs, h.errs)
h.close()
