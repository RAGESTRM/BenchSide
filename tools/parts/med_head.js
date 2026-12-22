const hap = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const APP = () => (typeof window !== 'undefined' && window.BSApp) || null;
const SUP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻' };
const sup = e => String(e).split('').map(c => SUP[c] || c).join('');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = (x, d) => { if (x == null || !isFinite(x)) return '—'; if (x === 0) return '0'; const a = Math.abs(x), e = Math.floor(Math.log10(a));
  if (e >= 6 || e <= -4) { const m = x / Math.pow(10, e); return (+m.toFixed(Math.min(d, 3))) + '×10' + sup(e); }
  const dd = a >= 100 ? Math.max(0, d - 2) : a >= 10 ? Math.max(0, d - 1) : d; return String(+x.toFixed(dd)); };
const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Molarity','M5 20l7-16 7 16M8.5 13h7'],['Settings','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1']];
const IC = { dup: 'M8 8h12v12H8zM4 16V4h12', sel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6', move: 'M3 6h6l2 2h10v11H3zM10 13h6M13 10l3 3-3 3', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', guide: 'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z', reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5', sort: 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3', view: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pen: 'M4 20h4L19 9l-4-4L4 16z' };
const FCOL = [['Lilac','#DCCDF0'],['Sky','#BFDCF0'],['Mint','#BFE3CB'],['Peach','#F6D3BE'],['Butter','#F3E3A6'],['Rose','#F2C7D8']];
const COLS = [['#EFE8F6','#8C5BB5'],['#E3F0A6','#6E7F12'],['#BFE3F0','#1F5F86'],['#F6D3BE','#C1532C'],['#F2C7D8','#C24A84'],['#BFE3CB','#2C7547'],['#F3E3A6','#8A6A0C'],['#E0F1F0','#236E6C']];
const SOLVENT_COL = '#BFE3F0';
// volumes in mL
const VU = { 'nL': 1e-6, 'µL': 1e-3, 'mL': 1, 'L': 1000 };
// concentrations: [kind, factor to base] — molar base M, mass base mg/mL, pct base %, fold base ×
const CU = { 'M': ['mol', 1], 'mM': ['mol', 1e-3], 'µM': ['mol', 1e-6], 'nM': ['mol', 1e-9],
  'mg/mL': ['mass', 1], 'µg/mL': ['mass', 1e-3], 'ng/µL': ['mass', 1e-3], 'g/L': ['mass', 1], '% w/v': ['mass', 10],
  '×': ['fold', 1], 'U/mL': ['act', 1] };
const CGROUPS = [['Fold and activity', ['×', 'U/mL'], 2], ['Molar', ['M', 'mM', 'µM', 'nM'], 4], ['Mass per volume', ['mg/mL', 'µg/mL', 'ng/µL', 'g/L', '% w/v'], 3]];
// amounts for a fixed addition
const AU = { 'ng': 1e-9, 'µg': 1e-6, 'mg': 1e-3, 'g': 1, 'nL': 1e-6, 'µL': 1e-3, 'mL': 1, 'L': 1000, 'Units': 1, 'Drops': 1, 'Pieces': 1 };
const AU_VOL = ['nL', 'µL', 'mL', 'L'];
const fmtVol = (mL, d, force) => { let u = force; if (!u || u === 'Auto') u = Math.abs(mL) >= 1000 ? 'L' : Math.abs(mL) >= 1 ? 'mL' : Math.abs(mL) >= 1e-3 ? 'µL' : 'nL'; return fmt(mL / VU[u], d) + ' ' + u; };
const fmtMass = (g, d, force) => { let u = force; if (!u || u === 'Auto') u = Math.abs(g) >= 1 ? 'g' : Math.abs(g) >= 1e-3 ? 'mg' : Math.abs(g) >= 1e-6 ? 'µg' : 'ng'; const f = { g: 1, mg: 1e-3, 'µg': 1e-6, ng: 1e-9 }[u] || 1; return fmt(g / f, d) + ' ' + u; };
const VOL_CYCLE = ['Auto', 'nL', 'µL', 'mL', 'L'], MASS_CYCLE = ['Auto', 'ng', 'µg', 'mg', 'g'];
// one shared list for Molarity, Medium / Buffer, Dilution and the periodic table: docs/js/reagents.js (tools/reagents)
const REAG = window.BenchReagents;
const LIBCATS = [['all', 'All']].concat(REAG.cats);
let uid = 0;
const nid = p => p + Date.now().toString(36) + (uid++);
const KINDS = [['stock', 'Stock', 'M9 3h6M10 3v13a2 2 0 0 0 4 0V3M10 11h4'], ['solid', 'Solid', 'M5 19l7-14 7 14z'], ['fixed', 'Fixed', 'M4 7h16v12H4zM8 7V4h8v3']];
const PRESETS = {
  pbs: { label: 'PBS 1×', sub: 'NaCl, KCl, Na₂HPO₄, KH₂PO₄ from solids', vol: 1000, volU: 'mL', cap: '#8C5BB5',
    comps: [['Sodium chloride', 'solid', 137, 'mM', 58.44, 0], ['Potassium chloride', 'solid', 2.7, 'mM', 74.55, 2], ['Disodium phosphate', 'solid', 10, 'mM', 141.96, 5], ['Monopotassium phosphate', 'solid', 1.8, 'mM', 136.09, 6]] },
  tae: { label: 'TAE 50×', sub: 'Tris base, acetic acid, EDTA', vol: 1000, volU: 'mL', cap: '#C1532C',
    comps: [['Tris base', 'solid', 2, 'M', 121.14, 3], ['EDTA disodium dihydrate', 'solid', 50, 'mM', 372.24, 1], ['Glacial acetic acid', 'fixed', 57.1, 'mL', null, 4]] },
  lb: { label: 'LB broth', sub: 'Tryptone, yeast extract, NaCl', vol: 1000, volU: 'mL', cap: '#8A6A0C',
    comps: [['Tryptone', 'fixed', 10, 'g', null, 6], ['Yeast extract', 'fixed', 5, 'g', null, 1], ['Sodium chloride', 'fixed', 10, 'g', null, 2]] },
  dmem: { label: 'Complete DMEM', sub: 'DMEM with 10% FBS and antibiotics', vol: 500, volU: 'mL', cap: '#2C7547',
    comps: [['FBS', 'stock', 10, '% w/v', 100, 4], ['Penicillin–Streptomycin', 'stock', 1, '×', 100, 5], ['L-glutamine', 'stock', 2, 'mM', 200, 7]] },
  custom: { label: 'Custom', sub: 'Start with one empty component', vol: 500, volU: 'mL', cap: '#6B7280', comps: [['', 'stock', null, 'mM', null, 0]] }
};
const mkComps = key => (PRESETS[key] || PRESETS.custom).comps.map(c => ({ id: nid('c'), name: c[0], kind: c[1], conc: c[2], concU: c[3], stock: c[1] === 'stock' ? c[4] : null, stockU: c[1] === 'stock' ? c[3] : 'mM', mw: c[1] === 'solid' ? c[4] : null, mwName: '', amt: c[1] === 'fixed' ? c[2] : null, amtU: c[1] === 'fixed' ? c[3] : 'g', inVol: null, inVolU: 'mL', col: c[5], note: '' }));
const blank = (name, key) => ({ id: nid('r'), kind: 'recipe', name, folder: null, preset: key, desc: '', vol: (PRESETS[key] || PRESETS.custom).vol, volU: (PRESETS[key] || PRESETS.custom).volU, solvent: 'Deionised water', comps: mkComps(key), done: {}, disp: {}, dec: 2, edited: Date.now() });
const example = () => { const r = blank('DMEM + 10% FBS', 'dmem'); r.desc = 'Complete growth medium for HEK293. Warm to 37 °C before use.'; r.solvent = 'DMEM (high glucose)'; return r; };
const GUIDE = [
  ['What is this tool for?', 'Working out what to weigh and pipette for a medium, buffer or any mixed solution — from stock solutions, from solids, or as a fixed amount — and how much solvent tops it up.'],
  ['Stock, Solid or Fixed?', 'Stock: you have a concentrated solution and want a final concentration (C₁V₁). Solid: you weigh out powder for a target concentration, which needs the molecular weight for molar units. Fixed: you add a set amount, like 10 g of tryptone or 57.1 mL of acetic acid, whatever the final volume.'],
  ['How is the solvent worked out?', 'Everything you add as a liquid is added up and taken off the final volume. Solids take up almost no volume, so they are ignored. The summary shows “Fill up to” your final volume, with the solvent volume beside it.'],
  ['Why is a stock concentration refused?', 'A stock has to be more concentrated than the final solution, otherwise it cannot be diluted into it. The component turns red and says so, and that component is left out of the totals until you fix it.']
];

// liquid and cap colours stay true in dark mode (the app's dark mode recolours hex values only)
const KC = h => { const m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return h; const n = parseInt(m[1], 16); return 'rgb(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ')'; };
// a slightly darker shade of a #hex colour (the bottle collar)
const dk = h => { const m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return h; const n = parseInt(m[1], 16), f = 0.86; return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => Math.round(c * f).toString(16).padStart(2, '0')).join(''); };
