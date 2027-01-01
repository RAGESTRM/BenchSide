"""Tools use line icons, empty screens use drawings, the plate is found in a photo, and AI settings need only a key."""

import os, sys, tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import H
from PIL import Image, ImageDraw

h = H()
pg = h.pg
R = []


def ok(n, c, x=""):
    R.append(bool(c))
    print("ok " if c else "BAD", n, x)


SH = os.environ.get("SHOTS")


def snap(n):
    if SH:
        pg.screenshot(path=f"{SH}/{n}.png")


DEEP = """sel=>{const inSide=e=>{while(e){if(e.classList&&e.classList.contains("swl"))return true;e=e.parentNode||e.host}return false};const o=[];const w=n=>{n.querySelectorAll('*').forEach(e=>{if(e.matches(sel)&&e.getClientRects().length&&!inSide(e))o.push(e);if(e.shadowRoot)w(e.shadowRoot)})};w(document);return o.length}"""
h.go("tools", 900)
ok("no drawings on the Tools page", pg.evaluate(DEEP, "svg[data-art],svg.art") == 0)
ok(
    "line icons on the tiles",
    pg.evaluate(DEEP, ".toolgrid svg path[fill-opacity]") >= 12,
    pg.evaluate(DEEP, ".toolgrid svg"),
)
snap("tools")
h.go("home", 900)
ok(
    "Home row has line icons",
    pg.locator('.tgrid .tic svg[viewBox="0 0 24 24"]').count() >= 3 and pg.locator(".tgrid svg.art").count() == 0,
)
snap("home")
h.go("plates", 900)
ok("an empty tool still has its drawing", pg.evaluate(DEEP, 'svg[data-art="plates"]') == 1)
snap("empty")
im = Image.new("RGB", (1000, 750), (24, 28, 32))
d = ImageDraw.Draw(im)
d.ellipse((140, 110, 720, 690), fill=(222, 196, 132))
n = 0
for i in range(9):
    for j in range(9):
        x, y = 430 + (i - 4) * 55, 400 + (j - 4) * 55
        if (x - 430) ** 2 + (y - 400) ** 2 < 235**2:
            d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(250, 244, 222))
            n += 1
f = os.path.join(tempfile.mkdtemp(), "plate.png")
im.save(f)
h.go("colonies", 900)
pg.locator("input[type=file]").last.set_input_files(f)
pg.wait_for_timeout(1500)
ok(
    "a small plate off to one side is counted",
    pg.inner_text("#col-count") == str(n),
    f"{pg.inner_text('#col-count')} of {n}",
)
ok("the ring sits on the plate", pg.evaluate("Math.hypot(Col.dish.cx-430,Col.dish.cy-400)<5"))
pg.evaluate("document.querySelector('#col-wrap').scrollIntoView()")
pg.wait_for_timeout(300)
snap("colonies")
r = pg.locator("#col-cv").bounding_box()
pg.mouse.click(r["x"] + 430 / 1000 * r["width"], r["y"] + 400 / 750 * r["height"])
ok("tapping a marker removes it", pg.inner_text("#col-count") == str(n - 1))
sent = []


def ans(q):
    sent.append(q.request.post_data_json)
    q.fulfill(
        json={"choices": [{"message": {"content": "OK"}, "finish_reason": "stop"}]},
        headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*"},
    )


pg.route("https://generativelanguage.googleapis.com/**", ans)
pg.route("https://api.groq.com/**", ans)
h.go("settings", 900)
pg.select_option("#ai-prov", "gemini")
pg.fill("#ai-key", "made-up-key-one")
ok("a link to get a key", "aistudio.google.com" in pg.get_attribute("#aiGetKey a", "href"), pg.inner_text("#aiGetKey"))
pg.click("[data-act=test]")
pg.wait_for_timeout(700)
ok(
    "Gemini connects with only a key",
    pg.inner_text("#aiStatus").startswith("Connected")
    and "gemini-flash-latest" in pg.inner_text("#aiStatus")
    and sent[-1]["model"] == "gemini-flash-latest",
    pg.inner_text("#aiStatus"),
)
ok("assistant is ready", pg.evaluate("aiReady()"))
pg.evaluate("document.getElementById('aiBlock').scrollIntoView();window.scrollBy(0,-90)")
pg.wait_for_timeout(300)
snap("ai")
pg.select_option("#ai-prov", "groq")
ok("one company's key is not sent to another", pg.input_value("#ai-key") == "")
pg.select_option("#ai-prov", "gemini")
ok("going back brings the key back", pg.input_value("#ai-key") == "made-up-key-one")
pg.select_option("#ai-prov", "groq")
pg.fill("#ai-key", "made-up-key-two")
pg.click("[data-act=save]")
pg.wait_for_timeout(200)
h.go("scan", 900)
pg.locator("#scanFile").set_input_files(f)
k = len(sent)
pg.click("#scanGo")
pg.wait_for_timeout(1500)
ok("Groq says it cannot read photos", "reads text only" in pg.inner_text("body") and len(sent) == k)
pg.evaluate("setPref('theme','dark');document.documentElement.dataset.theme='dark'")
h.go("tools", 900)
snap("tools_dark")
h.go("home", 900)
snap("home_dark")
print(sum(R), "/", len(R))
h.b.close()
h.pw.stop()
sys.exit(0 if all(R) else 1)
