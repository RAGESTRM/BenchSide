    // ---------- equation page ----------
    v.popScrim = false; v.closePops = () => {};
    v.isRoundSheet = sh === 'round'; v.isUnitSheet = sh === 'unit';
    const mix0 = { rnd: { mode: 'auto', n: 3 } };
    // sheets: rounding
    const rd = (it && it.rnd) || mix0.rnd;
    const setRnd = r => { this.edit(n => { n.rnd = r; }, { sheet: null }); hap(10); };
    v.rndAuto = rd.mode === 'auto'; v.autoLine = v.rndAuto ? '#16201C' : '#C4CDC9'; v.autoBg = v.rndAuto ? '#FBE8D6' : '#FFFFFF';
    v.pickAuto = () => setRnd({ mode: 'auto', n: 3 });
    const chip = (mode, n, label) => { const on = rd.mode === mode && rd.n === n; return { label, on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#FBE8D6' : '#FFFFFF', pick: () => setRnd({ mode, n }) }; };
    v.dpChips = [0, 1, 2, 3, 4, 5, 6, 7].map(n => chip('dp', n, String(n)));
    v.sfChips = [1, 2, 3, 4, 5, 6, 7, 8].map(n => chip('sf', n, String(n)));
    // sheets: unit
    const uf = s.unitFor, ufName = uf === '__result' ? ((it && eqParse(it.expr).lhs) || 'the result') : uf;
    v.unitName = ufName || ''; v.unitTxt = s.unitTxt || ''; v.setUnitTxt = e => this.setState({ unitTxt: e.target.value });
    v.unitChips = UNIT_CHIPS.map(c => { const on = (s.unitTxt || '') === c; return { label: c || 'None', aria: c ? 'Unit ' + c : 'No unit', line: on ? '#16201C' : '#C4CDC9', bg: on ? '#FBE8D6' : '#FFFFFF', pick: () => { hap(6); this.setState({ unitTxt: c }); } }; });
    v.saveUnit = () => { const t = (s.unitTxt || '').trim(); this.edit(n => { if (uf === '__result') n.unit = t; else { n.units = n.units || {}; n.units[uf] = t; } }, { sheet: null }); hap(10); };
    const openUnit = key => { const cur = key === '__result' ? (it.unit || '') : ((it.units || {})[key] || ''); hap(8); this.setState({ sheet: 'unit', unitFor: key, unitTxt: cur }); };
    // sheets: new equation
    v.isCreating = sh === 'new';
    const ti = s.newTpl == null ? 0 : s.newTpl;
    v.tpls = TEMPLATES.map((t, i) => ({ name: t.name, sub: TPL_SUB(t), on: ti === i, line: ti === i ? '#16201C' : '#C4CDC9', bg: ti === i ? '#FBE8D6' : '#FFFFFF', dot: ti === i ? 1 : 0, pick: () => { hap(8); this.setState({ newTpl: i }); } }));
    v.createNew = () => { const t = TEMPLATES[ti], nm = (s.newName || '').trim() || (t.id === 'blank' ? 'Equation ' + (s.items.length + s.trash.length + 1) : t.name); const b = blank(nm, t); b.folder = s.folder; if (APP()) APP().put(b); hap(14); this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null, exOpen: t.id === 'blank' }); if (t.id === 'blank') this.setState({ exCur: 0 }); };
    // defaults so every binding exists
    Object.assign(v, { exOpen: false, exKeys: true, exAbc: false, exVarChips: false, exVars: [], exKeyList: [], exErrShow: false, exErr: '', exBefore: '', exAfter: '', exFull: '', exToggleLabel: 'ABC', exToggleAria: 'Use the phone keyboard', exToggle: () => {}, exDone: () => {}, exType: () => {},
      vrows: [], finds: [], hasVars: false, solving: false, hasErr: false, errText: '', exprShow: '', openExpr: () => {}, resetVals: () => {}, resName: '', resUnit: '', tgtAria: '', tgtShow: '', padTarget: () => {},
      outName: '', bigText: '', bigSz: 44, bigInk: '#16201C', outUnitLabel: 'unit', outUnitAria: '', openOutUnit: () => {}, rndLabel: 'Auto', openRound: () => {}, hasWorking: false, working: '', hasNote: false, note: '', copyResult: () => {}, copySummary: () => {}, notes: '', setNotes: () => {} });
    if (!isCount) { return v; }
    v.curName = it.name;
    const c = eqCalc(it), A = c.A, U = it.units || {}, L = it.locks || {}, vals = it.values || {};
    v.hasErr = !A.ok && !!(it.expr || '').trim(); v.errText = A.err;
    v.exprShow = (it.expr || '').trim() ? pretty(it.expr) : 'Tap to write a formula';
    v.openExpr = () => { hap(8); this.setState({ exOpen: true, exAbc: false, exCur: (it.expr || '').length }); };
    v.hasVars = A.ok && A.vars.length > 0; v.solving = !!c.solveV;
    v.resName = A.lhs || 'Result'; v.resUnit = it.unit || '';
    v.tgtShow = numOf(it.target) == null ? 'Enter ' + v.resName : eqFmt(numOf(it.target), { mode: 'auto' });
    v.tgtAria = 'Result to reach: ' + v.tgtShow + '. Tap to change';
    v.padTarget = () => this.openPad('tgt', it.target, 'Result to reach (' + v.resName + ')');
    v.resetVals = () => { const free = A.vars.filter(k => !L[k] && (vals[k] || '') !== ''); if (!free.length) { this.say(A.vars.some(k => L[k]) ? 'Unlock a value to clear it' : 'Nothing to clear'); return; }
      this.ask('Clear the unlocked values?', 'Locked values stay. The formula and units are kept.', 'Clear values', () => { this.edit(n => { free.forEach(k => { n.values[k] = ''; }); }, {}); hap(14); this.say('Values cleared'); }); };
    v.vrows = A.ok ? A.vars.map(k => { const raw = vals[k] == null ? '' : String(vals[k]), x = numOf(raw), solved = c.solveV === k, locked = !!L[k];
      const setVal = nv => this.edit(n => { n.values = n.values || {}; n.values[k] = nv; }, {});
      const nudge = dir => () => { if (locked) { hap(30); this.say(k + ' is locked'); return; } hap(8); const cur = x == null ? 0 : x, st = x == null ? 1 : stepOf(raw), nx = cur + dir * st, dec = x == null ? 0 : decOf(raw); setVal(/e/i.test(raw) ? String(+nx.toPrecision(12)) : nx.toFixed(dec)); };
      return { name: k, unit: U[k] ? U[k] : 'set unit', unitAria: 'Unit of ' + k + (U[k] ? ': ' + U[k] : ': none') + '. Tap to change', openUnit: () => openUnit(k),
        solved, entered: !solved, val: solved ? c.text : (x == null ? '—' : eqFmt(x, { mode: 'auto' })), valInk: x == null ? '#7C8782' : '#16201C',
        valAria: k + ': ' + (x == null ? 'empty' : raw) + (locked ? ', locked' : '') + '. Tap to change', pad: () => { if (locked) { hap(30); this.say(k + ' is locked. Unlock it to change it'); return; } this.openPad('val:' + k, raw, k + (U[k] ? ' (' + U[k] + ')' : '')); },
        dec: nudge(-1), inc: nudge(1), stepOp: locked ? .4 : 1, locked, lockAria: (locked ? 'Unlock ' : 'Lock ') + k, lockLine: locked ? '#965A0B' : '#C4CDC9', lockBg: locked ? '#FBE8D6' : '#FFFFFF', lockPath: locked ? LOCK_ON : LOCK_OFF,
        lock: () => { hap(10); this.edit(n => { n.locks = n.locks || {}; if (n.locks[k]) delete n.locks[k]; else n.locks[k] = true; }, {}); } }; }) : [];
    const pickFind = k => () => { hap(8); this.edit(n => { n.solve = k; if (k && (n.target === '' || n.target == null) && c.num != null && !c.solveV) n.target = String(+c.num.toPrecision(10)); }, {}); };
    v.finds = [{ label: v.resName, on: !c.solveV, pick: pickFind(null) }].concat(A.vars.map(k => ({ label: k, on: c.solveV === k, pick: pickFind(k) })))
      .map(f => Object.assign(f, { line: f.on ? '#16201C' : '#C4CDC9', bg: f.on ? '#FBE8D6' : '#FFFFFF' }));
    v.outName = c.name; v.bigText = c.text; v.bigSz = c.text.length > 14 ? 26 : c.text.length > 9 ? 34 : 44; v.bigInk = c.ok ? '#16201C' : '#7C8782';
    v.outUnitLabel = c.unit || 'unit'; v.outUnitAria = 'Unit of ' + c.name + (c.unit ? ': ' + c.unit : ': none') + '. Tap to change'; v.openOutUnit = () => openUnit(c.solveV || '__result');
    v.rndLabel = rd.mode === 'auto' ? 'Auto' : rd.n + (rd.mode === 'dp' ? ' dp' : ' sf'); v.openRound = () => { hap(8); this.setState({ sheet: 'round' }); };
    v.hasWorking = !!c.working; v.working = c.working; v.hasNote = !!c.note; v.note = c.note;
    const clip = (t, msg) => { try { navigator.clipboard.writeText(t); } catch (e) {} this.say(msg); };
    v.copyResult = () => { if (!c.ok) { hap(30); this.say(c.note || 'Nothing to copy yet'); return; } hap(10); clip(c.text.replace(/×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/, (m, g) => 'e' + g.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, ch => '0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(ch)])), 'Result copied'); };
    v.copySummary = () => { hap(10); const t = eqSummary(it); if (APP() && APP().shareText) APP().shareText(it.name, t); else clip(t, 'Summary copied'); };
    v.notes = it.notes || ''; v.setNotes = e => this.edit(n => { n.notes = e.target.value; }, {});
    // ---------- formula editor ----------
    const ex = (it.expr || ''), cur = Math.max(0, Math.min(ex.length, s.exCur == null ? ex.length : s.exCur)), pe = pretty(ex);
    v.exOpen = !!s.exOpen; v.exAbc = !!s.exAbc; v.exKeys = !s.exAbc;
    v.exBefore = pe.slice(0, cur) || ' '; v.exAfter = pe.slice(cur); v.exFull = ex;
    v.exToggleLabel = s.exAbc ? '123' : 'ABC'; v.exToggleAria = s.exAbc ? 'Back to the formula keypad' : 'Use the phone keyboard for names';
    v.exToggle = () => { hap(8); this.setState({ exAbc: !s.exAbc }); };
    v.exDone = () => { hap(8); this.setState({ exOpen: false, exAbc: false }); };
    v.exType = e => { const t = e.target.value; this.edit(n => { n.expr = t; }, { exCur: t.length }); };
    v.exErrShow = !!ex.trim() && !A.ok; v.exErr = A.err;
    const ins = (text, back) => () => { hap(5); const nx = ex.slice(0, cur) + text + ex.slice(cur); this.edit(n => { n.expr = nx; }, { exCur: cur + text.length - (back || 0) }); };
    const del = () => { hap(5); if (!cur) return; this.edit(n => { n.expr = ex.slice(0, cur - 1) + ex.slice(cur); }, { exCur: cur - 1 }); };
    const move = d => () => { hap(5); this.setState({ exCur: Math.max(0, Math.min(ex.length, cur + d)) }); };
    const names = A.ok ? (A.lhs ? [A.lhs] : []).concat(A.vars) : [];
    v.exVarChips = names.length > 0; v.exVars = names.map(n => ({ name: n, ins: ins(n) }));
    const FN = ['sin', 'cos', 'tan', 'ln', 'log', 'sqrt', 'exp'], MAP = { '×': '*', '÷': '/', '−': '-', 'π': 'pi' };
    const kdef = (t, span) => { const fn = FN.includes(t), isOp = '×÷−+^=(),'.includes(t) || t === '%', nav = t === '‹' || t === '›' || t === '⌫';
      return { label: t === 'sqrt' ? '√' : t, aria: { '⌫': 'Delete', '‹': 'Cursor left', '›': 'Cursor right', '×': 'Times', '÷': 'Divide', '−': 'Minus', '+': 'Plus', '^': 'Power', '=': 'Equals', 'π': 'Pi', '%': 'Percent', '(': 'Open bracket', ')': 'Close bracket', sqrt: 'Square root' }[t] || (fn ? t + ' function' : t === '.' ? 'Decimal point' : t),
        press: t === '⌫' ? del : t === '‹' ? move(-1) : t === '›' ? move(1) : fn ? ins(t + '(') : ins(MAP[t] || t), span: span || 1, fs: fn ? 15 : 19,
        line: nav ? '#16201C' : '#C4CDC9', bg: fn ? '#FBE8D6' : isOp || nav ? '#F0F2F1' : '#FFFFFF' }; };
    v.exKeyList = KEYS.reduce((a, r) => a.concat(r.map(t => kdef(t))), []).concat([kdef('0', 2), kdef('.'), kdef('x'), kdef('y')]);
    return v;
