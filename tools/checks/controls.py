"""Every switch, slider, radio group and tab in the app, worked with a real pointer, plus how each one moves.
usage: controls.py WxH [routes]"""

import sys, json, time

sys.path.insert(0, "/home/claude/tap")
from harness import H

W, HH = map(int, sys.argv[1].split("x"))
only = sys.argv[2:]
R = [
    "cells",
    "blood",
    "calc-mix",
    "calc-buffer",
    "calc-molarity",
    "calc-dilution",
    "calc-serial",
    "calc-convert",
    "culture",
    "plates",
    "protocols",
    "counter",
    "eq",
    "curve",
    "notes",
    "timer",
    "calendar",
    "lib-aa",
    "lib-codon",
    "lib-ladder",
    "lib-ptable",
    "seq",
    "colonies",
    "data",
    "settings",
    "home",
    "calc-sci",
    "gel",
    "photo-measure",
    "tools",
    "sync",
]
h = H("/tmp/x")
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
pg.set_default_timeout(2500)
pg.evaluate(r"""()=>{ window.__all=(R=document,o=[])=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) __all(e.shadowRoot,o)}); return o};
 window.__name=e=>(e.getAttribute('aria-label')||e.innerText||e.textContent||'').replace(/\s+/g,' ').trim().slice(0,60);
 window.__top=e=>{ const b=e.getBoundingClientRect(); if(!b.width||!b.height) return false; const x=b.left+b.width/2,y=b.top+b.height/2; if(x<0||y<0||x>innerWidth||y>innerHeight) return false; let t=document.elementFromPoint(x,y); while(t&&t.shadowRoot){const n=t.shadowRoot.elementFromPoint(x,y); if(!n||n===t)break; t=n} return !!t&&(t===e||e.contains(t)||t.closest&&t.closest('label')&&t.closest('label').contains(e)); };
 window.__ctl=()=>__all().filter(e=>e.matches&&e.matches('[role=switch],input[type=range],input[type=checkbox],[role=radio],[role=tab]')&&e.getClientRects().length);
 window.__key=e=>(e.getAttribute('role')||e.type)+'|'+__name(e);
 window.__find=k=>__ctl().find(e=>__key(e)===k);
 window.__st=e=>e.type==='range'?e.value:e.type==='checkbox'?String(e.checked):e.getAttribute('aria-checked')||e.getAttribute('aria-selected');
}""")
EX = r"""()=>{ const b=__all().find(e=>e.tagName==='BUTTON'&&/^(\+ ?)?(Example |Load example)/.test((e.textContent||'').trim())&&e.getClientRects().length); if(b){ b.click(); return true} return false }"""
bad = []
seen = set()
stats = {}


def center(k):
    return pg.evaluate(
        """k=>{const e=__find(k); if(!e) return null; if(!__top(e)) e.scrollIntoView({block:'center'}); const b=e.getBoundingClientRect(); return [b.left,b.top,b.width,b.height,__st(e),__top(e)]}""",
        k,
    )


def test(r):
    ks = pg.evaluate("()=>__ctl().map(e=>[__key(e),__st(e)])")
    for k, st in ks:
        role = k.split("|")[0]
        key = (r, k)
        if key in seen:
            continue
        if role in ("radio", "tab") and st == "true":
            continue
        seen.add(key)
        c = center(k)
        if not c:
            continue
        pg.wait_for_timeout(60)
        c = center(k)
        if not c or not c[5]:
            seen.discard(key)
            continue
        x, y, w, hh, st, _ = c
        stats[role] = stats.get(role, 0) + 1
        n0 = len(h.errs)
        if role == "range":
            lo, hi, v = pg.evaluate("k=>{const e=__find(k);return [+(e.min||0),+(e.max||100),+e.value]}", k)
            f = (v - lo) / (hi - lo or 1)
            tx = lambda q: x + 12 + (w - 24) * q
            goal = 0.8 if f < 0.6 else 0.25
            pg.mouse.move(tx(f), y + hh / 2)
            pg.mouse.down()
            vals = []
            for i in range(1, 9):
                pg.mouse.move(tx(f + (goal - f) * i / 8), y + hh / 2)
                pg.wait_for_timeout(25)
                q = pg.evaluate("k=>{const e=__find(k);return e?+e.value:null}", k)
                vals.append(q)
            pg.mouse.up()
            pg.wait_for_timeout(260)
            end = pg.evaluate("k=>{const e=__find(k);return e?+e.value:null}", k)
            nums = [q for q in vals if q is not None]
            mono = all((b - a) * (goal - f) >= 0 for a, b in zip(nums, nums[1:]))
            if end is None:
                k2 = pg.evaluate("k=>{const e=__ctl().find(e=>e.type==='range');return e?+e.value:null}", k)
                end = k2
            want = lo + (hi - lo) * goal
            if end is None or not mono or abs(end - want) > (hi - lo) * 0.12 + 1:
                bad.append((r, k, "slider", v, vals, end, round(want, 2)))
            continue
        pg.mouse.move(x + w / 2, y + hh / 2)
        pg.mouse.down()
        pg.mouse.up()
        frames = []
        if role in ("switch", "checkbox"):
            for i in range(9):
                frames.append(
                    pg.evaluate(
                        "k=>{const e=__find(k)||__ctl().find(q=>__key(q).split('|')[0]===k.split('|')[0]);if(!e)return null;let o=[];const all=[e,...e.querySelectorAll('*')];for(const q of all){const s=getComputedStyle(q);if(s.transform!=='none')o.push(s.transform);} const ps=getComputedStyle(e,'::before').transform, pa=getComputedStyle(e,'::after').transform;return o.join()+ps+pa+[...e.querySelectorAll('span,i')].map(q=>q.getBoundingClientRect().left.toFixed(1)).join()}",
                        k,
                    )
                )
                pg.wait_for_timeout(22)
        pg.wait_for_timeout(260)
        e = pg.evaluate("k=>{const e=__find(k); return e?__st(e):'gone'}", k)
        if role in ("switch", "checkbox"):
            if e == st:
                bad.append((r, k, "did not change", st))
            elif e != "gone":
                if len(set(frames)) < 3:
                    stats.setdefault("no slide", []).append(r + " " + k)
                c = center(k)
                if c and c[5]:
                    pg.mouse.click(c[0] + c[2] / 2, c[1] + c[3] / 2)
                    pg.wait_for_timeout(220)
                    e2 = pg.evaluate("k=>{const e=__find(k); return e?__st(e):'gone'}", k)
                    if e2 != st and e2 != "gone":
                        bad.append((r, k, "does not go back", st, e, e2))
        elif e not in ("true", "gone"):
            bad.append((r, k, "not selected", e))
        if len(h.errs) > n0:
            bad.append((r, k, "error", h.errs[-1][:120]))


def opened(r):
    h.go("#home", 120)
    h.go("#" + r, 420)
    if pg.evaluate(EX):
        pg.wait_for_timeout(700)


t0 = time.time()
for r in R:
    if only and r not in only:
        continue
    opened(r)
    test(r)
    btns = pg.evaluate(
        "()=>[...new Set(__all().filter(e=>e.matches&&e.matches('button')&&!e.closest('nav')&&__top(e)||(e.matches&&e.matches('main button')&&e.getClientRects().length)).filter(e=>!e.getAttribute('role')).map(__name))].filter(n=>n&&!/^(Back|Delete|Remove|Copy|Share|Export|Paste|Clear|Sign|Undo|Use |Open in|Switch tool|Example|Save|Print|\\+$|-$|−$|[0-9.]+$)/i.test(n)).slice(0,34)"
    )
    for b in btns:
        if time.time() - t0 > 560:
            print("time")
            break
        ok = pg.evaluate(
            "n=>{const e=__all().find(e=>e.matches&&e.matches('button')&&e.getClientRects().length&&__name(e)===n&&!e.closest('nav')); if(!e) return false; e.click(); return true}",
            b,
        )
        if not ok:
            opened(r)
            ok = pg.evaluate(
                "n=>{const e=__all().find(e=>e.matches&&e.matches('button')&&e.getClientRects().length&&__name(e)===n&&!e.closest('nav')); if(!e) return false; e.click(); return true}",
                b,
            )
        if not ok:
            continue
        pg.wait_for_timeout(330)
        new = pg.evaluate("()=>__ctl().map(__key)")
        if any((r, k) not in seen for k in new):
            test(r)
        if pg.evaluate(
            "()=>!!__all().find(e=>e.matches&&e.matches('[role=dialog]')&&e.getClientRects().length)"
        ) or not pg.url.endswith("#" + r):
            opened(r)
json.dump([list(map(str, b)) for b in bad], open("/tmp/ctl.json", "w"))
ns = stats.pop("no slide", [])
print(sys.argv[1], "worked:", stats, "| problems", len(bad))
[print("  ", str(b)[:230]) for b in bad[:24]]
print("no visible slide:", ns[:14])
print("errors", h.errs[:3])
h.close()
