"""A whole run, by tapping: named samples, staggered starts, photos and a PDF on steps, the saved run, and the report."""

import os, sys, base64, io, re

sys.path.insert(0, "/home/claude/tap")
from harness import H
from PIL import Image, ImageDraw
import pypdf

S = "/home/claude/work/run_"
h = H("/tmp/x")
pg = h.pg
pg.set_default_timeout(6000)
ck = h.check


def pic(path, w, hh, t):
    i = Image.new("RGB", (w, hh), (236, 226, 200))
    d = ImageDraw.Draw(i)
    [d.rectangle([60 + k * 90, 80 + k * 40, 120 + k * 90, 96 + k * 40], fill=(60, 40, 120)) for k in range(6)]
    d.text((20, 20), t, fill=(0, 0, 0))
    i.save(path)
    return path


photo = pic("/tmp/gel_photo.png", 2400, 1600, "expected gel")
from reportlab.pdfgen import canvas

c = canvas.Canvas("/tmp/kit.pdf")
[(c.drawString(80, 760, f"Kit manual page {k + 1}"), c.showPage()) for k in range(3)]
c.save()
open("/tmp/bad.pdf", "w").write("not a pdf")
open("/tmp/bad.jpg", "w").write("nope")
# capture saved files
pg.evaluate(
    """()=>{ window.__files=[]; const o=saveFile; window.saveFile=async(n,c,m,b)=>{__files.push({n,c,m,b}); return true} }"""
)
pg.evaluate("""()=>{ const nid=k=>k+Math.random().toString(36).slice(2,9); Store.put({id:'mm1',kind:'mix',name:'Lysis mix',rx:8,rxVol:20,rxVolU:'µL',rows:[],createdAt:1},true);
 const st=(name,items,desc='')=>({id:nid('s'),kind:'step',parent:null,name,desc,col:0,items,open:true});
 BSApp.put({id:'prun',kind:'protocol',name:'RNA extraction ΔΔ test',folder:null,desc:'Checks everything at ≥ 4 °C with 5 μL.',col:1,mats:[{id:'m1',t:'TRIzol, 1 mL',done:true}],samples:1,negT:false,done:null,edited:Date.now(),nodes:[
  st('Lyse cells',[{id:'t1',k:'timer',label:'Lysis',ms:4000},{id:'l1',k:'link',tool:'mix',item:'Lysis mix',itemId:'mm1'}],'Add 5 μL β-ME.'),
  st('Measure',[{id:'tb',k:'table',r:3,c:2,cells:['Tube','A260','1','0.52','2','0.61']},{id:'sm',k:'samples',label:''},{id:'w1',k:'watch',label:'Hands-on'}]),
  st('Look at the gel',[{id:'td',k:'todo',rows:[{id:'q1',t:'Check bands',done:false},{id:'q2',t:'Save image',done:false}]}])]}) }""")
h.go("p-prun", 900)

errs = h.errs


def fresh_edit():
    h.go("p-prun", 700)


def attach(step, kind, path, lib=True):
    h.click("Add", 450, step)
    r = h.click(kind, 350)
    assert r == "ok", (kind, r)
    if kind == "Photo":
        with pg.expect_file_chooser() as fc:
            pg.click("[data-ph=%s]" % ("lib" if lib else "cam"))
    else:
        return None
    fc.value.set_files(path)
    pg.wait_for_timeout(1200)


def attach_pdf(step, path):
    h.click("Add", 450, step)
    with pg.expect_file_chooser() as fc:
        h.click("PDF", 300)
    fc.value.set_files(path)
    pg.wait_for_timeout(1000)


P = lambda: pg.evaluate("Store.get('prun')")
kinds = lambda i: [x["k"] for x in P()["nodes"][i]["items"]]
attach(2, "Photo", photo)
ck("photo is on the step", kinds(2) == ["td", "img"] or kinds(2) == ["todo", "img"], kinds(2))
im = [x for x in P()["nodes"][2]["items"] if x["k"] == "img"][0]
ck("photo made step-sized", max(im["w"], im["h"]) == 1800 and im["w"] == 1800, im)
ck(
    "photo shows",
    pg.evaluate(
        "()=>{const i=document.querySelector('.bs-board').shadowRoot.querySelector('main img'); return i&&i.naturalWidth}"
    )
    == 1800,
)
attach_pdf(0, "/tmp/kit.pdf")
ck("pdf is on the step", "pdf" in kinds(0), kinds(0))
attach_pdf(0, "/tmp/bad.pdf")
ck(
    "a broken pdf is refused",
    kinds(0).count("pdf") == 1 and "not a working PDF" in pg.inner_text("#toastHost"),
    pg.inner_text("#toastHost"),
)
attach(0, "Photo", "/tmp/bad.jpg")
ck(
    "a broken picture is refused",
    "img" not in kinds(0) and "could not be opened" in pg.inner_text("#toastHost"),
    pg.inner_text("#toastHost"),
)
pg.screenshot(path=S + "edit.png")
h.scroll(9999)
pg.screenshot(path=S + "edit2.png")
h.click("Open kit.pdf", 2500)
ck(
    "pdf opens with 3 pages",
    pg.locator(".bsv canvas").count() == 3,
    pg.locator(".bsv").inner_text() if pg.locator(".bsv").count() else "none",
)
pg.screenshot(path=S + "pdf.png")
pg.click(".bsv [data-z]")
pg.wait_for_timeout(200)
ck(
    "zoom doubles",
    pg.evaluate(
        "()=>{const c=document.querySelector('.bsv canvas'),p=document.querySelector('.bsv .pg');return Math.abs(c.offsetWidth/p.clientWidth-2)<.1}"
    ),
)
pg.click(".bsv [data-c]")
# reload keeps files
pg.reload()
pg.wait_for_timeout(1200)
pg.evaluate("window.__files=[]; saveFile=async(n,c,m,b)=>{__files.push({n,c,m,b}); return true}")
h.go("home")
fresh_edit()
h.scroll(9999)
ck(
    "photo is still there after a restart",
    pg.evaluate(
        "()=>{const i=document.querySelector('.bs-board').shadowRoot.querySelector('main img'); return i&&i.naturalWidth}"
    )
    == 1800,
)
# run with names
ck("run button", h.click("~Run protocol", 600) == "ok")
pg.screenshot(path=S + "names0.png")

B = lambda: pg.evaluate("document.querySelector('.bs-board').shadowRoot.querySelector('.dc-root').innerText")
st = lambda k: pg.evaluate("k=>BSBoards.current().state[k]", k)
h.click("More samples", 120)
pg.evaluate(
    r"""()=>{const i=document.querySelector('.bs-board').shadowRoot.querySelector('input[aria-label="Name of sample 1"]'); i.focus(); const d=new DataTransfer(); d.setData('text','Control 1\nLPS αβ, 6 h\nസാമ്പിൾ 3\n'); i.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,composed:true,cancelable:true})); }"""
)
pg.wait_for_timeout(300)
ck(
    "pasted names fill in and add samples",
    st("sampDraft") == 3 and st("sampDraftN")[:3] == ["Control 1", "LPS αβ, 6 h", "സാമ്പിൾ 3"],
    (st("sampDraft"), st("sampDraftN")),
)
pg.screenshot(path=S + "names.png")
ck(
    "names show in the boxes",
    pg.evaluate(
        "[...document.querySelector('.bs-board').shadowRoot.querySelectorAll('input[aria-label^=\"Name of sample\"]')].map(i=>i.value)"
    )
    == ["Control 1", "LPS αβ, 6 h", "സാമ്പിൾ 3"],
)
pg.evaluate(
    "()=>{window.__t=[]; const _a=alarm,_t=toast; alarm=m=>{__t.push(['alarm',m,Date.now()]); _a(m)}; toast=(m,...r)=>{ if(/^Start .* now$/.test(m)) __t.push(['cue',m,Date.now()]); return _t(m,...r)}}"
)
h.click("Start run", 700)
t = B()
ck("clocks carry the names", "Lysis · Control 1" in t and "Lysis · LPS αβ, 6 h" in t, t[:500])
ck("gap choice shows", "Time between samples" in t)
pg.evaluate("()=>BSBoards.current().edit(m=>{m.gap=2})")
pg.wait_for_timeout(200)  # 2 s, so the test is quick; the buttons are checked next
h.click("30 s", 250)
ck("30 s is kept on the protocol", P()["gap"] == 30)
ck("it says when the last one starts", "after 1 min" in B(), B()[:700])
pg.screenshot(path=S + "gap.png")
pg.evaluate("()=>BSBoards.current().edit(m=>{m.gap=2})")
pg.wait_for_timeout(200)
t0 = pg.evaluate("Date.now()")
h.click("Start in turn", 300)
t = B()
ck("next one is announced", "Next: LPS αβ, 6 h" in t, t[:600])
ck("waiting clocks say so", t.count("Waiting for its turn") == 2, t[:900])
pg.screenshot(path=S + "stagger.png")
pg.wait_for_timeout(2300)
ck("second started", "Next: സാമ്പിൾ 3" in B(), B()[:500])
# leave the screen: it must still tell you
h.go("home", 600)
pg.wait_for_timeout(7000)
ev = pg.evaluate("__t")
cues = [e for e in ev if e[0] == "cue"]
al = [e for e in ev if e[0] == "alarm"]
ck("a cue for each later sample", [c[1] for c in cues] == ["Start LPS αβ, 6 h now", "Start സാമ്പിൾ 3 now"], cues)
ck("cues on time", all(abs(c[2] - t0 - 2000 * (i + 1)) < 700 for i, c in enumerate(cues)), [c[2] - t0 for c in cues])
ck("an alarm for each timer, once", len(al) == 3, al)
ck("alarms on time", all(abs(c[2] - t0 - 4000 - 2000 * i) < 900 for i, c in enumerate(al)), [c[2] - t0 for c in al])
h.go("protocols", 900)
log = [(e["type"], e["label"], e["what"], e["at"] - t0) for e in st("runLog")]
ck(
    "log has the true times",
    len(log) == 6
    and all(
        abs(l[3] - w) < 450 for l, w in zip(sorted(log, key=lambda x: (x[1], x[3])), [0, 4000, 2000, 6000, 4000, 8000])
    ),
    sorted(log, key=lambda x: (x[1], x[3])),
)
h.click("~Next", 500) if h.click("Next step", 500) != "ok" else None
t = B()
ck("sample checklist uses names", "സാമ്പിൾ 3" in t and "Control 1" in t, t[:500])
h.click("Control 1", 200)
h.click("LPS αβ, 6 h", 200)
h.click("Start", 1500, 0)
pg.screenshot(path=S + "step2.png")
h.click("~Next", 500) if h.click("Next step", 500) != "ok" else None
ck(
    "photo shows while running",
    pg.evaluate(
        "()=>{const i=document.querySelector('.bs-board').shadowRoot.querySelector('main img'); return i&&i.naturalWidth}"
    )
    == 1800,
)
h.click("Check bands", 200)
pg.screenshot(path=S + "step3.png")
print(
    [
        b
        for b in pg.evaluate(
            "()=>[...document.querySelector('.bs-board').shadowRoot.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')||b.textContent.trim())"
        )
    ]
)
r = [h.click(x, 700) for x in ("~Finish",)]
ck("run is saved", len(pg.evaluate("Store.list('run')")) == 1, r)
R = pg.evaluate("Store.list('run')[0]")
ck(
    "run keeps names, tables, ticks",
    R["sampleNames"][1] == "LPS αβ, 6 h"
    and R["summary"]["steps"][1]["tables"][0]["rows"][1] == ["2", "0.61"]
    and [x["done"] for x in R["summary"]["steps"][1]["samples"][0]["rows"]] == [True, True, False],
    R["summary"]["steps"][1],
)
ck(
    "timers measured",
    [round(x["ms"] / 1000) for x in R["summary"]["timers"] if x["label"].startswith("Lysis")] == [4, 4, 4],
    R["summary"]["timers"],
)
ck("stopwatch kept", any(x.get("watch") and x["ms"] > 1000 for x in R["summary"]["timers"]), R["summary"]["timers"])
ck("unticked to-do known", [x["done"] for x in R["summary"]["steps"][2]["todos"]] == [True, False])
pg.evaluate(
    """()=>{const i=[...document.querySelector('.bs-board').shadowRoot.querySelectorAll('textarea')].pop(); i.focus(); i.value='Spun 12 min; ΔT was −2 °C <b>'; i.dispatchEvent(new Event('input',{bubbles:true,composed:true}))}"""
)
pg.wait_for_timeout(200)
ck("notes are kept", pg.evaluate("Store.list('run')[0].notes").startswith("Spun 12"))
pg.screenshot(path=S + "done.png")
# toy results with known answers
pg.evaluate("""()=>{ for (const id of ['qpcr','growth','kinetics','digest','reader']) Store.put(Object.assign({id:'a_'+id,kind:'assay',tool:id,createdAt:Date.now()},BSExp.T[id].example()),true);
 Store.put({id:'dsx',kind:'dataset',name:'Yield table',createdAt:1,columns:['Dose','R1','R2','R3'],rows:[['0','1.0','1.2','1.1'],['5','2.1','2.0','2.4'],['10','3.9','4.2','4.1']],chart:{type:'auto',replicates:true}},true);
 Store.put({id:'cvx',kind:'curve',name:'BSA standards',model:'linear',forceOrigin:false,logX:false,logY:false,ci:true,sig:4,xLabel:'Protein (µg/mL)',yLabel:'A595',customExpr:'',customParams:{},notes:'',pts:[[0,.02],[25,.18],[50,.34],[75,.51],[100,.67],[125,.82]].map(p=>({x:p[0],y:p[1]})),samples:[{id:'s1',name:'Unknown sample',dir:'yx',val:.3,dil:2}],createdAt:1,edited:1},true); }""")
ck("report button on the finish screen", h.click("Make a report (PDF)", 900) == "ok")
ck("report sheet opens", pg.locator("#rpGo").count() == 1, B()[:300])
pg.screenshot(path=S + "sheet.png")
if pg.locator("#rpM").count():
    pg.click("#rpM")
for b in pg.locator("[data-res]").all():
    b.check()
print("results offered", pg.locator("[data-res]").count())
pg.screenshot(path=S + "sheet2.png", full_page=True)
pg.click("#rpGo")
pg.wait_for_timeout(9000)
f = pg.evaluate("__files.pop()")
ck("a pdf comes out", f and f["n"].endswith("-report.pdf"), f and f["n"])
d = base64.b64decode(f["c"])
open("/home/claude/work/report.pdf", "wb").write(d)
rd = pypdf.PdfReader(io.BytesIO(d))
txt = "\n".join(p.extract_text() for p in rd.pages)
open("/home/claude/work/report.txt", "w").write(txt)
print(len(rd.pages), "pages", len(d) // 1024, "KB")
ck("every result could be drawn", "could not be drawn" not in txt, re.findall("This one could.*", txt))
ck(
    "symbols are real text",
    all(w in txt for w in ("ΔΔ", "5 μL", "≥ 4 °C", "R² = 0.99976", "Protein (µg/mL)", "LPS αβ, 6 h")),
    [w for w in ("ΔΔ", "5 μL", "≥ 4 °C", "R² = 0.99976", "Protein (µg/mL)", "LPS αβ, 6 h") if w not in txt],
)
ck(
    "the numbers are in it",
    all(w in txt for w in ("0.0641", "213", "19.2", "30.9 min", "1,990 bp", "86.73", "Spun 12 min")),
    [w for w in ("0.0641", "213", "19.2", "30.9 min", "1,990 bp", "86.73", "Spun 12 min") if w not in txt],
)
# the record page, the plain protocol PDF, one more run that is left half way
h.go("protocols", 500)
rid = pg.evaluate("Store.list('run')[0].id")
h.go("rec-" + rid, 700)
t = pg.inner_text("#main")
ck("record page shows names and checks", "LPS αβ, 6 h" in t and "not ticked" in t and "Invalid" not in t, t[:400])
pg.screenshot(path=S + "rec.png", full_page=True)
pg.evaluate("exportProtocolPDF(Store.get('prun'))")
pg.wait_for_timeout(2500)
f = pg.evaluate("__files.pop()")
d = base64.b64decode(f["c"])
x = pypdf.PdfReader(io.BytesIO(d))
ck(
    "protocol PDF has the photo and text",
    "Add 5 μL β-ME" in x.pages[0].extract_text() and sum(len(q.images) for q in x.pages) == 1,
    x.pages[0].extract_text()[:300],
)
h.go("p-prun", 800)
ck("past runs show on the protocol", "Past runs" in B(), B()[:300])
h.click("~Past runs", 600)
ck("one run opens straight away", pg.evaluate("location.hash").startswith("#rec-"))
ck("no page errors", not errs, errs)
bad = [r for r in h.results if not r[1]]
print(len(h.results) - len(bad), "ok", len(bad), "bad")
h.close()
