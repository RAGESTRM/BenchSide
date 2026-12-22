// ---------- protocols ----------
const SCOL = [['Mint','#BFE3CB','#2F7A4A'],['Sky','#BFDCF0','#2A6E93'],['Lilac','#DCCDF0','#5E3A80'],['Peach','#F6D3BE','#95552A'],['Butter','#F3E3A6','#7A6413'],['Rose','#F2C7D8','#8A2740'],['Sage','#D4E4C4','#4A6B2E'],['Clay','#E8CFC4','#7A4A38']];
const KINDS = {
  timer: { label: 'Timer', icon: 'M12 7v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 2h6' },
  watch: { label: 'Stopwatch', icon: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4M9 2h6M18.5 6.5l1.5-1.5' },
  table: { label: 'Table', icon: 'M4 5h16v14H4zM4 10h16M4 14.5h16M9.5 5v14M15 5v14' },
  todo:  { label: 'To-do', icon: 'M4 6.5h3l1.5 1.5L12 4M4 13h3l1.5 1.5L12 10.5M4 19.5h3l1.5 1.5L12 17M14 7h6M14 13.5h6M14 20h6' },
  samples: { label: 'Sample checklist', icon: 'M8 3h8v4l-2 2v10a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2V9L8 7zM9 13h6' },
  img:   { label: 'Image', icon: 'M4 5h16v14H4zM4 16l4.5-4.5L13 16M14.5 13.5L17 11l3 3M15 9.2h.01' },
  pdf:   { label: 'PDF (file)', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M9.5 13H11a1.5 1.5 0 0 1 0 3H9.5zM9.5 13v5M14 13h2M14 13v5M14 15.5h1.6' },
  link:  { label: 'Tool link', icon: 'M10.5 13.5a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 0 0-5.7-5.7l-1.2 1.2M13.5 10.5a4 4 0 0 0-5.7 0l-2.3 2.3a4 4 0 0 0 5.7 5.7l1.2-1.2' }
};
const ADDGRID = ['timer','watch','table','todo','samples','img','pdf','link'];
// tools you can link to, with the saved items BenchSide already holds
const LTOOLS = [
  { g: 'Lab', id: 'mix', name: 'Master Mix', hue: '#C99A1E', tint: '#F6EED8', icon: 'M6 3h12M8 3v4.5L4.5 17A3 3 0 0 0 7.3 21h9.4a3 3 0 0 0 2.8-4L16 7.5V3', items: ['Example PCR mix', 'qPCR SYBR 20 µL'] },
  { g: 'Lab', id: 'buf', name: 'Medium / Buffer', hue: '#8C5BB5', tint: '#EFE8F6', icon: 'M9 3h6M10 3v5l-5 9v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2l-5-9V3', items: ['DMEM + 10% FBS', 'TAE 50×'] },
  { g: 'Lab', id: 'dil', name: 'Dilution', hue: '#2A6E93', tint: '#DFEDF5', icon: 'M7 3h10M9 3v6l-4 7v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3l-4-7V3', items: ['Working stock 1:10'] },
  { g: 'Lab', id: 'plate', name: 'Plate maps', hue: '#C2415A', tint: '#FBE9EC', icon: 'M4 5h16v14H4zM8 5v14M12 5v14M16 5v14M4 9.7h16M4 14.4h16', items: ['Dose-response layout', 'Plate map 2'] },
  { g: 'Lab', id: 'cult', name: 'Cell Culture', hue: '#C2415A', tint: '#FBE9EC', icon: 'M9 3h6M10 3v6l-4 8v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2l-4-8V3', items: ['HEK293', 'Cell line 2'] },
  { g: 'Lab', id: 'count', name: 'Cell Counter', hue: '#3E9B5C', tint: '#E5F1E9', icon: 'M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16', items: ['HEK293 · after trypsin'] },
  { g: 'Lab', id: 'blood', name: 'Blood Cell Counter', hue: '#C8323C', tint: '#FBE6E7', icon: 'M12 3s6 6.7 6 10.5a6 6 0 0 1-12 0C6 9.7 12 3 12 3z', items: [] },
  { g: 'General', id: 'tim', name: 'Timers', hue: '#1F7A6B', tint: '#DDEFEB', icon: 'M12 7v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 2h6', items: [] },
  { g: 'General', id: 'note', name: 'Notes', hue: '#5A6862', tint: '#ECEFEE', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4', items: ['Example notes'] }
];
// in the app the pickers list the items really saved in each tool
const LTB = APP() && APP().linkTools; // in the app: every tool
const LKIND = { mix: 'mix', buf: 'recipe', plate: 'plate', cult: 'culture', count: 'cellcount', blood: 'bloodcount', note: 'note' };
if (APP() && APP().names) LTOOLS.forEach(t => { t.items = LKIND[t.id] ? APP().names(LKIND[t.id]) : []; });
if (LTB) { const all = APP().linkTools(LTOOLS); LTOOLS.length = 0; all.forEach(t => LTOOLS.push(t)); }
const linkNm = x => (x.itemId && APP() && APP().linkName && APP().linkName(x.itemId)) || x.item;
const linkIn = x => (x.itemId && APP() && APP().linkInfo && APP().linkInfo(x.itemId)) || '';
const fmtMs = ms => { const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0'); };
const fmtLong = ms => { const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return [h ? h + ' h' : '', m ? m + ' min' : '', s ? s + ' s' : ''].filter(Boolean).join(' ') || '0 s'; };
const mkStep = (name, n, extra) => Object.assign({ id: nid('s'), kind: 'step', parent: null, name, desc: '', col: n % SCOL.length, items: [], open: true }, extra || {});
const mkGroup = name => ({ id: nid('g'), kind: 'group', parent: null, name, desc: '', col: 0, items: [], open: true });
const blankProto = name => ({ id: nid('p'), kind: 'protocol', name, folder: null, desc: '', col: 5, mats: [], nodes: [], samples: 1, negT: false, done: null, edited: Date.now() });
const exampleProto = () => {
  const p = blankProto('6-well cell passage');
  p.desc = 'Split a confluent 6-well plate of adherent cells 1:4 into a fresh plate.';
  p.mats = [['DMEM, high glucose', 1], ['FBS, heat inactivated', 1], ['0.25% trypsin-EDTA', 0], ['DPBS, no Ca/Mg', 1], ['6-well plates, TC treated', 0]]
    .map(m => ({ id: nid('m'), t: m[0], done: !!m[1] }));
  const s1 = mkStep('Warm the reagents', 0);
  s1.desc = 'Put the medium, DPBS and trypsin in the 37 °C bath. Trypsin only needs a few minutes.';
  s1.items = [{ id: nid('i'), k: 'timer', label: 'Warm up', ms: 900000 }];
  const s2 = mkStep('Wash the wells', 1);
  s2.desc = 'Aspirate the spent medium, then rinse each well with 1 mL DPBS to take out serum.';
  s2.items = [{ id: nid('i'), k: 'todo', rows: [['Medium aspirated', 0], ['1 mL DPBS per well', 0], ['DPBS aspirated', 0]].map(r => ({ id: nid('t'), t: r[0], done: !!r[1] })) }];
  const s3 = mkStep('Trypsinise', 2);
  s3.desc = 'Add 0.5 mL trypsin per well, return to the incubator and check detachment down the microscope.';
  s3.items = [{ id: nid('i'), k: 'timer', label: 'Trypsin', ms: 300000 },
              { id: nid('i'), k: 'watch', label: 'Detachment watch' }];
  const g = mkGroup('Seeding');
  g.desc = 'Everything from quenching the trypsin to the plate going back in the incubator.';
  const s4 = mkStep('Quench and count', 3, { parent: g.id });
  s4.desc = 'Add 1 mL complete medium per well to stop the trypsin, pool the wells and take 10 µL to count.';
  s4.items = [{ id: nid('i'), k: 'link', tool: 'count', item: 'HEK293 · after trypsin' }];
  const s5 = mkStep('Seed the new plate', 4, { parent: g.id });
  s5.desc = 'Seed 1/4 of the suspension per well and top up to 2 mL with complete medium.';
  s5.items = [{ id: nid('i'), k: 'table', r: 3, c: 3, cells: ['Well', 'Cells (mL)', 'Medium (mL)', 'A1', '0.5', '1.5', 'A2', '0.5', '1.5'] },
              { id: nid('i'), k: 'samples' }];
  const s6 = mkStep('Back to the incubator', 5);
  s6.desc = 'Label the plate with the line, passage and date, then 37 °C / 5% CO₂.';
  p.nodes = [s1, s2, s3, g, s4, s5, s6];
  p.samples = 2;
  return p;
};
const example = exampleProto;
const blank = blankProto;
// extra menu / reorder icons
const PIC = { up: 'M12 19V6M6 12l6-6 6 6', down: 'M12 5v13M6 12l6 6 6-6', add: 'M12 5v14M5 12h14', ungroup: 'M3 7h6l2 2h10v10H3zM9 14h6', out: 'M20 6H4M20 12H10M20 18H10M7 10l-3 2 3 2',
  step: 'M6 4h12v16H6zM9 9h6M9 13h6', group: 'M3 7h6l2 2h10v10H3z', indent: 'M4 6h16M10 12h10M10 18h10M4 10l3 2-3 2', outdent: 'M4 6h16M10 12h10M10 18h10M7 10l-3 2 3 2' };
// nodes is one flat list in display order: each group is followed by its own steps.
// pS splits it into top-level nodes + each group's steps; pF joins it back.
const pS = nodes => { const top = [], kids = {};
  nodes.forEach(n => { if (n.kind === 'step' && n.parent && nodes.some(g => g.id === n.parent && g.kind === 'group')) (kids[n.parent] = kids[n.parent] || []).push(n); else top.push(n); });
  return { top, kids }; };
const pF = st => { const out = []; st.top.forEach(n => { out.push(Object.assign({}, n, { parent: null })); if (n.kind === 'group') (st.kids[n.id] || []).forEach(k => out.push(Object.assign({}, k, { parent: n.id }))); }); return out; };
// each returns a new list, or null when the move is not possible
const moveN = (nodes, id, d) => { const st = pS(nodes), n = nodes.find(x => x.id === id); if (!n) return null;
  const arr = st.top.includes(n) ? st.top : st.kids[n.parent], i = arr.indexOf(n), j = i + d;
  if (j < 0 || j >= arr.length) return null; arr[i] = arr[j]; arr[j] = n; return pF(st); };
const indentN = (nodes, id) => { const st = pS(nodes), n = nodes.find(x => x.id === id); if (!n || n.kind !== 'step') return null;
  const i = st.top.indexOf(n), prev = st.top[i - 1]; if (i < 1 || prev.kind !== 'group') return null;
  st.top.splice(i, 1); (st.kids[prev.id] = st.kids[prev.id] || []).push(n); return pF(st); };
const outdentN = (nodes, id) => { const st = pS(nodes), n = nodes.find(x => x.id === id); if (!n || st.top.includes(n)) return null;
  const arr = st.kids[n.parent]; arr.splice(arr.indexOf(n), 1); st.top.splice(st.top.findIndex(g => g.id === n.parent) + 1, 0, n); return pF(st); };
const GUIDE = [
  ['Steps and groups', 'A protocol is a list of steps in the order you do them. Put steps that belong together, such as everything for seeding, in a group. Tap a step’s name to rename it, describe it or change its colour.'],
  ['What can go in a step?', 'Tap Add under a step for a timer, a stopwatch, a table, a to-do list, a sample checklist or a link to another tool. Images and PDFs come later, once BenchSide can store files on your phone.'],
  ['Changing the order', 'Tap Reorder steps. The arrows move a step up or down, and the indent button puts a step into the group above it or takes it back out. Nothing changes until you tap Save order. Each step’s ⋮ menu can also move it.'],
  ['Running a protocol', 'Tap Run protocol and say how many samples you are running. Every timer and stopwatch gets one per sample. Tick to-dos as you go and move through the steps with Next step. Each run starts with fresh ticks.'],
  ['Materials & reagents', 'Keep what you need at the top of the protocol and tick things off as you set them out. The list stays with the protocol between runs.']
];
