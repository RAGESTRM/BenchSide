"""Run the real app (docs/) in a phone-sized browser and play scripted steps.
usage: python app.py outprefix '[steps]'
steps: ["go", "#route"], ["click", selector], ["bclick", text or aria] (inside the board), ["wait", ms], ["shot"],
       ["eval", js], ["reload"], ["fill", selector, text]
Board elements live in a shadow root; Playwright's css/text selectors pierce it.
"""
import json, sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright

prefix, steps = sys.argv[1], json.loads(sys.argv[2])
docs = os.environ.get('DOCS', '/home/claude/benchside/docs')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=docs))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
n, errs, logs = 0, [], []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, service_workers='block')
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: m.type in ('error', 'warning') and logs.append(m.type + ': ' + m.text[:200]))
    pg.goto(base + '#home'); pg.wait_for_timeout(1200)
    for st in steps:
        k = st[0]
        try:
            if k == 'go': pg.evaluate("h => { location.hash = h }", st[1]); pg.wait_for_timeout(st[2] if len(st) > 2 else 700)
            elif k == 'click': pg.locator(st[1]).first.click(timeout=3000); pg.wait_for_timeout(st[2] if len(st) > 2 else 450)
            elif k == 'bclick':
                loc = pg.locator('.bs-board').get_by_role('button', name=st[1], exact=True)
                if not loc.count(): loc = pg.locator('.bs-board').locator('text=' + st[1])
                loc.first.click(timeout=3000); pg.wait_for_timeout(st[2] if len(st) > 2 else 450)
            elif k == 'aclick': pg.locator('.bs-board [aria-label^="%s"]' % st[1]).first.click(timeout=3000); pg.wait_for_timeout(st[2] if len(st) > 2 else 500)
            elif k == 'fill': pg.locator(st[1]).first.fill(st[2]); pg.wait_for_timeout(300)
            elif k == 'wait': pg.wait_for_timeout(st[1])
            elif k == 'eval': r = pg.evaluate(st[1]); print('eval:', json.dumps(r)[:600])
            elif k == 'reload': pg.reload(); pg.wait_for_timeout(1200)
            elif k == 'shot': n += 1; pg.screenshot(path='%s%02d.png' % (prefix, n))
        except Exception as e:
            errs.append('step %s: %s' % (st, str(e)[:200]))
    b.close()
srv.shutdown()
print('shots', n, 'errors', errs, 'console', logs[:8])
