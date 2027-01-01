"""A look may only change the paint. For every look: the same controls, in the same places, on top and tappable, with
their meaning colours kept and text that can be read, on every screen. usage: looks_tap.py [look,look] [WxH,WxH] [light,dark]   (DOCS=folder of the app)"""

import sys

sys.path.insert(0, "/home/claude/tap")
import harness

LOOKS = (sys.argv[1] if len(sys.argv) > 1 else "soft,glass,pop,yours").split(",")
SZ = [tuple(map(int, x.split("x"))) for x in (sys.argv[2] if len(sys.argv) > 2 else "390x844,820x1180").split(",")]
MODES = (sys.argv[3] if len(sys.argv) > 3 else "light,dark").split(",")
PAGES = (
    "home protocols tools settings timer ask scan sync data gel photo-measure calendar colonies cells blood calc-mix "
    "calc-buffer culture plates counter eq curve notes stock freezer calc calc-molarity calc-dilution calc-serial "
    "calc-convert lib-aa lib-codon ladders ptable seq digest reader qpcr growth kinetics search bin"
).split()
OPEN = r"""()=>{const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean);for(const s of [document,...r]){
const b=[...s.querySelectorAll('#main button,.dc-root button,#gelRoot button,#measureRoot button')].find(b=>/^(\+ ?)?(New|Example)\b/.test((b.getAttribute('aria-label')||b.textContent).trim())&&b.getBoundingClientRect().width);
if(b){b.click();return 1}}return 0}"""
SEE = r"""()=>{
document.querySelectorAll('.hi h1').forEach(e=>{e.textContent='Hello'});document.querySelectorAll('.hi .sub').forEach(e=>{e.textContent='Ready'}); document.querySelectorAll('.hole').forEach(e=>e.remove()); // the greeting is picked at random
const roots=[document],find=r=>r.querySelectorAll('*').forEach(e=>{if(e.shadowRoot&&!e.closest('.swl')){roots.push(e.shadowRoot);find(e.shadowRoot)}});find(document);
const at=(x,y)=>{let e=document.elementFromPoint(x,y);while(e&&e.shadowRoot){const n=e.shadowRoot.elementFromPoint(x,y);if(!n||n===e)break;e=n}return e};
const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});cv.canvas.width=cv.canvas.height=1;
const memo={},rgba=c=>memo[c]||(memo[c]=(()=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]})());
const over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
const up=e=>e.parentElement||(e.getRootNode().host||null);
const back=e=>{const l=[];for(let n=e;n;n=up(n)){const c=getComputedStyle(n);const g=c.backgroundImage;if(/gradient/.test(g)&&n!==document.body&&!n.closest('header')){const m=g.match(/(rgba?\([^)]*\)|color\([^)]*\))/g)||[];if(m.length&&m.every(x=>rgba(x)[3]>.3)&&!/repeat/.test(c.backgroundRepeat+'').valueOf()||m.length===2)l.push(rgba(m[m.length-1]))}
 const b=rgba(c.backgroundColor);if(b[3]>0)l.push(b);if(b[3]===1)break}let r=[255,255,255,1];for(const b of l.reverse())r=over(b,r);return r};
const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
const con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const ctl=[],txt=[];
for(const r of roots){r.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=switch],[role=radio],[role=tab],label').forEach(e=>{
  if(e.closest('.lkpic,.hi,.swl'))return;const q=e.getBoundingClientRect(),c=getComputedStyle(e);if(q.width<2||q.height<2||c.visibility==='hidden')return;
  const x=q.x+q.width/2,y=q.y+q.height/2;let hit='off';if(x>0&&y>0&&x<innerWidth&&y<innerHeight){const h=at(x,y);let n=h,ok=false;while(n){if(n===e){ok=true;break}n=up(n)}hit=ok?'yes':(e.localName==='label'||(h&&e.contains(h)))?'yes':'no'}
  ctl.push([(e.closest('nav.tabs')?'BAR ':'')+e.localName+'|'+((e.getAttribute('aria-label')||e.placeholder||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,40)),q.x,q.y,q.width,q.height,hit,back(e).slice(0,3),/url\(/.test(c.backgroundImage)])});
 const w=document.createTreeWalker(r===document?document.body:r,4);let n;while(n=w.nextNode()){const t=n.data.trim(),p=n.parentElement;if(!t||!p||/^(style|script|text|tspan|option)$/i.test(p.localName)||p.closest('svg,[aria-hidden=true],:disabled'+(document.documentElement.dataset.bar==='pill'?',nav.tabs':'')))continue;const q=p.getBoundingClientRect();if(q.width<2||q.bottom<0||q.top>innerHeight)continue;const c=getComputedStyle(p);if(c.visibility==='hidden'||+c.opacity<.6)continue;
  const b=back(p),f=over(rgba(c.color),b);txt.push([t.slice(0,30),+con(f,b).toFixed(2),parseFloat(c.fontSize),+c.fontWeight])}}
return{ctl,txt}}"""


def walk(look, size, mode):
    h = harness.H()
    pg = h.pg
    h.ctx.add_init_script("Math.random=()=>0.42;")
    pg.set_viewport_size({"width": size[0], "height": size[1]})
    pg.evaluate(
        "([l,t])=>{localStorage.setItem('benchside.look',JSON.stringify(l));localStorage.setItem('benchside.theme',JSON.stringify(t))}",
        [look.split("@")[0], mode],
    )
    if "@pill" in look:  # "ink@pill": the same look with the taskbar as a glass pill
        pg.evaluate("localStorage.setItem('benchside.barShape','\"pill\"')")
    pg.reload()
    pg.wait_for_timeout(400)
    pg.evaluate("window.BSSplash&&BSSplash.end()")
    pg.wait_for_timeout(900)
    out = {}
    for p in PAGES:
        h.go(p, 700)
        pg.wait_for_timeout(250)
        out[p] = pg.evaluate(SEE)
        if pg.evaluate(OPEN):
            pg.wait_for_timeout(1000)
            out[p + " > new"] = pg.evaluate(SEE)
    errs = h.errs[:]
    h.b.close()
    h.pw.stop()
    return out, errs


bad = 0
for size in SZ:
    for mode in MODES:
        base, e0 = walk("ink", size, mode)
        for look in LOOKS:
            got, errs = walk(look, size, mode)
            miss, moved, covered, faint, grey, n = [], [], [], [], [], 0
            for p, a in base.items():
                b = got.get(p)
                if not b:
                    miss.append(p)
                    continue
                A, B = a["ctl"], b["ctl"]
                n += len(A)
                if [x[0] for x in A] != [x[0] for x in B]:
                    sa, sb = {x[0] for x in A}, {x[0] for x in B}
                    miss.append((p, len(A), len(B), sorted(sa ^ sb)[:3]))
                    continue
                for x, y in zip(A, B):
                    if max(abs(x[i] - y[i]) for i in (1, 2, 3, 4)) > 1.5 and not (x[0].startswith("BAR") and "@pill" in look):
                        moved.append((p, x[0], [round(v) for v in x[1:5]], [round(v) for v in y[1:5]]))
                    if not x[0].startswith("BAR") and max(x[6]) - min(x[6]) > 45 and max(y[6]) - min(y[6]) < 18:
                        grey.append((p, x[0], [round(v) for v in x[6]], [round(v) for v in y[6]]))
                    if x[7] and not y[7]:
                        grey.append((p, x[0], "its picture is gone"))
                    if x[5] == "yes" and y[5] == "no":
                        covered.append((p, x[0]))
                seen = {}
                for t in a["txt"]:
                    seen[t[0]] = min(t[1], seen.get(t[0], 99))
                for t in b["txt"]:
                    need = 3 if t[2] >= 24 or (t[2] >= 18.6 and t[3] >= 700) else 4.5
                    if t[1] < need <= seen.get(t[0], 0):
                        faint.append((p, *t, "was", seen[t[0]]))
            k = len(miss) + len(moved) + len(covered) + len(faint) + len(grey) + len(errs)
            bad += k
            print(f"{look:6}{size[0]}x{size[1]} {mode:5} {n} controls on {len(base)} screens:", "all ok" if not k else "")
            for name, l in (("missing", miss), ("moved", moved), ("covered", covered), ("faint", faint), ("lost its colour", grey), ("errors", errs)):
                for x in l[:14]:
                    print("   ", name, x)
                if len(l) > 14:
                    print("    …", len(l) - 14, "more", name)
print("LOOKS OK" if not bad else f"{bad} to look at")
