// ---------- custom equations ----------
const TEMPLATES = [
  { id: 'dil', name: 'Dilution (C₁V₁ = C₂V₂)', expr: 'V1 = C2 * V2 / C1', vals: { C1: 10, C2: 1, V2: 100 }, units: { C1: 'mM', C2: 'mM', V2: 'mL', result: 'mL' }, notes: 'Volume of stock (V1) to dilute to the final concentration (C2) and volume (V2).' },
  { id: 'insert', name: 'Insert mass for ligation', expr: 'insert_ng = vector_ng * (insert_bp / vector_bp) * ratio', vals: { vector_ng: 50, vector_bp: 3000, insert_bp: 1000, ratio: 3 }, units: { vector_ng: 'ng', vector_bp: 'bp', insert_bp: 'bp', result: 'ng' }, notes: 'Insert needed for a chosen insert : vector molar ratio. The lengths matter, not just the mass.' },
  { id: 'molar', name: 'Mass to weigh from molarity', expr: 'mass_g = M * V_L * MW', vals: { M: 0.05, V_L: 0.5, MW: 58.44 }, units: { M: 'M', V_L: 'L', MW: 'g/mol', result: 'g' }, notes: 'Molarity × volume in litres × molar mass.' },
  { id: 'pct', name: 'Percent (w/v) solution', expr: 'mass_g = pct / 100 * vol_mL', vals: { pct: 5, vol_mL: 500 }, units: { pct: '%', vol_mL: 'mL', result: 'g' }, notes: 'Grams of solute for a w/v percentage, assuming a water-like solution.' },
  { id: 'a260', name: 'DNA concentration from A260', expr: 'conc = A260 * 50 * dilution', vals: { A260: 0.4, dilution: 10 }, units: { result: 'ng/µL' }, notes: 'Double-stranded DNA: an A260 of 1 is about 50 ng/µL. Use 40 for RNA, 33 for single-stranded DNA.' },
  { id: 'beer', name: 'Beer–Lambert concentration', expr: 'c = A / (epsilon * path_cm)', vals: { A: 0.5, epsilon: 6000, path_cm: 1 }, units: { epsilon: 'M⁻¹cm⁻¹', path_cm: 'cm', result: 'M' }, notes: 'Concentration from absorbance, extinction coefficient and path length.' },
  { id: 'cfu', name: 'Colony count to CFU/mL', expr: 'cfu_mL = colonies * dilution_factor / vol_plated_mL', vals: { colonies: 45, dilution_factor: 100000, vol_plated_mL: 0.1 }, units: { vol_plated_mL: 'mL', result: 'CFU/mL' }, notes: 'Dilution factor is how many times the sample was diluted before plating (10⁵ for a 10⁻⁵ plate).' },
  { id: 'double', name: 'Doubling time', expr: 'Td = t * ln(2) / ln(N / N0)', vals: { t: 24, N: 800000, N0: 100000 }, units: { t: 'h', result: 'h' }, notes: 'Time for the population to double, from two counts taken t apart.' },
  { id: 'seed', name: 'Cells to seed', expr: 'cells = target_per_mL * vol_mL', vals: { target_per_mL: 200000, vol_mL: 12 }, units: { vol_mL: 'mL', result: 'cells' }, notes: 'Total cells needed for a target density in the given medium volume.' },
  { id: 'rcf', name: 'RCF from rpm', expr: 'RCF = 1.118e-5 * r_cm * rpm^2', vals: { r_cm: 8.5, rpm: 4000 }, units: { r_cm: 'cm', result: '× g' }, notes: 'Use your rotor’s maximum radius (r_max, from its manual) for the top force.' },
  { id: 'blank', name: 'Blank equation', expr: '', vals: {}, units: {}, notes: '' }
];
const TPL_SUB = t => t.expr ? t.expr.replace(/\*/g, '×').replace(/\//g, '÷') : 'Start from an empty formula';
const UNIT_CHIPS = ['', 'µL', 'mL', 'L', 'ng', 'µg', 'mg', 'g', 'µM', 'mM', 'M', '%', 'bp', 'cm', 'rpm', '× g', 'h', 'min', '°C'];
const blank = (name, tpl) => { const t = tpl || TEMPLATES[TEMPLATES.length - 1]; const vals = {}; Object.keys(t.vals).forEach(k => { vals[k] = String(t.vals[k]); });
  return { id: nid('eq'), kind: 'equation', name, folder: null, expr: t.expr, unit: (t.units && t.units.result) || '', values: vals, units: Object.assign({}, t.units || {}), locks: {}, solve: null, target: '', rnd: { mode: 'auto', n: 3 }, notes: t.notes || '', edited: Date.now() }; };
const example = () => blank('Insert mass for ligation', TEMPLATES[1]);
const numOf = x => { if (x === '' || x == null) return null; const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; };
const decOf = x => { const m = /\.(\d+)/.exec(String(x)); return m ? m[1].length : 0; };
const NUMV = (A, it) => { const o = {}; (A.vars || []).forEach(k => { o[k] = numOf((it.values || {})[k]); }); return o; };
// the working, with the typed values put in: 100 × 3 = 300
const eqShow = (n, vals, pr) => { pr = pr || 0;
  const wrap = (s, p) => p < pr ? '(' + s + ')' : s;
  if (n.n !== undefined) return n.n === Math.PI ? 'π' : n.n === Math.E ? 'e' : String(+n.n.toPrecision(10));
  if (n.v !== undefined) return vals[n.v] != null ? String(vals[n.v]) : n.v;
  if (n.u) return wrap('−' + eqShow(n.u, vals, 3), 3);
  if (n.p) return eqShow(n.p, vals, 5) + '%';
  if (n.f) return n.f + '(' + eqShow(n.a, vals, 0) + ')';
  if (n.b === '+' || n.b === '-') return wrap(eqShow(n.l, vals, 1) + (n.b === '+' ? ' + ' : ' − ') + eqShow(n.r, vals, 2), 1);
  if (n.b === '*' || n.b === '/') return wrap(eqShow(n.l, vals, 2) + (n.b === '*' ? ' × ' : ' ÷ ') + eqShow(n.r, vals, 3), 2);
  return wrap(eqShow(n.l, vals, 5) + '^' + eqShow(n.r, vals, 4), 4); };
const GUIDE = [
  ['What is this tool for?', 'Save a formula you use again and again, then fill in the numbers. Variables are the names you type, so C1 * V1 / C2 asks for C1, V1 and C2.'],
  ['How do I write a formula?', 'Use + − × ÷ ^ and brackets, with sqrt, ln, log, exp, sin, cos, tan and abs. Put one output name before = if you want it labelled (mass_g = M * V_L * MW). The letters pi and e are the constants; any other name, including E or PI, is a variable.'],
  ['Can I solve for a different variable?', 'Yes. Under Result, tap the variable you want to find. BenchSide asks for the result you are aiming for and works the unknown out. If two answers fit (a square, say) it tells you.'],
  ['What does the padlock do?', 'A locked value cannot be nudged, typed over or cleared by Reset values. Lock things that should not change, like a molar mass.'],
  ['What do the arrows do?', 'The arrows change the last digit you typed: 100 steps by 1, 2.5 by 0.1, 0.05 by 0.01.'],
  ['What goes in the copied summary?', 'Copy result gives the number alone. Share summary gives the formula, every value with its unit, and the result.']
];

const pretty = t => String(t || '').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
// one place that works everything out: the result, a solved variable, the working line and any note
const eqCalc = it => {
  const A = eqParse(it.expr), rnd = it.rnd || { mode: 'auto', n: 3 };
  const o = { A, solveV: null, name: A.lhs || 'Result', text: '—', unit: it.unit || '', note: '', working: '', ok: false, num: null };
  if (!A.ok) return o;
  const sv = A.vars.includes(it.solve) ? it.solve : null; o.solveV = sv;
  const vals = NUMV(A, it);
  try {
    if (!sv) { const r = eqEval(A.ast, vals); o.num = r; o.text = eqFmt(r, rnd); o.working = eqShow(A.ast, vals) + ' = ' + o.text; o.ok = true; }
    else {
      o.name = sv; o.unit = (it.units || {})[sv] || '';
      const tg = numOf(it.target);
      if (tg == null) { o.note = 'Enter the result you want to reach.'; return o; }
      const miss = A.vars.find(k => k !== sv && vals[k] == null); if (miss) { o.note = 'Enter “' + miss + '”.'; return o; }
      const r = eqSolve(A.ast, vals, sv, tg); o.num = r.x; o.text = eqFmt(r.x, rnd); o.ok = true;
      o.working = (A.lhs || 'Result') + ' = ' + eqFmt(tg, { mode: 'auto' }) + ' when ' + sv + ' = ' + o.text;
      if (r.many) o.note = 'More than one value fits. Showing the smallest positive one.';
    }
  } catch (e) { o.note = e.message; }
  return o;
};
const eqSummary = it => {
  const c = eqCalc(it), A = c.A, lines = [it.name, pretty(it.expr)], U = it.units || {};
  A.vars.forEach(k => { if (k === c.solveV) return; const x = numOf((it.values || {})[k]); lines.push(k + ' = ' + (x == null ? '—' : eqFmt(x, { mode: 'auto' })) + (U[k] ? ' ' + U[k] : '')); });
  if (c.solveV) { const tg = numOf(it.target); lines.push((A.lhs || 'Result') + ' = ' + (tg == null ? '—' : eqFmt(tg, { mode: 'auto' })) + (it.unit ? ' ' + it.unit : '')); }
  lines.push(c.name + ' = ' + c.text + (c.unit ? ' ' + c.unit : ''));
  if (it.notes) lines.push('', it.notes);
  return lines.join('\n');
};
const stepOf = str => { const n = parseFloat(str); if (/e/i.test(String(str)) && isFinite(n) && n !== 0) return Math.pow(10, Math.floor(Math.log10(Math.abs(n)))); return Math.pow(10, -decOf(str)); };
const LOCK_ON = 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2', LOCK_OFF = 'M7 11V8a5 5 0 0 1 9.6-1.6M5 11h14v10H5z';
const KEYS = [['sin','cos','tan','ln','log'],['sqrt','exp','π','e','%'],['(',')','^','=','⌫'],['7','8','9','×','÷'],['4','5','6','−','‹'],['1','2','3','+','›']];
