"""Paste from clipboard and the sound settings, tapped as a user would. A stand-in plays the Android plugins; a plain page uses the browser's own paste."""

import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[2] / "docs"
BAD = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


FAKE = """
localStorage.setItem('benchside.welcomed','true'); sessionStorage.setItem('bsOpened','1');
const cv = document.createElement('canvas'); cv.width = 240; cv.height = 160; const x = cv.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0,0,240,160); x.fillStyle = '#222'; x.fillRect(40,60,30,8); x.fillRect(100,60,30,8);
window.CLIP = { image: true, id: '1', reads: 0, picks: 0, png: cv.toDataURL('image/png').split(',')[1] };
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
  BenchClip: { has: async () => ({ image: CLIP.image, id: CLIP.id }), read: async () => { CLIP.reads++; if (!CLIP.image) throw Object.assign(new Error('none'), { code: 'none' }); return { mime: 'image/png', data: CLIP.png }; } },
  BenchTone: { pick: async () => { CLIP.picks++; return CLIP.cancel ? {} : { uri: 'content://tones/7', name: 'Morning bell' }; }, play: async o => { CLIP.played = o.uri; } },
  BenchAlarm: { prefs: async o => { CLIP.prefs = o; }, list: async () => ({ items: [] }), schedule: async o => { (CLIP.set = CLIP.set || []).push(o); }, cancel: async () => {}, addListener: () => ({ remove() {} }), status: async () => ({}) } } };
"""
DEEP = "const E=[];(function w(r){r.querySelectorAll('*').forEach(e=>{E.push(e);if(e.shadowRoot)w(e.shadowRoot)})})(document);"


def ok(what, good, more=""):
    print(("ok   " if good else "FAIL ") + what + (f" :: {more}" if not good else ""))
    if not good:
        BAD.append(what)


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(DOCS)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_address[1]}/index.html"

with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
    c.add_init_script(
        "if(document.readyState==='loading'&&!window.CLIP)document.addEventListener('readystatechange',()=>{},{once:true});"
        + FAKE
    )
    pg = c.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())

    def go(h):
        pg.evaluate("h=>{location.hash=h}", h)
        pg.wait_for_timeout(700)

    def tap(text):
        got = pg.evaluate(
            "t=>{"
            + DEEP
            + "const b=E.filter(e=>e.matches('button,label,[role=button],[role=menuitem]')&&e.getClientRects().length&&(e.textContent.trim()===t||e.getAttribute('aria-label')===t)).pop();if(!b)return false;b.click();return true}",
            text,
        )
        pg.wait_for_timeout(700)
        return got

    def seen(text):
        return pg.evaluate(
            "t=>{"
            + DEEP
            + "return E.some(e=>!e.children.length&&e.getClientRects().length&&e.textContent.includes(t))}",
            text,
        )

    pg.goto(BASE)
    pg.wait_for_timeout(1200)
    go("colonies")
    ok("colony: asks about the copied image", seen("Use the image you copied?"))
    ok("asking reads nothing", pg.evaluate("CLIP.reads") == 0)
    ok("Not now", tap("Not now") and not seen("Use the image you copied?"))
    go("tools")
    go("colonies")
    ok("not asked again for the same image", not seen("Use the image you copied?"))
    pg.evaluate("CLIP.id='2'; void 0")
    go("tools")
    go("colonies")
    ok("a new image is offered", seen("Use the image you copied?"))
    go("tools")
    ok("the question leaves with the screen", not seen("Use the image you copied?"))
    go("colonies")
    tap("Use it")
    pg.wait_for_timeout(900)
    ok("Use it: the plate photo opens", pg.evaluate("CLIP.reads") == 1 and pg.is_visible("#col-work"))
    pg.evaluate("CLIP.image=false; void 0")
    go("tools")
    pg.reload()
    pg.wait_for_timeout(1200)
    pg.evaluate("CLIP.image=false; void 0")
    go("colonies")
    tap("Paste from clipboard")
    ok("nothing copied: says so", seen("There is no image on the clipboard"))
    pg.evaluate("CLIP.image=true; CLIP.id='3'; void 0")
    for tool, new in (("gel", "New gel"), ("photo-measure", None)):
        go(tool)
        names = pg.evaluate(
            "()=>{"
            + DEEP
            + "return E.filter(e=>e.localName==='button'&&e.getClientRects().length).map(e=>e.textContent.trim()||e.getAttribute('aria-label')).slice(0,40)}"
        )
        first = next(
            (
                n
                for n in names
                if n in (new, "New gel", "New photo", "New measurement", "Measure a photo")
                or (n and n.startswith("New"))
            ),
            None,
        )
        ok(f"{tool}: a new one", bool(first and tap(first)), names)
        ok(f"{tool}: asks", seen("Use the image you copied?"))
        ok(f"{tool}: has the row", seen("Paste from clipboard"))
        tap("Paste from clipboard")
        pg.wait_for_timeout(1200)
        ok(f"{tool}: the image opens", not seen("Enable camera") and not seen("Paste from clipboard"))
        pg.evaluate("t=>{CLIP.id=t; void 0}", tool)
    go("scan")
    pg.evaluate("setPref('ai',Object.assign(pref('ai',{})||{},{provider:'google',apiKey:'x',model:'m'})); void 0")
    go("tools")
    go("scan")
    if pg.is_visible("#scanPaste"):
        tap("Paste a photo from the clipboard")
        ok("import: the image is added", pg.evaluate("scanFiles().length") == 1 and seen("Pasted image.png"))
    else:
        print("note: the import page wants an AI key, skipped")
    go("settings")
    tap("Alarms and notifications") or tap("Notifications")
    pg.wait_for_timeout(300)
    where = pg.evaluate("()=>location.hash")
    if not pg.query_selector("#al-sound"):
        for h in ("settings-alarms", "settings-notify", "settings/alerts", "set-alarms"):
            go(h)
            if pg.query_selector("#al-sound"):
                break
    ok("sound settings are there", bool(pg.query_selector("#al-sound")), where)
    if pg.query_selector("#al-sound"):
        opts = pg.eval_on_selector_all("#al-sound option", "l=>l.map(o=>o.textContent)")
        ok("eight sounds, none, and the phone's own", len(opts) >= 9 and "From phone…" in opts, opts)
        pg.select_option("#al-sound", "melody")
        ok("a new sound is kept", pg.evaluate("BSAlert.prefs().sound") == "melody")
        ok("alarms follow it", pg.evaluate("BSAlert.soundFor('alarm')") == "melody")
        pg.select_option("#al-sound2", "tone")
        pg.wait_for_timeout(300)
        p = pg.evaluate("BSAlert.prefs()")
        ok(
            "a phone tone for alarms only",
            p["alarmSound"] == "tone" and p["alarmTone"]["name"] == "Morning bell" and p["sound"] == "melody",
            p,
        )
        ok("its name is shown", seen("Morning bell"))
        q = pg.evaluate("CLIP.prefs||{}")
        ok(
            "Android is told",
            q.get("alarmTone") == "content://tones/7" and q.get("alarmSound") == "tone" and q.get("sound") == "melody",
            q,
        )
        pg.click('[data-act="al-play2"]')
        pg.wait_for_timeout(200)
        ok("it can be heard", pg.evaluate("CLIP.played") == "content://tones/7")
        pg.evaluate("CLIP.cancel=true; void 0")
        pg.select_option("#al-sound", "tone")
        pg.wait_for_timeout(300)
        ok(
            "backing out of the list keeps the old sound",
            pg.evaluate("BSAlert.prefs().sound") == "melody" and pg.input_value("#al-sound") == "melody",
        )
        pg.select_option("#al-sound2", "")
        ok("back to the same as timers", pg.evaluate("BSAlert.soundFor('alarm')") == "melody")
    ok("no page errors", not errs, errs)
    # a browser: Ctrl+V
    c2 = b.new_context(viewport={"width": 1280, "height": 800}, service_workers="block")
    c2.add_init_script("localStorage.setItem('benchside.welcomed','true');sessionStorage.setItem('bsOpened','1')")
    pg = c2.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(BASE + "#colonies")
    pg.wait_for_timeout(1500)
    pg.evaluate(
        """async()=>{const cv=document.createElement('canvas');cv.width=200;cv.height=200;cv.getContext('2d').fillRect(50,50,20,20);const bl=await new Promise(r=>cv.toBlob(r));const d=new DataTransfer();d.items.add(new File([bl],'a.png',{type:'image/png'}));document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"""
    )
    pg.wait_for_timeout(1000)
    ok("browser: Ctrl+V opens the image", pg.is_visible("#col-work"))
    ok("browser: no page errors", not errs, errs)
    b.close()
print("FAILED:", BAD or "nothing")
raise SystemExit(bool(BAD))
