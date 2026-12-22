"""Last pass over every approved board (run after any build_*.py): user text never gets cut to one line.

Names, summaries and labels that used to be cut with "…" on one line now wrap onto a second
line (and only then shorten). Idempotent. usage: python finish.py [Board ...]
"""
import re, sys
from pathlib import Path

D = Path('/home/claude/design/project')
BOARDS = ['CellCount', 'BloodCount', 'Dilution', 'MasterMix', 'MediumBuffer', 'Main', 'Protocols', 'Timer', 'CellCulture', 'PlateMaps']
ELL = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
CLAMP = 'white-space:normal;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere;line-height:1.2'
# bindings whose text wraps to two lines instead of being cut on one
WRAP = ['curName', 'f.name', 'it.name', 'tr.name', 'setupSummary', 'sp.summary', 'tl.sub', 'padTitle', 'vs.vesLabel',
        'r.name', 'b.name', 'it.label', 'c.name', 'lk.label', 'si.name', 't.name', 'a.name', 'bannerSub', 'tl.value']


def fix(s):
    n = 0
    def rep(m):
        nonlocal n
        tag, attrs, body = m.group(1), m.group(2), m.group(3)
        if body.strip() not in ['{{%s}}' % b for b in WRAP] or ELL not in attrs:
            return m.group(0)
        n += 1
        attrs = attrs.replace(ELL, CLAMP)
        if body.strip() == '{{curName}}':
            attrs = attrs.replace('font-size:20px;', 'font-size:18px;')
        return '<%s%s>%s' % (tag, attrs, body)
    s = re.sub(r'<(span|div)((?:\s[^>]*)?)>([^<]*)', rep, s)
    # the title button in the header is the rename target: keep it a full glove-sized tap target
    s, k = re.subn(r'(aria-label="Rename this [^"]*" onClick="\{\{openRename\}\}" style="flex:1;)(?!min-height)', r'\1min-height:44px;', s)
    return s, n + k


if __name__ == '__main__':
    for b in (sys.argv[1:] or BOARDS):
        p = D / ('%s.dc.html' % b)
        s, n = fix(p.read_text())
        p.write_text(s)
        print(b, 'wrapped', n)
