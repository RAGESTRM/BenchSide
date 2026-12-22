// ---------- calibration curves ----------
const MODELS = [['linear', 'Line'], ['exp', 'Exponential'], ['hill', 'S-curve (4PL)'], ['custom', 'Own formula']];
const MODEL_NOTE = { linear: 'y = m·x + b. Good for Bradford, BCA and other straight-line assays.', exp: 'y = a·e^(b·x). Growth or decay.', hill: 'Four-parameter logistic. Good for ELISA and dose-response curves. Needs at least 4 points and a clear bend.', custom: 'Any formula in x. Names other than x, pi and e become parameters you can fit.' };
const PRESETS = [
  { id: 'bsa', name: 'Protein standards (line)', sub: '6 standards · straight-line fit', model: 'linear', xLabel: 'Protein (µg/mL)', yLabel: 'A595',
    pts: [[0, 0.02], [25, 0.18], [50, 0.34], [75, 0.51], [100, 0.67], [125, 0.82]], samples: [{ name: 'Unknown sample', dir: 'yx', val: 0.3, dil: 1 }] },
  { id: 'elisa', name: 'ELISA (S-curve)', sub: '7 standards · 4-parameter fit', model: 'hill', xLabel: 'Concentration (ng/mL)', yLabel: 'A450',
    pts: [[0, 0.08], [1, 0.12], [3, 0.28], [10, 0.75], [30, 1.62], [100, 2.24], [300, 2.45]], samples: [{ name: 'Sample A', dir: 'yx', val: 1.15, dil: 1 }] },
  { id: 'mm', name: 'Michaelis–Menten (own formula)', sub: 'Vmax·x / (Km + x), fitted', model: 'custom', customExpr: 'Vmax * x / (Km + x)', customParams: { Vmax: 120, Km: 15 }, fitted: true, xLabel: '[S] (mM)', yLabel: 'Rate (µM/min)',
    pts: [[2, 14], [5, 29], [10, 47], [25, 74], [50, 92], [100, 105]], samples: [{ name: 'Rate at 20 mM', dir: 'xy', val: 20, dil: 1 }] },
  { id: 'blank', name: 'Blank line', sub: 'Start with 2 empty points', model: 'linear', xLabel: '', yLabel: '', pts: [[null, null], [null, null]], samples: [{ name: 'Sample 1', dir: 'yx', val: null, dil: 1 }] }
];
const blank = (name, pre) => { pre = pre || PRESETS[3];
  return { id: nid('cv'), kind: 'curve', name, folder: null, model: pre.model, forceOrigin: false, logX: false, logY: false, ci: true, sig: 4, xLabel: pre.xLabel || '', yLabel: pre.yLabel || '',
    customExpr: pre.customExpr || '', customParams: Object.assign({}, pre.customParams || {}), fitted: !!pre.fitted, notes: '',
    pts: pre.pts.map(p => ({ x: p[0], y: p[1] })), samples: pre.samples.map(s => Object.assign({ id: nid('s') }, s)), example: pre.id !== 'blank', edited: Date.now() }; };
const example = () => blank('Protein standards', PRESETS[0]);
const GUIDE = [
  ['What is this tool for?', 'Fit a standard curve, then read unknown samples off it. Use a line for Bradford or BCA, an S-curve for ELISA, an exponential for growth, or your own formula (Michaelis–Menten, say).'],
  ['How do I enter standards?', 'Tap a number to type it. Each row is one measurement, so replicates are just extra rows at the same x. Tap the tick on a row to leave an outlier out of the fit. “From a table” pulls columns from a table in Tables & graphs and averages replicate columns.'],
  ['How do I read an unknown?', 'Add an unknown, type its signal, and BenchSide gives the amount, with a 95% interval, and your dilution factor applied. It warns you when the signal is outside your standards.'],
  ['How much should I trust R²?', 'R² says how closely the curve follows your points. With very few points it can be 1 by accident, so BenchSide tells you when there are too few. Look at the Residuals view too: a pattern means another model fits better.'],
  ['What does “through zero” do?', 'It forces the line through x = 0, y = 0. R² is then measured against the mean of y, so it comes out lower than the figure a spreadsheet gives for a zero-intercept line.'],
  ['What are the ± values?', 'Standard errors of each fitted value, and an approximate 95% interval on the unknown. They need more points than fitted values.'],
  ['Tables, statistics and charts', 'Tap “Tables, stats & graphs” on the list to paste or import a table, plot it, and run tests. Curves and tables sit together in this tool.']
];
const FUNC_CHIPS = ['x', 'a', 'b', '+', '−', '×', '÷', '^', '(', ')', 'ln(', 'exp(', 'log(', 'sqrt(', 'sin(', 'cos(', 'π'];
const isNum = v => v != null && v !== '' && isFinite(v);
const numOrNull = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const sg = (v, it) => cfNum(v, (it && it.sig) || 4);

// one unknown read off the curve (or a signal predicted from an amount)
function cvSample(it, fit, sm) {
  const o = { text: '—', sub: '', warn: '', x: null, y: null, ok: false };
  const val = numOrNull(sm.val), dil = numOrNull(sm.dil) || 1;
  if (val == null) { o.sub = 'Type a ' + (sm.dir === 'yx' ? 'signal' : 'amount') + ' to read it.'; return o; }
  if (!fit || !fit.ok) { o.sub = 'Fix the curve first.'; return o; }
  const xs = fit.valid.map(p => p.x), ys = fit.valid.map(p => p.y);
  if (sm.dir === 'xy') {
    const y = fit.f(val); if (!isFinite(y)) { o.sub = 'The curve has no value at that amount.'; return o; }
    o.x = val; o.y = y; o.ok = true; o.text = sg(y, it);
    if (xs.length && (val < Math.min.apply(null, xs) || val > Math.max.apply(null, xs))) o.warn = 'Outside your standards (' + sg(Math.min.apply(null, xs), it) + ' to ' + sg(Math.max.apply(null, xs), it) + '). This is extrapolated.';
    return o;
  }
  const x0 = fit.inv(val);
  if (!isFinite(x0)) { o.sub = fit.model === 'hill' ? 'That signal is beyond the curve’s plateaus, so it cannot be read.' : 'No amount on the curve gives that signal.'; return o; }
  const u = fit.unc ? fit.unc(val) : null, r = x0 * dil;
  o.x = x0; o.y = val; o.ok = true; o.text = sg(r, it);
  o.sub = (u != null && isFinite(u) ? '± ' + sg(u * dil, it) + ' (95%)' : '') + (dil !== 1 ? (u != null ? ' · ' : '') + 'with ×' + sg(dil, it) + ' dilution' : '');
  if (ys.length) { const lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys); if (val < lo) o.warn = 'Below your lowest standard. This is extrapolated.'; else if (val > hi) o.warn = 'Above your highest standard. Dilute and measure again.'; }
  return o;
}
// plain text for sharing
function cvSummary(it, fit) {
  const L = [it.name, MODELS.find(m => m[0] === it.model)[1] + (it.model === 'linear' && it.forceOrigin ? ' through zero' : '')];
  if (fit && fit.ok) { L.push(fit.eq); (fit.paramList || []).forEach(p => L.push(p.name + ' = ' + sg(p.val, it) + (p.se != null ? ' ± ' + sg(p.se, it) : ''))); if (fit.r2 != null) L.push('R² = ' + cfNum(fit.r2, 5) + ' (' + fit.valid.length + ' points)'); }
  else L.push((fit && fit.err) || 'No fit yet');
  if (it.pts.some(p => isNum(p.x) && isNum(p.y))) { L.push('', (it.xLabel || 'x') + '\t' + (it.yLabel || 'y')); it.pts.forEach(p => { if (isNum(p.x) && isNum(p.y)) L.push(p.x + '\t' + p.y + (p.off ? '\t(left out)' : '')); }); }
  const rows = it.samples.map(sm => ({ sm, r: cvSample(it, fit, sm) })).filter(o => o.r.ok);
  if (rows.length) { L.push('', 'Unknowns'); rows.forEach(o => L.push(o.sm.name + ': ' + o.r.text + (o.r.sub ? ' ' + o.r.sub : '') + (o.r.warn ? ' [' + o.r.warn + ']' : ''))); }
  return L.join('\n');
}

// ---------- chart ----------
function cvTicks(lo, hi, log) {
  if (log) { const a = Math.floor(Math.log10(lo)), b = Math.ceil(Math.log10(hi)), o = []; for (let e = a; e <= b; e++) o.push(Math.pow(10, e)); return o; }
  const span = hi - lo; if (!(span > 0)) return [lo];
  const raw = span / 5, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag, step = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * mag, o = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + step * 1e-9; t += step) o.push(+t.toPrecision(12)); return o;
}
function cvDomain(vals, log, zero) {
  const v = vals.filter(a => isFinite(a) && (!log || a > 0)); if (!v.length) return log ? [1, 10] : [0, 1];
  let lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
  if (log) { lo = Math.pow(10, Math.floor(Math.log10(lo))); hi = Math.pow(10, Math.ceil(Math.log10(hi))); if (lo === hi) hi = lo * 10; return [lo, hi]; }
  if (zero && lo >= 0 && lo < 0.35 * hi) lo = 0;
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.05; return [lo === 0 && zero ? 0 : lo - pad, hi + pad];
}
const tickText = v => { const a = Math.abs(v); return a !== 0 && (a >= 1e5 || a < 1e-3) ? cfNum(v, 2) : String(+v.toPrecision(4)); };
function cvChart(it, fit, tab, W, H, forExport) {
  const M = { l: 50, r: 12, t: 12, b: 46 }, pw = W - M.l - M.r, ph = H - M.t - M.b;
  const all = fit && fit.all ? fit.all : [], resid = tab === 'resid';
  const okPt = p => !(it.logX && p.x <= 0) && !(!resid && it.logY && p.y <= 0);
  const shown = all.filter(okPt), hidden = all.length - shown.length;
  const reads = it.samples.map(sm => ({ sm, r: cvSample(it, fit, sm) })).filter(o => o.r.ok && !resid && okPt({ x: o.r.x, y: o.r.y }));
  const xv = shown.map(p => p.x).concat(reads.map(o => o.r.x));
  const rs = resid && fit && fit.ok ? shown.map(p => p.y - fit.f(p.x)) : [];
  let yv = resid ? rs.concat([0]) : shown.map(p => p.y).concat(reads.map(o => o.r.y));
  const xd = cvDomain(xv, it.logX, true);
  let yd = resid ? (() => { const m = Math.max.apply(null, rs.map(Math.abs).concat([1e-9])) * 1.25; return [-m, m]; })() : cvDomain(yv, it.logY && !resid, true);
  const sx = x => it.logX ? M.l + (Math.log10(x) - Math.log10(xd[0])) / (Math.log10(xd[1]) - Math.log10(xd[0])) * pw : M.l + (x - xd[0]) / (xd[1] - xd[0]) * pw;
  const syl = !resid && it.logY;
  const sy = y => syl ? M.t + ph - (Math.log10(y) - Math.log10(yd[0])) / (Math.log10(yd[1]) - Math.log10(yd[0])) * ph : M.t + ph - (y - yd[0]) / (yd[1] - yd[0]) * ph;
  const r1 = n => +n.toFixed(1);
  const xt = cvTicks(xd[0], xd[1], it.logX).filter(t => t >= xd[0] - 1e-12 && t <= xd[1] + 1e-12), yt = cvTicks(yd[0], yd[1], syl).filter(t => t >= yd[0] - 1e-12 && t <= yd[1] + 1e-12);
  const o = { W, H, clip: { x: M.l, y: M.t, w: pw, h: ph }, hidden,
    gridV: xt.map(t => ({ x1: r1(sx(t)), y1: M.t, x2: r1(sx(t)), y2: M.t + ph })), gridH: yt.map(t => ({ x1: M.l, y1: r1(sy(t)), x2: M.l + pw, y2: r1(sy(t)) })),
    xTicks: xt.map(t => ({ x: r1(sx(t)), y: M.t + ph + 15, label: tickText(t) })), yTicks: yt.map(t => ({ x: M.l - 6, y: r1(sy(t) + 3.5), label: tickText(t) })),
    xTitle: { x: r1(M.l + pw / 2), y: H - 6, label: it.xLabel || 'x' }, yTitle: { x: 12, y: r1(M.t + ph / 2), label: resid ? 'Residual' : (it.yLabel || 'y') },
    zero: resid ? { x1: M.l, y1: r1(sy(0)), x2: M.l + pw, y2: r1(sy(0)) } : null, curve: '', band: '', dots: [], stems: [], reads: [] };
  if (!resid && fit && fit.ok) {
    const n = 140, a = xd[0], b = xd[1], seg = []; let d = '', pen = false;
    for (let i = 0; i <= n; i++) {
      const x = it.logX ? Math.pow(10, Math.log10(a) + (Math.log10(b) - Math.log10(a)) * i / n) : a + (b - a) * i / n; let y; try { y = fit.f(x); } catch (e) { y = NaN; }
      if (!isFinite(y) || (syl && y <= 0)) { pen = false; continue; }
      const px = sx(x), py = Math.max(-200, Math.min(H + 200, sy(y))); d += (pen ? 'L' : 'M') + r1(px) + ' ' + r1(py); pen = true;
    }
    o.curve = d;
    if (it.model === 'linear' && it.ci && fit.ci && !it.logX && !it.logY) {
      const up = [], dn = []; for (let i = 0; i <= 40; i++) { const x = a + (b - a) * i / 40, y = fit.f(x), c = fit.ci(x); up.push(r1(sx(x)) + ' ' + r1(sy(y + c))); dn.push(r1(sx(x)) + ' ' + r1(sy(y - c))); }
      o.band = 'M' + up.join('L') + 'L' + dn.reverse().join('L') + 'Z';
    }
  }
  shown.forEach((p, i) => { const yy = resid ? (fit && fit.ok ? p.y - fit.f(p.x) : 0) : p.y; o.dots.push({ cx: r1(sx(p.x)), cy: r1(sy(yy)), r: 4.5, fill: p.off ? '#FFFFFF' : (resid ? '#2F55A4' : '#2F55A4'), stroke: p.off ? '#7C8782' : '#1D3B7A', dash: p.off ? '2 2' : '0' });
    if (resid) o.stems.push({ x1: r1(sx(p.x)), y1: r1(sy(0)), x2: r1(sx(p.x)), y2: r1(sy(yy)) }); });
  reads.forEach(rd => { const px = r1(sx(rd.r.x)), py = r1(sy(rd.r.y)); o.reads.push({ px, py, h: { x1: M.l, y1: py, x2: px, y2: py }, vv: { x1: px, y1: py, x2: px, y2: M.t + ph }, label: rd.sm.name || 'Unknown' }); });
  return o;
}
// the same drawing as a stand-alone image, for saving
function cvSvgString(c, title) {
  const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), L = [];
  L.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + c.W * 2 + '" height="' + c.H * 2 + '" viewBox="0 0 ' + c.W + ' ' + c.H + '" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#FFFFFF"/>');
  L.push('<defs><clipPath id="k"><rect x="' + c.clip.x + '" y="' + c.clip.y + '" width="' + c.clip.w + '" height="' + c.clip.h + '"/></clipPath></defs>');
  c.gridV.concat(c.gridH).forEach(g => L.push('<line x1="' + g.x1 + '" y1="' + g.y1 + '" x2="' + g.x2 + '" y2="' + g.y2 + '" stroke="#E3E8E5"/>'));
  L.push('<rect x="' + c.clip.x + '" y="' + c.clip.y + '" width="' + c.clip.w + '" height="' + c.clip.h + '" fill="none" stroke="#16201C" stroke-width="1.2"/>');
  if (c.zero) L.push('<line x1="' + c.zero.x1 + '" y1="' + c.zero.y1 + '" x2="' + c.zero.x2 + '" y2="' + c.zero.y2 + '" stroke="#7C8782" stroke-dasharray="3 3"/>');
  L.push('<g clip-path="url(#k)">'); if (c.band) L.push('<path d="' + c.band + '" fill="#2F55A4" fill-opacity=".14"/>'); if (c.curve) L.push('<path d="' + c.curve + '" fill="none" stroke="#2F55A4" stroke-width="2.2"/>');
  c.stems.forEach(g => L.push('<line x1="' + g.x1 + '" y1="' + g.y1 + '" x2="' + g.x2 + '" y2="' + g.y2 + '" stroke="#9AA7C9"/>'));
  c.reads.forEach(g => L.push('<line x1="' + g.h.x1 + '" y1="' + g.h.y1 + '" x2="' + g.h.x2 + '" y2="' + g.h.y2 + '" stroke="#D07A22" stroke-dasharray="4 3"/><line x1="' + g.vv.x1 + '" y1="' + g.vv.y1 + '" x2="' + g.vv.x2 + '" y2="' + g.vv.y2 + '" stroke="#D07A22" stroke-dasharray="4 3"/><circle cx="' + g.px + '" cy="' + g.py + '" r="5" fill="#D07A22"/>'));
  c.dots.forEach(d => L.push('<circle cx="' + d.cx + '" cy="' + d.cy + '" r="4.5" fill="' + d.fill + '" stroke="' + d.stroke + '" stroke-width="1.5"/>'));
  L.push('</g>');
  c.xTicks.forEach(t => L.push('<text x="' + t.x + '" y="' + t.y + '" font-size="10" text-anchor="middle" fill="#3D4944">' + e(t.label) + '</text>'));
  c.yTicks.forEach(t => L.push('<text x="' + t.x + '" y="' + t.y + '" font-size="10" text-anchor="end" fill="#3D4944">' + e(t.label) + '</text>'));
  L.push('<text x="' + c.xTitle.x + '" y="' + c.xTitle.y + '" font-size="11" font-weight="700" text-anchor="middle" fill="#16201C">' + e(c.xTitle.label) + '</text>');
  L.push('<text transform="translate(' + c.yTitle.x + ' ' + c.yTitle.y + ') rotate(-90)" font-size="11" font-weight="700" text-anchor="middle" fill="#16201C">' + e(c.yTitle.label) + '</text>');
  if (title) L.push('<text x="' + c.clip.x + '" y="9" font-size="9" fill="#5A6862">' + e(title) + '</text>');
  L.push('</svg>'); return L.join('');
}
