// ---------- cell culture ----------
// Starting values only: every lab's cells differ, and the Profile says so under the picker.
const LINES = [
  { id: 'custom', name: 'Custom', type: 'adherent', td: null, dens: null },
  { id: 'hela', name: 'HeLa', type: 'adherent', td: 24, dens: 1.0e5 },
  { id: 'hek293t', name: 'HEK293T', type: 'adherent', td: 22, dens: 1.5e5 },
  { id: 'chok1', name: 'CHO-K1', type: 'adherent', td: 16, dens: 1.5e5 },
  { id: 'a549', name: 'A549', type: 'adherent', td: 22, dens: 1.2e5 },
  { id: 'mcf7', name: 'MCF-7', type: 'adherent', td: 36, dens: 1.5e5 },
  { id: 'jurkat', name: 'Jurkat (E6-1)', type: 'suspension', td: 30, dens: 3.0e6 },
  { id: 'thp1', name: 'THP-1', type: 'suspension', td: 35, dens: 1.0e6 }
];
// [id, label, growth area cm², working volume mL, word]
const VESSELS = [
  ['w96', '96-well', 0.32, 0.2, 'well'], ['w48', '48-well', 0.95, 0.4, 'well'], ['w24', '24-well', 1.9, 1, 'well'], ['w12', '12-well', 3.8, 2, 'well'], ['w6', '6-well', 9.6, 2, 'well'],
  ['d35', '35 mm dish', 8, 2, 'dish'], ['d60', '60 mm dish', 21, 5, 'dish'], ['d100', '100 mm dish', 55, 10, 'dish'], ['d150', '150 mm dish', 145, 20, 'dish'],
  ['t25', 'T25 flask', 25, 5, 'flask'], ['t75', 'T75 flask', 75, 15, 'flask'], ['t175', 'T175 flask', 175, 30, 'flask'], ['other', 'Other', 10, 3, 'vessel']
];
const VES = id => { const v = VESSELS.find(x => x[0] === id) || VESSELS[9]; return { id: v[0], label: v[1], area: v[2], vol: v[3], word: v[4] }; };
// final concentration modes: how each vessel's share of cells is set
const MODES = [['split', 'split 1:N'], ['perml', 'cells/mL'], ['perves', 'cells/vessel'], ['percm', 'cells/cm²'], ['pct', '% confluent']];
const CTABS = ['Overview', 'Profile', 'Seeding', 'Timer', 'Passages'];
const sci = (x, d) => { if (x == null || !isFinite(x)) return '—'; if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -1 && e < 4) return String(+x.toFixed(e < 1 ? 2 : e < 2 ? 1 : 0)); const m = x / Math.pow(10, e); return (+m.toFixed(d == null ? 1 : d)) + '×10' + sup(e); };
const mL = x => x == null || !isFinite(x) ? '—' : (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)) + ' mL';
const dur = h => { if (!(h >= 0) || !isFinite(h)) return '—'; const m = Math.round(h * 60), d = Math.floor(m / 1440), hh = Math.floor(m % 1440 / 60), mm = m % 60;
  return [d ? d + ' d' : '', hh ? hh + ' h' : '', (!d && mm) || (!d && !hh) ? mm + ' min' : ''].filter(Boolean).join(' '); };
const durS = ms => { const t = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return [d ? d + ' d' : '', d || h ? h + ' h' : '', m + ' min', d ? '' : s + ' s'].filter(Boolean).join(' '); };
const dayWord = ts => { const a = new Date(ts), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); const k = Math.round((a - b) / 864e5);
  return k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : k === -1 ? 'Yesterday' : k < 0 ? -k + ' days ago' : 'In ' + k + ' days'; };
const hm = ts => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const dmy = iso => { if (!iso) return '—'; const d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] + ' ' + d.getFullYear(); };
const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const isoAdd = (iso, days) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + days); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// logistic growth in % of confluence (or of maximum density): hours to go from c0 to c1
const hoursTo = (c0, c1, td) => { if (!(td > 0) || !(c0 > 0) || !(c1 > c0) || c1 >= 100) return null; const r = Math.LN2 / td; return Math.log((c1 * (100 - c0)) / (c0 * (100 - c1))) / r; };
const confAt = (c0, td, h) => { const r = Math.LN2 / td; return 100 / (1 + ((100 - c0) / c0) * Math.exp(-r * h)); };
const mkVessel = (ves, n, mode, val) => ({ id: nid('v'), ves, n, mode, val, vol: null, area: null, open: true });
const mkPassage = (n, date, from) => ({ id: nid('ps'), n, date, medium: from ? from.medium : '', anti: from ? from.anti : '', incub: from ? from.incub : '', notes: from ? from.notes : '', locked: false, editing: false, open: true });
const blank = (name, lineId) => { const L = LINES.find(x => x.id === lineId) || LINES[0];
  return { id: nid('cc'), kind: 'culture', name, folder: null, line: L.id, type: L.type, td: L.td, dens: L.dens, maxP: 20, startP: 1, seedPct: 20, desc: '',
    seed: { conc: null, vol: null, vessels: [mkVessel('t25', 1, 'split', 4)], ticks: {} }, tStart: 30, tTarget: 90, timers: [], passages: [], edited: Date.now() }; };
const example = () => { const c = blank('HEK293', 'custom'); c.td = 28; c.dens = 1.3e5; c.maxP = 30; c.startP = 12; c.desc = 'Mycoplasma-tested clean. Keep below passage 30.';
  const t = todayIso(), p1 = mkPassage(12, isoAdd(t, -4)); Object.assign(p1, { medium: 'DMEM + 10% FBS', anti: 'Pen/Strep', incub: '37 °C, 5% CO₂', notes: 'Thawed from the P11 stock vial.', locked: true, open: false });
  const p2 = mkPassage(13, t, p1); p2.notes = 'Split 1:6 when confluence reaches target.';
  c.passages = [p1, p2]; c.seed = { conc: 1.2e6, vol: 6, vessels: [mkVessel('t25', 4, 'pct', 20), mkVessel('w6', 1, 'perves', 3e5)], ticks: {} }; return c; };
// what each vessel row needs, from the cells you have
const calcVessel = (c, v, conc) => {
  const V = VES(v.ves), vol = v.vol || V.vol, area = v.area || V.area, n = v.n || 1, val = v.val;
  const full = c.type === 'adherent' ? (c.dens || 0) * area : (c.dens || 0) * vol;
  let per = null;
  if (val != null && val > 0) per = v.mode === 'split' ? null : v.mode === 'perml' ? val * vol : v.mode === 'perves' ? val : v.mode === 'percm' ? val * area : full ? val / 100 * full : null;
  return { V, vol, area, n, full, per, perCalc: per };
};
const GUIDE = [
  ['What should I record for each cell line?', 'Culture type, doubling time, how dense it gets at 100%, how many passages you use it for, and the passage of the vial you started from. Put media, antibiotics, incubator settings and anything a colleague needs to carry on in Details.'],
  ['How should I use the split timer?', 'On the Timer tab, slide Start to how confluent the cells are now and Target to when you want to split. BenchSide works out the time from the doubling time and counts it down. Or pick a date and time to be reminded.'],
  ['How does seeding work?', 'Enter the cell concentration from your count and the volume you have. Add each kind of vessel you are seeding and choose how full each should be: a 1:N split, cells per mL, per vessel, per cm² or % confluent. BenchSide tells you how much cell suspension and medium go in each, and whether you have enough cells.'],
  ['Why is passage history important?', 'It keeps the story of the culture across days and people: when it was split, in what medium, and how many passages old it is. The passage number turns amber once you reach your limit, so you know to thaw a fresh vial.'],
  ['Do I get reminders automatically?', 'Only for timers you start. In the app a running split timer or reminder notifies you when it is due, even with BenchSide closed.']
];
// what Export as PDF and Share put out (the app only; the canvas has no files to make)
const cultReport = c => {
  const pas = (c.passages || []).slice().sort((a, b) => a.n - b.n), now = Date.now();
  const sum = [['Culture type', c.type === 'suspension' ? 'Suspension' : 'Adherent'], ['Doubling time', c.td ? c.td + ' h' : '—'],
    [c.type === 'suspension' ? 'Cells/mL at maximum' : 'Cells/cm² at 100%', c.dens ? sci(c.dens) : '—'],
    ['Passages used up to', c.maxP != null ? 'P' + c.maxP : '—'], ['Started from', c.startP != null ? 'P' + c.startP : '—']];
  const rows = pas.map(p => ['P' + p.n, p.date || '', p.medium || '', p.anti || '', p.incub || '', p.notes || '']);
  const tms = (c.timers || []).filter(t => t.endAt > now).map(t => [t.name || 'Split', new Date(t.endAt).toLocaleString()]);
  const text = [c.name, c.desc || ''].concat(sum.map(r => r[0] + ': ' + r[1]), rows.length ? ['', 'Passages'] : [], rows.map(r => r.filter(Boolean).join(' · ')),
    tms.length ? ['', 'Split timers'] : [], tms.map(r => r.join(': '))).filter((x, i) => i < 2 ? x : true).join('\n').trim();
  return { title: c.name, intro: c.desc || '', sections: [{ head: 'Profile', table: { cols: ['', ''], rows: sum, fr: [0.45, 0.55] } },
    { head: 'Passages', table: rows.length ? { cols: ['Passage', 'Date', 'Medium', 'Antibiotics', 'Incubator', 'Notes'], rows, fr: [0.1, 0.14, 0.2, 0.16, 0.16, 0.24] } : null, empty: 'No passages recorded.' },
    { head: 'Split timers', table: tms.length ? { cols: ['Timer', 'Due'], rows: tms, fr: [0.5, 0.5] } : null, empty: 'No split timer running.' }], text };
};

// liquid and cap colours stay true in dark mode (the app's dark mode recolours hex values only)
const KC = h => { const m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return h; const n = parseInt(m[1], 16); return 'rgb(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ')'; };
