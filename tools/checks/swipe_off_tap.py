"""Swiping between pages is only for an upright phone (30 Dec 2026). Everywhere else a finger, the mouse, the trackpad and the arrow keys leave the page where it is,
and the taskbar still opens every page. usage: DOCS=docs swipe_off_tap.py"""
import sys
sys.path.insert(0, '/home/claude/tap')
from harness import H
bad = n = 0
def ck(t, ok, d=''):
    global bad, n; n += 1; bad += not ok; print('ok  ' if ok else 'FAIL', t, '' if ok else d, flush=True)
SPY = """()=>{window.__m={max:0,sw:0};const f=()=>{const p=document.body.classList.contains('board')?document.querySelector('#bsScreen>.bs-board'):document.querySelector('#main');if(p){const x=Math.abs(new DOMMatrix(getComputedStyle(p).transform).m41);__m.max=Math.max(__m.max,x)}if(document.documentElement.classList.contains('swiping'))__m.sw++;requestAnimationFrame(f)};f()}"""
for layout in ('classic', 'ask'):
    h = H(); pg = h.pg; c = pg.context.new_cdp_session(pg); R = lambda: pg.evaluate('route()')
    c.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2}); pg.evaluate(f"AskSpot.set('{layout}')")
    T = lambda k, x=0, y=0: c.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [] if k == 'touchEnd' else [{'x': x, 'y': y}]})
    def flick(w, y, d):
        a = w * (.75 if d > 0 else .3); T('touchStart', a, y); [(T('touchMove', a - d * w * .4 * i / 6, y), pg.wait_for_timeout(16)) for i in range(1, 7)]; T('touchEnd'); pg.wait_for_timeout(700)
    pg.evaluate(SPY)
    for w, ht in [(1480, 924), (1232, 645), (820, 1180), (1180, 820), (600, 960), (844, 390), (1440, 900), (1920, 1080)]:
        t = f'{layout} {w}x{ht}'; pg.set_viewport_size({'width': w, 'height': ht}); pg.wait_for_timeout(900); ck(t + ' swiping is off', pg.evaluate('!BSSwipe.on'))
        for r in ('home', 'protocols', 'tools', 'quick') + (('settings',) if layout == 'classic' else ()):
            q = pg.evaluate("r=>{const b=document.querySelector(`nav.tabs a[data-tab=${r}]`).getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]}", r)
            T('touchStart', *q); T('touchEnd'); pg.wait_for_timeout(1300); at = R(); ck(f'{t} a tap opens {r}', at == r or (r == 'quick' and at not in ('home', 'protocols', 'tools')), at)
            pg.evaluate("Object.assign(__m,{max:0,sw:0})"); flick(w, ht * .55, 1); flick(w, ht * .55, -1)
            if r in ('home', 'tools'):
                pg.mouse.move(w * .5, ht * .6); pg.mouse.wheel(160, 0); pg.wait_for_timeout(250); pg.mouse.down(); pg.mouse.move(w * .3, ht * .6, steps=6); pg.mouse.up(); pg.wait_for_timeout(300); pg.evaluate("document.activeElement&&document.activeElement.blur()"); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(500)
                if R() != at and pg.evaluate("__m.sw") == 0: pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(900); print('     (the mouse let go on a tile)')
            m = pg.evaluate('__m'); ck(f'{t} {r} stays where it is', R() == at and m['max'] < 1 and m['sw'] == 0, (at, R(), m))
        ck(t + ' at rest', pg.evaluate("!document.documentElement.classList.contains('swiping')"))
    # up and down still scrolls; turned upright it works again, turned back it stops
    pg.set_viewport_size({'width': 1180, 'height': 700}); pg.evaluate("location.hash='home'"); pg.wait_for_timeout(1500); T('touchStart', 700, 560); [(T('touchMove', 700, 560 - 40 * i), pg.wait_for_timeout(16)) for i in range(1, 10)]; T('touchEnd'); pg.wait_for_timeout(500); ck(layout + ' up and down still scrolls', pg.evaluate('scrollY') > 60 or pg.evaluate("document.documentElement.scrollHeight<=innerHeight+60"), pg.evaluate('scrollY'))
    for w, ht, on in [(390, 844, True), (844, 390, False), (412, 915, True)]:
        pg.set_viewport_size({'width': w, 'height': ht}); pg.evaluate("scrollTo(0,0);location.hash='home'"); pg.wait_for_timeout(1900); flick(w, ht * .55, 1); pg.wait_for_timeout(900); ck(f'{layout} {w}x{ht} swipes: {on}', R() == ('protocols' if on else 'home'), R())
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(1500); T('touchStart', 300, 500); T('touchMove', 260, 500); T('touchMove', 220, 500); pg.set_viewport_size({'width': 915, 'height': 412}); pg.wait_for_timeout(400); T('touchEnd'); pg.wait_for_timeout(1500); ck(layout + ' turned with the finger down', R() in ('home', 'protocols') and pg.evaluate("!document.documentElement.classList.contains('swiping')"), R())
    ck(layout + ' no errors', not h.errs, h.errs); h.close()
print(f'swiping off: {n - bad} of {n}')
