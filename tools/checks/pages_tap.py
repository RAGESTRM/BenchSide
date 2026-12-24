"""The opening animation's rules, and the small pages: colony counter, import, search, bin, sync."""

import os
import sys
import tempfile

from PIL import Image, ImageDraw

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

h = H()
pg = h.pg
C = h.check
ON = "!!document.getElementById('splash')"
APP = "window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}"


def launch(native, query=""):
    """a launch: a new page on the same phone, as when Android has cleared the app from memory"""
    p = h.ctx.new_page()
    if native:
        p.add_init_script(APP)
    p.goto(h.base + query + "#home")
    p.wait_for_timeout(350)
    return p


for n in (1, 2, 3):
    a = launch(True)
    C(f"launch {n} of the day plays it", a.evaluate(ON) is True)
    if n < 3:
        a.close()
a.wait_for_timeout(3300)
C("it leaves by itself", a.evaluate(ON) is False)
a.evaluate(
    "Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));document.dispatchEvent(new Event('resume'));dispatchEvent(new Event('focus'))"
)
a.wait_for_timeout(400)
C("coming back from the background does not play it", a.evaluate(ON) is False)
a.reload()
a.wait_for_timeout(350)
C("a reload is not a launch", a.evaluate(ON) is False)
a.close()
a = launch(False)
C("the website plays it in a new tab", a.evaluate(ON) is True)
a.goto("about:blank")
a.goto(h.base + "#home")
a.wait_for_timeout(350)
C("and not again in that tab", a.evaluate(ON) is False)
a.close()
a = launch(False, "?code=abc")
C("the website does not play it on the way back from Google", a.evaluate(ON) is False)
a.close()

# colony counter: a drawn plate with 37 colonies
im = Image.new("RGB", (900, 900), "#1b1b1b")
d = ImageDraw.Draw(im)
d.ellipse((40, 40, 860, 860), fill="#7a5c33")
k = 0
for j in range(7):
    for i in range(7):
        x, y = 210 + i * 80 + (j % 2) * 14, 210 + j * 80
        if k < 37 and (x - 450) ** 2 + (y - 450) ** 2 < 330**2:
            d.ellipse((x - 11, y - 11, x + 11, y + 11), fill="#f3ead2")
            k += 1
f = tempfile.mktemp(suffix=".png")
im.save(f)
h.go("colonies", 500)
pg.set_input_files("[data-colfile] >> nth=1", f)
pg.wait_for_timeout(1500)
n = int(pg.inner_text("#col-count"))
C(f"colony counter finds the {k} drawn colonies", n == k, n)
pg.select_option("#col-df", "1000")
pg.fill("#col-vol", "100")
pg.wait_for_timeout(200)
t = pg.inner_text("#col-cfu")
C(
    "CFU per mL = colonies x dilution / mL",
    abs(pg.evaluate("num(document.querySelector('#col-cfu').textContent.replace(/,/g,''))") - k * 1000 / 0.1) < 1
    or "3.7" in t,
    t,
)
bx = pg.locator("#col-cv").bounding_box()
pg.locator("#col-cv").scroll_into_view_if_needed()
bx = pg.locator("#col-cv").bounding_box()
pg.mouse.click(bx["x"] + bx["width"] * 0.5, bx["y"] + bx["height"] * 0.13)
C("a tap adds a colony", int(pg.inner_text("#col-count")) == k + 1, pg.inner_text("#col-count"))
pg.click("#col-clear")
C("clear", pg.inner_text("#col-count") == "0")
pg.click("#col-auto")
pg.wait_for_timeout(600)
C("auto-count again", int(pg.inner_text("#col-count")) == k)

# import a protocol
h.go("scan", 400)
pg.fill("#scanText", "1. Thaw cells at 37 °C for 2 min.\n2. Spin at 300 × g for 5 min.\n3. Resuspend in 10 mL medium.")
pg.click("#splitGo")
pg.wait_for_timeout(900)
p = pg.evaluate("Store.list('protocol').sort(byRecent)[0].steps.map(s=>(s.timers||[]).map(t=>t.seconds))")
C("pasted text becomes steps with timers", p == [[120], [300], []], p)

# search, open, bin, restore
pg.evaluate("Store.put(makeDataset('Zebra plate', ['a','b'], [['1','2']]))")
h.go("search", 400)
pg.fill("#q", "zebra")
pg.wait_for_timeout(200)
pg.click("#qres a")
pg.wait_for_timeout(600)
C(
    "a found table opens",
    pg.evaluate("location.hash").startswith("#ds-") and pg.input_value("#dsName") == "Zebra plate"
    if pg.locator("#dsName").is_visible()
    else pg.evaluate("document.querySelector('#dsName').value") == "Zebra plate",
)
h.go("search", 300)
pg.fill("#q", "qqqq")
C("nothing found says so", "Nothing matches" in pg.inner_text("#qres"))
pg.evaluate("binWithUndo(Store.list('dataset').find(d=>d.name==='Zebra plate'))")
h.go("bin", 400)
C("the Bin lists it", "Zebra plate" in pg.inner_text("#main"))
pg.click('[data-bin="restore"]')
pg.wait_for_timeout(300)
C("restore empties the Bin", "The Bin is empty" in pg.inner_text("#main"))

# each page on small, wide and landscape screens
JS = """()=>{const o=[],W=innerWidth;if(document.documentElement.scrollWidth>W+1)o.push('scrolls sideways');for(const e of document.querySelectorAll('#main button,#main a.btn,#main select,#main input:not(.sr):not(.sw2),#main label.dtpick,header.top button')){const r=e.getBoundingClientRect();if(!r.width)continue;if(e.type!=='range'&&r.height<43*Math.min(1,window.BSFit?BSFit.scale():1))o.push('short '+Math.round(r.height)+' '+(e.id||e.textContent.trim().slice(0,20)||e.getAttribute('aria-label')));if(r.right>W+1||r.left<-1)o.push('off '+(e.id||e.textContent.trim().slice(0,20)))}return o}"""
for w, hh in ((320, 640), (844, 390), (820, 1180), (1280, 800)):
    pg.set_viewport_size({"width": w, "height": hh})
    out = []
    for r in ("data", "colonies", "scan", "sync", "search", "bin", "calc-sci"):
        h.go(r, 350)
        out += [r + ": " + z for z in pg.evaluate(JS)]
    C(f"{w}x{hh}: small pages fit", not out, out[:8])
C("no page errors", not h.errs, h.errs[:4])
n = sum(1 for r in h.results if r[1])
print(f"{n}/{len(h.results)} passed")
h.close()
sys.exit(n != len(h.results))
