import sys
import sys; sys.path.insert(0, "/home/claude/tools"); import figs
sys.path.insert(0, '/home/claude/tools')
import shell
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()

cfg = {
    'file': 'MasterMix', 'title': 'Master Mix', 'kind': 'mix', 'idPrefix': 'm',
    'icon': 'M8 3h8M9 3v4l-4 6v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6l-4-6V3M5 14h14',
    'tint': '#F6EED8', 'accent': '#C99A1E', 'ink': '#6E520C', 'soft': '#EFE0B8',
    'newLabel': 'New mix', 'exampleLabel': 'Example mix',
    'blurb': 'Scale a reaction mix for many tubes: set the count and volume, add overage, and copy a pipetting table for the bench.',
    'emptyArt': figs.empty_tube(),
    'words': [('No counts yet', 'No mixes yet'), ('Tap counts to select', 'Tap mixes to select'),
              ("'this count' : ids.length + ' counts'", "'this mix' : ids.length + ' mixes'"),
              ("' count' : ' counts'", "' mix' : ' mixes'"), ("' counts'", "' mixes'"),
              ('Delete this count?', 'Delete this mix?'), ('Deleted counts', 'Deleted mixes'),
              ("' counts moved to trash'", "' mixes moved to trash'"), ("deleted counts will", 'deleted mixes will'),
              ('Rename count', 'Rename mix'), ('Rename this count', 'Rename this mix'), ('New count', 'New mix'),
              ('Cell counter guide', 'Master mix guide'), ('the counts inside', 'the mixes inside'), ('The counts inside', 'The mixes inside')],
    'guideLead': '<b>Scale a reaction mix for many tubes at once.</b> Set how many reactions and how big each one is, load a preset or build your own reagent list, add overage, then tick the pipetting table off as you go.',
    'css': figs.CSS,
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;display:flex;align-items:flex-end;justify-content:center;gap:3px;height:52px">
                <sc-for list="{{it.mini}}" as="m" hint-placeholder-count="4">
                  <span style="flex:1;max-width:14px;height:{{m.h}}%;border-radius:3px 3px 1px 1px;background:{{m.bg}};border:1.5px solid {{m.line}}"></span>
                </sc-for>
              </div>
''',
    'state': "descOpen: false, setupOpen: true, gear: false, noteFor: null, unitFor: null, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', toast: null, last: null, lastGen: 0,",
    'stateNew': "newName: '', newPreset: 'taq',",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newPreset: 'taq' }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example mix added');"),
        ("v.sheetTitle = { new: 'New mix', rename: 'Rename mix', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Master mix guide' }[sh] || '';",
         "v.sheetTitle = { new: 'New mix', rename: 'Rename mix', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Master mix guide', unit: s.unitFor && s.unitFor.kind === 'vol' ? 'Volume unit' : 'Stock unit' }[sh] || '';"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' ? 740 : 620;"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null, padTitle: title, expOn: false, expTxt: '' }); }\n"
         + R('mix_helpers.js') + "  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], nr = x.rows.length;
      const eff = x.ovMode === '% extra' ? x.rx * (1 + x.ov / 100) : x.rx + x.ov;
      const tot = x.rows.reduce((a, r) => a + (r.per == null ? 0 : r.per) * VU[r.perU || 'µL'], 0) * eff;
      return { name: x.name, sub: x.rx + ' × ' + fmt(x.rxVol, 1) + ' ' + x.rxVolU + ' · ' + nr + (nr === 1 ? ' reagent' : ' reagents'), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64, cols: nr,
        bg: on ? '#F6EED8' : '#FFFFFF', border: on ? '#C99A1E' : '#16201C',
        mini: (nr ? x.rows : [{ col: 7 }]).slice(0, 6).map((r, j) => ({ bg: COLS[r.col % COLS.length][0], line: COLS[r.col % COLS.length][1], h: 38 + ((j * 29) % 62) })),
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#C99A1E' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, descOpen: false, setupOpen: !nr }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Duplicate', icon: IC.dup, color: '#16201C', go: () => { const d = JSON.parse(JSON.stringify(it)); d.id = nid('m'); d.name = it.name + ' (copy)'; d.edited = Date.now(); if (APP()) APP().put(d); this.setState({ items: [d].concat(s.items), kebab: false }); hap(14); this.say('Duplicated'); } },
        { label: 'Clear ticks', icon: IC.reset, color: '#16201C', go: () => { this.edit(n => { n.done = {}; }, { kebab: false }); hap(14); this.say('Pipetting ticks cleared'); } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this mix?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('mix_page.html').replace('@@FIG@@', figs.tube()),
    'newSheet': R('mix_new.html'),
    'extraSheets': R('unit_sheet.html'),
    'pad': R('pad.html'),
    'headJs': R('mix_head.js'),
    'pageJs': R('mix_page.js') + '\n' + R('pad.js').replace('v.pad', 'v.pad').replace('    // ---------- shared number pad ----------', '    // ---------- shared number pad ----------'),
}
# the pad block must run before the page returns: splice it in ahead of the final return
pg = cfg['pageJs']
cfg['pageJs'] = R('pad.js').replace('v.', 'v.') + '\n' + R('mix_page.js')
out, n = shell.build(cfg)
print('wrote', out, n)
