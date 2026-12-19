"""Render a .dc.html board in the Design canvas runtime (from Kristen's project export) and screenshot scripted steps.
usage: python cshot.py board.dc.html outprefix '[steps]'   (same steps as shot.py)"""
import json, sys, http.server, threading, functools, os, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
board, prefix, steps = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]) if len(sys.argv) > 3 else [["shot"]]
d = Path(tempfile.mkdtemp()); shutil.copytree('/home/claude/_canvaszip/_runtime', d / '_runtime')
src = Path(board).read_text().replace('<script src="./support.js"></script>', '<script src="./_runtime/react.js"></script>\n<script src="./_runtime/react-dom.js"></script>\n<script src="./_runtime/support.js"></script>')
(d / 'b.html').write_text(src)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d)); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
n = 0; errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': int(os.environ.get('VH', '844'))}, device_scale_factor=1)
    pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:300]))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/b.html'); pg.wait_for_timeout(1500)
    for st in steps:
        k = st[0]
        try:
            if k == 'click': pg.locator(st[1]).first.click(timeout=3000); pg.wait_for_timeout(st[2] if len(st) > 2 else 450)
            elif k == 'select': pg.locator(st[1]).first.select_option(str(st[2])); pg.wait_for_timeout(300)
            elif k == 'fill': pg.locator(st[1]).first.fill(st[2]); pg.wait_for_timeout(300)
            elif k == 'scroll': pg.locator('main').first.evaluate("(m,y)=>{m.scrollTop=y}", st[1]); pg.wait_for_timeout(300)
            elif k == 'wheel': pg.locator(st[1]).first.evaluate("(m,y)=>{m.scrollTop=y}", st[2]); pg.wait_for_timeout(st[3] if len(st) > 3 else 700)
            elif k == 'wait': pg.wait_for_timeout(st[1])
            elif k == 'shot': n += 1; pg.screenshot(path=f'{prefix}{n:02d}.png')
        except Exception as e:
            errs.append(f'step {st}: {str(e)[:200]}')
    b.close()
srv.shutdown(); shutil.rmtree(d)
print('shots', n, 'errors', errs)
