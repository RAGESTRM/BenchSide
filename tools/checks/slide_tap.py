"""The sliders you hold and drag: swipe to leave focus mode, confluence, pipetting mode, timer wheel."""

import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/tmp/x")
pg = h.pg
bad = []
n = 0
pg.set_default_timeout(6000)


def ok(c, m):
    global n
    n += 1
    if not c:
        bad.append(m)


EX = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&/^(\+ ?)?(Example |Load example)/.test((e.textContent||'').trim())&&e.getClientRects().length); if(b) b.click(); return !!b }"""


def op(r):
    h.go("#home", 150)
    h.go("#" + r, 500)
    pg.evaluate(EX)
    pg.wait_for_timeout(1500)


def rng(label):
    return pg.locator(f'input[type=range][aria-label="{label}"]').first


def drag(l, a, b, up=True):
    e = rng(l)
    e.evaluate("e=>e.scrollIntoView({block:'center'})")
    pg.wait_for_timeout(200)
    q = e.bounding_box()
    X = lambda f: q["x"] + 14 + (q["width"] - 28) * f
    y = q["y"] + q["height"] / 2
    pg.mouse.move(X(a), y)
    pg.mouse.down()
    out = []
    for i in range(1, 13):
        pg.mouse.move(X(a + (b - a) * i / 12), y)
        pg.wait_for_timeout(18)
        try:
            out.append(float(rng(l).input_value(timeout=300)))
        except Exception:
            out.append(None)
    if up:
        pg.mouse.up()
        pg.wait_for_timeout(700)
    return out


for r, start in (("cells", "Focus mode"), ("blood", "Focus mode"), ("counter", "Focus mode")):
    op(r)
    if r == "counter" and not pg.get_by_role("button", name=start).count():
        pg.evaluate("()=>{}")
    b = pg.get_by_role("button", name=start)
    if not b.count():
        bad.append(r + " has no focus button")
        continue
    b.first.click()
    pg.wait_for_timeout(500)
    L = "Swipe to exit focus mode"
    ok(rng(L).count() == 1, r + " focus opens")
    v = drag(L, 0.02, 0.45)
    ok(None not in v and v == sorted(v) and v[-1] > 30, r + " slider follows the finger " + str(v))
    ok(
        rng(L).count() == 1 and float(rng(L).input_value()) < 5,
        r + " half a swipe springs back " + str(rng(L).input_value() if rng(L).count() else None),
    )
    q = rng(L).bounding_box()
    pg.mouse.click(q["x"] + q["width"] - 12, q["y"] + q["height"] / 2)
    pg.wait_for_timeout(300)
    ok(rng(L).count() == 1, r + " one tap at the end does not leave")
    drag(L, 0.02, 1.0)
    ok(rng(L).count() == 0, r + " a full swipe leaves focus mode")
op("culture")
pg.locator("button >> visible=true").filter(has_text="Profile").first.click()
pg.wait_for_timeout(500)
v = drag("Seeded at, percent confluent", 0.2, 0.8)
ok(None not in v and v == sorted(v) and v[-1] > 40, "seeding slider " + str(v))
ok(rng("Seeded at, percent confluent").input_value() == str(int(v[-1])), "and it stays")
pg.locator("main button >> visible=true").filter(has_text="Timer").first.click()
pg.wait_for_timeout(500)
v = drag("Confluence now, percent", 0.3, 0.5)
w = drag("Target confluence, percent", 0.9, 0.7)
ok(None not in v + w and v[-1] > v[0] and w[-1] < w[0], "timer sliders " + str((v, w)))
op("plates")
b = pg.locator("button", has_text="ipetting")
b = b if b.count() else pg.locator('button[aria-label*="ipetting"]')
if b.count():
    b.first.click()
    pg.wait_for_timeout(600)
    L = "Slide to exit pipetting mode"
    if rng(L).count() == 0:
        q = pg.locator("button", has_text="Start")
        if q.count():
            q.first.click()
            pg.wait_for_timeout(500)
    ok(rng(L).count() == 1, "pipetting opens")
    if rng(L).count():
        v = drag(L, 0.02, 0.5)
        ok(rng(L).count() == 1, "half slide stays")
        drag(L, 0.02, 1)
        ok(rng(L).count() == 0, "full slide leaves pipetting")
print(n - len(bad), "of", n, bad, h.errs[:3])
h.close()
