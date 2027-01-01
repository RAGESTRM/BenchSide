"""2.13: alarms handed to the phone, timers on Home, back gesture, time format, toggles, status bar, move page. A pretend phone
(fake Capacitor plugins) records what the app asks of it. usage: next_tap.py"""

import json, pathlib, re, subprocess, sys, time
from playwright.sync_api import sync_playwright

DOCS = pathlib.Path(__file__).resolve().parents[2] / "docs"
S = subprocess.Popen(
    [sys.executable, "-m", "http.server", "8791", "--directory", str(DOCS)],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
time.sleep(1)
URL = "http://127.0.0.1:8791/index.html"
bad = []
errs = []


def ok(what, cond, extra=""):
    print(("ok   " if cond else "FAIL ") + what + (f"  {extra}" if not cond else ""))
    cond or bad.append(what)


PHONE = """(()=>{const L=window.__calls=[],on={};window.__fire=(n,x)=>(on[n]||[]).forEach(f=>f(x));window.__items=[];const P=(name,o)=>new Proxy(o,{get:(t,k)=>k in t?t[k]:k==='then'?undefined:(a)=>{L.push([name+'.'+String(k),a]);return Promise.resolve({})}});
window.Capacitor={isNativePlatform:()=>true,Plugins:{SystemBars:P('Bars',{}),BenchHaptics:P('H',{play:()=>Promise.resolve()}),BenchIcon:P('Icon',{}),LocalNotifications:P('LN',{checkPermissions:()=>Promise.resolve({display:'granted'}),addListener:()=>{}}),
BenchAlarm:P('A',{addListener:(n,f)=>{(on[n]=on[n]||[]).push(f)},can:()=>Promise.resolve(window.__can||{notifications:true,exact:true,battery:true,is24:false}),list:()=>Promise.resolve({items:window.__items})})}}})();"""


def seed(o):
    return (
        "(()=>{if(localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');const N=Date.now(),o="
        + o
        + ";for(const k in o)localStorage.setItem('benchside.'+k,JSON.stringify(o[k]))})();"
    )


TIM = "{welcomed:true,alarmV:1,timeFmt:'12',alertMoved:true,alert:{sound:'chime',seconds:45,vibrate:true},'board.Timer':{tab:0,timers:[{id:'t1',name:'Trypsin',col:0,total:300000,left:300000,endAt:N+200000},{id:'t2',name:'Block',col:2,total:3600000,left:1500000,endAt:0}],alarms:[{id:'a1',h:19,m:1,name:'Feed',on:true,ringAt:N+3600000}]}}"


def page(b, native=False, s="{welcomed:true,alarmV:1}", w=390, h=844, url=URL, extra=""):
    c = b.new_context(viewport={"width": w, "height": h})
    p = c.new_page()
    p.on("pageerror", lambda e: errs.append(str(e)[:200]))
    p.route(re.compile(r"^https?://(?!127\.0\.0\.1).*"), lambda r: r.abort())
    if native:
        p.add_init_script(PHONE)
    p.add_init_script("try{sessionStorage.setItem('bsOpened','1')}catch(e){};" + seed(s) + extra)
    p.goto(url)
    p.wait_for_timeout(2200)
    return p


calls = lambda p, n: [x[1] for x in p.evaluate("()=>window.__calls") if x[0] == n]
go = lambda p, r: (p.evaluate("r=>{location.hash=r}", r), p.wait_for_timeout(550))
tb = lambda p: p.evaluate("()=>JSON.parse(localStorage.getItem('benchside.board.Timer'))")
with sync_playwright() as pw:
    b = pw.chromium.launch()
    print("== alarms on a phone")
    p = page(b, True, TIM)
    go(p, "timer")
    p.wait_for_timeout(500)
    sch = {x["key"]: x for x in calls(p, "A.schedule")}
    ok("timer and alarm are handed to the phone", set(sch) == {"tim-t1", "alm-a1"}, list(sch))
    ok(
        "with words, snooze and route",
        sch["tim-t1"]["title"] == "Trypsin is done · 5:00"
        and sch["tim-t1"]["snoozeMs"] == 60000
        and sch["alm-a1"]["snoozeMs"] == 300000
        and re.search(r"[AP]M · Feed$", sch["alm-a1"]["title"]),
        sch,
    )
    ok("nothing goes to ordinary notifications", not calls(p, "LN.schedule"))
    n = len(calls(p, "A.schedule"))
    [p.evaluate("()=>BSBoards.refresh()") or p.wait_for_timeout(60) for _ in range(10)]
    ok("redrawing sets nothing again", len(calls(p, "A.schedule")) == n)
    ok("the sound setting reaches the phone", calls(p, "A.prefs")[-1]["sound"] == "chime")
    p.evaluate(
        "()=>{const c=BSBoards.current();c.setState({timers:c.state.timers.map(t=>t.id==='t1'?Object.assign({},t,{endAt:Date.now()+700}):t)})}"
    )
    p.wait_for_timeout(1700)
    ok("it finished: the phone rings, the page does not", not p.evaluate("()=>BSAlert.ringing()"))
    ok("its alarm is not cancelled when the time comes", {"key": "tim-t1"} not in calls(p, "A.cancel"))
    go(p, "notes")
    ok("the Stop card follows to another screen", p.locator(".ringcard").count() == 1)
    p.locator(".ringcard button").click()
    ok("Stop tells the phone", len(calls(p, "A.stop")) == 1 and p.locator(".ringcard").count() == 0)
    go(p, "home")
    p.evaluate("()=>__fire('snoozed',{key:'tim-t1',at:Date.now()+60000})")
    p.wait_for_timeout(400)
    t = tb(p)["timers"][0]
    ok(
        "snoozed from the notification: the app counts the minute",
        55000 < t["endAt"] - time.time() * 1000 < 61000
        and "0:5" in p.locator('[data-ring="tim:t1"]').inner_text()
        or "1:00" in p.locator('[data-ring="tim:t1"]').inner_text(),
    )
    p.evaluate("()=>__fire('open',{route:'timer'})")
    p.wait_for_timeout(400)
    ok("a tapped notification opens its screen", p.evaluate("()=>location.hash") == "#timer")
    go(p, "settings")
    p.select_option("#al-sound", "pulse")
    p.wait_for_timeout(150)
    ok("changing the sound tells the phone", calls(p, "A.prefs")[-1]["sound"] == "pulse")
    go(p, "timer")
    ok(
        "and the Timer tool shows the same one",
        p.evaluate("()=>BSBoards.current().renderVals&&BSAlert.prefs().sound") == "pulse",
    )
    p.context.close()
    p = page(
        b,
        True,
        TIM,
        extra="window.__items=[{key:'alm-a1',at:Date.now()+240000,snoozed:true},{key:'tim-ghost',at:Date.now()+99999,snoozed:false}];window.__can={notifications:false,exact:true,battery:false,is24:true};",
    )
    p.wait_for_timeout(3000)
    ok(
        "snoozed while the app was closed: taken over",
        200000 < tb(p)["alarms"][0]["ringAt"] - time.time() * 1000 < 240000,
    )
    ok("an alarm nothing knows is dropped", {"key": "tim-ghost"} in calls(p, "A.cancel"))
    go(p, "settings")
    ok("Settings says what the phone blocks", p.locator(".warnrow").count() == 2, p.locator("#phoneWarn").inner_text())
    p.locator(".warnrow button").first.click()
    ok("with a button to its setting", calls(p, "A.openSettings") == [{"what": "notifications"}])
    p.evaluate("()=>setPref('timeFmt','auto')")
    ok("'Same as phone' uses the phone's 24-hour switch", p.evaluate("()=>BSTime.hm(19,1)") == "19:01")
    p.context.close()
    p = page(b, True, TIM.replace("alarmV:1", "'notif.Timer':{'tim-t1':1,'tim-old':2}"))
    ok(
        "first start after 2.12: old notifications are swapped for real alarms",
        len(calls(p, "LN.cancel")) >= 2 and {x["key"] for x in calls(p, "A.schedule")} == {"tim-t1", "alm-a1"},
    )
    p.context.close()
    print("== status bar")
    p = page(b, True)
    p.wait_for_timeout(1500)
    st = lambda: calls(p, "Bars.setStyle")[-1]["style"]
    ok("light: dark icons", st() == "LIGHT")
    p.evaluate("()=>{setPref('theme','dark');applyTheme()}")
    p.wait_for_timeout(100)
    ok("dark: white icons", st() == "DARK")
    p.evaluate("()=>{setPref('theme','light');applyTheme()}")
    p.wait_for_timeout(100)
    p.evaluate("()=>BSWelcome.show()")
    p.wait_for_timeout(100)
    ok("login page: dark on its paper", st() == "LIGHT")
    p.evaluate("()=>BSWelcome.close()")
    p.wait_for_timeout(400)
    ok("… and back", st() == "LIGHT")
    p.evaluate("()=>BSFiles.view({key:'none',name:'x'},{save(){},pdf(){}})")
    p.wait_for_timeout(200)
    ok("photo: white", st() == "DARK")
    p.go_back()
    p.wait_for_timeout(300)
    ok("back closes the photo, icons return", st() == "LIGHT" and p.locator(".bsv").count() == 0)
    p.context.close()
    print("== timers on Home")
    p = page(b, False, TIM)
    R = '[data-rid="tim:t1"]'
    txt = lambda: p.locator(R + " .rt").inner_text()
    p.locator(R + " [data-ract=pause]").click()
    a = tb(p)["timers"][0]
    w0 = txt()
    p.wait_for_timeout(1500)
    ok(
        "pause holds the time",
        a["endAt"] == 0 and abs(a["left"] - 197000) < 3500 and txt() == w0 and "Paused" in p.locator(R).inner_text(),
        (a, w0, txt()),
    )
    p.locator(R + " [data-ract=resume]").click()
    a2 = tb(p)["timers"][0]
    ok("resume carries on from there", abs(a2["endAt"] - time.time() * 1000 - a["left"]) < 700)
    p.locator(R + " [data-ract=more]").click()
    p.wait_for_timeout(200)
    ok(
        "the ⋯ menu",
        p.locator(".sheet .menu button").all_inner_texts() == ["Pause", "Add 1 minute", "Open Timers", "Remove"],
        p.locator(".sheet .menu button").all_inner_texts(),
    )
    p.locator(".sheet [data-mact=minute]").click()
    ok("one more minute", abs(tb(p)["timers"][0]["endAt"] - a2["endAt"] - 60000) < 5)
    p.locator(R + " [data-ract=more]").click()
    p.locator(".sheetbg:not(.bye) .sheet [data-mact=remove]").click()
    p.wait_for_timeout(200)
    ok("remove", len(tb(p)["timers"]) == 1 and p.locator(R).count() == 0)
    p.wait_for_timeout(2500)
    p.locator("#toastBtn").click()
    t = tb(p)["timers"]
    ok("undo: same place, still counting", t[0]["id"] == "t1" and abs(t[0]["endAt"] - a2["endAt"] - 60000) < 5)
    b1 = p.locator(R + " a").bounding_box()
    p.mouse.move(b1["x"] + 50, b1["y"] + 50)
    p.mouse.down()
    p.wait_for_timeout(650)
    p.mouse.up()
    p.wait_for_timeout(300)
    ok(
        "a long press opens the same menu",
        p.locator(".sheet .menu").count() == 1 and p.evaluate("()=>location.hash") in ("", "#home"),
    )
    p.go_back()
    p.wait_for_timeout(300)
    ok("back closes it and stays on Home", p.locator(".sheet").count() == 0 and p.locator(".rings").count() == 1)
    small = p.evaluate(
        "()=>[...document.querySelectorAll('.rbt button')].map(e=>e.getBoundingClientRect()).filter(r=>r.width<44||r.height<48).length"
    )
    ok("buttons are glove-sized", small == 0)
    p.context.close()
    # a staggered protocol run
    PRO = "{welcomed:true,alarmV:1,'items':0,'board.Protocols':{screen:'count',cur:'p1',pmode:'run',runIdx:0,runStart:N,runLog:[],clocks:{'i1#0':{acc:0,t0:N,run:true,ms:300000,label:'Digest · A',who:'A'},'i1#1':{acc:-60000,t0:N,run:true,wait:true,ms:300000,label:'Digest · B',who:'B'},'i1#2':{acc:-120000,t0:N,run:true,wait:true,ms:300000,label:'Digest · C',who:'C'}}}}"
    p = page(b, True, PRO)
    p.evaluate(
        "()=>{Store.put({id:'p1',kind:'protocol',name:'Miniprep',title:'Miniprep',samples:3,sampleNames:['A','B','C'],gap:60,mats:[],nodes:[{id:'s1',kind:'step',parent:null,name:'Digest',desc:'',col:0,items:[{id:'i1',k:'timer',label:'Digest',ms:300000}]},{id:'s2',kind:'step',parent:null,name:'Wash twice',desc:'',col:0,items:[]}],nodesAt:Date.now()+9e9},true);planTimers();location.hash='home';render()}"
    )
    p.wait_for_timeout(600)
    pr = lambda: p.evaluate("()=>JSON.parse(localStorage.getItem('benchside.board.Protocols'))")
    before = pr()["clocks"]
    q = p.locator('[data-rid="pro:i1#1"]')
    ok(
        "a run shows every sample",
        p.locator(".ring").count() == 3 and "Waiting" in q.inner_text(),
        p.locator(".ring").count(),
    )
    s0 = {x["key"]: x for x in calls(p, "A.schedule")}
    ok(
        "step timers and start cues are alarms, with the next step",
        s0["pro-i1#0"]["text"] == "Next: Wash twice"
        and "step 1" in s0["pro-i1#0"]["title"]
        and s0["cue-i1#1"]["cue"]
        and s0["cue-i1#1"]["title"] == "Start B now",
        s0.get("pro-i1#0"),
    )
    q.locator("[data-ract=pause]").click()
    p.wait_for_timeout(300)
    c = pr()
    ok(
        "pausing the middle sample leaves the others",
        not c["clocks"]["i1#1"]["run"]
        and c["clocks"]["i1#0"] == before["i1#0"]
        and c["clocks"]["i1#2"] == before["i1#2"]
        and c["runLog"][-1]["what"] == "paused",
    )
    ok(
        "its alarms are cancelled, only its",
        {x["key"] for x in calls(p, "A.cancel")} >= {"pro-i1#1", "cue-i1#1"}
        and {"key": "pro-i1#0"} not in calls(p, "A.cancel"),
    )
    ok("it stays on Home, paused", "Paused" in p.locator('[data-rid="pro:i1#1"]').inner_text())
    p.locator('[data-rid="pro:i1#0"] [data-ract=more]').click()
    m = p.locator(".sheet .menu button").all_inner_texts()
    ok("a step timer is reset, never deleted", "Reset this timer" in m and "Remove" not in m, m)
    p.locator(".sheetbg:not(.bye) .sheet [data-mact=remove]").click()
    p.wait_for_timeout(200)
    ok(
        "reset, and the protocol keeps it",
        "i1#0" not in pr()["clocks"] and p.evaluate("()=>Store.get('p1').nodes[0].items.length") == 1,
    )
    p.locator("#toastBtn").click()
    ok("undo", pr()["clocks"]["i1#0"]["t0"] == before["i1#0"]["t0"])
    go(p, "protocols")
    p.wait_for_timeout(400)
    ok(
        "the run opens with the same state",
        p.evaluate("()=>{const s=BSBoards.current().state;return s.pmode==='run'&&s.clocks['i1#1'].run===false}"),
    )
    p.go_back()
    p.wait_for_timeout(400)
    ok("back in a run asks first", p.evaluate("()=>!!BSBoards.current()&&!!BSBoards.current().state.dlg"))
    p.go_back()
    p.wait_for_timeout(400)
    ok(
        "back again: the question goes, the run stays",
        p.evaluate(
            "()=>!BSBoards.current().state.dlg&&BSBoards.current().state.pmode==='run'&&Object.keys(BSBoards.current().state.clocks).length===3"
        ),
    )
    p.context.close()
    print("== time format")
    p = page(b, False, TIM)
    p.evaluate(
        "()=>{const d=new Date(),k=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');Store.put({id:'e1',kind:'calevent',type:'event',title:'Seminar',notes:'',color:'g1',startDate:k,endDate:k,timed:true,startTime:'14:30',endTime:'23:45',repeat:'none'},true)}"
    )
    ALL = "()=>{let t='';const w=n=>{if(/SCRIPT|STYLE/.test(n.nodeName))return;if(n.nodeType===3)t+=n.textContent+'\\n';if(n.nodeType===1&&n.getAttribute('aria-label'))t+=n.getAttribute('aria-label')+'\\n';if(n.shadowRoot)w(n.shadowRoot);n.childNodes.forEach(w)};w(document.body);return t}"
    for f, wrong, right in (
        ("12", r"\b(1[3-9]|2[0-3]):[0-5]\d\b|\b0\d:[0-5]\d\b", r"2:30.PM"),
        ("24", r"\d.(AM|PM)\b", r"14:30"),
    ):
        p.evaluate("f=>setPref('timeFmt',f)", f)
        seen = ""
        for r in ("home", "calendar", "timer", "settings", "culture"):
            go(p, r)
            r == "timer" and p.evaluate("()=>BSBoards.current().setState({tab:2})")
            p.wait_for_timeout(500)
            t = p.evaluate(ALL)
            seen += t
            hit = (
                [x for x in re.findall(".*(?:" + wrong + ").*", t)]
                if False
                else [m.group(0) for m in re.finditer(wrong, re.sub(r"12-hour|24-hour", "", t))]
            )
            ok(
                f"{f}-hour: {r}",
                not hit or (r == "timer" and f == "12" and all(re.match(r"0", x) for x in hit)),
                hit[:5],
            )
        ok(f"{f}-hour: the event", bool(re.search(right, seen)))
        go(p, "timer")
        ws = p.evaluate("()=>BSBoards.current().renderVals().aWheels.map(w=>w.opts.length)")
        ok(f"{f}-hour: alarm wheels", ws == ([24, 60] if f == "24" else [12, 60, 2]), ws)
    for f, hm in (("12", ((0, 0), (12, 0))), ("24", ((0, 0), (12, 0)))):
        p.evaluate("f=>setPref('timeFmt',f)", f)
        for h, m in hm:
            r = p.evaluate(
                "([h,m])=>{const c=BSBoards.current();c.setState({tab:2,alarms:[],aH:(h%12)||12,aM:m,aAP:h>=12?'PM':'AM',aName:''});c.renderVals().addAlarm();const a=c.state.alarms[0],d=new Date(a.ringAt);return [a.h,d.getHours(),d.getMinutes()]}",
                [h, m],
            )
            ok(f"{f}-hour: an alarm at {h:02}:{m:02} rings then", r == [h, h, m], r)
    p.context.close()
    print("== back gesture")
    p = page(b, False, "{welcomed:true,alarmV:1}")
    go(p, "settings")
    p.locator("[data-act=priv-sheet]").click()
    p.wait_for_timeout(200)
    links = p.locator(".sheet a").evaluate_all("l=>l.map(a=>a.href)")
    ok(
        "privacy sheet links the full policy and the terms",
        links == ["https://benchsideapp.github.io/privacy.html", "https://benchsideapp.github.io/terms.html"],
        links,
    )
    p.go_back()
    p.wait_for_timeout(250)
    ok(
        "back closes a sheet, page stays",
        p.locator(".sheet").count() == 0 and p.evaluate("()=>location.hash") == "#settings",
    )
    for i in range(50):
        p.evaluate("()=>openPrivacySheet()")
        p.evaluate("()=>closeSheet()")
        i % 7 == 0 and p.wait_for_timeout(20)
    p.wait_for_timeout(500)
    p.go_back()
    p.wait_for_timeout(500)
    ok(
        "after 50 openings, one back leaves the page",
        p.evaluate("()=>location.hash") in ("", "#home"),
        p.evaluate("()=>location.hash"),
    )
    go(p, "settings")
    p.locator("[data-act=pin-sheet]").click()
    p.wait_for_timeout(200)
    p.go_back()
    p.wait_for_timeout(250)
    ok("tool switcher", p.locator("#swBg").count() == 0 and p.evaluate("()=>location.hash") == "#settings")
    go(p, "calendar")
    p.wait_for_timeout(500)
    L = "()=>[...document.querySelectorAll('*')].filter(e=>e.shadowRoot).reduce((n,e)=>n+e.shadowRoot.querySelectorAll('.layer.open').length,0)"
    p.locator("#addEvent").first.click()
    p.wait_for_timeout(500)
    if p.evaluate(L) == 0:
        print("     (no add button found by name)")
    n0 = p.evaluate(L)
    print("     layers", n0)
    if p.locator("#fTitle").count():
        p.locator("#fTitle").fill("Book the hood")
        p.locator("#fTimed").click()
        p.wait_for_timeout(200)
        p.locator("[data-pick=startTime]").click()
        p.wait_for_timeout(400)
        ok("time wheel on top of the editor", p.evaluate(L) == n0 + 1)
        p.go_back()
        p.wait_for_timeout(500)
        ok("back closes the wheel first", p.evaluate(L) == n0 and p.locator("#fTitle").input_value() == "Book the hood")
        ok("a visible ✕", p.locator("#fHead [data-close]").is_visible())
        p.go_back()
        p.wait_for_timeout(600)
        ok(
            "back closes the editor and keeps a draft",
            p.locator("#fTitle").count() == 0
            and "Draft kept" in p.locator("#toastHost").inner_text()
            and p.evaluate("()=>location.hash") == "#calendar",
        )
        p.locator("#addEvent").first.click()
        p.wait_for_timeout(500)
        ok("the draft is there next time", p.locator("#fTitle").input_value() == "Book the hood")
        p.locator("#fDrop").click()
        p.wait_for_timeout(700)
        ok("discard empties it", p.locator("#fTitle").last.input_value() == "")
        p.go_back()
        p.wait_for_timeout(500)
    p.context.close()
    # every tool: open each layer it can, go back once
    p = page(b, False, "{welcomed:true,alarmV:1}")
    routes = p.evaluate("()=>Object.keys(BOARD_OF)")
    LAY = "()=>{const c=BSBoards.current();return c?c.__host.openNow().length:-1}"
    done = 0
    miss = []
    for r in routes:
        go(p, r)
        if r == "tools" or p.evaluate(LAY) < 0:
            continue
        for act in ("More options", "guide", "create"):
            base = p.evaluate(LAY)
            if base < 0:
                miss.append((r, act, "left the tool"))
                go(p, "tools")
                go(p, r)
                base = p.evaluate(LAY)
            if act == "More options":
                if not p.evaluate(
                    "()=>{const b=[...BSBoards.current().__host.box.querySelectorAll('button[aria-label=\"More options\"]')].pop();if(!b)return false;b.click();return true}"
                ):
                    continue
            elif act == "guide":
                p.evaluate(
                    "()=>{const b=[...BSBoards.current().__host.box.querySelectorAll('button[aria-label=\"More options\"]')].pop();b&&b.click()}"
                )
                p.wait_for_timeout(80)
                if not p.evaluate(
                    "()=>{const b=[...BSBoards.current().__host.box.querySelectorAll('[role=menuitem]')].find(x=>/guide/i.test(x.textContent));if(!b)return false;b.click();return true}"
                ):
                    p.go_back()
                    p.wait_for_timeout(120)
                    continue
            else:
                if not p.evaluate(
                    "()=>{const c=BSBoards.current();if(!('screen' in c.state)||!c.bsOpen)return false;try{c.bsOpen({create:'Test'})}catch(e){return false}BSBoards.refresh();return c.state.screen!=='list'}"
                ):
                    continue
            p.wait_for_timeout(180)
            n = p.evaluate(LAY)
            if n <= base:
                continue
            p.go_back()
            p.wait_for_timeout(260)
            done += 1
            now = p.evaluate(LAY)
            h = p.evaluate("()=>location.hash")
            if now >= n or h != "#" + r:
                miss.append((r, act, base, n, now, h))
                go(p, r)
    ok(f"tools: {done} menus, guides and items closed by back, page kept", done > 40 and not miss, (done, miss[:6]))
    p.context.close()
    print("== toggles")
    p = page(b, False, TIM)
    M = """()=>{const out=[];const w=r=>{r.querySelectorAll('.bs-sw,input.sw2').forEach(e=>{const q=e.getBoundingClientRect();if(!q.width)return;const k=getComputedStyle(e,'::after'),h=e.closest('[aria-checked]'),on=e.matches('input')?e.checked:h&&h.getAttribute('aria-checked')==='true';const t=(e.closest('button,label')||e).getBoundingClientRect();out.push([Math.round(q.width),Math.round(q.height),parseFloat(k.top),32-4-parseFloat(k.top)-parseFloat(k.height),on?52-parseFloat(k.left)-24-parseFloat(k.width):parseFloat(k.left),Math.round(t.height)])});r.querySelectorAll('*').forEach(e=>e.shadowRoot&&w(e.shadowRoot))};w(document);return out}"""
    seen = []
    for r in (
        "settings",
        "timer",
        "sync",
        "calc-dilution",
        "calc-serial",
        "calc-molarity",
        "counter",
        "blood",
        "cells",
        "mix",
        "curve",
        "seq",
        "seqt",
        "gel",
        "photo-measure",
        "calendar",
    ):
        go(p, r)
        r == "timer" and p.evaluate("()=>BSBoards.current().setState({tab:2})")

        def look():
            p.wait_for_timeout(260)
            return [[r] + x for x in p.evaluate(M)]

        set_ = lambda js: p.evaluate("()=>{const c=BSBoards.current();if(c)c.setState(%s)}" % js)
        if p.evaluate("()=>{const c=BSBoards.current();return !!c&&'screen' in c.state}"):
            set_("{sheet:'new'}")
            seen += look()
            p.evaluate(
                "()=>{const d=BSBoards.current().__host.box.querySelector('[role=dialog]');const l=d?[...d.querySelectorAll('button')].filter(x=>/^(create|add|start|save)/i.test(x.textContent.trim())):[];l.length&&l.pop().click()}"
            )
            p.wait_for_timeout(400)
            set_("{setupOpen:true}")
            seen += look()
            set_("{sheet:'opts'}")
            seen += look()
        else:
            set_("{gear:true,settings:true}")
            seen += look()
            p.evaluate(
                "()=>{const c=BSBoards.current();if(c)[...c.__host.box.querySelectorAll('button')].filter(x=>/settings|gear|options/i.test(x.getAttribute('aria-label')||'')).slice(0,1).forEach(x=>x.click())}"
            )
            seen += look()
        seen += [[r] + x for x in p.evaluate(M)]
    off = [x for x in seen if x[1:3] != [56, 32] or abs(x[3] - x[4]) > 0.5 or abs(x[5] - 2) > 0.5]
    ok(
        f"{len(seen)} toggles on {len({x[0] for x in seen})} screens: one size, knob centred",
        len(seen) > 8 and not off,
        off[:5],
    )
    tap = [x for x in seen if x[6] < 44]
    ok("all easy to hit", not tap, tap[:4])
    p.context.close()
    print("== old .xls")
    p = page(b)
    ok("nothing is loaded from another site to read a file", "sheetjs" not in p.content().lower())
    p.context.close()
    b.close()
S.kill()
print("page errors:", sorted(set(errs)) or "none")
print("FAILED:", bad or "nothing")
sys.exit(bool(bad or errs))
