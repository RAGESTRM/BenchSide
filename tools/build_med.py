import sys
import sys; sys.path.insert(0, "/home/claude/tools"); import figs
sys.path.insert(0, '/home/claude/tools')
import shell
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()

cfg = {
    'file': 'MediumBuffer', 'title': 'Medium / Buffer', 'kind': 'recipe', 'idPrefix': 'r',
    'icon': 'M9 3h6M10 3v5l-5 9v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2l-5-9V3',
    'tint': '#EFE8F6', 'accent': '#8C5BB5', 'ink': '#5E3A80', 'soft': '#DCCDF0',
    'newLabel': 'New recipe', 'exampleLabel': 'Example recipe',
    'blurb': 'Work out what to weigh and pipette for a medium or buffer, and how much solvent tops it up.',
    'emptyArt': figs.empty_bottle(),
    'words': [('No counts yet', 'No recipes yet'), ('Tap counts to select', 'Tap recipes to select'),
              ("'this count' : ids.length + ' counts'", "'this recipe' : ids.length + ' recipes'"),
              ("' count' : ' counts'", "' recipe' : ' recipes'"), ("' counts'", "' recipes'"),
              ('Delete this count?', 'Delete this recipe?'), ('Deleted counts', 'Deleted recipes'),
              ("' counts moved to trash'", "' recipes moved to trash'"), ('deleted counts will', 'deleted recipes will'),
              ('Rename count', 'Rename recipe'), ('Rename this count', 'Rename this recipe'), ('New count', 'New recipe'),
              ('Cell counter guide', 'Medium / buffer guide'), ('the counts inside', 'the recipes inside'), ('The counts inside', 'The recipes inside')],
    'guideLead': '<b>Everything that goes into a medium or buffer, in one list.</b> Each component is added from a stock, weighed out as a solid, or added as a fixed amount. BenchSide works out each volume or mass and how much solvent fills the rest.',
    'css': figs.CSS + figs.BOTTLE_CSS,
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;display:flex;justify-content:center">
                ''' + figs.gem_bottle_card() + '''
              </div>
''',
    'state': "descOpen: false, gear: false, noteFor: null, unitFor: null, libFor: null, libQ: '', libCat: 'all', disp: {}, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', toast: null, last: null, lastGen: 0,",
    'stateNew': "newName: '', newPreset: 'pbs',",
    'logic': [
        ("componentWillUnmount() { clearTimeout(this.tt); }", "componentWillUnmount() { clearTimeout(this.tt); clearTimeout(this.pipT); if (this.bl && this.bl.raf) cancelAnimationFrame(this.bl.raf); try { window.removeEventListener('devicemotion', this.motionFn); } catch (e) {} }"),
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newPreset: 'pbs' }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id }); this.say('Example recipe added');"),
        ("v.sheetTitle = { new: 'New recipe', rename: 'Rename recipe', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Medium / buffer guide' }[sh] || '';",
         "v.sheetTitle = { new: 'New recipe', rename: 'Rename recipe', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Medium / buffer guide', lib: 'Molar mass library', unit: s.unitFor && s.unitFor.kind === 'vol' ? 'Volume unit' : s.unitFor && s.unitFor.kind === 'amt' ? 'Amount unit' : 'Concentration unit' }[sh] || '';"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' || sh === 'lib' ? 740 : 620;"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null, padTitle: title, expOn: false, expTxt: '' }); }\n"
         + R('med_helpers.js') + R('med_anim.js') + "  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], nc = x.comps.length, ml = (x.vol || 0) * VU[x.volU || 'mL'];
      const bands = x.comps.slice(0, 4).map((c, j) => ({ bg: COLS[c.col % COLS.length][0] })).concat([{ bg: SOLVENT_COL }]);
      const unit = Math.round(155 / bands.length);
      return { name: x.name, sub: fmt(x.vol, 1) + ' ' + x.volU + ' · ' + nc + (nc === 1 ? ' component' : ' components') + (x.mixed ? ' · Mixed' : ''), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64, cols: nc, clip: 'bc' + x.id, cap: KC((PRESETS[x.preset] || PRESETS.custom).cap), collar: KC(dk((PRESETS[x.preset] || PRESETS.custom).cap)),
        bg: on ? '#EFE8F6' : '#FFFFFF', border: on ? '#8C5BB5' : '#16201C',
        mini: bands.map((b, j) => ({ bg: KC(b.bg), y: 114 + j * unit, h: unit + 2 })),
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#8C5BB5' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, descOpen: false }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Duplicate', icon: IC.dup, color: '#16201C', go: () => { const d = JSON.parse(JSON.stringify(it)); d.id = nid('r'); d.name = it.name + ' (copy)'; d.edited = Date.now(); if (APP()) APP().put(d); this.setState({ items: [d].concat(s.items), kebab: false }); hap(14); this.say('Duplicated'); } },
        { label: 'Clear ticks', icon: IC.reset, color: '#16201C', go: () => { this.edit(n => { n.done = {}; }, { kebab: false }); hap(14); this.say('Ticks cleared'); } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this recipe?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('med_page.html').replace('@@FIG@@', figs.gem_bottle_block()),
        <sc-if value="{{overflow}}" hint-placeholder-val="{{false}}"><div role="status" style="margin-top:6px;padding:6px 12px;border-radius:12px;border:2px solid #B0272F;background:#FBE7E8;color:#8E1F26;font-size:13.5px;font-weight:700;text-align:center">Component volumes exceed the final volume</div></sc-if>'''),
    'newSheet': R('med_new.html'),
    'extraSheets': R('unit_sheet.html') + '\n' + R('lib_sheet.html'),
    'pad': R('pad.html'),
    'headJs': R('med_head.js'),
    'pageJs': R('pad.js') + '\n' + R('med_page.js'),
}
out, n = shell.build(cfg)
print('wrote', out, n)
