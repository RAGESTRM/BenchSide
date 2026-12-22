from base import *
from PIL import Image
import sys
OUT='/home/claude/newtools/out/'; W=int(sys.argv[1]) if len(sys.argv)>1 else 390; Hh=int(sys.argv[2]) if len(sys.argv)>2 else 844; dark='dark' in sys.argv; tag='%d%s'%(W,'d' if dark else '')
def sheet(name, shots, per=5):
    ims=[Image.open(s) for s in shots]; w,h=ims[0].size; rows=(len(ims)+per-1)//per
    s=Image.new('RGB',((w+10)*per,(h+10)*rows),'#888')
    for i,m in enumerate(ims): s.paste(m,((i%per)*(w+10),(i//per)*(h+10)))
    s.save('shots/%s_%s.png'%(name,tag))
with sync_playwright() as pw:
    for t in ('gel','measure'):
        S=[]
        b,p=open_(pw,OUT+{'gel':'benchside-gel-labeller.html','measure':'benchside-photo-measure.html'}[t],W,Hh,dark,1)
        def shot(): f='shots/_%s%02d.png'%(t,len(S)); p.wait_for_timeout(450); p.screenshot(path=f); S.append(f)
        E='GelEngine' if t=='gel' else 'MeasureEngine'; r=p.evaluate(E+'.selfTest()'); print(t,'selftest',len(r),'failed',[x['name'] for x in r if not x['pass']])
        shot(); p.click('[aria-label="More options"]'); shot(); p.click('text=Tool guide'); shot(); p.click('[role=dialog] [aria-label=Close]')
        p.click('text=Example gel' if t=='gel' else 'text=Example measurement'); p.wait_for_timeout(1300); shot()
        if t=='gel':
            p.click('[aria-label=Lanes]'); shot(); p.click('text=Find lanes in the photo'); p.wait_for_timeout(500); shot()
            print('lanes',p.evaluate("gelRoot.gelTool.project().lanes.list.length"))
            p.click('[aria-label=Ladder]'); shot(); p.click('text=Choose a ladder'); shot(); p.click('text=PageRuler Prestained'); p.wait_for_timeout(500); shot()
            print('set',p.evaluate("gelRoot.gelTool.project().ladders[0].bands.map(b=>b.set)"))
            p.click('text=Measure a band'); q=p.evaluate("(()=>{const g=gelRoot.gelTool,p=g.project(),l=p.lanes.list[3];return g.toScreen(l.x,p.lanes.top+ (p.lanes.bottom-p.lanes.top)*.45)})()"); p.mouse.click(q['x'],q['y']); shot()
            p.click('[aria-label=Highlight]'); p.click('[aria-label=Box]'); q=p.evaluate("(()=>{const g=gelRoot.gelTool,p=g.project(),l=p.lanes.list[2];return g.toScreen(l.x,p.crop.y+80)})()"); p.mouse.click(q['x'],q['y']); shot()
            p.click('[aria-label=Export]'); shot()
        else:
            p.click('[aria-label="Known length"]'); p.wait_for_timeout(200); p.click('.keys button:has-text("5")'); shot(); p.click('text=Done'); p.click('text=Continue'); p.wait_for_timeout(500); shot()
            print('corner',p.evaluate("measureRoot.measureTool.project().bar.corner"))
            p.click('[aria-label=Rectangle]'); p.click('text=Add measurement'); shot(); p.click('[aria-label="Colour region"]'); q=p.evaluate("measureRoot.measureTool.toScreen(440,330)"); p.mouse.click(q['x'],q['y']); p.wait_for_timeout(900); shot()
            for n in ('Scale','Crop','Background'): p.click('.pm-foot button:has-text("%s")'%n); shot()
            p.click('.pm-float .main'); shot(); p.click('[role=dialog] [aria-label=Close]')
        p.click('[aria-label=Back]'); p.wait_for_timeout(700); shot(); p.click('[aria-label^="Options for"]'); shot(); p.click('text=Move to…'); p.wait_for_timeout(300); p.click('text=New folder'); shot()
        p.fill('[aria-label="Folder name"]','Westerns'); p.click('text=Create folder'); p.wait_for_timeout(700); shot()
        print(t,'errors',p.errs); sheet('w_'+t,S,6); b.close()
