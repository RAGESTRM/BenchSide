"""Helpers shared by the new-tool builds (counter, equation, notes): the common head lines from med_head.js."""
from pathlib import Path
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()


def common_head():
    med = R('med_head.js').split('\n')
    want = ('const hap ', 'const APP ', 'const SUP ', 'const sup ', 'const num ', 'const fmt ', 'const NAV ', 'const IC ',
            'const FCOL ', 'let uid', 'const nid ', 'const KC ')
    out, found = [], 0
    for i, l in enumerate(med):
        if l.startswith(want):
            found += 1; out.append(l); j = i + 1
            while j < len(med) and med[j].startswith(' '):
                out.append(med[j]); j += 1
    assert found == len(want), found
    return '\n'.join(out) + '\n'
