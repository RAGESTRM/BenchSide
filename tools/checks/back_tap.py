"""The phone's back gesture, in every tool and every menu: it goes back exactly one step, never out of the app and never nowhere.
Works BSApp.phoneBack(), the function Android calls (scripts/android/patch_android.py). usage: back_tap.py [WxH] [routes, or flow]"""

import os
import re
import sys

sys.path.insert(0, os.environ.get("TAP", os.path.dirname(os.path.abspath(__file__))))
from harness import H  # noqa: E402

SIZE = [a for a in sys.argv[1:] if re.fullmatch(r"\d+x\d+", a)] or ["390x844"]
W, HH = map(int, SIZE[0].split("x"))
ONLY = [a for a in sys.argv[1:] if not re.fullmatch(r"\d+x\d+", a)]
ALL = "const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const E=all(document,[]);const vis=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true});const name=e=>((e.getAttribute('aria-label')||e.innerText||'')+'').replace(/\\s+/g,' ').trim().slice(0,60);"
# what lies on top of the page: dialogs, menus, and anything that covers the whole screen
TOP = (
    "()=>{"
    + ALL
    + """return E.filter(e=>{if(!vis(e)||e.closest('nav,.tubi')||e.id==='welcome'||e.closest('#ringHost,#toastHost'))return false;const r=e.getAttribute('role');const q=e.getBoundingClientRect();if(q.width<40||q.height<30||q.top>innerHeight-8||q.bottom<8)return false;
 if(/^(dialog|alertdialog|menu)$/.test(r||''))return true;const s=getComputedStyle(e);return /^(fixed|absolute)$/.test(s.position)&&s.pointerEvents!=='none'&&q.width>=innerWidth*.95&&q.height>=innerHeight*.9&&(e.localName==='button'||+s.zIndex>=60)}).map(e=>(e.getAttribute('role')||e.id||String(e.className).slice(0,20)||e.localName)+':'+name(e).slice(0,24))}"""
)
BTN = (
    "()=>{"
    + ALL
    + "return [...new Set(E.filter(e=>e.matches('button,[role=button],summary')&&vis(e)&&!e.disabled&&!e.closest('nav')).map(name))]}"
)
CLICK = (
    "l=>{"
    + ALL
    + "const e=E.find(e=>e.matches('button,[role=button],summary')&&vis(e)&&!e.disabled&&!e.closest('nav')&&name(e)===l);if(!e)return false;e.click();return true}"
)
EX = (
    "()=>{"
    + ALL
    + "const b=E.find(e=>e.tagName==='BUTTON'&&/^(\\+ ?)?(Recommended)?\\s*(\\+ ?)?(Example |Load example)/.test((e.innerText||'').trim())&&vis(e));if(b){b.click();return true}return false}"
)
# an item that is already there: open the first one
FIRST = (
    "()=>{"
    + ALL
    + "const b=E.find(e=>e.matches('main [role=button][aria-label],.gl-card,.pm-card')&&vis(e));if(b){b.click();return true}return false}"
)
SKIP = re.compile(
    r"^(Back.*|Close.*|Google.*|.*(Sign in|sign in|Drive|camera|Camera|Take a photo|Share|Print|Download|Save to|Test the alarm).*)$"
)
ROUTES = [
    "protocols",
    "settings",
    "sync",
    "search",
    "bin",
    "calc-serial",
]  # and every tool, from the app's own list, below

h = H("/tmp/bk")
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
pg.set_default_timeout(6000)
C = h.check
back = lambda w=420: (pg.evaluate("BSApp.phoneBack()"), pg.wait_for_timeout(w))[0]  # noqa: E731
where = lambda: pg.evaluate("location.hash.slice(1)||'home'")  # noqa: E731
depth = lambda: pg.evaluate("BSBack.depth()")  # noqa: E731
DEEP = (
    "()=>({r:location.hash,top:(%s)(),d:BSBack.depth(),lab:!!(window.BenchLab&&BenchLab.current()&&BenchLab.editing())})"
    % TOP
)

UP = lambda r: "tools"  # noqa: E731  enter() comes from a link on Tools, so that is where back leads
C("on Home it leaves the app", back() is False and where() == "home")
for tab in ("protocols", "tools", "settings"):
    pg.click(f"nav.tabs a[data-tab={tab}]")
    pg.wait_for_timeout(500)
    C(f"{tab}: back goes Home", back() is True and where() == "home", where())
C("and then leaves", back() is False)

ROUTES = list(dict.fromkeys(pg.evaluate("TOOLS.filter(t=>!t.hidden).map(t=>t.href)") + ROUTES))
if "list" in ONLY:
    print(ROUTES)
    raise SystemExit
bad, layers, inner, seen_routes = [], 0, 0, 0
for r in ROUTES:
    if ONLY and r not in ONLY:
        continue
    seen_routes += 1

    def enter(ex):
        """from Tools into the tool, with nothing open; ex: with its example item"""
        for _ in range(8):
            if where() == "home":
                break
            back(260)
        h.go("#tools", 260)
        h.go("#" + r, 520)
        if ex:
            pg.evaluate(EX) or pg.evaluate(FIRST)
            pg.wait_for_timeout(750)

    enter(False)
    if r != "settings":
        ok = back() is True
        if not ok or where() != UP(r):
            bad.append((r, "back from the tool went to " + where()))
    for ex in (False, True):
        enter(ex)
        home = pg.evaluate(DEEP)
        if ex and not (home["d"] or home["lab"] or where() != r):
            # the example opened nothing: the same page as before
            if pg.evaluate(BTN) == names:  # noqa: F821
                continue
        names = pg.evaluate(BTN)
        for n in names[:46]:
            if SKIP.match(n) or not n:
                continue
            now = pg.evaluate(DEEP)
            if now["r"] != home["r"] or now["top"] != home["top"] or now["d"] != home["d"] or now["lab"] != home["lab"]:
                enter(ex)
            if not pg.evaluate(CLICK, n):
                continue
            pg.wait_for_timeout(330)
            a = pg.evaluate(DEEP)
            if a["r"] != home["r"]:  # a link to another page: back returns
                back()
                b = pg.evaluate(DEEP)
                inner += 1
                if b["r"] != home["r"]:
                    bad.append((r, ex, n, "opened " + a["r"] + ", back went to " + b["r"]))
                    enter(ex)
                continue
            opened = len(a["top"]) > len(home["top"]) or a["d"] > home["d"] or a["lab"] != home["lab"]
            if not opened:
                continue
            layers += 1
            res = back()
            b = pg.evaluate(DEEP)
            if (
                res is not True
                or b["r"] != home["r"]
                or len(b["top"]) >= len(a["top"])
                and a["top"]
                or b["d"] > home["d"]
                or (b["lab"] != home["lab"])
            ):
                bad.append(
                    (
                        r,
                        "example" if ex else "",
                        n,
                        "opened",
                        a["top"][-2:],
                        a["d"],
                        "after back",
                        b["r"],
                        b["top"][-2:],
                        b["d"],
                    )
                )
                enter(ex)
        # an open item goes back to the tool's list, then to Tools
        if ex and (home["d"] or home["lab"]):
            enter(True)
            n = pg.evaluate(DEEP)
            back()
            m = pg.evaluate(DEEP)
            if m["r"] != "#" + r or m["d"] >= max(1, n["d"]) or m["lab"]:
                bad.append((r, "open item: back did not return to the list", n, m))
            back()
            if where() != UP(r):
                bad.append((r, "list: back went to " + where()))
    print(r, layers, inner, len(bad), flush=True)
for b in bad[:60]:
    print("  ", b)
C(f"{seen_routes} tools, {layers} menus and items, {inner} links: one step back each", not bad, len(bad))
if not ONLY or "flow" in ONLY:
    # a day at the bench, by gesture only
    h.go("#home", 300)
    pg.click("nav.tabs a[data-tab=protocols]")
    pg.wait_for_timeout(600)
    pg.evaluate(EX) or pg.evaluate(FIRST)
    pg.wait_for_timeout(900)
    ST = "BSBoards.current().state"
    h.click("Run protocol*", 700)
    h.click("Start run*", 900)
    C("a run is going", pg.evaluate(ST + ".pmode") == "run", pg.evaluate(ST + ".pmode"))
    h.click("Next step*", 600)
    ASK = (
        "()=>{"
        + ALL
        + "return E.some(e=>e.getAttribute('role')==='alertdialog'&&vis(e)&&/Leave this run/.test(e.innerText))}"
    )
    back()
    C("back during a run asks first", pg.evaluate(ASK) and pg.evaluate(ST + ".pmode") == "run")
    back()
    C("back again stays in the run", not pg.evaluate(ASK) and pg.evaluate(ST + ".pmode") == "run")
    back()
    h.click("Leave run", 600)
    C(
        "Leave run: the protocol",
        where() == "protocols" and pg.evaluate(ST + ".pmode") == "edit" and pg.evaluate(ST + ".screen") == "count",
    )
    back()
    C("back: the list of protocols", pg.evaluate(ST + ".screen") == "list" and where() == "protocols")
    back()
    C("back: Home", where() == "home", where())
    # a link into a main page comes back
    h.go("#tools", 300)
    h.go("#ask", 600)
    h.go("#settings", 600)
    back()
    C("Settings opened from the Assistant goes back to it", where() == "ask", where())
    back()
    C("then to Tools", where() == "tools", where())
    # quick presses: one after the other, faster than the pages can follow
    h.go("#cells", 700)
    pg.evaluate(EX) or pg.evaluate(FIRST)
    pg.wait_for_timeout(900)
    h.click("More options", 400)
    for _ in range(3):
        pg.evaluate("BSApp.phoneBack()")
        pg.wait_for_timeout(120)
    pg.wait_for_timeout(700)
    C("three quick presses: menu, item, tool", where() == "tools", (where(), depth()))
    # typing
    h.go("#notes", 600)
    pg.evaluate(EX) or pg.evaluate(FIRST)
    pg.wait_for_timeout(900)
    n0 = pg.evaluate("Store.list('note').length+'|'+JSON.stringify(BSBoards.current().state.items||[]).length")
    back()
    C(
        "back out of a note keeps it",
        pg.evaluate("Store.list('note').length+'|'+JSON.stringify(BSBoards.current().state.items||[]).length").split(
            "|"
        )[0]
        == n0.split("|")[0],
    )
    # the opening and the login page
    pg.evaluate("BSSplash.show()")
    pg.wait_for_timeout(300)
    C("back skips the opening", back(1300) is True and not pg.evaluate("BSSplash.open") and where() == "notes")
    pg.evaluate("location.hash='#home'")
    pg.wait_for_timeout(400)
    pg.evaluate("BSWelcome.show()")
    pg.wait_for_timeout(300)
    C("on the login page it leaves the app", back() is False and pg.evaluate("BSWelcome.open"))
    pg.evaluate("BSWelcome.close()")
C("no errors", not h.errs, h.errs[:4])
h.close()
raise SystemExit(bool(bad or h.errs))
