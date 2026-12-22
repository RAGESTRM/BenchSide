// ---------- periodic table ----------
const CATS = [
  { id: 'alk', short: 'Alkali', name: 'Alkali metals', bg: '#FCE4E1', bd: '#E59F9D', dot: '#D9534F' },
  { id: 'ae', short: 'Alkaline earth', name: 'Alkaline earth metals', bg: '#FCEBE0', bd: '#E6B89C', dot: '#E07A43' },
  { id: 'tr', short: 'Transition', name: 'Transition metals', bg: '#FAF0D7', bd: '#E2C882', dot: '#D4A017' },
  { id: 'pt', short: 'Post-transition', name: 'Post-transition metals', bg: '#E2F1E6', bd: '#9CCBA9', dot: '#3E9B5C' },
  { id: 'met', short: 'Metalloids', name: 'Metalloids', bg: '#DEF0EE', bd: '#8DC6C2', dot: '#2B908F' },
  { id: 'nm', short: 'Nonmetals', name: 'Reactive nonmetals', bg: '#E2EEF7', bd: '#9CC3DE', dot: '#2F7FB0' },
  { id: 'hal', short: 'Halogens', name: 'Halogens', bg: '#DCF3F4', bd: '#8BD2DC', dot: '#2CA6B8' },
  { id: 'ng', short: 'Noble gases', name: 'Noble gases', bg: '#E7E8F8', bd: '#AEB1E6', dot: '#5B62C4' },
  { id: 'la', short: 'Lanthanides', name: 'Lanthanides', bg: '#F8E3EE', bd: '#DFAAC5', dot: '#C24A84' },
  { id: 'ac', short: 'Actinides', name: 'Actinides', bg: '#ECE4F2', bd: '#C2AED4', dot: '#7E57A0' }
];
const CATM = Object.fromEntries(CATS.map(c => [c.id, c]));
const PREDICTED = { 104: 1, 113: 1, 115: 1 };
const ELNOTE = {
  2: 'Helium has no melting point at normal pressure. The 0.95 K listed is the melting point under about 2.5 MPa (roughly 25 atm).',
  6: 'Carbon sublimes at normal pressure instead of melting, so the melting and boiling values listed are approximate and depend on the form (graphite or diamond).',
  33: 'Arsenic sublimes at about 887 K at normal pressure. The 1090 K melting point was measured under high pressure (about 3.7 MPa, roughly 36 atm).'
};
const EL = ELD.map(r => ({ z: r[0], sym: r[1], name: r[2], group: r[3], period: r[4], block: r[5], cat: r[6], mass: r[7], rad: r[8], cfg: r[9], en: r[10], mp: r[11], bp: r[12] }));
const BYSYM = Object.fromEntries(EL.map(e => [e.sym, e]));
const massStr = e => (e.rad ? '[' + e.mass + ']' : String(e.mass));
const posOf = e => {
  if (e.group === 0) return { col: e.cat === 'la' ? e.z - 57 + 3 : e.z - 89 + 3, row: e.cat === 'la' ? 10 : 11 };
  return { col: e.group, row: e.period + 1 };
};
const tstr = k => { if (k == null) return null; const c = k - 273.15; const f = x => String(Math.abs(x) >= 1000 ? Math.round(x) : +x.toFixed(1)); return f(k) + ' K · ' + f(c).replace('-', '−') + ' °C'; };
// formula -> molar mass. Accepts brackets, hydrate dots (· • * .), and a trailing charge, which is ignored.
function formulaMass(src) {
  const s = String(src || '').replace(/\s+/g, '').replace(/[⁺⁻][0-9]*$|[0-9]*[+-]$/, '').replace(/[₀-₉]/g, d => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
  if (!s) throw new Error('Type a formula, for example NaCl or CuSO4*5H2O.');
  const parts = s.split(/[·•*.]/); let total = 0; const counts = {};
  for (const part of parts) {
    const m = /^(\d+(?:\.\d+)?)?(.+)$/.exec(part); if (!m) throw new Error('Could not read “' + part + '”.');
    const mult = m[1] ? Number(m[1]) : 1, body = m[2]; let i = 0;
    const num = () => { const nm = /^\d+(?:\.\d+)?/.exec(body.slice(i)); if (!nm) return 1; i += nm[0].length; return Number(nm[0]); };
    const group = () => {
      const c = {};
      while (i < body.length) {
        const ch = body[i];
        if (ch === '(' || ch === '[') { i++; const inner = group(); const close = body[i]; if (close !== ')' && close !== ']') throw new Error('A bracket is not closed.'); i++; const n = num(); for (const k in inner) c[k] = (c[k] || 0) + inner[k] * n; }
        else if (ch === ')' || ch === ']') return c;
        else { const em = /^[A-Z][a-z]?/.exec(body.slice(i)); if (!em || !BYSYM[em[0]]) throw new Error('No element starts at “' + body.slice(i, i + 3) + '”. Element symbols need a capital letter first.'); i += em[0].length; const n = num(); c[em[0]] = (c[em[0]] || 0) + n; }
      }
      return c;
    };
    const c = group(); if (i < body.length) throw new Error('Unexpected “' + body[i] + '”.');
    for (const k in c) { counts[k] = (counts[k] || 0) + c[k] * mult; total += BYSYM[k].mass * c[k] * mult; }
  }
  return { mass: total, counts };
}
const GUIDE = [
  ['What is this tool for?', 'A pocket periodic table for the bench. Look up an element, compare groups, or type a formula and get its molar mass for a buffer or a stock solution.'],
  ['How do I use the table?', 'Swipe sideways to see every group. Tap a tile to open its details. A category chip fades every other element, and the search box does the same. Search by name, symbol, category or atomic number. A number matches only that atomic number.'],
  ['How does the molar mass tab work?', 'Type a formula such as NaCl, Ca(OH)2 or C4H11NO3. For a hydrate, put * or a dot between the parts: CuSO4*5H2O. Element symbols need a capital first letter. A charge at the end is ignored. “Use in Molarity” sends the result to the Molarity calculator as MW.'],
  ['What do the square brackets mean?', 'Elements with no stable isotope have no standard atomic weight. The number in brackets is the mass number of a long-lived isotope. Molar masses that include one of these are only as good as that isotope choice.'],
  ['Where do the values come from?', 'Atomic weights follow the IUPAC abridged standard values. Melting points, boiling points and Pauling electronegativities are common handbook values (for example the CRC Handbook). Handbooks disagree on the boiling points of some metals, such as nickel and yttrium, by up to about 400 K, so check one before you quote them. Values for rutherfordium, nihonium and moscovium are predictions.'],
  ['Why are some values blank?', 'Noble gases mostly have no electronegativity, and most superheavy elements have never had a melting or boiling point measured.']
];
function TOOL_STATE() { return { view: 'table', q: '', cat: null, el: null, formula: '' }; }
