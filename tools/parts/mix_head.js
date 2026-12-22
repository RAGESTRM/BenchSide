const hap = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const APP = () => (typeof window !== 'undefined' && window.BSApp) || null;
const SUP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻' };
const sup = e => String(e).split('').map(c => SUP[c] || c).join('');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmt = (x, d) => { if (x == null || !isFinite(x)) return '—'; if (x === 0) return '0'; const a = Math.abs(x), e = Math.floor(Math.log10(a));
  if (e >= 6 || e <= -4) { const m = x / Math.pow(10, e); return (+m.toFixed(Math.min(d, 3))) + '×10' + sup(e); }
  const dd = a >= 100 ? Math.max(0, d - 2) : a >= 10 ? Math.max(0, d - 1) : d; return String(+x.toFixed(dd)); };
const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Molarity','M5 20l7-16 7 16M8.5 13h7'],['Settings','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1']];
const IC = { dup: 'M8 8h12v12H8zM4 16V4h12', sel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6', move: 'M3 6h6l2 2h10v11H3zM10 13h6M13 10l3 3-3 3', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', guide: 'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z', reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5', sort: 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3', view: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pen: 'M4 20h4L19 9l-4-4L4 16z', copy: 'M8 8h12v12H8zM4 16V4h12' };
const FCOL = [['Butter','#F3E3A6'],['Mint','#BFE3CB'],['Lilac','#DCCDF0'],['Sky','#BFDCF0'],['Peach','#F6D3BE'],['Rose','#F2C7D8']];
const COLS = [['#F6EED8','#C99A1E'],['#E5F1E9','#3E9B5C'],['#EFE8F6','#8C5BB5'],['#E2EEF6','#2F7FB0'],['#F6E5DE','#C1532C'],['#F6E3EC','#C24A84'],['#E0F1F0','#3A9C9A'],['#ECEDEF','#6B7280']];
// volume units, in µL
const VU = { 'nL': 1e-3, 'µL': 1, 'mL': 1e3 };
// stock units that scale with volume: fold (×) and molar/mass per volume
const SU = ['×', 'U/µL', 'mM', 'µM', 'nM', 'M', 'mg/mL', 'µg/mL', 'ng/µL', '%'];
let uid = 0;
const nid = p => p + Date.now().toString(36) + (uid++);
const PRESETS = {
  taq: { label: 'Taq PCR', sub: '20 µL · buffer, dNTPs, primers, Taq', col: '#F6EED8', cap: '#C99A1E', rxVol: 20, rows: [['10× buffer', 2, 10, '×', 0], ['dNTPs', 0.4, 10, 'mM', 1], ['Fwd primer', 1, 10, 'µM', 2], ['Rev primer', 1, 10, 'µM', 3], ['Taq polymerase', 0.1, 5, 'U/µL', 4]] },
  q5: { label: 'Q5 high-fidelity', sub: '50 µL · Q5 buffer, dNTPs, primers, Q5', col: '#EFE8F6', cap: '#8C5BB5', rxVol: 50, rows: [['5× Q5 buffer', 10, 5, '×', 2], ['dNTPs', 1, 10, 'mM', 1], ['Fwd primer', 2.5, 10, 'µM', 3], ['Rev primer', 2.5, 10, 'µM', 4], ['Q5 polymerase', 0.5, 2, 'U/µL', 0]] },
  qpcr: { label: 'qPCR SYBR Green', sub: '20 µL · 2× mix and primers', col: '#E5F1E9', cap: '#3E9B5C', rxVol: 20, rows: [['2× SYBR master mix', 10, 2, '×', 1], ['Fwd primer', 0.8, 10, 'µM', 3], ['Rev primer', 0.8, 10, 'µM', 4]] },
  colony: { label: 'Colony PCR', sub: '20 µL · 2× Taq mix and primers', col: '#E2EEF6', cap: '#2F7FB0', rxVol: 20, rows: [['2× Taq master mix', 10, 2, '×', 3], ['Fwd primer', 1, 10, 'µM', 5], ['Rev primer', 1, 10, 'µM', 2]] },
  custom: { label: 'Custom', sub: 'Start with an empty reagent list', col: '#ECEDEF', cap: '#6B7280', rxVol: 20, rows: [] }
};
const mkRows = key => (PRESETS[key] || PRESETS.custom).rows.map(r => ({ id: nid('g'), name: r[0], per: r[1], perU: 'µL', stock: r[2], stockU: r[3], col: r[4], note: '' }));
const blank = (name, key) => ({ id: nid('m'), kind: 'mix', name, folder: null, preset: key, desc: '', rx: 10, ov: 10, ovMode: '% extra', rxVol: (PRESETS[key] || PRESETS.custom).rxVol, rxVolU: 'µL', water: true, solvent: 'Nuclease-free water', rows: mkRows(key), done: {}, dec: 2, edited: Date.now() });
const example = () => { const m = blank('Example PCR mix', 'taq'); m.desc = 'Standard 20 µL Taq reactions. Template is added to each tube separately, not to the mix.'; m.rx = 10; return m; };
const GUIDE = [
  ['What is this tool for?', 'Scaling a reaction mix for many tubes at once: set the reaction count and volume, load a preset or build your own reagent list, add overage, and copy a pipetting table for the bench.'],
  ['How should I use projects?', 'Keep one project per assay or enzyme mix. Rename it by tapping the title, and use folders to group projects by experiment.'],
  ['What does overage do?', 'Pipetting loses a little at every step, so a mix made for exactly n reactions runs short. Overage makes extra: “% extra” adds a percentage, “+ reactions” makes whole spare reactions. The pipetting table shows the effective number of reactions.'],
  ['What is the final concentration column?', 'Stock concentration × volume per reaction ÷ total reaction volume. It tells you what each reagent ends up at in the tube, so you can check a preset against your protocol. Leave the stock blank if you do not need it.']
];

// liquid and cap colours stay true in dark mode (the app's dark mode recolours hex values only)
const KC = h => { const m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return h; const n = parseInt(m[1], 16); return 'rgb(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ')'; };
