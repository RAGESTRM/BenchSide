import sys
sys.path.insert(0, '/home/claude/tools')
import toolshell
from common import R

cfg = {
    'file': 'Amino', 'key': 'amino', 'title': 'Amino acids',
    'icon': 'M12 3v5M12 8l-5 3v6l5 3 5-3v-6zM7 11l5 3 5-3',
    'tint': '#F3E4F4', 'accent': '#A24BB0', 'ink': '#6B2A76', 'soft': '#E6C6EA',
    'guideLead': '<b>The 20 standard amino acids, offline.</b> Masses, charges, codons and a drawing of each, grouped by side chain.',
    'page': R('aa_page.html'),
    'sheets': R('aa_sheets.html'),
    'sheetTitles': "{ aa: 'Amino acid' }", 'sheetMax': "{ aa: 800 }",
    'headJs': R('aa_struct.js') + R('aa_head.js'),
    'methods': '',
    'toolJs': R('aa_tool.js'),
}
out, n = toolshell.build(cfg)
print('wrote', out, n)
