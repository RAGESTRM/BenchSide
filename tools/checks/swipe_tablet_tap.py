"""Quick swipes, on every phone shape (tablets no longer swipe, see swipe_off_tap.py): ones on top of each other, in both taskbar layouts. In every frame: nothing over the bar, never two pages on top
of each other. usage: DOCS=docs swipe_tablet_tap.py [WxH ...]"""
import os, sys
sys.path.insert(0, '/home/claude/tap')
from harness import H
bad = 0
def ck(n, ok, d=''):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', n, '' if ok else d, flush=True)
WATCH = """()=>{window.__w={over:0,twice:0,empty:0,n:0,why:'',gap:0};let t0=0;const seen=n=>{const c=getComputedStyle(n);return c.display!=='none'&&c.visibility!=='hidden'&&+c.opacity>.02};
 const f=t=>{const w=window.__w;w.n++;const nav=document.querySelector('nav.tabs'),q=nav.getBoundingClientRect(),side=q.height>q.width;
  const pts=side?[[.5,.2],[.5,.5],[.8,.7],[.3,.9]]:[[.1,.6],[.5,.7],[.9,.6]];
  for(const [a,b] of pts){const x=q.left+q.width*a,y=q.top+q.height*b;const top=document.elementsFromPoint(x,y);const l=[...document.querySelectorAll('.swl')];
   l.forEach(n=>{n.style.pointerEvents='auto'});const e=document.elementFromPoint(x,y);l.forEach(n=>{n.style.pointerEvents=''});if(e&&!nav.contains(e)&&!e.closest('.toast,#toastHost')){w.over++;w.why=e.className||e.id||e.localName}}
  if(document.documentElement.classList.contains('swiping')){const b=document.body.classList.contains('board'),real=b?document.querySelector('#bsScreen>.bs-board,#bsScreen>.bs-lab'):document.querySelector('#main');
   const rail=side?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rail')):0,L=[...document.querySelectorAll('.swl')].filter(seen).map(n=>{const r=n.getBoundingClientRect();return {l:r.left,w:r.width,r:n.dataset.r}});
   if(real&&seen(real)&&!L.some(o=>o.r===route()&&Math.abs(o.l-rail)<2)){const m=new DOMMatrix(getComputedStyle(real).transform).m41*(innerWidth/BSFit.w());L.push({l:rail+m,w:innerWidth-rail,r:'real'})}
   const P=L.filter(o=>o.l<innerWidth-2&&o.l+o.w>rail+2); // the pages that can be seen
   for(let i=0;i<P.length;i++)for(let j=0;j<i;j++)if(Math.abs(P[i].l-P[j].l)<P[i].w-6){w.twice++;w.why=JSON.stringify(P)}
   const got=P.reduce((t,o)=>t+Math.min(innerWidth,o.l+o.w)-Math.max(rail,o.l),0);if(got<(innerWidth-rail)*.6){w.empty++;w.why='only '+Math.round(got)+' of '+Math.round(innerWidth-rail)+' covered '+JSON.stringify(P)}}
  requestAnimationFrame(f)};requestAnimationFrame(f)}"""
sizes = [tuple(map(int, a.split('x'))) for a in sys.argv[1:]] or [(360, 780), (390, 844), (412, 915), (480, 1000), (590, 900)]
for layout in ('classic', 'ask'):
    h = H(); pg = h.pg; c = pg.context.new_cdp_session(pg); R = lambda: pg.evaluate('route()')
    c.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 2})
    pg.evaluate(f"AskSpot.set('{layout}')")
    def touch(kind, x=0, y=0): c.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
    def flick(d, w, y, part=.3, steps=6, slow=0):
        a = w * (.75 if d > 0 else .3); b = a - d * w * part; y = y * .4 if R() == 'settings' else y; touch('touchStart', a, y)
        for i in range(1, steps + 1):
            touch('touchMove', a + (b - a) * i / steps, y); pg.wait_for_timeout(16 + slow)
        if slow: pg.wait_for_timeout(120)
        touch('touchEnd')
    for w, ht in sizes:
        pg.set_viewport_size({'width': w, 'height': ht}); pg.evaluate("location.hash='home'"); pg.wait_for_timeout(1700)
        tag = f'{layout} {w}x{ht}'; order = pg.evaluate('BSSwipe.order()'); y = ht * .55
        ck(tag + ' order', len(order) == (5 if layout == 'classic' else 4), order)
        pg.evaluate(WATCH) if not pg.evaluate("!!window.__w") else pg.evaluate("Object.assign(__w,{over:0,twice:0,empty:0,n:0,why:''})")
        there = []
        for _ in order[1:]: flick(1, w, y); pg.wait_for_timeout(1300); there.append(R())
        ck(tag + ' flicks forward', there == order[1:], there)
        back = []
        for _ in order[1:]: flick(-1, w, y); pg.wait_for_timeout(1300); back.append(R())
        ck(tag + ' flicks back, the tool page too', back == order[:-1][::-1], back)
        for r in order[1:]: flick(1, w, y); pg.wait_for_timeout(430)          # the next one before the last has settled
        pg.wait_for_timeout(1000); a = R()
        for r in order[1:]: flick(-1, w, y, .35); pg.wait_for_timeout(300)
        pg.wait_for_timeout(1000); ck(tag + ' quick swipes in a row', order.index(a) >= len(order) - 2 and order.index(R()) <= 1, (a, R()))
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(1200)
        for r in order[1:-1] if layout == 'classic' else order[1:]: flick(1, w, y); pg.wait_for_timeout(900)
        tool = R(); flick(-1, w, y, .27, 10, 30); pg.wait_for_timeout(900); ck(tag + ' a slow pull of a quarter leaves the tool', tool == order[3] and R() == 'tools', (tool, R()))
        flick(-1, w, y, .1 if w > 600 else .12, 5, 30); pg.wait_for_timeout(700); ck(tag + ' a small nudge does not', R() == 'tools', R())
        o = pg.evaluate('__w'); ck(tag + f' nothing over the bar in {o["n"]} frames', o['over'] == 0, o); ck(tag + ' never two pages on top of each other', o['twice'] == 0, o); ck(tag + ' never an empty page', o['empty'] == 0, o)
        ck(tag + ' at rest', pg.evaluate("!document.documentElement.classList.contains('swiping') && document.querySelectorAll('nav.tabs a').length===5"))
    ck(layout + ' no errors', not h.errs, h.errs); h.close()
print('FAILED' if bad else 'ALL OK', bad)
