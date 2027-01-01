"""Every page change slides, on every shape: the screen is never empty on the way, both pages move, the bar stays put, and
quick taps land where they should. Taps, finger swipes, arrow keys, the way back. usage: slide_page_tap.py [look] [classic|ask] [setting=value]"""

import sys

sys.path.insert(0, "/home/claude/tap")
import io

import harness
from PIL import Image

LOOK = sys.argv[1] if len(sys.argv) > 1 else "ink"
BAR = sys.argv[2] if len(sys.argv) > 2 else "classic"
SHAPES = [(360, 640, 1), (390, 844, 1), (844, 390, 1), (600, 900, 1), (820, 1180, 1), (1180, 820, 1), (1280, 720, 0), (1920, 1080, 0)]
bad = n = 0


def ok(what, good, more=""):
    global bad, n
    n += 1
    if not good:
        bad += 1
        print("  FAIL", what, more)


# freezes the slide at a point in time, so that a picture of it can be looked at
FREEZE = """p=>new Promise(r=>{let k=0;const f=()=>{const a=document.getAnimations().filter(a=>a.id==='bs-slide'&&a.playState!=='finished');
if(a.length>=2||k++>60){a.forEach(x=>{x.pause();x.currentTime=p*x.effect.getComputedTiming().endTime});requestAnimationFrame(()=>requestAnimationFrame(()=>r(a.map(x=>x.effect.target.className==='swl'?'copy':'page').join(' '))))}else requestAnimationFrame(f)};f()})"""
GOON = "()=>document.getAnimations().forEach(a=>a.id==='bs-slide'&&a.playState==='paused'&&a.play())"


def ink(png, box):
    """how much is drawn in a part of the picture, 0 to 1"""
    im = Image.open(io.BytesIO(png)).convert("L").crop(box)
    h = im.histogram()
    return sum(h[:190]) / max(1, im.width * im.height)


for W, H, touch in SHAPES:
    h = harness.H()
    cx = h.b.new_context(viewport={"width": W, "height": H}, has_touch=bool(touch), service_workers="block")
    cx.add_init_script(
        "localStorage.setItem('benchside.welcomed','true');localStorage.setItem('benchside.look','\"%s\"');localStorage.setItem('benchside.barLayout','\"%s\"');%s"
        % (LOOK, BAR, "localStorage.setItem('benchside.%s','\"%s\"')" % tuple(sys.argv[3].split("=")) if len(sys.argv) > 3 else "")
    )
    pg = cx.new_page()
    er = []
    pg.on("pageerror", lambda e: er.append(str(e)[:200]))
    pg.goto(h.base + "#home")
    pg.wait_for_timeout(500)
    pg.evaluate("window.BSSplash&&BSSplash.end()")
    pg.wait_for_timeout(1600)
    c = cx.new_cdp_session(pg)
    tag = f"{W}x{H}"
    where = lambda: pg.evaluate("location.hash.slice(1)")
    bar = pg.locator("nav.tabs").bounding_box()
    left = int(bar["x"] + bar["width"] + 16) if bar["height"] > bar["width"] else 0
    foot = H if left else int(bar["y"]) - 26
    order = pg.evaluate("Array.from(document.querySelectorAll('nav.tabs a')).map(a=>a.getAttribute('href').slice(1))")
    ok(tag + " order", ("ask" in order[2]) == (BAR == "ask"), order)
    for i in list(range(1, 5)) + [2, 0]:
        prev = where()
        pg.evaluate("i=>document.querySelectorAll('nav.tabs a')[i].click()", i)
        seen = pg.evaluate(FREEZE, 0.12)
        shot = pg.screenshot()
        mid = left + (W - left) // 2
        a, b = ink(shot, (left, 0, mid, foot)), ink(shot, (mid, 0, W, foot))
        ok(f"{tag} {prev} > {order[i]} slides", "copy" in seen and "page" in seen, seen)
        ok(f"{tag} {prev} > {order[i]} never empty", a > 0.004 or b > 0.004, (round(a, 4), round(b, 4)))
        pg.evaluate(GOON)
        pg.wait_for_timeout(700)
        ok(f"{tag} arrived at {order[i]}", where().replace("bs-settings", "settings") == order[i].replace("bs-settings", "settings"), where())
        ok(
            f"{tag} {order[i]} left clean",
            pg.evaluate(
                "!document.documentElement.classList.contains('swiping')&&!document.getAnimations().some(a=>a.id==='bs-slide')&&BSSwipe.showing===0&&![...document.querySelectorAll('#top,#main,.bs-board,.bs-lab')].some(e=>e.style.visibility==='hidden')"
            ),
        )
        ok(f"{tag} {order[i]} tab marked", pg.evaluate("i=>document.querySelectorAll('nav.tabs a')[i].getAttribute('aria-current')", i) == "page")
    # quick taps: the last one wins
    for i in (1, 2, 1, 0, 2):
        pg.evaluate("i=>document.querySelectorAll('nav.tabs a')[i].click()", i)
        pg.wait_for_timeout(70)
    pg.wait_for_timeout(1000)
    ok(tag + " five quick taps", where() == order[2] and not er, (where(), er[:2]))
    # a tool and back again
    pg.evaluate("location.hash='home'")
    pg.wait_for_timeout(900)
    pg.evaluate("location.hash='calc-dilution'")
    seen = pg.evaluate(FREEZE, 0.12)
    shot = pg.screenshot()
    ok(tag + " a tool slides in", "copy" in seen and "page" in seen and max(ink(shot, (left, 0, mid, foot)), ink(shot, (mid, 0, W, foot))) > 0.004, seen)
    pg.evaluate(GOON)
    pg.wait_for_timeout(700)
    pg.evaluate("BSApp.back()")
    pg.wait_for_timeout(1000)
    ok(tag + " back from it", where() == "home", where())
    pg.wait_for_timeout(700)

    # a finger, there and back
    def swipe(dx, steps=14, hold=0.0):
        T = lambda k, *p: c.send("Input.dispatchTouchEvent", {"type": k, "touchPoints": [{"x": p[0], "y": p[1]}] if p else []})
        x0 = left + (W - left) * (0.8 if dx < 0 else 0.2)
        T("touchStart", x0, H * 0.5)
        gaps = []
        for k in range(1, steps + 1):
            T("touchMove", x0 + dx * (W - left) * 0.55 * k / steps, H * 0.5)
            pg.wait_for_timeout(12)
            if k in (6, 10):
                gaps.append(pg.evaluate("[...document.querySelectorAll('.swl')].filter(l=>{const q=l.getBoundingClientRect();const all=n=>n.textContent+[...n.querySelectorAll('*')].map(e=>e.shadowRoot?all(e.shadowRoot):'').join('');return q.left<innerWidth-4&&q.right>4&&all(l).trim().length>20}).length"))
        T("touchEnd")
        pg.wait_for_timeout(900)
        return gaps

    if touch:
        pages = [p for p in order if p not in ("ask",)]
        for k in range(1, 4):
            g = swipe(-1)
            ok(f"{tag} swipe to {pages[k]}", where() == (pages[k] if pg.evaluate("BSSwipe.on") else "home"), where())
            ok(f"{tag} the next page is there while the finger moves", min(g) >= 1, g)
            pg.wait_for_timeout(500)
        for k in (2, 1, 0):
            swipe(1)
            ok(f"{tag} swipe back to {pages[k]}", where() == (pages[k] if pg.evaluate("BSSwipe.on") else "home"), where())
            pg.wait_for_timeout(500)
        swipe(1)
        ok(tag + " nothing before Home", where() == "home", where())
    else:
        pg.keyboard.press("ArrowRight")
        pg.wait_for_timeout(900)
        ok(tag + " arrow key", where() == ("protocols" if pg.evaluate("BSSwipe.on") else "home"), where())
        pg.mouse.move(W * 0.7, H * 0.8)
        pg.mouse.down()
        pg.mouse.move(W * 0.3, H * 0.8, steps=12)
        pg.mouse.up()
        pg.wait_for_timeout(1100)
        ok(tag + " drag with the mouse", where() == ("tools" if pg.evaluate("BSSwipe.on") else "home"), where())
        for _ in range(8):
            pg.mouse.wheel(-90, 0)
            pg.wait_for_timeout(16)
        pg.wait_for_timeout(1100)
        ok(tag + " two fingers on the trackpad", where() == ("protocols" if pg.evaluate("BSSwipe.on") else "home"), where())
    ok(tag + " no errors", not er, er[:3])
    h.b.close()
    h.pw.stop()
print(f"{LOOK} {BAR}: {n - bad} of {n}")
