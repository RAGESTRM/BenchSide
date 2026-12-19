const hap = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const APP = () => (typeof window !== 'undefined' && window.BSApp) || null;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Molarity','M5 20l7-16 7 16M8.5 13h7'],['Settings','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1']];
const IC = { dup: 'M8 8h12v12H8zM4 16V4h12', sel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6', move: 'M3 6h6l2 2h10v11H3zM10 13h6M13 10l3 3-3 3', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', guide: 'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z', reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5', sort: 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3', view: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', pen: 'M4 20h4L19 9l-4-4L4 16z', tune: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6' };
const FCOL = [['Rose','#F2C7D8'],['Sky','#BFDCF0'],['Lilac','#DCCDF0'],['Peach','#F6D3BE'],['Butter','#F3E3A6'],['Mint','#BFE3CB']];
const COLS = [['#DCCDF0','#6A4C9C','Lilac'],['#E3F0A6','#6E7F12','Lime'],['#BFE3F0','#1F5F86','Sky'],['#F6D3BE','#C1532C','Peach'],['#F6C2C6','#C8323C','Red'],['#F2C7D8','#C24A84','Pink'],['#F3E3A6','#8A6A0C','Butter'],['#BFE3CB','#2C7547','Mint']];
const SHAPE = {
  seg: 'M9 18a4 4 0 1 1 7-2a4 4 0 1 1 7 0a4 4 0 1 1 6 3a4 4 0 1 1-6 4a4 4 0 1 1-7 0a4 4 0 1 1-7-5z',
  stab: 'M11 14c0-4 4-4 4 0v10c0 4 10 4 10 0V14c0-4 4-4 4 0v10c0 9-18 9-18 0z',
  lym: 'M9 20a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z',
  mono: 'M11 16c2-6 14-7 18-1c2 4-1 6-4 5c-3-1-5 1-4 4c1 4-6 6-9 3c-3-3-3-7-1-11z',
  eos: 'M9 20a5.5 5.5 0 1 1 11 0a5.5 5.5 0 1 1 -11 0zM20 20a5.5 5.5 0 1 1 11 0a5.5 5.5 0 1 1 -11 0z',
  baso: 'M13 20a7 7 0 1 1 14 0a7 7 0 1 1 -14 0z',
  nrbc: 'M15 20a5 5 0 1 1 10 0a5 5 0 1 1 -10 0z',
  rbc: 'M11 20a9 9 0 1 0 18 0a9 9 0 1 0 -18 0zM16 20a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z',
  wbc: 'M12 20a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z',
  plt: 'M13 17a3.2 3.2 0 1 1 6.4 0a3.2 3.2 0 1 1 -6.4 0zM20 23a3.2 3.2 0 1 1 6.4 0a3.2 3.2 0 1 1 -6.4 0zM22 14a2.4 2.4 0 1 1 4.8 0a2.4 2.4 0 1 1 -4.8 0z',
  custom: 'M14 20a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z'
};
const GRAN = { eos: [[12,12],[28,12],[20,30],[11,28],[29,28],[20,9]], baso: [[11,14],[29,13],[12,27],[28,28],[20,31],[20,9],[16,20],[24,20]] };
// Typical adult differential ranges (% of WBC), for orientation only.
const REF = { seg: [40, 70], stab: [0, 5], lym: [20, 40], mono: [2, 8], eos: [1, 4], baso: [0, 1] };
const PRESETS = {
  diff: { label: 'Diff', help: 'White cell differential: tap each white cell you see. nRBC are counted per 100 white cells and left out of the total.', limit: 100,
    cs: [['Seg', 'seg', 0], ['Lym', 'lym', 2], ['Mono', 'mono', 3], ['Eos', 'eos', 4], ['Baso', 'baso', 7], ['Stab', 'stab', 1], ['nRBC', 'nrbc', 5]] },
  basic: { label: 'Basic', help: 'Count red cells, white cells and platelets side by side.', limit: 0, cs: [['RBC', 'rbc', 4], ['WBC', 'wbc', 2], ['Platelets', 'plt', 6]] },
  custom: { label: 'Custom', help: 'Start with two counters and name them yourself.', limit: 0, cs: [['Counter 1', 'custom', 0], ['Counter 2', 'custom', 1]] }
};
let uid = 0;
const nid = p => p + Date.now().toString(36) + (uid++);
const mkCounters = key => PRESETS[key].cs.map(c => ({ id: nid('k'), name: c[0], type: c[1], col: c[2], n: 0, excl: c[1] === 'nrbc' }));
const blank = (name, key) => ({ id: nid('b'), kind: 'bloodcount', name, folder: null, preset: key, counters: mkCounters(key), limit: PRESETS[key].limit, edited: Date.now() });
const example = () => { const b = blank('Smear 1 · patient A', 'diff'); const v = { Seg: 55, Lym: 31, Mono: 7, Eos: 3, Baso: 1, Stab: 3, nRBC: 1 }; b.counters.forEach(c => { c.n = v[c.name] || 0; }); b.limit = 100; return b; };
const GUIDE = [
  ['What is this tool for?', 'Tallying cells by type while you scan a blood smear or any sample: a white-cell differential, RBC / WBC / platelet counts, or your own categories.'],
  ['How do I count?', 'Tap a tile each time you see that cell type. The − button on a tile takes one away, and the undo button takes back your last tap. Focus mode fills the screen with big tiles so you can count without looking down.'],
  ['What does “Stop at a total” do?', 'For a 100-cell differential, BenchSide buzzes and stops counting when the total reaches 100. nRBC are not part of the total; they are reported per 100 white cells.'],
  ['What are the ranges next to the results?', 'Typical adult ranges, shown only to help you spot unusual results. Use your own lab\u2019s reference values for anything that matters.']
];
