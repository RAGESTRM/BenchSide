import sys
sys.path.insert(0, '/home/claude/tools')
import shell, common
from common import R

cfg = {
    'file': 'Notes', 'title': 'Notes', 'kind': 'note', 'idPrefix': 'n',
    'icon': 'M6 4h9l4 4v12H6zM14 4v5h5M9 13h7M9 17h5',
    'tint': '#EFEAE2', 'accent': '#8A7352', 'ink': '#54442C', 'soft': '#DED4C3',
    'newLabel': 'New note', 'exampleLabel': 'Example note',
    'blurb': 'Bench notes made of lines: text, headings, to-dos, bullets, numbered steps and small tables. Undo is always one tap away.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="34" y="10" width="82" height="92" rx="12" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><path d="M48 34h54M48 50h54M48 66h34" stroke="#16201C" stroke-width="4" stroke-linecap="round"/><rect x="48" y="78" width="16" height="12" rx="3" fill="#DED4C3" stroke="#16201C" stroke-width="2"/></svg>',
    'words': [('No counts yet', 'No notes yet'), ('Tap counts to select', 'Tap notes to select'),
              ("'this count' : ids.length + ' counts'", "'this note' : ids.length + ' notes'"),
              ("' count' : ' counts'", "' note' : ' notes'"), ("' counts'", "' notes'"),
              ('Delete this count?', 'Delete this note?'), ('Deleted counts', 'Deleted notes'),
              ("' counts moved to trash'", "' notes moved to trash'"), ("deleted counts will", 'deleted notes will'),
              ('Rename count', 'Rename note'), ('Rename this count', 'Rename this note'), ("New count'", "New note'"),
              ('Cell counter guide', 'Notes guide'), ('the counts inside', 'the notes inside'), ('The counts inside', 'The notes inside')],
    'guideLead': '<b>Notes that behave like the bench.</b> Every note is a stack of lines you can type, tick, indent into lists or turn into a small table.',
    'css': '',
    'navHide': 'navShow',
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;height:52px;border-radius:10px;border:2px solid #16201C;background:#FFFFFF;display:flex;flex-direction:column;justify-content:center;gap:5px;padding:0 9px;box-sizing:border-box">
                <span style="height:3px;border-radius:2px;background:#16201C;width:90%"></span><span style="height:3px;border-radius:2px;background:#8A7352;width:70%"></span><span style="height:3px;border-radius:2px;background:#C4CDC9;width:50%"></span>
              </div>
''',
    'state': "hist: [], toast: null, last: null, lastGen: 0, act: null, focusId: null, focusAt: 'end', undo: [], redo: [], tkey: null, tt: 0,",
    'stateNew': "newName: '',",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); const b = blank('Note ' + (s.items.length + s.trash.length + 1)); b.folder = s.folder; if (APP()) APP().put(b); this.go('count', { items: [b].concat(s.items), cur: b.id, act: b.blocks[0].id, focusId: b.blocks[0].id, focusAt: 'end', undo: [], redo: [] }); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, act: null, focusId: null, undo: [], redo: [] }); this.say('Example note added');"),
        ("v.sheetTitle = { new: 'New note', rename: 'Rename note',", "v.sheetTitle = { new: 'New note', style: 'Style', rename: 'Rename note',"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'style' ? 760 : 620;"),
        ("toastPos: s.sheet || s.focus ? 'top:88px' : 'bottom:100px',", "toastPos: s.sheet || s.screen === 'count' ? 'top:88px' : 'bottom:100px',"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], nb = (x.blocks || []).length;
      return { name: x.name, sub: noteSnippet(x), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 64,
        bg: on ? '#EFEAE2' : '#FFFFFF', border: on ? '#8A7352' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#8A7352' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, act: null, focusId: null, undo: [], redo: [] }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Share note', icon: 'M12 3v12M8 7l4-4 4 4M5 13v7h14v-7', color: '#16201C', go: () => { const t = noteText(it); this.setState({ kebab: false }); if (APP() && APP().shareText) APP().shareText(it.name, t); else { try { navigator.clipboard.writeText(t); } catch (e) {} this.say('Note copied'); } } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this note?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('notes_page.html'),
    'newSheet': '',
    'extraSheets': R('notes_sheets.html'),
    'headJs': common.common_head() + R('notes_head.js'),
    'pageJs': R('notes_page.js'),
}
out, n = shell.build(cfg)
print('wrote', out, n)
