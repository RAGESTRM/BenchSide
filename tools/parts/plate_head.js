// ---------- plate maps ----------
const PTYPES = [['6', 2, 3], ['12', 3, 4], ['24', 4, 6], ['48', 6, 8], ['96', 8, 12]];
const WCOL = [['Rose','#F2C7D8'],['Peach','#F6D3BE'],['Butter','#F3E3A6'],['Sage','#D4E4C4'],['Mint','#BFE3CB'],['Sky','#BFDCF0'],['Periwinkle','#C9D3F2'],['Lilac','#DCCDF0'],['Clay','#E8CFC4'],['Stone','#D5DAD7']];
const ROWL = i => String.fromCharCode(65 + i);
const wid = (r, c) => ROWL(r) + (c + 1);
const UNITS = ['µL', 'mL', 'nL'];
const mkPlate = (name, rows, cols) => ({ id: nid('pl'), name, rows, cols, wells: {} });
const blank = (name, rows, cols) => ({ id: nid('pm'), kind: 'plate', name, folder: null, plates: [mkPlate('Plate 1', rows, cols)], edited: Date.now() });
const hasData = w => !!(w && (w.t || w.d || w.col != null || (w.comps && w.comps.length)));
const comp = (name, amt, unit) => ({ id: nid('k'), name, amt, unit: unit || 'µL' });
const example = () => {
  const p = blank('Dose-response layout', 4, 6), w = p.plates[0].wells, doses = [100, 30, 10, 3, 1];
  for (let r = 0; r < 3; r++) {
    doses.forEach((d, c) => { w[wid(r, c)] = { t: 'Drug X ' + d + ' µM', d: 'Replicate ' + (r + 1), col: c, comps: [comp('Medium', 450), comp('Drug X', 50)] }; });
    w[wid(r, 5)] = { t: 'Vehicle', d: '0.1% DMSO', col: 5, comps: [comp('Medium', 450), comp('DMSO', 50)] };
  }
  for (let c = 0; c < 3; c++) w[wid(3, c)] = { t: 'Untreated', d: '', col: 4, comps: [comp('Medium', 500)] };
  for (let c = 3; c < 6; c++) w[wid(3, c)] = { t: 'Blank', d: 'No cells', col: 9, comps: [comp('Medium', 500)] };
  return p;
};
const fmtN = x => x == null || !isFinite(x) ? '—' : Math.abs(x) >= 100 ? String(Math.round(x)) : String(+x.toPrecision(3));
const GUIDE = [
  ['What is a plate map for?', 'Plan what goes in every well before you pipette: a title, a short description, a colour and the components with their volumes. BenchSide adds up how much of each component you need.'],
  ['Selecting several wells', 'Turn on Multi-select and tap wells, or tap a row letter or column number to take the whole row or column. Whatever you type or pick then goes into every selected well.'],
  ['Auto-label', 'Number your samples or lay out a dilution series across columns or down rows, for the selected wells or the whole plate. Check the preview, then apply.'],
  ['Pipetting mode', 'Tap ▶ to pipette well by well, by row or by column. Mark each well Pipetted or Skip, undo a mistake, add a note, and slide to exit when you are done.'],
  ['Several plates', 'Add plates to the same map and switch with the tabs. The pencil opens Manage plates to rename, copy or delete them.']
];
