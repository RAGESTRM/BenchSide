"""Dragging on a photo follows the finger when the page is fitted or the text is set larger, by the viewport tag or by CSS zoom."""

import functools
import http.server
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[2] / "docs"
DEEP = "const E=[];(function w(r){r.querySelectorAll('*').forEach(e=>{E.push(e);if(e.shadowRoot)w(e.shadowRoot)})})(document);"
LINE = (
    "()=>{"
    + DEEP
    + "const t=E.map(e=>e.measureTool).find(Boolean),l=t.project().scale.line;return [t.toScreen(l.x1,l.y1),t.toScreen(l.x2,l.y2)]}"
)
MENU = (
    "()=>{"
    + DEEP
    + "const w=document.documentElement.clientWidth*BSFit.zoom()+1,m=E.filter(e=>/(pm|gl)-menu/.test(e.className)).pop();if(!m)return 'no menu';const q=m.getBoundingClientRect();return q.left>=0&&q.right<=Math.max(w,innerWidth)&&q.top>=0&&q.bottom<=innerHeight?'':[q.left,q.right,q.top,q.bottom,innerWidth,innerHeight].map(Math.round).join()}"
)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(DOCS)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for width, size, phone in (
        (390, "normal", 0),
        (432, "normal", 0),
        (360, "xl", 0),
        (360, "normal", 1),
        (432, "large", 1),
        (1280, "xl", 0),
    ):
        c = b.new_context(
            viewport={"width": width, "height": 860},
            is_mobile=bool(phone),
            has_touch=bool(phone),
            user_agent="Android Mobile Chrome" if phone else None,
            service_workers="block",
        )
        pg = c.new_page()
        errs = []
        pg.on("pageerror", lambda e, errs=errs: errs.append(str(e)[:200]))
        pg.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
        pg.add_init_script(
            f"localStorage.setItem('benchside.welcomed','true');localStorage.setItem('benchside.textSize','\"{size}\"');sessionStorage.setItem('bsOpened','1')"
        )
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html#photo-measure")
        pg.wait_for_timeout(1500)
        pg.evaluate(
            "()=>{"
            + DEEP
            + "E.filter(e=>e.localName==='button'&&/Example/.test(e.textContent)&&e.getClientRects().length).pop().click()}"
        )
        pg.wait_for_timeout(1800)
        (x, y), other = [(p["x"], p["y"]) for p in pg.evaluate(LINE)]
        k = pg.evaluate("visualViewport.scale")
        pg.mouse.move(x, y)
        pg.mouse.down()
        pg.mouse.move(x + 10, y - 20, steps=4)
        pg.mouse.move(x + 24, y - 40, steps=4)
        pg.mouse.up()
        pg.wait_for_timeout(300)
        (x2, y2), other2 = [(p["x"], p["y"]) for p in pg.evaluate(LINE)]
        good = abs(x2 - x - 24) < 3 and abs(y2 - y + 40) < 3 and abs(other[0] - other2[0]) < 1
        pg.evaluate(
            "()=>{"
            + DEEP
            + "E.filter(e=>e.getAttribute('aria-label')==='More options'&&e.getClientRects().length).pop().click()}"
        )
        pg.wait_for_timeout(400)
        menu = pg.evaluate(MENU)
        print(
            "ok  " if good and not menu and not errs else "FAIL",
            width,
            size,
            "tag" if phone else "zoom",
            f"moved {x2 - x:.1f},{y2 - y:.1f}",
            menu,
            errs,
        )
        if not good or menu or errs:
            bad.append((width, size, phone))
        c.close()
    b.close()
print("FAILED:", bad or "nothing")
raise SystemExit(bool(bad))
