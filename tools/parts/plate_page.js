    // ---------- plate type pickers (new map, change plate) ----------
    const typePick = (pre, cur, R, C) => {
      v[pre] = PTYPES.map(t => ({ label: t[0] + '-well', sub: t[1] + ' × ' + t[2], on: cur === t[0], bg: cur === t[0] ? '#E3E8F8' : '#FFFFFF', line: cur === t[0] ? '#16201C' : '#C4CDC9', pick: () => { hap(8); this.setState({ [pre + 'K']: t[0], [pre + 'R']: t[1], [pre + 'C']: t[2] }); } }))
        .concat([{ label: 'Custom', sub: 'Your own size', on: cur === 'c', bg: cur === 'c' ? '#E3E8F8' : '#FFFFFF', line: cur === 'c' ? '#16201C' : '#C4CDC9', pick: () => { hap(8); this.setState({ [pre + 'K']: 'c' }); } }]);
      v[pre + 'Custom'] = cur === 'c';
      const dim = (k, label, lo, hi) => ({ label, val: s[pre + k], decOp: s[pre + k] > lo ? 1 : .35, incOp: s[pre + k] < hi ? 1 : .35, decAria: 'Fewer ' + label.toLowerCase(), incAria: 'More ' + label.toLowerCase(),
        dec: () => { if (s[pre + k] <= lo) { hap(20); this.say('At least ' + lo); return; } hap(6); this.setState({ [pre + k]: s[pre + k] - 1 }); },
        inc: () => { if (s[pre + k] >= hi) { hap(20); this.say('At most ' + hi); return; } hap(6); this.setState({ [pre + k]: s[pre + k] + 1 }); } });
      v[pre + 'Dims'] = [dim('R', 'Rows', 1, 16), dim('C', 'Columns', 1, 24)];
    };
    typePick('newTypes', s.newTypesK, s.newTypesR, s.newTypesC);
    v.newPh = 'Plate map ' + (s.items.length + s.trash.length + 1);
    v.createNew = () => { const pm = blank(s.newName.trim() || v.newPh, s.newTypesR, s.newTypesC); pm.folder = s.folder; if (APP()) APP().put(pm); hap(14);
      this.go('count', { items: [pm].concat(s.items), cur: pm.id, sheet: null, pl: 0, wsel: ['A1'], multi: false, pip: null }); };
    if (!isCount) return v;

    // ---------- the map ----------
    const pm = it, pi = Math.min(s.pl || 0, pm.plates.length - 1), P = pm.plates[pi], WS = P.wells, ACC = '#4A5FC1', TINT = '#E3E8F8';
    v.curName = pm.name;
    const ids = []; for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) ids.push(wid(r, c));
    const sel = (s.wsel || []).filter(x => ids.includes(x)), selSet = {}; sel.forEach(x => { selSet[x] = true; });
    const editPlate = f => this.edit(n => { f(n.plates[pi], n); });
    const editWells = (list, f) => editPlate(p => { list.forEach(id => { const w = p.wells[id] || (p.wells[id] = { t: '', d: '', col: null, comps: [] }); f(w, id); if (!hasData(w)) delete p.wells[id]; }); });
    v.manyPlates = pm.plates.length > 1; v.onePlate = !v.manyPlates;
    v.ptabs = pm.plates.map((p, i) => ({ name: p.name, on: i === pi, bg: i === pi ? '#16201C' : '#FFFFFF', ink: i === pi ? '#FFFFFF' : '#16201C', pick: () => { if (i === pi) return; hap(8); this.setState({ pl: i, wsel: ['A1'] }); } }));
    v.addPlate = () => { hap(14); const n = pm.plates.length; this.edit(m => { m.plates.push(mkPlate('Plate ' + (n + 1), P.rows, P.cols)); }, { pl: n, wsel: ['A1'], sheet: null }); this.say('Plate ' + (n + 1) + ' added'); };
    v.openManage = () => { hap(8); this.setState({ sheet: 'manage' }); };
    const tk = (PTYPES.find(t => t[1] === P.rows && t[2] === P.cols) || ['c'])[0];
    v.typeLabel = tk === 'c' ? P.rows + '×' + P.cols : tk; v.typeAria = 'Plate type, ' + (tk === 'c' ? P.rows + ' by ' + P.cols : tk + '-well') + '. Change';
    v.openType = () => { hap(8); this.setState({ sheet: 'type', chTypesK: tk, chTypesR: P.rows, chTypesC: P.cols }); };
    v.multi = !!s.multi; v.multiBg = s.multi ? TINT : '#FFFFFF'; v.multiLine = s.multi ? '#16201C' : '#C4CDC9';
    v.toggleMulti = () => { hap(8); this.setState({ multi: !s.multi, wsel: s.multi ? sel.slice(0, 1) : sel }); };
    v.selCount = sel.length ? sel.length + (sel.length === 1 ? ' well selected' : ' wells selected') : 'No wells selected';
    v.selAll = () => { hap(8); this.setState({ wsel: ids.slice() }); }; v.selNone = () => { hap(8); this.setState({ wsel: [] }); };
    // a row letter or column number takes the whole line, and turns multi-select on
    const takeLine = line => { hap(10); const all = line.every(x => selSet[x]);
      const next = s.multi ? (all ? sel.filter(x => !line.includes(x)) : sel.concat(line.filter(x => !selSet[x]))) : line;
      this.setState({ multi: true, wsel: next }); };
    v.cols = P.cols;
    v.cell = Math.max(40, Math.min(56, Math.floor((322 - 22) / P.cols) - 4));
    v.colHeads = Array.from({ length: P.cols }, (_, c) => { const line = Array.from({ length: P.rows }, (_, r) => wid(r, c)), on = line.every(x => selSet[x]);
      return { t: String(c + 1), bg: on ? TINT : 'transparent', aria: 'Select column ' + (c + 1), pick: () => takeLine(line) }; });
    v.gridRows = Array.from({ length: P.rows }, (_, r) => { const line = Array.from({ length: P.cols }, (_, c) => wid(r, c)), on = line.every(x => selSet[x]);
      return { t: ROWL(r), bg: on ? TINT : 'transparent', aria: 'Select row ' + ROWL(r), pick: () => takeLine(line),
        wells: line.map(id => { const w = WS[id], isOn = !!selSet[id], filled = w && w.col != null;
          return { id, t: w && w.t ? w.t : '', fs: v.cell >= 52 ? 9.5 : 8, on: isOn, bg: filled ? WCOL[w.col % WCOL.length][1] : '#FFFFFF', bw: isOn ? 4 : 2, line: isOn ? '#16201C' : hasData(w) ? '#8A958F' : '#C4CDC9',
            aria: id + (w && w.t ? ', ' + w.t : ', empty') + (isOn ? ', selected' : ''),
            pick: () => { hap(8); if (s.multi) this.setState({ wsel: isOn ? sel.filter(x => x !== id) : sel.concat([id]) }); else this.setState({ wsel: [id] }); } }; }) }; });
    const noted = ids.filter(id => hasData(WS[id])).length;
    v.noted = P.rows + ' × ' + P.cols + ' · ' + noted + ' of ' + ids.length + ' wells noted';

    // ---------- the selected well(s) ----------
    const one = sel.length === 1, first = sel.length ? (WS[sel[0]] || { t: '', d: '', col: null, comps: [] }) : null;
    const same = k => sel.length && sel.every(id => ((WS[id] || {})[k] || '') === ((WS[sel[0]] || {})[k] || ''));
    v.hasSel = sel.length > 0; v.noSel = !sel.length;
    v.wellTitle = !sel.length ? 'No well selected' : one ? sel[0] : sel.length + ' wells';
    v.wT = sel.length && same('t') ? first.t || '' : ''; v.wD = sel.length && same('d') ? first.d || '' : '';
    v.tPh = sel.length > 1 && !same('t') ? 'Different titles: type to set all' : 'Type well title…';
    v.dPh = sel.length > 1 && !same('d') ? 'Different descriptions: type to set all' : 'Type well description…';
    v.setWT = e => { const x = e.target.value; editWells(sel, w => { w.t = x; }); };
    v.setWD = e => { const x = e.target.value; editWells(sel, w => { w.d = x; }); };
    const colSame = sel.length && sel.every(id => ((WS[id] || {}).col ?? null) === (first.col ?? null));
    v.wellColBg = sel.length && colSame && first.col != null ? WCOL[first.col % WCOL.length][1] : '#FFFFFF';
    v.colourAria = 'Colour for ' + v.wellTitle;
    v.openColour = () => { if (!sel.length) { hap(20); this.say('Select a well first'); return; } hap(8); this.setState({ sheet: 'colour' }); };
    v.copyWell = () => { if (!first) return; hap(10); this.setState({ clip: JSON.parse(JSON.stringify(first)) }); this.say('Copied ' + sel[0]); };
    v.pasteOp = s.clip ? 1 : .45; v.pasteLabel = 'Paste';
    v.pasteWell = () => { if (!s.clip) { hap(20); this.say('Copy a well first'); return; } hap(12); const c = s.clip;
      editWells(sel, w => { w.t = c.t; w.d = c.d; w.col = c.col; w.comps = (c.comps || []).map(k => Object.assign({}, k, { id: nid('k') })); }); this.say('Pasted into ' + v.wellTitle); };
    v.clearWellAria = 'Clear ' + v.wellTitle;
    v.clearWell = () => { const go = () => { hap(14); editPlate(p => { sel.forEach(id => { delete p.wells[id]; }); }); this.say('Cleared'); };
      if (sel.some(id => hasData(WS[id]))) this.ask('Clear ' + v.wellTitle + '?', 'The title, description, colour and components are removed.', 'Clear', go); else go(); };
    // components: in multi-select every selected well gets the list being edited
    v.compNote = sel.length > 1; v.compNoteText = 'Editing these sets the same component list in all ' + sel.length + ' selected wells.';
    const cl = first ? (first.comps || []) : [];
    const setComps = f => editWells(sel, w => { const base = JSON.parse(JSON.stringify(cl)); f(base); w.comps = base.map(k => Object.assign({}, k)); });
    v.comps = cl.map((k, i) => ({ name: k.name, nameAria: 'Component ' + (i + 1) + ' name', amt: k.amt == null ? 'amount' : fmtN(k.amt), amtInk: k.amt == null ? '#9AA4A0' : '#16201C', amtAria: 'Amount of ' + (k.name || 'component') + ', ' + (k.amt == null ? 'empty' : k.amt + ' ' + k.unit) + '. Edit',
      unit: k.unit, unitAria: 'Unit ' + k.unit + '. Change',
      setName: e => { const x = e.target.value; setComps(b => { b[i].name = x; }); },
      editAmt: () => this.openPad('amt:' + i, k.amt, 'Amount of ' + (k.name || 'component') + ' (' + k.unit + ')'),
      cycleUnit: () => { hap(6); setComps(b => { b[i].unit = UNITS[(UNITS.indexOf(b[i].unit) + 1) % UNITS.length]; }); },
      del: () => { hap(10); setComps(b => { b.splice(i, 1); }); }, delAria: 'Remove ' + (k.name || 'component ' + (i + 1)) }));
    v.addComp = () => { hap(10); setComps(b => { b.push(comp('', null)); }); };
    // summary: each component over this plate, in µL
    const toUL = (a, u) => a * (u === 'mL' ? 1000 : u === 'nL' ? 0.001 : 1);
    const agg = {}; ids.forEach(id => { const w = WS[id]; (w && w.comps || []).forEach(k => { const nm = (k.name || '').trim(); if (!nm) return; const g = agg[nm] || (agg[nm] = { wells: 0, ul: 0, amts: {} }); g.wells++; if (k.amt != null) { g.ul += toUL(k.amt, k.unit); g.amts[fmtN(k.amt) + ' ' + k.unit] = 1; } }); });
    const show = ul => ul >= 1000 ? fmtN(ul / 1000) + ' mL' : fmtN(ul) + ' µL';
    v.sum = Object.keys(agg).map(nm => { const g = agg[nm], one = Object.keys(g.amts);
      return { name: nm, total: show(g.ul), sub: g.wells + (g.wells === 1 ? ' well' : ' wells') + (one.length === 1 ? ' × ' + one[0] : ' · different amounts'),
        toMix: () => { hap(8); if (APP() && APP().openTool) { APP().openTool('mix', null, nm); return; } this.say('Opens Master Mix with ' + nm + ' in the app'); }, toBuf: () => { hap(8); if (APP() && APP().openTool) { APP().openTool('buf', null, nm); return; } this.say('Opens Medium / Buffer with ' + nm + ' in the app'); } }; });
    v.hasSum = v.sum.length > 0;
    v.table = ids.filter(id => hasData(WS[id])).map(id => { const w = WS[id]; return { id, t: w.t || '—', d: w.d || '—', bg: w.col != null ? WCOL[w.col % WCOL.length][1] : '#FFFFFF', k: (w.comps || []).filter(k => k.name).map(k => k.name + ' ' + (k.amt == null ? '' : fmtN(k.amt) + ' ' + k.unit)).join(', ') || '—' }; });
    v.hasTable = v.table.length > 0;
    v.clearMap = () => this.ask('Clear the whole map?', 'Every well on ' + P.name + ' loses its title, description, colour and components.', 'Clear map', () => { hap(20); editPlate(p => { p.wells = {}; }); this.say(P.name + ' cleared'); });

    // ---------- sheets ----------
    typePick('chTypes', s.chTypesK, s.chTypesR, s.chTypesC);
    v.isTypeSheet = sh === 'type';
    v.applyType = () => { const R2 = s.chTypesR, C2 = s.chTypesC;
      const lost = ids.filter(id => hasData(WS[id]) && (id.charCodeAt(0) - 65 >= R2 || +id.slice(1) > C2)).length;
      const go = () => { hap(14); editPlate(p => { p.rows = R2; p.cols = C2; Object.keys(p.wells).forEach(id => { if (id.charCodeAt(0) - 65 >= R2 || +id.slice(1) > C2) delete p.wells[id]; }); }); this.setState({ sheet: null, wsel: ['A1'] }); this.say('Now ' + R2 + ' × ' + C2); };
      if (R2 === P.rows && C2 === P.cols) { this.setState({ sheet: null }); return; }
      if (lost) this.ask('Change plate type?', lost + (lost === 1 ? ' labelled well does' : ' labelled wells do') + ' not fit on the new plate and will be removed. The rest keep their labels.', 'Change plate', go); else go(); };
    v.isColourSheet = sh === 'colour'; v.colourFor = 'For ' + v.wellTitle;
    v.swatches2 = WCOL.map((c, i) => { const on = colSame && first && first.col === i; return { aria: c[0] + (on ? ', chosen' : ''), on, bw: on ? 3 : 2, bg: c[1], op: on ? 1 : 0, pick: () => { hap(10); editWells(sel, w => { w.col = i; }); this.setState({ sheet: null }); } }; });
    v.noColour = () => { hap(10); editWells(sel, w => { w.col = null; }); this.setState({ sheet: null }); };
    v.isManageSheet = sh === 'manage';
    v.managed = pm.plates.map((p, i) => { const n = Object.keys(p.wells).filter(id => hasData(p.wells[id])).length, cur = i === pi;
      return { name: p.name, cols: p.cols, line: cur ? '#16201C' : '#C4CDC9', bg: cur ? TINT : '#FFFFFF', sub: p.rows + '×' + p.cols + ' · ' + n + ' wells noted',
        mini: Array.from({ length: p.rows * p.cols }, (_, k) => { const w = p.wells[wid(Math.floor(k / p.cols), k % p.cols)]; return w && w.col != null ? WCOL[w.col % WCOL.length][1] : '#FFFFFF'; }),
        nameAria: 'Name of ' + p.name, openAria: 'Open ' + p.name, copyAria: 'Copy ' + p.name, delAria: 'Delete ' + p.name, delOp: pm.plates.length > 1 ? 1 : .35,
        open: () => { hap(8); this.setState({ pl: i, sheet: null, wsel: ['A1'] }); },
        setName: e => { const x = e.target.value; this.edit(m => { m.plates[i].name = x; }); },
        copy: () => { hap(12); this.edit(m => { const d = JSON.parse(JSON.stringify(m.plates[i])); d.id = nid('pl'); d.name = p.name + ' (copy)'; m.plates.splice(i + 1, 0, d); }); this.say('Copied'); },
        del: () => { if (pm.plates.length < 2) { hap(20); this.say('A map needs at least one plate'); return; }
          this.ask('Delete ' + p.name + '?', 'The plate and every label on it are removed.', 'Delete', () => { hap(20); this.edit(m => { m.plates.splice(i, 1); }, { pl: Math.max(0, Math.min(pi, pm.plates.length - 2)) }); this.say('Plate deleted'); }); } }; });

    // ---------- auto-label ----------
    v.isAutoSheet = sh === 'auto';
    const seg = (list, cur, key) => list.map(x => ({ label: x[1], on: cur === x[0], bg: cur === x[0] ? TINT : 'transparent', line: cur === x[0] ? '#16201C' : 'transparent', ink: cur === x[0] ? '#16201C' : '#5A6862', pick: () => { hap(8); this.setState({ [key]: x[0] }); } }));
    v.alModes = seg([['num', 'Numbered'], ['dil', 'Dilution series']], s.alMode, 'alMode'); v.alModesN = 2;
    v.alIsDil = s.alMode === 'dil';
    const dirKey = v.alIsDil ? 'alDirDil' : 'alDir', dirNow = s[dirKey];
    v.alDirs = seg(v.alIsDil ? [['col', 'Across columns'], ['row', 'Down rows']] : [['row', 'Along rows'], ['col', 'Down columns']], dirNow, dirKey); v.alDirsN = 2;
    v.alDirLabel = v.alIsDil ? 'Each step of the series goes' : 'Number the wells';
    v.alUnits = seg([['nM', 'nM'], ['µM', 'µM'], ['mM', 'mM'], ['%', '%'], ['x', '1:N']], s.alUnit, 'alUnit'); v.alUnitsN = 5;
    v.alScopes = seg([['sel', 'Selected wells (' + sel.length + ')'], ['all', 'Whole plate (' + ids.length + ')']], s.alScope, 'alScope'); v.alScopesN = 2;
    v.alPrefix = s.alPrefix; v.setAlPrefix = e => this.setState({ alPrefix: e.target.value });
    v.alPrefixLabel = v.alIsDil ? 'Compound' : 'Label'; v.alPrefixPh = v.alIsDil ? 'e.g. Drug X' : 'e.g. Sample';
    v.alStartShow = fmtN(s.alStart) + ' ' + (s.alUnit === 'x' ? '×' : s.alUnit); v.alFoldShow = '÷ ' + fmtN(s.alFold);
    v.alStartAria = 'Highest concentration, ' + s.alStart + '. Edit'; v.alFoldAria = 'Dilution factor, ' + s.alFold + '. Edit';
    v.editAlStart = () => this.openPad('alStart', s.alStart, 'Highest concentration'); v.editAlFold = () => this.openPad('alFold', s.alFold, 'Dilute each step by');
    const target = (s.alScope === 'all' ? ids : sel).slice().sort((a, b) => { const ra = a.charCodeAt(0), rb = b.charCodeAt(0), ca = +a.slice(1), cb = +b.slice(1);
      return dirNow === 'col' ? (ca - cb || ra - rb) : (ra - rb || ca - cb); });
    const labelFor = () => { const out = {}; const pre = (s.alPrefix || '').trim();
      if (!v.alIsDil) target.forEach((id, i) => { out[id] = { t: (pre || 'Sample') + ' ' + (i + 1) }; });
      else { const steps = [...new Set(target.map(id => dirNow === 'col' ? +id.slice(1) : id.charCodeAt(0)))].sort((a, b) => a - b);
        target.forEach(id => { const k = steps.indexOf(dirNow === 'col' ? +id.slice(1) : id.charCodeAt(0)), val = s.alStart / Math.pow(s.alFold, k);
          out[id] = { t: (pre ? pre + ' ' : '') + (s.alUnit === 'x' ? '1:' + fmtN(Math.pow(s.alFold, k)) : fmtN(val) + ' ' + s.alUnit), col: k % WCOL.length }; }); }
      return out; };
    const lab = labelFor(), shown = target.slice(0, 4).map(id => id + ' → ' + lab[id].t);
    v.alPreview = target.length ? shown.join(' · ') + (target.length > 4 ? ' · … ' + (target.length - 4) + ' more' : '') : 'Select some wells first, or choose Whole plate.';
    v.alOp = target.length && (!v.alIsDil || (s.alStart > 0 && s.alFold > 1)) ? 1 : .45;
    v.alBtn = 'Label ' + target.length + (target.length === 1 ? ' well' : ' wells');
    v.applyAuto = () => { if (!target.length) { hap(20); this.say('Select some wells first'); return; } if (v.alIsDil && !(s.alFold > 1)) { hap(20); this.say('Dilute by more than 1'); return; }
      hap(14); editWells(target, (w, id) => { w.t = lab[id].t; if (lab[id].col != null) w.col = lab[id].col; }); this.setState({ sheet: null }); this.say(target.length + ' wells labelled'); };
    v.openAuto = () => { hap(8); this.setState({ sheet: 'auto', alScope: sel.length > 1 ? 'sel' : 'all' }); };

    // ---------- pipetting mode ----------
    const pip = s.pip, labelled = ids.filter(id => hasData(WS[id])), base = labelled.length ? labelled : ids;
    v.openPip = e => { this.grab(e); hap(12); this.setState({ pip: { order: 'row', done: {}, notes: {}, hist: [], fut: [], idx: 0 }, noteOpen: false, exitVal: 0 }); };
    v.pipOn = !!pip;
    if (pip) {
      const order = base.slice().sort((a, b) => { const ra = a.charCodeAt(0), rb = b.charCodeAt(0), ca = +a.slice(1), cb = +b.slice(1); return pip.order === 'col' ? (ca - cb || ra - rb) : (ra - rb || ca - cb); });
      const idx = Math.min(pip.idx, order.length - 1), cur = order[idx], w = WS[cur] || {}, marked = order.filter(id => pip.done[id]).length, nDone = order.filter(id => pip.done[id] === 'done').length;
      const allDone = marked === order.length;
      const setPip = (p, extra) => this.setState(Object.assign({ pip: Object.assign({}, pip, p) }, extra || {}));
      const nextOpen = (from, done) => { for (let k = 1; k <= order.length; k++) { const j = (from + k) % order.length; if (!done[order[j]]) return j; } return from; };
      v.pipCount = nDone + ' of ' + order.length + ' done';
      v.pipOrders = [['row', 'By row'], ['col', 'By column']].map(x => { const on = pip.order === x[0]; return { label: x[1], on, bg: on ? TINT : 'transparent', line: on ? '#16201C' : 'transparent', ink: on ? '#16201C' : '#5A6862',
        pick: () => { if (on) return; hap(8);
          const o2 = base.slice().sort((a, b) => { const ra = a.charCodeAt(0), rb = b.charCodeAt(0), ca = +a.slice(1), cb = +b.slice(1); return x[0] === 'col' ? (ca - cb || ra - rb) : (ra - rb || ca - cb); });
          const first = o2.findIndex(id => !pip.done[id]); setPip({ order: x[0], idx: first < 0 ? 0 : first }); } }; });
      v.pcell = Math.max(22, Math.min(40, Math.floor(340 / P.cols) - 3));
      v.pipWells = ids.map(id => { const st = pip.done[id], isCur = id === cur && !allDone, inOrder = order.includes(id), ww = WS[id];
        return { bg: ww && ww.col != null ? WCOL[ww.col % WCOL.length][1] : '#FFFFFF', op: !inOrder ? .3 : st ? .45 : 1, bw: isCur ? 3 : 1.5, bs: isCur ? 'dashed' : 'solid', line: isCur ? '#16201C' : '#8A958F', mark: st === 'done' ? '✓' : st === 'skip' ? '–' : '' }; });
      v.pipAllDone = allDone; v.pipHasCur = !allDone;
      v.pipSummary = nDone + ' pipetted' + (marked - nDone ? ', ' + (marked - nDone) + ' skipped' : '') + '.';
      v.pipWell = cur; v.pipState = pip.done[cur] === 'done' ? 'Pipetted' : pip.done[cur] === 'skip' ? 'Skipped' : 'Well ' + (idx + 1) + ' of ' + order.length;
      v.pipTitle = w.t || (hasData(w) ? 'Untitled well' : 'Empty well'); v.pipDesc = w.d || ''; v.pipHasDesc = !!w.d;
      v.pipBg = w.col != null ? WCOL[w.col % WCOL.length][1] : '#FFFFFF';
      v.pipComps = (w.comps || []).filter(k => k.name).map(k => ({ name: k.name, amt: k.amt == null ? '—' : fmtN(k.amt) + ' ' + k.unit }));
      v.pipNote = pip.notes[cur] || ''; v.pipHasNote = !!pip.notes[cur];
      const mark = st => { hap(st === 'done' ? 14 : 10); const done = Object.assign({}, pip.done, { [cur]: st });
        setPip({ done, hist: pip.hist.concat([{ id: cur, prev: pip.done[cur] || null, idx }]), fut: [], idx: nextOpen(idx, done) }, { noteOpen: false }); };
      v.pipDone = () => mark('done'); v.pipSkip = () => mark('skip');
      v.undoOp = pip.hist.length ? 1 : .35; v.redoOp = pip.fut.length ? 1 : .35;
      v.pipUndo = () => { if (!pip.hist.length) { hap(20); this.say('Nothing to undo'); return; } hap(10); const h = pip.hist[pip.hist.length - 1], done = Object.assign({}, pip.done);
        if (h.prev) done[h.id] = h.prev; else delete done[h.id]; setPip({ done, hist: pip.hist.slice(0, -1), fut: pip.fut.concat([{ id: h.id, st: pip.done[h.id], idx: h.idx }]), idx: h.idx }); };
      v.pipRedo = () => { if (!pip.fut.length) { hap(20); this.say('Nothing to redo'); return; } hap(10); const f = pip.fut[pip.fut.length - 1], done = Object.assign({}, pip.done, { [f.id]: f.st });
        setPip({ done, fut: pip.fut.slice(0, -1), hist: pip.hist.concat([{ id: f.id, prev: pip.done[f.id] || null, idx: f.idx }]), idx: nextOpen(f.idx, done) }); };
      v.pipPrev = () => { hap(8); setPip({ idx: (idx - 1 + order.length) % order.length }, { noteOpen: false }); };
      v.pipNext = () => { hap(8); setPip({ idx: (idx + 1) % order.length }, { noteOpen: false }); };
      v.pipRestart = () => { hap(14); setPip({ done: {}, hist: [], fut: [], idx: 0 }); };
      v.noteOpen = !!s.noteOpen; v.noteClosed = !s.noteOpen; v.noteBtn = pip.notes[cur] ? 'Edit note' : 'Add note';
      v.noteAria = 'Note for ' + cur; v.notePh = 'Note for ' + cur + '…'; v.noteTxt = s.noteTxt;
      v.setNoteTxt = e => this.setState({ noteTxt: e.target.value });
      v.noteOpenFn = () => { hap(8); this.setState({ noteOpen: true, noteTxt: pip.notes[cur] || '' }); };
      v.noteCancel = () => { hap(6); this.setState({ noteOpen: false }); };
      v.noteSave = () => { hap(12); const notes = Object.assign({}, pip.notes); if ((s.noteTxt || '').trim()) notes[cur] = s.noteTxt.trim(); else delete notes[cur]; setPip({ notes }, { noteOpen: false }); this.say('Note saved'); };
      v.exitVal = s.exitVal || 0;
      v.exitSlide = e => { const x = +e.target.value; if (x >= 92) { hap(14); this.setState({ pip: null, exitVal: 0, noteOpen: false }); this.say(nDone + ' of ' + order.length + ' wells pipetted'); } else this.setState({ exitVal: x }); };
    }
    return v;
