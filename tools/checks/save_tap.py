"""Saving files in the Android app: keep on the phone, share, change your mind, and what happens when it fails.
The phone is a stand-in (fake Capacitor plugins). usage: save_tap.py"""

import re
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[2] / "docs"
if not DOCS.exists():
    DOCS = Path("/home/claude/benchside/docs")
FAKE = """
window.__l=[];window.__save={saved:true};
window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{
 Filesystem:{writeFile:o=>{__l.push(['write',o.path,o.directory,o.data.length]);return Promise.resolve({uri:'file:///cache/'+o.path})}},
 Share:{share:o=>{__l.push(['share',o.files[0]]);return Promise.resolve({})}},
 BenchSave:{save:o=>{__l.push(['save',o.name,o.mime]);return __save.code?Promise.reject(Object.assign(new Error(__save.msg),{code:__save.code})):Promise.resolve(__save)}}}};
localStorage.setItem('benchside.welcomed','true');sessionStorage.setItem('bsOpened','1');
"""
bad, errs = [], []


def ok(what, good, seen=""):
    print("PASS" if good else "FAIL", what, "" if good else seen)
    if not good:
        bad.append(what)


server = subprocess.Popen(
    [sys.executable, "-m", "http.server", "8799", "--directory", str(DOCS)],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
time.sleep(1)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    pg = browser.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    pg.add_init_script(FAKE)
    pg.goto("http://127.0.0.1:8799/index.html#settings")
    pg.wait_for_timeout(1800)

    def log():
        seen = pg.evaluate("()=>__l.splice(0)")
        return [x[0] for x in seen], seen

    def toast():
        return pg.evaluate("()=>[...document.querySelectorAll('.toast')].map(x=>x.innerText).join('|')")

    def start():
        log()
        pg.evaluate(
            "()=>{window.__r='waiting';saveFile('Lysozyme: day 1/2.csv','a,b','text/csv').then(x=>window.__r=x)}"
        )
        pg.wait_for_timeout(350)

    pg.locator("[data-act=export]").click()
    pg.wait_for_timeout(500)
    ok("Export backup asks where it goes", pg.locator("[data-sv]").count() == 2)
    pg.screenshot(path="/tmp/save_sheet.png")
    pg.locator("[data-sv=save]").click()
    pg.wait_for_timeout(500)
    kinds, seen = log()
    ok("Save to this phone opens the save window, not the share sheet", kinds == ["write", "save"], seen)
    ok(
        "the backup has its name and type",
        seen[1][1].startswith("benchside-backup-") and seen[1][2] == "application/json",
        seen,
    )
    ok("it says so", "Saved to your phone" in toast(), toast())

    start()
    pg.locator("[data-sv=share]").click()
    pg.wait_for_timeout(300)
    kinds, seen = log()
    ok("Share still shares", kinds == ["write", "share"] and pg.evaluate("()=>__r") == "shared", seen)
    ok("a name Android would refuse is cleaned", seen[0][1] == "Lysozyme- day 1-2.csv", seen)

    start()
    pg.go_back()
    pg.wait_for_timeout(500)
    ok("back closes the question and nothing is written", log()[0] == [] and pg.evaluate("()=>__r") is False)
    start()
    pg.locator("[data-sheet-close]").click()
    pg.wait_for_timeout(300)
    ok("so does the cross", log()[0] == [] and pg.evaluate("()=>__r") is False)

    pg.evaluate("()=>{__save={saved:false}}")
    start()
    pg.locator("[data-sv=save]").click()
    pg.wait_for_timeout(300)
    ok("cancelling Android's window is not called a success", pg.evaluate("()=>__r") is False)
    pg.evaluate("()=>{__save={code:'failed',msg:'no space left'}}")
    start()
    pg.locator("[data-sv=save]").click()
    pg.wait_for_timeout(300)
    ok("a failure is told", "no space left" in toast() and pg.evaluate("()=>__r") is False, toast())
    pg.evaluate("()=>{__save={code:'nopicker',msg:'x'}}")
    start()
    pg.locator("[data-sv=save]").click()
    pg.wait_for_timeout(300)
    ok("a phone without a save window shares instead", log()[0] == ["write", "save", "share"])
    pg.evaluate("()=>{__save={saved:true}}")

    log()
    pg.evaluate("()=>{saveFile('x.ics','a','text/calendar')}")
    pg.wait_for_timeout(300)
    ok("a calendar event still goes to the calendar app", log()[0] == ["write", "share"])

    pg.goto("http://127.0.0.1:8799/index.html#sync")
    pg.wait_for_timeout(1500)
    log()
    pg.locator("[data-sact=bk-export]").click()
    pg.wait_for_timeout(600)
    ok("Save a backup to this device goes straight to the save window", log()[0] == ["write", "save"])
    ok("no page errors", not errs, errs)
    browser.close()
server.kill()
print("FAILED:", bad or "nothing")
