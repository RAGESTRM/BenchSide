    // ---------- sample page ----------
    v.popScrim = false; v.closePops = () => {};
    // sheet: new / edit counters
    const dr = s.draft || [];
    v.isCreating = sh === 'new';
    v.presets = Object.keys(PRESETS).map((k, i) => ({ label: PRESETS[k].label, on: s.newPreset === k, color: s.newPreset === k ? '#16201C' : '#5A6862', pick: () => { hap(8); this.setState({ newPreset: k, draft: mkCounters(k), limOn: PRESETS[k].limit > 0, limTxt: String(PRESETS[k].limit || 100) }); } }));
    const pi = Math.max(0, Object.keys(PRESETS).indexOf(s.newPreset));
    v.psL = 'calc(' + (pi * 100 / 3) + '% + ' + (pi === 0 ? 4 : 2) + 'px)'; v.psR = 'calc(' + ((2 - pi) * 100 / 3) + '% + ' + (pi === 2 ? 4 : 2) + 'px)';
    v.presetHelp = PRESETS[s.newPreset] ? PRESETS[s.newPreset].help : '';
    const setD = (i, f) => { const d = dr.map(x => Object.assign({}, x)); f(d[i]); this.setState({ draft: d }); };
    v.draft = dr.map((d, i) => ({ name: d.name, n: d.n, bg: COLS[d.col % COLS.length][0], editing: sh === 'edit',
      colAria: 'Colour of ' + d.name + ': ' + COLS[d.col % COLS.length][2] + '. Tap to change', nameAria: 'Name of counter ' + (i + 1), countAria: 'Count for ' + d.name, delAria: 'Remove ' + d.name,
      cycle: () => { hap(8); setD(i, x => { x.col = (x.col + 1) % COLS.length; }); }, rename: e => setD(i, x => { x.name = e.target.value; }), setN: e => setD(i, x => { x.n = Math.max(0, Math.round(num(e.target.value))); }),
      del: () => { hap(10); if (dr.length <= 1) { this.say('Keep at least one counter'); return; } this.setState({ draft: dr.filter((_, j) => j !== i) }); } }));
    v.addOp = dr.length >= 12 ? .45 : 1;
    v.addDraft = () => { if (dr.length >= 12) { this.say('Up to 12 counters'); return; } hap(8); const used = dr.map(d => d.col); let col = 0; while (used.includes(col) && col < 7) col++; this.setState({ draft: dr.concat([{ id: nid('k'), name: 'Counter ' + (dr.length + 1), type: 'custom', col, n: 0, excl: false }]) }); };
    v.limOn = !!s.limOn; v.limBg = s.limOn ? '#C24A84' : '#E4E6E5'; v.limX = s.limOn ? 25 : 3; v.limTxt = s.limTxt; v.toggleLim = () => { hap(8); this.setState({ limOn: !s.limOn }); }; v.setLim = e => this.setState({ limTxt: e.target.value });
    v.saveLabel = sh === 'edit' ? 'Save changes' : 'Create sample'; v.saveOp = dr.length ? 1 : .45;
    v.saveDraft = () => {
      const cs = dr.map(d => Object.assign({}, d, { name: d.name.trim() || 'Counter' })), lim = s.limOn ? Math.max(1, Math.round(num(s.limTxt))) : 0;
      if (sh === 'edit') { this.edit(n => { n.counters = cs; n.limit = lim; }, { sheet: null, hist: [] }); hap(12); this.say('Counters saved'); return; }
      const b = blank(s.newName.trim() || 'Sample', s.newPreset); b.counters = cs; b.limit = lim; b.folder = s.folder; if (APP()) APP().put(b); hap(14);
      this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null, hist: [] });
    };
    if (!isCount) { v.focus = false; return v; }
    const cs = it.counters, inTot = cs.filter(c => !c.excl), total = inTot.reduce((a, c) => a + c.n, 0), lim = it.limit || 0, full = lim > 0 && total >= lim;
    const hist = s.hist || [], pfx = s.lastGen % 2 ? 'B' : 'A';
    v.curName = it.name; v.total = total; v.limit = lim; v.hasLimit = lim > 0; v.limitPct = lim ? Math.min(100, total / lim * 100).toFixed(1) : 0; v.limitBar = full ? '#3E9B5C' : '#C24A84';
    v.totalAria = 'Total ' + total + (lim ? ' of ' + lim : ''); v.totBump = s.last ? 'bump' + pfx : 'none';
    v.done = full; v.doneText = lim + ' cells counted. Undo or edit counters to change it.';
    v.undoOp = hist.length ? 1 : .4;
    v.undo = () => { if (!hist.length) return; hap(10); const last = hist[hist.length - 1]; this.edit(n => { const c = n.counters.find(x => x.id === last); if (c) c.n = Math.max(0, c.n - 1); }, { hist: hist.slice(0, -1), last: null }); };
    const n = cs.length, cols = n <= 3 ? 1 : n === 4 ? 2 : n <= 9 ? 3 : 4;
    v.tcols = cols; v.tileH = cols === 1 ? 132 : cols === 2 ? 150 : cols === 3 ? 138 : 112; v.cellSz = cols >= 4 ? 28 : 36; v.labSz = cols >= 4 ? 14 : 16; v.numSz = cols === 1 ? 40 : cols >= 4 ? 24 : 32;
    v.fcols = n <= 3 ? 1 : n <= 6 ? 2 : 3; v.fNum = n <= 3 ? 84 : n <= 6 ? 64 : 48;
    const pctOf = c => { if (c.excl) return total ? (c.n / total * 100).toFixed(1) + '/100' : '—'; return total ? (c.n / total * 100).toFixed(1) + '%' : '0%'; };
    v.showPct = total > 0;
    const tap = c => () => {
      if (!c.excl && full) { hap(30); this.say('Total reached (' + lim + '). Undo, or raise it in Edit counters'); return; }
      const willFill = !c.excl && lim > 0 && total + 1 >= lim;
      hap(willFill ? 60 : 12);
      this.edit(m => { const x = m.counters.find(q => q.id === c.id); x.n += 1; }, { hist: hist.concat([c.id]).slice(-200), last: c.id, lastGen: s.lastGen + 1 });
      if (willFill) this.say(lim + ' cells counted');
    };
    v.tiles = cs.map(c => { const C = COLS[c.col % COLS.length], fresh = s.last === c.id;
      return { label: c.name, n: c.n, pct: pctOf(c), bg: C[0], ink: C[1], nuc: SHAPE[c.type] || SHAPE.custom, gran: (GRAN[c.type] || []).map(g => ({ x: g[0], y: g[1] })),
        bump: fresh ? 'bump' + pfx : 'none', flash: fresh ? 'flash' + pfx : 'none',
        aria: c.name + ', ' + c.n + '. Tap to add one', minusAria: 'Remove one ' + c.name, tap: tap(c),
        minus: e => { if (e && e.stopPropagation) e.stopPropagation(); if (!c.n) return; hap(8); this.edit(m => { const x = m.counters.find(q => q.id === c.id); x.n = Math.max(0, x.n - 1); }, { last: null }); } }; });
    v.askReset = () => this.ask('Reset all counters?', 'Every counter in this sample goes back to 0.', 'Reset all', () => { this.edit(m => { m.counters.forEach(c => { c.n = 0; }); }, { hist: [], last: null }); hap(20); this.say('Counters reset'); });
    v.openFocus = () => { hap(14); this.setState({ focus: true, swipe: 0 }); };
    v.focus = !!s.focus; v.swipe = s.swipe; v.knobX = 5 + s.swipe / 100 * 200; v.swipeHintOp = 1 - s.swipe / 100;
    v.swipeSet = e => { const val = +e.target.value; if (val >= 92) { hap(16); this.setState({ focus: false, swipe: 0 }); } else this.setState({ swipe: val }); };
    // results
    const isDiff = it.preset === 'diff' && cs.some(c => REF[c.type]);
    v.showResults = total > 0 || cs.some(c => c.n > 0);
    v.resTitle = isDiff ? 'Differential' : 'Breakdown';
    v.bar = inTot.map(c => ({ label: c.name, w: total ? (c.n / total * 100).toFixed(2) : (100 / inTot.length).toFixed(2), bg: total ? COLS[c.col % COLS.length][0] : '#E4E6E5' }));
    v.rows = cs.map(c => { const r = REF[c.type], p = total ? c.n / total * 100 : 0, out = r && total >= 20 && (p < r[0] || p > r[1]);
      return { label: c.name + (c.excl ? ' (per 100 WBC)' : ''), n: c.n, pct: pctOf(c), bg: COLS[c.col % COLS.length][0], hasRef: isDiff && !!r, ref: r ? r[0] + '–' + r[1] + '%' : '', refInk: out ? '#C8323C' : '#5A6862' }; });
    v.hasRefNote = isDiff;
    v.copyTable = () => { const t = ['Cell\tCount\t%'].concat(cs.map(c => c.name + '\t' + c.n + '\t' + pctOf(c))).concat(['Total\t' + total + '\t100%']).join('\n');
      try { navigator.clipboard.writeText(t); } catch (e) {} hap(10); this.say('Copied. Paste into a sheet or notes'); };
    return v;
