"""Timer tool board (Timer | Stopwatch | Alarm). Not a saved-items list, so it doesn't use the list shell,
but it borrows the shell's header, nav, menu, sheet, guide, dialog and toast markup so they look identical."""
import re, sys
sys.path.insert(0, '/home/claude/tools')
import wheel
from pathlib import Path
SRC = Path('/home/claude/design/project/CellCount.dc.html')
P = Path('/home/claude/tools/parts')
R = lambda n: (P / n).read_text()
L = SRC.read_text().split('\n')
f = lambda s, start=0: next(i for i, l in enumerate(L) if i >= start and s in l)
seg = lambda a, b: '\n'.join(L[a:b])

TINT, ACC, INK, SOFT = '#DDEFEB', '#1F7A6B', '#145247', '#BFE3DA'
hue = lambda t: t.replace('#E5F1E9', TINT).replace('#3E9B5C', ACC).replace('#2C7547', INK).replace('#CFE3D5', SOFT)

# <head>, styles, root (marked so scroll resets can find it)
iRoot = f('<div style="width:390px;height:844px;')
head = seg(0, iRoot).replace('<title>Cell Counter</title>', '<title>Timer</title>')
head = head.replace('@keyframes focusIn', '@keyframes bannerIn{from{opacity:0;transform:translateY(-24px)}}\n@keyframes focusIn')
root = L[iRoot].replace('<div style="width:390px;', '<div data-bs-root="timer" style="width:390px;')

# header: back, centred icon + title, kebab
iH, iHe = f('<header'), f('</header>')
hdr = L[iH:iHe + 1]
back = next(l for l in hdr if 'aria-label="Back"' in l)
keb = next(l for l in hdr if 'aria-label="More options"' in l)
header = '\n'.join([hue(hdr[0]), back,
    '    <div style="flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px">',
    '      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z"/></svg>' % ACC,
    '      <span style="font-weight:700;font-size:20px">Timer</span>',
    '    </div>', keb, '  </header>'])

nav = seg(f('<nav aria-label="Sections"'), f('</nav>') + 1)
iM = f('<sc-if value="{{menuOpen}}"'); menu = seg(iM, f('</sc-if>', iM) + 1)
iS = f('<sc-if value="{{sheetOpen}}"'); iNew = f('<sc-if value="{{isNewSheet}}"')
sheet_open = seg(iS, iNew)
iG = f('<sc-if value="{{isGuideSheet}}"'); iD = f('<sc-if value="{{dlg}}"')
guide_close = hue(seg(iG, iD))
guide_close = re.sub(r'<b>Count cells on a hemocytometer.*?</div>', '<b>Timers, a stopwatch and alarms in one place.</b> Run as many timers as you need side by side, each with its own name and colour.</div>', guide_close, flags=re.S)
iT = f('<sc-if value="{{toast}}"'); dlg = seg(iD, iT)
toast = seg(iT, f('</sc-if>', iT) + 1)
assert 'Count cells' not in guide_close

banner = '''  <sc-if value="{{banner}}" hint-placeholder-val="{{false}}">
    <div role="alert" style="position:absolute;top:86px;left:14px;right:14px;z-index:96;background:#FFFFFF;border:2px solid #16201C;border-radius:22px;box-shadow:0 14px 34px rgba(22,32,28,.25);padding:10px 10px 10px 12px;display:flex;align-items:center;gap:12px;animation:bannerIn 300ms cubic-bezier(.2,1.2,.4,1) backwards">
      <span style="flex:0 0 46px;height:46px;border-radius:50%;background:#F3E3A6;border:2px solid #16201C;display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16201C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{bannerIcon}}"/></svg></span>
      <span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:700">{{bannerTitle}}</span><span style="display:block;font-size:14px;color:#3D4944;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{bannerSub}}</span></span>
      <button class="press" onClick="{{dismissBanner}}" aria-label="Dismiss" style="flex:0 0 48px;height:48px;border-radius:50%;border:2px solid #16201C;background:#16201C;display:grid;place-items:center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>
    </div>
  </sc-if>'''

markup = '\n'.join([head, root, '', header, '', R('timer_page.html'), '', nav, '', menu, '', sheet_open, R('timer_sheets.html'), guide_close, dlg, toast, banner, '</div>', '</x-dc>'])
for var in ('nWheels', 'aWheels', 'eWheels'):
    markup = markup.replace('@@WHEEL:%s@@' % var, wheel.markup(var, TINT))
assert '@@WHEEL' not in markup
# disabled="{{x}}" would disable even when false; handlers refuse with a toast instead
assert 'disabled="{{' not in markup
script = ("<script type=\"text/x-dc\" data-dc-script data-props='{\"$preview\":{\"width\":390,\"height\":844}}'>\n" + R('timer.js').replace('class Component extends DCLogic {', wheel.HELPERS + 'class Component extends DCLogic {').replace('  componentDidMount() {', wheel.METHOD + '  componentDidMount() {') + '</script>\n</body>\n</html>\n')
out = Path('/home/claude/design/project/Timer.dc.html')
out.write_text(markup + '\n' + script)
print('wrote', out, len(markup) + len(script))
