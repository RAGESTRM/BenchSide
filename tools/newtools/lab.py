from base import *
from PIL import Image
S=[]
with sync_playwright() as pw:
    b,p=open_(pw,'/home/claude/newtools/out/benchside-gel-labeller.html',scale=1); G='gelRoot.gelTool'
    print([x['name'] for x in p.evaluate("GelEngine.selfTest()") if not x['pass']], p.evaluate("GelEngine.selfTest().length"))
    def shot(): p.wait_for_timeout(500); f='shots/l%d.png'%len(S); p.screenshot(path=f); S.append(f)
    p.click('text=Example gel'); p.wait_for_timeout(1200); p.click('[aria-label="Turn right 1 degrees"]'); r1=p.evaluate(f"{G}.project().photo.rot"); p.click('[aria-label="Set the turn to 0 degrees"]'); print('rot',r1,p.evaluate(f"{G}.project().photo.rot"))
    p.click('[role=switch][aria-label="Lock photo"]'); shot(); q=p.evaluate(f"{G}.project()"); m=p.evaluate(f"{G}.toScreen(180,180)"); p.mouse.move(m['x'],m['y']); p.mouse.down(); p.mouse.move(m['x']+60,m['y']+30,steps=6); p.mouse.up(); q2=p.evaluate(f"{G}.project()"); print('locked photo did not move', q['photo']==q2['photo'] and q['crop']==q2['crop'], 'slider disabled', p.evaluate("document.querySelector('[aria-label=Rotate]').disabled"))
    p.click('[aria-label=Lanes]'); p.click('text=Find lanes in the photo'); p.wait_for_timeout(400)
    for i in range(7): p.fill(f'[aria-label="Name of lane {i+1}"]',['Ladder','Control','Knockout 24 h','Knockout 48 h','Rescue','Mock transfected','Lysate'][i])
    p.click('[aria-label="Lanes"] >> nth=0') if False else None; p.keyboard.press('Escape'); shot(); p.click('[aria-label="Lanes settings"]'); shot()
    p.click('[role=switch][aria-label="Lock size and angle"]'); shot(); p.click('[aria-label="Label rotation"] button:has-text("90")'); shot()
    p.fill('[aria-label="Up, down value"]','25'); p.keyboard.press('Tab'); p.fill('[aria-label="Side to side value"]','12'); p.keyboard.press('Tab'); shot(); p.click('.gl-namehead'); p.wait_for_timeout(400)
    bx=p.evaluate(f"(()=>{{const g={G},q=g.project(),l=q.lanes.list[5];return g.toScreen(l.x+q.lanes.dx,q.crop.y-60)}})()"); p.mouse.move(bx['x'],bx['y']); p.mouse.down(); p.mouse.move(bx['x']+14,bx['y']-20,steps=5); p.mouse.up(); shot(); l=p.evaluate(f"{G}.project().lanes.list[5]"); print('dragged one', l['ox'], l['oy'])
    p.click('[aria-label=Export]'); shot(); print(p.errs); b.close()
s=Image.new('RGB',(400*len(S),844),'#888')
for i,f in enumerate(S): s.paste(Image.open(f),(400*i,0))
s.save('shots/lab.png')
