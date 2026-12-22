"""Builder for single-page tools (no saved-items list): header, nav, kebab menu, sheets, guide, dialog and toast
come from the same CellCount markup the list tools use, so every tool looks identical."""
import re, sys
sys.path.insert(0, '/home/claude/tools')
import common
from pathlib import Path
SRC = Path('/home/claude/design/project/CellCount.dc.html')
L = SRC.read_text().split('\n')
f = lambda s, start=0: next(i for i, l in enumerate(L) if i >= start and s in l)
seg = lambda a, b: '\n'.join(L[a:b])

BASE = r'''
class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = Object.assign({ sheet: null, menuFor: null, kebab: false, dlg: null, toast: null, guideOpen: 0 }, TOOL_STATE());
    this.boardKey = '@@KEY@@';
  }
  say(m) { clearTimeout(this.tt); this.setState({ toast: m }); this.tt = setTimeout(() => this.setState({ toast: null }), 1800); }
  ask(title, body, okLabel, ok, danger) { this.setState({ dlg: { title, body, okLabel, ok, danger: danger !== false }, menuFor: null, kebab: false }); }
  clip(t, msg) { const no = () => this.say('Could not copy. Select the text and copy it by hand.'); try { navigator.clipboard.writeText(t).then(() => this.say(msg), no); } catch (e) { no(); } }
  renderVals() {
    const s = this.state, sh = s.sheet;
    const v = { noop: () => {}, toast: s.toast, toastPos: sh ? 'top:88px' : 'bottom:100px',
      goBack: () => { hap(8); if (APP()) APP().back(); else this.say('Back to Tools'); },
      openKebab: () => { hap(8); this.setState({ kebab: true, menuFor: null }); },
      nav: NAV.map((n, i) => ({ label: n[0], icon: n[1], cur: i === 2 ? 'page' : 'false', color: i === 2 ? '#16201C' : '#5A6862', bg: i === 2 ? '@@TINT@@' : 'transparent', line: i === 2 ? '#16201C' : 'transparent', pick: () => { hap(8); if (APP()) APP().go(['home', 'protocols', 'tools', 'calc-molarity', 'settings'][i]); else this.say(n[0]); } })) };
    const extra = this.tool(v, s) || [];
    const menu = [{ label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) }].concat(extra.map(m => ({ label: m.label, icon: m.icon, color: m.color || '#16201C', go: () => { this.setState({ kebab: false }); m.go(); } })));
    v.menuOpen = !!s.kebab; v.menu = menu; v.menuTop = 84; v.closeMenu = () => this.setState({ menuFor: null, kebab: false });
    v.sheetOpen = !!sh; v.closeSheet = () => this.setState({ sheet: null });
    v.sheetTitle = Object.assign({ guide: '@@TITLE@@ guide' }, SHEET_TITLES)[sh] || ''; v.sheetMax = sh === 'guide' ? 700 : (SHEET_MAX[sh] || 620);
    v.isGuideSheet = sh === 'guide';
    v.guide = GUIDE.map((g, i) => ({ q: g[0], a: g[1], open: s.guideOpen === i, rot: s.guideOpen === i ? 180 : 0, toggle: () => this.setState({ guideOpen: s.guideOpen === i ? -1 : i }) }));
    v.dlg = !!s.dlg; if (s.dlg) { v.dlgTitle = s.dlg.title; v.dlgBody = s.dlg.body; v.dlgOkLabel = s.dlg.okLabel; v.dlgOkBg = s.dlg.danger ? '#C8323C' : '#965A0B'; v.dlgCancel = () => this.setState({ dlg: null }); v.dlgOk = () => { const f = s.dlg.ok; this.setState({ dlg: null }); f(); }; }
    return v;
  }
}
'''

def build(cfg):
    iRoot = f('<div style="width:390px;height:844px;')
    head = seg(0, iRoot).replace('<title>Cell Counter</title>', '<title>%s</title>' % cfg['title'])
    root = L[iRoot].replace('<div style="width:390px;', '<div data-bs-root="%s" style="width:390px;' % cfg['key'])
    hue = lambda t: (t.replace('#E5F1E9', cfg['tint']).replace('#3E9B5C', cfg['accent']).replace('#2C7547', cfg['ink']).replace('#CFE3D5', cfg['soft']))
    iH, iHe = f('<header'), f('</header>')
    hdr = L[iH:iHe + 1]
    back = next(l for l in hdr if 'aria-label="Back"' in l)
    keb = next(l for l in hdr if 'aria-label="More options"' in l)
    header = '\n'.join([hue(hdr[0]), back,
        '    <div style="flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px">',
        '      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="%s"/></svg>' % (cfg['accent'], cfg['icon']),
        '      <span style="font-weight:700;font-size:20px">%s</span>' % cfg['title'],
        '    </div>', keb, '  </header>'])
    nav = hue(seg(f('<nav aria-label="Sections"'), f('</nav>') + 1))
    iM = f('<sc-if value="{{menuOpen}}"'); menu = seg(iM, f('</sc-if>', iM) + 1)
    iS = f('<sc-if value="{{sheetOpen}}"'); iNew = f('<sc-if value="{{isNewSheet}}"')
    sheet_open = seg(iS, iNew)
    iG = f('<sc-if value="{{isGuideSheet}}"'); iD = f('<sc-if value="{{dlg}}"')
    guide = hue(seg(iG, iD))
    guide = re.sub(r'<b>Count cells on a hemocytometer.*?</div>', cfg['guideLead'] + '</div>', guide, flags=re.S)
    assert 'Count cells' not in guide
    iT = f('<sc-if value="{{toast}}"'); dlg = seg(iD, iT); toast = seg(iT, f('</sc-if>', iT) + 1)
    markup = '\n'.join([head, root, '', header, '', cfg['page'], '', nav, '', menu, '', sheet_open, cfg.get('sheets', ''), guide, dlg, toast, cfg.get('pad', ''), '</div>', '</x-dc>'])
    assert 'disabled="{{' not in markup
    base = BASE.replace('@@KEY@@', cfg['key']).replace('@@TINT@@', cfg['tint']).replace('@@TITLE@@', cfg['title'])
    js = common.common_head() + cfg['headJs'] + 'const SHEET_TITLES = %s, SHEET_MAX = %s;\n' % (cfg.get('sheetTitles', '{}'), cfg.get('sheetMax', '{}')) + base
    js = js.rstrip()[:-1].rstrip() + '\n' + cfg.get('methods', '') + '\n  tool(v, s) {\n' + cfg['toolJs'] + '\n  }\n}\n'
    script = ("<script type=\"text/x-dc\" data-dc-script data-props='{\"$preview\":{\"width\":390,\"height\":844}}'>\n" + js + '</script>\n</body>\n</html>\n')
    out = Path('/home/claude/design/project/%s.dc.html' % cfg['file'])
    out.write_text(markup + '\n' + script)
    return out, len(markup) + len(script)
