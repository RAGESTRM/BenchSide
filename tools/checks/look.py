"""Measure every screen: overflow, clipped text, small or covered buttons, poor contrast. usage: look.py WxH[,WxH] [dark]"""

import sys, json, collections

sys.path.insert(0, "/home/claude/tap")
from harness import H

SZ = [tuple(map(int, x.split("x"))) for x in sys.argv[1].split(",")]
dark = "dark" in sys.argv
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
    "qpcr",
    "growth",
    "kinetics",
    "digest",
    "reader",
    "stock",
    "freezer",
]
EX = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&/^\+?\s*(Example |Load example)/.test((e.innerText||e.textContent||'').trim())); if(b){ b.click(); return true} return false }"""
JS = r"""()=>{ const W=innerWidth,H=innerHeight,out=[]; const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const E=all(document.body,[]);
 const up=e=>e.parentElement||(e.getRootNode().host||null); const nm=e=>(e.tagName+' '+(e.getAttribute('aria-label')||e.textContent||'').replace(/\s+/g,' ').trim()).slice(0,44);
 if(document.documentElement.scrollWidth>W+1) out.push(['PAGE OVERFLOW',document.documentElement.scrollWidth]);
 const P=c=>{const m=c.match(/[\d.]+/g); return m?m.map(Number):[0,0,0,0]}; const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*f[0]+.7152*f[1]+.0722*f[2]};
 const bgOf=e=>{ const st=[]; let x=e; while(x){ const s=getComputedStyle(x); if(s.backgroundImage!=='none'&&/gradient|url/.test(s.backgroundImage)) return null; const c=P(s.backgroundColor); const a=c.length>3?c[3]:1; if(a>0){ st.push([c,a]); if(a>=1) break;} x=up(x)} let r=[255,255,255]; if(st.length&&st[st.length-1][1]>=1) r=st.pop()[0]; else return null; while(st.length){const [c,a]=st.pop(); r=r.map((v,i)=>v*(1-a)+c[i]*a)} return r };
 const vis=e=>{const r=e.getBoundingClientRect(); if(!r.width||!r.height||r.bottom<=0||r.top>=H) return null; let x=e,o=1; while(x){const s=getComputedStyle(x); if(s.visibility==='hidden'||s.display==='none') return null; o*=+s.opacity; x=up(x)} return o>.6?r:null};
 const inScroll=e=>{let x=up(e); while(x){const s=getComputedStyle(x); if(/auto|scroll|hidden|clip/.test(s.overflowX)&&x.scrollWidth>x.clientWidth+1) return true; x=up(x)} return false};
 for(const e of E){ if(e.closest&&e.closest('svg')&&e.tagName!=='svg') continue; const r=vis(e); if(!r) continue; const s=getComputedStyle(e);
  const btn=e.matches('button,a[href],[role=button],input:not([type=hidden]),select,textarea');
  if(btn&&(r.right>W+2||r.left<-2)&&!inScroll(e)&&s.position!=='absolute') out.push(['OFFSCREEN',nm(e),Math.round(r.left)+'-'+Math.round(r.right)]);
  if(btn&&!e.disabled&&e.type!=='checkbox'&&e.type!=='file'&&Math.min(r.width,r.height)<32) out.push(['SMALL',nm(e),Math.round(r.width)+'x'+Math.round(r.height)]);
  const own=[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()); 
  if(own||/INPUT|TEXTAREA/.test(e.tagName)&&e.value){ if(own&&/hidden|clip/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2&&s.textOverflow!=='ellipsis') out.push(['CLIPPED',nm(e),e.scrollWidth+'>'+e.clientWidth]);
    if(!e.disabled&&!(e.closest&&e.closest('[disabled]'))){ const b=bgOf(e); if(b){ const c=P(s.color),a=c.length>3?c[3]:1; const f=c.slice(0,3).map((v,i)=>v*a+b[i]*(1-a)); const l1=lum(f),l2=lum(b),k=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); if(k<3) out.push(['CONTRAST',nm(e),k.toFixed(1)]); } } }
 }
 // text that overlaps other text inside the same button
 return out }"""
seen = collections.OrderedDict()
h = H("/tmp/x")
pg = h.pg


def chk(sz, n):
    for x in pg.evaluate(JS):
        k = (x[0], x[1])
        seen.setdefault(k, []).append("%dx%d %s %s" % (sz[0], sz[1], n, x[-1]))


if dark:
    pg.evaluate("()=>{setPref('theme','dark'); document.documentElement.setAttribute('data-theme','dark')}")
first = True
for sz in SZ:
    pg.set_viewport_size({"width": sz[0], "height": sz[1]})
    pg.wait_for_timeout(200)
    for r in LISTS:
        h.go("#tools", 150)
        h.go("#" + r, 450)
        if first:
            pg.evaluate(EX)
            pg.wait_for_timeout(2300)
        else:
            pg.evaluate(
                r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.matches('main [role=button][aria-label], .pm-card, .gl-card, [data-open]')); if(b) b.click() }"""
            )
            pg.wait_for_timeout(700)
        chk(sz, r + ":open")
        pg.evaluate(
            r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const m=all(document,[]).filter(e=>e.tagName==='MAIN'); const x=m[m.length-1]; if(x) x.scrollTop=1e5 }"""
        )
        pg.wait_for_timeout(250)
        chk(sz, r + ":end")
    for r in OTHER:
        h.go("#" + r, 500)
        chk(sz, r)
    first = False
for k, v in seen.items():
    print(k[0], "|", k[1], "|", len(v), "|", v[0])
print("errs", h.errs[:5])
h.close()
