"""Anything you can tap that stays under the bottom bar after scrolling as far as the page goes. usage: covered.py [WxH,WxH]"""

import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H

SZ = [
    tuple(map(int, x.split("x")))
    for x in (sys.argv[1] if len(sys.argv) > 1 else "320x568,360x640,390x844,418x727,886x717,820x1180,1005x717").split(
        ","
    )
]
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
    "reader",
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
ALL = "const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o};"
EX = (
    "()=>{"
    + ALL
    + r" const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&(e.dataset.x==='ex'||/^\+?\s*(Example |Load example)/.test((e.innerText||e.textContent||'').trim()))&&e.getBoundingClientRect().width); if(b) b.click(); return !!b}"
)
END = (
    "()=>{"
    + ALL
    + "all(document,[]).forEach(e=>{const s=getComputedStyle(e); if(/auto|scroll/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+2&&e.clientHeight>innerHeight*.45) e.scrollTop=1e6}); scrollTo(0,1e6)}"
)
JS = (
    "()=>{"
    + ALL
    + r""" const nav=document.querySelector('nav.tabs'), n=nav.getBoundingClientRect(), out=[]; if(n.width<200) return ['rail'];
 const inNav=e=>nav.contains(e), hid=e=>{let x=e; while(x){const s=getComputedStyle(x); if(s.visibility==='hidden'||s.display==='none'||+s.opacity<.1||s.pointerEvents==='none') return true; x=x.parentElement||(x.getRootNode().host||null)} return false};
 for(const e of all(document.body,[])){ if(inNav(e)||!e.matches('button,a[href],[role=button],input,select,textarea,[role=switch],[role=slider]')) continue; const r=e.getBoundingClientRect(); if(r.width<8||r.height<8||r.right<=0||r.left>=innerWidth) continue;
  const vis=Math.min(r.bottom,innerHeight)-Math.max(r.top,0), under=Math.min(r.bottom,innerHeight+400)-Math.max(r.top,n.top-2); if(under>Math.min(10,r.height*.3)&&r.top<innerHeight+300&&!hid(e)) { let p=e.parentElement||e.getRootNode().host, clip=false; while(p){const s=getComputedStyle(p), q=p.getBoundingClientRect(); if(/auto|scroll|hidden/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2&&q.bottom<n.top+4){clip=true;break} p=p.parentElement||(p.getRootNode().host||null)} if(!clip) out.push(((e.getAttribute('aria-label')||e.textContent||e.placeholder||e.tagName).trim().slice(0,28))+' '+Math.round(r.top)+'-'+Math.round(r.bottom)+' bar '+Math.round(n.top)) } } return out }"""
)
h = H("/tmp/x")
pg = h.pg
bad = 0
first = True
for W, HH in SZ:
    pg.set_viewport_size({"width": W, "height": HH})
    pg.wait_for_timeout(200)
    for r in LISTS + OTHER:
        h.go("#tools", 120)
        h.go("#" + r, 350)
        for state in (r, r + " open") if r in LISTS else (r,):
            if state != r:
                if first:
                    ok = pg.evaluate(EX)
                else:
                    ok = pg.evaluate(
                        "()=>{"
                        + ALL
                        + " const b=all(document,[]).find(e=>e.matches('[data-open],main [role=button][aria-label],.pm-card,.gl-card')&&e.getBoundingClientRect().width); if(b) b.click(); return !!b}"
                    )
                if not ok:
                    continue
                pg.wait_for_timeout(1300 if first else 700)
            pg.evaluate(END)
            pg.wait_for_timeout(250)
            o = pg.evaluate(JS)
            if o and o != ["rail"]:
                bad += 1
                print(f"{W}x{HH}", state, len(o), o[:3])
    first = False
print("screens with something stuck under the bar:", bad, h.errs[:3])
h.close()
