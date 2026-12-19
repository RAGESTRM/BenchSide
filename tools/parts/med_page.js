    // ---------- unit sheet ----------
    v.isUnitSheet = sh === 'unit';
    if (sh === 'unit' && s.unitFor) {
      const uf = s.unitFor;
      const comp = uf.cid ? ((it || {}).comps || []).find(c => c.id === uf.cid) : null;
      const cur = comp ? comp[uf.field] : (it || {})[uf.field];
      const btn = u => ({ label: u, on: u === cur, bg: u === cur ? '#EFE8F6' : '#FFFFFF', line: u === cur ? '#16201C' : '#C4CDC9',
        pick: () => { hap(8); this.edit(n => { if (uf.cid) { const c = n.comps.find(x => x.id === uf.cid); c[uf.field] = u; if (uf.field === 'concU' && c.kind === 'stock') c.stockU = u; } else n[uf.field] = u; }, { sheet: null }); } });
      if (uf.kind === 'vol') { v.unitGroups = [{ name: 'Volume', cols: 4, units: Object.keys(VU).map(btn) }]; v.unitNote = ''; }
      else if (uf.kind === 'amt') { v.unitGroups = [{ name: 'Mass', cols: 4, units: ['ng', 'µg', 'mg', 'g'].map(btn) }, { name: 'Volume', cols: 4, units: AU_VOL.map(btn) }, { name: 'Other', cols: 3, units: ['Units', 'Drops', 'Pieces'].map(btn) }]; v.unitNote = 'A fixed amount is added as it is, whatever the final volume.'; }
      else { v.unitGroups = CGROUPS.map(g => ({ name: g[0], cols: g[2], units: g[1].map(btn) })); v.unitNote = 'The stock has to use the same kind of unit as the final concentration.'; }
    }
    // ---------- molar mass library ----------
    v.isLibSheet = sh === 'lib'; v.libQ = s.libQ; v.setLibQ = e => this.setState({ libQ: e.target.value });
    const q = (s.libQ || '').trim().toLowerCase(), cat = s.libCat || 'all';
    v.libCats = LIBCATS.map(lc => ({ name: lc[1], bg: cat === lc[0] ? '#FBF3E3' : '#FFFFFF', line: cat === lc[0] ? '#C98A2E' : '#C4CDC9', pick: () => { hap(6); this.setState({ libCat: lc[0] }); } }));
    const libL = LIB.filter(c => (cat === 'all' || c[3] === cat) && (!q || c[0].toLowerCase().includes(q) || c[1].toLowerCase().includes(q)));
    v.lib = libL.map(c => ({ name: c[0], formula: c[1], mw: c[2], bg: '#FFFFFF', line: '#C4CDC9',
      pick: () => { hap(10); const cid = s.libFor; this.edit(n => { const x = n.comps.find(y => y.id === cid); x.mw = c[2]; x.mwName = c[0]; if (!x.name) x.name = c[0]; }, { sheet: null }); } }));
    v.libEmpty = !libL.length;
    // ---------- new-recipe sheet ----------
    v.presets = Object.keys(PRESETS).map(k => ({ label: PRESETS[k].label, sub: PRESETS[k].sub, col: PRESETS[k].cap, on: s.newPreset === k,
      dot: s.newPreset === k ? 1 : 0, bg: s.newPreset === k ? '#EFE8F6' : '#FFFFFF', line: s.newPreset === k ? '#16201C' : '#C4CDC9',
      pick: () => { hap(8); this.setState({ newPreset: k }); } }));
    v.createNew = () => { const key = s.newPreset, b = blank(s.newName.trim() || PRESETS[key].label, key); b.folder = s.folder;
      if (APP()) APP().put(b); hap(14); this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null }); };
    // ---------- recipe page ----------
    if (!isCount) return v;
    const dec = it.dec, comps = it.comps, finalML = (it.vol || 0) * VU[it.volU || 'mL'];
    v.curName = it.name;
    v.desc = it.desc; v.descOpen = s.descOpen; v.descRot = s.descOpen ? 180 : 0;
    v.descLabel = it.desc ? it.desc.slice(0, 44) + (it.desc.length > 44 ? '…' : '') : 'Description';
    v.toggleDesc = () => this.setState({ descOpen: !s.descOpen });
    v.setDesc = e => this.edit(n => { n.desc = e.target.value; });
    v.fvText = s.pad === 'vol' ? (s.padTxt || '0') : String(it.vol); v.fvLine = s.pad === 'vol' ? '#16201C' : '#C4CDC9'; v.fvBg = s.pad === 'vol' ? '#FBF6EC' : '#FFFFFF';
    v.fvAria = 'Final volume, ' + it.vol + ' ' + it.volU + '. Edit'; v.editFv = () => this.openPad('vol', it.vol, 'Final volume');
    v.fvUnit = it.volU; v.pickFvUnit = () => { hap(8); this.setState({ sheet: 'unit', unitFor: { field: 'volU', kind: 'vol' } }); };
    // per-component maths
    const calcOne = c => {
      const o = { vol: 0, mass: 0, err: '', out: '—', outLabel: 'Add', kind: c.kind };
      if (c.kind === 'stock') {
        o.outLabel = 'Stock volume';
        if (c.conc == null || c.stock == null) { o.err = ''; return o; }
        const kf = CU[c.concU], ks = CU[c.stockU];
        if (!kf || !ks || kf[0] !== ks[0]) { o.err = 'The stock and the final concentration must be the same kind of unit.'; return o; }
        const f = c.conc * kf[1], st = c.stock * ks[1];
        if (!(st > 0)) { o.err = 'Stock concentration must be more than 0.'; return o; }
        if (st <= f) { o.err = 'Stock concentration must be greater than the desired concentration.'; return o; }
        o.vol = f / st * finalML; o.out = fmtVol(o.vol, dec, s.disp[c.id]); return o;
      }
      if (c.kind === 'solid') {
        o.outLabel = 'Weigh out';
        if (c.conc == null) return o;
        const kf = CU[c.concU];
        if (kf[0] === 'mol') {
          if (c.mw == null) { o.err = 'Molar units need a molecular weight — tap the list button for common reagents.'; return o; }
          o.mass = c.conc * kf[1] * (finalML / 1000) * c.mw;
        } else if (kf[0] === 'mass') { o.mass = c.conc * kf[1] * finalML / 1000; }
        else { o.err = 'A solid needs a molar or mass-per-volume concentration.'; return o; }
        o.out = fmtMass(o.mass, dec, s.disp[c.id]); return o;
      }
      o.outLabel = 'Add';
      if (c.amt == null) return o;
      const isVol = AU_VOL.includes(c.amtU), isMass = ['ng', 'µg', 'mg', 'g'].includes(c.amtU);
      let amt = c.amt;
      if (c.inVol != null && c.inVol > 0) amt = c.amt * (finalML / (c.inVol * VU[c.inVolU || 'mL']));
      if (isVol) { o.vol = amt * VU[c.amtU]; o.out = fmtVol(o.vol, dec, s.disp[c.id]); }
      else if (isMass) { o.mass = amt * AU[c.amtU]; o.out = fmtMass(o.mass, dec, s.disp[c.id]); }
      else { o.out = fmt(amt, dec) + ' ' + c.amtU; }
      return o;
    };
    const calcs = comps.map(calcOne);
    const liquidML = calcs.reduce((a, o) => a + (o.err ? 0 : o.vol), 0);
    const solventML = finalML - liquidML;
    // bottle bands
    const H = 150, top = 40;
    const bandsSrc = comps.map((c, i) => ({ name: c.name || 'Component', col: COLS[c.col % COLS.length][0], ml: calcs[i].err ? 0 : calcs[i].vol }))
      .filter(b => b.ml > 0).concat(solventML > 0 ? [{ name: it.solvent || 'Solvent', col: SOLVENT_COL, ml: solventML, solvent: true }] : []);
    const totForBands = bandsSrc.reduce((a, b) => a + b.ml, 0) || 1;
    let yy = top + H;
    v.bands = bandsSrc.map(b => { const h = Math.max(10, Math.round(b.ml / totForBands * H)); yy -= h; const nm = b.name.length > 13 ? b.name.slice(0, 11) + '…' : b.name; return { y: yy, h, col: b.col, name: nm, ty: yy + h / 2 + 4, showLabel: h >= 17 }; });
    v.surfY = v.bands.length ? v.bands[v.bands.length - 1].y : 260;
    v.cap = (PRESETS[it.preset] || PRESETS.custom).cap;
    
    v.bottleAria = it.name + ', ' + fmtVol(finalML, dec) + ' with ' + comps.length + ' components';
    // summary
    v.dec = dec; v.gearOpen = s.gear; v.toggleGear = () => this.setState({ gear: !s.gear });
    v.decDown = () => this.edit(n => { n.dec = Math.max(0, n.dec - 1); }); v.decUp = () => this.edit(n => { n.dec = Math.min(4, n.dec + 1); });
    const cycle = (id, isMass) => () => { hap(6); const cyc = isMass ? MASS_CYCLE : VOL_CYCLE, cur = s.disp[id] || 'Auto';
      this.setState({ disp: Object.assign({}, s.disp, { [id]: cyc[(cyc.indexOf(cur) + 1) % cyc.length] }) }); };
    v.summary = comps.map((c, i) => { const o = calcs[i], on = !!it.done[c.id], isMass = o.kind === 'solid' || (o.kind === 'fixed' && o.mass > 0);
      return { name: c.name || 'Component ' + (i + 1), col: COLS[c.col % COLS.length][0], val: o.out, isSolvent: false,
        sub: o.kind === 'stock' && c.conc != null ? 'to ' + fmt(c.conc, dec) + ' ' + c.concU : (c.note || ''), hasSub: !!(o.kind === 'stock' && c.conc != null) || !!c.note,
        err: o.err, on, boxBg: on ? '#3E9B5C' : '#FFFFFF', tickOp: on ? 1 : 0, strike: on ? 'line-through' : 'none', op: on ? .55 : 1,
        tickAria: (on ? 'Added' : 'Not added yet') + ': ' + (c.name || 'component'), volAria: (c.name || 'component') + ', ' + o.out + '. Tap to change unit',
        cycle: cycle(c.id, isMass),
        tick: () => { hap(8); this.edit(n => { n.done = Object.assign({}, n.done); if (n.done[c.id]) delete n.done[c.id]; else n.done[c.id] = true; }); } }; })
      .concat([{ name: it.solvent || 'Solvent', col: SOLVENT_COL, isSolvent: true, val: solventML >= 0 ? fmtVol(solventML, dec, s.disp.solv) : '—',
        sub: solventML >= 0 ? 'Fill up to ' + fmtVol(finalML, dec) : '', hasSub: solventML >= 0,
        err: solventML < 0 ? 'The components already come to ' + fmtVol(liquidML, dec) + ', more than the final volume.' : '',
        on: !!it.done.solv, boxBg: it.done.solv ? '#3E9B5C' : '#FFFFFF', tickOp: it.done.solv ? 1 : 0, strike: it.done.solv ? 'line-through' : 'none', op: it.done.solv ? .55 : 1,
        tickAria: (it.done.solv ? 'Added' : 'Not added yet') + ': solvent', volAria: 'Solvent, tap to change unit', cycle: cycle('solv', false),
        tick: () => { hap(8); this.edit(n => { n.done = Object.assign({}, n.done); if (n.done.solv) delete n.done.solv; else n.done.solv = true; }); } }]);
    v.totalVol = fmtVol(finalML, dec);
    v.copyRecipe = () => { hap(10);
      const lines = comps.map((c, i) => (c.name || 'Component') + '\t' + calcs[i].out + (calcs[i].err ? '\t(' + calcs[i].err + ')' : ''))
        .concat([(it.solvent || 'Solvent') + '\t' + fmtVol(Math.max(0, solventML), dec), 'Final volume\t' + fmtVol(finalML, dec)]);
      try { navigator.clipboard.writeText(it.name + '\n' + lines.join('\n')); } catch (e) {} this.say('Copied — paste into a sheet or notes'); };
    // components
    v.compCount = comps.length + (comps.length === 1 ? ' component' : ' components');
    v.comps = comps.map((c, i) => {
      const C = COLS[c.col % COLS.length], o = calcs[i], ki = Math.max(0, KINDS.findIndex(k => k[0] === c.kind));
      const cell = (key, val, title, unit, unitField, unitKind, lib) => ({
        text: s.pad === key ? (s.padTxt || '0') : (val == null ? '—' : String(val)), ink: val == null ? '#8A958F' : '#16201C',
        line: s.pad === key ? '#16201C' : '#C4CDC9', bg: s.pad === key ? '#FBF6EC' : 'rgba(255,255,255,.75)',
        edit: () => this.openPad(key, val, title + ' · ' + (c.name || 'component')),
        aria: title + ' for ' + (c.name || 'component') + ', ' + (val == null ? 'empty' : val + (unit ? ' ' + unit : '')) + '. Edit',
        hasUnit: !!unitField, unit: unit, unitAria: title + ' unit for ' + (c.name || 'component') + ', ' + unit + '. Change',
        pickUnit: () => { hap(8); this.setState({ sheet: 'unit', unitFor: { cid: c.id, field: unitField, kind: unitKind } }); },
        hasLib: !!lib, openLib: () => { hap(8); this.setState({ sheet: 'lib', libFor: c.id, libQ: '', libCat: 'all' }); } });
      let fields = [];
      if (c.kind === 'stock') fields = [
        Object.assign({ label: 'Desired conc.' }, cell('conc' + c.id, c.conc, 'Desired concentration', c.concU, 'concU', 'conc')),
        Object.assign({ label: 'Stock conc.' }, cell('stock' + c.id, c.stock, 'Stock concentration', c.stockU, 'stockU', 'conc'))];
      else if (c.kind === 'solid') fields = [
        Object.assign({ label: 'Desired conc.' }, cell('conc' + c.id, c.conc, 'Desired concentration', c.concU, 'concU', 'conc')),
        Object.assign({ label: c.mwName ? c.mwName : 'Mol. weight' }, cell('mw' + c.id, c.mw, 'Molecular weight', 'g/mol', null, null, true))];
      else fields = [
        Object.assign({ label: 'Amount' }, cell('amt' + c.id, c.amt, 'Amount', c.amtU, 'amtU', 'amt')),
        Object.assign({ label: 'Per batch of' }, cell('inVol' + c.id, c.inVol, 'Batch volume this amount is for', c.inVolU, 'inVolU', 'vol'))];
      return { name: c.name, note: c.note, col: C[0], bg: C[0], delay: Math.min(i, 6) * 40,
        nameAria: 'Component ' + (i + 1) + ' name', noteAria: (c.note ? 'Note: ' + c.note : 'Add a note') + ' for ' + (c.name || 'this component'), noteFieldAria: 'Note for ' + (c.name || 'component'),
        noteOpen: s.noteFor === c.id || !!c.note, noteBg: c.note ? C[0] : 'rgba(255,255,255,.75)', noteLine: c.note ? '#16201C' : '#C4CDC9',
        toggleNote: () => { hap(8); this.setState({ noteFor: s.noteFor === c.id ? null : c.id }); },
        colAria: 'Colour for ' + (c.name || 'component') + '. Tap to change', cycleCol: () => { hap(8); this.edit(n => { const x = n.comps.find(y => y.id === c.id); x.col = (x.col + 1) % COLS.length; }); },
        delAria: 'Remove ' + (c.name || 'component'), del: () => this.ask('Remove this component?', '“' + (c.name || 'Component') + '” comes out of the recipe.', 'Remove', () => { hap(12); this.edit(n => { n.comps = n.comps.filter(y => y.id !== c.id); }); }),
        rename: e => this.edit(n => { n.comps.find(y => y.id === c.id).name = e.target.value; }),
        setNote: e => this.edit(n => { n.comps.find(y => y.id === c.id).note = e.target.value; }),
        kinds: KINDS.map((k, j) => ({ label: k[1], icon: k[2], on: j === ki, color: j === ki ? '#16201C' : '#5A6862',
          pick: () => { if (j === ki) return; hap(8); this.edit(n => { const x = n.comps.find(y => y.id === c.id); x.kind = k[0]; if (k[0] === 'fixed' && x.amtU == null) x.amtU = 'g'; }); } })),
        kL: 'calc(' + (ki * 100 / 3) + '% + ' + (ki === 0 ? 3 : 1) + 'px)', kR: 'calc(' + ((2 - ki) * 100 / 3) + '% + ' + (ki === 2 ? 3 : 1) + 'px)',
        fields, out: o.out, outLabel: o.outLabel, outInk: o.err ? '#B0272F' : (o.out === '—' ? '#8A958F' : '#16201C'), err: o.err };
    });
    v.addComp = () => { hap(10); const used = comps.map(c => c.col); let col = 0; while (used.includes(col) && col < COLS.length - 1) col++;
      this.edit(n => { n.comps = n.comps.concat([{ id: nid('c'), name: '', kind: 'stock', conc: null, concU: 'mM', stock: null, stockU: 'mM', mw: null, mwName: '', amt: null, amtU: 'g', inVol: null, inVolU: 'mL', col, note: '' }]); }); };
    return v;
