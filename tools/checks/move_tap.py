"""The old address hands the work over to the new one. Two servers stand in for the two addresses."""

import sys, json

sys.path.insert(0, "/home/claude/tap")
import http.server, threading, functools
from harness import H, Q, DOCS

h = H("/tmp/x")
ck = h.check
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=DOCS))
threading.Thread(target=srv.serve_forever, daemon=True).start()
OLD = "http://127.0.0.1:%d" % srv.server_address[1]
NEW = h.base.rsplit("/", 1)[0]
TO = NEW + "/index.html"


def ctx():
    c = h.b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")
    c.add_init_script(f"window.BENCHSIDE_OLD_ORIGIN={OLD!r}; window.BENCHSIDE_GOOGLE={{pagesUrl:{TO!r}}};")
    return c


c = ctx()
p = c.new_page()
p.goto(OLD + "/index.html")
p.wait_for_url(TO + "*", timeout=8000)
ck("nothing saved: straight to the new address", True)
c.close()
c = ctx()
p = c.new_page()
errs = []
p.on("pageerror", lambda e: errs.append(str(e)))
p.add_init_script(
    "if(location.origin===%r&&!localStorage.s){localStorage.s=1; localStorage.setItem('benchside.welcomed','true'); localStorage.setItem('benchside.userName','\"Asha\"'); localStorage.setItem('benchside.tint','\"coomassie\"'); localStorage.setItem('benchside.items'||'', '')}"
    % OLD
)
p.goto(NEW + "/index.html")
p.wait_for_timeout(500)
LS = p.evaluate("LS")
p.goto("about:blank")
items = {
    f"n{i}": {"id": f"n{i}", "kind": "note", "title": f"Note {i}", "body": "x", "createdAt": 1, "updatedAt": 5}
    for i in range(12)
}
items["pp"] = {
    "id": "pp",
    "kind": "protocol",
    "title": "Old prep",
    "steps": [{"id": "s", "text": "Spin 5 min"}],
    "createdAt": 1,
    "updatedAt": 5,
}
p.add_init_script(
    "if(location.origin===%r&&!localStorage.t){localStorage.t=1; localStorage.setItem(%r,%r)}"
    % (OLD, LS, json.dumps(items))
)
p.goto(OLD + "/index.html")
p.wait_for_selector("[data-m=move]")
t = p.inner_text(".mvd")
ck("says it moved and counts the work", "has moved" in t and "13 saved items" in t, t)
p.evaluate(
    "async()=>{const c=document.createElement('canvas'); c.width=c.height=50; const b=await new Promise(r=>c.toBlob(r)); await BSFiles.add(new File([b],'a.png'))}"
)
p.screenshot(path="/home/claude/work/moved.png")
ck("the app behind is out of reach", p.evaluate("document.querySelector('#main').inert"))
with c.expect_page() as np:
    p.click("[data-m=move]")
q = np.value
q.on("pageerror", lambda e: errs.append(str(e)))
q.wait_for_timeout(3500)
ck(
    "the work arrived",
    q.evaluate("Object.keys(Store.items).filter(k=>/^n\\d|^pp$/.test(k)).length") == 13,
    q.evaluate("Object.keys(Store.items)"),
)
ck("with the photo", q.evaluate("BenchProjects.count()") == 1)
ck(
    "with name and colour, and no welcome page",
    q.evaluate("[userName(),pref('tint'),document.querySelectorAll('#welcome').length]") == ["Asha", "coomassie", 0],
    q.evaluate("[userName(),pref('tint'),document.querySelectorAll('#welcome').length]"),
)
ck("address is tidy", q.evaluate("location.hash") == "#home")
ck("old page says done", "Done. 14 items" in p.inner_text(".mvd"), p.inner_text(".mvd")[-200:])
ck("a copy stays", p.evaluate("Object.keys(Store.items).length") >= 13)
q.reload()
q.wait_for_timeout(1500)
ck("still there after a restart", q.evaluate("!!Store.get('pp')"))
# a stranger may not ask for the work, nor push work in
s = ctx()
x = s.new_page()
x.goto(NEW + "/index.html#home")
x.wait_for_timeout(1500)
x.evaluate("postMessage({bs:1,t:'work',d:{items:[{id:'evil',kind:'note',title:'x',updatedAt:9e15}]}},'*')")
x.wait_for_timeout(400)
ck("work pushed in by a stranger is ignored", not x.evaluate("!!Store.get('evil')"))
s.close()
p.evaluate("()=>{window.__got=[]; postMessage({bs:1,t:'ready'},'*')}")
p.wait_for_timeout(300)
ck("no errors", not errs, errs)


# whatever the browser's storage does, nobody is left in the old app, and nobody is sent away when the count is unknown
def old(pre=""):
    c = ctx()
    c.add_init_script(pre)
    p = c.new_page()
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(OLD + "/index.html")
    return c, p


c, p = old("indexedDB.open=function(){return {}};")
p.wait_for_timeout(700)
ck("while it checks, a page covers the app", p.locator(".mvd").count() == 1 and "Checking" in p.inner_text(".mvd"))
p.wait_for_selector("[data-m=move]", timeout=9000)
t = p.inner_text(".mvd")
ck(
    "storage never answers: the page shows, and says what it could not check",
    p.url.startswith(OLD) and "couldn't check your saved gels" in t,
    t,
)
c.close()
c, p = old("indexedDB.open=function(){throw new Error('no')};")
p.wait_for_selector("[data-m=move]", timeout=9000)
ck("storage broken: the page shows", p.url.startswith(OLD))
c.close()
TB = (
    "if(location.origin===%r&&!localStorage.z){localStorage.z=1; localStorage.setItem('benchside.welcomed','true'); localStorage.setItem('benchside.timeFmt','\"24\"'); localStorage.setItem('benchside.board.Timer',JSON.stringify({tab:0,timers:[{id:'t1',name:'Trypsin',col:1,total:600000,left:600000,endAt:Date.now()+500000}],alarms:[{id:'a1',h:9,m:5,name:'Feed',on:true,ringAt:Date.now()+9e6}]})); localStorage.setItem('benchside.board.Dilution','{\"vals\":{\"c1\":\"7\"}}')}"
    % OLD
)
c, p = old(TB)
p.wait_for_selector("[data-m=move]", timeout=9000)
t = p.inner_text(".mvd")
ck("only a timer and an alarm: they count", "2 timers and alarms" in t and "saved item" not in t, t)
end = p.evaluate("JSON.parse(localStorage.getItem('benchside.board.Timer')).timers[0].endAt")
c.add_init_script(
    "if(location.origin===%r&&!localStorage.y){localStorage.y=1; localStorage.setItem('benchside.board.Timer',JSON.stringify({timers:[{id:'mine',name:'Here',col:0,total:1000,left:1000,endAt:0},{id:'t1x',name:'x',total:1,left:1,endAt:0}]}))}"
    % NEW
)
with c.expect_page() as np:
    p.click("[data-m=move]")
q = np.value
q.wait_for_timeout(3500)
n = q.evaluate("JSON.parse(localStorage.getItem('benchside.board.Timer'))")
ck(
    "they arrive, beside the ones already there, with the right time",
    [x["id"] for x in n["timers"]] == ["mine", "t1x", "t1"]
    and n["timers"][2]["endAt"] == end
    and n["alarms"][0]["name"] == "Feed",
    n,
)
ck("and count down on Home", "Trypsin" in q.inner_text("#ringsBox"), q.inner_text("#main")[:200])
ck(
    "what a tool had open and the time format come too",
    q.evaluate("[localStorage.getItem('benchside.board.Dilution'),pref('timeFmt')]") == ['{"vals":{"c1":"7"}}', "24"],
)
ck(
    "the old page says so, and no longer rings",
    "2 timers or alarms" in p.inner_text(".mvd") and p.evaluate("(BSAlert.ring(),BSAlert.ringing())") is False,
    p.inner_text(".mvd")[-220:],
)
ck(
    "moving twice adds nothing twice",
    q.evaluate("BSMoved.takeBoards({'benchside.board.Timer':{timers:[{id:'t1',total:1}],alarms:[{id:'a1'}]}})") == 0,
)
ck(
    "strange data is dropped",
    q.evaluate(
        "BSMoved.takeBoards({'benchside.ai':{x:1},'benchside.board.Timer':{timers:[{id:'<b>',total:1},7,null]},'evil':{}})"
    )
    == 0
    and q.evaluate("localStorage.getItem('evil')") is None,
)
c.close()
ck("no errors in any of it", not errs, errs)
h.close()
