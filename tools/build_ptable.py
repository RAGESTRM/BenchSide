import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

cfg = {
    'file': 'Ptable', 'key': 'ptable', 'title': 'Periodic table',
    'icon': 'M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM9.5 12h5M12 9.5v5M15 15h5v5h-5z',
    'tint': '#DDF1F6', 'accent': '#2A8CA6', 'ink': '#14566A', 'soft': '#BFE2EC',
    'guideLead': '<b>All 118 elements, plus molar mass from a formula.</b> Built for the bench, with tiles you can hit with gloves on.',
    'page': R('pt_page.html'),
    'sheets': R('pt_sheets.html'),
    'sheetTitles': "{ el: 'Element' }", 'sheetMax': "{ el: 800 }",
    'headJs': R('pt_data.js') + R('pt_head.js'),
    'methods': "  bsOpen(o) { if (o && o.open) { const z = +o.open; if (EL.some(e => e.z === z)) this.setState({ view: 'table', sheet: 'el', el: z }); } }\n",
    'toolJs': R('pt_tool.js').replace('@@SOFT@@', '#BFE2EC').replace('@@TINT@@', '#DDF1F6').replace('@@INK@@', '#14566A'),
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
