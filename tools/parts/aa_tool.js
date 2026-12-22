    const sh = s.sheet, q = (s.q || '').trim().toLowerCase(), GW = { nonpolar: 'nonpolar hydrophobic aliphatic', aromatic: 'aromatic hydrophobic', polar: 'polar uncharged', acidic: 'acidic charged negative', basic: 'basic charged positive' };
    const match = a => !q || (q.length === 1 ? (a[0].toLowerCase() === q || a[2].toLowerCase().startsWith(q)) : [a[0], a[1], a[2], GW[a[3]], KEYW[a[0]] || ''].join(' ').toLowerCase().includes(q));
    v.q = s.q; v.hasQ = !!q; v.setQ = e => this.setState({ q: e.target.value }); v.clearQ = () => { hap(8); this.setState({ q: '' }); };
    const kd = x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1);
    const WATER = 18.0153, SUB = '₀₁₂₃₄₅₆₇₈₉', unsub = f => f.replace(/[₀-₉]/g, c => SUB.indexOf(c));
    const resF = f => { const c = {}; f.replace(/([A-Z][a-z]?)([₀-₉]*)/g, (m, el, n) => { c[el] = (c[el] || 0) + (n ? parseInt(unsub(n), 10) : 1); return m; }); c.H -= 2; c.O -= 1;
      const order = ['C', 'H', 'N', 'O', 'S']; return order.filter(e => c[e]).map(e => e + (c[e] > 1 ? String(c[e]).replace(/\d/g, d => SUB[d]) : '')).join(''); };
    let shown = 0;
    v.groups = GRP.map(g => {
      const rows = AAD.filter(a => a[3] === g.id && match(a)); shown += rows.length;
      const open = q ? true : !s.closed[g.id];
      return { title: g.title, count: rows.length, bg: KC(g.bg), ink: KC(g.ink), open, rot: open ? 180 : 0, hide: !rows.length, rows: rows.map(a => ({ one: a[0], name: a[2], sub: a[1] + ' · hydropathy ' + kd(a[10]), mass: a[5].toFixed(2), bg: KC(g.bg), aria: a[2] + ', ' + a[1] + ', ' + a[0] + '. Tap for details',
        open: () => { hap(8); this.setState({ sheet: 'aa', aa: a[0] }); } })),
        toggle: () => { hap(8); if (q) { this.say('Clear the search to fold groups'); return; } this.setState({ closed: Object.assign({}, s.closed, { [g.id]: open }) }); } };
    }).filter(g => !g.hide);
    v.none = shown === 0;
    v.isAaSheet = sh === 'aa';
    Object.assign(v, { aaName: '', aaTx: 0, aaLines: [], aaPolys: [], aaLabels: [], aaBg: '#FFFFFF', aaOne: '', aaSub: '', aaNote: '', aaFacts: [], aaCodons: [], copyFormula: () => {}, copyAa: () => {} });
    const a = sh === 'aa' ? AAD.find(x => x[0] === s.aa) : null;
    if (a) {
      const g = GRP.find(x => x.id === a[3]), st = STRUCT[a[0]] || { tx: 0, lines: [], polys: [], labels: [] }, res = a[5] - WATER, e = E280[a[0]], cod = codonsOf(a[0]);
      v.aaName = a[2]; v.aaTx = st.tx; v.aaLines = st.lines; v.aaPolys = st.polys.map(p => ({ pts: p })); v.aaLabels = st.labels; v.aaBg = KC(g.bg); v.aaOne = a[0]; v.aaSub = a[1] + ' · ' + a[0] + ' · ' + g.title; v.aaNote = a[11];
      v.aaFacts = [['Formula', a[4]], ['Free mass', a[5].toFixed(2) + ' g/mol'], ['Residue mass', res.toFixed(2) + ' g/mol'], ['Residue formula', resF(a[4])], ['pI', a[6].toFixed(2)], ['pKa α-COOH', a[7].toFixed(2)], ['pKa α-NH₃⁺', a[8].toFixed(2)]]
        .concat(a[9] != null ? [['pKa side chain', a[9].toFixed(2)]] : []).concat([['Hydropathy (KD)', kd(a[10])]]).concat(e ? [['ε₂₈₀ (' + e[1] + ')', e[0].toLocaleString('en-US') + ' M⁻¹cm⁻¹']] : []).map(f => ({ k: f[0], v: f[1] }));
      v.aaCodons = cod.map(c => ({ t: c }));
      const plain = unsub(a[4]).replace(/[₀-₉]/g, '');
      v.copyFormula = () => { hap(10); this.clip(unsub(a[4]), 'Formula copied'); };
      v.copyAa = () => { hap(10); this.clip([a[2] + ' (' + a[1] + ', ' + a[0] + ')', 'Formula ' + unsub(a[4]), 'Free mass ' + a[5].toFixed(2) + ' g/mol', 'Residue mass ' + res.toFixed(2) + ' g/mol', 'pI ' + a[6].toFixed(2), 'pKa COOH ' + a[7].toFixed(2) + ', NH3+ ' + a[8].toFixed(2) + (a[9] != null ? ', side chain ' + a[9].toFixed(2) : ''), 'Hydropathy (KD) ' + kd(a[10]), 'Codons ' + cod.join(' ')].join('\n'), 'Details copied'); };
    }
    return [{ label: 'Open all groups', icon: IC.sel, go: () => { hap(8); this.setState({ closed: {} }); } }, { label: 'Fold all groups', icon: IC.move, go: () => { hap(8); const c = {}; GRP.forEach(g => { c[g.id] = true; }); this.setState({ closed: c }); } }];
