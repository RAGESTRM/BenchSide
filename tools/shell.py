"""Build a tool board from the shared list shell in CellCount.dc.html plus a tool's own page.

The shell gives every tool the same list, folders, trash, select/move, kebab menus,
sheets (new, rename, folder, move, trash, guide), dialog and toast.
"""
import re
from pathlib import Path

SRC = Path('/home/claude/design/project/CellCount.dc.html')
P = Path('/home/claude/tools/parts')


def _lines(L, a, b):
    return '\n'.join(L[a - 1:b])


def shell():
    src = SRC.read_text()
    L = src.split('\n')
    def f(s):
        return next(i + 1 for i, l in enumerate(L) if s in l)
    iCount = f('<!-- ===================== COUNT PAGE')
    iNav = f('<nav aria-label="Sections"')
    iFocus = f('<!-- ===================== FOCUS MODE')
    iPop = f('<!-- ===================== POPUPS')
    iNew = f('<sc-if value="{{isNewSheet}}"')
    iRen = f('<sc-if value="{{isRenameSheet}}"')
    iScript = f('<script type="text/x-dc"')
    iCls = f('class Component extends DCLogic')
    return {
        'head': _lines(L, 1, iCount - 1),
        'nav': _lines(L, iNav, iFocus - 1),
        'popups': _lines(L, iPop, iNew - 1),
        'tail_sheets': _lines(L, iRen, iScript - 1),
        'cls': _lines(L, iCls, len(L)),
    }


def build(cfg):
    sh = shell()
    head, nav, popups, tail, cls = sh['head'], sh['nav'], sh['popups'], sh['tail_sheets'], sh['cls']

    # ---- colours: green (cell counter) -> this tool's hue
    def hue(t):
        return (t.replace('#E5F1E9', cfg['tint']).replace('#3E9B5C', cfg['accent'])
                 .replace('#2C7547', cfg['ink']).replace('#CFE3D5', cfg['soft']))
    head, nav, popups, tail = map(hue, (head, nav, popups, tail))

    # ---- header: title and icon
    old_icon = ('<path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/></svg>\n'
                '        <span style="font-weight:700;font-size:20px;white-space:nowrap;'
                'overflow:hidden;text-overflow:ellipsis">Cell Counter</span>')
    assert old_icon in head
    head = head.replace(old_icon, '<path d="%s"/></svg>\n        <span style="font-weight:700;'
                        'font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">%s</span>'
                        % (cfg['icon'], cfg['title']))
    head = head.replace('<title>Cell Counter</title>', '<title>%s</title>' % cfg['title'])
    head = head.replace('>New count</button>', '>%s</button>' % cfg['newLabel'])
    head = head.replace('Example count<span', '%s<span' % cfg['exampleLabel'])
    head = head.replace('Count cells on a hemocytometer square by square. BenchSide works out '
                        'the concentration for you.', cfg['blurb'])
    head = re.sub(r'<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true">.*?</svg>',
                  cfg['emptyArt'], head, flags=re.S)
    # card thumbnail: tools that aren't grid-shaped draw their own
    if cfg.get('cardArt'):
        head = re.sub(r'              <div style="flex:0 0 auto;width:\{\{it\.mapW\}\}px;.*?\n              </div>\n',
                      cfg['cardArt'], head, flags=re.S)
    head = head.replace('@keyframes focusIn', cfg.get('css', '') + '@keyframes focusIn')

    # ---- noun
    def noun(t):
        for a, b in cfg['words']:
            t = t.replace(a, b)
        return t
    head, nav, popups, tail = map(noun, (head, nav, popups, tail))
    tail = tail.replace('<b>Count cells on a hemocytometer, square by square.</b> Pick the cell size, '
                        'tap each cell you see (or type the counts), set your dilution, and BenchSide '
                        'gives the concentration, the total in your sample and notes on count quality.',
                        cfg['guideLead'])

    if cfg.get('listTop'):
        mk = '<sc-if value="{{notSelecting}}" hint-placeholder-val="{{true}}">'
        assert mk in head
        head = head.replace(mk, cfg['listTop'] + '\n      ' + mk, 1)
    if cfg.get('extraSheets'):
        mk = '<sc-if value="{{isGuideSheet}}"'
        assert mk in tail
        tail = tail.replace(mk, cfg['extraSheets'] + '\n        ' + mk, 1)
    if cfg.get('pad'):
        end = '</div>\n</x-dc>'
        assert end in tail
        tail = tail.replace(end, cfg['pad'] + '\n' + end, 1)
    if cfg.get('navHide'):
        nav = '<sc-if value="{{%s}}" hint-placeholder-val="{{true}}">\n%s\n</sc-if>' % (cfg['navHide'], nav)
    markup = '\n\n'.join([head, cfg['page'], nav, popups + '\n' + cfg['newSheet'], tail])

    # ---- logic
    cls = noun(cls)
    cls = cls.replace("APP().list('cellcount')", "APP().list('%s')" % cfg['kind'])
    cls = cls.replace("nid('c')", "nid('%s')" % cfg['idPrefix'])
    cls = cls.replace("bg: i === 2 ? '#E5F1E9' : 'transparent'", "bg: i === 2 ? '%s' : 'transparent'" % cfg['tint'])
    cls = cls.replace("bg: curF === f.id ? '#E5F1E9' : '#FFFFFF'", "bg: curF === f.id ? '%s' : '#FFFFFF'" % cfg['tint'])
    cls = cls.replace("bg: s.newType === k ? '#E5F1E9' : '#FFFFFF'", "bg: s.newType === k ? '%s' : '#FFFFFF'" % cfg['tint'])
    # state: swap the count-page keys for the tool's own
    cls = re.sub(r"      mode: 'tap', side: 'live'.*?lastGen: 0,\n", '      ' + cfg['state'] + '\n', cls, flags=re.S)
    cls = cls.replace("newName: '', newType: 'large',", cfg.get('stateNew', "newName: '',"))
    # drop the hemocytometer helpers
    cls = re.sub(r"  counts\(it\).*?\n  renderVals\(\) \{", "  renderVals() {", cls, flags=re.S)
    for a, b in cfg['logic']:
        assert a in cls, 'missing in shell logic: ' + a[:90]
        cls = cls.replace(a, b)
    # list cards
    old_items = re.search(r"    v\.items = list\.map\(\(x, k\) => \{.*?\n    \}\);\n", cls, flags=re.S).group(0)
    cls = cls.replace(old_items, cfg['items'])
    # kebab for an open item
    old_k = re.search(r"      menu = isCount \? \[.*?\n      \] : \[", cls, flags=re.S).group(0)
    cls = cls.replace(old_k, cfg['itemMenu'])
    cls = re.sub(r"    v\.newTypes = .*?\n", "", cls)
    cls = re.sub(r"    v\.createNew = .*?\n", "", cls)
    i = cls.index("    // ---------- count page ----------")
    cls = cls[:i] + cfg['pageJs'] + "\n  }\n}\n"

    script = ("<script type=\"text/x-dc\" data-dc-script data-props='{\"$preview\":{\"width\":390,"
              "\"height\":844}}'>\n" + cfg['headJs'] + cls + '</script>\n</body>\n</html>\n')
    out = Path('/home/claude/design/project/%s.dc.html' % cfg['file'])
    # the app opens an item by id or name, or starts a new one named after something (a plate component)
    hook = ("  bsOpen(o) { const s = this.state; if (!o) return;\n"
            "    if (o.open) { const it = s.items.find(i => i.id === o.open) || s.items.find(i => i.name === o.open); if (it) { this.go('count', { cur: it.id }); return; } }\n"
            "    if (o.create) { const e = blank(o.create); if (APP()) APP().put(e); this.go('count', { items: [e].concat(s.items), cur: e.id }); } }\n")
    anchor = '  go(screen, extra) {'
    assert anchor in script
    if 'bsOpen(o)' not in script: script = script.replace(anchor, hook + anchor, 1)
    out.write_text(markup + '\n' + script)
    return out, len(markup + script)
