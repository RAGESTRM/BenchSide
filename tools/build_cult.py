import re
import sys; sys.path.insert(0, "/home/claude/tools"); import figs, flaskart
import sys
sys.path.insert(0, '/home/claude/tools')
import shell
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()

TINT, ACC, INK, SOFT = '#FCE8E2', '#C9502F', '#8E3219', '#F6D2C6'

# shared helpers from an existing tool head (multi-line definitions included)
med = R('med_head.js').split('\n')
want = ('const hap ', 'const APP ', 'const SUP ', 'const sup ', 'const num ', 'const fmt ', 'const NAV ', 'const IC ', 'const FCOL ', 'let uid', 'const nid ')
common, found = [], 0
for i, l in enumerate(med):
    if l.startswith(want):
        found += 1; common.append(l); j = i + 1
        while j < len(med) and med[j].startswith(' '):
            common.append(med[j]); j += 1
assert found == len(want), found


def fields(var):
    """one ‹ value › row per item of {{var}}: tap the value for the number pad"""
    return f'''<sc-for list="{{{{{var}}}}}" as="f" hint-placeholder-count="2">
            <div style="display:flex;flex-direction:column;gap:6px">
              <span style="font-size:15px;font-weight:600;color:#5A6862">{{{{f.label}}}}</span>
              <div style="display:flex;align-items:center;height:52px;border:2px solid #C4CDC9;border-radius:14px;background:#FFFFFF;overflow:hidden">
                <button class="press" onClick="{{{{f.dec}}}}" aria-label="{{{{f.decAria}}}}" style="flex:0 0 46px;height:100%;border:0;background:transparent;display:grid;place-items:center"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#5A6862" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
                <button class="press" onClick="{{{{f.edit}}}}" aria-label="{{{{f.aria}}}}" style="flex:1;min-width:0;height:100%;border:0;background:transparent;font:inherit;font-size:18px;font-weight:700;color:{{{{f.ink}}}};font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{{{f.show}}}} <span style="font-size:14px;font-weight:600;color:#5A6862">{{{{f.unit}}}}</span></button>
                <button class="press" onClick="{{{{f.inc}}}}" aria-label="{{{{f.incAria}}}}" style="flex:0 0 46px;height:100%;border:0;background:transparent;display:grid;place-items:center"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#5A6862" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
              </div>
              <sc-if value="{{{{f.hasHint}}}}" hint-placeholder-val="{{{{false}}}}"><span style="font-size:13px;color:#5A6862;line-height:1.45">{{{{f.hint}}}}</span></sc-if>
            </div>
          </sc-for>'''


page = R('cult_page.html').replace('@@FIG@@', flaskart.flask('cf', 272, 150, aria='{{flaskAria}}'))
for var in ('proFields', 'seedFields', 'tdFields'):
    page = page.replace('@@FIELDS:%s@@' % var, fields(var))
assert '@@' not in page
assert 'disabled="{{' not in page

thumb = 'width:28px;height:40px;border-radius:10px;background:linear-gradient(90deg,transparent 10px,#16201C 10px 12px,transparent 12px 16px,#16201C 16px 18px,transparent 18px),#FFFFFF;border:2.5px solid #16201C;box-sizing:border-box;cursor:grab'
css = ('.rng input[type=range]{position:absolute;left:0;right:0;top:0;width:100%;height:100%;margin:0;background:transparent;-webkit-appearance:none;appearance:none;outline:none}\n'
       '.rng input[type=range]::-webkit-slider-runnable-track{height:100%;background:transparent}\n'
       '.rng input[type=range]::-moz-range-track{height:100%;background:transparent}\n'
       '.rng input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;margin-top:2px;' + thumb + '}\n'
       '.rng input[type=range]::-moz-range-thumb{' + thumb + '}\n'
       '.dual input[type=range]{pointer-events:none}\n'
       '.dual input[type=range]::-webkit-slider-thumb{pointer-events:auto;margin-top:4px}\n'
       '.dual input[type=range]::-moz-range-thumb{pointer-events:auto}\n'
       '.rng input[type=range]:focus-visible::-webkit-slider-thumb{outline:3px solid #965A0B;outline-offset:2px}\n')

flask_card = '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;display:flex;justify-content:center">
                ''' + flaskart.flask('ccard', 74, 41, fill='{{it.cap}}', deep=None, aria='', live=False) + '''
              </div>
'''

cfg = {
    'file': 'CellCulture', 'title': 'Cell Culture', 'kind': 'culture', 'idPrefix': 'cc',
    'icon': 'M9 3h6M10 3v6l-4 8v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2l-4-8V3M8 15h8',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'newLabel': 'New cell line', 'exampleLabel': 'Example cell line',
    'blurb': 'Keep each cell line’s profile, seeding maths, split timers and passage history in one place.',
    'emptyArt': flaskart.flask('cfE', 170, 94, fill=flaskart.MEDIA, deep=flaskart.DEEP),
    'words': [('No counts yet', 'No cell lines yet'), ('Tap counts to select', 'Tap cell lines to select'),
              ("'this count' : ids.length + ' counts'", "'this cell line' : ids.length + ' cell lines'"),
              ("' count' : ' counts'", "' cell line' : ' cell lines'"), ("' counts'", "' cell lines'"),
              ('Delete this count?', 'Delete this cell line?'), ('Deleted counts', 'Deleted cell lines'),
              ("' counts moved to trash'", "' cell lines moved to trash'"), ('deleted counts will', 'deleted cell lines will'),
              ('Rename count', 'Rename cell line'), ('New count', 'New cell line'), ('Rename this count', 'Rename this cell line'),
              ('Cell counter guide', 'Cell culture guide'), ('the counts inside', 'the cell lines inside'), ('The counts inside', 'The cell lines inside')],
    'guideLead': '<b>One page per cell line.</b> Its profile, the maths for seeding new vessels, timers for the next split and the passage history, so handovers and routine maintenance stay consistent.',
    'css': css + figs.CSS,
    'cardArt': flask_card,
    'state': ("ctab: 0, seedOpen: 1, tMode: 'calc', tName: '', remindAt: (() => { const d = new Date(Date.now() + 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T09:00'; })(), "
              "sheetFor: null, now: 0, fresh: null, pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', toast: null, last: null, lastGen: 0,"),
    'stateNew': "newName: '', newLine: 'custom',",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newLine: 'custom' }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, ctab: 0, seedOpen: 2 }); this.say('Example cell line added');"),
        ("v.sheetTitle = { new: 'New cell line', rename: 'Rename cell line', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Cell culture guide' }[sh] || '';",
         "v.sheetTitle = { new: 'New cell line', rename: 'Rename cell line', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Cell culture guide', lines: 'Known cell lines', ves: 'Vessel', mode: 'Final concentration' }[sh] || '';"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' || sh === 'lines' || sh === 'ves' ? 760 : 620;"),
        ("componentWillUnmount() { clearTimeout(this.tt); }", "componentWillUnmount() { clearTimeout(this.tt); clearInterval(this.iv); }"),
        ("goBack: () => { hap(8);", "goBack: e => { this.grab(e); hap(8);"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null, padTitle: title, expOn: false, expTxt: '' }); }\n" + R('cult_methods.js') + "  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], ps = x.passages || [], top = ps.reduce((a, p) => Math.max(a, p.n), -1), pn = top >= 0 ? top : x.startP;
      return { name: x.name, sub: 'P' + pn + ' · ' + (x.type === 'adherent' ? 'Adherent' : 'Suspension'), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 74, cap: KC(x.type === 'adherent' ? '#E2574C' : '#F08A7E'),
        bg: on ? '#FCE8E2' : '#FFFFFF', border: on ? '#C9502F' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#C9502F' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, ctab: 0, seedOpen: 1 }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Duplicate', icon: IC.dup, color: '#16201C', go: () => { const d = JSON.parse(JSON.stringify(it)); d.id = nid('cc'); d.name = it.name + ' (copy)'; d.timers = []; d.edited = Date.now(); if (APP()) APP().put(d); this.setState({ items: [d].concat(s.items), kebab: false }); hap(14); this.say('Duplicated'); } },
      ].concat(APP() && APP().exportPDF ? [
        { label: 'Export as PDF', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M12 11v6M9 14l3 3 3-3', color: '#16201C', go: () => { this.setState({ kebab: false }); APP().exportPDF(cultReport(it)); } },
        { label: 'Share', icon: 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7', color: '#16201C', go: () => { this.setState({ kebab: false }); APP().shareText(it.name, cultReport(it).text); } }
      ] : [], [
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this cell line?', '“' + it.name + '” goes to the trash with its passages and timers. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ]) : [''',
    'page': page,
    'newSheet': R('cult_new.html'),
    'extraSheets': R('cult_sheets.html'),
    'pad': R('pad.html'),
    'headJs': '\n'.join(common) + '\n' + R('cult_head.js'),
    'pageJs': R('pad.js') + '\n' + R('cult_page.js'),
}
out, n = shell.build(cfg)
t = out.read_text()
root = '<div style="width:390px;height:844px;'
assert t.count(root) == 1
t = t.replace(root, '<div data-bs-root="culture" style="width:390px;height:844px;')
# Cell Culture sits in the quick-tool slot of the nav
i = t.index('nav: NAV.map'); j = t.index('\n', i); line = t[i:j]
assert line.count('i === 2') >= 3
t = t[:i] + line.replace('i === 2', 'i === 3') + t[j:]
t = t.replace("const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Molarity','M5 20l7-16 7 16M8.5 13h7']",
              "const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Culture','M9 3h6M10 3v6l-4 8v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2l-4-8V3M8 15h8']")
assert "['Culture','M9" in t
assert "'calc-molarity'" in t
t = t.replace("'calc-molarity'", "'culture'")
out.write_text(t)
print('wrote', out, len(t))
