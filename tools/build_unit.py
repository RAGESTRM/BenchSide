import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

cfg = {
    'file': 'Unit', 'key': 'unit', 'title': 'Unit converter',
    'icon': 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7',
    'tint': '#E7EBF1', 'accent': '#5B6F8F', 'ink': '#34445F', 'soft': '#CDD6E4',
    'guideLead': '<b>Convert the units you meet at the bench.</b> Volume, mass, concentration, molar, percent, temperature and centrifuge speed, with your own rotors.',
    'page': R('unit_page.html'),
    'sheets': R('unit_sheets.html') + '\n' + R('round_sheet.html'),
    'pad': R('pad.html'),
    'sheetTitles': "{ unit: 'Choose a unit', round: 'Rounding', rotors: 'Save my own rotor', rotpick: 'Choose a rotor' }",
    'sheetMax': "{ rotors: 760, rotpick: 760 }",
    'headJs': R('eq_engine.js') + R('unit_head.js'),
    'methods': '''  openPad(key, val, title, sign) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null && val !== '', padTitle: title, expOn: false, expTxt: '', padSign: !!sign }); }
  padWrite(key, val) { const s = this.state, m = s.mode;
    if (key === 'val') { const nd = Object.assign({}, s.data); nd[m] = Object.assign({}, nd[m], { val: val == null ? '' : String(val) }); this.setState({ data: nd, pad: null }); return; }
    if (val != null && val <= 0) { this.setState({ pad: null }); this.say('Enter a number above 0'); return; }
    const t = val == null ? '' : String(val);
    if (key === 'mw') this.setState({ mw: t, pad: null }); else if (key === 'rpm') this.setState({ rpm: t, solve: 'rcf', pad: null }); else if (key === 'rcf') this.setState({ rcf: t, solve: 'rpm', pad: null });
    else if (key === 'cr') this.setState({ customR: t, pad: null }); else if (key === 'rr') this.setState({ rr: t, pad: null }); else this.setState({ pad: null }); }
''',
    'toolJs': R('pad.js') + '\n' + R('unit_tool.js'),
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
