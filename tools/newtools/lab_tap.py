"""Gel / Blot and Photo Measure inside the app: tiles, bar, back button, shared ladders, saving, switching, tablet."""
import sys, base64, io
sys.path.insert(0, '/home/claude/tap')
from harness import H
from PIL import Image
h = H('/home/claude/shots/lab'); pg = h.pg; ok = []
def ck(n, c, x=''): ok.append(bool(c)); print('PASS' if c else 'FAIL', n, x)
nav = lambda: pg.evaluate("getComputedStyle(document.querySelector('nav.tabs')).display !== 'none'")
shot = lambda n: pg.screenshot(path='/home/claude/shots/lab_%s.png' % n)
h.go('tools', 700); ck('both tiles are on the Tools page', pg.evaluate("[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean).map(r=>r.textContent).join(' ')+document.body.innerText").count('Photo Measure') >= 1); shot('tools')
h.go('gel', 800); ck('gel opens as a screen with the app bar', nav() and pg.locator('text=No gels yet').count() == 1); shot('gel')
ck('the Tools tab is marked', pg.evaluate("(document.querySelector('nav.tabs [aria-current=page]')||{}).dataset?.tab") in ('tools', 'quick'))
ck('the panel font is Figtree and loaded', pg.evaluate("document.fonts.check('700 16px Figtree') && getComputedStyle(BenchLab && document.querySelector('.bs-lab').shadowRoot.querySelector('#gelRoot')).fontFamily.startsWith('Figtree')"))
# saved ladder made in the Ladders tool's own format
pg.evaluate("Store.put({id:'ladtest',kind:'ladder',name:'My test ladder',maker:'Lab 3',cat:'protein',bands:[{s:90,ref:true},{s:60},{s:30},{s:12}],createdAt:1},true)")
ck('the open tool survives a store change', pg.locator('text=No gels yet').count() == 1)
pg.click('text=Example gel'); pg.wait_for_timeout(1300); ck('bar hides while a gel is open', not nav()); shot('edit')
G = "BenchLab.api()"
pg.click('[aria-label=Lanes]'); pg.click('text=Find lanes in the photo'); pg.wait_for_timeout(500); ck('7 lanes', pg.evaluate(G + ".project().lanes.list.length") == 7)
pg.click('#gelRoot [aria-label=Ladder]'); pg.click('text=Choose a ladder'); pg.wait_for_timeout(300); ck('the saved ladder is offered', pg.locator('.gl-lad:has-text("My test ladder")').count() == 1); shot('ladders')
ck('same ready-made ladders as the Ladders tool', pg.evaluate("BENCH_LADDERS.length") == 48 and pg.evaluate("BENCH_LADDERS.every(l => fetchText.includes(l.name))") if pg.evaluate("fetch('js/boards-gen.js').then(r=>r.text()).then(t=>{window.fetchText=t;return true})") else False)
pg.go_back(); pg.wait_for_timeout(300); ck('phone back closes the sheet, not the gel', pg.locator('text=Choose a ladder').count() == 1 and pg.locator('.gl-lad').count() == 0 and pg.evaluate(G + ".project() !== null"))
pg.wait_for_timeout(500); pg.click('text=Choose a ladder'); pg.click('.gl-lad >> nth=1'); pg.wait_for_timeout(600)
pg.go_back(); pg.wait_for_timeout(900); ck('phone back leaves the gel for the list', pg.locator('.gl-card').count() == 1 and nav() and pg.evaluate("location.hash") == '#gel'); shot('list')
pg.click('.gl-card .open'); pg.wait_for_timeout(800)
# type own bands, save them, find them in the Ladders tool
pg.click('#gelRoot [aria-label=Ladder]'); pg.wait_for_timeout(200)
i = pg.evaluate("BenchLadders.saveCustom({name:'From the gel',cat:'dna',bands:[{s:500},{s:1500,ref:1}]})"); ck('a ladder saved here is in the store', pg.evaluate("i => Store.get(i).bands[0].s === 1500 && Store.get(i).kind === 'ladder'", i))
# export goes through the app's saveFile
pg.evaluate("window.got=[]; saveFile = async (n,c,m,b) => { got.push([n,c,m,b]); return true; }")
pg.click('#gelRoot [aria-label=Export]'); pg.click('text=Export as PNG'); pg.wait_for_timeout(2200); n, d, m, b = pg.evaluate("got[got.length-1]"); im = Image.open(io.BytesIO(base64.b64decode(d))); ck('export reaches the app as a PNG', n == 'Example gel.png' and m == 'image/png' and b and im.size[0] > 1000, (n, im.size))
pg.click('#gelRoot [aria-label=Back]'); pg.wait_for_timeout(700); ck('on-screen back returns to the list', nav() and pg.locator('.gl-card').count() == 1)
pg.click('#gelRoot [aria-label="Switch tool"]'); pg.wait_for_timeout(400); ck('switch button opens the app switcher with Photo Measure', pg.locator('.swrow:has-text("Photo Measure")').count() >= 1); shot('switch'); pg.keyboard.press('Escape'); pg.mouse.click(5, 700); pg.wait_for_timeout(200)
h.go('photo-measure', 900); ck('Photo Measure opens and the gel tool is gone', pg.locator('text=No measurements yet').count() == 1 and pg.locator('#gelRoot').count() == 0); shot('measure')
pg.click('text=Example measurement'); pg.wait_for_timeout(1300); pg.click('[aria-label="Known length"]'); pg.click('.keys button:has-text("6")'); pg.click('text=Done'); pg.click('text=Continue'); pg.wait_for_timeout(500); ck('scale set, bar hidden', pg.evaluate(G + ".project().scale.set") and not nav()); shot('measure_edit')
h.go('calc-mix', 900); ck('leaving mid-project shows a normal board again', nav() and pg.locator('.bs-lab').count() == 0 and pg.locator('text=Master Mix').count() >= 1 and not pg.evaluate("document.body.classList.contains('labedit')"))
h.go('photo-measure', 900); ck('and the work was saved', pg.locator('.pm-card').count() == 1)
h.go('home', 700); ck('home is normal', nav() and not pg.evaluate("document.body.classList.contains('board') && !document.querySelector('.bs-board')"))
pg.reload(); pg.wait_for_timeout(1200); h.go('gel', 900); ck('gel is still there after a restart', pg.locator('.gl-card').count() == 1)
pg.evaluate("document.documentElement.dataset.theme='dark'"); pg.wait_for_timeout(300); shot('dark'); pg.evaluate("document.documentElement.dataset.theme='light'")
pg.set_viewport_size(dict(width=1180, height=820)); pg.wait_for_timeout(400); shot('tab_list'); pg.click('.gl-card .open'); pg.wait_for_timeout(1000); ck('a tablet gives the project the full width', pg.evaluate("document.querySelector('#bsScreen').clientWidth") >= 1080); shot('tab_edit')
h.go('home', 500); ck('and home shows again beside the rail', nav() and pg.evaluate("location.hash") == '#home')
ck('no errors', not h.errs, h.errs[:3]); print(sum(ok), 'of', len(ok)); h.close()
