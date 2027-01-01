"""The glass pill: every tab answers a tap (also one with a finger that slides a little), the bubble lies on the right tab, dragging it
goes there, a drag that comes back goes nowhere, it stays inside the screen, and going back to the wave leaves nothing behind."""

import os
import sys

sys.path.insert(0, "/home/claude/tap")
import harness

bad = n = 0


def ok(what, good, more=""):
    global bad, n
    n += 1
    if not good:
        bad += 1
        print("  FAIL", what, more)


LENS = """()=>{const l=document.querySelector('.pllens i').getBoundingClientRect(),a=document.querySelector('nav.tabs a[aria-current=page]'),q=a&&a.getBoundingClientRect(),n=document.querySelector('.plin').getBoundingClientRect();
return{off:q?Math.hypot(l.x+l.width/2-q.x-q.width/2,l.y+l.height/2-q.y-q.height/2):0,inside:n.left>=0&&n.top>=0&&n.right<=innerWidth&&n.bottom<=innerHeight,small:Math.min(...[...document.querySelectorAll('nav.tabs a')].map(x=>Math.min(x.getBoundingClientRect().width,x.getBoundingClientRect().height))),x:document.documentElement.scrollWidth>innerWidth}}"""
for W, H in ((320, 640), (360, 780), (390, 844), (600, 960), (820, 1180), (1180, 820), (844, 390), (1024, 480), (1920, 1080)):
    for lay in ("classic", "ask"):
        h = harness.H()
        cx = h.b.new_context(viewport={"width": W, "height": H}, has_touch=True, service_workers="block")
        cx.add_init_script(
            "localStorage.setItem('benchside.welcomed','true');if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('benchside.barShape','\"pill\"');localStorage.setItem('benchside.barLayout','\"%s\"');localStorage.setItem('benchside.look','\"%s\"')}"
            % (lay, os.environ.get("BS_LOOK", "inksoft"))
        )
        pg = cx.new_page()
        er = []
        pg.on("pageerror", lambda e: er.append(str(e)[:200]))
        pg.goto(h.base + "#home")
        pg.wait_for_timeout(400)
        pg.evaluate("window.BSSplash&&BSSplash.end()")
        pg.wait_for_timeout(1300)
        c = cx.new_cdp_session(pg)
        T = lambda k, *p: c.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [{"x": p[0], "y": p[1]}] if p else []})
        tag = f"{W}x{H} {lay}"
        at = lambda: pg.evaluate("location.hash.slice(1)")
        mid = lambda i: pg.evaluate(
            "i=>{const q=document.querySelectorAll('nav.tabs a')[i].getBoundingClientRect();return[q.x+q.width/2,q.y+q.height/2]}", i
        )
        want = pg.evaluate("[...document.querySelectorAll('nav.tabs a')].map(a=>a.getAttribute('href').slice(1))")
        side = mid(0)[1] != mid(4)[1]
        for slip in (0, 8):
            for i in (1, 2, 3, 4, 0):
                x, y = mid(i)
                T("touchStart", x, y)
                if slip:
                    T("touchMove", x + (0 if side else slip), y + (slip if side else 0))
                pg.wait_for_timeout(60)
                T("touchEnd")
                pg.wait_for_timeout(1150)
                ok(f"{tag} tap {want[i]} slip {slip}", at() == want[i], at())
                q = pg.evaluate(LENS)
                ok(f"{tag} bubble on {want[i]}", q["off"] < 2, q)
                ok(f"{tag} fits at {want[i]}", q["inside"] and not q["x"] and q["small"] >= 38, q)

        def drag(a, b, back=False):
            p, q = mid(a), mid(b)
            T("touchStart", *p)
            for k in range(1, 17):
                T("touchMove", p[0] + (q[0] - p[0]) * k / 16, p[1] + (q[1] - p[1]) * k / 16)
                pg.wait_for_timeout(14)
            if back:
                for k in range(15, -1, -1):
                    T("touchMove", p[0] + (q[0] - p[0]) * k / 16, p[1] + (q[1] - p[1]) * k / 16)
                    pg.wait_for_timeout(14)
            T("touchEnd")
            pg.wait_for_timeout(1200)

        drag(0, 3)
        ok(tag + " drag to the fourth", at() == want[3], at())
        drag(3, 1)
        ok(tag + " drag back to the second", at() == want[1], at())
        drag(1, 4, True)
        ok(tag + " there and back is no change", at() == want[1], at())
        ok(tag + " bubble home again", pg.evaluate(LENS)["off"] < 2)
        for i in (0, 4, 1, 3, 0):
            x, y = mid(i)
            T("touchStart", x, y)
            T("touchEnd")
            pg.wait_for_timeout(60)
        pg.wait_for_timeout(1300)
        ok(tag + " five quick taps", at() == want[0] and pg.evaluate(LENS)["off"] < 2, at())
        pg.evaluate("BSPill.set('wave')")
        ok(
            tag + " the wave comes back clean",
            pg.evaluate("!document.querySelector('.plin,.pllens,.pledge')&&!/--l/.test(document.querySelector('nav.tabs').getAttribute('style')||'')"),
        )
        ok(tag + " no errors", not er, er[:2])
        h.b.close()
        h.pw.stop()
print(f"pill: {n - bad} of {n}")
