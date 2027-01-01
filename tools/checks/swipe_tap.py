import os,sys; os.environ.setdefault('DOCS','/home/claude/benchside-looks/docs'); sys.path.insert(0,'/home/claude/tap')
from harness import H
from PIL import Image
h=H(); pg=h.pg; cdp=h.ctx.new_cdp_session(pg); ims=[]
cdp.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':5}); pg.evaluate("setPref('barLayout','ask')"); pg.reload(); pg.wait_for_timeout(1500)
R=lambda: pg.evaluate("route()")
def T(k,pts): cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
def swipe(x0,x1,y=560,n=10,mid=None,hold=0,wait=900,dy=0):
    T('touchStart',[(x0,y)])
    for i in range(1,n+1):
        T('touchMove',[(x0+(x1-x0)*i/n,y+dy*i/n)]); pg.wait_for_timeout(12)
        if mid and i==n//2: pg.screenshot(path=mid); ims.append(mid)
    if hold: pg.wait_for_timeout(hold)
    T('touchEnd',[]); pg.wait_for_timeout(wait)
ck=lambda n,c,d='': h.check(n,c,d)
for w,hh in ((390,844),(360,640),(412,915),(540,960),(590,900)):
    pg.set_viewport_size({'width':w,'height':hh}); h.go('home',1800); y=int(hh*.55); a,b=int(w*.8),int(w*.3); tag=f'{w}x{hh}'
    ck(tag+' neighbours ready',set(pg.evaluate('BSSwipe.cached'))>={'protocols'},pg.evaluate('BSSwipe.cached'))
    swipe(a,b,y,mid=f'/tmp/m{w}-1.png'); ck(tag+' home to protocols',R()=='protocols',R()); pg.wait_for_timeout(700); ck(tag+' nothing peeks over the bar',pg.evaluate("(()=>{const n=document.querySelector('nav.tabs').getBoundingClientRect(),e=document.elementsFromPoint(Math.min(n.right-14,innerWidth-10),n.top+n.height/2)[0],z=+getComputedStyle(document.querySelector('nav.tabs')).zIndex;return !!(e&&e.closest('nav.tabs'))&&[...document.querySelectorAll('.swl')].every(l=>+getComputedStyle(l).zIndex<z)})()"))
    swipe(a,b,y,mid=f'/tmp/m{w}-2.png'); ck(tag+' protocols to tools',R()=='tools',R())
    swipe(a,b,y,mid=f'/tmp/m{w}-3.png'); q=pg.evaluate("document.getElementById('quickTab').getAttribute('href').slice(1)"); ck(tag+' tools to quick',R()==q,R())
    hy=30 if hh>500 else 24; swipe(int(w*.45),int(w*.52),hy); ck(tag+' short swipe stays in the tool',R()==q,R()); swipe(int(w*.3),int(w*.95),hy); ck(tag+' long swipe leaves it',R()=='tools',R())
    h.go('tools',900); swipe(b,a,y); ck(tag+' tools back to protocols',R()=='protocols',R())
    swipe(b,a,y,mid=f'/tmp/m{w}-4.png'); ck(tag+' protocols back to home',R()=='home',R())
    swipe(b,a,y); ck(tag+' nothing left of home',R()=='home',R())
    swipe(a,int(a-w*.15),y,hold=150); ck(tag+' small slow drag goes nowhere',R()=='home',R())
    left=pg.evaluate("[BSSwipe.showing,document.querySelector('#main').style.transform,document.documentElement.className,document.documentElement.scrollWidth-innerWidth]"); ck(tag+' nothing left behind',left[0]==0 and left[1]=='' and 'swiping' not in left[2] and left[3]<=0,left)
    swipe(a,a-20,y,dy=-200,wait=400); ck(tag+' scrolling is still scrolling',R()=='home',R())
pg.set_viewport_size({'width':560,'height':820}); h.go('home',1500)
pg.mouse.move(400,600); pg.mouse.wheel(120,0); pg.wait_for_timeout(1000); ck('trackpad',R()=='protocols',R())
pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(900); ck('arrow key',R()=='tools',R())
pg.mouse.move(500,690); pg.mouse.down(); pg.mouse.move(250,690,steps=8); pg.mouse.move(470,690,steps=8); pg.wait_for_timeout(150); pg.mouse.up(); pg.wait_for_timeout(700)
pg.mouse.move(100,690); pg.mouse.down(); pg.mouse.move(500,690,steps=8); pg.mouse.up(); pg.wait_for_timeout(900); ck('mouse drag',R()=='protocols',R())
# back: a swiped page goes Home first, as a tapped one does
ck('phone back from protocols',pg.evaluate("BSApp.phoneBack()")); pg.wait_for_timeout(700); ck(' ...goes home',R()=='home',R())
h.go('settings',700); ck('no swiping in settings',not pg.evaluate("BSSwipe.step(1)")); pg.evaluate("BSApp.phoneBack()"); pg.wait_for_timeout(600); ck('back from settings',R()=='home',R())
# typed text survives a cancelled swipe
pg.set_viewport_size({'width':390,'height':844}); pg.wait_for_timeout(1500); pg.fill('#stNew','pour gel'); swipe(300,240,600,hold=150); ck('typed text kept',pg.input_value('#stNew')=='pour gel')
pg.set_viewport_size({'width':390,'height':844}); h.go('home',2000)
for k,(p,q) in enumerate([(320,120)]*3+[(60,370)]+[(70,280)]*2): # over and back again: the copy that lands must look like the page under it
    T('touchStart',[(p,560)])
    for i in range(1,9): T('touchMove',[(p+(q-p)*i/8,560)]); pg.wait_for_timeout(12)
    pg.evaluate("()=>{const l=[...document.querySelectorAll('.swl')];window.TXT=l.filter(x=>x.style.opacity!=='0'&&Math.abs(new DOMMatrix(getComputedStyle(x).transform).m41)<x.offsetWidth-2).map(x=>{let n=0;const f=e=>{n+=e.querySelectorAll('button,a').length;e.querySelectorAll('*').forEach(y=>y.shadowRoot&&f(y.shadowRoot))};f(x);return [x.dataset.r,n]})}"); T('touchEnd',[]); pg.wait_for_timeout(1300)
    ck(f'trip {k}: copies are full',all(n>4 for _,n in pg.evaluate('TXT')),pg.evaluate('TXT')); 
for w,hh in ((320,640),(844,390),(1180,820)):
    pg.set_viewport_size({'width':w,'height':hh}); h.go('protocols',900); h.go('home',1200)
    for th in ('light','dark'):
        pg.evaluate("t=>{setPref('theme',t);applyTheme()}",th); pg.wait_for_timeout(300); pg.click('#prof'); pg.wait_for_timeout(500); q=pg.evaluate("(()=>{const r=document.querySelector('.pfpop').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom,innerWidth,innerHeight]})()"); ck(f'card fits {w} {th}',q[0]>=0 and q[1]<=q[4]+1 and q[3]<=q[5]+1,q); pg.screenshot(path=f'/tmp/c{w}-{th}.png'); pg.evaluate("BSApp.phoneBack()"); pg.wait_for_timeout(500); ck('back closes the card',pg.evaluate("!document.getElementById('pfBg')&&route()==='home'"))
pg.evaluate("setPref('theme','light')")
pg.set_viewport_size({'width':390,'height':844}); h.go('home',2500); swipe(320,120,560,wait=60); swipe(320,120,560,wait=1300); ck('two fast swipes make two pages',R()=='tools',R())
h.go('home',1500); pg.evaluate("scrollTo(0,300)"); pg.wait_for_timeout(500); swipe(320,120,560); ck('swipe from a scrolled page',R()=='protocols' and pg.evaluate("document.querySelector('#main').style.clipPath")=='',R())
pg.evaluate("()=>{const p=exampleProtocol();Store.put(p,true)}"); h.go('home',600); h.go('protocols',1200)
pg.evaluate("()=>{const r=document.querySelector('#bsScreen>.bs-board').shadowRoot;r.querySelector('main [role=button][aria-label]').click()}"); pg.wait_for_timeout(900)
for n in pg.evaluate("[...document.querySelector('#bsScreen>.bs-board').shadowRoot.querySelectorAll('header button')].map(b=>b.getAttribute('aria-label'))"):
    if n.startswith('Back'): continue
    h.click(n,500); ck('in an open protocol, '+n+' does not open the profile',not pg.evaluate("!!document.getElementById('pfBg')")); pg.evaluate("BSBack.depth()>1&&BSApp.phoneBack()"); pg.wait_for_timeout(500)
print('errors',h.errs); bad=[r for r in h.results if not r[1]]; print(len(h.results),'checks',len(bad),'failed')
W=Image.new('RGB',(1700,1130),'#444'); x=0
for k in (1,2,3,4): W.paste(Image.open(f'/tmp/m390-{k}.png').convert('RGB').resize((260,563)),(x,0)); x+=270
W.paste(Image.open('/tmp/m820-1.png').convert('RGB').resize((391,563)),(x,0)); 
x=0
for k in (1,3): W.paste(Image.open(f'/tmp/m1180-{k}.png').convert('RGB').resize((780,542)),(x,575)); x+=790
W.save('/tmp/m.png'); h.close()
