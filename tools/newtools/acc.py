import http.server, threading, functools, base64, math, io
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/claude/newtools/preview')); threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/index.html'%srv.server_address[1]; res=[]
def ck(n,c,x=''): res.append(bool(c)); print('PASS' if c else 'FAIL',n,x)
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport=dict(width=390,height=844),device_scale_factor=2,has_touch=True); p=c.new_page(); errs=[]
    p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:m.type=='error' and errs.append(m.text))
    p.goto(U); p.wait_for_timeout(500); p.screenshot(path='shots/p0.png')
    p.evaluate("""()=>{window.saved=[];const f=BenchHost.share;BenchHost.share=async(b,n)=>{const r=new FileReader();const u=await new Promise(o=>{r.onload=()=>o(r.result);r.readAsDataURL(b)});saved.push([n,u]);return 'shown'}}""")
    M='measureRoot.measureTool'; G='gelRoot.gelTool'
    def drag(a,z,steps=12):
        p.mouse.move(*a); p.mouse.down(); p.mouse.move((a[0]+z[0])/2,(a[1]+z[1])/2,steps=steps); p.mouse.move(*z,steps=steps); p.wait_for_timeout(60); p.mouse.up(); p.wait_for_timeout(120)
    # ---- measure: example ruler is exactly 100 px per cm, marks from x=100
    p.click('[data-open=measure]'); p.wait_for_timeout(500); p.screenshot(path='shots/p1.png'); p.click('text=Example measurement'); p.wait_for_timeout(1300)
    ck('bottom bar hides in the editor', p.evaluate("bar.hidden"))
    def hold(ax,ay,bx,by): # drag a handle so its measured point lands on the photo pixel (bx,by)
        s=p.evaluate(f"{M}.toScreen({ax},{ay})"); t=p.evaluate(f"{M}.toScreen({bx},{by})"); drag((s['x'],s['y']),(t['x'],t['y']))
    L=p.evaluate(f"{M}.project().scale.line"); hold(L['x1'],L['y1'],100,1372); L=p.evaluate(f"{M}.project().scale.line"); hold(L['x2'],L['y2'],1100,1372)
    p.click('[aria-label="Known length"]'); p.click('.keys button:has-text("1")'); p.click('.keys button:has-text("0")'); p.click('text=Done'); p.click('text=Continue'); p.wait_for_timeout(500)
    u=p.evaluate(f"{M}.project().scale.upp"); ck('scale within 0.5 % of 0.01 cm per px', abs(u/0.01-1)<0.005, u)
    ck('nothing measured gives an empty table', p.evaluate(f"MeasureEngine.csv({M}.project()).trim().split('\\n').length")==1)
    s=p.evaluate(f"{M}.project().shapes[0]"); hold(s['x1'],s['y1'],600,400); s=p.evaluate(f"{M}.project().shapes[0]"); hold(s['x2'],s['y2'],604,1260)
    v=p.evaluate(f"MeasureEngine.values({M}.project(),{M}.project().shapes[0]).length"); ck('stem + root line reads 8.60 cm', abs(v-8.6)<0.06, v)
    ck('now it is in the table', p.evaluate(f"MeasureEngine.csv({M}.project()).trim().split('\\n').length")==2)
    p.click('text=How exact is this?'); p.wait_for_timeout(200); p.screenshot(path='shots/p2.png'); p.keyboard.press('Escape')
    p.click('[aria-label="Rectangle"]'); p.wait_for_timeout(200); s=p.evaluate(f"{M}.project().shapes[1]"); hold(s['x'],s['y'],200,300); s=p.evaluate(f"{M}.project().shapes[1]"); hold(s['x']+s['w'],s['y']+s['h'],1000,900)
    v=p.evaluate(f"MeasureEngine.values({M}.project(),{M}.project().shapes[1]).area"); ck('rectangle 8 x 6 cm reads 48 cm2', abs(v-48)<0.5, v)
    p.click('[aria-label="Freehand"]'); p.wait_for_timeout(200); pts=[p.evaluate(f"{M}.toScreen({600+300*math.cos(a)},{700+300*math.sin(a)})") for a in [i/60*2*math.pi for i in range(60)]]
    p.mouse.move(pts[0]['x'],pts[0]['y']); p.mouse.down(); [p.mouse.move(q['x'],q['y']) for q in pts[1:]]; p.mouse.up(); p.wait_for_timeout(200)
    v=p.evaluate(f"MeasureEngine.values({M}.project(),{M}.project().shapes[2]).area"); ck('freehand circle r=3 cm reads 28.3 cm2 within 2 %', abs(v/(math.pi*9)-1)<0.02, v)
    p.click('.pm-foot button:has-text("Crop")'); p.wait_for_timeout(300); u0=p.evaluate(f"{M}.project().scale.upp"); a=p.evaluate(f"{M}.toScreen({1200*.95},{1600*.95})"); z=p.evaluate(f"{M}.toScreen(1100,1330)"); drag((a['x'],a['y']),(z['x'],z['y'])); p.click('text=Apply'); p.wait_for_timeout(700)
    ck('crop applied, scale unchanged', p.evaluate(f"{M}.project().crop!==null") and p.evaluate(f"{M}.project().scale.upp")==u0, p.evaluate(f"{M}.project().crop"))
    ck('the scale bar shrinks to fit the crop', p.evaluate(f"MeasureEngine.barGeometry({M}.project(),MeasureEngine.exportUnit({M}.project())).fits"), p.evaluate(f"{M}.project().bar"))
    p.click('.pm-foot button:has-text("Background")'); p.wait_for_timeout(700); q=p.evaluate(f"{M}.toScreen(150,150)"); p.mouse.click(q['x'],q['y']); p.wait_for_timeout(500); p.click('.pm-body button:has-text("Remove")'); p.wait_for_timeout(1500); p.screenshot(path='shots/p3.png')
    p.click('[aria-label="Export image"]'); p.wait_for_timeout(300); p.click('text=Save picture'); p.wait_for_timeout(2500)
    n,d=p.evaluate("saved[0]"); im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))); cr=p.evaluate(f"{M}.project().crop"); ck('export is the crop at the photo size', im.size==(cr['w'],cr['h']), (n,im.size)); ck('removed background is see-through', im.convert('RGBA').getpixel((20,im.size[1]-20))[3]==0); im.save('shots/out_measure.png')
    n0=p.evaluate(f"{M}.project().cuts.length"); p.click('[aria-label=Undo]'); p.wait_for_timeout(900); ck('undo brings the background back', p.evaluate(f"{M}.project().cuts.length")==0 and n0==1)
    # ---- gel through the switch button
    p.click('#measureRoot [aria-label="Switch tool"]'); p.wait_for_timeout(600); ck('switch button opens the gel tool', p.evaluate("!gelRoot.hidden&&measureRoot.hidden&&!bar.hidden")); p.screenshot(path='shots/p4.png')
    p.click('text=Example gel'); p.wait_for_timeout(1300); p.click('#gelRoot [aria-label=Lanes]'); p.click('text=Find lanes in the photo'); p.wait_for_timeout(500)
    true=[130+i*(1200-260)/6 for i in range(7)]; xs=p.evaluate(f"(()=>{{const q={G}.project();return q.lanes.list.map(l=>GelEngine.toPhoto(q.photo,q.image,l.x,q.lanes.top).x)}})()"); ck('found lanes sit within 6 px of the drawn ones', len(xs)==7 and all(abs(a-b)<6 for a,b in zip(xs,true)), [round(a-b,1) for a,b in zip(xs,true)])
    p.click('#gelRoot [aria-label=Ladder]'); p.click('text=Choose a ladder'); p.fill('[aria-label="Search ladders"]','26616'); p.wait_for_timeout(200); p.click('.gl-lad'); p.wait_for_timeout(700)
    e=p.evaluate(f"(()=>{{const q={G}.project(),l=q.ladders[0],s=GelEngine.exampleSpec(l.bands.map(b=>b.s));return l.bands.map((b,i)=>GelEngine.toPhoto(q.photo,q.image,q.lanes.list[0].x,b.y).y-s.lanes[0].bands[i].y)}})()"); ck('markers within 2 px of the true bands', max(map(abs,e))<2, round(max(map(abs,e)),2))
    ck('an automatic fit asks for a check', p.locator('text=Check the ladder before you use the sizes.').count()==1); p.locator('text=The markers are right').scroll_into_view_if_needed(); p.wait_for_timeout(200); p.screenshot(path='shots/p5.png'); p.click('text=The markers are right'); p.wait_for_timeout(200); ck('and accepts it', p.locator('text=Check the ladder before you use the sizes.').count()==0)
    tr=p.evaluate("(()=>{const s=GelEngine.exampleSpec([180,130,100,70,55,40,35,25,15,10]);const b=s.lanes[3].bands[0];return [b.s,s.lanes[3].x,b.y]})()"); 
    p.click('text=Measure a band'); q=p.evaluate(f"(()=>{{const g={G},r=g.project(),a=GelEngine.toPage(r.photo,r.image,{tr[1]},{tr[2]});return g.toScreen(a.x,a.y)}})()"); p.mouse.click(q['x'],q['y']); p.wait_for_timeout(300); t=p.inner_text('.gl-meas b'); ck('band of %.1f kDa is read within 3 %%'%tr[0], abs(float(t.strip('~ kDa'))/tr[0]-1)<.03, t)
    p.click('#gelRoot [aria-label=Highlight]'); p.click('#gelRoot [aria-label="Edge arrow"]'); q=p.evaluate(f"(()=>{{const g={G},r=g.project();return g.toScreen(r.crop.x+r.crop.w-3,r.crop.y+90)}})()"); p.mouse.click(q['x'],q['y']); p.wait_for_timeout(200)
    p.click('#gelRoot [aria-label=Export]'); p.wait_for_timeout(300); p.click('text=Export as PNG'); p.wait_for_timeout(2500); n,d=p.evaluate("saved[1]"); im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))); z=p.evaluate(f"GelEngine.exportSize({G}.project(),1)"); ck('gel PNG has the promised size', im.size==(z['w'],z['h']), im.size); im.save('shots/out_gel.png')
    # rotate after the ladder: markers must be looked for again
    p.click('#gelRoot [aria-label=Image]'); p.wait_for_timeout(200); p.click('[aria-label="Turn right 1 degrees"]'); p.click('#gelRoot [aria-label=Ladder]'); p.wait_for_timeout(500); ck('turning the photo re-opens the ladder check', p.evaluate(f"{G}.project().ladders[0].auto||!{G}.project().ladders[0].bands.some(b=>b.set)"))
    p.wait_for_timeout(600); p.reload(); p.wait_for_timeout(500); p.click('[data-open=gel]'); p.wait_for_timeout(600); ck('gel is still there after a reload', p.locator('text=Example gel').count()>=1 and p.locator('.gl-card').count()==1); p.screenshot(path='shots/p6.png'); p.click('.gl-card .open'); p.wait_for_timeout(900); ck('and reopens with 7 lanes', p.evaluate(f"{G}.project().lanes.list.length")==7)
    # trash
    p.click('#gelRoot [aria-label=Back]'); p.wait_for_timeout(600); p.click('[aria-label^="Options for"]'); p.click('#gelRoot [role=menu] >> text=Delete'); p.wait_for_timeout(500); p.click('[aria-label^="Trash"]'); p.wait_for_timeout(400); p.screenshot(path='shots/p7.png'); p.click('[aria-label^="Restore"]'); p.wait_for_timeout(500); p.click('[role=dialog] [aria-label=Close]'); p.wait_for_timeout(300); ck('trash and restore', p.locator('.gl-card').count()==1)
    ck('no console errors', not errs, errs[:3]); print(sum(res),'of',len(res)); b.close()
