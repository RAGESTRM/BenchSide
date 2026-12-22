import sys
sys.path.insert(0, '/home/claude/tools')
import shell, common
from common import R

TINT, ACC, INK, SOFT = '#EEF3D3', '#7F9A1C', '#4D5F0B', '#DDE6A6'
KEYF = ('@keyframes flashA{from{opacity:1}to{opacity:0}}\n@keyframes flashB{from{opacity:1}to{opacity:0}}\n')
cfg = {
    'file': 'Counter', 'title': 'Counters', 'kind': 'counter', 'idPrefix': 'ct',
    'icon': 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'newLabel': 'New counter', 'exampleLabel': 'Example counter',
    'blurb': 'Tally anything by tap: one big counter, or several colour-coded ones with a running total and the share of each.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="14" y="18" width="122" height="74" rx="14" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><rect x="24" y="28" width="48" height="24" rx="7" fill="#DCCDF0" stroke="#16201C" stroke-width="2"/><rect x="78" y="28" width="48" height="24" rx="7" fill="#E3F0A6" stroke="#16201C" stroke-width="2"/><rect x="24" y="58" width="102" height="24" rx="7" fill="#BFDCF0" stroke="#16201C" stroke-width="2"/></svg>',
    'words': [('No counts yet', 'No counters yet'), ('Tap counts to select', 'Tap counters to select'),
              ("'this count' : ids.length + ' counts'", "'this counter' : ids.length + ' counters'"),
              ("' count' : ' counts'", "' counter' : ' counters'"), ("' counts'", "' counters'"),
              ('Delete this count?', 'Delete this counter?'), ('Deleted counts', 'Deleted counters'),
              ("' counts moved to trash'", "' counters moved to trash'"), ("deleted counts will", 'deleted counters will'),
              ('Rename count', 'Rename counter'), ('Rename this count', 'Rename this counter'), ("New count'", "New counter'"),
              ('Cell counter guide', 'Counters guide'), ('the counts inside', 'the counters inside'), ('The counts inside', 'The counters inside')],
    'guideLead': '<b>Tally anything by tap.</b> Make one big counter or a set of colour-coded ones, tap a tile for every thing you count, and set a total to stop at if you need one.',
    'css': KEYF,
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;height:52px">
                <sc-for list="{{it.mini}}" as="m" hint-placeholder-count="3">
                  <span style="grid-column:span {{m.span}};border-radius:6px;background:{{m.bg}};border:1.5px solid #16201C;display:grid;place-items:center;font-size:{{m.fs}}px;font-weight:700;color:rgb(22,32,28);overflow:hidden;font-variant-numeric:tabular-nums">{{m.n}}</span>
                </sc-for>
              </div>
''',
    'state': "hist: [], toast: null, last: null, lastGen: 0, draft: [], limOn: false, limTxt: '100', colFor: null, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '',",
    'stateNew': "newName: '', newKind: 'multi',",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newKind: 'multi', draft: [mkC('Counter 1', 0), mkC('Counter 2', 1)], limOn: false, limTxt: '100', colFor: null }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, last: null }); this.say('Example counter added');"),
        ("v.sheetTitle = { new: 'New counter', rename: 'Rename counter',", "v.sheetTitle = { new: 'New counter', edit: 'Edit counters', rename: 'Rename counter',"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' || sh === 'edit' ? 760 : 620;"),
        ("v.isNewSheet = sh === 'new';", "v.isNewSheet = sh === 'new' || sh === 'edit';"),
        ("toastPos: s.sheet || s.focus ? 'top:88px' : 'bottom:100px',", "toastPos: s.sheet || s.screen === 'count' ? 'top:88px' : 'bottom:100px',"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null, padTitle: title, expOn: false, expTxt: '' }); }\n"
         "  padWrite(key, val) { const s = this.state;\n"
         "    if (key.startsWith('dn')) { const i = +key.slice(2), d = s.draft.map(x => Object.assign({}, x)); if (d[i]) d[i].n = Math.max(0, Math.round(val || 0)); this.setState({ draft: d, pad: null }); return; }\n"
         "    if (key === 'lim') { this.setState({ limTxt: String(Math.max(1, Math.round(val || 100))), pad: null }); return; }\n"
         "    this.setState({ pad: null }); }\n  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], nc = x.counters.length, tot = x.counters.reduce((a, c) => a + c.n, 0), cs6 = nc === 1 ? 1 : nc <= 4 ? 2 : 3, sp = spans(nc, cs6);
      return { name: x.name, sub: (nc === 1 ? 'Normal' : nc + ' counters') + ' · ' + tot + (x.limit ? ' / ' + x.limit : ''), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64, cols: nc,
        bg: on ? '#EEF3D3' : '#FFFFFF', border: on ? '#7F9A1C' : '#16201C',
        mini: x.counters.slice(0, 9).map((c, i) => ({ bg: KC(TCOLS[c.col % TCOLS.length][0]), n: c.n, span: sp[i], fs: nc === 1 ? 22 : nc <= 4 ? 15 : 11 })),
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#7F9A1C' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, focus: false, last: null }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Edit counters', icon: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6', color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'edit', draft: it.counters.map(c => Object.assign({}, c)), limOn: it.limit > 0, limTxt: String(it.limit || 100), colFor: null, newKind: it.ctype }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Share counts', icon: 'M12 3v12M8 7l4-4 4 4M5 13v7h14v-7', color: '#16201C', go: () => { const t = sumN(it); const txt = it.name + '\\n' + it.counters.map(c => c.label + ': ' + c.n + (it.ctype !== 'normal' && t ? ' (' + (c.n / t * 100).toFixed(1) + '%)' : '')).join('\\n') + (it.ctype !== 'normal' ? '\\nTotal: ' + t : ''); this.setState({ kebab: false }); if (APP() && APP().shareText) APP().shareText(it.name, txt); else { try { navigator.clipboard.writeText(txt); } catch (e) {} this.say('Copied'); } } },
        { label: 'Reset counters', icon: IC.reset, color: '#16201C', go: () => this.ask('Reset all counters?', 'Every counter goes back to 0. Undo brings the numbers back.', 'Reset all', () => { this.edit(m => { const r = {}; m.counters.forEach(c => { r[c.id] = c.n; c.n = 0; }); m.hist = (m.hist || []).concat([{ r }]).slice(-200); }, { last: null, kebab: false }); hap(20); this.say('Counters reset'); }) },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this counter?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('counter_page.html') + '\n' + R('counter_focus.html'),
    'newSheet': R('counter_new.html'),
    'pad': R('pad.html'),
    'headJs': common.common_head() + R('counter_head.js'),
    'pageJs': R('pad.js') + '\n' + R('counter_page.js'),
}
out, n = shell.build(cfg)
print('wrote', out, n)
