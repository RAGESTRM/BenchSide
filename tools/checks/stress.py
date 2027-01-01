"""Hard situations a lab phone gets into, one after another."""

import sys, json, time, base64

sys.path.insert(0, "/home/claude/tap")
from harness import H

S = "/home/claude/work/str_"
h = H("/tmp/x")
pg = h.pg
ck = h.check
pg.set_default_timeout(8000)
B = lambda: pg.evaluate(
    "document.querySelector('.bs-board')?document.querySelector('.bs-board').shadowRoot.querySelector('.dc-root').innerText:''"
)
st = lambda k: pg.evaluate("k=>BSBoards.current().state[k]", k)
M = lambda: pg.inner_text("#main")


def reload(w=1500):
    pg.reload()
    pg.wait_for_timeout(w)


old = set()


def quiet(n):
    e = [x for x in h.errs if "vibrate" not in x]
    s = [x for x in pg.evaluate("BSSafe.log().map(x=>x.t+x.where+': '+x.msg)") if x not in old and "restore: " not in x]
    old.update(s)
    ck(n + ": no errors", not e and not s, (e[:2], s[:3]))
    h.errs.clear()
    pg.evaluate("BSSafe.clear&&BSSafe.clear()")


PROT = """(ms,n)=>({id:'sp',kind:'protocol',name:'Stress',folder:null,desc:'',col:1,mats:[],samples:1,edited:Date.now(),nodes:[{id:'s1',kind:'step',parent:null,name:'Spin',desc:'',col:0,open:true,items:[{id:'t1',k:'timer',label:'Spin',ms}]},{id:'s2',kind:'step',parent:null,name:'Tick',desc:'',col:0,open:true,items:[{id:'c1',k:'samples'},{id:'q',k:'todo',rows:[{id:'r1',t:'Balance',done:false}]}]}]})"""


def start(ms, n, gap=0, names=()):
    pg.evaluate(f"([ms,gap])=>{{const p=({PROT})(ms); p.gap=gap; BSApp.put(p)}}", [ms, gap])
    h.go("home", 200)
    h.go("p-sp", 700)
    pg.evaluate("BSBoards.current().setState({pmode:'edit',sheet:null,clocks:{}})")
    pg.wait_for_timeout(200)
    h.click("~Run protocol", 400)
    for _ in range(30):
        if st("sampDraft") < n:
            h.click("More samples", 40)
    for _ in range(30):
        if st("sampDraft") > n:
            h.click("Fewer samples", 40)
    for i, nm in enumerate(names):
        h.setval(f"Name of sample {i + 1}", nm)
    h.click("Start run", 600)


# 1. reload and rotate in the middle of a staggered run
start(6000, 4, 2, ["A", "B", "C", "D"])
t0 = pg.evaluate("Date.now()")
h.click("Start in turn", 300)
pg.set_viewport_size({"width": 844, "height": 390})
pg.wait_for_timeout(500)
reload()
h.go("protocols", 800)
ck("run is still open after a reload", st("pmode") == "run" and len(st("clocks")) == 4, st("pmode"))
pg.set_viewport_size({"width": 390, "height": 844})
pg.evaluate("window.__a=[]; { const o=alarm; alarm=m=>{__a.push([m,Date.now()]); o(m)} }; void 0")
pg.wait_for_timeout(max(0, 13200 - (pg.evaluate("Date.now()") - t0)))
L = st("runLog")
fin = {e["label"]: e["at"] - t0 for e in L if e["what"] == "finished"}
ck(
    "every timer ends at its own time in spite of it",
    len(fin) == 4 and all(abs(fin[f"Spin · {k}"] - 6000 - 2000 * i) < 600 for i, k in enumerate("ABCD")),
    fin,
)
quiet("run and reload")
# 2. app closed while timers run out
start(3000, 3, 2)
t0 = pg.evaluate("Date.now()")
h.click("Start in turn", 200)
pg.goto("about:blank")
time.sleep(9)
pg.goto(h.base + "#protocols")
pg.wait_for_timeout(1800)
L = st("runLog")
fin = sorted(e["at"] - t0 for e in L if e["what"] == "finished")
ck(
    "closed meanwhile: the log still has the true times",
    len(fin) == 3 and all(abs(a - b) < 500 for a, b in zip(fin, (3000, 5000, 7000))),
    L,
)
ck("and nothing is left counting", not any(c["run"] for c in st("clocks").values()))
quiet("closed app")
# 3. pause and resume in the queue; restart; change the number of samples mid-run
start(5000, 3, 4)
h.click("Start in turn", 900)
h.click("Pause all", 300)
a = [c["acc"] for c in st("clocks").values()]
pg.wait_for_timeout(1500)
ck("paused clocks stand still", a == [c["acc"] for c in st("clocks").values()] and a[1] < 0 < a[0], a)
h.click("Start all", 200) if "Start all" in B() else h.click("~Start", 200)
pg.wait_for_timeout(700)
ck(
    "queue goes on where it was",
    -3400
    < pg.evaluate("()=>{const c=Object.values(BSBoards.current().state.clocks)[1]; return c.acc+Date.now()-c.t0}")
    < -1500,
    st("clocks"),
)
ck(
    "one tap starts a waiting sample now",
    h.click("Start now", 300) == "ok" and list(st("clocks").values())[1]["acc"] == 0,
)
h.click("3 samples", 400)
h.click("Fewer samples", 80)
h.click("Fewer samples", 80)
h.click("Apply", 400)
ck("fewer samples asks first", "running timers" in B() or "running timer?" in B())
h.click("Stop and apply", 400)
ck("fewer samples drops their clocks", len(st("clocks")) == 1 and B().count("Spin") >= 1, st("clocks"))
quiet("queue")
# 4. double taps on Next and Finish
start(60000, 2)
pg.evaluate(
    "()=>{const b=[...document.querySelector('.bs-board').shadowRoot.querySelectorAll('button')].filter(b=>/Next/.test(b.textContent)).pop(); b.click(); b.click(); }"
)
pg.wait_for_timeout(500)
ck("two quick taps move one step", st("pmode") == "run" and st("runIdx") == 1, (st("pmode"), st("runIdx")))
if st("pmode") == "run":
    pg.evaluate(
        "()=>{const f=()=>[...document.querySelector('.bs-board').shadowRoot.querySelectorAll('button')].filter(b=>/Finish|Next/.test(b.textContent)).pop(); const b=f(); b.click(); b.click(); }"
    )
    pg.wait_for_timeout(600)
n = pg.evaluate("Store.list('run').length")
ck("a quick double tap makes one record", n == 1, n)
quiet("double taps")
# 5. a full, broken or absent storage
pg.evaluate(
    "()=>{ const o=Storage.prototype.setItem; window.__o=o; Storage.prototype.setItem=function(){ throw new DOMException('full','QuotaExceededError') } }"
)
h.go("notes", 500)
h.click("New note", 500)
h.go("qpcr", 400)
pg.click("[data-x=ex]")
pg.wait_for_timeout(700)
ck("full storage: tools still work", "Fold" in M() or "Wells" in M(), M()[:200])
print(
    "  says:",
    pg.inner_text("#toastHost")[:160],
    "|",
    pg.evaluate("document.body.innerText.match(/[^.\\n]*(space|full|not saved|could not be saved)[^.\\n]*/i)"),
)
pg.evaluate("()=>{Storage.prototype.setItem=__o}")
h.errs.clear()
pg.evaluate("BSSafe.clear&&BSSafe.clear()")
reload()
h.go("home", 600)
ck("and the app opens again", "Good" in M() or len(M()) > 50)
h.errs.clear()
# 6. rubbish in the saved data
bad = [
    {"id": "z1", "kind": "assay", "tool": "qpcr"},
    {"id": "z2", "kind": "assay", "tool": "growth", "rows": None, "heads": 5},
    {"id": "z3", "kind": "assay", "tool": "digest", "seq": 7, "picks": "x"},
    {"id": "z4", "kind": "assay", "tool": "reader", "plates": {}},
    {"id": "z5", "kind": "assay", "tool": "nope"},
    {"id": "z6", "kind": "reagent"},
    {"id": "z7", "kind": "freezer", "rows": "a"},
    {"id": "z8", "kind": "run"},
    {"id": "z9", "kind": "run", "protocolId": "sp", "events": [None], "summary": {"steps": None}},
    {
        "id": "z10",
        "kind": "protocol",
        "nodes": [
            {"kind": "step"},
            None,
            {"id": "q", "kind": "step", "items": [{"k": "img"}, {"k": "pdf"}, {"k": "table"}, None]},
        ],
    },
    {"id": "z11", "kind": "dataset"},
    {"id": "z12", "kind": "assay", "tool": "kinetics", "rows": [[None, {}], 5], "heads": ["a", "b"]},
    {"id": "z13", "kind": "calevent"},
    {"id": "z14", "kind": "curve"},
    {"id": "z15", "kind": "note"},
    {"id": "z16", "kind": "protocol", "originals": 4, "sampleNames": "x", "gap": "y"},
]
pg.evaluate("b=>{ b.forEach(i=>{Store.items[i.id]=i}); Store.saveLocal(); }", bad)
reload()
for r in (
    [
        "home",
        "protocols",
        "tools",
        "calendar",
        "search",
        "bin",
        "data",
        "curve",
        "notes",
        "qpcr",
        "growth",
        "kinetics",
        "digest",
        "reader",
        "stock",
        "freezer",
    ]
    + ["x-z%d" % i for i in (1, 2, 3, 4, 5, 7, 12)]
    + ["rec-z8", "rec-z9", "p-z10", "p-z16", "ds-z11"]
):
    h.go(r, 450)
    dead = pg.evaluate(
        "()=>!!document.getElementById('oops')||(document.body.innerText.trim().length<20&&!document.querySelector('.bs-board'))"
    )
    ck(
        "damaged items, " + r,
        not dead and not [x for x in h.errs if "vibrate" not in x],
        (dead, h.errs[:2], pg.evaluate("BSSafe.log().slice(0,2).map(x=>x.msg)")),
    )
    h.errs.clear()
quiet("damaged items")
pg.evaluate(
    "()=>{BSSafe.clear&&BSSafe.clear(); Object.keys(Store.items).filter(k=>/^z\\d/.test(k)).forEach(k=>delete Store.items[k]); Store.saveLocal()}"
)
h.go("home")
pg.evaluate("BSReport.open({protocolId:'sp'})")
pg.wait_for_timeout(300)
ck("report opens after all that", pg.locator("#rpGo").count() == 1)
pg.keyboard.press("Escape")
# 7. big things
t = time.time()
pg.evaluate(
    "()=>{ const s=Array.from({length:200000},()=>'ACGT'[Math.random()*4|0]).join(''); Store.put({id:'big',kind:'assay',tool:'digest',name:'BAC',seq:s,circular:true,picks:['EcoRI','HindIII'],show:'all',lad:'0',createdAt:1},true) }"
)
h.go("x-big", 100)
pg.wait_for_function("document.querySelector('#main').innerText.includes('fragments')", timeout=20000)
d = time.time() - t
ck("200,000 bases digest in under 4 s", d < 4, d)
pg.evaluate("Store.remove('big')")
pg.evaluate(
    "()=>{ for(let i=0;i<1500;i++) Store.items['b'+i]={id:'b'+i,kind:i%3?'reagent':'note',name:'Item '+i,title:'Item '+i,amount:'2',unit:'mL',body:'x'.repeat(200),createdAt:i,updatedAt:i}; Store.saveLocal(); Store.emit() }"
)
for r in ["home", "stock", "notes", "search"]:
    t = pg.evaluate(
        "async r=>{const a=performance.now(); location.hash='#'+r; await new Promise(q=>setTimeout(q,0)); await new Promise(q=>requestAnimationFrame(()=>requestAnimationFrame(q))); return performance.now()-a}",
        r,
    )
    ck(f"{r} with 1,500 items opens quickly", t < 1200, t)
pg.fill("#q", "Item 14")
t = time.time()
pg.wait_for_timeout(200)
ck("search finds among them", "Item 14" in M())
pg.evaluate(
    "()=>{Object.keys(Store.items).filter(k=>/^b\\d+$/.test(k)).forEach(k=>delete Store.items[k]); Store.saveLocal()}"
)
# 8. backup with files, wiped, restored; and a rubbish backup
pg.evaluate(
    """async()=>{ const c=document.createElement('canvas'); c.width=640;c.height=480; c.getContext('2d').fillRect(9,9,99,99); const b=await new Promise(r=>c.toBlob(r)); const m=await BSFiles.add(new File([b],'x.png')); const p=Store.get('sp'); p.nodes[0].items.push({id:'im',k:'img',key:m.image.key,label:'pic',w:640,h:480}); Store.put(p,true); window.__k=m.image.key; window.__files=[]; saveFile=async(n,c)=>{__files.push([n,c]); return true}; exportBackup() }"""
)
pg.wait_for_timeout(700)
pg.click("[data-bko=all]")
pg.wait_for_timeout(1500)
bk = pg.evaluate("__files[0][1]")
k = pg.evaluate("__k")
pg.evaluate(
    "async()=>{ Object.keys(Store.items).forEach(k=>delete Store.items[k]); Store.saveLocal(); await BenchProjects.clear() }"
)
ck("wiped", pg.evaluate("async k=>!(await BSFiles.blob(k))&&!Store.get('sp')", k))
pg.evaluate("async t=>{ await restoreBackup(new File([t],'b.json')) }", bk)
pg.wait_for_timeout(900)
ck(
    "restore brings the protocol, the run and the photo",
    pg.evaluate("async k=>!!(await BSFiles.blob(k))&&!!Store.get('sp')&&Store.list('run').length>=1", k),
)
for junk in [
    "",
    "{}",
    "[1,2",
    '{"items":"no"}',
    '{"items":[null,{"id":"<x>","kind":"note"},{"id":"ok1","kind":"note","title":5}]}',
]:
    pg.evaluate("async t=>{ await restoreBackup(new File([t],'b.json')) }", junk)
h.go("notes", 500)
quiet("backup")
# 9. Bin and back, for a run, an analysis and a protocol with a photo
pg.evaluate(
    "()=>{Store.put(Object.assign({id:'q1',kind:'assay',tool:'qpcr',createdAt:1},BSExp.T.qpcr.example()),true)}"
)
h.go("x-q1", 500)
pg.evaluate("binWithUndo(Store.get('q1'))")
pg.wait_for_timeout(400)
h.go("bin", 500)
ck("bin lists it", "qPCR" in M() or "LPS" in M(), M()[:200])
h.go("x-q1", 500)
ck("a binned item does not open", "x-q1" not in pg.evaluate("location.hash"), pg.evaluate("location.hash"))
quiet("bin")
bad = [r for r in h.results if not r[1]]
print(len(h.results) - len(bad), "ok", len(bad), "bad")
h.close()
