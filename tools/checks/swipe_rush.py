"""What a hurried hand does right after a swipe (30 Dec 2026): tap, scroll, swipe back, swipe on, turn the tablet, press Back. The page that opens must be the one that was seen.
usage: DOCS=docs swipe_rush.py"""
import sys
sys.path.insert(0, '/home/claude/tap')
from harness import H
bad = 0
def ck(n, ok, d=''):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', n, '' if ok else d, flush=True)
for w, ht in [(390, 844), (360, 640), (540, 960)]:
    h = H(w=w, h=ht) if 'w' in H.__init__.__code__.co_varnames else H(); pg = h.pg; pg.set_viewport_size({'width': w, 'height': ht}); pg.wait_for_timeout(1200)
    c = pg.context.new_cdp_session(pg); R = lambda: pg.evaluate('route()'); t = f'{w}x{ht}'; y = ht * .55
    c.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2})
    T = lambda k, x=0, yy=0: c.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [] if k == 'touchEnd' else [{'x': x, 'y': yy}]})
    def flick(d, part=.35):
        a = w * (.75 if d > 0 else .3); T('touchStart', a, y)
        for i in range(1, 6): T('touchMove', a - d * w * part * i / 5, y); pg.wait_for_timeout(14)
        T('touchEnd')
    def home(r='home'): pg.wait_for_timeout(700); pg.evaluate(f"location.hash='{r}'"); pg.wait_for_timeout(1800)
    calm = lambda: pg.evaluate("()=>{const p=document.body.classList.contains('board')?document.querySelector('#bsScreen>.bs-board'):document.querySelector('#main');const s=p&&getComputedStyle(p),b=p&&p.getBoundingClientRect();return !document.documentElement.classList.contains('swiping')&&!!p&&s.opacity==='1'&&b.width>200&&Math.abs(b.left-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rail'))||0))<innerWidth*.2&&[...document.querySelectorAll('.swl')].every(l=>l.style.opacity==='0'||Math.abs(new DOMMatrix(getComputedStyle(l).transform).m41)>100)}")
    home(); flick(1); pg.wait_for_timeout(60); flick(1); pg.wait_for_timeout(60); flick(-1); pg.wait_for_timeout(1700); ck(t + ' on, on, back in one go', R() == 'protocols' and calm(), R())
    home(); flick(1); pg.wait_for_timeout(120); flick(-1); pg.wait_for_timeout(1700); ck(t + ' there and back at once', R() == 'home' and calm(), R())
    home(); flick(1); pg.wait_for_timeout(330); flick(1); pg.wait_for_timeout(330); T('touchStart', w * .5, y); T('touchMove', w * .5, y - 60); T('touchMove', w * .5, y - 160); T('touchEnd'); pg.wait_for_timeout(1500); ck(t + ' scroll right after', R() == 'tools' and calm(), R())
    for gap in (40, 200, 450):
        home('protocols'); flick(1); pg.wait_for_timeout(gap); b = pg.evaluate("()=>{const q=document.querySelector('nav.tabs a[data-tab=home]').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]}"); T('touchStart', *b); T('touchEnd'); pg.wait_for_timeout(1700); ck(t + f' tap in the bar {gap} ms later', R() == 'home' and calm(), R())
    home('protocols'); flick(1); pg.wait_for_timeout(420); q = pg.evaluate("()=>{const f=r=>{for(const e of r.querySelectorAll('*')){if(e.shadowRoot){const x=f(e.shadowRoot);if(x)return x}if(!e.children.length&&/^\\s*Molarity\\s*$/.test(e.textContent)){const b=e.getBoundingClientRect();if(b.width&&b.top<innerHeight-120&&b.left>=0&&b.left<innerWidth)return [b.left+b.width/2,b.top+b.height/2]}}};return f(document)}")
    ck(t + ' (the tile was found)', q)
    if q: T('touchStart', *q); T('touchEnd'); pg.wait_for_timeout(1700); ck(t + ' tap on a tool right after', R() in ('tools', 'calc-mol', 'calc-molarity') and calm(), R())
    home('protocols'); flick(1); pg.wait_for_timeout(100); pg.set_viewport_size({'width': ht, 'height': w}); pg.wait_for_timeout(2200); ck(t + ' turned on the way', R() == 'tools' and calm(), R()); pg.set_viewport_size({'width': w, 'height': ht}); pg.wait_for_timeout(1200)
    home('protocols'); flick(1); pg.wait_for_timeout(100); pg.evaluate("BSApp.phoneBack()"); pg.wait_for_timeout(1800); ck(t + ' Back on the way', R() == 'home' and calm(), R())
    home(); flick(1); pg.wait_for_timeout(330); v = pg.evaluate('BSApp.phoneBack()'); pg.wait_for_timeout(1800); ck(t + ' Back just after leaving Home does not close the app', v is True and R() == 'home' and calm(), (v, R()))
    home(); T('touchStart', w * .7, y); [T('touchMove', w * (.7 - .05 * i), y) for i in range(1, 5)]; c.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []}); pg.wait_for_timeout(1300); ck(t + ' taken away by the phone', calm() and R() in ('home', 'protocols'), R())
    ck(t + ' no errors', not h.errs, h.errs); h.close()
print('FAILED' if bad else 'ALL OK', bad)
