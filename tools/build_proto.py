import re
import sys
sys.path.insert(0, '/home/claude/tools')
import shell
import wheel
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()

# shared helpers every tool needs (hap, APP, num, fmt, NAV, IC, FCOL, uid, nid), taken from an existing tool head
med = R('med_head.js').split('\n')
want = ('const hap ', 'const APP ', 'const SUP ', 'const sup ', 'const num ', 'const fmt ', 'const NAV ', 'const IC ', 'const FCOL ', 'let uid', 'const nid ')
common, found = [], 0
for i, l in enumerate(med):
    if l.startswith(want):
        found += 1
        common.append(l)
        j = i + 1
        while j < len(med) and med[j].startswith(' '):   # a definition that runs on over indented lines
            common.append(med[j]); j += 1
assert found == len(want), found
head_js = '\n'.join(common) + '\n' + R('proto_head.js') + wheel.HELPERS

# a disabled="{{x}}" attribute disables the button even when x is false, so they go;
# each handler refuses (with a toast) instead, and the button is drawn faded
undis = lambda t: re.sub(r'\s+disabled="\{\{[^}]+\}\}"', '', t)
items = R('proto_items.html').rstrip('\n')
page = undis(R('proto_page.html').replace('@@ITEMS@@', items))
assert '@@ITEMS@@' not in page
sheets = undis(R('proto_sheets.html')).replace('@@WHEEL:tWheels@@', wheel.markup('tWheels', '#FBE9EC'))

cfg = {
    'file': 'Protocols', 'title': 'Protocols', 'kind': 'protocol', 'idPrefix': 'p',
    'icon': 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
    'tint': '#FBE9EC', 'accent': '#C2415A', 'ink': '#8A2740', 'soft': '#F5D4DB',
    'newLabel': 'New protocol', 'exampleLabel': 'Example protocol',
    'blurb': 'Write a protocol once as steps, timers and checklists, then run it at the bench one step at a time.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="38" y="10" width="74" height="94" rx="10" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><rect x="58" y="3" width="34" height="15" rx="5" fill="#C2415A" stroke="#16201C" stroke-width="2.5"/><rect x="50" y="32" width="50" height="12" rx="6" fill="#BFE3CB" stroke="#16201C" stroke-width="2"/><rect x="50" y="52" width="40" height="12" rx="6" fill="#BFDCF0" stroke="#16201C" stroke-width="2"/><rect x="50" y="72" width="46" height="12" rx="6" fill="#F6D3BE" stroke="#16201C" stroke-width="2"/><path d="M12 40c0 0 5-7 10 0s10 0 10 0M118 80c0 0 5-7 10 0s10 0 10 0" stroke="#16201C" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>',
    'words': [('No counts yet', 'No protocols yet'), ('Tap counts to select', 'Tap protocols to select'),
              ("'this count' : ids.length + ' counts'", "'this protocol' : ids.length + ' protocols'"),
              ("' count' : ' counts'", "' protocol' : ' protocols'"), ("' counts'", "' protocols'"),
              ('Delete this count?', 'Delete this protocol?'), ('Deleted counts', 'Deleted protocols'),
              ("' counts moved to trash'", "' protocols moved to trash'"), ('deleted counts will', 'deleted protocols will'),
              ('Rename count', 'Rename protocol'), ('New count', 'New protocol'), ('Rename this count', 'Rename this protocol'),
              ('Cell counter guide', 'Protocols guide'), ('the counts inside', 'the protocols inside'), ('The counts inside', 'The protocols inside')],
    'guideLead': '<b>Write a protocol once, run it many times.</b> Build it from steps and groups, add timers, tables and checklists where you need them, then run it one step at a time at the bench.',
    'css': '@keyframes pop{from{opacity:0;transform:scale(.3)}}\n@keyframes slideUp{from{opacity:0;transform:translateY(24px)}}\n',
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;display:flex;justify-content:center">
                <svg width="46" height="62" viewBox="0 0 46 62" aria-hidden="true">
                  <rect x="5" y="6" width="36" height="54" rx="6" fill="#FFFFFF" stroke="#16201C" stroke-width="2"/>
                  <sc-for list="{{it.mini}}" as="m" hint-placeholder-count="3">
                    <rect x="11" y="{{m.y}}" width="{{m.w}}" height="7" rx="3.5" fill="{{m.bg}}" stroke="#16201C" stroke-width="1.4"/>
                  </sc-for>
                  <rect x="15" y="1.5" width="16" height="8" rx="3" fill="{{it.cap}}" stroke="#16201C" stroke-width="2"/>
                </svg>
              </div>
''',
    'state': ("pmode: 'edit', descOpen: false, stepMenu: null, menuY: 220, nodeFor: null, nodeName: '', nodeDesc: '', nodeCol: 0, addFor: null, "
              "timerFor: null, tName: '', tH: 0, tM: 5, tS: 0, tblFor: null, tblR: 3, tblC: 3, linkFor: null, linkQ: '', ord: null, ordDirty: false, "
              "runIdx: 0, runStart: 0, runEnd: 0, runDir: 1, runGen: 0, clocks: {}, sampTicks: {}, sampDraft: 1, tick: 0, toast: null, last: null, lastGen: 0,"),
    'stateNew': "newName: '', newDesc: '', newCol: 5,",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newDesc: '', newCol: (s.items.length + 5) % SCOL.length }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, pmode: 'edit', descOpen: false }); this.say('Example protocol added');"),
        ("v.sheetTitle = { new: 'New protocol', rename: 'Rename protocol', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Protocols guide' }[sh] || '';",
         "v.sheetTitle = { new: 'New protocol', rename: 'Rename protocol', renameFolder: 'Rename folder', folder: 'New folder', move: 'Move to…', trash: 'Trash', guide: 'Protocols guide', mats: 'Materials & reagents', add: 'Add to step', table: 'New table', link: 'Link a tool', samples: 'How many samples?' }[sh] || '';"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'link' || sh === 'add' || sh === 'timer' || sh === 'node' ? 740 : 620;"),
        ("componentWillUnmount() { clearTimeout(this.tt); }", "componentWillUnmount() { clearTimeout(this.tt); clearInterval(this.iv); clearInterval(this.wv); }"),
        ("kebab: false, menuFor: null, unitPop: false", "kebab: false, menuFor: null, stepMenu: null, unitPop: false"),
        ("if (isCount) { this.go('list'); return; }", "if (isCount) { if (this.leaveMode()) return; this.go('list'); return; }"),
        ("goBack: () => { hap(8);", "goBack: e => { this.grab(e); hap(8);"),
        ("v.closeMenu = () => this.setState({ menuFor: null, kebab: false });", "v.closeMenu = () => this.setState({ menuFor: null, kebab: false, stepMenu: null });"),
        ("  renderVals() {", R('proto_methods.js') + wheel.METHOD + "  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], st = (x.nodes || []).filter(n => n.kind === 'step'), ng = (x.nodes || []).length - st.length;
      return { name: x.name, sub: st.length ? st.length + (st.length === 1 ? ' step' : ' steps') + (ng ? ' · ' + ng + (ng === 1 ? ' group' : ' groups') : '') : 'No steps yet', delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64, cap: SCOL[(x.col || 0) % SCOL.length][1],
        mini: st.slice(0, 5).map((b, j) => ({ bg: SCOL[(b.col || 0) % SCOL.length][1], y: 15 + j * 9, w: [24, 18, 22, 15, 20][j] })),
        bg: on ? '#FBE9EC' : '#FFFFFF', border: on ? '#C2415A' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#C2415A' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, descOpen: false, pmode: 'edit' }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Duplicate', icon: IC.dup, color: '#16201C', go: () => { const d = JSON.parse(JSON.stringify(it)); d.id = nid('p'); d.name = it.name + ' (copy)'; d.edited = Date.now(); if (APP()) APP().put(d); this.setState({ items: [d].concat(s.items), kebab: false }); hap(14); this.say('Duplicated'); } },
        { label: 'Clear ticks', icon: IC.reset, color: '#16201C', go: () => { this.edit(n => { n.mats.forEach(m => { m.done = false; }); n.nodes.forEach(y => y.items.forEach(x => { (x.rows || []).forEach(r => { r.done = false; }); })); }, { kebab: false }); hap(14); this.say('Ticks cleared'); } },
      ].concat(APP() && APP().planProtocol ? [
        { label: 'Plan in the calendar', icon: 'M4 6h16v14H4zM8 3v4M16 3v4M4 10h16M12 13v4M10 15h4', color: '#16201C', go: () => { this.setState({ kebab: false }); APP().planProtocol(it.id); } }
      ] : [], APP() && APP().exportProtocol ? [
        { label: 'Export as PDF', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M12 11v6M9 14l3 3 3-3', color: '#16201C', go: () => { this.setState({ kebab: false }); APP().exportProtocol(it); } }
      ] : [], [
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this protocol?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ]) : [''',
    'page': page,
    'newSheet': R('proto_new.html'),
    'extraSheets': sheets,
    'pad': '',
    'headJs': head_js,
    'pageJs': R('proto_page.js'),
}
out, n = shell.build(cfg)
# Protocols is its own tab in the nav, not one of the Tools
t = out.read_text(); i = t.index('nav: NAV.map'); j = t.index('\n', i)
line = t[i:j]; assert line.count('i === 2') >= 3
t = t[:i] + line.replace('i === 2', 'i === 1') + t[j:]
root = '<div style="width:390px;height:844px;'
assert t.count(root) == 1
out.write_text(t.replace(root, '<div data-bs-root="protocols" style="width:390px;height:844px;'))
print('wrote', out, n)
