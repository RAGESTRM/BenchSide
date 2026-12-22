    // ---------- counter page ----------
    v.popScrim = false; v.closePops = () => {};
    // sheet: new / edit counters
    const dr = s.draft || [], multi = s.newKind === 'multi';
    v.isCreating = sh === 'new';
    const editNormal = sh === 'edit' && it && it.ctype === 'normal';
    const showRows = true;
    v.kinds = [['normal', 'Normal'], ['multi', 'Multi counter']].map(k => ({ label: k[1], on: s.newKind === k[0], color: s.newKind === k[0] ? '#16201C' : '#5A6862', pick: () => { hap(8); this.setState({ newKind: k[0], draft: k[0] === 'normal' ? [mkC('Count', 0)] : [mkC('Counter 1', 0), mkC('Counter 2', 1)], colFor: null }); } }));
    v.kL = s.newKind === 'normal' ? '4px' : 'calc(50% + 2px)'; v.kR = s.newKind === 'normal' ? 'calc(50% + 2px)' : '4px';
    v.kindHelp = multi ? 'Two to twelve colour-coded tiles with a running total and the share of each.' : 'One big tap target. Nothing else on the screen.';
    v.newPlaceholder = multi ? 'Multi counter' : 'Counter';
    const setD = (i, f) => { const d = dr.map(x => Object.assign({}, x)); f(d[i]); this.setState({ draft: d }); };
    v.draft = showRows ? dr.map((d, i) => ({ name: d.label, n: d.n, bg: KC(TCOLS[d.col % TCOLS.length][0]), editing: sh === 'edit',
      colAria: 'Colour of ' + d.label + ': ' + TCOLS[d.col % TCOLS.length][1] + '. Tap to choose', nameAria: 'Name of counter ' + (i + 1), countAria: 'Count for ' + d.label + ': ' + d.n + '. Tap to change', delAria: 'Remove ' + d.label,
      canDel: !(editNormal || (!multi && sh === 'new')), colOpen: s.colFor === i,
      cols: TCOLS.map((c, j) => ({ hex: KC(c[0]), name: c[1], on: d.col === j, ring: d.col === j ? '3px solid #16201C' : '2px solid #C4CDC9', pick: () => { hap(8); setD(i, x => { x.col = j; }); this.setState({ colFor: null }); } })),
      openCol: () => { hap(8); this.setState({ colFor: s.colFor === i ? null : i }); },
      rename: e => setD(i, x => { x.label = e.target.value; }), padN: () => this.openPad('dn' + i, d.n, 'Count for ' + d.label),
      del: () => { hap(10); if (dr.length <= 1) { this.say('Keep at least one counter'); return; } this.setState({ draft: dr.filter((_, j) => j !== i), colFor: null }); } })) : [];
    v.canAdd = showRows && !editNormal && !(sh === 'new' && !multi);
    v.addOp = dr.length >= 12 ? .45 : 1;
    v.addDraft = () => { if (dr.length >= 12) { this.say('Up to 12 counters'); return; } hap(8); const used = dr.map(d => d.col); let col = 0; while (used.includes(col) && col < 7) col++; this.setState({ draft: dr.concat([mkC('Counter ' + (dr.length + 1), col)]) }); };
    v.limOn = !!s.limOn; v.limBg = s.limOn ? '#7F9A1C' : '#E4E6E5'; v.limX = s.limOn ? 25 : 3; v.limTxt = s.limTxt; v.toggleLim = () => { hap(8); this.setState({ limOn: !s.limOn }); };
    v.padLim = () => this.openPad('lim', s.limTxt, 'Stop at total');
    v.saveLabel = sh === 'edit' ? 'Save changes' : 'Create counter'; v.saveOp = dr.length ? 1 : .45;
    v.saveDraft = () => {
      const cs = dr.map(d => Object.assign({}, d, { label: (d.label || '').trim() || 'Counter' })), lim = s.limOn ? Math.max(1, Math.round(num(s.limTxt))) : 0;
      if (sh === 'edit') { this.edit(n => { n.counters = cs; n.limit = lim; }, { sheet: null, colFor: null }); hap(14); this.say('Counters saved'); return; }
      const b = blank((s.newName || '').trim() || ('Counter ' + (s.items.length + s.trash.length + 1)), s.newKind); b.counters = cs; b.limit = lim; b.folder = s.folder; if (APP()) APP().put(b); hap(14);
      this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null, last: null, colFor: null });
    };
    if (!isCount) { v.focus = false; return v; }
    const cs = it.counters, total = sumN(it), lim = it.limit || 0, full = lim > 0 && total >= lim, isMulti = it.ctype !== 'normal';
    const hist = it.hist || [], pfx = s.lastGen % 2 ? 'B' : 'A';
    v.curName = it.name; v.isMulti = isMulti; v.total = total; v.limit = lim; v.hasLimit = lim > 0; v.limitPct = lim ? Math.min(100, total / lim * 100).toFixed(1) : 0; v.limitBar = full ? '#3E9B5C' : '#7F9A1C';
    v.totalAria = 'Total ' + total + (lim ? ' of ' + lim : ''); v.totBump = s.last ? 'bump' + pfx : 'none';
    v.done = full; v.doneText = lim + ' reached. Undo, or raise the total in Edit counters, to carry on.';
    v.undoOp = hist.length ? 1 : .4; v.ink = INKC; v.soft = SOFTC;
    const n = cs.length, cols = n === 1 ? 1 : n <= 4 ? 2 : 3, sp = spans(n, cols);
    v.tileH = n === 1 ? 420 : n <= 4 ? 170 : n <= 6 ? 140 : 118; v.numSz = n === 1 ? 120 : n <= 4 ? 56 : 40; v.fNum = n === 1 ? 140 : n <= 4 ? 84 : n <= 6 ? 60 : 46;
    v.showPct = isMulti && total > 0;
    const pctOf = c => total ? (c.n / total * 100).toFixed(1) + '%' : '0%';
    const tap = c => () => {
      if (full) { hap(30); this.say('Total reached (' + lim + '). Undo, or raise it in Edit counters'); return; }
      const fills = lim > 0 && total + 1 >= lim;
      hap(fills ? 60 : 8); if (fills) beep();
      this.edit(m => { const x = m.counters.find(q => q.id === c.id); x.n += 1; m.hist = (m.hist || []).concat([c.id]).slice(-200); }, { last: c.id, lastGen: s.lastGen + 1 });
      if (fills) this.say(lim + ' reached');
    };
    v.tiles = cs.map((c, i) => { const fresh = s.last === c.id;
      return { label: c.label, n: c.n, pct: pctOf(c), bg: KC(TCOLS[c.col % TCOLS.length][0]), span: sp[i], bump: fresh ? 'bump' + pfx : 'none', flash: fresh ? 'flash' + pfx : 'none',
        aria: c.label + ', ' + c.n + '. Tap to add one', minusAria: 'Take one off ' + c.label, tap: tap(c),
        minus: () => { if (!c.n) return; hap(8); this.edit(m => { const x = m.counters.find(q => q.id === c.id); x.n = Math.max(0, x.n - 1); }, { last: null }); } }; });
    v.undo = () => { if (!hist.length) return; hap(10); const last = hist[hist.length - 1];
      this.edit(m => { m.hist = hist.slice(0, -1); if (typeof last === 'string') { const c = m.counters.find(x => x.id === last); if (c) c.n = Math.max(0, c.n - 1); } else if (last && last.r) m.counters.forEach(c => { if (last.r[c.id] != null) c.n = last.r[c.id]; }); }, { last: null }); };
    v.askReset = () => this.ask('Reset all counters?', 'Every counter goes back to 0. Undo brings the numbers back.', 'Reset all', () => { this.edit(m => { const r = {}; m.counters.forEach(c => { r[c.id] = c.n; c.n = 0; }); m.hist = (m.hist || []).concat([{ r }]).slice(-200); }, { last: null }); hap(20); this.say('Counters reset'); });
    v.openFocus = () => { hap(14); this.setState({ focus: true, swipe: 0 }); };
    v.focus = !!s.focus; v.swipe = s.swipe; v.swipeF = (s.swipe / 100).toFixed(3); v.swipeHintOp = 1 - s.swipe / 100;
    v.swipeSet = e => { const val = +e.target.value; if (val >= 92) { hap(16); this.setState({ focus: false, swipe: 0 }); } else this.setState({ swipe: val }); };
    return v;
