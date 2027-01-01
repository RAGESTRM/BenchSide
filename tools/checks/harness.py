import json, sys, os, http.server, threading, functools, re
from playwright.sync_api import sync_playwright

DOCS = os.environ.get("DOCS", "/home/claude/benchside/docs")


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class H:
    def __init__(self, shots="/home/claude/shots/b4/t"):
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=DOCS))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d/index.html" % self.srv.server_address[1]
        self.pw = sync_playwright().start()
        self.b = self.pw.chromium.launch()
        self.ctx = self.b.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=1, service_workers="block"
        )
        self.ctx.add_init_script(
            "try{if(!sessionStorage.__w){localStorage.setItem('benchside.welcomed','true')}}catch(e){}"
        ) if not os.environ.get("WELCOME") else None
        if os.environ.get("BS_BAR"):  # wave or pill
            self.ctx.add_init_script("try{localStorage.setItem('benchside.barShape',JSON.stringify('%s'))}catch(e){}" % os.environ["BS_BAR"])
        if os.environ.get("BS_LOOK"):  # run any check while the app wears another look
            self.ctx.add_init_script("try{localStorage.setItem('benchside.look',JSON.stringify('%s'))}catch(e){}" % os.environ["BS_LOOK"])
        self.pg = self.ctx.new_page()
        self.errs = []
        self.shots = shots
        self.n = 0
        self.results = []
        self.pg.on("pageerror", lambda e: self.errs.append(str(e)[:300]))
        self.pg.on(
            "console",
            lambda m: m.type == "error" and "Failed to load resource" not in m.text and self.errs.append(m.text[:300]),
        )
        self.pg.goto(self.base + "#home")
        self.pg.wait_for_timeout(300)
        os.environ.get("WELCOME") or self.pg.evaluate("window.BSSplash&&BSSplash.end()")
        self.pg.wait_for_timeout(1000)

    def go(self, h, w=600):
        self.pg.evaluate("h => { location.hash = h }", h)
        self.pg.wait_for_timeout(w)

    def sr(self):
        return self.pg.evaluate_handle(
            "() => [...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]"
        )

    def text(self):
        return self.pg.evaluate(
            "() => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; return r? r.querySelector('.dc-root').textContent.replace(/\\s+/g,' ') : '' }"
        )

    def click(self, label, w=350, nth=0):
        """click the nth board button whose visible text or aria-label equals label (or contains it when label ends with *)"""
        ok = self.pg.evaluate(
            """([l, n]) => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; if(!r) return 'noroot';
          const tld = l.startsWith('~'); if (tld) l = l.slice(1); const star = l.endsWith('*'); if (star) l = l.slice(0,-1);
          const m=[...r.querySelectorAll('button, [role=button], label')].filter(b=>{const t=(b.innerText||b.textContent||'').replace(/\\s+/g,' ').trim(), a=b.getAttribute('aria-label')||''; return tld ? (t.includes(l)||a.includes(l)) : star ? (t.startsWith(l)||a.startsWith(l)) : (t===l||a===l)});
          if(!m[n]) return 'none:'+m.length; m[n].scrollIntoView({block:'center'}); m[n].click(); return 'ok'}""",
            [label, nth],
        )
        self.pg.wait_for_timeout(w)
        return ok

    def rect(self, label, nth=0):
        return self.pg.evaluate(
            """([l, n]) => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0];
          const tld = l.startsWith('~'); if (tld) l = l.slice(1); const star = l.endsWith('*'); if (star) l = l.slice(0,-1);
          const m=[...r.querySelectorAll('button, [role=button]')].filter(b=>{const t=(b.innerText||b.textContent||'').replace(/\\s+/g,' ').trim(), a=b.getAttribute('aria-label')||''; return tld ? (t.includes(l)||a.includes(l)) : star ? (t.startsWith(l)||a.startsWith(l)) : (t===l||a===l)});
          if(!m[n]) return null; const q=m[n].getBoundingClientRect(); return [q.width, q.height]}""",
            [label, nth],
        )

    def setval(self, sel_label, text, nth=0):
        self.pg.evaluate(
            """([l, t, n]) => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const m=[...r.querySelectorAll('input,textarea')].filter(b=>(b.getAttribute('aria-label')||'')===l); const e=m[n]; e.focus(); e.value=t; e.dispatchEvent(new Event('input',{bubbles:true})); e.blur()}""",
            [sel_label, text, nth],
        )
        self.pg.wait_for_timeout(350)

    def pad(self, digits):
        for d in digits:
            ok = self.pg.evaluate(
                """d => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const dlg=r.querySelector('[role=dialog]'); if(!dlg) return 'nodialog';
              const b=[...dlg.querySelectorAll('button')].find(b=>(b.textContent||'').trim()===d); if(!b) return 'nokey'; b.click(); return 'ok'}""",
                d,
            )
            if ok != "ok":
                print("PADFAIL", d, ok)
            self.pg.wait_for_timeout(60)

    def padclear(self):
        self.pg.evaluate(
            """() => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const dlg=r.querySelector('[role=dialog]'); const b=[...dlg.querySelectorAll('button')].find(b=>/clear|erase|delete|⌫/i.test((b.getAttribute('aria-label')||'')+(b.textContent||''))); if(b) b.click() }"""
        )

    def scroll(self, y):
        self.pg.evaluate(
            "y => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const m=r.querySelector('main.noscroll'); if(m) m.scrollTop=y }",
            y,
        )
        self.pg.wait_for_timeout(250)

    def shot(self, name=None):
        self.n += 1
        p = "%s%02d%s.png" % (self.shots, self.n, ("_" + name) if name else "")
        self.pg.screenshot(path=p)
        return p

    def check(self, name, cond, detail=""):
        self.results.append((name, bool(cond), detail))
        print(("PASS " if cond else "FAIL ") + name + (" :: " + str(detail) if detail and not cond else ""))

    def close(self):
        self.b.close()
        self.pw.stop()
