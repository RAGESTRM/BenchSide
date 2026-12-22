from base import *
from PIL import Image
S=[]
with sync_playwright() as pw:
    for f in ('/tmp/realgel.png','/tmp/realgel_tight.png'):
        b,p=open_(pw,'/home/claude/newtools/out/benchside-gel-labeller.html',scale=1)
        p.click('text=New gel'); p.wait_for_timeout(400)
        with p.expect_file_chooser() as fc: p.click('text=Choose from library')
        fc.value.set_files(f); p.wait_for_timeout(900); p.click('[aria-label=Lanes]'); p.click('text=Find lanes in the photo'); p.wait_for_timeout(700)
        print(f, p.evaluate("(()=>{const q=gelRoot.gelTool.project();return [q.lanes.list.length,q.lanes.list.map(l=>+((l.x-q.crop.x)/q.crop.w).toFixed(3))]})()"), p.evaluate("(document.querySelector('.gl-toast')||{}).textContent"))
        p.screenshot(path='shots/r%d.png'%len(S)); S.append('shots/r%d.png'%len(S))
        if p.query_selector('text=Create lanes'): b.close(); continue
        p.click('[aria-label=Ladder]'); p.click('text=Choose a ladder'); p.click('.gl-cats button:has-text("DNA")'); p.click('text=1 kb Plus DNA Ladder >> nth=0'); p.wait_for_timeout(700)
        print(p.evaluate("(document.querySelector('.gl-toast')||{}).textContent"), p.evaluate("gelRoot.gelTool.project().ladders[0].bands.filter(b=>b.set).length"), p.evaluate("[...document.querySelectorAll('.gl-note')].map(n=>n.textContent)"))
        p.screenshot(path='shots/r%d.png'%len(S)); S.append('shots/r%d.png'%len(S)); print(p.errs); b.close()
s=Image.new('RGB',(400*len(S),844))
for i,f in enumerate(S): s.paste(Image.open(f),(400*i,0))
s.save('shots/real.png')
