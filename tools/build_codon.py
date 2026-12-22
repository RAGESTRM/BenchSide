import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

cfg = {
    'file': 'Codon', 'key': 'codon', 'title': 'Codon wheel',
    'icon': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v5M12 16v5M3 12h5M16 12h5',
    'tint': '#EFE8F6', 'accent': '#8C5BB5', 'ink': '#5E3A80', 'soft': '#DCCCEB',
    'guideLead': '<b>Look up what a codon codes for.</b> A wheel and a table for five genetic codes, with start and stop codons marked, in RNA or DNA letters.',
    'page': R('codon_page.html'),
    'sheets': R('codon_sheets.html'),
    'sheetTitles': "{ code: 'Genetic code' }", 'sheetMax': "{ code: 780 }",
    'headJs': R('codon_head.js') + "const GUIDE = CGUIDE;\n",
    'methods': '',
    'toolJs': R('codon_tool.js').replace('@@SOFT@@', '#DCCCEB').replace('@@TINT@@', '#EFE8F6'),
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
