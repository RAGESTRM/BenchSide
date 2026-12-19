import sys
sys.path.insert(0, '/home/claude/tools')
import shell
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()

TINT, ACC, INK, SOFT = '#E3E8F8', '#4A5FC1', '#2E3D8A', '#C9D3F2'

med = R('med_head.js').split('\n')
want = ('const hap ', 'const APP ', 'const SUP ', 'const sup ', 'const num ', 'const fmt ', 'const NAV ', 'const IC ', 'const FCOL ', 'let uid', 'const nid ')
common, found = [], 0
for i, l in enumerate(med):
    if l.startswith(want):
        found += 1; common.append(l); j = i + 1
        while j < len(med) and med[j].startswith(' '):
            common.append(med[j]); j += 1
assert found == len(want), found


def typepick(var):
    return f'''<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            <sc-for list="{{{{{var}}}}}" as="tp" hint-placeholder-count="6">
              <button class="press" role="radio" aria-checked="{{{{tp.on}}}}" onClick="{{{{tp.pick}}}}" style="min-height:60px;border-radius:15px;border:2px solid {{{{tp.line}}}};background:{{{{tp.bg}}}};font:inherit;color:#16201C;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px"><span style="font-size:16px;font-weight:700">{{{{tp.label}}}}</span><span style="font-size:12px;color:#5A6862">{{{{tp.sub}}}}</span></button>
            </sc-for>
          </div>
          <sc-if value="{{{{{var}Custom}}}}" hint-placeholder-val="{{{{false}}}}">
            <sc-for list="{{{{{var}Dims}}}}" as="d" hint-placeholder-count="2">
              <div style="display:flex;align-items:center;gap:10px;min-height:54px">
                <span style="flex:1;font-size:15px;font-weight:600;color:#5A6862">{{{{d.label}}}}</span>
                <button class="press" onClick="{{{{d.dec}}}}" aria-label="{{{{d.decAria}}}}" style="flex:0 0 44px;height:44px;border-radius:13px;border:2px solid #16201C;background:#FFFFFF;display:grid;place-items:center;opacity:{{{{d.decOp}}}}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16201C" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button>
                <span style="flex:0 0 44px;text-align:center;font-size:20px;font-weight:700">{{{{d.val}}}}</span>
                <button class="press" onClick="{{{{d.inc}}}}" aria-label="{{{{d.incAria}}}}" style="flex:0 0 44px;height:44px;border-radius:13px;border:2px solid #16201C;background:#FFFFFF;display:grid;place-items:center;opacity:{{{{d.incOp}}}}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16201C" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
              </div>
            </sc-for>
          </sc-if>'''


def seg(var):
    return f'''<div role="radiogroup" style="display:grid;grid-template-columns:repeat({{{{{var}N}}}},minmax(0,1fr));gap:4px;padding:4px;border-radius:16px;background:#E2E6E4">
            <sc-for list="{{{{{var}}}}}" as="sg" hint-placeholder-count="2">
              <button class="press" role="radio" aria-checked="{{{{sg.on}}}}" onClick="{{{{sg.pick}}}}" style="min-height:44px;border-radius:12px;border:2px solid {{{{sg.line}}}};background:{{{{sg.bg}}}};font:inherit;font-size:14px;font-weight:700;color:{{{{sg.ink}}}};padding:0 4px">{{{{sg.label}}}}</button>
            </sc-for>
          </div>'''


def expand(t):
    for v in ('newTypes', 'chTypes'):
        t = t.replace('@@TYPEPICK:%s@@' % v, typepick(v))
    for v in ('alModes', 'alDirs', 'alUnits', 'alScopes'):
        t = t.replace('@@SEG:%s@@' % v, seg(v))
    assert '@@' not in t and 'disabled="{{' not in t
    return t


thumb = 'width:28px;height:40px;border-radius:10px;background:linear-gradient(90deg,transparent 10px,#16201C 10px 12px,transparent 12px 16px,#16201C 16px 18px,transparent 18px),#FFFFFF;border:2.5px solid #16201C;box-sizing:border-box;cursor:grab'
css = ('.rng input[type=range]{position:absolute;left:0;right:0;top:0;width:100%;height:100%;margin:0;background:transparent;-webkit-appearance:none;appearance:none;outline:none}\n'
       '.rng input[type=range]::-webkit-slider-runnable-track{height:100%;background:transparent}\n'
       '.rng input[type=range]::-moz-range-track{height:100%;background:transparent}\n'
       '.rng input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;margin-top:8px;' + thumb + ';width:52px;background:linear-gradient(90deg,transparent 22px,#16201C 22px 24px,transparent 24px 28px,#16201C 28px 30px,transparent 30px),#4A5FC1}\n'
       '.rng input[type=range]::-moz-range-thumb{' + thumb + ';width:52px;background:#4A5FC1}\n')

cfg = {
    'file': 'PlateMaps', 'title': 'Plate Maps', 'kind': 'plate', 'idPrefix': 'pm',
    'icon': 'M4 5h16v14H4zM8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'newLabel': 'New plate map', 'exampleLabel': 'Example plate map',
    'blurb': 'Plan every well of a plate: titles, colours and volumes, then pipette it well by well.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="22" y="22" width="106" height="72" rx="10" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><g stroke="#16201C" stroke-width="2"><circle cx="44" cy="44" r="8" fill="#F2C7D8"/><circle cx="66" cy="44" r="8" fill="#F6D3BE"/><circle cx="88" cy="44" r="8" fill="#F3E3A6"/><circle cx="110" cy="44" r="8" fill="#FFFFFF"/><circle cx="44" cy="72" r="8" fill="#BFE3CB"/><circle cx="66" cy="72" r="8" fill="#BFDCF0"/><circle cx="88" cy="72" r="8" fill="#FFFFFF"/><circle cx="110" cy="72" r="8" fill="#FFFFFF"/></g><path d="M8 34c0 0 4-6 8 0s8 0 8 0M126 100c0 0 4-6 8 0s8 0 8 0" stroke="#16201C" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>',
    'words': [('No counts yet', 'No plate maps yet'), ('Tap counts to select', 'Tap plate maps to select'),
              ("'this count' : ids.length + ' counts'", "'this plate map' : ids.length + ' plate maps'"),
              ("' count' : ' counts'", "' map' : ' maps'"), ("' counts'", "' plate maps'"),
              ('Delete this count?', 'Delete this plate map?'), ('Deleted counts', 'Deleted plate maps'),
              ("' counts moved to trash'", "' plate maps moved to trash'"), ('deleted counts will', 'deleted plate maps will'),
              ('Rename count', 'Rename plate map'), ('New count', 'New plate map'), ('Rename this count', 'Rename this plate map'),
              ('Cell counter guide', 'Plate maps guide'), ('the counts inside', 'the plate maps inside'), ('The counts inside', 'The plate maps inside')],
    'guideLead': '<b>Plan a plate before you pipette it.</b> Label wells one at a time or many at once, add the components and volumes, and BenchSide adds up what the plate needs and walks you through it well by well.',
    'css': css,
    'state': ("pl: 0, wsel: ['A1'], multi: false, clip: null, pip: null, noteOpen: false, noteTxt: '', exitVal: 0, chTypesK: '24', chTypesR: 4, chTypesC: 6, "
              "alMode: 'num', alPrefix: '', alDir: 'row', alDirDil: 'col', alStart: 100, alFold: 3, alUnit: 'µM', alScope: 'all', "
              "pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', toast: null, last: null, lastGen: 0,"),
    'stateNew': "newName: '', newTypesK: '96', newTypesR: 8, newTypesC: 12,",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newTypesK: '96', newTypesR: 8, newTypesC: 12 }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, pl: 0, wsel: ['A1'], multi: false, pip: null }); this.say('Example plate map added');"),
        ("v.sheetTitle = { new: 'New plate map', rename: 'Rename plate map', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Plate maps guide' }[sh] || '';",
         "v.sheetTitle = { new: 'New plate map', rename: 'Rename plate map', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Plate maps guide', type: 'Change plate type', colour: 'Well colour', manage: 'Manage plates', auto: 'Auto-label' }[sh] || '';"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'manage' || sh === 'auto' || sh === 'new' ? 780 : 620;"),
        ("goBack: () => { hap(8);", "goBack: e => { this.grab(e); hap(8); if (s.pip) { this.setState({ pip: null }); return; }"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null, padTitle: title, expOn: false, expTxt: '' }); }\n" + R('plate_methods.js') + "  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], p0 = x.plates[0], n = x.plates.reduce((a, p) => a + Object.keys(p.wells).filter(id => hasData(p.wells[id])).length, 0);
      return { name: x.name, sub: (x.plates.length > 1 ? x.plates.length + ' plates · ' : '') + p0.rows + '×' + p0.cols + ' · ' + n + ' wells noted', delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 96 : 64, cols: p0.cols,
        mini: Array.from({ length: p0.rows * p0.cols }, (_, i) => { const w = p0.wells[wid(Math.floor(i / p0.cols), i % p0.cols)]; return { bg: w && w.col != null ? WCOL[w.col % WCOL.length][1] : '#FFFFFF', line: hasData(w) ? '#5A6862' : '#C4CDC9' }; }),
        bg: on ? '#E3E8F8' : '#FFFFFF', border: on ? '#4A5FC1' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#4A5FC1' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, pl: 0, wsel: ['A1'], multi: false, pip: null }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Duplicate', icon: IC.dup, color: '#16201C', go: () => { const d = JSON.parse(JSON.stringify(it)); d.id = nid('pm'); d.name = it.name + ' (copy)'; d.edited = Date.now(); if (APP()) APP().put(d); this.setState({ items: [d].concat(s.items), kebab: false }); hap(14); this.say('Duplicated'); } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this plate map?', '“' + it.name + '” and all its plates go to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': expand(R('plate_page.html')),
    'newSheet': expand(R('plate_new.html')),
    'extraSheets': expand(R('plate_sheets.html')),
    'pad': R('pad.html'),
    'headJs': '\n'.join(common) + '\n' + R('plate_head.js'),
    'pageJs': R('pad.js') + '\n' + R('plate_page.js'),
}
out, n = shell.build(cfg)
t = out.read_text()
root = '<div style="width:390px;height:844px;'
assert t.count(root) == 1
out.write_text(t.replace(root, '<div data-bs-root="plates" style="width:390px;height:844px;'))
print('wrote', out, len(t))
