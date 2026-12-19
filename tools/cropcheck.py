"""Find cropped, cut-off or colliding text and controls in a board, in either runtime.

usage: python cropcheck.py BOARD.dc.html app|canvas out.json '[[base steps], [base steps], ...]' [--deep]
For each base state: load fresh, run its steps, audit. With --deep, also click every visible
control in that state once (fresh load each time) and audit what opens.
Findings: clipX / clipY (text cut by its own box), cut (text or control cut by a clipping ancestor),
offscreen (past the phone's left/right edge), overlap (two pieces of text on top of each other),
ellipsis (text shortened with "…" by CSS; reported separately so each can be judged).
"""
import json, sys, os, shutil, tempfile, http.server, threading, functools
from pathlib import Path
from playwright.sync_api import sync_playwright

AUDIT = r"""
() => {
  const out = [], VW = innerWidth; const host = document.querySelector('.bs-board'); const R = (host && host.shadowRoot) || document; const root = R === document ? document.body : R;
  const clipAnc = el => { const a = []; let p = el.parentElement; while (p && p !== document.body) { const cs = getComputedStyle(p);
      const ox = cs.overflowX, oy = cs.overflowY;
      if (!(p instanceof SVGElement) && (/auto|scroll/.test(ox) || /auto|scroll/.test(oy))) break;  // inside a scroller: being scrolled out of view is not a crop
      if (p instanceof SVGSVGElement && cs.overflow !== 'visible') a.push([p, true, true]);
      else if (!(p instanceof SVGElement)) { const hx = ox === 'hidden' || ox === 'clip', hy = oy === 'hidden' || oy === 'clip'; if (hx || hy) a.push([p, hx, hy]); }
      p = p.parentElement; } return a; };
  const label = el => { let t = (el.getAttribute && (el.getAttribute('aria-label'))) || (el.textContent || '').trim(); return t.replace(/\s+/g, ' ').slice(0, 60); };
  const vis = el => { for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; while ((n = walker.nextNode())) {
    if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || !vis(el)) continue;
    if (el.closest('style,script,title')) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5); if (!rs.length) continue;
    const r = rg.getBoundingClientRect(); const txt = n.textContent.trim().replace(/\s+/g, ' ').slice(0, 50);
    texts.push({ r, txt, el });
    const cs = getComputedStyle(el);
    if (!(el instanceof SVGElement)) {
      if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push({ kind: 'ellipsis', txt });
      else if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1) out.push({ kind: 'clipX', txt, by: el.scrollWidth - el.clientWidth });
      if ((cs.overflowY === 'hidden' || cs.overflowY === 'clip') && el.scrollHeight > el.clientHeight + 1) out.push({ kind: 'clipY', txt, by: el.scrollHeight - el.clientHeight });
    }
    for (const [a, hx, hy] of clipAnc(el)) { const b = a.getBoundingClientRect();
      if (a.closest('[data-cc-skip]')) continue;
      const dx = hx ? Math.max(b.left - r.left, r.right - b.right) : 0, dy = hy ? Math.max(b.top - r.top, r.bottom - b.bottom) : 0;
      // fully outside = hidden on purpose (scrolled away, collapsed); only partial cuts count
      const outside = r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
      if (!outside && (dx > 1.5 || dy > 1.5)) { out.push({ kind: 'cut', txt, by: Math.round(Math.max(dx, dy)), box: label(a).slice(0, 30), tag: a.tagName }); break; } }
    if (r.left < -1 || r.right > VW + 1) out.push({ kind: 'offscreen', txt });
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 3 && iy > 3) {
      // both pieces of text must really be seen at the spot where they meet: same stack, nothing opaque between them
      const cx = (Math.max(a.r.left, b.r.left) + Math.min(a.r.right, b.r.right)) / 2, cy = (Math.max(a.r.top, b.r.top) + Math.min(a.r.bottom, b.r.bottom)) / 2;
      const stack = R.elementsFromPoint ? R.elementsFromPoint(cx, cy) : document.elementsFromPoint(cx, cy);
      const at = t => stack.findIndex(e => e === t.el || t.el.contains(e) || (e.contains(t.el) && e !== document.body));
      const ia = stack.findIndex(e => e === a.el || a.el.contains(e)), ib = stack.findIndex(e => e === b.el || b.el.contains(e));
      if (ia < 0 || ib < 0) continue;
      const lo = Math.min(ia, ib), hi = Math.max(ia, ib), lower = ia > ib ? a : b;
      let covered = false;
      for (let k = lo; k < hi; k++) { const e = stack[k]; if (e.contains(lower.el)) continue; const cs = getComputedStyle(e); const m = cs.backgroundColor.match(/[\d.]+/g);
        if ((m && (m.length < 4 || +m[3] > 0.5) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' || cs.backdropFilter !== 'none') { covered = true; break; } }
      if (!covered) out.push({ kind: 'overlap', txt: a.txt + ' ⟷ ' + b.txt });
    }
  }
  // controls cut by a clipping box (buttons, fields)
  for (const el of R.querySelectorAll('button,input,select,textarea')) { if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 2) continue;
    for (const [a, hx, hy] of clipAnc(el)) { const b = a.getBoundingClientRect(); if (a.closest('[data-cc-skip]')) continue;
      const outside = r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom;
      const dx = hx ? Math.max(b.left - r.left, r.right - b.right) : 0, dy = hy ? Math.max(b.top - r.top, r.bottom - b.bottom) : 0;
      if (!outside && (dx > 2 || dy > 2)) { out.push({ kind: 'cutCtl', txt: label(el), by: Math.round(Math.max(dx, dy)), box: label(a).slice(0, 30), tag: a.tagName }); break; } }
    if (r.left < -1 || r.right > VW + 1) out.push({ kind: 'offscreen', txt: label(el) }); }
  return out;
}
"""

CLICKABLES = r"""() => { const host = document.querySelector('.bs-board'); const R = (host && host.shadowRoot) || document; return [...R.querySelectorAll('button,[role=button],input[type=checkbox]')].filter(el => { const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
  for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; }
  const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; if (cy < 0 || cy > innerHeight || cx < 0 || cx > innerWidth) return false;
  const e = R.elementFromPoint(cx, cy); return e && (e === el || el.contains(e)); }).map(el => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)); }"""


def make_page(board, runtime, tmp):
    if runtime == 'canvas':
        shutil.copytree('/home/claude/_canvaszip/_runtime', tmp / '_runtime')
        src = Path(board).read_text().replace('<script src="./support.js"></script>', '<script src="./_runtime/react.js"></script>\n<script src="./_runtime/react-dom.js"></script>\n<script src="./_runtime/support.js"></script>')
        (tmp / 'b.html').write_text(src)
        return str(tmp), 'b.html', 1400
    sys.path.insert(0, '/home/claude/BenchSide-gh/scripts')
    import port_boards as pb
    p = Path(board); pb.SRC = p.parent; s = p.read_text()
    css = pb.part(s, "<style>", "</style>"); html = pb.part(s, "</helmet>", "</x-dc>")
    js = pb.part(s, "data-dc-script data-props=", "</script>"); js = js[js.index(">") + 1:]
    docs = Path('/home/claude/BenchSide-gh/docs')
    nm = '_cc%d.html' % os.getpid()
    (docs / nm).write_text(f"""<!doctype html><html><head><meta charset=utf-8><link rel=stylesheet href="/fonts/fonts.css">
<style>body{{margin:0;background:#F2F2F0}}#s{{position:relative;width:390px;height:100vh;overflow:hidden}}</style></head><body><div id=s></div>
<script src="/js/boards.js"></script><script>
BSBoards.register("X", {{css:{json.dumps(css)}, html:{json.dumps(html)}, make:function(DCLogic){{ {js}
return Component; }} }});
BSBoards.mount(document.getElementById('s'),'X',{{}});
</script></body></html>""")
    return str(docs), nm, 450


def run_steps(pg, steps, errs):
    for st in steps:
        k = st[0]
        try:
            if k == 'click': pg.locator(st[1]).first.click(timeout=2500); pg.wait_for_timeout(st[2] if len(st) > 2 else 420)
            elif k == 'fill': pg.locator(st[1]).first.fill(st[2]); pg.wait_for_timeout(250)
            elif k == 'scroll': pg.locator('main').first.evaluate("(m,y)=>{m.scrollTop=y}", st[1]); pg.wait_for_timeout(250)
            elif k == 'wait': pg.wait_for_timeout(st[1])
            elif k == 'pad':
                pg.locator('[aria-label^="Edit %s"]' % st[1]).first.click(timeout=2500); pg.wait_for_timeout(300)
                for ch in st[2]:
                    pg.get_by_role('button', name=ch if ch != '.' else 'Decimal point', exact=True).last.click(timeout=2500); pg.wait_for_timeout(60)
                pg.get_by_role('button', name='Done', exact=True).first.click(timeout=2500); pg.wait_for_timeout(350)
            elif k == 'tab':
                for loc in (pg.get_by_role('tab', name=st[1], exact=True), pg.get_by_role('button', name=st[1], exact=True), pg.locator('button:text-is("%s")' % st[1])):
                    if loc.count():
                        loc.first.click(timeout=2500); break
                else:
                    raise Exception('no tab ' + st[1])
                pg.wait_for_timeout(420)
        except Exception as e:
            errs.append('step %s: %s' % (st, str(e)[:120]))


def main():
    board, runtime, outp, bases = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
    deep = '--deep' in sys.argv
    tmp = Path(tempfile.mkdtemp()); root, name, settle = make_page(board, runtime, tmp)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    H = functools.partial(Q, directory=root)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/%s' % (srv.server_address[1], name)
    found, errs = {}, []
    def note(where, items):
        for it in items:
            key = (it['kind'], it['txt'])
            if key not in found: found[key] = dict(it, where=where)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        def fresh():
            ctx = b.new_context(viewport={'width': 390, 'height': int(os.environ.get('VH', '844'))}, reduced_motion='reduce')
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            pg.goto(url); pg.wait_for_timeout(settle); return ctx, pg
        for bi, steps in enumerate(bases):
            ctx, pg = fresh(); run_steps(pg, steps, errs)
            note('base%d' % bi, pg.evaluate(AUDIT))
            # also audit with the page scrolled to the bottom
            try:
                pg.locator('main').first.evaluate('m=>{m.scrollTop=m.scrollHeight}', timeout=800); pg.wait_for_timeout(200); note('base%d/bottom' % bi, pg.evaluate(AUDIT))
            except Exception:
                pass
            labels = pg.evaluate(CLICKABLES) if deep else []
            ctx.close()
            for ci, lab in enumerate(labels):
                ctx, pg = fresh(); run_steps(pg, steps, errs)
                try:
                    clicked = pg.evaluate("""([i, lab]) => { const host = document.querySelector('.bs-board'); const R = (host && host.shadowRoot) || document; const all = [...R.querySelectorAll('button,[role=button],input[type=checkbox]')].filter(el => { const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
                      for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; }
                      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2; if (cy < 0 || cy > innerHeight || cx < 0 || cx > innerWidth) return false;
                      const e = R.elementFromPoint(cx, cy); return e && (e === el || el.contains(e)); });
                      const el = all[i]; if (!el) return false; el.click(); return true; }""", [ci, lab])
                    pg.wait_for_timeout(450)
                    if clicked: note('base%d>%s' % (bi, lab), pg.evaluate(AUDIT))
                except Exception as e:
                    errs.append('click %s: %s' % (lab, str(e)[:120]))
                ctx.close()
        b.close()
    srv.shutdown(); shutil.rmtree(tmp, ignore_errors=True)
    if name.startswith('_cc') and Path(root, name).exists(): os.remove(Path(root, name))
    res = {'board': Path(board).stem, 'runtime': runtime, 'findings': list(found.values()), 'errors': errs[:30]}
    Path(outp).write_text(json.dumps(res, indent=1, ensure_ascii=False))
    kinds = {}
    for f in res['findings']: kinds[f['kind']] = kinds.get(f['kind'], 0) + 1
    print(res['board'], runtime, kinds, 'errors', len(errs))


if __name__ == '__main__':
    main()
