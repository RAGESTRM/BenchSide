import os,sys,json; os.environ.setdefault('DOCS','/home/claude/benchside-looks/docs'); sys.path.insert(0,'/home/claude/tap')
from harness import H
from PIL import Image,ImageChops
tag=sys.argv[1]; pick=sys.argv[2] if len(sys.argv)>2 else 'all'; out='/tmp/ar_'+tag; os.makedirs(out,exist_ok=True)
SZ=[(540,720),(412,915),(430,932),(590,900),(320,640)]
SZ=[x for i,x in enumerate(SZ+[(360,780)]) if pick=='all' or (pick!='turn' and i%2==int(pick))]
h=H(); pg=h.pg; cdp=h.ctx.new_cdp_session(pg); cdp.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':5})
pg.evaluate("""()=>{for(let i=0;i<9;i++){const p=exampleProtocol();p.title=(p.title||'Miniprep')+' '+(i+1);Store.put(p,true)} const l=dayList();l.tasks=[{id:'a',t:'Pour the gel',done:true},{id:'b',t:'Passage HEK293T',done:false}];saveDayList(l);setPref('userName','Asha');setPref('recentTools',['timer','cells','plates'])}"""); pg.reload(); pg.wait_for_timeout(4000)
R=lambda: pg.evaluate("route()")
def T(k,p): cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in p]})
def sw(a,b,y,wait=1500,hold=None):
    T('touchStart',[(a,y)])
    for i in range(1,11): T('touchMove',[(a+(b-a)*i/10,y)]); pg.wait_for_timeout(12)
    if hold: pg.wait_for_timeout(150); pg.screenshot(path=hold)
    T('touchEnd',[]); pg.wait_for_timeout(wait)
res=[]
def diff(a,b,w,hh):
    A=Image.open(a).convert('L'); B=Image.open(b).convert('L'); d=ImageChops.difference(A,B).point(lambda v:255 if v>60 else 0); bar=pg.evaluate("(()=>{const r=document.querySelector('nav.tabs').getBoundingClientRect();return [r.left,r.top-20,r.right+20,r.bottom]})()")
    d.paste(0,[int(max(0,x)) for x in bar]); return round(100*sum(1 for v in d.tobytes() if v)/(w*hh),2), d.getbbox()
for w,hh in SZ:
    pg.set_viewport_size({'width':w,'height':hh}); h.go('home',3000); q=pg.evaluate("document.getElementById('quickTab').getAttribute('href').slice(1)"); seq=['home','protocols','tools',q]; line=[]
    for y in (0.35,0.6,0.8):
        h.go('home',1200); ok=[]
        for i in range(3):
            sw(int(w*.85),int(w*.35),int(hh*y),hold=f'{out}/{w}x{hh}-{i}.png' if y==0.6 else None); ok.append(R()==seq[i+1])
            if not ok[-1]: h.go(seq[i+1],1200)
        for i in (1,0):
            h.go(seq[i+1],1100); sw(int(w*.3),int(w*.85),int(hh*y)); ok.append(R()==seq[i])
        line.append(''.join('.X'[not o] for o in ok))
    # does the copy look like the page?
    mm=[]
    for i,r in ((0,'protocols'),(1,'tools'),(2,q),(2,'protocols'),(1,'home')):
        h.go(seq[i],1700); had=pg.evaluate("""r=>{const l=[...document.querySelectorAll('.swl')].find(x=>x.dataset.r===r);if(!l)return 0;document.documentElement.classList.add('swiping');const L=l.parentNode.id==='bsScreen'?[...document.querySelectorAll('#bsScreen>.bs-board')]:[document.querySelector('#top'),document.querySelector('#main')];L.forEach(x=>x.style.opacity=0);l.style.transform='none';return 1}""",r)
        if not had: mm.append((r,'none')); continue
        pg.wait_for_timeout(250); a=f'{out}/{w}c.png'; pg.screenshot(path=a); pg.evaluate("()=>{document.documentElement.classList.remove('swiping');document.querySelectorAll('#top,#main,#bsScreen>.bs-board').forEach(x=>x.style.opacity='')}"); h.go(r,1500); b=f'{out}/{w}r.png'; pg.screenshot(path=b); dd=diff(a,b,w,hh); mm.append((r,dd[0])); 
        if dd[0]>1: Image.open(a).save(f'{out}/bad-{w}x{hh}-{r}-copy.png'); Image.open(b).save(f'{out}/bad-{w}x{hh}-{r}-real.png')
    print(f'{w}x{hh}',line,mm,flush=True)

if pick!='turn': print(h.errs); h.close(); sys.exit()
def two(label,a,b,y,want):
    miss=pg.evaluate("[...document.querySelectorAll('.swl')].filter(l=>l.querySelector('.swhead,.swq')).map(l=>l.dataset.r)"); w=pg.evaluate('innerWidth'); f=f'{out}/{label}.png'.replace(' ','_'); sw(int(w*a),int(w*b),y,hold=f); print('ok  ' if R()==want and not miss else 'FAIL',label,'->',R(),'empty copies:',miss,flush=True)
P,L=(800,1280),(1280,800); q='calc-sci'
for pin in ('sci','timer','gel'):
    pg.set_viewport_size({'width':P[0],'height':P[1]}); h.go('home',800); pg.evaluate("id=>{const t=TOOLS.find(x=>x.id===id);pinTool(t,t.href)}",pin); h.go('home',1500); q=pg.evaluate("document.getElementById('quickTab').getAttribute('href').slice(1)")
    for st,nx,a,b in (('home','protocols',.85,.35),('protocols','tools',.85,.35),('protocols','home',.3,.85),('tools',q,.85,.35),('tools','protocols',.3,.85),(q,'tools',.3,.95)):
        for A,B in ((P,L),(L,P),(L,(600,800))):
            if pin!='sci' and (q not in (st,nx) or B!=L): continue
            pg.set_viewport_size({'width':A[0],'height':A[1]}); h.go(st,1100); pg.set_viewport_size({'width':B[0],'height':B[1]}); pg.wait_for_timeout(1300); two(f'{pin} {st} {A[0]}to{B[0]} to {nx}',a,b,40 if st==q else int(B[1]*.6),nx)
# at once after the turn, before anything could be prepared
pg.set_viewport_size({'width':800,'height':1280}); h.go('protocols',1200); pg.set_viewport_size({'width':1280,'height':800}); pg.wait_for_timeout(60); two('at once after turning',.85,.35,480,'tools')
# starting on the side bar, on the bar at the bottom, on a text box; with the largest text
h.go('tools',1500); sw(30,700,400); print('ok  ' if R()=='protocols' else 'FAIL','from the side bar',R()); 
h.go('home',1500); r=pg.evaluate("(()=>{const r=document.querySelector('#stNew').getBoundingClientRect();return [r.left+r.width*.8,r.top+r.height/2]})()"); sw(r[0],r[0]-430,r[1]); print('ok  ' if R()=='protocols' else 'FAIL','from a text box',R())
pg.set_viewport_size({'width':800,'height':1280}); h.go('home',1500); sw(650,200,1240); print('ok  ' if R()=='protocols' else 'FAIL','from the bottom bar',R())
for size in pg.evaluate("BSFit.SIZES.map(x=>x[0])"):
    pg.evaluate("k=>BSFit.size(k)" ,size) if pg.evaluate("BSFit.size.length") else pg.evaluate("k=>{setPref('textSize',k)}",size); pg.wait_for_timeout(700); h.go('protocols',1400); two(f'text size {size}',.85,.35,700,'tools')
print('protocols kept',pg.evaluate("Store.list('protocol').length"),'recent',pg.evaluate("pref('recentTools')"),'leftovers',pg.evaluate("localStorage.getItem('benchside.still')")); print(h.errs); h.close()
