    const A = APP(), sh = s.sheet, q = (s.q || '').trim();
    const mine = (A && A.list ? A.list('ladder') : []).filter(x => x && !x.deleted).map(fromItem);
    const ALLL = LADDERS.concat(mine), byId = id => ALLL.find(l => l.id === id) || null;
    const cur = s.screen === 'detail' ? byId(s.cur) : null, inList = !cur;
    // ---- list
    v.isList = inList; v.isDetail = !inList;
    v.goBack = () => { hap(8); if (cur) this.setState({ screen: 'list', cur: null, selB: null, pad: null }); else if (A) A.back(); else this.say('Back to Tools'); };
    v.q = s.q; v.hasQ = !!q; v.setQ = e => this.setState({ q: e.target.value }); v.clearQ = () => { hap(8); this.setState({ q: '' }); };
    v.newLadder = () => { hap(8); this.setState({ sheet: 'edit', ed: { id: null, name: '', maker: '', cat: s.cat && s.cat !== 'other' ? s.cat : 'dna', text: '', refs: {}, err: '' } }); };
    v.showTabs = !q;
    v.catTabs = LCAT.map(c => { const on = s.cat === c[0], n = ALLL.filter(l => l.cat === c[0]).length; return { label: c[1] + ' · ' + n, on, bg: on ? '@@SOFT@@' : '#FFFFFF', line: on ? '#16201C' : '#CFD6D2', go: () => { hap(8); this.setState({ cat: c[0] }); } }; });
    const shown = ALLL.filter(l => (q ? ladderHit(l, q) : l.cat === s.cat));
    v.noneFound = !shown.length;
    v.rows = shown.map(l => ({ name: l.name, sub: l.maker + (l.no ? ' · ' + l.no : '') + (q ? ' · ' + (LCAT.find(c => c[0] === l.cat) || [0, ''])[1] : ''), range: lrange(l), count: l.bands.length + ' bands', chk: !!l.chk, aria: l.name + ', ' + l.maker + ', ' + lrange(l) + '. Tap to open.',
      ticks: l.bands.map(b => ({ top: (8 + lanePos(l, b[0]) * 84).toFixed(1), h: b[1] ? 3.5 : 2, bg: bandColour(l, b) })), open: () => { hap(8); this.setState({ screen: 'detail', cur: l.id, selB: null }); } }));
    // ---- detail
    v.dName = ''; v.dSub = ''; v.dRange = ''; v.dChk = false; v.dNote = ''; v.dCount = ''; v.lRects = []; v.lTexts = []; v.bandRows = []; v.distRows = []; v.unkRows = []; v.fitMsg = ''; v.fitInk = '#3D4944';
    v.addUnk = () => {}; let extra = [{ label: 'New ladder', icon: 'M12 5v14M5 12h14', go: () => v.newLadder() }];
    if (cur) {
      const U = cur.unit, bs = cur.bands.slice().sort((a, b) => b[0] - a[0]);
      v.dName = cur.name; v.dSub = cur.maker + (cur.no ? ' · catalogue ' + cur.no : ''); v.dRange = lrange(cur) + ' · ' + cur.bands.length + ' bands'; v.dChk = !!cur.chk; v.dNote = cur.note || ''; v.dCount = bs.length + ' bands';
      // lane sketch
      const Y0 = 44, Y1 = 318, ypos = sz => Y0 + lanePos(cur, sz) * (Y1 - Y0), rects = [{ x: 20, y: 10, w: 140, h: 322, rx: 12, fill: 'rgb(236,240,239)', stroke: 'rgb(22,32,28)', sw: 2 }, { x: 38, y: 17, w: 104, h: 8, rx: 3, fill: 'rgb(196,205,201)', stroke: 'none', sw: 0 }], texts = [];
      let lastY = -99;
      bs.forEach(b => { const y = ypos(b[0]), on = s.selB === b[0], h = b[1] ? 7 : 4;
        if (on) rects.push({ x: 28, y: y - 8, w: 124, h: 16, rx: 6, fill: 'rgb(255,255,255)', stroke: 'rgb(94,58,128)', sw: 2.5 });
        rects.push({ x: 36, y: y - h / 2, w: 108, h: h, rx: 2, fill: bandColour(cur, b), stroke: 'none', sw: 0 });
        if (on || y - lastY >= 17) { lastY = y; rects.push({ x: 150, y: y - 0.6, w: 20, h: 1.4, rx: 0, fill: '#5A6862', stroke: 'none', sw: 0 }); texts.push({ x: 178, y: (y + 5).toFixed(1), t: fN(b[0]) + ' ' + U, fs: on ? 16 : 14.5, fw: b[1] || on ? 700 : 600, fill: on ? '#5E3A80' : '#16201C' }); } });
      v.lRects = rects; v.lTexts = texts;
      v.bandRows = bs.map(b => ({ size: fN(b[0]), unit: U, tag: bandTag(b), col: bandColour(cur, b), h: b[1] ? 8 : 4, on: s.selB === b[0], bg: s.selB === b[0] ? '#F2EAF8' : '#FFFFFF', aria: fN(b[0]) + ' ' + U + (bandTag(b) ? ', ' + bandTag(b) : '') + '. Tap to mark it on the lane.', go: () => { hap(6); this.setState({ selB: s.selB === b[0] ? null : b[0] }); } }));
      // sizer
      const dist = (s.dist || {})[cur.id] || {}, unk = (s.unk || {})[cur.id] || [];
      const setDist = (sz, val) => { const nd = Object.assign({}, s.dist || {}); nd[cur.id] = Object.assign({}, dist); if (val == null) delete nd[cur.id][sz]; else nd[cur.id][sz] = val; this.setState({ dist: nd }); };
      const pts = bs.filter(b => dist[b[0]] != null).map(b => ({ s: b[0], d: dist[b[0]] })), fit = bandFit(pts);
      v.distRows = bs.map(b => { const d = dist[b[0]], has = d != null; return { size: fN(b[0]), unit: U, val: has ? String(d) : 'Enter', ink: has ? '#16201C' : '#7C8782', bg: '#FFFFFF', line: has ? '#16201C' : '#C4CDC9', aria: 'Distance run by the ' + fN(b[0]) + ' ' + U + ' band' + (has ? ': ' + d : '') + '. Tap to change.', pad: () => this.openPad('d:' + b[0], d, 'Distance run, ' + fN(b[0]) + ' ' + U + ' band', false) }; });
      if (pts.length < 2) { v.fitMsg = pts.length ? 'Enter one more ladder band to fit a line.' : 'No distances yet.'; v.fitInk = '#5A6862'; }
      else if (!fit) { v.fitMsg = 'The distances are all the same, so no line can be fitted.'; v.fitInk = '#C8323C'; }
      else { const bad = fit.b >= 0; v.fitMsg = 'Fitted from ' + fit.n + ' bands · R² ' + fit.r2.toFixed(4) + (bad ? ' · Larger bands should run shorter distances: check your numbers.' : fit.r2 < 0.98 ? ' · A weak fit: check the distances.' : ''); v.fitInk = bad || fit.r2 < 0.98 ? '#8A4E0E' : '#2C7547'; }
      const putUnk = list => { const nu = Object.assign({}, s.unk || {}); nu[cur.id] = list; this.setState({ unk: nu }); };
      v.addUnk = () => { hap(8); const id = nid('u'); putUnk(unk.concat([{ id, d: null }])); };
      v.unkRows = unk.map((u, i) => { const ok = fit && !(fit.b >= 0) && u.d != null, size = ok ? fit.size(u.d) : null, out = ok && (u.d < fit.dmin - 1e-9 || u.d > fit.dmax + 1e-9);
        return { name: 'Band ' + (i + 1), val: u.d != null ? String(u.d) : 'Enter', padAria: 'Distance run by unknown band ' + (i + 1) + (u.d != null ? ': ' + u.d : '') + '. Tap to change.', pad: () => this.openPad('u:' + u.id, u.d, 'Distance run, unknown band ' + (i + 1), false),
          rmAria: 'Remove unknown band ' + (i + 1), rm: () => { hap(10); putUnk(unk.filter(x => x.id !== u.id)); }, has: size != null, res: size != null ? fSig(size, 3) : '', unit: U,
          warn: size == null ? '' : out ? 'Outside the ladder bands you measured, so this is an estimate. Run a ladder that brackets it.' : size > Math.max.apply(null, bs.map(b => b[0])) || size < Math.min.apply(null, bs.map(b => b[0])) ? 'Outside the ladder’s size range. Treat as an estimate.' : '' }; });
      // menu
      extra = [{ label: 'Copy the band sizes', icon: IC.dup, go: () => { hap(10); const t = cur.name + (cur.no ? ' (' + cur.maker + ' ' + cur.no + ')' : ' (' + cur.maker + ')') + '\n' + bs.map(b => fN(b[0]) + ' ' + U + (b[1] ? ' *' : '')).join(', ') + '\n* bright reference band'; if (A && A.shareText) A.shareText(cur.name, t); else this.clip(t, 'Copied'); } },
        { label: 'Clear my measurements', icon: IC.reset, go: () => { hap(8); const nd = Object.assign({}, s.dist || {}), nu = Object.assign({}, s.unk || {}); delete nd[cur.id]; delete nu[cur.id]; this.setState({ dist: nd, unk: nu }); this.say('Measurements cleared'); } }].concat(cur.custom ? [
        { label: 'Edit this ladder', icon: IC.pen, go: () => { const it = (A.list('ladder') || []).find(x => x.id === cur.id); if (!it) return; const refs = {}; (it.bands || []).forEach(b => { if (b.ref) refs[b.s] = true; }); this.setState({ sheet: 'edit', kebab: false, ed: { id: it.id, name: it.name, maker: it.maker === 'Yours' ? '' : (it.maker || ''), cat: it.cat, text: (it.bands || []).map(b => b.s).join(', '), refs, err: '' } }); } },
        { label: 'Delete this ladder', icon: IC.del, color: '#C8323C', go: () => this.ask('Delete this ladder?', '“' + cur.name + '” will be removed from this device and from your synced data.', 'Delete', () => { if (A) A.remove(cur.id); this.setState({ dlg: null, screen: 'list', cur: null, rev: (s.rev || 0) + 1 }); this.say('Ladder deleted'); }) }] : []);
    }
    // ---- add / edit your own ladder
    const ed = s.ed; v.isEditSheet = sh === 'edit' && !!ed;
    v.edName = ed ? ed.name : ''; v.edMaker = ed ? ed.maker : ''; v.edText = ed ? ed.text : ''; v.edErr = ed ? ed.err : ''; v.edUnit = ed ? LUNIT[ed.cat] : 'bp'; v.edSaveLabel = ed && ed.id ? 'Save changes' : 'Save ladder'; v.edCats = []; v.edChips = [];
    const setEd = p => this.setState({ ed: Object.assign({}, s.ed, p) });
    v.setEdName = e => setEd({ name: e.target.value, err: '' }); v.setEdMaker = e => setEd({ maker: e.target.value }); v.setEdText = e => setEd({ text: e.target.value, err: '' });
    if (ed) {
      v.edCats = LCAT.slice(0, 3).map(c => ({ label: c[1] + ' (' + LUNIT[c[0]] + ')', on: ed.cat === c[0], bg: ed.cat === c[0] ? '@@SOFT@@' : '#FFFFFF', line: ed.cat === c[0] ? '#16201C' : '#C4CDC9', go: () => { hap(8); setEd({ cat: c[0] }); } }));
      const sizes = parseSizes(ed.text);
      v.edChips = sizes.map(n => { const on = !!ed.refs[n]; return { t: fN(n) + (on ? ' ★' : ''), on, bg: on ? '@@SOFT@@' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9', aria: fN(n) + ' ' + LUNIT[ed.cat] + (on ? ', bright reference band. Tap to unmark.' : '. Tap to mark as a bright reference band.'), go: () => { hap(8); const r = Object.assign({}, ed.refs); if (on) delete r[n]; else r[n] = true; setEd({ refs: r }); } }; });
      v.saveEd = () => { const name = (ed.name || '').trim(), sz = parseSizes(ed.text);
        if (!name) { setEd({ err: 'Give the ladder a name.' }); return; }
        if (sz.length < 2) { setEd({ err: 'Type at least two band sizes, separated by commas or spaces.' }); return; }
        const old = ed.id && A && A.list ? (A.list('ladder') || []).find(x => x.id === ed.id) : null;
        const item = { id: ed.id || nid('lad'), kind: 'ladder', name: name.slice(0, 80), maker: (ed.maker || '').trim().slice(0, 80), cat: ed.cat, bands: sz.map(n => ({ s: n, ref: !!ed.refs[n] })), createdAt: old ? old.createdAt : Date.now() };
        if (A && A.put) A.put(item); hap(12);
        this.setState({ sheet: null, ed: null, rev: (s.rev || 0) + 1, cat: ed.cat, screen: 'detail', cur: item.id, selB: null }); this.say(ed.id ? 'Ladder updated' : 'Ladder saved'); };
    } else v.saveEd = () => {};
    return extra;
