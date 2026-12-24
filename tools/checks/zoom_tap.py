"""Two fingers never zoom the screen, only photos. Uses real pinch gestures on a phone-sized touch screen."""

import os
import sys
import tempfile

from PIL import Image, ImageDraw

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

h = H()
C = h.check
ctx = h.b.new_context(
    viewport={"width": 390, "height": 844},
    device_scale_factor=2,
    is_mobile=True,
    has_touch=True,
    service_workers="block",
)
ctx.add_init_script("try{localStorage.setItem('benchside.welcomed','true')}catch(e){}")
pg = ctx.new_page()
if os.environ.get("NOFIX"):  # shows that the check really catches it
    pg.route(
        "**/index.html",
        lambda r: r.fulfill(
            body=r.fetch()
            .text()
            .replace("maximum-scale=1,user-scalable=no,", "")
            .replace("html{touch-action:pan-x pan-y}", ""),
            content_type="text/html",
        ),
    )
pg.goto(h.base + "#home")
pg.wait_for_timeout(300)
pg.evaluate("window.BSSplash&&BSSplash.end()")
pg.wait_for_timeout(900)
cdp = ctx.new_cdp_session(pg)


def touch(kind, pts):
    cdp.send(
        "Input.dispatchTouchEvent",
        {"type": kind, "touchPoints": [{"x": a, "y": b, "id": i} for i, (a, b) in enumerate(pts)]},
    )


def pinch(x, y, by=2.5):
    """two fingers, 60 px apart, moving to 60 * by"""
    touch("touchStart", [(x - 30, y), (x + 30, y)])
    for i in range(1, 13):
        d = 30 + (30 * by - 30) * i / 12
        touch("touchMove", [(x - d, y), (x + d, y)])
        pg.wait_for_timeout(12)
    touch("touchEnd", [])
    pg.wait_for_timeout(120)


def swipe(x, y, dy):
    touch("touchStart", [(x, y)])
    for i in range(1, 13):
        touch("touchMove", [(x, y + dy * i / 12)])
        pg.wait_for_timeout(16)
    touch("touchEnd", [])
    pg.wait_for_timeout(400)


routes = "home protocols tools settings calculator plates data ask sync search bin scan colonies calendar notes gel measure timer curve seq calc-mix calc-buffer calc-convert calc-molarity calc-dilution calc-serial calc-sci cells blood culture lib-ptable lib-ladder lib-codon lib-aa counter eq".split()
bad = []
for r in routes:
    pg.evaluate("h=>{location.hash=h}", r)
    pg.wait_for_timeout(450)
    for x, y in ((195, 38), (195, 420), (195, 800)):
        pinch(x, y)
        z = pg.evaluate("visualViewport.scale")
        if abs(z - 1) > 0.01:
            bad.append((r, y, round(z, 2)))
            pg.goto("about:blank")
            pg.goto(h.base + "#" + r)
            pg.wait_for_timeout(500)
C(f"a pinch never zooms the screen on any of {len(routes)} pages", not bad, bad[:8])
for _ in range(2):
    touch("touchStart", [(195, 420)])
    touch("touchEnd", [])
    pg.wait_for_timeout(60)
pg.wait_for_timeout(400)
C("a double tap does not zoom either", abs(pg.evaluate("visualViewport.scale") - 1) < 0.01)
pg.evaluate("location.hash='tools'")
pg.wait_for_timeout(500)
sc = "Math.max(scrollY,...[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean).flatMap(r=>[...r.querySelectorAll('main,.noscroll')].map(m=>m.scrollTop)))"
swipe(195, 600, -300)
pg.wait_for_timeout(300)
C("one finger still scrolls", pg.evaluate(sc) > 100, pg.evaluate(sc))
im = Image.new("RGB", (900, 900), "#1b1b1b")
ImageDraw.Draw(im).ellipse((40, 40, 860, 860), fill="#7a5c33")
f = tempfile.mktemp(suffix=".png")
im.save(f)
pg.evaluate("location.hash='colonies'")
pg.wait_for_timeout(500)
pg.set_input_files("[data-colfile] >> nth=1", f)
pg.wait_for_timeout(900)
pg.locator("#col-wrap").scroll_into_view_if_needed()
b = pg.locator("#col-wrap").bounding_box()
pinch(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2, 2.5)
z = pg.evaluate("Col.zoom")
C("a pinch on the plate photo zooms the photo", z > 1.8 and abs(pg.evaluate("visualViewport.scale") - 1) < 0.01, z)
m = pg.evaluate(
    "(()=>{const w=document.querySelector('#col-wrap');return [(w.scrollLeft+w.clientWidth/2)/w.scrollWidth,(w.scrollTop+w.clientHeight/2)/w.scrollHeight]})()"
)
C("it stays centred on the fingers", abs(m[0] - 0.5) < 0.06 and abs(m[1] - 0.5) < 0.06, m)
pg.evaluate("document.querySelector('#col-wrap').scrollIntoView({block:'center'})")
pg.wait_for_timeout(250)
b = pg.locator("#col-wrap").bounding_box()
n0 = int(pg.inner_text("#col-count"))
pg.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
pg.wait_for_timeout(300)
k = pg.evaluate("Col.marks[Col.marks.length-1]") or {"x": 0, "y": 0}
C(
    "a tap while zoomed marks the right spot",
    int(pg.inner_text("#col-count")) == n0 + 1 and abs(k["x"] - 450) < 60 and abs(k["y"] - 450) < 60,
    k,
)
pg.tap("#col-zoom")
C("Fit goes back", pg.evaluate("Col.zoom") == 1)
n = sum(1 for r in h.results if r[1])
print(f"{n}/{len(h.results)} passed")
h.close()
sys.exit(n != len(h.results))
