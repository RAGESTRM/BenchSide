"""The old address hands the work over to the new one. Two servers stand in for the two addresses."""
import sys, json; sys.path.insert(0, "/home/claude/tap")
import http.server, threading, functools
from harness import H, Q, DOCS
h = H("/tmp/x"); ck = h.check; srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=DOCS)); threading.Thread(target=srv.serve_forever, daemon=True).start()
OLD = "http://127.0.0.1:%d" % srv.server_address[1]; NEW = h.base.rsplit("/", 1)[0]; TO = NEW + "/index.html"
def ctx(): c = h.b.new_context(viewport={"width": 390, "height": 844}, service_workers="block"); c.add_init_script(f"window.BENCHSIDE_OLD_ORIGIN={OLD!r}; window.BENCHSIDE_GOOGLE={{pagesUrl:{TO!r}}};"); return c
c = ctx(); p = c.new_page(); p.goto(OLD + "/index.html"); p.wait_for_url(TO + "*", timeout=8000); ck("nothing saved: straight to the new address", True); c.close()
c = ctx(); p = c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
p.add_init_script("if(location.origin===%r&&!localStorage.s){localStorage.s=1; localStorage.setItem('benchside.welcomed','true'); localStorage.setItem('benchside.userName','\"Asha\"'); localStorage.setItem('benchside.tint','\"coomassie\"'); localStorage.setItem('benchside.items'||'', '')}" % OLD)
p.goto(NEW + "/index.html"); p.wait_for_timeout(500); LS = p.evaluate("LS"); p.goto("about:blank")
items = {f"n{i}": {"id": f"n{i}", "kind": "note", "title": f"Note {i}", "body": "x", "createdAt": 1, "updatedAt": 5} for i in range(12)}; items["pp"] = {"id": "pp", "kind": "protocol", "title": "Old prep", "steps": [{"id": "s", "text": "Spin 5 min"}], "createdAt": 1, "updatedAt": 5}
p.add_init_script("if(location.origin===%r&&!localStorage.t){localStorage.t=1; localStorage.setItem(%r,%r)}" % (OLD, LS, json.dumps(items)))
p.goto(OLD + "/index.html"); p.wait_for_selector(".mvd"); t = p.inner_text(".mvd"); ck("says it moved and counts the work", "has moved" in t and "13 saved items" in t, t); p.evaluate("async()=>{const c=document.createElement('canvas'); c.width=c.height=50; const b=await new Promise(r=>c.toBlob(r)); await BSFiles.add(new File([b],'a.png'))}"); p.screenshot(path="/home/claude/work/moved.png")
ck("the app behind is out of reach", p.evaluate("document.querySelector('#main').inert"))
with c.expect_page() as np: p.click("[data-m=move]")
q = np.value; q.on("pageerror", lambda e: errs.append(str(e))); q.wait_for_timeout(3500); ck("the work arrived", q.evaluate("Object.keys(Store.items).filter(k=>/^n\\d|^pp$/.test(k)).length") == 13, q.evaluate("Object.keys(Store.items)")); ck("with the photo", q.evaluate("BenchProjects.count()") == 1)
ck("with name and colour, and no welcome page", q.evaluate("[userName(),pref('tint'),document.querySelectorAll('#welcome').length]") == ["Asha", "coomassie", 0], q.evaluate("[userName(),pref('tint'),document.querySelectorAll('#welcome').length]")); ck("address is tidy", q.evaluate("location.hash") == "#home"); ck("old page says done", "Done. 14 items" in p.inner_text(".mvd"), p.inner_text(".mvd")[-200:]); ck("a copy stays", p.evaluate("Object.keys(Store.items).length") >= 13)
q.reload(); q.wait_for_timeout(1500); ck("still there after a restart", q.evaluate("!!Store.get('pp')"))
# a stranger may not ask for the work, nor push work in
s = ctx(); x = s.new_page(); x.goto(NEW + "/index.html#home"); x.wait_for_timeout(1500); x.evaluate("postMessage({bs:1,t:'work',d:{items:[{id:'evil',kind:'note',title:'x',updatedAt:9e15}]}},'*')"); x.wait_for_timeout(400); ck("work pushed in by a stranger is ignored", not x.evaluate("!!Store.get('evil')")); s.close()
p.evaluate("()=>{window.__got=[]; postMessage({bs:1,t:'ready'},'*')}"); p.wait_for_timeout(300); ck("no errors", not errs, errs); h.close()
