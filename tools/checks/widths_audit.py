"""Every page and every menu at one phone width: how each text breaks, what is cut off, what runs into what. usage: audit.py WxH out.json"""

import sys, json, re, time, os

sys.path.insert(0, "/home/claude/tap")
from harness import H

W, HH = map(int, sys.argv[1].split("x"))
out = sys.argv[2]
only = sys.argv[3:]
ALL = "const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const E=all(document,[]);"
EX = (
    "()=>{"
    + ALL
    + "const b=E.find(e=>e.tagName==='BUTTON'&&/^(\\+ ?)?(Recommended)?\\s*(\\+ ?)?(Example |Load example)/.test((e.innerText||'').trim())&&e.getBoundingClientRect().width); if(b){b.click();return true} return false}"
)
MEAS = (
    "()=>{"
    + ALL
    + r"""
 const up=e=>e.parentElement||(e.getRootNode().host||null), out=[]; const W=innerWidth,Hh=innerHeight;
 for(const e of E){ if(['SCRIPT','STYLE','OPTION','NOSCRIPT','TITLE'].includes(e.tagName)) continue; const tn=[...e.childNodes].filter(n=>n.nodeType===3&&n.data.trim()); if(!tn.length||!e.checkVisibility||!e.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
  const g=document.createRange(); g.setStart(tn[0],0); g.setEnd(tn[tn.length-1],tn[tn.length-1].length); const rs=[...g.getClientRects()].filter(q=>q.width>1); if(!rs.length) continue;
  const lines=new Set(rs.map(q=>Math.round(q.bottom/6))).size, L=Math.min(...rs.map(q=>q.left)), R=Math.max(...rs.map(q=>q.right)), T=Math.min(...rs.map(q=>q.top)), B=Math.max(...rs.map(q=>q.bottom));
  let cut='', p=e, sc=false, btn=null; while(p&&p!==document.body){ const s=getComputedStyle(p), q=p.getBoundingClientRect(); if(/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+2) sc=true; if(!sc&&/hidden|clip/.test(s.overflowX)&&(R>q.right+1.5||L<q.left-1.5)) cut=cut||'cut'; if(!btn&&/BUTTON/.test(p.tagName)) btn=q; p=up(p); }
  if(!sc&&!cut&&(R>W+1||L<-1)&&T<Hh&&B>0) cut='off screen'; if(btn&&(R>btn.right-1||L<btn.left+1||B>btn.bottom+1||T<btn.top-1)&&!cut) cut='spills out of its button';
  const cs=getComputedStyle(e); if(cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1) cut='shortened with dots';
  out.push({t:tn.map(n=>n.data.trim()).join(' ').slice(0,70),n:lines,cut,r:[L,T,R,B].map(Math.round)}) }
 // controls hanging over the edge
 for(const e of E){ if(!e.matches('button,input,select,a,[role=button]')) continue; if(!e.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue; const q=e.getBoundingClientRect(); if(q.width<8||q.top>Hh||q.bottom<0) continue; let p=up(e),sc=false,cut=''; while(p&&p!==document.body){const s=getComputedStyle(p),k=p.getBoundingClientRect(); if(/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth+2) sc=true; if(!sc&&/hidden|clip/.test(s.overflowX)&&q.right>k.right+2) cut='control cut off'; p=up(p)} if(!sc&&q.right>W+2&&q.left<W) cut='control off screen'; if(cut) out.push({t:'['+((e.getAttribute('aria-label')||e.innerText||e.placeholder||e.tagName)).replace(/\s+/g,' ').slice(0,50)+']',n:0,cut,r:[q.left,q.top,q.right,q.bottom].map(Math.round)}) }
 return out }"""
)
BTN = (
    "()=>{"
    + ALL
    + r"""const Hh=innerHeight;return E.map((e,i)=>[e,i]).filter(([e])=>e.matches('button,[role=button],select')&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!e.disabled&&!e.closest('nav')).map(([e,i])=>{const q=e.getBoundingClientRect();return {i,l:((e.getAttribute('aria-label')||e.innerText||'')+'').replace(/\s+/g,' ').trim().slice(0,50),pop:e.getAttribute('aria-haspopup')||'',ok:q.width>5&&q.top<Hh*4}}).filter(x=>x.ok&&x.l)}"""
)
CLICK = (
    "(l)=>{"
    + ALL
    + r"""const e=E.find(e=>e.matches('button,[role=button]')&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&!e.closest('nav')&&((e.getAttribute('aria-label')||e.innerText||'')+'').replace(/\s+/g,' ').trim().slice(0,50)===l); if(!e) return false; e.click(); return true}"""
)
# the font and text size choices would change every page after Settings
SKIP = re.compile(
    r"^(.{0,2}|\d[\d.,× ]*|Back|Close.*|Cancel|.*(Delete|Remove|Clear|Sign|Google|Send|Assistant|Ask|Record|camera|photo|Export|Save|Share|Download|PDF|CSV|Test|Forget|backup|Play|Stop|Start|Pause|Reset|Another greeting|Undo).*|(Figtree|Atkinson|Nunito|Plex|Newsreader).*|Small|Normal|Large|Extra large)$",
    re.I,
)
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
    "qpcr",
    "growth",
    "kinetics",
    "digest",
    "platereader",
    "stock",
    "freezer",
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
h = H("/tmp/aud%d" % W)
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
pg.add_init_script("Math.random=()=>0.42")
res = {}
t0 = time.time()
sig = lambda: pg.evaluate(
    "()=>{"
    + ALL
    + "return location.hash+'|'+E.filter(e=>/^(BUTTON|H1|H2)$/.test(e.tagName)&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>(e.innerText||'').slice(0,12)).join('~')}"
)


def rec(k):
    m = pg.evaluate(MEAS)
    res[k] = m


def state(r, ex):
    pg.keyboard.press("Escape")
    h.go("#tools", 120)
    h.go("#" + r, 450)
    if ex:
        got = pg.evaluate(EX)
        pg.wait_for_timeout(900 if got else 50)


def crawl(r, name, ex):
    try:
        state(r, ex)
        rec(name)
        base = sig()
        seen = set()
        for b in pg.evaluate(BTN):
            if b["l"] in seen or SKIP.match(b["l"]) or len(seen) >= (26 if r != "calc-sci" else 14):
                continue
            seen.add(b["l"])
            if sig() != base:
                state(r, ex)
            if not pg.evaluate(CLICK, b["l"]):
                continue
            pg.wait_for_timeout(330)
            if sig() != base:
                rec(name + " > " + b["l"])
            pg.keyboard.press("Escape")
            pg.wait_for_timeout(120)
    except Exception as e:
        res[name + " ERROR"] = str(e)[:200]


for r in LISTS + OTHER:
    if only and r not in only:
        continue
    crawl(r, r, False)
    if r in LISTS + ["timer", "data"]:
        crawl(r, r + " (open)", True)
    json.dump({"w": W, "res": res, "errs": h.errs, "t": time.time() - t0}, open(out, "w"))
    print(r, len(res), round(time.time() - t0), flush=True)


def deep(r, ex, first, n=22):
    try:

        def op():
            state(r, ex)
            for f in first:
                if not pg.evaluate(CLICK, f):
                    return False
                pg.wait_for_timeout(400)
            return True

        if not op():
            res[r + " > " + " > ".join(first) + " ERROR"] = "not found"
            return
        base = sig()
        seen = set()
        for b in pg.evaluate(BTN):
            if b["l"] in seen or SKIP.match(b["l"]) or len(seen) >= n:
                continue
            seen.add(b["l"])
            if sig() != base:
                op()
            if pg.evaluate(CLICK, b["l"]):
                pg.wait_for_timeout(330)
                if sig() != base:
                    rec(r + " > " + " > ".join(first) + " > " + b["l"])
    except Exception as e:
        res[r + " deep ERROR"] = str(e)[:200]


if not only or "deep" in only:
    deep("calendar", False, ["Add"])
    deep("protocols", True, ["New step"])
    deep("settings", False, ["Account settings"])
    json.dump({"w": W, "res": res, "errs": h.errs, "t": time.time() - t0}, open(out, "w"))
print("errors", h.errs[:5])
h.close()
