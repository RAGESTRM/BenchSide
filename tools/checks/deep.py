import sys, os

sys.path.insert(0, "/home/claude/tap")
from harness import H
from PIL import Image, ImageDraw

W, HH = map(int, sys.argv[1].split("x"))
out = sys.argv[2]
dark = "dark" in sys.argv
os.makedirs(out, exist_ok=True)
h = H("/tmp/x")
pg = h.pg
pg.set_viewport_size({"width": W, "height": HH})
if dark:
    pg.evaluate("()=>{setPref('theme','dark'); document.documentElement.setAttribute('data-theme','dark')}")
EX = r"""()=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const b=all(document,[]).find(e=>e.tagName==='BUTTON'&&/^(Example |Load example)/.test((e.textContent||'').trim())); if(b){ b.click(); return true} return false }"""
CL = r"""([l,n])=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const m=all(document,[]).filter(e=>e.matches('button,[role=button],[role=tab],[role=menuitem],a')&&e.getBoundingClientRect().width&&((e.getAttribute('aria-label')||'')+'|'+(e.innerText||'').replace(/\s+/g,' ').trim()).split('|').some(t=>t===l||(l.endsWith('*')&&t.startsWith(l.slice(0,-1))))); const b=m[n<0?m.length+n:n]; if(!b) return 'none'; b.scrollIntoView({block:'nearest'}); const q=b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,composed:true})); b.click(); return 'ok' }"""
names = []


def c(l, n=0, w=450):
    r = pg.evaluate(CL, [l, n])
    pg.wait_for_timeout(w)
    if r != "ok":
        print("  no", l)


def snap(n):
    pg.wait_for_timeout(1900 if "first" in n else 350)
    pg.screenshot(path=f"{out}/{n}.png")
    names.append(n)


def op(r):
    h.go("#tools", 200)
    h.go("#" + r, 500)
    pg.evaluate(EX)
    pg.wait_for_timeout(2300)


op("protocols")
c("Run protocol")
snap("run")
c("More options", -1)
snap("run_menu")
c("Close menu")
op("cells")
c("More options", -1)
snap("cells_menu")
c("Close menu")
c("New count")
snap("cells_new")
c("Close")
c("Focus mode")
snap("cells_focus")
op("calc-mix")
c("Reaction setup*")
snap("mix_setup")
c("More options", 0)
snap("mix_sidemenu")
op("culture")
for t in ["Profile", "Seeding", "Timer", "Passages"]:
    c(t)
    snap("cult_" + t)
h.go("#lib-ladder", 600)
c("1 kb Plus DNA*")
snap("ladder_detail")
h.go("#calc-dilution", 600)
pg.evaluate("()=>{ const c=BSBoards.current(); }")
c("Edit Start conc.*")
snap("dil_pad")
h.go("#lib-ptable", 500)
c("List")
snap("pt_list")
c("Molar mass")
snap("pt_mass")
c("Table")
c("Carbon*")
snap("pt_el")
h.go("#timer", 500)
pg.evaluate(EX)
pg.wait_for_timeout(2300)
snap("timers")
h.go("#calc-sci", 500)
h.go("#tools", 500)
c("Library")
snap("tools_lib")
h.go("#gel", 600)
c("Example gel*", 0, 1200)
snap("gel_open")
print(h.errs[:4])
h.close()
tw = W // 2
cols = 4 if W >= 800 else 6
ims = [Image.open(f"{out}/{n}.png").convert("RGB").resize((tw, HH * tw // W)) for n in names]
per = cols * 3
for k in range(0, len(ims), per):
    part = ims[k : k + per]
    th = ims[0].height + 16
    s = Image.new("RGB", (cols * (tw + 8), ((len(part) + cols - 1) // cols) * th), (120, 120, 120))
    d = ImageDraw.Draw(s)
    for i, im in enumerate(part):
        s.paste(im, ((i % cols) * (tw + 8), (i // cols) * th + 14))
        d.text(((i % cols) * (tw + 8) + 4, (i // cols) * th), names[k + i], fill=(255, 255, 255))
    s.save(f"{out}/sheet{k // per}.png")
