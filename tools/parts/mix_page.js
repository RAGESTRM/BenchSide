    // ---------- unit sheet (shared) ----------
    v.isUnitSheet = sh === 'unit';
    if (sh === 'unit' && s.unitFor) {
      const uf = s.unitFor;
      const cur = uf.rid ? (((it || {}).rows || []).find(r => r.id === uf.rid) || {})[uf.field] : (it || {})[uf.field];
      const btn = u => ({ label: u, on: u === cur, bg: u === cur ? '#F6EED8' : '#FFFFFF', line: u === cur ? '#16201C' : '#C4CDC9',
        pick: () => { hap(8); this.edit(n => { if (uf.rid) { const r = n.rows.find(x => x.id === uf.rid); r[uf.field] = u; } else n[uf.field] = u; }, { sheet: null }); } });
      v.unitGroups = uf.kind === 'vol' ? [{ name: 'Volume', cols: 3, units: Object.keys(VU).map(btn) }]
        : [{ name: 'Fold and activity', cols: 3, units: ['×', 'U/µL', '%'].map(btn) }, { name: 'Molar', cols: 4, units: ['M', 'mM', 'µM', 'nM'].map(btn) }, { name: 'Mass per volume', cols: 3, units: ['mg/mL', 'µg/mL', 'ng/µL'].map(btn) }];
      v.unitNote = uf.kind === 'vol' ? '' : 'The final concentration is worked out in whatever unit you pick here.';
    }
    // ---------- mix page ----------
    // ---------- new-mix sheet ----------
    v.presets = Object.keys(PRESETS).map(k => ({ label: PRESETS[k].label, sub: PRESETS[k].sub, col: PRESETS[k].col, on: s.newPreset === k,
      dot: s.newPreset === k ? 1 : 0, bg: s.newPreset === k ? '#F6EED8' : '#FFFFFF', line: s.newPreset === k ? '#16201C' : '#C4CDC9',
      pick: () => { hap(8); this.setState({ newPreset: k }); } }));
    v.createNew = () => { const key = s.newPreset, b = blank(s.newName.trim() || PRESETS[key].label, key); b.folder = s.folder;
      if (APP()) APP().put(b); hap(14); this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null }); };
    if (!isCount) return v;
    const rows = it.rows, dec = it.dec, rxVolUL = (it.rxVol || 0) * VU[it.rxVolU || 'µL'];
    const effRx = it.ovMode === '% extra' ? (it.rx || 0) * (1 + (it.ov || 0) / 100) : (it.rx || 0) + (it.ov || 0);
    const perUL = r => (r.per == null ? 0 : r.per) * VU[r.perU || 'µL'];
    const usedUL = rows.reduce((a, r) => a + perUL(r), 0);
    const leftUL = rxVolUL - usedUL;
    v.curName = it.name;
    v.desc = it.desc; v.descOpen = s.descOpen; v.descRot = s.descOpen ? 180 : 0;
    v.descLabel = it.desc ? it.desc.slice(0, 44) + (it.desc.length > 44 ? '…' : '') : 'Description';
    v.toggleDesc = () => this.setState({ descOpen: !s.descOpen });
    v.setDesc = e => this.edit(n => { n.desc = e.target.value; });
    // tube
    const fillFrac = Math.max(.08, Math.min(1, rxVolUL ? Math.min(1, usedUL / rxVolUL) * .78 + .12 : .4));
    const H = 118, lh = Math.round(H * fillFrac);
    v.liqY = 164 - lh; v.fill = KC((PRESETS[it.preset] || PRESETS.custom).col); v.cap = KC((PRESETS[it.preset] || PRESETS.custom).cap);
    v.tubeAria = 'Tube holding ' + fmt(effRx * rxVolUL / 1000, dec) + ' mL of mix';
    // setup
    v.setupBg = '#F6EED8'; v.setupOpen = s.setupOpen; v.setupRot = s.setupOpen ? 180 : 0; v.toggleSetup = () => this.setState({ setupOpen: !s.setupOpen });
    v.setupSummary = s.setupOpen ? '' : it.rx + ' × ' + fmt(it.rxVol, dec) + ' ' + it.rxVolU + ' · +' + it.ov + (it.ovMode === '% extra' ? '%' : ' rx');
    const padCell = (key, val, title) => ({ text: val == null ? '—' : String(val), line: s.pad === key ? '#16201C' : '#C4CDC9', bg: s.pad === key ? '#FBF6EC' : '#FFFFFF',
      open: () => this.openPad(key, val, title) });
    const c1 = padCell('rx', it.rx, 'Number of reactions'); v.rxText = s.pad === 'rx' ? (s.padTxt || '0') : c1.text; v.rxLine = c1.line; v.rxBg = c1.bg; v.editRx = c1.open; v.rxAria = 'Number of reactions, ' + it.rx + '. Edit';
    const c2 = padCell('ov', it.ov, 'Overage (' + it.ovMode + ')'); v.ovText = s.pad === 'ov' ? (s.padTxt || '0') : c2.text; v.ovLine = c2.line; v.ovBg = c2.bg; v.editOv = c2.open; v.ovAria = 'Overage, ' + it.ov + ' ' + it.ovMode + '. Edit';
    const c3 = padCell('rxVol', it.rxVol, 'Total volume per reaction'); v.rvText = s.pad === 'rxVol' ? (s.padTxt || '0') : c3.text; v.rvLine = c3.line; v.rvBg = c3.bg; v.editRv = c3.open; v.rvAria = 'Total volume per reaction, ' + it.rxVol + ' ' + it.rxVolU + '. Edit';
    v.ovMode = it.ovMode; v.toggleOvMode = () => { hap(8); this.edit(n => { n.ovMode = n.ovMode === '% extra' ? '+ reactions' : '% extra'; n.ov = n.ovMode === '% extra' ? 10 : 1; }); };
    v.whyOver = () => this.say('Overage makes a little extra mix to cover pipetting losses');
    v.rvUnit = it.rxVolU; v.pickRvUnit = () => { hap(8); this.setState({ sheet: 'unit', unitFor: { field: 'rxVolU', kind: 'vol' } }); };
    v.water = it.water; v.wBg = it.water ? '#C99A1E' : '#E4E6E5'; v.wX = it.water ? 25 : 3;
    v.toggleWater = () => { hap(8); this.edit(n => { n.water = !n.water; }); };
    v.solvent = it.solvent; v.setSolvent = e => this.edit(n => { n.solvent = e.target.value; });
    // reagents
    v.reagentCount = rows.length + (rows.length === 1 ? ' reagent' : ' reagents');
    v.reagents = rows.map((r, i) => { const C = COLS[r.col % COLS.length], pk = 'per' + r.id, sk = 'stock' + r.id;
      const finalTxt = (() => { if (r.stock == null || !rxVolUL) return '—'; const f = r.stock * perUL(r) / rxVolUL; return fmt(f, dec) + ' ' + (r.stockU === '×' ? '×' : r.stockU); })();
      return { name: r.name, note: r.note, col: C[0], bg: C[0], delay: Math.min(i, 6) * 40,
        nameAria: 'Reagent ' + (i + 1) + ' name', noteAria: (r.note ? 'Note: ' + r.note : 'Add a note') + ' for ' + (r.name || 'this reagent'), noteFieldAria: 'Note for ' + (r.name || 'reagent'),
        noteOpen: s.noteFor === r.id || !!r.note, noteBg: r.note ? C[0] : 'rgba(255,255,255,.75)', noteLine: r.note ? '#16201C' : '#C4CDC9',
        toggleNote: () => { hap(8); this.setState({ noteFor: s.noteFor === r.id ? null : r.id }); },
        colAria: 'Colour for ' + (r.name || 'reagent') + '. Tap to change', cycleCol: () => { hap(8); this.edit(n => { const x = n.rows.find(q => q.id === r.id); x.col = (x.col + 1) % COLS.length; }); },
        delAria: 'Remove ' + (r.name || 'reagent'), del: () => this.ask('Remove this reagent?', '“' + (r.name || 'Reagent') + '” comes out of the mix.', 'Remove', () => { hap(12); this.edit(n => { n.rows = n.rows.filter(q => q.id !== r.id); }); }),
        rename: e => this.edit(n => { n.rows.find(q => q.id === r.id).name = e.target.value; }),
        setNote: e => this.edit(n => { n.rows.find(q => q.id === r.id).note = e.target.value; }),
        perText: s.pad === pk ? (s.padTxt || '0') : (r.per == null ? '—' : String(r.per)), perInk: r.per == null ? '#8A958F' : '#16201C',
        perLine: s.pad === pk ? '#16201C' : '#C4CDC9', perBg: s.pad === pk ? '#FBF6EC' : 'rgba(255,255,255,.75)',
        perAria: 'Volume per reaction for ' + (r.name || 'reagent') + ', ' + (r.per == null ? 'empty' : r.per + ' ' + r.perU) + '. Edit',
        editPer: () => this.openPad(pk, r.per, 'Volume per reaction · ' + (r.name || 'reagent')),
        perUnit: r.perU, perUnitAria: 'Volume unit for ' + (r.name || 'reagent') + ', ' + r.perU + '. Change',
        pickPerUnit: () => { hap(8); this.setState({ sheet: 'unit', unitFor: { rid: r.id, field: 'perU', kind: 'vol' } }); },
        stockText: s.pad === sk ? (s.padTxt || '0') : (r.stock == null ? '—' : String(r.stock)), stInk: r.stock == null ? '#8A958F' : '#16201C',
        stLine: s.pad === sk ? '#16201C' : '#C4CDC9', stBg: s.pad === sk ? '#FBF6EC' : 'rgba(255,255,255,.75)',
        stockAria: 'Stock concentration for ' + (r.name || 'reagent') + ', ' + (r.stock == null ? 'empty' : r.stock + ' ' + r.stockU) + '. Edit',
        editStock: () => this.openPad(sk, r.stock, 'Stock concentration · ' + (r.name || 'reagent')),
        stUnit: r.stockU, stUnitAria: 'Stock unit for ' + (r.name || 'reagent') + ', ' + r.stockU + '. Change',
        pickStUnit: () => { hap(8); this.setState({ sheet: 'unit', unitFor: { rid: r.id, field: 'stockU', kind: 'conc' } }); },
        final: finalTxt, finalInk: finalTxt === '—' ? '#8A958F' : '#16201C' }; });
    v.addReagent = () => { hap(10); const used = rows.map(r => r.col); let c = 0; while (used.includes(c) && c < COLS.length - 1) c++;
      this.edit(n => { n.rows = n.rows.concat([{ id: nid('g'), name: '', per: null, perU: 'µL', stock: null, stockU: '×', col: c, note: '' }]); }); };
    // results
    v.hasRows = rows.length > 0; v.noRows = rows.length === 0;
    const totalUL = rows.reduce((a, r) => a + perUL(r) * effRx, 0) + (it.water && leftUL > 0 ? leftUL * effRx : 0);
    const volTxt = ul => ul >= 1000 ? fmt(ul / 1000, dec) + ' mL' : fmt(ul, dec) + ' µL';
    v.totalMix = volTxt(totalUL); v.effRx = (+effRx.toFixed(1)).toString(); v.perRx = fmt(it.rxVol, dec) + ' ' + it.rxVolU;
    v.dec = dec; v.gearOpen = s.gear; v.toggleGear = () => this.setState({ gear: !s.gear });
    v.decDown = () => this.edit(n => { n.dec = Math.max(0, n.dec - 1); }); v.decUp = () => this.edit(n => { n.dec = Math.min(4, n.dec + 1); });
    v.warn = leftUL < -1e-9 ? 'The reagents already come to ' + volTxt(usedUL) + ', more than the ' + volTxt(rxVolUL) + ' reaction. Raise the reaction volume or cut a reagent.'
      : (it.water && leftUL > 0 ? '' : (!it.water && leftUL > 0 ? volTxt(leftUL) + ' per reaction is left for template or solvent you add yourself.' : ''));
    v.tableSub = fmt(it.rx, 0) + ' reactions · ' + (it.ovMode === '% extra' ? '+' + it.ov + '% overage' : '+' + it.ov + ' spare') ;
    const tableRows = rows.map(r => ({ id: r.id, name: r.name || 'Reagent', ul: perUL(r) * effRx,
      sub: (r.stock != null ? 'Stock ' + fmt(r.stock, dec) + ' ' + r.stockU + ' · ' : '') + 'Per reaction ' + (r.per == null ? '—' : fmt(r.per, dec) + ' ' + r.perU) + (r.note ? ' · ' + r.note : '') }))
      .concat(it.water && leftUL > 0 ? [{ id: 'solv', name: it.solvent || 'Solvent', ul: leftUL * effRx, sub: 'Fills each reaction up to ' + fmt(it.rxVol, dec) + ' ' + it.rxVolU + ' · Per reaction ' + volTxt(leftUL) }] : []);
    v.table = tableRows.map(t => { const on = !!it.done[t.id];
      return { name: t.name, sub: t.sub, vol: volTxt(t.ul), on, boxBg: on ? '#3E9B5C' : '#FFFFFF', tickOp: on ? 1 : 0, strike: on ? 'line-through' : 'none', op: on ? .55 : 1,
        tick: () => { hap(8); this.edit(n => { n.done = Object.assign({}, n.done); if (n.done[t.id]) delete n.done[t.id]; else n.done[t.id] = true; }); } }; });
    v.copyTable = () => { hap(10);
      const txt = ['Reagent\tPer reaction\tTotal (' + fmt(effRx, 0) + ' rx)'].concat(tableRows.map(t => t.name + '\t' + t.sub.replace(/.*Per reaction /, '') + '\t' + volTxt(t.ul))).concat(['Total\t' + fmt(it.rxVol, dec) + ' ' + it.rxVolU + '\t' + volTxt(totalUL)]).join('\n');
      try { navigator.clipboard.writeText(txt); } catch (e) {} this.say('Copied — paste into a sheet or notes'); };
    return v;
