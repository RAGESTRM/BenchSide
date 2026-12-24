"""The account page: signed out, signed in, sign out everywhere, delete. And files on steps travelling to a second device."""

import os, sys

os.environ["WELCOME"] = "1"
sys.path.insert(0, "/home/claude/tap")
sys.path.insert(0, "/home/claude/benchside/tools/checks")
from harness import H
from fake_drive import FakeDrive

S = "/home/claude/work/acct_"
src = open("/home/claude/benchside/tools/checks/welcome_tap.py").read()
STUB = src[src.index('STUB=r"""') + 9 : src.index('"""\nsys.path')]
STUB = STUB.replace(
    "signOut:async()=>set(null)",
    "signOut:async o=>{ (window.__so=window.__so||[]).push(o&&o.scope); if(o&&o.scope==='global'&&localStorage.__off) return {error:new Error('Failed to fetch')}; set(null); return {error:null} }",
).replace(
    "from:()=>({",
    "rpc:async n=>{ (window.__rpc=window.__rpc||[]).push(n); const m=localStorage.__rpcmode; if(m==='missing') return {error:{code:'PGRST202',message:'Could not find the function public.delete_account without parameters in the schema cache'}}; if(m==='off') return {error:{message:'TypeError: Failed to fetch'}}; const d=db(); delete d.users[user.email]; delete d.settings[user.id]; put(d); return {error:null} },\n from:()=>({",
)
fd = FakeDrive()
h = H("/tmp/x")
pg = h.pg
ck = h.check
pg.set_default_timeout(6000)
h.ctx.route("**://www.googleapis.com/**", fd.route)
h.ctx.add_init_script(STUB)


def fresh(clear=True, p=None):
    p = p or pg
    if clear:
        p.evaluate(
            "async()=>{localStorage.clear(); for(const n of ['benchside-vault','benchside-step']) await new Promise(r=>{const q=indexedDB.deleteDatabase(n); q.onsuccess=q.onerror=q.onblocked=r})}"
        )
    p.goto("about:blank")
    p.goto(h.base + "#home")
    p.wait_for_timeout(900)


M = lambda: pg.inner_text("#main")
fresh()
pg.click("text=Use without an account")
pg.wait_for_timeout(400)
h.go("settings", 500)
pg.click("[data-act=acct-sheet]")
pg.wait_for_timeout(500)
ck(
    "signed out page",
    pg.evaluate("location.hash") == "#account" and "You are not signed in" in M() and "Delete" not in M(),
    M(),
)
pg.screenshot(path=S + "out.png")
pg.fill("#as-name", "Kris <i>")
pg.click("#as-save")
ck("name saved", pg.evaluate("userName()") == "Kris <i>")
pg.click("#as-in")
pg.wait_for_timeout(400)
ck("sign-in sheet opens", pg.locator("[data-sact=google]").count() == 1)
pg.click("[data-sact=google]")
pg.wait_for_timeout(1500)
pg.evaluate("window.BSWelcome&&document.querySelector('#welcome')&&document.querySelector('#w-go')&&0")
if pg.locator("#welcome").count():
    print("welcome:", pg.inner_text("#welcome")[:120])
h.go("account", 500)
ck(
    "signed in page",
    "asha.rao@gmail.com" in M() and "Member since" in M() and "is connected" in M() and "Delete account" in M(),
    M(),
)
pg.screenshot(path=S + "in.png", full_page=True)
ck(
    "header says Account",
    pg.inner_text("#hdrLeft").strip() == "Account" or "Account" in pg.inner_text("header"),
    pg.inner_text("header"),
)
# sign out everywhere: offline first
pg.evaluate("localStorage.__off='1'")
pg.click("#as-all")
pg.wait_for_timeout(300)
pg.screenshot(path=S + "all.png")
pg.click("#acGo")
pg.wait_for_timeout(400)
ck(
    "no connection: says so, still signed in",
    "Couldn't reach" in pg.inner_text("#acMsg") and pg.evaluate("!!Account.user&&Drive.connected()"),
    pg.inner_text("#acMsg"),
)
pg.evaluate("delete localStorage.__off")
pg.click("#acGo")
pg.wait_for_timeout(900)
ck(
    "signed out everywhere",
    pg.evaluate("window.__so.includes('global')&&!Account.user&&!Drive.connected()")
    and "every device" in pg.inner_text("#welcome"),
    pg.evaluate("window.__so"),
)
pg.click("text=Continue with Google")
pg.wait_for_timeout(1200)
pg.locator("#welcome >> text=Start").click() if pg.locator("#welcome >> text=Start").count() else None
pg.wait_for_timeout(500)
# a step with a photo goes to Drive and to a second device
pg.evaluate("""async()=>{const c=document.createElement('canvas'); c.width=800;c.height=600; const g=c.getContext('2d'); g.fillStyle='#a33'; g.fillRect(0,0,800,600); const b=await new Promise(r=>c.toBlob(r,'image/png')); const m=await BSFiles.add(new File([b],'expected.png')); const enc=new TextEncoder().encode('%PDF-1.4\\n%%EOF'); const p=await BSFiles.add(new File([enc],'manual.pdf')); window.__k=[m.image.key,p.image.key];
 BSApp.put({id:'pp',kind:'protocol',name:'With files',folder:null,desc:'',col:1,mats:[],samples:1,edited:Date.now(),originals:[{key:p.image.key,name:'manual.pdf'}],nodes:[{id:'s1',kind:'step',parent:null,name:'Look',desc:'',col:0,open:true,items:[{id:'i1',k:'img',key:m.image.key,label:'expected',w:800,h:600}]}]}); await Drive.run(true)}""")
pg.wait_for_timeout(2500)
files = list(fd.d["tok:asha.rao@gmail.com"].values())
names = [f.get("name") for f in files]
ck(
    "photo and PDF are in her Drive folder",
    any(str(n).endswith(".jpg") for n in names) and any(str(n).endswith(".pdf") for n in names),
    names,
)
c2 = h.b.new_context(viewport={"width": 820, "height": 1180}, service_workers="block")
c2.route("**://www.googleapis.com/**", fd.route)
c2.add_init_script(STUB)
p2 = c2.new_page()
p2.goto(h.base + "#home")
p2.wait_for_timeout(900)
p2.click("text=Continue with Google")
p2.wait_for_timeout(2500)
if p2.locator("#welcome >> text=Start").count():
    p2.locator("#welcome >> text=Start").click()
p2.evaluate("()=>Drive.run(true)")
p2.wait_for_timeout(2500)
k = pg.evaluate("window.__k")
got = p2.evaluate(
    "async k=>[ (await BSFiles.blob(k[0])||{}).type, (await BSFiles.blob(k[1])||{}).type, !!Store.get('pp') ]", k
)
ck("second device has the photo, the PDF and the protocol", got == ["image/jpeg", "application/pdf", True], got)
p2.evaluate("location.hash='#p-pp'")
p2.wait_for_timeout(900)
ck(
    "and shows them",
    p2.evaluate(
        "()=>{const r=document.querySelector('.bs-board').shadowRoot; const i=r.querySelector('main img'); return !!i&&i.naturalWidth===800&&r.textContent.includes('The original')}"
    ),
)
p2.screenshot(path=S + "dev2.png")
# backup and restore with files
b = p2.evaluate("async()=>JSON.stringify(await BenchProjects.pack()).length")
ck("backup holds the files", b > 2000, b)
# unused files: kept while mentioned, noticed first, removed after two weeks
r = p2.evaluate(
    """async()=>{const raw=JSON.stringify(Store.items); const a=await BSFiles.sweep(raw); const b1=await BSFiles.sweep('nothing'); const s=BSFiles.def.store; const m=(await s.list('step/unused/')).length; for(const x of await s.list('step/unused/')) await s.set(x,Date.now()-15*864e5); const back=await BSFiles.sweep(raw); const m2=(await s.list('step/unused/')).length; await BSFiles.sweep('nothing'); for(const x of await s.list('step/unused/')) await s.set(x,Date.now()-15*864e5); const c=await BSFiles.sweep('nothing'); return [a,b1,m,back,m2,c]}"""
)
ck("clean-up waits two weeks and spares files in use", r == [0, 0, 2, 0, 0, 2], r)
c2.close()
# delete: wrong word, function missing, then for real
h.go("account", 600)
pg.click("#as-del")
pg.wait_for_timeout(300)
pg.screenshot(path=S + "del.png")
pg.click("#acGo")
ck(
    "needs the word",
    "Type DELETE" in pg.inner_text("#acMsg") and not pg.evaluate("window.__rpc"),
    pg.inner_text("#acMsg"),
)
pg.fill("#acWord", "delete")
pg.evaluate("localStorage.__rpcmode='missing'")
pg.click("#acGo")
pg.wait_for_timeout(300)
ck(
    "function missing: honest, with the form",
    "feedback form" in pg.inner_text("#acMsg")
    and pg.locator("#acMsg a").count() == 1
    and pg.evaluate("!!Account.user"),
    pg.inner_text("#acMsg"),
)
pg.evaluate("localStorage.__rpcmode='off'")
pg.click("#acGo")
pg.wait_for_timeout(300)
ck(
    "offline: nothing changes",
    "Couldn't reach" in pg.inner_text("#acMsg") and pg.evaluate("!!Account.user"),
    pg.inner_text("#acMsg"),
)
pg.evaluate("delete localStorage.__rpcmode")
pg.click("#acGo")
pg.wait_for_timeout(1000)
ck(
    "deleted",
    pg.evaluate("Object.keys(JSON.parse(localStorage.__db).users).length") == 0
    and pg.evaluate("!Account.user&&!Drive.connected()"),
)
ck("work is still here", pg.evaluate("!!Store.get('pp')"))
ck("says so", "account is deleted" in pg.inner_text("#welcome"))
ck("email forgotten", not pg.evaluate("pref('cloudEmail','')"))
ck("Drive files untouched", len([f for f in fd.d["tok:asha.rao@gmail.com"].values() if not f.get("trashed")]) >= 4)
bad = [x for x in h.results if not x[1]]
print(len(h.results) - len(bad), "ok", len(bad), "bad", [e for e in h.errs if "nager" not in e][:4])
h.close()
