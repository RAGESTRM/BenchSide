"""Time wheels: typing a time, carrying over, AM and PM, in the timer, the alarm, a protocol and the calendar. usage: wheel_tap.py"""

import functools
import http.server
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[2] / "docs"
if not DOCS.exists():
    DOCS = Path("/home/claude/benchside/docs")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(DOCS)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
bad, errs = [], []


def ok(what, good, seen=""):
    print("PASS" if good else "FAIL", what, "" if good else seen)
    if not good:
        bad.append(what)


def page(b, when, fmt="12", mobile=True):
    c = b.new_context(
        viewport={"width": 384, "height": 832} if mobile else {"width": 1232, "height": 742},
        is_mobile=mobile,
        has_touch=mobile,
        user_agent="Mozilla/5.0 (Linux; Android 16) Mobile Chrome" if mobile else None,
        timezone_id="Asia/Kolkata",
    )
    p = c.new_page()
    p.on("pageerror", lambda e: errs.append(str(e)[:200]))
    p.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    p.clock.install(time=when)
    p.add_init_script(
        "localStorage.setItem('benchside.welcomed','true');localStorage.setItem('benchside.timeFmt','\"%s\"');sessionStorage.setItem('bsOpened','1')"
        % fmt
    )
    p.goto(URL + "#timer")
    p.wait_for_timeout(1800)
    return p


def wait(p, ms=500):
    p.wait_for_timeout(ms)


def st(p, *k):
    return p.evaluate("k=>{const s=BSBoards.current().state;return k.map(x=>s[x])}", list(k))


def typ(p, s):
    for ch in s:
        p.keyboard.press(ch)
        wait(p, 120)


def tap_wheel(p, key):
    p.locator(f'[data-wheel="{key}"] .wopt[aria-selected=true]').click()
    wait(p, 150)


with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = page(b, "2026-12-24T06:00:00Z")  # 11:30 in Kolkata
    tap_wheel(p, "tim-nh")
    ok(
        "tapping the number opens a box with the number keyboard",
        p.evaluate("()=>BSWheel.now&&BSWheel.now.el.inputMode") == "numeric",
    )
    typ(p, "013020")
    ok("two digits move on to the next box", st(p, "nH", "nM", "nS") == [1, 30, 20], st(p, "nH", "nM", "nS"))
    p.keyboard.press("Enter")
    wait(p)
    ok("done closes it", p.evaluate("()=>!BSWheel.now"))
    ok(
        "the wheel shows the typed number",
        p.locator('[data-wheel="tim-nm"] .wopt[aria-selected=true]').inner_text() == "30",
    )
    p.evaluate("()=>BSBoards.current().setState({nH:0,nM:5,nS:0})")
    wait(p)
    tap_wheel(p, "tim-nm")
    typ(p, "90")
    ok("90 minutes becomes 1 h 30", st(p, "nH", "nM", "nS") == [1, 30, 0], st(p, "nH", "nM", "nS"))
    p.keyboard.press("Escape")
    wait(p)
    tap_wheel(p, "tim-nm")
    p.keyboard.press("ArrowUp")
    wait(p)
    ok("the arrow keys step", st(p, "nM") == [31], st(p, "nM"))
    p.mouse.click(195, 40)
    wait(p)
    ok("leaving an empty box changes nothing", st(p, "nH", "nM") == [1, 31])

    p.get_by_role("tab", name="Alarm").click()
    wait(p, 900)
    ok("the alarm wheel starts at noon", st(p, "aH", "aM", "aAP") == [12, 0, "PM"], st(p, "aH", "aM", "aAP"))
    p.evaluate("()=>BSBoards.current().__host.root.querySelectorAll('[data-wheel=\"tim-ah\"] .wopt')[10].click()")
    wait(p, 900)
    ok("12 PM back to 11 is 11 AM", st(p, "aH", "aAP") == [11, "AM"], st(p, "aH", "aAP"))
    p.evaluate("()=>BSBoards.current().__host.root.querySelectorAll('[data-wheel=\"tim-ah\"] .wopt')[11].click()")
    wait(p, 900)
    ok("and on to 12 again is noon", st(p, "aH", "aAP") == [12, "PM"], st(p, "aH", "aAP"))
    p.evaluate("()=>BSBoards.current().__host.root.querySelectorAll('[data-wheel=\"tim-ah\"] .wopt')[0].click()")
    wait(p, 900)
    ok("12 to 1 stays PM", st(p, "aH", "aAP") == [1, "PM"], st(p, "aH", "aAP"))
    tap_wheel(p, "tim-ah")
    typ(p, "1131")
    ok(
        "typing 11:31 at 11:30 AM means this morning",
        st(p, "aH", "aM", "aAP") == [11, 31, "AM"],
        st(p, "aH", "aM", "aAP"),
    )
    p.keyboard.press("Escape")
    wait(p)
    add = p.get_by_role("button", name=re.compile("^Add at")).inner_text()
    ok("the button says when", "11:31" in add and "AM" in add and "in " in add, add)
    p.evaluate("()=>BSBoards.current().__host.root.querySelectorAll('[data-wheel=\"tim-ap\"] .wopt')[1].click()")
    wait(p, 900)
    p.evaluate("()=>BSBoards.current().__host.root.querySelectorAll('[data-wheel=\"tim-ah\"] .wopt')[11].click()")
    wait(p, 900)
    ok("AM or PM chosen by hand is left alone", st(p, "aH", "aAP") == [12, "PM"], st(p, "aH", "aAP"))
    tap_wheel(p, "tim-ah")
    typ(p, "14")
    ok("14 is 2 PM", st(p, "aH", "aAP") == [2, "PM"], st(p, "aH", "aAP"))
    typ(p, "75")
    ok(
        "75 minutes past is refused",
        st(p, "aM")[0] <= 59 and p.evaluate("()=>BSWheel.now.el.getAttribute('aria-invalid')") == "true",
    )
    p.keyboard.press("Escape")
    wait(p)
    p.screenshot(path="/tmp/wheel.png")

    p = page(b, "2026-12-24T06:00:00Z", "24")
    p.get_by_role("tab", name="Alarm").click()
    wait(p, 900)
    tap_wheel(p, "tim-ah24")
    typ(p, "2305")
    ok("24-hour time", st(p, "aH", "aM", "aAP") == [11, 5, "PM"], st(p, "aH", "aM", "aAP"))
    tap_wheel(p, "tim-ah24") if p.evaluate("()=>!BSWheel.now") else None

    p = page(b, "2026-12-24T06:00:00Z")
    p.evaluate("()=>{location.hash='calendar'}")
    wait(p, 1500)
    p.get_by_role("button", name="Add", exact=True).first.click()
    wait(p, 900)
    p.locator("#fTimed").click()
    wait(p, 700)
    start = p.locator("[data-pick=startTime]").first
    before = start.inner_text()
    start.click()
    wait(p, 700)
    p.locator(".wsc").first.locator("[data-i]").nth(
        int(
            p.evaluate(
                "()=>{const f=d=>{for(const e of d.querySelectorAll('*')){if(e.classList&&e.classList.contains('wsc'))return e;if(e.shadowRoot){const r=f(e.shadowRoot);if(r)return r}}};return Math.round(f(document).scrollTop/33)}"
            )
        )
    ).click()
    wait(p, 200)
    typ(p, "1420")
    wait(p, 300)
    p.screenshot(path="/tmp/wheelcal.png")
    after = p.locator("[data-pick=startTime]").first.inner_text()
    ok("the calendar takes a typed time", "2:20" in after and "PM" in after, before + " -> " + after)

    p = page(b, "2026-12-24T06:00:00Z", mobile=False)
    tap_wheel(p, "tim-nm")
    typ(p, "7")
    p.keyboard.press("Enter")
    typ(p, "9")
    p.keyboard.press("Enter")
    wait(p)
    ok("one digit and Enter, on a computer", st(p, "nM", "nS") == [7, 9], st(p, "nM", "nS"))
    ok("no page errors", not errs, errs)
    b.close()
print("FAILED:", bad or "nothing")
