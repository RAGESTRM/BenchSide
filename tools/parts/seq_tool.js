    const C = QC(), A = APP(), tab = s.tab, raw = (s.seq && s.seq[tab]) || '', canMol = !!(A && A.sendMolarity);
    const SOFT = '@@SOFT@@', OFF = '#CFD6D2', INK = '#16201C', on2 = x => ({ bg: x ? SOFT : '#FFFFFF', line: x ? INK : OFF });
    const putSeq = (k, t, more) => this.setState(Object.assign({ seq: Object.assign({}, s.seq, { [k]: t }) }, more || {}));
    v.tabs = [['primer', 'Primer'], ['dna', 'DNA'], ['protein', 'Protein']].map(t => Object.assign({ label: t[1], on: tab === t[0], go: () => { hap(8); this.setState({ tab: t[0] }); } }, on2(tab === t[0])));
    const alpha = tab === 'protein' ? 'protein' : 'dna', R = C.readSeq(raw, alpha), q = tab === 'protein' ? R.seq.replace(/\*/g, '') : R.seq, n = q.length, unit = tab === 'protein' ? 'aa' : 'nt';
    v.seq = raw; v.hasSeq = !!raw; v.noSeq = !raw; v.setSeq = e => putSeq(tab, e.target.value);
    v.clearSeq = () => { hap(8); const was = raw; putSeq(tab, ''); if (A && A.undo) A.undo('Sequence cleared', () => putSeq(tab, was)); };
    v.inLabel = R.name ? R.name.slice(0, 60) : { primer: 'Primer, 5′ to 3′', dna: 'DNA or RNA, 5′ to 3′', protein: 'Protein, one-letter codes' }[tab]; v.inCount = n.toLocaleString('en-US') + ' ' + unit;
    v.inHint = { primer: 'Paste or type a primer', dna: 'Paste DNA or RNA. FASTA is fine', protein: 'Paste a protein. FASTA is fine' }[tab];
    v.emptyMsg = { primer: 'Paste a primer to get its Tm, a quick check for problems and its reverse complement.', dna: 'Paste a sequence to get its strands, reading frames and translation.', protein: 'Paste a protein to get its mass, pI, ε280 and concentration from A280.' }[tab];
    v.examples = EXAMPLES[tab].map(x => ({ label: x[0], go: () => { hap(8); putSeq(tab, x[1]); } }));
    v.paste = () => { hap(8); const no = () => this.say('Hold the box and choose Paste'); try { navigator.clipboard.readText().then(t => { if (t && t.trim()) putSeq(tab, t.trim()); else this.say('Nothing to paste'); }, no); } catch (e) { no(); } };
    // ---- say what was left out, never change a sequence quietly
    const W = []; v.move = ''; v.moveGo = () => {};
    const letters = R.seq.length + R.droppedN;
    if (tab !== 'protein' && letters >= 6 && R.droppedN / letters > 0.2) { W.push('This looks like a protein, not DNA.'); v.move = 'Open it in Protein'; v.moveGo = () => { hap(10); putSeq('protein', raw, { tab: 'protein' }); }; }
    else if (tab === 'protein' && n >= 12 && /^[ACGTUN]+$/.test(q)) { W.push('This looks like DNA, not a protein.'); v.move = 'Open it in DNA'; v.moveGo = () => { hap(10); putSeq('dna', raw, { tab: 'dna' }); }; }
    else if (R.dropped.length) W.push(R.droppedN + (R.droppedN === 1 ? ' letter was' : ' letters were') + ' left out: ' + R.dropped.slice(0, 8).join(', ') + '. Only A, C, G, T, U and N are read, so check the sequence.');
    if (R.records > 1) W.push('Only the first of ' + R.records + ' sequences is used.');
    if (tab === 'primer' && n > 60) { W.push('This is long for a primer. The Tm here is meant for up to about 60 bases.'); if (!v.move) { v.move = 'Open it in DNA'; v.moveGo = () => { hap(10); putSeq('dna', raw, { tab: 'dna' }); }; } }
    if (tab === 'primer' && /N/.test(q)) W.push('N is unknown, so it is skipped in the Tm and the mass.');
    const wrong = tab === 'protein' && n ? C.proteinStats(q).unknown : [];
    if (wrong.length) W.push('Not standard amino acids: ' + wrong.join(', ') + '. Take them out to get the mass and pI.');
    v.warn = W.join(' ');
    const read = n > 0;
    v.isPrimer = tab === 'primer' && read; v.isDna = tab === 'dna' && read; v.isProt = tab === 'protein' && read && !wrong.length;
    const field = (k, label, val, u, title) => ({ k: label, v: val == null ? 'Enter' : fs(val), u, ink: val == null ? '#7C8782' : INK, line: val == null ? '#C4CDC9' : INK, aria: label + (val == null ? '' : ': ' + fs(val) + ' ' + u) + '. Tap to change.', go: () => this.openPad(k, val, title || label + ' (' + u + ')') });
    const tiles = t => { const o = [], L = t.length > 60 ? t.slice(0, 60) : t; for (let i = 0; i < L.length; i++) o.push({ t: L[i], bg: BASE[L[i]] || BASE.N }); if (t.length > 60) o.push({ t: '…', bg: 'transparent' }); return o; };
    v.canMol = canMol; v.copyAll = v.toMol = v.copyRc = v.copyStrand = v.copyTr = v.trToProt = v.cysGo = v.setMate = () => {};
    // ---------- primer
    v.tm = ''; v.pLetters = []; v.pTiles = []; v.tmNote = ''; v.cond = []; v.checks = []; v.rcLetters = []; v.mate = s.mate || ''; v.mateOk = false; v.mateTiles = []; v.mateMsg = ''; v.mateInk = '#3D4944'; v.diss = []; v.dissOk = false; v.dissV = '';
    if (v.isPrimer) {
      const O = { naMM: s.na, mgMM: s.mg, dntpMM: s.dntp, primerNM: s.oligo }, T = x => (x.replace(/N/g, '').length >= 8 ? C.tmNN(x, O) : NaN), tm = T(q), d = C.dnaStats(q), gc = d.gc * 100, show = t => (R.rna ? t.replace(/T/g, 'U') : t);
      v.tm = isFinite(tm) ? tm.toFixed(1) : '—'; v.pLetters = tiles(show(q));
      v.pTiles = [{ k: 'GC', v: f1(gc, 0) + '%' }, { k: 'Molar mass', v: R.rna ? '—' : f1(d.mwOligo, 0) + ' g/mol' }].concat(n < 14 ? [{ k: 'Tm, 2 + 4 rule', v: d.tmWallace + ' °C' }, { k: 'Length', v: n + ' nt' }] : []);
      v.tmNote = !isFinite(tm) ? 'Type at least 8 bases to get a Tm.' : R.rna ? 'You pasted RNA. This Tm is for the DNA version of the sequence.' : '';
      v.canMol = canMol && !R.rna;
      v.toMol = () => { hap(14); A.sendMolarity(+d.mwOligo.toFixed(2)); };
      v.cond = [field('na', 'Na⁺ + K⁺', s.na, 'mM'), field('mg', 'Mg²⁺', s.mg, 'mM'), field('dntp', 'dNTPs, total', s.dntp, 'mM'), field('oligo', 'Each primer', s.oligo, 'nM')];
      const ok = [], add = (good, t, sub) => ok.push({ t, s: sub, top: ok.length ? 1.5 : 0, bg: good ? '#CFE3D5' : '#F5E6CC', ink: good ? '#2C7547' : '#8A4E0E', icon: good ? 'M5 13l4.5 4.5L19 7' : 'M12 6v8M12 18.5v.2' });
      add(n >= 18 && n <= 30, n + ' bases long', n < 18 ? 'Short primers can bind in more than one place. 18 to 30 is usual.' : n > 30 ? 'Longer than the usual 18 to 30.' : 'In the usual 18 to 30 range.');
      add(gc >= 40 && gc <= 60, f1(gc, 0) + '% GC', gc < 40 ? 'Below the usual 40 to 60%.' : gc > 60 ? 'Above the usual 40 to 60%.' : 'In the usual 40 to 60% range.');
      const last5 = (q.slice(-5).match(/[GC]/g) || []).length, clamp = /[GC]$/.test(q);
      add(clamp && last5 <= 3, clamp ? 'Ends in ' + q.slice(-1) + ' at the 3′ end' : 'Ends in ' + show(q.slice(-1)) + ' at the 3′ end', !clamp ? 'A G or C here holds the end down better.' : last5 > 3 ? last5 + ' of the last 5 bases are G or C, which can start copying in the wrong place.' : 'A G or C at this end holds well.');
      const lr = longestRun(q); add(lr[0] <= 4, 'Longest run: ' + lr[0] + ' × ' + show(lr[1]), lr[0] > 4 ? 'Long runs of one base can slip.' : 'No long run of one base.');
      const dm = C.dimerRun(q, q), hp = C.hairpinStem(q); add(dm.run < 6 && dm.end3 < 4, 'Pairs with itself: ' + dm.run + ' in a row', dm.end3 >= 4 ? 'The 3′ end takes part (' + dm.end3 + ' in a row), so primer dimers are likely.' : dm.run >= 6 ? 'It may form dimers.' : 'Little chance of a self-dimer.');
      add(hp < 4, 'Longest hairpin stem: ' + hp, hp >= 4 ? 'It may fold on itself.' : 'Little chance of a hairpin.'); v.checks = ok;
      const rc = show(C.revComp(q)); v.rcLetters = tiles(rc); v.copyRc = () => { hap(10); this.clip(rc, 'Reverse complement copied'); };
      v.setMate = e => this.setState({ mate: e.target.value });
      const m = C.readSeq(s.mate || '', 'dna').seq, mt = T(m);
      if (m.length >= 8 && isFinite(tm)) { const x = C.dimerRun(q, m), df = Math.abs(tm - mt), bad = df > 5 || x.end3 >= 4 || x.run >= 6; v.mateOk = true; v.mateTiles = [{ k: 'Partner Tm', v: mt.toFixed(1) + ' °C' }, { k: 'Difference', v: df.toFixed(1) + ' °C' }, { k: 'Longest match', v: x.run + ' in a row' }, { k: 'Partner GC', v: f1(C.dnaStats(m).gc * 100, 0) + '%' }];
        v.mateInk = bad ? '#8A4E0E' : '#2C7547'; v.mateMsg = df > 5 ? 'More than 5 °C apart. Make one longer or shorter to bring them closer.' : x.end3 >= 4 ? 'A 3′ end pairs with the other primer (' + x.end3 + ' in a row), so primer dimers are likely.' : x.run >= 6 ? 'The two primers may stick to each other.' : 'A good match: close in Tm, with little chance of pairing.'; }
      v.diss = [field('nmol', 'On the tube', s.nmol, 'nmol'), field('stock', 'Stock you want', s.stock, 'µM')];
      if (s.nmol > 0 && s.stock > 0) { const ul = s.nmol / s.stock * 1000; v.dissOk = true; v.dissV = ul >= 1000 ? fs(ul / 1000) + ' mL' : fs(ul) + ' µL'; }
      v.copyAll = () => { hap(10); this.clip([(R.name || 'Primer') + ': 5′-' + show(q) + '-3′', 'Tm ' + v.tm + ' °C (' + fs(s.na) + ' mM Na⁺/K⁺, ' + fs(s.mg) + ' mM Mg²⁺, ' + fs(s.dntp) + ' mM dNTPs, ' + fs(s.oligo) + ' nM each primer)', 'GC ' + f1(gc, 1) + '%, ' + n + ' nt' + (R.rna ? '' : ', ' + f1(d.mwOligo, 1) + ' g/mol (5′-OH)'), 'Reverse complement 5′-' + rc + '-3′'].join('\n'), 'Results copied'); };
    }
    // ---------- DNA
    v.dLen = ''; v.dUnit = ''; v.dBar = []; v.dTiles = []; v.strands = []; v.strandName = ''; v.strandTxt = ''; v.oH = 96; v.oRects = []; v.oTexts = []; v.minOpts = []; v.orfs = []; v.noOrf = ''; v.frames = []; v.trTxt = '';
    if (v.isDna) {
      const d = C.dnaStats(q), N = d.counts, big = q.length > 6000;
      v.dLen = n.toLocaleString('en-US'); v.dUnit = 'bases'; v.dBar = ['A', 'C', 'G', 'T', 'N'].filter(b => N[b]).map(b => ({ n: N[b], bg: BASE[b] }));
      v.dTiles = [{ k: 'GC', v: f1(d.gc * 100, 1) + '%' }].concat([{ k: R.rna ? 'A · C · G · U' : 'A · C · G · T', v: [N.A, N.C, N.G, N.T].map(x => x.toLocaleString('en-US')).join(' · ') }], N.N ? [{ k: 'N (unknown)', v: N.N.toLocaleString('en-US') }] : [], R.rna ? [] : [{ k: 'Single strand', v: fs(d.mwSingle / 1000, 5) + ' kDa' }, { k: 'Double strand', v: fs(d.mwDouble / 1000, 5) + ' kDa' }]);
      const rc = C.revComp(q), U = t => t.replace(/T/g, 'U'), out = R.rna ? U : t => t;
      const ST = { rc: ['Reverse complement', 'Rev. complement', () => out(rc)], comp: ['Complement, 3′ to 5′', 'Complement', () => out(rc.split('').reverse().join(''))], rna: [R.rna ? 'As DNA' : 'As RNA', R.rna ? 'As DNA' : 'As RNA', () => (R.rna ? q : U(q))], fwd: ['Cleaned up', 'Cleaned up', () => out(q)] }, cur = ST[s.strand] || ST.rc, txt = cur[2]();
      v.strands = Object.keys(ST).map(k => Object.assign({ label: ST[k][1], on: s.strand === k, go: () => { hap(6); this.setState({ strand: k }); } }, on2(s.strand === k)));
      v.strandName = cur[0]; v.strandTxt = blocks(txt.slice(0, 6000)) + (big ? ' … (Copy gives all of it)' : ''); v.copyStrand = () => { hap(10); this.clip(txt, cur[0] + ' copied'); };
      // six-frame map
      const minAA = s.minAA || 30, orf = C.findORFs(q, minAA), top = orf.slice(0, 12), X0 = 34, X1 = 334, px = p => X0 + (p - 1) / Math.max(1, n - 1) * (X1 - X0), Fy = { 1: 4, 2: 24, 3: 44, '-1': 70, '-2': 90, '-3': 110 }, rects = [], texts = [];
      const toP = o => () => { hap(10); this.setState({ seq: Object.assign({}, s.seq, { protein: '>ORF, frame ' + (o.frame > 0 ? '+' : '−') + Math.abs(o.frame) + ', ' + o.start + '–' + o.end + '\n' + o.protein }), tab: 'protein' }); };
      Object.keys(Fy).forEach(k => { rects.push({ x: X0, y: Fy[k], w: X1 - X0, h: 14, rx: 5, fill: '#ECEDEF', stroke: 'none', sw: 0, tap: () => {} }); texts.push({ x: 28, y: Fy[k] + 12, t: (+k > 0 ? '+' : '−') + Math.abs(+k), fill: '#5A6862', a: 'end' }); });
      orf.forEach(o => { const a = px(Math.min(o.start, o.end)), b = px(Math.max(o.start, o.end)); rects.push({ x: +a.toFixed(1), y: Fy[o.frame], w: +Math.max(4, b - a).toFixed(1), h: 14, rx: 5, fill: o.frame > 0 ? '@@ACC@@' : '#2F7FB0', stroke: INK, sw: 1.2, tap: toP(o) }); });
      texts.push({ x: X0, y: 142, t: '1', fill: '#5A6862', a: 'start' }, { x: X1, y: 142, t: n.toLocaleString('en-US'), fill: '#5A6862', a: 'end' }); v.oH = 148; v.oRects = rects; v.oTexts = texts;
      v.minOpts = [10, 30, 100].map(k => Object.assign({ label: k + '+ aa', on: minAA === k, go: () => { hap(6); this.setState({ minAA: k }); } }, on2(minAA === k)));
      v.orfs = top.map(o => ({ t: o.aa.toLocaleString('en-US') + ' amino acids' + (o.open ? ', no stop' : ''), s: 'Frame ' + (o.frame > 0 ? '+' : '−') + Math.abs(o.frame) + ' · bases ' + o.start.toLocaleString('en-US') + ' to ' + o.end.toLocaleString('en-US'), dot: o.frame > 0 ? '@@ACC@@' : '#2F7FB0', bg: '#FFFFFF', line: '#C4CDC9', aria: 'Reading frame of ' + o.aa + ' amino acids. Tap to open it in Protein.', go: toP(o) }));
      v.noOrf = !orf.length ? 'Nothing of ' + minAA + ' amino acids or more.' : orf.length > 12 ? 'Showing the 12 longest of ' + orf.length + '.' : '';
      const fr = s.frame || 1, tr = C.translate(fr > 0 ? q : rc, Math.abs(fr) - 1);
      v.frames = [1, 2, 3, -1, -2, -3].map(k => Object.assign({ label: (k > 0 ? '+' : '−') + Math.abs(k), on: fr === k, go: () => { hap(6); this.setState({ frame: k }); } }, on2(fr === k)));
      v.trTxt = tr ? blocks(tr.slice(0, 4000)) + (tr.length > 4000 ? ' …' : '') : 'Too short to translate.'; v.copyTr = () => { if (!tr) return; hap(10); this.clip(tr, 'Translation copied'); }; v.trToProt = () => { if (!tr) return; hap(10); putSeq('protein', tr.split('*')[0] || tr.replace(/\*/g, ''), { tab: 'protein' }); this.say(tr.includes('*') ? 'Up to the first stop' : 'Opened in Protein'); };
      v.copyAll = () => { hap(10); this.clip([(R.name || 'DNA') + ': ' + n + ' bases', 'GC ' + f1(d.gc * 100, 1) + '%', 'A ' + N.A + ', C ' + N.C + ', G ' + N.G + ', ' + (R.rna ? 'U ' : 'T ') + N.T].concat(R.rna ? [] : ['Single strand ' + f1(d.mwSingle, 1) + ' g/mol, double strand ' + f1(d.mwDouble, 1) + ' g/mol (5′ phosphates)'], top.slice(0, 3).map(o => 'Reading frame ' + o.frame + ', ' + o.start + '-' + o.end + ': ' + o.protein)).join('\n'), 'Results copied'); };
    }
    // ---------- protein
    v.pMw = ''; v.prTiles = []; v.a280 = []; v.cysOn = !!s.cys; v.cysBg = s.cys ? '@@ACC@@' : '#FFFFFF'; v.cysKnob = s.cys ? '#FFFFFF' : INK; v.cysX = s.cys ? 22 : 0; v.concOk = false; v.conc = ''; v.concM = ''; v.concMsg = ''; v.comp = []; v.hOk = false; v.hMsg = ''; v.hAria = ''; v.hPos = ''; v.hLine = ''; v.hTexts = [];
    if (v.isProt) {
      const p = C.proteinStats(q), h = C.hydropathy(q), eps = p.ext280[s.cys ? 1 : 0], sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1);
      v.pMw = f1(p.mw / 1000, 3); v.prTiles = [{ k: 'pI', v: p.pi.toFixed(2) }, { k: 'Charge at pH 7', v: sg(+p.chargeAt7.toFixed(1)) }, { k: 'ε280, reduced', v: p.ext280[0].toLocaleString('en-US') + ' M⁻¹cm⁻¹' }, { k: 'ε280, disulphides', v: p.ext280[1].toLocaleString('en-US') + ' M⁻¹cm⁻¹' }, { k: 'A280 of 1 mg/mL', v: eps ? (eps / p.mw).toFixed(3) : '—' }, { k: 'GRAVY', v: (h.gravy < 0 ? '−' : '') + Math.abs(h.gravy).toFixed(3) }];
      v.toMol = () => { hap(14); A.sendMolarity(+p.mw.toFixed(2)); }; v.cysGo = () => { hap(8); this.setState({ cys: !s.cys }); };
      v.a280 = [field('a280', 'A280', s.a280, ''), field('path', 'Path length', s.path, 'cm')]; v.a280[0].aria = 'A280' + (s.a280 == null ? '' : ': ' + s.a280) + '. Tap to change.';
      if (!eps) v.concMsg = 'No Trp or Tyr, so this protein barely absorbs at 280 nm. Use a BCA or Bradford assay instead.';
      else if (s.a280 != null && s.path > 0) { const c = s.a280 / (eps * s.path); v.concOk = true; v.conc = fs(c * p.mw) + ' mg/mL'; v.concM = c >= 1e-3 ? fs(c * 1e3) + ' mM' : fs(c * 1e6) + ' µM'; if (s.a280 > 1.5) v.concMsg = 'A280 above about 1.5 is past the straight part of many instruments. Dilute and read again.'; else if (!(p.counts.W > 0)) v.concMsg = 'No Trp, so the ε280 can be off by 10% or more.'; }
      const cnt = p.counts, mx = Math.max.apply(null, Object.values(cnt)); v.comp = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || (a < b ? -1 : 1)).map(a => ({ a: a + ' ' + C.AA[a][0], w: +(cnt[a] / mx * 100).toFixed(1), bg: AACLS[a] || 'rgb(124,135,130)', n: cnt[a] + ' · ' + (cnt[a] / n * 100).toFixed(1) + '%' }));
      const pr = h.profile; if (pr.length < 2) v.hMsg = 'Needs at least 10 residues.';
      else { const X = i => 30 + i / (pr.length - 1) * 306, Y = y => 78 - y / 4.5 * 66, step = Math.max(1, Math.floor(pr.length / 600)), pts = pr.map((y, i) => [i, y]).filter((z, i) => i % step === 0 || i === pr.length - 1); v.hOk = true;
        v.hLine = 'M' + pts.map(z => X(z[0]).toFixed(1) + ' ' + Y(z[1]).toFixed(1)).join('L'); v.hPos = 'M30 78L' + pts.map(z => X(z[0]).toFixed(1) + ' ' + Y(Math.max(0, z[1])).toFixed(1)).join('L') + 'L336 78Z';
        v.hTexts = [{ x: 24, y: 16, t: '+4.5', a: 'end' }, { x: 24, y: 82, t: '0', a: 'end' }, { x: 24, y: 148, t: '−4.5', a: 'end' }, { x: 30, y: 165, t: '5', a: 'start' }, { x: 183, y: 165, t: 'Residue', a: 'middle' }, { x: 336, y: 165, t: String(n - 4), a: 'end' }];
        const pk = pr.indexOf(Math.max.apply(null, pr)); v.hAria = 'Hydropathy plot. The most water-hating stretch is around residue ' + (pk + 5) + '.'; }
      v.copyAll = () => { hap(10); this.clip([(R.name || 'Protein') + ': ' + n + ' aa', 'Molar mass ' + f1(p.mw, 1) + ' g/mol', 'pI ' + p.pi.toFixed(2) + ', charge at pH 7 ' + sg(+p.chargeAt7.toFixed(1)), 'ε280 ' + p.ext280[0] + ' (reduced) or ' + p.ext280[1] + ' (disulphides) M⁻¹cm⁻¹', 'GRAVY ' + h.gravy.toFixed(3)].concat(v.concOk ? ['A280 ' + s.a280 + ' = ' + v.conc + ' (' + v.concM + ')'] : []).join('\n'), 'Results copied'); };
    }
