import sys
sys.path.insert(0, '/home/claude/tools')
import shell, common
from common import R

TINT, ACC, INK, SOFT = '#FBE8D6', '#D07A22', '#8A4E0E', '#F3D2AE'
cfg = {
    'file': 'Equation', 'title': 'Custom equations', 'kind': 'equation', 'idPrefix': 'eq',
    'icon': 'M5 9h14M5 15h14',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'newLabel': 'New equation', 'exampleLabel': 'Example equation',
    'blurb': 'Save the formulas you use again and again. Type the numbers, lock the ones that stay put, or ask for any variable instead of the result.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="14" y="18" width="122" height="74" rx="14" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><path d="M36 48h40M36 62h40" stroke="#16201C" stroke-width="4" stroke-linecap="round"/><rect x="86" y="36" width="40" height="38" rx="9" fill="#F3D2AE" stroke="#16201C" stroke-width="2.5"/></svg>',
    'words': [('No counts yet', 'No equations yet'), ('Tap counts to select', 'Tap equations to select'),
              ("'this count' : ids.length + ' counts'", "'this equation' : ids.length + ' equations'"),
              ("' count' : ' counts'", "' equation' : ' equations'"), ("' counts'", "' equations'"),
              ('Delete this count?', 'Delete this equation?'), ('Deleted counts', 'Deleted equations'),
              ("' counts moved to trash'", "' equations moved to trash'"), ("deleted counts will", 'deleted equations will'),
              ('Rename count', 'Rename equation'), ('Rename this count', 'Rename this equation'), ("New count'", "New equation'"),
              ('Cell counter guide', 'Custom equations guide'), ('the counts inside', 'the equations inside'), ('The counts inside', 'The equations inside')],
    'guideLead': '<b>Your formulas, ready to fill in.</b> Write a formula once, keep it in a folder, and get the answer in a couple of taps. Ask for any variable, not only the result.',
    'css': '',
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;height:52px;border-radius:10px;border:2px solid #16201C;background:#FBE8D6;display:grid;place-items:center;overflow:hidden;padding:0 4px;box-sizing:border-box">
                <span style="font-size:{{it.resFs}}px;font-weight:700;color:#16201C;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">{{it.res}}</span>
              </div>
''',
    'state': "hist: [], toast: null, last: null, lastGen: 0, exOpen: false, exAbc: false, exCur: 0, unitFor: null, unitTxt: '', pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '',",
    'stateNew': "newName: '', newTpl: 0,",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newTpl: 0 }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, exOpen: false }); this.say('Example equation added');"),
        ("v.sheetTitle = { new: 'New equation', rename: 'Rename equation',", "v.sheetTitle = { new: 'New equation', round: 'Rounding', unit: 'Unit', rename: 'Rename equation',"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' ? 760 : 620;"),
        ("toastPos: s.sheet || s.focus ? 'top:88px' : 'bottom:100px',", "toastPos: s.sheet || s.screen === 'count' ? 'top:88px' : 'bottom:100px',"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null && val !== '', padTitle: title, expOn: false, expTxt: '', padSign: true }); }\n"
         "  padWrite(key, val) {\n"
         "    if (key.startsWith('val:')) { const k = key.slice(4); this.edit(n => { n.values = n.values || {}; n.values[k] = val == null ? '' : String(val); }, { pad: null }); return; }\n"
         "    if (key === 'tgt') { this.edit(n => { n.target = val == null ? '' : String(val); }, { pad: null }); return; }\n"
         "    this.setState({ pad: null }); }\n  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], r = eqCalc(x).text;
      return { name: x.name, sub: (x.expr || '').trim() ? pretty(x.expr) : 'No formula yet', delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64, res: r, resFs: r.length > 9 ? 12 : r.length > 6 ? 15 : 20,
        bg: on ? '#FBE8D6' : '#FFFFFF', border: on ? '#D07A22' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#D07A22' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, exOpen: false }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Share summary', icon: 'M12 3v12M8 7l4-4 4 4M5 13v7h14v-7', color: '#16201C', go: () => { const t = eqSummary(it); this.setState({ kebab: false }); if (APP() && APP().shareText) APP().shareText(it.name, t); else { try { navigator.clipboard.writeText(t); } catch (e) {} this.say('Summary copied'); } } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this equation?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('eq_page.html'),
    'newSheet': R('eq_new.html'),
    'extraSheets': R('eq_sheets.html'),
    'pad': R('pad.html') + '\n' + R('eq_keypad.html'),
    'headJs': common.common_head() + R('eq_engine.js') + R('eq_head.js'),
    'pageJs': R('pad.js') + '\n' + R('eq_page.js'),
}
out, n = shell.build(cfg)
print('wrote', out, n)
