import subprocess
import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

subprocess.run([sys.executable, '/home/claude/tools/gen_seq_page.py'], check=True)
TINT, ACC, INK, SOFT = '#F6E3EC', '#C24A84', '#8A2F5B', '#EDCADB'
def fill(t):
    return t.replace('@@TINT@@', TINT).replace('@@ACC@@', ACC).replace('@@INK@@', INK).replace('@@SOFT@@', SOFT)
def pink(t):
    return t.replace('#965A0B', INK).replace('#FBF3E3', TINT)

cfg = {
    'file': 'Sequence', 'key': 'sequence', 'title': 'Sequence',
    'icon': 'M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M8.5 6.5h7M8.5 17.5h7M10 12h4',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'guideLead': '<b>Primers, genes and proteins in one place.</b> Tm with your own salt and magnesium, reading frames, translation, mass, pI and concentration from A280.',
    'page': fill(R('seq_page.html')), 'sheets': '', 'pad': pink(R('pad.html')),
    'headJs': R('seq_head.js'),
    'methods': '''  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null && val !== '', padTitle: title, expOn: false, expTxt: '', padSign: false }); }
  padWrite(key, val) { const may = key === 'nmol' || key === 'a280', zero = key === 'mg' || key === 'dntp' || key === 'a280';
    if (val == null) { this.setState(may ? { pad: null, [key]: null } : { pad: null }); return; }
    if (val < 0 || (val === 0 && !zero)) { this.setState({ pad: null }); this.say('Enter a value above zero'); return; }
    this.setState({ pad: null, [key]: val }); }
  bsOpen(o) { if (o && o.open) { const t = String(o.open); this.setState({ tab: ['primer', 'dna', 'protein'].includes(t) ? t : this.state.tab }); } }
''',
    'toolJs': R('pad.js') + '\n' + fill(R('seq_tool.js')) + "    return [{ label: 'Start over', icon: IC.reset, go: () => { hap(8); this.setState(Object.assign(TOOL_STATE(), { tab: s.tab })); } }];\n",
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
