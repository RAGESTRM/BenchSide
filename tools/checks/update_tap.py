"""Updating the app: fills an older version with work, puts the new version in its place, and checks that nothing is lost.
usage: python3 tools/checks/update_tap.py OLD_DOCS_FOLDER   (for instance: git archive origin/main docs | tar x -C /tmp/old)"""

import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

NEW = os.environ.get("DOCS", os.path.abspath(os.path.join(os.path.dirname(__file__), "../../docs")))
root = {"dir": os.path.abspath(sys.argv[1])}


class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=root["dir"], **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Q)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
BOARDS = ["calc-mix", "calc-buffer", "cells", "blood", "culture", "plates", "protocols", "counter", "eq", "curve", "notes"]
EXP = ["qpcr", "growth", "kinetics", "digest", "reader", "stock", "freezer"]
CL = "t=>{const r=[document,...[...document.querySelectorAll('*')].filter(e=>!e.closest('.swl')).map(e=>e.shadowRoot).filter(Boolean)];for(const s of r){const b=[...s.querySelectorAll('button')].find(b=>new RegExp(t,'i').test((b.getAttribute('aria-label')||b.textContent).trim())&&b.getBoundingClientRect().width);if(b){b.click();return b.textContent.trim().slice(0,40)}}return 0}"
DUMP = "()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}"
TXT = "()=>{const b=[...document.querySelectorAll('#bsScreen>.bs-board')].pop();return (b?b.shadowRoot.querySelector('.dc-root'):document.querySelector('#main')).innerText.replace(/\\s+/g,' ')}"
bad = good = 0


def ok(name, c, more=""):
    global bad, good
    if c:
        good += 1
    else:
        bad += 1
        print("FAIL", name, str(more)[:400])


with sync_playwright() as p:
    b = p.chromium.launch()
    cx = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True, service_workers="block")
    pg = cx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    def start():
        pg.goto(base + "#home")
        pg.wait_for_timeout(500)
        pg.evaluate("localStorage.setItem('benchside.welcomed','true')")
        pg.reload()
        pg.wait_for_timeout(400)
        pg.evaluate("window.BSSplash&&BSSplash.end()")
        pg.wait_for_timeout(1200)

    def go(r, w=900):
        pg.evaluate("r=>{location.hash=r}", r)
        pg.wait_for_timeout(w)

    items = "()=>{const o=[];['note','dataset','protocol','run'].forEach(k=>{try{Store.list(k).forEach(x=>o.push([k,x.id,x.name||x.title||'']))}catch(e){}});return o}"
    start()
    old = pg.evaluate("()=>(document.documentElement.outerHTML.match(/js\\/look\\.js/)?1:0)")
    for r in BOARDS + EXP:
        go(r)
        got = pg.evaluate(CL, "example")
        ok("old: an example in " + r, got, got)
        pg.wait_for_timeout(700)
    pg.evaluate("()=>Store.put({id:'dsu',kind:'dataset',name:'Update table',columns:['A','B'],rows:[['1','2'],['2','4.1'],['3','6']],updated:Date.now()})")
    pg.evaluate("()=>{localStorage.setItem('benchside.userName','\"Asha\"');localStorage.setItem('benchside.theme','\"dark\"');localStorage.setItem('benchside.accent','\"sage\"')}")
    pg.wait_for_timeout(1500)
    was, kinds = pg.evaluate(DUMP), pg.evaluate(items)
    seen = {}
    for r in BOARDS + EXP + ["ds-dsu"]:
        go(r)
        seen[r] = pg.evaluate(TXT)
    errs.clear()
    root["dir"] = NEW
    pg.reload()
    pg.wait_for_timeout(500)
    pg.evaluate("window.BSSplash&&BSSplash.end()")
    pg.wait_for_timeout(1500)
    ok("the new version is running", pg.evaluate("()=>!!window.BSLook||/looks\\//.test(document.documentElement.outerHTML)"))
    now, kinds2 = pg.evaluate(DUMP), pg.evaluate(items)
    lost = [k for k in was if k not in now]
    ok("no saved key is lost", not lost, lost)
    ok("same notes, tables, protocols and runs", kinds == kinds2, (kinds, kinds2))
    ok("name, theme and colour are kept", all(was[k] == now.get(k) for k in ("benchside.userName", "benchside.theme", "benchside.accent")))
    for r in BOARDS + EXP + ["ds-dsu"]:
        go(r)
        t = pg.evaluate(TXT)
        title = [w for w in ("Example", "HEK293", "Smear", "DMEM", "Update table") if w in seen[r]]
        ok("still there: " + r, all(w in t for w in title) and "had a spill" not in t and len(t) > 40, t[:200])
    # an old master mix has no template volume, an old recipe has fixed amounts without a batch size: they must still work out
    go("calc-mix")
    print("  opened", pg.evaluate("()=>{const b=[...document.querySelectorAll('#bsScreen>.bs-board')].pop().shadowRoot,e=[...b.querySelectorAll('[aria-label]')].find(e=>/^Example PCR mix/.test(e.getAttribute('aria-label')));e&&e.click();return e?e.localName:0}"))
    pg.wait_for_timeout(800)
    t = pg.evaluate(TXT)
    ok("old master mix still totals", "NaN" not in t and "undefined" not in t and "Total" in t, t[-300:])
    for r in BOARDS + EXP:
        go(r, 500)
        t = pg.evaluate(TXT)
        ok("no broken number in " + r, "NaN" not in t and "undefined" not in t, t[:200])
    ok("no errors", not errs, errs)
    b.close()
print("update:", good, "ok", bad, "bad")
