import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/tmp/x")
pg = h.pg
pg.set_default_timeout(5000)
ok = []
bad = []


def ck(n, c, d=""):
    (ok if c else bad).append((n, str(d)[:200]))


S = "/home/claude/work/as_"
pg.evaluate("BSSplash.end()")
n = 0


def snap(k):
    pg.wait_for_timeout(420)
    pg.screenshot(path=S + k + ".png")


h.go("#ask", 800)
snap("setup")
ck("no dead composer", pg.locator("#ask").count() == 0)
pg.click("#askSet")
pg.wait_for_timeout(1000)
y = pg.evaluate("document.querySelector('#aiBlock').getBoundingClientRect().top")
ck("jumps to AI settings", 60 < y < 400 and "settings" in pg.url, y)
pg.evaluate("setPref('ai',{provider:'anthropic',apiKey:'k',model:'',baseUrl:''})")
pg.evaluate(
    """window.__mk=()=>{BenchAI.runAgent=async({onEvent,signal,history})=>{const w=ms=>new Promise((r,j)=>{const t=setTimeout(r,ms);signal.addEventListener('abort',()=>{clearTimeout(t);const e=new Error('x');e.name='AbortError';j(e)})}); await w(window.__slow||300); if(window.__fail) throw new Error('The key was refused.'); onEvent({type:'tool',name:'calculate',input:{expression:'0.15*0.5*58.44'},result:{result:4.383}}); await w(150); onEvent({type:'text',text:'Weigh **4.38 g** of NaCl.\\n\\n- Dissolve in about 400 mL of water\\n- Make up to `500 mL`'}); onEvent({type:'tool',name:'create_protocol',result:{title:'150 mM NaCl',steps:4,link:'#protocols'}})}};__mk()"""
)
h.go("#ask", 800)
snap("ready")
ck("four starters", pg.locator(".asksug button").count() == 4)
pg.click(".asksug button >> nth=0")
pg.wait_for_timeout(120)
ck("thinking shows", pg.locator(".askthink").count() == 1)
ck("stop replaces send", pg.locator("#stop").is_visible() and not pg.locator("#send").is_visible())
pg.wait_for_timeout(900)
t = pg.inner_text("#chat")
ck("answer drawn", "4.38 g" in t and "Made the protocol" in t, t)
snap("chat")
ck(
    "bar clear of the menu",
    pg.evaluate(
        "document.querySelector('.askbar').getBoundingClientRect().bottom<=document.querySelector('nav.tabs .in').getBoundingClientRect().top+1"
    ),
)
pg.click(".askcopy")
pg.wait_for_timeout(200)
ck(
    "copy says so",
    "copied" in pg.inner_text("#toastHost").lower() or "Copy blocked" in pg.inner_text("#toastHost"),
    pg.inner_text("#toastHost"),
)
pg.fill("#ask", "And for 1 L?")
ck("send lights up", pg.evaluate("document.querySelector('#send').classList.contains('on')"))
pg.evaluate("window.__slow=3000")
pg.click("#send")
pg.wait_for_timeout(200)
pg.click("#stop")
pg.wait_for_timeout(300)
ck("stop works", "Stopped" in pg.inner_text("#chat"))
pg.evaluate("window.__slow=0;window.__fail=1")
pg.fill("#ask", "x")
pg.click("#send")
pg.wait_for_timeout(300)
ck("failure in plain sight", "key was refused" in pg.inner_text(".askdid.err"))
pg.evaluate("window.__fail=0;window.__slow=800")
pg.fill("#ask", "leave now")
pg.click("#send")
h.go("#home", 200)
pg.wait_for_timeout(1300)
h.go("#ask", 500)
ck("answer waits for you", pg.inner_text("#chat").count("4.38 g") == 2, pg.inner_text("#chat")[-200:])
pg.fill("#ask", "clear me")
pg.click("#send")
pg.click("#hdrMenu")
pg.click("text=New chat")
pg.wait_for_timeout(1300)
ck("cleared chat stays clear", pg.locator(".msg").count() == 0 and pg.locator(".asksug").count() == 1)
pg.evaluate("Store.put({id:'p1',kind:'protocol',title:'Mini-prep',pinned:true,steps:[],createdAt:1},true)")
pg.evaluate("renderAsk()")
ck("pin shows", "Mini-prep" in pg.inner_text(".askpins"))
pg.click("[data-unpin]")
pg.wait_for_timeout(200)
ck("unpin works", pg.locator(".askpins").count() == 0)
h.go("#tools", 300)
h.go("#ask", 300)
pg.click("[data-hdr=back]")
pg.wait_for_timeout(400)
ck("back goes back", pg.url.endswith("#tools"), pg.url)
small = pg.evaluate("1")
pg.evaluate(
    "setPref('chat',[{t:'user',text:'How much NaCl for 500 mL of 150 mM?'},{t:'tool',text:'calculate 0.15*0.5*58.44 = 4.383'},{t:'bot',text:'Weigh **4.38 g** of NaCl.'}])"
)
pg.set_viewport_size({"width": 1180, "height": 820})
h.go("#ask", 600)
snap("wide")
pg.set_viewport_size({"width": 390, "height": 844})
pg.evaluate("document.documentElement.setAttribute('data-theme','dark')")
snap("dark")
pg.evaluate("document.documentElement.setAttribute('data-theme','light');setPref('chat',[])")
pg.set_viewport_size({"width": 320, "height": 640})
pg.evaluate("renderAsk()")
snap("small")
ck("no sideways scroll", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
print(len(ok), "of", len(ok) + len(bad), bad, h.errs[:3])
h.close()
from PIL import Image

s = Image.new("RGB", (1990, 844), "gray")
x = 0
for k in ("setup", "ready", "chat", "dark"):
    s.paste(Image.open(S + k + ".png").convert("RGB"), (x, 0))
    x += 396
s.paste(Image.open(S + "small.png").convert("RGB").resize((240, 480)), (x, 0))
s.paste(Image.open(S + "wide.png").convert("RGB").resize((400, 278)), (x, 500))
s.save("/home/claude/work/as.png")
