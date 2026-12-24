"""A person using the app for a long time: real mouse and keyboard, messy typing, double taps, back, reloads, rotation,
dark mode and colours, on a store that is already full of oddly named things. After every action the screen is read:
no script errors, nothing like NaN or undefined on show, nothing wider than the screen, and saved items do not vanish.
usage: human.py seed steps [routes...]"""

import sys, random, time, re

sys.path.insert(0, "/home/claude/tap")
from harness import H

seed, steps = int(sys.argv[1]), int(sys.argv[2])
only = sys.argv[3:]
rng = random.Random(seed)
ROUTES = "home protocols tools settings account sync bin search calendar scan ask qpcr growth kinetics digest reader stock freezer data curve notes calc-sci calc-molarity calc-dilution calc-serial calc-convert calc-mix calc-buffer cells blood culture plates timer counter eq colonies seq gel photo-measure lib-aa lib-codon lib-ladder lib-ptable".split()
SIZES = [(390, 844), (360, 640), (412, 915), (844, 390), (820, 1180), (1180, 820), (320, 640)]
WORDS = [
    "12",
    "0.5",
    "1,5",
    "0,045",
    "-3",
    "1e5",
    "1e999",
    "abc",
    "10 µL",
    "",
    "   ",
    "Sample 1",
    "ΔΔCt α≥β",
    "🧪🧫",
    "<b>x</b>",
    "'\"&<>",
    "عينة 3",
    "സാമ്പിൾ",
    "a" * 180,
    "ATGCGTACGAATTC",
    "GAPDH",
    "2026-02-30",
    "1/0",
    "100000",
    "0",
    "5 min",
    "http://x.y",
    "=SUM(A1)",
    "%",
    "\\",
    "null",
    "undefined?",
]
h = H("/tmp/x")
pg = h.pg
pg.set_default_timeout(4000)
t0 = time.time()
found = {}
SEED = r"""()=>{ const N=['Plasmid prep','ΔΔ "odd" <i>name</i>','സാമ്പിൾ പ്രോട്ടോക്കോൾ','🧫 plate','x'.repeat(140),"O'Brien & sons",'']; const now=Date.now();
 for(let i=0;i<60;i++){ const p=exampleProtocol(); p.id='hp'+i; p.title=N[i%7]+(i%7===6?'':' '+i); p.updatedAt=now-i*36e5; Store.items[p.id]=p; }
 for(const id of ['qpcr','growth','kinetics','digest','reader']) for(let i=0;i<8;i++) Store.items['ha'+id+i]=Object.assign({id:'ha'+id+i,kind:'assay',tool:id,createdAt:now-i*1e6,updatedAt:now-i*1e6},BSExp.T[id].example(),{name:N[i%7]});
 for(let i=0;i<40;i++) Store.items['hd'+i]={id:'hd'+i,kind:'dataset',name:N[i%7],createdAt:now,columns:['Dose','R1','R2'],rows:Array.from({length:3+i},(_,k)=>[String(k),String(k*1.1),k%5?String(k*.9):'']),chart:{type:'auto'}};
 for(let i=0;i<120;i++) Store.items['hr'+i]={id:'hr'+i,kind:'reagent',name:N[i%7]||'Reagent',amount:String(i%9),unit:'tubes',low:'2',expiry:['2026-12-20','2027-01-05','','2028-02-29','bad'][i%5],place:'Shelf '+i,createdAt:now};
 Store.items['hf']={id:'hf',kind:'freezer',name:'Box 1',rows:9,cols:9,cells:{},createdAt:now};
 for(let i=0;i<30;i++) Store.items['hn'+i]={id:'hn'+i,kind:'note',title:N[i%7],name:N[i%7],body:'line one\nline two '+i,createdAt:now};
 Store.saveLocal(); Store.emit(); return Object.keys(Store.items).length }"""
WATCH = r"""()=>{ window.__rej=[]; addEventListener('unhandledrejection',e=>__rej.push(String(e.reason&&e.reason.stack||e.reason).slice(0,300))); window.open=()=>null; window.confirm=()=>true; window.prompt=()=>null; window.alert=()=>{}; try{Object.defineProperty(navigator,'share',{value:async()=>{}})}catch(e){} document.addEventListener('click',e=>{const a=e.composedPath().find(x=>x.tagName==='A'); if(a&&/^(http|mailto|tel)/.test(a.getAttribute('href')||'')) e.preventDefault()},true); }"""
TARGETS = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const out=[];
 all(document,[]).forEach(e=>{ if(!e.matches('button,a[href],[role=button],[role=tab],[role=switch],[role=radio],input:not([type=file]),textarea,select,summary,label')||e.disabled) return; const q=e.getBoundingClientRect(); if(q.width<4||q.height<4) return; const x=q.left+q.width/2,y=q.top+q.height/2; if(x<0||y<0||x>=innerWidth||y>=innerHeight) return;
  let t=document.elementFromPoint(x,y); while(t&&t.shadowRoot){const n=t.shadowRoot.elementFromPoint(x,y); if(!n||n===t) break; t=n} let p=t,ok=false; while(p){ if(p===e){ok=true;break} p=p.parentNode||p.host } if(!ok) return;
  out.push([Math.round(x),Math.round(y),e.localName,e.type||'',(e.getAttribute('aria-label')||e.textContent||e.placeholder||'').replace(/\s+/g,' ').trim().slice(0,40),e.closest('nav.tabs')?1:0]) }); return out }"""
READ = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; let bad='',wide=''; const L=all(document,[]);
 for(const e of L){ if(/^(script|style|title|option)$/i.test(e.localName)||!e.childNodes.length) continue; for(const n of e.childNodes) if(n.nodeType===3){ const m=/\bNaN\b|\bundefined\b(?!\?)|\[object |\bInfinity\b|Invalid Date/.exec(n.nodeValue); if(m&&!e.closest('textarea,#sheetBg pre,.msg')){ const q=e.getBoundingClientRect(); if(q.width&&q.height){ bad=m[0]+' in <'+e.localName+'> '+n.nodeValue.trim().slice(0,70) } } } }
 const de=document.documentElement; if(de.scrollWidth>innerWidth+1) wide='page '+de.scrollWidth+' of '+innerWidth; const m=document.querySelector('#main'); if(m&&m.getClientRects().length&&m.scrollWidth>m.clientWidth+1&&getComputedStyle(m).overflowX==='visible') wide='main '+m.scrollWidth+' of '+m.clientWidth;
 const s=(window.BSSafe&&BSSafe.log()||[]).map(x=>x.where+': '+x.msg); const rej=window.__rej||[]; window.__rej=[]; const oops=!!document.getElementById('oops'); return {bad,wide,safe:s,rej,oops,n:Object.keys(Store.items).length,html:!!all(document,[]).find(e=>e.localName==='i'&&e.textContent==='name'&&e.childNodes.length===1&&!e.className)} }"""
print("items:", pg.evaluate(SEED))
pg.reload()
pg.wait_for_timeout(1500)
pg.evaluate(WATCH)
trail = []
seen = 0
known = set()


def note(kind, msg):
    k = (kind + ":" + re.sub(r"\d+", "#", msg))[:130]
    if k in found:
        return
    found[k] = 1
    f = f"/home/claude/work/hum_{seed}_{len(found)}.png"
    try:
        pg.screenshot(path=f)
    except Exception:
        pass
    print(
        "FOUND",
        kind,
        msg[:330].replace("\n", " "),
        "\n    at",
        pg.evaluate("location.hash"),
        pg.viewport_size,
        "\n    after",
        " | ".join(trail[-7:]),
        "\n    ",
        f,
        flush=True,
    )


def look():
    global seen
    r = pg.evaluate(READ)
    for e in h.errs[seen:]:
        note("error", e)
    seen = len(h.errs)
    for e in r["rej"]:
        note("promise", e)
    for e in r["safe"]:
        if e not in known:
            known.add(e)
            note("log", e)
    if r["bad"]:
        note("text", r["bad"])
    if r["wide"]:
        pg.wait_for_timeout(450)
        w = pg.evaluate(READ)["wide"]  # not while a page slides in
        if w:
            note("wide", w)
    if r["oops"]:
        note("oops", "the error card")
    if r["html"]:
        note("html", "a name was drawn as HTML")


n = 0
last = None
while n < steps:
    n += 1
    x = rng.random()
    try:
        if n % 14 == 1 or x < 0.03:
            r = rng.choice(only or ROUTES)
            if r in ("qpcr", "growth", "kinetics", "digest", "reader") and rng.random() < 0.5:
                r = f"x-ha{r}{rng.randrange(8)}"
            if r == "protocols" and rng.random() < 0.6:
                r = f"p-hp{rng.randrange(60)}"
            if r == "data" and rng.random() < 0.6:
                r = f"ds-hd{rng.randrange(40)}"
            pg.evaluate("r=>{location.hash='#'+r}", r)
            trail.append("GO " + r)
            pg.wait_for_timeout(420)
        elif x < 0.06:
            s = rng.choice(SIZES)
            pg.set_viewport_size({"width": s[0], "height": s[1]})
            trail.append("SIZE %dx%d" % s)
            pg.wait_for_timeout(200)
        elif x < 0.075:
            pg.evaluate(
                "t=>{setPref('theme',t); document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light'); render()}",
                rng.choice(["dark", "light"]),
            )
            trail.append("THEME")
        elif x < 0.1:
            pg.go_back(wait_until="commit")
            trail.append("BACK")
            pg.wait_for_timeout(350)
            "index.html" in pg.url or pg.goto(h.base + "#home")
        elif x < 0.11:
            pg.reload()
            pg.wait_for_timeout(1100)
            pg.evaluate(WATCH)
            trail.append("RELOAD")
        elif x < 0.15:
            pg.mouse.wheel(0, rng.choice([400, 1500, -900]))
            trail.append("SCROLL")
            pg.wait_for_timeout(150)
        elif x < 0.17:
            k = rng.choice(["Escape", "Enter", "Tab", "Backspace"])
            pg.keyboard.press(k)
            trail.append("KEY " + k)
        else:
            T = pg.evaluate(TARGETS)
            T = [t for t in T if not t[5] or rng.random() < 0.1]
            if not T:
                trail.append("nothing to tap")
                continue
            t = rng.choice(T)
            name = f"{t[2]}:{t[4]}"
            if t[2] in ("input", "textarea") and t[3] not in (
                "checkbox",
                "radio",
                "range",
                "color",
                "button",
                "submit",
            ):
                w = rng.choice(WORDS)
                pg.mouse.click(t[0], t[1])
                pg.keyboard.press("Control+A") if rng.random() < 0.6 else None
                pg.keyboard.insert_text(w) if len(w) > 12 else pg.keyboard.type(w)
                trail.append(f"TYPE {w[:16]!r} in {name}")
                if rng.random() < 0.3:
                    pg.keyboard.press("Enter")
            elif rng.random() < 0.12:
                pg.mouse.dblclick(t[0], t[1])
                trail.append("DOUBLE " + name)
            elif rng.random() < 0.06:
                pg.mouse.move(t[0], t[1])
                pg.mouse.down()
                pg.mouse.move(t[0] + rng.randint(-90, 90), t[1] + rng.randint(-60, 60), steps=4)
                pg.mouse.up()
                trail.append("DRAG " + name)
            else:
                pg.mouse.click(t[0], t[1])
                trail.append("TAP " + name)
            pg.wait_for_timeout(rng.choice([30, 90, 300]))
        look()
    except Exception as e:
        m = str(e).split("\n")[0][:160]
        trail.append("EXC " + m)
        if "context was destroyed" in m or "navigat" in m:
            pg.wait_for_timeout(900)
            pg.evaluate(WATCH)
        else:
            note("stuck", m)
        if "about:blank" in pg.url or "index.html" not in pg.url:
            pg.goto(h.base + "#home")
            pg.wait_for_timeout(900)
            pg.evaluate(WATCH)
r = pg.evaluate("()=>Object.keys(Store.items).filter(k=>/^h[padrn]/.test(k)).length")
print(
    f"seed {seed}: {n} actions in {round(time.time() - t0)} s, {len(found)} different problems, {r} of the first items still there"
)
h.close()
