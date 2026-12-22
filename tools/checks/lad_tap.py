import sys; sys.path.insert(0, '/home/claude/tap')
from harness import H
h = H('/home/claude/shots/b4/ld')
h.go('#lib-ladder', 900); T = h.text(); h.check('ladders board opens', 'New ladder' in T and 'GeneRuler 1 kb DNA' in T, T[:300]); h.shot('list')
h.check('DNA tab count', 'DNA · 19' in T, T[:200])
h.click('~Protein'); T = h.text(); h.check('protein tab lists NEB blue', 'Blue Prestained' in T and 'PageRuler Plus' in T, T[:400])
h.click('~RNA'); T = h.text(); h.check('RNA tab', 'RiboRuler' in T and 'ssRNA' in T, T[:300])
h.click('~DNA')
# search
h.setval('Search ladders', '500'); T = h.text(); h.check('search by band size 500', 'GeneRuler 1 kb DNA' in T and 'RiboRuler' in T, T[:300])
h.setval('Search ladders', '1 kb'); T = h.text(); h.check('search 1 kb finds 1000 bp ladders', 'Lambda' not in T and '1 kb' in T, T[:300])
h.setval('Search ladders', 'zzzz'); h.check('no match msg', 'No ladder matches' in h.text())
h.setval('Search ladders', 'pageruler'); T = h.text(); h.check('search maker/name', 'PageRuler Prestained' in T, T[:200])
h.click('Clear the search'); 
# open NEB 50 bp
h.click('50 bp DNA Ladder*'); T = h.text(); h.check('detail opens', 'Size a band from your gel' in T and 'N3236' in T and '17 bands' in T, T[:300]); h.shot('detail')
h.check('has sketch disclaimer', 'A sketch, not a real gel' in T)
h.click('1,350 bp*'); h.shot('sel')
# enter distances for three bands via pad
h.click('Distance run by the 1,350 bp band*'); h.pad('10'); h.click('Done')
h.click('Distance run by the 500 bp band*'); h.pad('30'); h.click('Done')
h.click('Distance run by the 100 bp band*'); h.pad('50'); h.click('Done')
T = h.text(); h.check('fit message shows R2', 'Fitted from 3 bands' in T and 'R²' in T, T[T.find('Fitted')-50:T.find('Fitted')+120] if 'Fitted' in T else T[-600:])
h.click('Add an unknown band'); h.click('Distance run by unknown band 1*'); h.pad('30'); h.click('Done')
T = h.text(); print(T[T.find('Unknown bands'):T.find('Unknown bands')+200]); h.check('unknown at 30 matches numpy 407', '407 bp' in T[T.find('Unknown bands'):T.find('Unknown bands')+200], '')
h.shot('sized')
# expected: log-linear through (10,1350),(30,500),(50,100)
import numpy as np
d=np.array([10,30,50]);y=np.log10([1350,500,100]);b,a=np.polyfit(d,y,1);print('expect @30', 10**(a+b*30), 'r2', np.corrcoef(d,y)[0,1]**2)
# negative-slope warning: swapped
# out of range
h.click('Add an unknown band'); h.click('Distance run by unknown band 2*'); h.pad('80'); h.click('Done'); T=h.text(); h.check('extrapolation warned', 'Outside the ladder' in T, T[-500:])
# persistence
h.go('#lib-codon', 500); h.go('#lib-ladder', 800); T = h.text(); h.check('re-enters on the list', 'New ladder' in T, T[:100])
h.click('50 bp DNA Ladder*'); T = h.text(); h.check('measurements persisted', 'Fitted from 3 bands' in T and 'Band 1' in T, T[-500:])
# menu: copy bands
h.click('Back'); T = h.text(); h.check('back to list', 'New ladder' in T, T[:150])
# custom ladder
h.click('New ladder'); T = h.text(); h.check('editor opens', 'Band sizes' in T, T[-300:])
h.click('Save ladder'); T = h.text(); h.check('empty name rejected', 'Give the ladder a name' in T)
h.setval('Ladder name', 'Lab 2 kb ladder'); h.click('Save ladder'); T = h.text(); h.check('<2 sizes rejected', 'at least two band sizes' in T)
h.setval('Band sizes', '3000, 2000 1000\n500 500'); T = h.text(); h.check('chips deduped, 4 chips', all(x in T for x in ['3,000','2,000','1,000','500']) and '1,000,500' not in T, T[-400:]); h.shot('editor')
h.click('500 bp. Tap to mark*'); T = h.text(); h.check('mark ref', '500 ★' in T, T[-300:])
h.click('Save ladder'); h.pg.wait_for_timeout(500); T = h.text(); h.check('custom ladder detail', 'Lab 2 kb ladder' in T and '4 bands' in T, T[:300]); h.shot('custom')
h.check('ref tag shown', 'Bright reference band' in T)
# list shows it
h.click('Back'); T = h.text(); h.check('custom listed in DNA', 'Lab 2 kb ladder' in T, T[:400])
# persist after reload
h.pg.reload(); h.pg.wait_for_timeout(1200); T = h.text(); h.check('custom survives reload', 'Lab 2 kb ladder' in T, T[:300])
# edit + delete via menu
h.click('Lab 2 kb ladder*'); h.click('More options'); T = h.text(); print(T[-400:])
h.click('Edit this ladder'); h.setval('Ladder name', 'Lab ladder renamed'); h.click('Save changes'); T = h.text(); h.check('rename works', 'Lab ladder renamed' in T)
h.click('More options'); h.click('Delete this ladder'); h.click('Delete'); h.pg.wait_for_timeout(500); T = h.text(); h.check('deleted', 'Lab ladder renamed' not in T and 'New ladder' in T, T[:300])
# audits
for name, act in [('list', lambda: None)]:
    pass
h.click('50 bp DNA Ladder*')
bad = h.pg.evaluate("""() => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const o=[]; r.querySelectorAll('button, input').forEach(b=>{const q=b.getBoundingClientRect(); if(!q.width||!q.height) return; if(q.width<44||q.height<44) o.push([(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,28), Math.round(q.width), Math.round(q.height)])}); return o }""")
h.check('44px targets: detail', not bad, bad[:8])
ov = h.pg.evaluate("""() => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const m=r.querySelector('main'); return [m.scrollWidth, m.clientWidth] }"""); h.check('no sideways scroll', ov[0] <= ov[1], ov)
h.click('Back')
bad = h.pg.evaluate("""() => { const r=[...document.querySelectorAll('*')].map(e=>e.shadowRoot).filter(Boolean)[0]; const o=[]; r.querySelectorAll('button, input').forEach(b=>{const q=b.getBoundingClientRect(); if(!q.width||!q.height) return; if(q.width<44||q.height<44) o.push([(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,28), Math.round(q.width), Math.round(q.height)])}); return o }""")
h.check('44px targets: list', not bad, bad[:8])
h.pg.evaluate("document.documentElement.setAttribute('data-theme','dark')"); h.pg.wait_for_timeout(500); h.shot('dark'); h.click('50 bp DNA Ladder*'); h.shot('darkd')
print('errs', h.errs); h.close()
