"""The opening runs into the bar, the bar keeps moving, and Tubi keeps out of the way. usage: pour_tap.py"""

import functools
import http.server
import json
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[2] / "docs"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(DOCS)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
fails = []


def check(name, ok, note=""):
    print(("PASS " if ok else "FAIL ") + name + (f" :: {note}" if note != "" and not ok else ""))
    if not ok:
        fails.append(name)


def wave(f):
    s = (DOCS / f).read_text(encoding="utf8")
    i = s.index('<div class="wave" aria-hidden="true">')
    return re.findall(r' d="([^"]+)"', s[i : s.index("</svg></span></div>", s.index('class="wave side"', i))])


check(
    "the opening and the bar draw the same wave",
    wave("index.html") == wave("js/splash.js") and len(wave("index.html")) == 4,
)

GONE = "()=>!document.getElementById('splash')"
# where the liquid's edge and its waves are, against the bar's own, in the last moment before the bar takes over
LAND = """()=>{const s=document.getElementById('splash'),n=document.querySelector('nav.tabs');if(!s)return null;
 const side=n.getBoundingClientRect().height>n.getBoundingClientRect().width;
 s.getAnimations({subtree:true}).filter(a=>!a.animationName).forEach(a=>{a.pause();a.currentTime=a.effect.getComputedTiming().endTime-.01});
 const c=s.querySelector('.coat').getBoundingClientRect(),q=n.getBoundingClientRect();
 const own=[...n.querySelectorAll('.wave svg')],x=[...s.querySelectorAll('.wave svg')].map((e,i)=>{const a=e.getBoundingClientRect(),b=own[i%own.length].getBoundingClientRect();return a.width?Math.hypot(a.left-b.left,a.top-b.top):0});
 return {gap:side?Math.abs(c.right-q.right):Math.abs(c.top-q.top),wave:Math.max(...x),light:+getComputedStyle(s.querySelector('.lt')).opacity}}"""

with sync_playwright() as pw:
    b = pw.chromium.launch()

    def page(w, h, welcomed=True, prefs=None, **kw):
        c = b.new_context(viewport={"width": w, "height": h}, service_workers="block", **kw)
        put = {"welcomed": True, "userName": "Kristen"} if welcomed else {}
        put.update(prefs or {})
        c.add_init_script(
            "if(!sessionStorage.__s){sessionStorage.__s=1;"
            + "".join(f"localStorage.setItem('benchside.{k}',{json.dumps(json.dumps(v))});" for k, v in put.items())
            + "}"
        )
        p = c.new_page()
        p.errs = []
        p.on("pageerror", lambda e: p.errs.append(str(e)[:200]))
        p.goto(URL)
        return p

    for name, w, h in (
        ("phone", 390, 844),
        ("small phone", 360, 640),
        ("tablet", 820, 1180),
        ("wide", 1280, 800),
        ("phone on its side", 844, 390),
    ):
        p = page(w, h)
        p.wait_for_selector("#splash.leaving", timeout=6000)
        at = p.evaluate(LAND)
        check(f"{name}: it lands on the bar", at and at["gap"] < 1 and at["light"] > 0.99, at)
        check(f"{name}: the wave carries on", at and at["wave"] < 1.5, at)
        p.wait_for_timeout(3000)  # the bar has finished bobbing
        st = p.evaluate(
            "()=>({gone:!document.getElementById('splash'),tabs:[...document.querySelectorAll('nav.tabs .in>a')].map(a=>+getComputedStyle(a).opacity),y:getComputedStyle(document.querySelector('nav.tabs')).translate,tubi:!document.documentElement.classList.contains('tb-wait')})"
        )
        check(
            f"{name}: then it is gone and the bar is whole",
            st["gone"] and min(st["tabs"]) == 1 and len(st["tabs"]) == 5 and st["y"] in ("none", "0px") and st["tubi"],
            st,
        )
        x = "()=>[...document.querySelectorAll('nav.tabs .wave path')].map(e=>e.getBoundingClientRect()).filter(q=>q.width).map(q=>q.left+q.top)[0]"
        one = p.evaluate(x)
        p.wait_for_timeout(700)
        check(f"{name}: the bar moves", abs(p.evaluate(x) - one) > 1)
        check(f"{name}: no errors", not p.errs, p.errs)
        p.context.close()

    p = page(390, 844)
    p.wait_for_timeout(700)
    p.mouse.click(200, 500)
    p.wait_for_timeout(950)
    check("a tap skips it", p.evaluate(GONE) and p.evaluate("location.hash") in ("", "#home"))
    p.evaluate("BSApp && document.querySelector('nav.tabs a[data-tab=tools]').click()")
    p.wait_for_timeout(900)
    check("the bar works after it", p.evaluate("location.hash") == "#tools")
    p.evaluate(
        "Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
    )
    check(
        "the bar rests in the background",
        p.evaluate("getComputedStyle(document.querySelector('nav.tabs .wave .wv')).animationPlayState") == "paused",
    )
    p.evaluate(
        "Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
    )
    check(
        "and moves again after",
        p.evaluate("getComputedStyle(document.querySelector('nav.tabs .wave .wv')).animationPlayState") == "running",
    )
    p.context.close()

    p = page(390, 844, reduced_motion="reduce")
    p.wait_for_timeout(1700)
    check(
        "without animations: a still picture, then the app",
        p.evaluate(GONE)
        and p.evaluate("getComputedStyle(document.querySelector('nav.tabs .wave .wv')).animationName") == "none",
    )
    p.context.close()

    # a first visit: the same run, into the liquid of the login page, and from there into the bar
    WLAND = LAND.replace("n=document.querySelector('nav.tabs')", "n=BSWelcome.liquid().node")
    PATH = """()=>{const s=document.getElementById('splash'),an=s.getAnimations({subtree:true}).filter(a=>!a.animationName);an.forEach(a=>a.pause());
      const c=s.querySelector('.coat'),o=[0,.3,.6,.9].map(t=>{an.forEach(a=>{a.currentTime=1000*t});const q=c.getBoundingClientRect();return [Math.round(q.left),Math.round(q.top)]});an.forEach(a=>a.play());return o}"""
    for name, w, h, way in (
        ("phone", 390, 844, "down"),
        ("small phone", 360, 640, "down"),
        ("tablet upright", 820, 1180, "down"),
        ("tablet on its side", 1280, 800, "side"),
        ("phone on its side", 844, 390, "side"),
    ):
        for dark in (False, True):
            t = f"first visit, {name}{', dark' if dark else ''}"
            p = page(w, h, welcomed=False, prefs={"theme": "dark"} if dark else None)
            p.wait_for_selector("#splash.leaving", timeout=6000)
            q = p.evaluate(PATH)
            xs, ys = [a[0] for a in q], [a[1] for a in q]
            ok = (
                ys == sorted(ys) and ys[-1] > ys[0] + 100 and max(xs) == min(xs)
                if way == "down"
                else xs == sorted(xs, reverse=True) and xs[-1] < xs[0] - 100 and max(ys) == min(ys)
            )
            check(f"{t}: runs {way}", ok, q)
            at = p.evaluate(WLAND)
            check(
                f"{t}: lands in the login page's liquid",
                at and at["gap"] < 1 and at["light"] > 0.99 and at["wave"] < 1.5,
                at,
            )
            p.wait_for_timeout(3000)
            check(
                f"{t}: every word is there",
                p.evaluate(GONE)
                and p.evaluate(
                    "[...document.querySelectorAll('#welcome .wh>*,#welcome .wbox>*')].every(e=>+getComputedStyle(e).opacity>.5)"
                ),
            )
            p.click("#welcome [data-w=skip]")
            p.wait_for_timeout(900)
            check(
                f"{t}: then the app",
                p.evaluate("!document.getElementById('welcome')&&!document.querySelector('nav.tabs').inert")
                and not p.errs,
                p.errs,
            )
            p.context.close()

    p = page(390, 844, welcomed=False)
    p.wait_for_timeout(4300)
    check(
        "first launch: it runs out and the login page is there",
        p.evaluate(GONE) and p.evaluate("!!document.getElementById('welcome')"),
        p.errs,
    )
    p.context.close()

    # Tubi never touches a word of any greeting
    HIT = """()=>{const t=document.querySelector('.tbhome'),s=document.querySelector('.tbhome svg>path[fill="#FFFFFF"]'),cap=document.querySelector('.tbhome svg>rect'),top=t.getBoundingClientRect().bottom,o=[];
      const T=[s.getBoundingClientRect(),cap.getBoundingClientRect()],btn=document.querySelector('.heroshuf').getBoundingClientRect(),note=document.querySelector('.towel .mid').getBoundingClientRect();
      const over=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<Math.min(a.bottom,top)-1;
      document.querySelectorAll('.hi h1 .gw,.hi .sub').forEach(e=>{const r=document.createRange();r.selectNodeContents(e);for(const q of r.getClientRects()){if(T.some(a=>over(a,q)))o.push('Tubi on '+e.textContent);if(q.bottom>note.top+9)o.push('note on '+e.textContent);if(q.right>innerWidth)o.push('off '+e.textContent)}});
      if(T.some(a=>over(a,btn)))o.push('Tubi on the button');return o}"""
    for w, size in ((390, "normal"), (360, "xl"), (820, "normal"), (1280, "large")):
        p = page(w, 844, prefs={"textSize": size})
        p.evaluate("BSSplash.end()")
        p.wait_for_timeout(1500)
        res = p.evaluate(
            """([hit])=>{const H=eval(hit),c=greetCtx(),out=[],seen=new Set();const L=GREETINGS.map(g=>{try{return typeof g.t==='function'?g.t(Object.assign({},c,{left:3,total:5,runs:2,timers:3,protos:12,events:4})):g.t}catch(e){return ''}}).concat(['Hi','Evening, Kristen.','A very long greeting that goes on and on about pipettes, tips, tubes and timers, Kristen-Alexandria.']);
             for(const t of L){if(!t||seen.has(t))continue;seen.add(t);state.greet={text:String(t).replace(/\\{name\\}/g,'Kristen'),at:Date.now(),key:null};const k=greetCtx();state.greet.key=k.name+'|'+k.runs+'|'+k.timers+'|'+k.left+'|'+k.total+'|'+k.protos+'|'+k.events+'|'+k.nextAt;state.greetSaid=state.greet.text;renderHome();const h=H();if(h.length)out.push([t,h.slice(0,2)])}return [seen.size,out]}""",
            [HIT],
        )
        check(f"{res[0]} greetings clear of Tubi at {w}, {size}", not res[1] and res[0] > 20, res[1][:3])
        p.context.close()

    # switching him off
    p = page(390, 844)
    p.evaluate("BSSplash.end()")
    p.wait_for_timeout(1300)
    check("Tubi is on Home", p.evaluate("!!document.querySelector('.tbhome svg')"))
    p.evaluate("location.hash='#settings'")
    p.wait_for_timeout(700)
    p.evaluate("()=>{const e=document.querySelector('#st-tubi');e.click()}")
    seen = []
    DEEP = "()=>{const o=[];(function w(r){r.querySelectorAll('*').forEach(e=>{if(e.matches('.tubi')&&e.checkVisibility())o.push(e.className);if(e.shadowRoot)w(e.shadowRoot)})})(document);return o}"
    for r in ("settings", "home", "tools", "protocols", "timer", "calendar", "calc-dilution"):
        p.evaluate("r=>{location.hash='#'+r}", r)
        p.wait_for_timeout(600)
        seen += p.evaluate(DEEP)
    check("switched off: gone from every page", not seen, seen)
    p.reload()
    p.wait_for_timeout(900)
    check("and still off after a restart", not p.evaluate(DEEP) and p.evaluate("!BSTubi.on()"))
    p.evaluate("BSTubi.set(true);location.hash='#tools'")
    p.wait_for_timeout(800)
    check("and back", len(p.evaluate(DEEP)) == 1, p.evaluate(DEEP))
    p.evaluate("BSFit.setFont('newsreader');location.hash='#home'")
    p.wait_for_timeout(900)
    check(
        "Newsreader is loaded for headings",
        "Newsreader" in p.evaluate("getComputedStyle(document.querySelector('.hi h1')).fontFamily")
        and p.evaluate("document.fonts.check('700 20px Newsreader')")
        and "Newsreader" not in p.evaluate("getComputedStyle(document.body).fontFamily"),
    )
    check("no errors", not p.errs, p.errs)
    b.close()
print("ALL OK" if not fails else f"{len(fails)} FAILED: {fails}")
raise SystemExit(bool(fails))
