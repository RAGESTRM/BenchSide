import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

TINT, ACC, INK, SOFT = '#E2EEF6', '#2F7FB0', '#1F5F86', '#C7DDEC'
def blue(t):
    return t.replace('#965A0B', INK).replace('#FBF3E3', TINT)
def fill(t):
    return t.replace('@@TINT@@', TINT).replace('@@ACC@@', ACC).replace('@@INK@@', INK).replace('@@SOFT@@', SOFT)

cfg = {
    'file': 'Ladders', 'key': 'ladder', 'title': 'Ladders',
    'icon': 'M6 3v18M18 3v18M6 7h12M6 11h12M6 15h12M6 19h12',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'guideLead': '<b>Check a ladder, size a band.</b> DNA, protein and RNA ladders with their band sizes, your own ladders, and a sizer that reads an unknown band off your gel.',
    'page': fill(R('ladders_page.html')),
    'sheets': fill(R('ladders_sheets.html')),
    'pad': blue(R('pad.html')),
    'sheetTitles': "{ edit: 'Your ladder' }", 'sheetMax': "{ edit: 780 }",
    'headJs': R('ladders_head.js'),
    'methods': '''  openPad(key, val, title, sign) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null && val !== '', padTitle: title, expOn: false, expTxt: '', padSign: !!sign }); }
  padWrite(key, val) { const s = this.state, i = key.indexOf(':'), k = key.slice(0, i), id = key.slice(i + 1), lid = s.cur;
    if (val != null && val < 0) { this.setState({ pad: null }); this.say('A distance cannot be negative'); return; }
    if (k === 'd') { const nd = Object.assign({}, s.dist || {}); nd[lid] = Object.assign({}, nd[lid] || {}); if (val == null) delete nd[lid][id]; else nd[lid][id] = val; this.setState({ dist: nd, pad: null }); return; }
    if (k === 'u') { const nu = Object.assign({}, s.unk || {}); nu[lid] = (nu[lid] || []).map(u => (u.id === id ? Object.assign({}, u, { d: val }) : u)); this.setState({ unk: nu, pad: null }); return; }
    this.setState({ pad: null }); }
''',
    'toolJs': R('pad.js') + '\n' + fill(R('ladders_tool.js')),
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
