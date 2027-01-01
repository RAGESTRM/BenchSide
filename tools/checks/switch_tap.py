"""Every switch in the app: a tap turns it over once, with one click under the finger; a drag does the same; dragged there and back, nothing
changes; and the knob never jumps, also where the screen is drawn afresh. usage: DOCS=docs switch_tap.py"""
import sys, time
sys.path.insert(0, "/home/claude/tap")
import harness
h = harness.H(); bad = n = 0
def ck(t, ok, d=""):
    global bad, n
    n += 1
    if not ok: bad += 1; print("  FAIL", t, d, flush=True)
cx = h.b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, service_workers="block")
cx.add_init_script("localStorage.setItem('benchside.welcomed','true');window.__v=[];Object.defineProperty(navigator,'vibrate',{value:m=>{__v.push(m);return true}})")
pg = cx.new_page(); er = []; pg.on("pageerror", lambda e: er.append(str(e)[:200])); pg.goto(h.base + "#home"); pg.wait_for_timeout(500); pg.evaluate("window.BSSplash&&BSSplash.end()"); pg.wait_for_timeout(1200)
c = cx.new_cdp_session(pg); T = lambda k, *p: c.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [{"x": p[0], "y": p[1]}] if p else []})
pg.evaluate("""()=>{window.SW=()=>{const o=[],go=r=>{r.querySelectorAll('.bs-sw,input[type=checkbox].sw2').forEach(k=>{const q=k.getBoundingClientRect();if(q.width&&getComputedStyle(k).visibility!=='hidden')o.push(k)});r.querySelectorAll('*').forEach(e=>e.shadowRoot&&!e.closest('.swl')&&go(e.shadowRoot))};go(document);return o.filter(k=>!k.closest('.swl')&&!(k.getRootNode().host&&k.getRootNode().host.closest('.swl')))};
window.ON=k=>k.matches('input')?k.checked:k.closest('[aria-checked]').getAttribute('aria-checked')==='true';window.KX=k=>new DOMMatrix(getComputedStyle(k,'::after').transform).m41;
window.LAB=k=>(k.closest('label,[aria-checked]')||k).textContent.trim().slice(0,28)||k.closest('[aria-label]')?.getAttribute('aria-label')||k.id;
window.WATCH=i=>{window.__k=[];const t0=performance.now();const f=()=>{const k=SW()[i];if(k)__k.push(KX(k));if(performance.now()-t0<520)requestAnimationFrame(f)};f()}}""")
OPEN = {"settings": [""], "calendar": ["(()=>{const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean);for(const s of r){const b=[...s.querySelectorAll('button')].find(b=>/settings|working hours|lab hours/i.test((b.getAttribute('aria-label')||'')+b.textContent)&&b.getBoundingClientRect().width);if(b){b.click();return b.getAttribute('aria-label')||b.textContent}}})()"]}
total = 0
for r in ["settings", "calendar", "gel", "photo-measure", "timer", "colonies", "plates", "data", "protocols", "tools", "cells", "culture", "seq", "calc-dilution", "calc-mix", "calc-buffer", "calc-curve", "notes", "sync", "account", "exp"]:
    pg.evaluate("r=>{location.hash=r}", r); pg.wait_for_timeout(1500)
    for js in OPEN.get(r, []):
        if js: pg.evaluate(js); pg.wait_for_timeout(700)
    m = pg.evaluate("SW().length"); total += m
    for i in range(m):
        if pg.evaluate("i=>i>=SW().length", i): continue
        pg.evaluate("i=>SW()[i].scrollIntoView({block:'center'})", i); pg.wait_for_timeout(250)
        info = lambda: pg.evaluate("i=>{const k=SW()[i];if(!k)return null;const q=k.getBoundingClientRect();const e=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);return [ON(k),q.x,q.y,q.width,q.height,LAB(k),!!e]}", i)
        a = info(); name = f"{r}: {a[5]}"; x, y = a[1] + a[3] / 2, a[2] + a[4] / 2
        dis = pg.evaluate("i=>{const k=SW()[i],b=k.matches('input')?k:k.closest('[aria-checked]');return b.disabled}", i)
        if dis: continue
        own = a[5].startswith("Haptic")  # switched off, it is silent, and that is the point
        for turn in (1, 2):
            pg.evaluate("i=>{__v.length=0;WATCH(i)}", i); pg.touchscreen.tap(x, y); pg.wait_for_timeout(640); b = info(); v = pg.evaluate("__v.slice()"); k = pg.evaluate("__k")
            if b is None: ck(name + " stays on the screen", False); break
            if abs(b[2] - a[2]) > 4: pg.evaluate("i=>SW()[i].scrollIntoView({block:'center'})", i); pg.wait_for_timeout(200); q = info(); x, y = q[1] + q[3] / 2, q[2] + q[4] / 2
            ck(f"{name} tap {turn} turns it over", b[0] == (a[0] if turn == 2 else not a[0]), (a[0], b[0])); ck(f"{name} tap {turn} one click", len(v) == 1 or own, v)
            ck(f"{name} tap {turn} glides", max([abs(p - q) for p, q in zip(k, k[1:])] or [99]) < 15 and len({round(p) for p in k}) > 4, [round(p) for p in k][:30])
        a = info()
        if a is None: continue
        x, y = a[1] + a[3] / 2, a[2] + a[4] / 2; d = -34 if a[0] else 34
        for back in (0, 1):
            pg.evaluate("__v.length=0"); q = info(); x, y = q[1] + q[3] / 2, q[2] + q[4] / 2; was = q[0]; d = -34 if was else 34; T("touchStart", x - d / 2, y)
            for s in list(range(1, 9)) + (list(range(7, -1, -1)) if back else []): T("touchMove", x - d / 2 + d * s / 8, y); time.sleep(.012)
            T("touchEnd"); pg.wait_for_timeout(520); b = info(); v = pg.evaluate("__v.slice()")
            ck(f"{name} drag{' and back' if back else ''}", b and b[0] == (was if back else not was) and (own or len(v) == (2 if back else 1)), (was, b and b[0], v))
        if info()[0] != a[0]: pg.touchscreen.tap(x, y); pg.wait_for_timeout(300)
    ck(r + " stays put", pg.evaluate("location.hash") [1:].split("-")[0] == r.split("-")[0], pg.evaluate("location.hash"))
ck("no errors", not er, er[:3]); print(f"switches: {n - bad} of {n} ({total} switches)"); h.b.close(); h.pw.stop()
