import re
src=open('/home/claude/design/project/CellCount.dc.html').read()
L=src.split('\n')
def lines(a,b): return '\n'.join(L[a-1:b])
def find(s): return next(i+1 for i,l in enumerate(L) if s in l)
P='/home/claude/tools/parts/'
iCount=find('<!-- ===================== COUNT PAGE'); iNav=find('<nav aria-label="Sections"'); iFocus=find('<!-- ===================== FOCUS MODE'); iPop=find('<!-- ===================== POPUPS')
iNew=find('<sc-if value="{{isNewSheet}}"'); iRen=find('<sc-if value="{{isRenameSheet}}"'); iScript=find('<script type="text/x-dc"'); iCls=find('class Component extends DCLogic'); iEnd=len(L)
head=lines(1,iCount-1); nav=lines(iNav,iFocus-1); popups=lines(iPop,iNew-1); rest_sheets=lines(iRen,iScript-1)
def tw(h): return h.replace('#E5F1E9','#F6E3EC').replace('#3E9B5C','#C24A84').replace('#2C7547','#8A2F5B').replace('#CFE3D5','#F2C7D8')
head=tw(head).replace('<title>Cell Counter</title>','<title>Blood Cell Counter</title>')
a='<path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/></svg>\n        <span style="font-weight:700;font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Cell Counter</span>'
assert a in head
head=head.replace(a,'<path d="M12 3c3 4.5 6 8 6 11.5a6 6 0 0 1-12 0C6 11 9 7.5 12 3z"/></svg>\n        <span style="font-weight:700;font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Blood Cell Counter</span>')
head=head.replace('>New count</button>','>New sample</button>').replace('Example count<span','Example sample<span')
head=head.replace('Count cells on a hemocytometer square by square. BenchSide works out the concentration for you.','Tally cells by type on a smear: a 100-cell differential, RBC / WBC / platelets, or your own counters.')
head=re.sub(r'<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true">.*?</svg>',
 '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="14" y="18" width="122" height="74" rx="14" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><rect x="24" y="28" width="30" height="24" rx="7" fill="#DCCDF0" stroke="#16201C" stroke-width="2"/><rect x="60" y="28" width="30" height="24" rx="7" fill="#E3F0A6" stroke="#16201C" stroke-width="2"/><rect x="96" y="28" width="30" height="24" rx="7" fill="#BFE3F0" stroke="#16201C" stroke-width="2"/><rect x="24" y="58" width="30" height="24" rx="7" fill="#F6D3BE" stroke="#16201C" stroke-width="2"/><rect x="60" y="58" width="30" height="24" rx="7" fill="#F6C2C6" stroke="#16201C" stroke-width="2"/><rect x="96" y="58" width="30" height="24" rx="7" fill="#F2C7D8" stroke="#16201C" stroke-width="2"/></svg>', head, flags=re.S)
head=head.replace('<span style="aspect-ratio:1;border-radius:4px;background:{{m.bg}};border:1.5px solid {{m.line}}"></span>','<span style="aspect-ratio:1.2;border-radius:5px;background:{{m.bg}};border:1.5px solid {{m.line}}"></span>')
head=head.replace('@keyframes focusIn','@keyframes flashA{from{opacity:1}to{opacity:0}}\n@keyframes flashB{from{opacity:1}to{opacity:0}}\n@keyframes focusIn')
nav=tw(nav); popups=tw(popups)
rest_sheets=tw(rest_sheets).replace('Deleted counts stay here','Deleted samples stay here').replace('Deleted counts show up','Deleted samples show up')
g='<b>Count cells on a hemocytometer, square by square.</b> Pick the cell size, tap each cell you see (or type the counts), set your dilution, and BenchSide gives the concentration, the total in your sample and notes on count quality.'
assert g in rest_sheets
rest_sheets=rest_sheets.replace(g,'<b>Tally cells by type, one tap per cell.</b> Pick a counter set (Diff, Basic or Custom), tap the tile for each cell you see, and BenchSide keeps the total, the percentages and, for a differential, stops at 100.')
page=open(P+'blood_page.html').read(); focus=open(P+'blood_focus.html').read(); newsheet=open(P+'blood_newsheet.html').read()
focus=focus.replace('display:grid;grid-template-columns:repeat({{fcols}},minmax(0,1fr));gap:3px;padding:3px','display:grid;grid-template-columns:repeat({{fcols}},minmax(0,1fr));grid-auto-rows:1fr;gap:3px;padding:62px 3px 3px')
markup=head+'\n\n'+page+'\n\n'+nav+'\n\n'+focus+'\n\n'+popups+'\n'+newsheet+'\n'+rest_sheets
cls=lines(iCls,iEnd)
def R(a,b):
    global cls
    assert a in cls, a[:90]; cls=cls.replace(a,b)
R("const items = APP() ? APP().list('cellcount') : [];","const items = APP() ? APP().list('bloodcount') : [];")
R("mode: 'tap', side: 'live', choosing: false, setupOpen: true, advOpen: false, notesOpen: false, unitPop: false, dilPop: false, gearPop: false, toast: null, last: null, lastGen: 0,","hist: [], toast: null, last: null, lastGen: 0, draft: [], limOn: true, limTxt: '100', newPreset: 'diff',")
R("newName: '', newType: 'large',","newName: '',")
cls=re.sub(r"  counts\(it\).*?\n  renderVals\(\) \{", "  renderVals() {", cls, flags=re.S)
R("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };","v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Sample ' + (s.items.length + s.trash.length + 1), newPreset: 'diff', draft: mkCounters('diff'), limOn: true, limTxt: '100' }); };")
R("'Tap counts to select them'","'Tap samples to select them'")
R("(ids.length === 1 ? 'this count' : ids.length + ' counts')","(ids.length === 1 ? 'this sample' : ids.length + ' samples')")
R("sub: n + (n === 1 ? ' count' : ' counts'), aria: 'Folder ' + f.name + ', ' + n + ' counts'","sub: n + (n === 1 ? ' sample' : ' samples'), aria: 'Folder ' + f.name + ', ' + n + ' samples'")
R("'No counts yet';","'No samples yet';")
old_items=re.search(r"    v\.items = list\.map\(\(x, k\) => \{.*?\n    \}\);\n", cls, flags=re.S).group(0)
cls=cls.replace(old_items,'''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], tot = x.counters.filter(c => !c.excl).reduce((a, c) => a + c.n, 0), nc = x.counters.length, cols = nc <= 4 ? 2 : nc <= 9 ? 3 : 4;
      return { name: x.name, sub: (PRESETS[x.preset] ? PRESETS[x.preset].label : 'Custom') + ' · ' + (tot ? tot + (x.limit ? ' / ' + x.limit : '') + ' cells' : 'not counted yet'), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 96 : 64, cols,
        bg: on ? '#F6E3EC' : '#FFFFFF', border: on ? '#C24A84' : '#16201C',
        mini: x.counters.map(c => ({ bg: COLS[c.col % COLS.length][0], line: '#16201C' })),
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#C24A84' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, focus: false, hist: [], last: null }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''')
R("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');","this.go('count', { items: [e].concat(s.items), cur: e.id, hist: [] }); this.say('Example sample added');")
R("d.id = nid('c');","d.id = nid('b');")
R("this.ask('Delete this count?', '“' + x.name","this.ask('Delete this sample?', '“' + x.name")
old_k=re.search(r"      menu = isCount \? \[.*?\n      \] : \[", cls, flags=re.S).group(0)
cls=cls.replace(old_k,'''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Edit counters', icon: IC.tune, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'edit', draft: it.counters.map(c => Object.assign({}, c)), limOn: it.limit > 0, limTxt: String(it.limit || 100) }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Reset counters', icon: IC.reset, color: '#16201C', go: () => this.ask('Reset all counters?', 'Every counter in this sample goes back to 0.', 'Reset all', () => { this.edit(m => { m.counters.forEach(c => { c.n = 0; }); }, { hist: [], last: null }); hap(20); this.say('Counters reset'); }) },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this sample?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''')
R("'The folder goes away. The counts inside move back to Home.'","'The folder goes away. The samples inside move back to Home.'")
R("v.sheetTitle = { new: 'New count', rename: 'Rename count',","v.sheetTitle = { new: 'New sample', edit: 'Edit counters', rename: 'Rename sample',")
R("guide: 'Cell counter guide' }[sh] || '';","guide: 'Blood cell counter guide' }[sh] || '';")
R("v.sheetMax = sh === 'guide' ? 700 : 620;","v.sheetMax = sh === 'guide' || sh === 'new' || sh === 'edit' ? 760 : 620;")
R("v.isNewSheet = sh === 'new';","v.isNewSheet = sh === 'new' || sh === 'edit';")
cls=re.sub(r"    v\.newTypes = .*?\n","",cls); cls=re.sub(r"    v\.createNew = .*?\n","",cls)
R("'Moved to trash' : gone.length + ' counts moved to trash'","'Moved to trash' : gone.length + ' samples moved to trash'")
R("'All ' + s.trash.length + ' deleted counts will","'All ' + s.trash.length + ' deleted samples will")
R("bg: i === 2 ? '#E5F1E9' : 'transparent'","bg: i === 2 ? '#F6E3EC' : 'transparent'")
R("bg: curF === f.id ? '#E5F1E9' : '#FFFFFF'","bg: curF === f.id ? '#F6E3EC' : '#FFFFFF'")
R("toastPos: s.sheet || s.focus ? 'top:88px' : 'bottom:100px',","toastPos: s.sheet ? 'top:88px' : s.focus ? 'top:70px' : 'bottom:100px',")
R("    const W = 350;\n","")
i=cls.index("    // ---------- count page ----------")
cls=cls[:i]+open(P+'blood_page.js').read()+"\n  }\n}\n"
script='<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":390,"height":844}}\'>\n'+open(P+'blood_head.js').read()+cls+'</script>\n</body>\n</html>\n'
open('/home/claude/design/project/BloodCount.dc.html','w').write(markup+'\n'+script)
print('ok', len(markup+script))
