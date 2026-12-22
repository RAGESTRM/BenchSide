import sys
sys.path.insert(0, '/home/claude/tools')
import shell, common
from common import R

TINT, ACC, INK, SOFT = '#E1E8F5', '#2F55A4', '#1D3B7A', '#C3D2EE'
# the shared number pad is drawn in the equation tool's orange; here it takes the curve tool's blue
def blue(t):
    return t.replace('#965A0B', '#24468E').replace('#FBF3E3', TINT)

cfg = {
    'file': 'Curve', 'title': 'Calibration curve', 'kind': 'curve', 'idPrefix': 'cv',
    'icon': 'M4 4v16h16M7 16c3 0 4-3 6-6s3-3 5-4',
    'tint': TINT, 'accent': ACC, 'ink': INK, 'soft': SOFT,
    'newLabel': 'New curve', 'exampleLabel': 'Example curve',
    'blurb': 'Fit a standard curve to your standards, then read unknown samples off it, with an uncertainty. Lines, S-curves, exponentials or your own formula.',
    'emptyArt': '<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true"><rect x="14" y="14" width="122" height="82" rx="14" fill="#FFFFFF" stroke="#16201C" stroke-width="2.5"/><path d="M30 80c18-2 26-14 40-30s26-18 42-22" fill="none" stroke="#2F55A4" stroke-width="4" stroke-linecap="round"/><g fill="#1D3B7A"><circle cx="34" cy="78" r="4"/><circle cx="56" cy="64" r="4"/><circle cx="78" cy="44" r="4"/><circle cx="100" cy="34" r="4"/><circle cx="116" cy="28" r="4"/></g></svg>',
    'words': [('No counts yet', 'No curves yet'), ('Tap counts to select', 'Tap curves to select'),
              ("'this count' : ids.length + ' counts'", "'this curve' : ids.length + ' curves'"),
              ("' count' : ' counts'", "' curve' : ' curves'"), ("' counts'", "' curves'"),
              ('Delete this count?', 'Delete this curve?'), ('Deleted counts', 'Deleted curves'),
              ("' counts moved to trash'", "' curves moved to trash'"), ("deleted counts will", 'deleted curves will'),
              ('Rename count', 'Rename curve'), ('Rename this count', 'Rename this curve'), ("New count'", "New curve'"),
              ('Cell counter guide', 'Calibration curve guide'), ('the counts inside', 'the curves inside'), ('The counts inside', 'The curves inside')],
    'guideLead': '<b>Standards in, unknowns out.</b> Type your standards, pick the kind of curve, and read your samples off it, with a 95% interval and a warning when a sample falls outside the standards.',
    'css': '',
    'cardArt': '''              <div style="flex:0 0 auto;width:{{it.mapW}}px;height:52px;border-radius:10px;border:2px solid #16201C;background:#E1E8F5;display:grid;place-items:center;overflow:hidden;box-sizing:border-box">
                <svg viewBox="0 0 64 44" width="{{it.svgW}}" height="40" aria-hidden="true"><path d="{{it.spark}}" fill="none" stroke="#2F55A4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="{{it.sdots}}" fill="none" stroke="#1D3B7A" stroke-width="4.4" stroke-linecap="round"/></svg>
              </div>
''',
    'listTop': '''      <sc-if value="{{notSelecting}}" hint-placeholder-val="{{true}}">
        <button class="press" onClick="{{openTables}}" style="flex:0 0 auto;min-height:60px;border-radius:16px;border:2px solid #16201C;background:#E1E8F5;font:inherit;text-align:left;padding:8px 14px;color:#16201C;display:flex;align-items:center;gap:12px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D3B7A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-8"/></svg><span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:700">Tables, stats &amp; graphs</span><span style="display:block;font-size:13px;color:#3D4944;line-height:1.3">Paste a table, plot it, run tests</span></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </sc-if>''',
    'state': "tab: 'curve', pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '', padSign: true, fmTxt: null, impDs: null, impX: 0, impY: [],",
    'stateNew': "newName: '', newPre: 0,",
    'logic': [
        ("v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: 'Count ' + (s.items.length + s.trash.length + 1), newType: 'large' }); };",
         "v.openNew = () => { hap(8); this.setState({ sheet: 'new', newName: '', newPre: 0 }); }; v.openTables = () => { hap(8); if (APP()) APP().go('data'); };"),
        ("this.go('count', { items: [e].concat(s.items), cur: e.id, setupOpen: false }); this.say('Example count added');",
         "this.go('count', { items: [e].concat(s.items), cur: e.id, tab: 'curve' }); this.say('Example curve added');"),
        ("v.sheetTitle = { new: 'New curve', rename: 'Rename curve',", "v.sheetTitle = { new: 'New curve', opts: 'Curve options', details: 'Fit details', formula: 'Formula', import: 'From a table', rename: 'Rename curve',"),
        ("v.sheetMax = sh === 'guide' ? 700 : 620;", "v.sheetMax = sh === 'guide' || sh === 'new' || sh === 'import' ? 760 : 680;"),
        ("toastPos: s.sheet || s.focus ? 'top:88px' : 'bottom:100px',", "toastPos: s.sheet || s.screen === 'count' ? 'top:88px' : 'bottom:100px',"),
        ("  renderVals() {", "  openPad(key, val, title) { hap(8); this.setState({ pad: key, padTxt: val == null ? '' : String(val), padFresh: val != null && val !== '', padTitle: title, expOn: false, expTxt: '', padSign: true }); }\n"
         "  padWrite(key, val) {\n"
         "    const i = key.indexOf(':'), k = key.slice(0, i), id = key.slice(i + 1);\n"
         "    if (k === 'px' || k === 'py') { this.edit(n => { const p = n.pts[+id]; if (p) p[k === 'px' ? 'x' : 'y'] = val; }, { pad: null }); return; }\n"
         "    if (k === 'sv') { this.edit(n => { const t = n.samples.find(z => z.id === id); if (t) t.val = val; }, { pad: null }); return; }\n"
         "    if (k === 'sd') { this.edit(n => { const t = n.samples.find(z => z.id === id); if (t) t.dil = val != null && val > 0 ? val : 1; }, { pad: null }); return; }\n"
         "    if (k === 'cp') { this.edit(n => { n.customParams = n.customParams || {}; if (val != null) n.customParams[id] = val; n.fitted = false; }, { pad: null }); return; }\n"
         "    this.setState({ pad: null }); }\n  renderVals() {"),
    ],
    'items': '''    v.items = list.map((x, k) => {
      const on = !!s.sel[x.id], f = cfFit(x), MN = (MODELS.find(m => m[0] === x.model) || MODELS[0])[1];
      let spark = '', sdots = '';
      try { const pts = (f.all || []).filter(p => isFinite(p.x) && isFinite(p.y));
        if (pts.length) { const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), dx = (x1 - x0) || 1, dy = (y1 - y0) || 1;
          const X = a => 4 + (a - x0) / dx * 56, Y = a => 40 - (a - y0) / dy * 36;
          sdots = pts.map(p => 'M' + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1) + 'h0').join('');
          if (f.ok) { for (let i = 0; i <= 24; i++) { const a = x0 + dx * i / 24, b = f.f(a); if (isFinite(b)) spark += (spark ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Math.max(1, Math.min(43, Y(b))).toFixed(1); } } } } catch (e) {}
      return { name: x.name, sub: MN + (f.ok && f.r2 != null ? ' · R² ' + cfNum(f.r2, 4) : ' · no fit yet'), delay: Math.min(k, 8) * 40,
        dir: grid ? 'column' : 'row', align: grid ? 'center' : 'left', mapW: grid ? 92 : 72, svgW: grid ? 80 : 60, spark, sdots,
        bg: on ? '#E1E8F5' : '#FFFFFF', border: on ? '#2F55A4' : '#16201C',
        aria: x.name + (s.selecting ? (on ? ', selected' : ', not selected') : ', open'),
        showMore: !s.selecting, showCheck: s.selecting, checkBg: on ? '#2F55A4' : '#FFFFFF', checkOp: on ? 1 : 0, moreAria: 'Options for ' + x.name,
        open: () => { hap(8); if (s.selecting) { this.setState({ sel: Object.assign({}, s.sel, { [x.id]: !on }) }); return; } this.go('count', { cur: x.id, tab: 'curve' }); },
        more: () => { hap(10); this.setState({ menuFor: x.id, kebab: false }); } };
    });
''',
    'itemMenu': '''      menu = isCount ? [
        { label: 'Tool guide', icon: IC.guide, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 }) },
        { label: 'Rename', icon: IC.pen, color: '#16201C', go: () => this.setState({ kebab: false, sheet: 'rename', renameVal: it.name }) },
        { label: 'Share summary', icon: 'M12 3v12M8 7l4-4 4 4M5 13v7h14v-7', color: '#16201C', go: () => { const t = cvSummary(it, cfFit(it)); this.setState({ kebab: false }); if (APP() && APP().shareText) APP().shareText(it.name, t); else { try { navigator.clipboard.writeText(t); } catch (e) {} this.say('Summary copied'); } } },
        { label: 'Delete', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this curve?', '“' + it.name + '” goes to the trash. You can restore it from there.', 'Delete', () => { const id = it.id; this.go('list'); this.trashIds([id]); }) }
      ] : [''',
    'page': R('curve_page.html'),
    'newSheet': R('curve_new.html'),
    'extraSheets': R('curve_sheets.html'),
    'pad': blue(R('pad.html')),
    'headJs': common.common_head() + R('curve_fit.js') + R('curve_head.js'),
    'pageJs': blue(R('pad.js')) + '\n' + R('curve_page.js'),
}
out, n = shell.build(cfg)
print('wrote', out, n)
