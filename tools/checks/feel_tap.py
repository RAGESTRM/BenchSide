"""Switches, buttons, sliders, sheets and menus: how they move. usage: DOCS=docs feel_tap.py"""
import os, sys
sys.path.insert(0, '/home/claude/tap')
from harness import H
h = H(); pg = h.pg; bad = 0; S = '/tmp/feel'; os.makedirs(S, exist_ok=True)
def ck(n, ok, d=''):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', n, '' if ok else d, flush=True)
ev = pg.evaluate; w = pg.wait_for_timeout
pg.set_viewport_size({'width': 412, 'height': 915}); h.go('settings', 1500)
# a switch: stretches under the finger, slides over with a little spring, the tick grows in
ev("document.querySelector('#st-tubi').scrollIntoView({block:'center'})"); w(300)
b = pg.locator('#st-tubi').bounding_box(); X = b['x'] + b['width'] / 2; Y = b['y'] + b['height'] / 2
K = "()=>{const c=getComputedStyle(document.querySelector('#st-tubi'),'::after');return [new DOMMatrix(c.transform).m41,parseFloat(c.width),parseFloat(c.backgroundSize)]}"
on = ev(K); pg.mouse.move(X, Y); pg.mouse.down(); w(320); held = ev(K); pg.screenshot(path=S + '/sw-held.png', clip={'x': b['x'] - 20, 'y': b['y'] - 10, 'width': 100, 'height': 54}); pg.mouse.up(); w(700); off = ev(K)
ck('switch on, held, off', abs(on[0] - 24) < .5 and held[1] > 26 and abs(off[0]) < .5 and off[2] < 1, (on, held, off))
ev("window.__k=[];(()=>{const t0=performance.now();const f=()=>{__k.push(new DOMMatrix(getComputedStyle(document.querySelector('#st-tubi'),'::after').transform).m41);if(performance.now()-t0<600)requestAnimationFrame(f)};document.querySelector('#st-tubi').click();f()})()"); w(800); k = ev('__k')
ck('it goes over in steps, with just a bit of bounce', len({round(v) for v in k}) > 6 and 24.4 < max(k) < 26.4 and abs(k[-1] - 24) < .5, k)
# one of several: the amber slides
P = "()=>new DOMMatrix(getComputedStyle(document.querySelector('.seg4'),'::before').transform).m41"
ev("document.querySelector('.seg4').scrollIntoView({block:'center'})"); a = ev(P); ev("document.querySelector('[data-ts=largest],[data-ts]:last-child').click()"); w(700); z = ev(P); ck('text size: the amber slides', z > a + 100, (a, z)); pg.screenshot(path=S + '/seg.png'); ev("document.querySelectorAll('[data-ts]')[1].click()"); w(700)
# pressing: the same few pixels on a small button and on a wide one
def sink(sel):
    ev(f"document.querySelector('{sel}').scrollIntoView({{block:'center'}})"); w(250); q = pg.locator(sel).first.bounding_box(); pg.mouse.move(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2); pg.mouse.down(); w(200); r = pg.locator(sel).first.bounding_box(); pg.mouse.move(2, 400); pg.mouse.up(); w(300); return q['width'] - r['width']
ck('a small button and a wide card sink alike', 1.5 < sink('.miniplay') < 6 and 1.5 < sink('[data-bar=ask]') < 6)
# sheets: no hop above the edge, and they slide away
h.go('home', 1200); ev("window.__s=[];(()=>{const f=()=>{const s=document.querySelector('.sheet');if(s)__s.push(Math.round(BSFit.rect(s).bottom-BSFit.h()));requestAnimationFrame(f)};f()})();openSheet('<p style=\"height:300px\">x</p>')"); w(700)
s = ev('__s'); ck('a sheet comes up without a gap under it', len(s) > 5 and min(s) >= -1 and s[-1] == 0, (min(s or [9]), s[-5:]))
ev('closeSheet()'); gone = ev("[!document.getElementById('sheetBg'),!!document.querySelector('.sheetbg.bye'),BSBack.depth()]"); w(500); ck('closed at once for the app, slides off for the eye', gone == [True, True, 0] and not ev("!!document.querySelector('.sheetbg')"), gone)
ev("toast('Hello')"); w(300); ev("document.querySelector('#toastBtn').click()"); a = ev("!!document.querySelector('.toast.bye')"); w(400); ck('a message fades off', a and not ev("!!document.querySelector('.toast')"), a)
# a tool: its sheet slides off and leaves nothing behind
R = "(q)=>document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelectorAll(q).length"
h.go('protocols', 1300); ev("[...document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelectorAll('button')].filter(b=>/New folder/.test(b.getAttribute('aria-label')||b.textContent))[0].click()"); w(600)
n = ev(R, '[role=dialog]'); pg.screenshot(path=S + '/tool-open.png')
if n:
    ev('BSApp.phoneBack()'); w(70); mid = [ev(R, '[role=dialog]'), ev(R, '.bs-gone')]; pg.screenshot(path=S + '/tool-leaving.png'); w(500); ck('a tool\'s sheet slides off', mid == [0, 1] and ev(R, '.bs-gone') == 0, mid)
else: ck('opened a sheet in Protocols', False)
# sliders
h.go('home', 900); ev("document.querySelector('#main').insertAdjacentHTML('afterbegin','<label style=\"display:block;padding:20px\"><input type=range id=tst min=1 max=10 value=4></label>')"); w(200)
q = pg.locator('#tst').bounding_box(); a = ev("tst.style.getPropertyValue('--p')"); pg.mouse.move(q['x'] + 14 + (q['width'] - 28) / 3, q['y'] + 22); pg.mouse.down(); pg.mouse.move(q['x'] + q['width'] * .75, q['y'] + 22, steps=8); w(300); pg.screenshot(path=S + '/slider.png', clip={'x': q['x'] - 20, 'y': q['y'] - 16, 'width': q['width'] + 40, 'height': 76}); pg.mouse.up()
ck('a slider fills as it moves', a == '33.3%' and float(ev("tst.style.getPropertyValue('--p')")[:-1]) > 60, a)
ck('no errors', not h.errs, h.errs); print('FAILED' if bad else 'ALL OK', bad); h.close()
