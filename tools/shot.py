"""Render a .dc.html board with the app's board runtime and take screenshots after scripted steps.
usage: python shot.py board.dc.html outprefix '[["shot"],["click","text=Manual"],["wait",400],["shot"]]'
steps: click <selector>, long <selector> (long press), eval <js on component c>, wait ms, shot, dark
"""
import json, sys, re, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
sys.path.insert(0, '/home/claude/BenchSide-gh/scripts')
import port_boards as pb
from pathlib import Path
board, prefix, steps = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]) if len(sys.argv) > 3 else [["shot"]]
p = Path(board)
pb.SRC = p.parent
s = p.read_text()
css = pb.part(s, "<style>", "</style>")
html = pb.part(s, "</helmet>", "</x-dc>")
js = pb.part(s, "data-dc-script data-props=", "</script>"); js = js[js.index(">")+1:]
docs = '/home/claude/BenchSide-gh/docs'
page_html = f"""<!doctype html><html><head><meta charset=utf-8><link rel=stylesheet href="/fonts/fonts.css">
<style>body{{margin:0;background:#F2F2F0}}#s{{position:relative;width:390px;height:100vh;overflow:hidden}}</style></head><body><div id=s></div>
<script src="/js/boards.js"></script><script>
BSBoards.register("X", {{css:{json.dumps(css)}, html:{json.dumps(html)}, make:function(DCLogic){{ {js}
return Component; }} }});
BSBoards.mount(document.getElementById('s'),'X',{{}});
</script></body></html>"""
Path(docs, '_shot.html').write_text(page_html)
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=docs)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
H.log_message = lambda *a: None
n = 0; errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch(); H_ = int(os.environ.get('VH','844')); pg = b.new_page(viewport={'width': 390, 'height': H_}, device_scale_factor=1)
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://127.0.0.1:{port}/_shot.html'); pg.wait_for_timeout(500)
    for st in steps:
        k = st[0]
        try:
            if k == 'click': pg.locator(st[1]).first.click(timeout=3000); pg.wait_for_timeout(st[2] if len(st) > 2 else 450)
            elif k == 'long':
                el = pg.locator(st[1]).first; bb = el.bounding_box(); pg.mouse.move(bb['x']+bb['width']/2, bb['y']+bb['height']/2); pg.mouse.down(); pg.wait_for_timeout(650); pg.mouse.up(); pg.wait_for_timeout(450)
            elif k == 'wheel': pg.locator(st[1]).first.evaluate("(m,y)=>{m.scrollTop=y}", st[2]); pg.wait_for_timeout(st[3] if len(st) > 3 else 700)
            elif k == 'select': pg.locator(st[1]).first.select_option(str(st[2])); pg.wait_for_timeout(300)
            elif k == 'fill': pg.locator(st[1]).first.fill(st[2]); pg.wait_for_timeout(300)
            elif k == 'scroll': pg.locator('main').first.evaluate("(m,y)=>{m.scrollTop=y}", st[1]); pg.wait_for_timeout(300)
            elif k == 'wait': pg.wait_for_timeout(st[1])
            elif k == 'shot': n += 1; pg.screenshot(path=f'{prefix}{n:02d}.png')
        except Exception as e:
            errs.append(f'step {st}: {str(e)[:200]}')
    b.close()
srv.shutdown(); os.remove(Path(docs, '_shot.html'))
print('shots', n, 'errors', errs)
