// ---------- unit converter ----------
const MODES = [['vol', 'Volume'], ['mass', 'Mass'], ['conc', 'Concentration'], ['molar', 'Molar'], ['pct', '% and ppm'], ['temp', 'Temperature'], ['rpm', 'RPM and RCF']];
const UNITS = {
  vol: { nL: 1e-6, 'µL': 1e-3, mL: 1, dL: 100, L: 1000 },
  mass: { pg: 1e-9, ng: 1e-6, 'µg': 1e-3, mg: 1, g: 1000, kg: 1e6 },
  conc: { 'ng/L': 1e-6, 'µg/L': 1e-3, 'mg/L': 1, 'g/L': 1000, 'ng/mL': 1e-3, 'µg/mL': 1, 'mg/mL': 1000, 'g/mL': 1e6, 'ng/µL': 1, 'µg/µL': 1000, 'mg/µL': 1e6, 'g/µL': 1e9 },
  pct: { '% w/v': 10000, ppm: 1, ppb: 0.001 },
  temp: { C: 'C', F: 'F', K: 'K' }
};
// molar mode: molar units are mol/L, mass units are g/L; crossing between them needs the molar mass
const MOLAR = { M: 1, mM: 1e-3, 'µM': 1e-6, nM: 1e-9, pM: 1e-12 };
const MASSV = { 'g/L': 1, 'mg/mL': 1, 'µg/mL': 1e-3, 'ng/µL': 1e-3, 'µg/µL': 1, 'ng/mL': 1e-6, 'mg/L': 1e-3, 'µg/L': 1e-6 };
UNITS.molar = Object.assign({}, MOLAR, MASSV);
const DEF = { vol: ['mL', 'µL'], mass: ['mg', 'g'], conc: ['mg/mL', 'mg/L'], molar: ['mM', 'µM'], pct: ['% w/v', 'ppm'], temp: ['C', 'F'] };
const ulbl = (m, u) => m === 'temp' && u !== 'K' ? '°' + u : u;
const GUIDE = [
  ['What is this tool for?', 'Quick conversions for volume, mass, concentration, molar concentration, percent and ppm, temperature, and centrifuge speed. It works offline.'],
  ['How do I convert?', 'Tap the number to type it, pick the From and To units, and read the result below. The arrows change the number by 1. Swap flips the two units.'],
  ['How does the Molar tab work?', 'Molar to molar (mM to µM) needs nothing else. To go between a molar and a mass unit (mM to mg/mL) type the molar mass in g/mol, or tap Look up molar mass to work it out from a formula.'],
  ['What does % and ppm assume?', 'It assumes a dilute water-like solution: 1 % w/v is 10 mg/mL, which is 10 000 ppm. Other solvents and dense solutions differ.'],
  ['How do RPM and RCF work?', 'RCF = 1.118 × 10⁻⁵ × r × rpm², with r in cm. Pick a common rotor, save your own with its maximum radius (r_max) from the manual, or type a radius. Tap RPM or RCF to type it and the other box works itself out.'],
  ['What about rounding?', 'Auto shows up to 10 significant digits. Open Rounding to fix the decimal places or the significant figures instead.']
];
const UP = { vol: 'volume', mass: 'mass', conc: 'concentration', molar: 'concentration', pct: 'concentration', temp: 'temperature' };
const numS = x => { if (x === '' || x == null) return null; const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : null; };
const tempConv = (val, from, to) => { if (from === to) return val; const c = from === 'C' ? val : from === 'F' ? (val - 32) * 5 / 9 : val - 273.15; return to === 'C' ? c : to === 'F' ? c * 9 / 5 + 32 : c + 273.15; };
const tempFormula = (a, b) => a === b ? '' : ({ CF: '°F = °C × 9/5 + 32', FC: '°C = (°F − 32) × 5/9', CK: 'K = °C + 273.15', KC: '°C = K − 273.15', FK: 'K = (°F − 32) × 5/9 + 273.15', KF: '°F = (K − 273.15) × 9/5 + 32' })[a + b];
// Maximum radius in cm. Each one agrees with the maker's published top speed and top force for that rotor (tests/js/science.test.mjs checks them).
const ROTORS = [
  { id: 'k12', name: '12 × 1.5/2 mL tubes', sub: 'Mini, like Eppendorf F-45-12-11', r: 6 },
  { id: 'k18', name: '18 × 1.5/2 mL tubes', sub: 'Like Eppendorf FA-45-18-11', r: 7.7 },
  { id: 'k24', name: '24 × 1.5/2 mL tubes', sub: 'Like Eppendorf FA-45-24-11', r: 8.4 },
  { id: 'k30', name: '30 × 1.5/2 mL tubes', sub: 'Like Eppendorf FA-45-30-11', r: 9.5 },
  { id: 'f15', name: '15 mL tubes, fixed angle', sub: 'Eppendorf FA-45-6-30 with 15 mL adapter', r: 12 },
  { id: 'f50', name: '6 × 50 mL tubes, fixed angle', sub: 'Like Eppendorf FA-45-6-30', r: 12.3 },
  { id: 'pl', name: 'Plates, swing-out', sub: 'Like Eppendorf A-2-DWP', r: 14.7 },
  { id: 's62', name: 'Swing-out buckets, 4 × 250 mL', sub: 'Like Eppendorf A-4-62', r: 18 },
  { id: 's104', name: 'Swing-out buckets, 4 × 750 mL', sub: 'Like Eppendorf S-4-104', r: 18.9 }
];
const rcfOf = (r, rpm) => 1.118e-5 * r * rpm * rpm, rpmOf = (r, rcf) => Math.sqrt(rcf / (1.118e-5 * r));
// returns { ok, val, err, note }
const convert = (mode, x, from, to, mw) => {
  if (x == null) return { ok: false, err: '', note: 'Enter a value' };
  if (mode === 'temp') { const k = tempConv(x, from, 'K'); if (k < -1e-9) return { ok: false, err: 'Below absolute zero (0 K). No temperature can be that low.', note: '' }; return { ok: true, val: tempConv(x, from, to) }; }
  if (mode === 'molar') { const fm = from in MOLAR, tm = to in MOLAR;
    if (fm === tm) return { ok: true, val: x * UNITS.molar[from] / UNITS.molar[to] };
    if (!mw || mw <= 0) return { ok: false, err: '', note: 'Enter the molar mass in g/mol' };
    const gl = fm ? x * MOLAR[from] * mw : x * MASSV[from];
    return { ok: true, val: tm ? gl / mw / MOLAR[to] : gl / MASSV[to] }; }
  return { ok: true, val: x * UNITS[mode][from] / UNITS[mode][to] };
};
function TOOL_STATE() { return { mode: 'vol', data: { vol: { val: '', from: 'mL', to: 'µL' }, mass: { val: '', from: 'mg', to: 'g' }, conc: { val: '', from: 'mg/mL', to: 'mg/L' }, molar: { val: '', from: 'mM', to: 'µM' }, pct: { val: '', from: '% w/v', to: 'ppm' }, temp: { val: '', from: 'C', to: 'F' } },
  mw: '', rnd: { mode: 'auto', n: 3 }, rotors: [], rot: 'custom', customR: '', rpm: '', rcf: '', solve: 'rcf', rname: '', rr: '', unitFor: null,
  pad: null, padTxt: '', padFresh: false, padTitle: '', expOn: false, expTxt: '' }; }
