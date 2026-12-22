    const A = APP(), code = codeOf(s.code), map = codonMap(code), sh = s.sheet, na = s.na, q = (s.q || '').trim();
    const D = t => dnaOf(na, t), sel = s.b || ['', '', ''];
    let prefix = ''; for (const x of sel) { if (!x) break; prefix += x; }
    const full = prefix.length === 3 ? prefix : '';
    const ALL = Object.keys(map), ORD = ['first', 'second', 'third'];
    const roleCol = r => (r === 'start' ? { bg: GBG, bd: GOK, ink: GOK, bw: 2.5, bs: 'solid' } : r === 'alt' ? { bg: ABG, bd: AINK, ink: AINK, bw: 2, bs: 'dashed' } : r === 'stop' ? { bg: SBG, bd: SINK, ink: SINK, bw: 1.5, bs: 'solid' } : { bg: WHITE, bd: 'rgb(180,190,186)', ink: INK, bw: 1.5, bs: 'solid' });
    const setB = b => this.setState({ b: b });
    const pickB = b => { const str = b.join(''); this.setState({ b: str === full && str.length === 3 ? ['', '', ''] : b }); };
    const VIEWS = [['wheel', 'Wheel'], ['table', 'Table']];
    v.tabs = VIEWS.map(t => ({ label: t[1], on: s.view === t[0], bg: s.view === t[0] ? '@@SOFT@@' : '#FFFFFF', line: s.view === t[0] ? '#16201C' : '#CFD6D2', go: () => { hap(8); this.setState({ view: t[0] }); } }));
    v.isWheel = s.view === 'wheel'; v.isTable = s.view === 'table';
    v.q = s.q; v.hasQ = !!q; v.setQ = e => this.setState({ q: e.target.value }); v.clearQ = () => { hap(8); this.setState({ q: '' }); };
    const nHit = ALL.filter(k => codonHit(q, k, map[k])).length;
    v.hitMsg = nHit ? nHit + (nHit === 1 ? ' codon matches' : ' codons match') + ' (the rest are dimmed)' : 'Nothing matches. Try AUG, W, Trp or leucine.'; v.hitInk = nHit ? '#3D4944' : '#C8323C';
    v.naOpts = [['rna', 'RNA'], ['dna', 'DNA']].map(n => ({ label: n[1], on: na === n[0], bg: na === n[0] ? '@@SOFT@@' : '#FFFFFF', go: () => { hap(8); this.setState({ na: n[0] }); } }));
    v.codeId = code.id; v.codeName = code.name; v.codeAria = 'Genetic code ' + code.id + ', ' + code.name + '. Tap to change.';
    v.openCode = () => { hap(8); this.setState({ sheet: 'code' }); };
    // wheel
    const ZM = [1, 2, 3, 4], zi = Math.max(0, ZM.indexOf(s.zoom));
    if (s.view === 'wheel') { const W = wheelShapes(code, map, { b: sel, q: q, na: na, pick: pickB }); v.wPaths = W.paths; v.wTexts = W.texts; } else { v.wPaths = []; v.wTexts = []; }
    v.wbox = wheelBox(s.zoom, sel);
    v.zoomTxt = s.zoom + '×'; v.zoomHint = s.zoom > 1 ? 'The view follows the bases you pick.' : 'Zoom in to read the small letters.';
    v.zoomIn = () => { if (zi < ZM.length - 1) { hap(8); this.setState({ zoom: ZM[zi + 1] }); } else this.say('Already at the largest zoom'); };
    v.zoomOut = () => { if (zi > 0) { hap(8); this.setState({ zoom: ZM[zi - 1] }); } else this.say('Already showing the whole wheel'); };
    v.zoInOp = zi < ZM.length - 1 ? 1 : 0.45; v.zoOutOp = zi > 0 ? 1 : 0.45;
    v.pickRows = [0, 1, 2].map(i => ({ label: ['1st', '2nd', '3rd'][i], opts: BASES.map(b => { const on = sel[i] === b; return { t: D(b), on, bg: on ? SELBG : BCOL[b], ink: on ? WHITE : INK, line: on ? SELBG : 'rgb(22,32,28)', aria: 'Pick ' + D(b) + ' as the ' + ORD[i] + ' base',
      go: () => { hap(8); if (i > prefix.length) { this.say('Pick the ' + ORD[prefix.length] + ' base first'); return; } const nb = sel.slice(); if (on) { for (let j = i; j < 3; j++) nb[j] = ''; } else nb[i] = b; setB(nb); } }; }) }));
    v.pickRead = [0, 1, 2].map(i => (sel[i] ? D(sel[i]) : '_')).join(' '); v.hasPick = !!prefix; v.clearPick = () => { hap(8); setB(['', '', '']); };
    v.pickHint = full ? 'Tap a base again to clear it' : 'Pick the ' + ORD[prefix.length] + ' base';
    // table
    v.tHead = BASES.map(b => ({ t: D(b), bg: BCOL[b] }));
    v.tRows = BASES.map(a => ({ t: D(a), bg: BCOL[a], cells: BASES.map(b => { const runs = []; BASES.forEach(c => { const k = a + b + c, aa = map[k], r = roleOf(code, map, k), last = runs[runs.length - 1];
      if (last && last.aa === aa && last.r === r) last.ks.push(k); else runs.push({ aa, r, ks: [k] }); });
      return { bg: BCOL[b], groups: runs.map(g => { const c = roleCol(g.r), isSel = !!full && g.ks.includes(full), ok = g.ks.some(k => codonHit(q, k, g.aa) && (!prefix || k.startsWith(prefix))), nm = g.aa === '*' ? 'Stop' : AAI[g.aa][1];
        return { codons: D(g.ks.join(' ')), aa: g.aa === '*' ? 'Stop' : AAI[g.aa][0], bg: isSel ? SELBG : c.bg, bd: isSel ? SELBG : c.bd, bw: c.bw, bs: c.bs, ink: isSel ? WHITE : c.ink === GOK || c.ink === AINK || c.ink === SINK ? c.ink : INK, op: ok ? 1 : 0.3, on: isSel,
          aria: D(g.ks.join(', ')) + ': ' + nm + (g.r === 'start' ? ', start codon' : g.r === 'alt' ? ', alternative start codon' : ''), tap: () => { hap(8); pickB(g.ks[0].split('')); } }; }) }; }) }));
    // selected codon card
    v.hasSel = !!full; v.selBg = '#FFFFFF'; v.selCodon = ''; v.selInk = INK; v.selTitle = ''; v.selRole = ''; v.famLabel = ''; v.famChips = []; v.canAA = false;
    v.copySel = () => {}; v.openAA = () => {};
    if (full) {
      const aa = map[full], r = roleOf(code, map, full), info = AAI[aa], c = roleCol(r), nm = aa === '*' ? 'Stop codon' : info[1] + ' (' + info[0] + ', ' + aa + ')';
      v.selCodon = D(full); v.selInk = r === 'plain' ? INK : c.ink; v.selTitle = nm;
      v.selRole = r === 'start' ? 'The usual start codon. It starts a gene and codes for Met.' : r === 'alt' ? 'An alternative start codon in this code. At the start of a gene it is read as Met. Elsewhere it codes for ' + info[1] + '.' : r === 'stop' ? 'Ends translation. The ribosome lets go of the new protein here.' : 'Codes for ' + info[1] + '.';
      const fam = ALL.filter(k => map[k] === aa); v.famLabel = aa === '*' ? 'All stop codons in this code' : 'All codons for ' + info[1] + ' (' + fam.length + ')';
      v.famChips = fam.map(k => { const kr = roleOf(code, map, k), kc = roleCol(kr), on = k === full; return { t: D(k), on, bg: on ? SELBG : kc.bg, ink: on ? WHITE : kc.ink === GOK || kc.ink === AINK || kc.ink === SINK ? kc.ink : INK, line: on ? SELBG : kc.bd, aria: D(k) + (kr === 'start' ? ', start codon' : kr === 'alt' ? ', alternative start codon' : ''), go: () => { hap(8); setB(k.split('')); } }; });
      const txt = D(full) + ' → ' + (aa === '*' ? 'Stop' : info[1] + ' (' + info[0] + ', ' + aa + ')') + (r === 'start' ? ', start codon' : r === 'alt' ? ', alternative start codon' : '') + '. Genetic code ' + code.id + ' (' + code.name + ').';
      v.copySel = () => { hap(10); if (A && A.shareText) A.shareText('Codon ' + D(full), txt); else this.clip(txt, 'Copied'); };
      v.canAA = !!(A && A.openAmino) && aa !== '*'; v.openAA = () => { hap(14); if (A && A.openAmino) A.openAmino(info[1]); };
    }
    // legend and facts for this code
    v.legend = [{ t: 'Usual start', bg: GBG, bd: GOK, bw: 2.5, bs: 'solid' }, { t: 'Alternative start', bg: ABG, bd: AINK, bw: 2, bs: 'dashed' }, { t: 'Stop', bg: SBG, bd: SINK, bw: 1.5, bs: 'solid' }];
    const stops = ALL.filter(k => map[k] === '*').map(D).join(', ');
    v.codeFacts = 'Start: ' + D(code.starts.join(', ')) + '. Alternative starts: ' + D(code.alt.join(', ')) + '. Stop: ' + stops + '. ' + code.note;
    // code sheet
    v.isCodeSheet = sh === 'code';
    v.codeRows = CODES.map(c => { const on = c.id === code.id; return { id: c.id, name: c.name, note: c.note, starts: D(c.starts.concat(c.alt).join(' ')), on, bg: on ? '@@TINT@@' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9', pick: () => { hap(8); this.setState({ code: c.id, sheet: null }); } }; });
    return [{ label: 'Copy the whole table', icon: IC.dup, go: () => { hap(10); const t = 'Genetic code ' + code.id + ' (' + code.name + ')\n' + BASES.map(a => BASES.map(b => BASES.map(c => { const k = a + b + c; return D(k) + ' ' + (map[k] === '*' ? 'Stop' : AAI[map[k]][0]); }).join(', ')).join('\n')).join('\n') + '\nStart: ' + D(code.starts.join(', ')) + '. Alternative starts: ' + D(code.alt.join(', ')) + '.';
      if (A && A.shareText) A.shareText('Genetic code ' + code.id, t); else this.clip(t, 'Copied'); } },
      { label: 'Clear selection and search', icon: IC.reset, go: () => { hap(8); this.setState({ b: ['', '', ''], q: '' }); } }];
