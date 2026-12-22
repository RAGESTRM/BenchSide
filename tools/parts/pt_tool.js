    const sh = s.sheet, q = (s.q || '').trim().toLowerCase(), A = APP(), canMol = !!(A && A.sendMolarity);
    const catHue = id => CATM[id], tone = id => ({ bg: KC(catHue(id).bg), bd: KC(catHue(id).bd) });
    const VIEWS = [['table', 'Table'], ['list', 'List'], ['mass', 'Molar mass']];
    v.tabs = VIEWS.map(t => ({ label: t[1], on: s.view === t[0], bg: s.view === t[0] ? '@@SOFT@@' : '#FFFFFF', line: s.view === t[0] ? '#16201C' : '#CFD6D2', go: () => { hap(8); this.setState({ view: t[0] }); } }));
    v.isTable = s.view === 'table'; v.isList = s.view === 'list'; v.isMass = s.view === 'mass'; v.notMass = s.view !== 'mass';
    v.q = s.q; v.hasQ = !!q; v.setQ = e => this.setState({ q: e.target.value }); v.clearQ = () => { hap(8); this.setState({ q: '' }); };
    v.chips = [{ id: null, short: 'All', name: 'All', dot: '#16201C', bg0: '#FFFFFF' }].concat(CATS).map(c => { const on = s.cat === c.id; return { label: c.short || c.name, dot: KC(c.dot), on, bg: on ? KC(c.bg || '#E4E6E5') : '#FFFFFF', line: on ? '#16201C' : '#CFD6D2', ink: on ? 'rgb(22,32,28)' : '#16201C', go: () => { hap(8); this.setState({ cat: on ? null : c.id }); } }; });
    const hit = e => {
      if (s.cat && e.cat !== s.cat) return false;
      if (!q) return true;
      if (/^\d+$/.test(q)) return e.z === +q;
      return e.sym.toLowerCase() === q || e.name.toLowerCase().includes(q) || catHue(e.cat).name.toLowerCase().includes(q) || (q.length <= 2 && e.sym.toLowerCase().startsWith(q));
    };
    const open = e => () => { hap(8); this.setState({ sheet: 'el', el: e.z }); };
    v.heads = Array.from({ length: 18 }, (_, i) => ({ n: i + 1, col: i + 1 }));
    v.tiles = EL.map(e => { const p = posOf(e), t = tone(e.cat); return { z: e.z, sym: e.sym, col: p.col, row: p.row, bg: t.bg, bd: t.bd, op: hit(e) ? 1 : 0.22, aria: e.name + ', ' + e.sym + ', atomic number ' + e.z, open: open(e) }; });
    const found = EL.filter(hit); v.none = found.length === 0;
    v.rows = found.map(e => { const t = tone(e.cat); return { sym: e.sym, name: e.name, bg: t.bg, bd: t.bd, sub: e.z + ' · ' + catHue(e.cat).name, mass: massStr(e), aria: e.name + ', ' + e.sym + ', atomic number ' + e.z + '. Tap for details', open: open(e) }; });
    // molar mass tab
    const fm = (s.formula || '').trim(); let res = null, err = '';
    if (fm) { try { res = formulaMass(fm); } catch (x) { err = x.message; } }
    v.formula = s.formula; v.hasFormula = !!fm; v.setFormula = e => this.setState({ formula: e.target.value }); v.clearFormula = () => { hap(8); this.setState({ formula: '' }); };
    v.examples = ['NaCl', 'Ca(OH)2', 'CuSO4*5H2O', 'C4H11NO3'].map(f => ({ f, go: () => { hap(8); this.setState({ formula: f }); } }));
    const REAG = window.BenchReagents, cq = (s.cq || '').trim(), ccat = s.ccat || 'buffers';
    v.cq = s.cq || ''; v.hasCq = !!cq; v.setCq = e => this.setState({ cq: e.target.value }); v.clearCq = () => { hap(8); this.setState({ cq: '' }); };
    v.ccats = REAG.cats.filter(c => c[0] !== 'proteins' && c[0] !== 'elements').map(c => { const on = !cq && ccat === c[0]; return { name: c[1], on, bg: on ? '@@SOFT@@' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9', go: () => { hap(8); this.setState({ ccat: c[0], cq: '' }); } }; });
    v.crows = REAG.find(cq, cq ? null : ccat).filter(c => c[1][0] !== '≈' && c[3] !== 'elements').slice(0, 80).map(c => ({ name: c[0], f: REAG.pretty(c[1]), mw: REAG.show(c[2]), bg: fm && fm === c[1] ? '@@TINT@@' : '#FFFFFF', aria: c[0] + ', ' + c[2].toFixed(2) + ' grams per mole. Tap to see what it is made of.', go: e => { hap(8); const m = e && e.target && e.target.closest('main'); this.setState({ formula: c[1] }); setTimeout(() => { if (m) m.scrollTo({ top: 0, behavior: 'smooth' }); }, 30); } }));
    v.cnone = !v.crows.length;
    v.massErr = err; v.massOk = !!res; v.pBg = '@@TINT@@'; v.pInk = '@@INK@@';
    v.massVal = res ? res.mass.toFixed(3) : ''; v.hasRad = !!res && Object.keys(res.counts).some(k => BYSYM[k].rad);
    v.comp = res ? Object.keys(res.counts).map(k => { const n = res.counts[k], m = BYSYM[k].mass * n; return { sym: k, calc: String(+n.toFixed(3)) + ' × ' + (BYSYM[k].rad ? '[' + BYSYM[k].mass + ']' : BYSYM[k].mass) + ' = ' + (+m.toFixed(3)), pct: (m / res.mass * 100).toFixed(1) + '%' }; }) : [];
    v.canMolarity = canMol && !!res;
    v.copyMass = () => { if (!res) return; hap(10); this.clip(fm + ': ' + res.mass.toFixed(3) + ' g/mol', 'Result copied'); };
    v.toMolarity = () => { if (!res) return; hap(14); A.sendMolarity(+res.mass.toFixed(3)); };
    // element sheet
    Object.assign(v, { isElSheet: sh === 'el', elBg: '#FFFFFF', elZ: '', elSym: '', elName: '', elSub: '', elNote: '', elFacts: [], canMolarityEl: false, copyEl: () => {}, elToMolarity: () => {} });
    const e = sh === 'el' ? EL.find(x => x.z === s.el) : null;
    if (e) {
      const c = catHue(e.cat), pr = !!PREDICTED[e.z];
      const T = k => (k == null ? 'Unknown' : tstr(k) + (pr ? ' (predicted)' : ''));
      const noteBits = [ELNOTE[e.z]]; if (e.rad) noteBits.push('No stable isotope, so there is no standard atomic weight. The number in brackets is the mass number of a long-lived isotope.'); if (pr) noteBits.push('The melting and boiling points are predictions, not measurements.');
      v.elBg = KC(c.bg); v.elZ = e.z; v.elSym = e.sym; v.elName = e.name; v.elSub = c.name + ' · ' + (e.group ? 'group ' + e.group + ', ' : 'f-block, ') + 'period ' + e.period;
      v.elNote = noteBits.filter(Boolean).join(' ');
      const F = [['Atomic number', String(e.z)], ['Atomic mass', massStr(e) + ' g/mol'], ['Block', e.block + '-block'], ['Electronegativity', e.en == null ? (e.z <= 118 && e.z >= 104 ? 'Unknown' : 'No value') : String(e.en)], ['Electron configuration', e.cfg], ['Melting point', T(e.mp)], ['Boiling point', T(e.bp)]];
      v.elFacts = F.map((f, i) => ({ k: f[0], v: f[1], span: (i >= 4 ? '1 / span 2' : 'auto') }));
      v.copyEl = () => { hap(10); this.clip([e.name + ' (' + e.sym + ', Z = ' + e.z + ')', 'Atomic mass ' + massStr(e) + ' g/mol', c.name, 'Configuration ' + e.cfg, 'Melting point ' + T(e.mp), 'Boiling point ' + T(e.bp)].join('\n'), 'Details copied'); };
      v.canMolarityEl = canMol && !e.rad; v.elToMolarity = () => { hap(14); A.sendMolarity(+e.mass.toFixed(4)); };
    }
    return [{ label: 'Clear search and filter', icon: IC.reset, go: () => { hap(8); this.setState({ q: '', cat: null }); } }];
