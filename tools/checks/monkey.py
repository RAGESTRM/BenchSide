"""Random taps and rubbish input on every screen. usage: monkey.py seed steps [routes...]"""

import sys, json, random, time

sys.path.insert(0, "/home/claude/tap")
import harness
from harness import H

seed = int(sys.argv[1])
steps = int(sys.argv[2])
only = sys.argv[3:]
R = [
    "tools",
    "calc-molarity",
    "calc-dilution",
    "calc-serial",
    "cells",
    "blood",
    "calc-mix",
    "calc-buffer",
    "culture",
    "plates",
    "protocols",
    "timer",
    "counter",
    "eq",
    "curve",
    "notes",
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
    "settings",
    "search",
    "calendar",
    "calc-sci",
    "home",
    "gel",
    "photo-measure",
    "calc-curve",
    "qpcr",
    "growth",
    "kinetics",
    "digest",
    "reader",
    "stock",
    "freezer",
    "account",
]
SIZES = [(390, 844), (320, 640), (844, 390), (820, 1180), (1180, 820), (600, 960)]
MONKEY = r"""
(() => { if (window.__mk) return; window.open=()=>null; window.alert=()=>{}; window.confirm=()=>window.__rnd()<.5; window.prompt=()=>window.__rnd()<.5?null:'zz <b>"\'&';
 let s=SEED; window.__rnd=()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 };
 HTMLInputElement.prototype.showPicker=function(){}; const oc=HTMLInputElement.prototype.click; HTMLInputElement.prototype.click=function(){ if(this.type==='file') return; return oc.call(this) };
 const oa=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download||/^(blob|http|mailto)/.test(this.getAttribute('href')||'')) return; return oa.call(this) };
 document.addEventListener('click',e=>{ const p=e.composedPath().find(x=>x.tagName==='A'); if(p){const h=p.getAttribute('href')||''; if(/^(http|mailto|blob|tel)/.test(h)||p.download) e.preventDefault(); } },true);
 window.__rej=[]; addEventListener('unhandledrejection',e=>{ const t=String(e.reason&&e.reason.stack||e.reason); __rej.push(t.slice(0,400)) });
 const all=(root,out)=>{ root.querySelectorAll('*').forEach(e=>{ out.push(e); if(e.shadowRoot) all(e.shadowRoot,out) }); return out };
 const VALS=['','0','-1','1e999','abc','0.0000001','999999999999','1/0','NaN','🧪🧫','<img src=x onerror=throw1>','a'.repeat(3000),'12,5','1.2.3','٣',' ','5','37','100','Sample 1','H2O','C6H12O6','ATGCATGC','Ω','=1+','sin(','2^2^2^2^2'];
 window.__mk=()=>{ const r=__rnd; const vis=all(document,[]).filter(e=>{ if(!e.matches('button,a[href],[role=button],[role=tab],[role=switch],[role=slider],input,textarea,select,summary,[data-dc-click],[contenteditable=true]')) return false; if(e.disabled) return false; const q=e.getBoundingClientRect(); if(!q.width||!q.height||q.bottom<0||q.top>innerHeight||q.right<0||q.left>innerWidth) return false;
     if(e.closest('nav.tabs')&&r()>.04) return false; const t=(e.getAttribute('href')||''); if(/^(http|mailto|tel)/.test(t)) return false; return true });
   // only what is really on top
   const top=vis.filter(e=>{ const q=e.getBoundingClientRect(); let x=Math.min(innerWidth-1,Math.max(0,q.left+q.width/2)), y=Math.min(innerHeight-1,Math.max(0,q.top+q.height/2)); let h=document.elementFromPoint(x,y); while(h&&h.shadowRoot){const n=h.shadowRoot.elementFromPoint(x,y); if(!n||n===h) break; h=n} let p=h; while(p){ if(p===e) return true; p=p.parentNode||p.host } return e.contains(h) });
   const list=top.length?top:vis; if(!list.length) return 'nothing';
   const e=list[Math.floor(r()*list.length)]; const name=e.tagName+':'+(e.getAttribute('aria-label')||e.textContent||e.id||'').replace(/\s+/g,' ').trim().slice(0,50);
   if(e.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=button]),textarea')){ const v=VALS[Math.floor(r()*VALS.length)]; e.focus(); try{e.value=v}catch(x){} e.dispatchEvent(new Event('input',{bubbles:true,composed:true})); e.dispatchEvent(new Event('change',{bubbles:true,composed:true})); if(r()<.4) e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,composed:true})); if(r()<.7) e.blur(); return name+' = '+v.slice(0,20) }
   if(e.matches('input[type=range]')){ e.value=+e.min+(e.max-e.min)*r(); e.dispatchEvent(new Event('input',{bubbles:true,composed:true})); e.dispatchEvent(new Event('change',{bubbles:true,composed:true})); return name+' range' }
   if(e.matches('input[type=color]')){ e.value='#'+Math.floor(r()*16777215).toString(16).padStart(6,'0'); e.dispatchEvent(new Event('input',{bubbles:true,composed:true})); e.dispatchEvent(new Event('change',{bubbles:true,composed:true})); return name+' color'}
   if(e.tagName==='SELECT'){ e.selectedIndex=Math.floor(r()*e.options.length); e.dispatchEvent(new Event('input',{bubbles:true,composed:true})); e.dispatchEvent(new Event('change',{bubbles:true,composed:true})); return name+' sel'}
   if(e.matches('input[type=file]')) return 'file skip';
   const q=e.getBoundingClientRect(), o={bubbles:true,composed:true,cancelable:true,clientX:q.left+q.width/2,clientY:q.top+q.height/2,pointerId:1,isPrimary:true,button:0};
   try{ e.dispatchEvent(new PointerEvent('pointerdown',{...o,buttons:1})); if(r()<.15){ for(let k=1;k<6;k++) e.dispatchEvent(new PointerEvent('pointermove',{...o,buttons:1,clientX:o.clientX+k*(r()*30-15),clientY:o.clientY+k*(r()*30-15)})) } e.dispatchEvent(new PointerEvent('pointerup',o)); }catch(x){ __rej.push('pointer '+x) }
   if(e.isConnected){ if(e.click) e.click(); else e.dispatchEvent(new MouseEvent('click',o)) } return name };
})()
"""
t0 = time.time()
found = {}
rng = random.Random(seed)
for r in R:
    if only and r not in only:
        continue
    h = H("/tmp/x")
    pg = h.pg
    pg.set_default_timeout(20000)
    w = rng.choice(SIZES)
    pg.set_viewport_size({"width": w[0], "height": w[1]})
    pg.evaluate(MONKEY.replace("SEED", str(rng.randint(1, 10**9))))
    pg.evaluate("r=>{location.hash='#'+r}", r)
    pg.wait_for_timeout(700)
    log = []
    seen = 0
    hung = False
    navs = []
    base = h.base.split("#")[0]
    pg.on("framenavigated", lambda f: f == pg.main_frame and (f.url.split("#")[0] != base) and navs.append(f.url))
    pg.on("load", lambda *_: navs.append("RELOAD"))
    # open the example half of the time
    if rng.random() < 0.6:
        pg.evaluate(
            r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&/^Example /.test((e.textContent||'').trim())); if(b) b.click() }"""
        )
        pg.wait_for_timeout(500)
        log.append("EXAMPLE")
    for i in range(steps):
        x = rng.random()
        try:
            if x < 0.02:
                s = rng.choice(SIZES)
                pg.set_viewport_size({"width": s[0], "height": s[1]})
                log.append("size %dx%d" % s)
            elif x < 0.035:
                pg.evaluate("()=>document.documentElement.setAttribute('data-theme',__rnd()<.5?'dark':'light')")
                log.append("theme")
            elif x < 0.06:
                pg.keyboard.press(rng.choice(["Escape", "Enter", "Tab", "Backspace", "ArrowDown"]))
                log.append("key")
            elif x < 0.08:
                pg.evaluate("()=>{ window.BSApp&&BSApp.back&&BSApp.back() }")
                log.append("BACK")
            elif x < 0.1:
                pg.evaluate("r=>{location.hash='#'+r}", r)
                log.append("GO " + r)
            else:
                log.append(pg.evaluate("()=>window.__mk?window.__mk():'reloaded'"))
        except Exception as ex:
            log.append("EXC " + str(ex)[:120])
            if "Timeout" in str(ex):
                hung = True
            try:
                pg.wait_for_load_state()
                pg.evaluate(MONKEY.replace("SEED", str(rng.randint(1, 10**9))))
            except Exception as e2:
                log.append("EXC2 " + str(e2)[:80])
        if navs:
            print("NAV", r, i, navs[:3], "<-", " | ".join(map(str, log[-5:])), flush=True)
            if any(n != "RELOAD" for n in navs):
                pg.goto(h.base + "#" + r)
                pg.wait_for_timeout(600)
                pg.evaluate(MONKEY.replace("SEED", str(rng.randint(1, 10**9))))
            navs.clear()
        if log[-1] == "reloaded":
            pg.wait_for_timeout(300)
            pg.evaluate(MONKEY.replace("SEED", str(rng.randint(1, 10**9))))
        pg.wait_for_timeout(15 if i % 8 else 60)
        rej = pg.evaluate("()=>{const x=window.__rej||[]; window.__rej=[]; return x}")
        new = h.errs[seen:] + rej
        seen = len(h.errs)
        for e in new:
            k = e[:140]
            if k not in found:
                found[k] = (r, log[-6:])
                print("ERR", r, i, e[:260].replace("\n", " "), "\n    <-", " | ".join(map(str, log[-6:])), flush=True)
    blank = pg.evaluate(
        "()=>{ let n=document.body.innerText.trim().length; document.querySelectorAll('*').forEach(e=>{ if(e.shadowRoot) n+=e.shadowRoot.textContent.length }); return n }"
    )
    if blank < 200:
        print("BLANK", r, blank, log[-6:])
    h.close()
print("done seed", seed, "distinct errors", len(found), "secs", round(time.time() - t0))
