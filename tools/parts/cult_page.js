    // ---------- new cell line ----------
    v.newPh = 'Cell line ' + (s.items.length + s.trash.length + 1);
    v.newLines = LINES.map(L => { const on = s.newLine === L.id; return { name: L.name, sub: L.id === 'custom' ? 'Fill in your own' : (L.type === 'adherent' ? 'Adherent' : 'Suspension') + ' · ' + L.td + ' h', on, bg: on ? '#FCE8E2' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9', pick: () => { hap(8); this.setState({ newLine: L.id }); } }; });
    v.createNew = () => { const L = LINES.find(x => x.id === s.newLine) || LINES[0], c = blank(s.newName.trim() || (L.id === 'custom' ? v.newPh : L.name), L.id); c.folder = s.folder;
      if (APP()) APP().put(c); hap(14); this.go('count', { items: [c].concat(s.items), cur: c.id, sheet: null, ctab: 1, seedOpen: 1 }); };
    if (!isCount) return v;

    // ---------- cell line page ----------
    const c = it, now = Date.now(), adh = c.type === 'adherent', tab = s.ctab || 0, ACC = '#C9502F', SOFT = '#F6D2C6', TINT = '#FCE8E2';
    v.curName = c.name; v.accent = ACC; v.accentSoft = SOFT; v.accentSoftBg = TINT;
    v.ctabs = CTABS.map((t, i) => ({ label: t, on: i === tab, bg: i === tab ? TINT : 'transparent', line: i === tab ? '#16201C' : 'transparent', ink: i === tab ? '#16201C' : '#5A6862',
      pick: e => { if (i === tab) return; hap(8); this.toTop(e); this.setState({ ctab: i }); } }));
    v.isOv = tab === 0; v.isPro = tab === 1; v.isSeed = tab === 2; v.isTim = tab === 3; v.isPas = tab === 4;
    const setF = (k, val) => this.edit(n => { n[k] = val; });
    const r2 = x => +x.toPrecision(2);
    // one ‹ value › row; key is what padWrite understands
    const fld = (key, label, val, unit, step, min, hint, show) => ({ label, unit: val == null ? '' : unit, hasHint: !!hint, hint,
      show: val == null ? 'Tap to enter' : (show ? show(val) : String(val)), ink: val == null ? '#9AA4A0' : '#16201C', aria: label + ', ' + (val == null ? 'empty' : val + ' ' + unit) + '. Edit',
      edit: () => this.openPad(key, val, label), decAria: 'Less ' + label.toLowerCase(), incAria: 'More ' + label.toLowerCase(),
      dec: () => { hap(6); this.padWrite(key, val == null ? min : val >= 1000 ? r2(val / 1.1) : Math.max(min, +(val - step).toFixed(2))); },
      inc: () => { hap(6); this.padWrite(key, val == null ? Math.max(min, step) : val >= 1000 ? r2(val * 1.1) : +(val + step).toFixed(2)); } });

    // ---------- overview ----------
    const pas = c.passages.slice().sort((a, b) => b.n - a.n), latest = pas[0] || null;
    const runs = c.timers.filter(t => t.endAt > now).sort((a, b) => a.endAt - b.endAt), nextT = runs[0];
    const pN = latest ? latest.n : c.startP, atLimit = !!latest && c.maxP != null && latest.n >= c.maxP;
    v.flaskTop = 76; v.flaskH = 22; v.flaskFill = KC('#F06E5C'); v.flaskDeep = KC('#E55248'); v.flaskAria = c.name + ', ' + (adh ? 'adherent' : 'suspension') + ' culture';
    const goTab = i => e => { hap(8); this.toTop(e); this.setState({ ctab: i }); };
    v.tiles = [
      { label: 'Culture type', value: adh ? 'Adherent' : 'Suspension', sub: 'Profile', go: goTab(1) },
      { label: 'Doubling time', value: c.td ? c.td + ' h' : '—', sub: c.td ? 'Profile' : 'Not set yet', go: goTab(1) },
      { label: 'Passage number', value: 'P' + pN, sub: atLimit ? 'Limit P' + c.maxP + ': thaw a fresh vial' : pas.length ? pas.length + (pas.length === 1 ? ' passage recorded' : ' passages recorded') : 'No passages recorded', go: goTab(4), warn: atLimit },
      { label: 'Last seeding', value: latest ? dmy(latest.date) : '—', sub: latest ? dayWord(new Date(latest.date + 'T12:00:00').getTime()) : 'No passages yet', go: goTab(4) },
      { label: 'Next split', value: nextT ? dur((nextT.endAt - now) / 3.6e6) : 'None set', sub: nextT ? dayWord(nextT.endAt) + ' at ' + hm(nextT.endAt) : 'Set one on the Timer tab', go: goTab(3) },
      { label: adh ? 'Cells at 100% confluency' : 'Maximum density', value: sci(c.dens), sub: adh ? 'cells/cm²' : 'cells/mL', go: goTab(1) }
    ].map(t => Object.assign(t, { bg: t.warn ? '#FBF3E3' : '#FFFFFF', subInk: t.warn ? '#8A5A00' : '#5A6862', aria: t.label + ': ' + t.value + '. ' + t.sub }));
    v.detailsText = c.desc || 'Nothing yet. Tap to add notes on media, storage and handling.'; v.detailsInk = c.desc ? '#16201C' : '#5A6862';
    v.goDetails = goTab(1);

    // ---------- profile ----------
    v.types = [['adherent', 'Adherent'], ['suspension', 'Suspension']].map(t => { const on = c.type === t[0];
      return { label: t[1], on, bg: on ? TINT : 'transparent', line: on ? '#16201C' : 'transparent', ink: on ? '#16201C' : '#5A6862', pick: () => { if (on) return; hap(8); setF('type', t[0]); } }; });
    const L = LINES.find(x => x.id === c.line) || LINES[0];
    v.lineName = L.name; v.openLines = () => { hap(8); this.setState({ sheet: 'lines' }); };
    v.setName = e => this.edit(n => { n.name = e.target.value; });
    v.proFields = [
      fld('td', 'Doubling time (h)', c.td, 'h', 1, 1),
      fld('dens', adh ? 'Cell density at 100% confluency' : 'Maximum density', c.dens, adh ? 'cells/cm²' : 'cells/mL', 1, 1, '', sci),
      fld('maxP', 'Maximum passages', c.maxP, '', 1, 1, 'How many passages you use this line for before thawing a fresh vial. Cells drift at high passage numbers. The passage number on the Overview turns amber once you reach it.'),
      fld('startP', 'Starting passage', c.startP, '', 1, 0, 'The passage of the vial you started from, e.g. 25 for cells thawed at P25. New passages count up from here.')
    ];
    v.desc = c.desc; v.setDesc = e => this.edit(n => { n.desc = e.target.value; });
    v.descRows = Math.max(2, (c.desc || '').split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 33)), 0));
    v.hasGrowth = !!(c.td > 0 && c.dens > 0); v.noGrowth = !v.hasGrowth;
    v.noGrowthText = !(c.td > 0) ? 'Enter the doubling time to see the growth preview.' : adh ? 'Enter the cell density at 100% confluency to see the growth preview.' : 'Enter the maximum density to see the growth preview.';
    if (v.hasGrowth) {
      const c0 = c.seedPct || 20, tgt = c.tTarget || 90, tS = hoursTo(c0, tgt, c.td), D = Math.max(2, Math.ceil(Math.max(tS || 48, 24) * 1.35 / 24)), Hm = D * 24;
      const X = h => 40 + h / Hm * 270, Y = p => 170 - p * 1.6;
      v.seedPct = c0; v.seedPctPos = (c0 - 1) / 59 * 100;
      v.seedPctLabel = adh ? c0 + '% confluent' : c0 + '% of max (' + sci(c.dens * c0 / 100) + '/mL)';
      v.setSeedPct = e => this.edit(n => { n.seedPct = +e.target.value; });
      v.gridY = [0, 25, 50, 75, 100].map(p => ({ y: Y(p), ty: Y(p) + 3, t: p + '%' }));
      const st = D <= 4 ? 1 : Math.ceil(D / 4);
      v.gridX = Array.from({ length: Math.floor(D / st) + 1 }, (_, k) => ({ x: X(k * st * 24), t: k * st + ' d' }));
      v.curve = Array.from({ length: 61 }, (_, k) => { const h = k / 60 * Hm; return X(h).toFixed(1) + ',' + Y(confAt(c0, c.td, h)).toFixed(1); }).join(' ');
      v.splitY = Y(tgt); v.splitTy = Y(tgt) - 5;
      v.hasSplitX = tS != null; if (tS != null) { v.splitX = X(tS); const right = v.splitX > 250; v.splitTx = right ? v.splitX - 6 : v.splitX + 6; v.splitAnchor = right ? 'end' : 'start'; v.splitLabel = (tS / 24).toFixed(1) + ' d'; }
      v.chartAria = (adh ? 'Confluence' : 'Density') + ' over ' + D + ' days, from ' + c0 + '% to the ' + tgt + '% split point in ' + (tS != null ? dur(tS) : 'more than the chart shows');
      v.growthCaption = (adh ? 'Confluence over time.' : 'Cell density over time, levelling off at the maximum density.') + ' The red line is your split point at ' + tgt + '% (set on the Timer tab)' + (tS != null ? ', about ' + dur(tS) + ' after seeding.' : '.');
    }

    // ---------- seeding ----------
    const sd = c.seed, conc = sd.conc, vol = sd.vol, total = conc && vol ? conc * vol : null, open = s.seedOpen;
    const rows = sd.vessels.map(vv => { const k = calcVessel(c, vv, conc), Ves = k.V, per = vv.mode === 'split' ? (total && vv.val > 0 ? total / vv.val : null) : k.per;
      const cvPer = per != null && conc ? per / conc : null, cv = cvPer != null ? cvPer * k.n : null, tv = k.n * k.vol, med = cv != null ? tv - cv : null;
      const conf = per != null && k.full ? per / k.full * 100 : null;
      let err = '';
      if (vv.mode === 'pct' && !k.full) err = adh ? 'Set the cell density at 100% confluency on the Profile tab first.' : 'Set the maximum density on the Profile tab first.';
      else if (cvPer != null && cvPer > k.vol) err = 'Each ' + Ves.word + ' would need ' + mL(cvPer) + ' of cell suspension, more than its ' + mL(k.vol) + '. Concentrate the cells or seed fewer.';
      return { vv, k, Ves, per, cvPer, cv, tv, med, conf, err }; });
    const used = rows.reduce((a, r) => a + (r.cv || 0), 0), okRows = rows.filter(r => r.cv != null && !r.err);
    const stepDefs = [
      [1, 'Your cells', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0', total ? sci(total) + ' cells in total' : 'Not filled in yet'],
      [2, 'Split into', 'M6 3v5a6 6 0 0 0 12 0V3M12 14v7M9 18l3 3 3-3', rows.map(r => r.Ves.label + ' × ' + r.k.n).join(', ') || 'Nothing yet'],
      [3, 'What to pipette', 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', okRows.length ? okRows.length + (okRows.length === 1 ? ' vessel type' : ' vessel types') : 'Fill in steps 1 and 2']
    ];
    v.steps = stepDefs.map(d => { const op = open === d[0];
      return { no: d[0], title: d[1], icon: d[2], summary: op ? '' : d[3], open: op, rot: op ? 180 : 0, foldAria: (op ? 'Close ' : 'Open ') + d[1], hasNext: op && d[0] < 3, is1: op && d[0] === 1, is2: op && d[0] === 2, is3: op && d[0] === 3,
        bg: d[0] === 3 ? '#E3F2E8' : '#FFFFFF', rule: op ? '2px solid #E1E6E3' : '0',
        toggle: () => { hap(8); this.setState({ seedOpen: op ? 0 : d[0] }); }, next: () => { hap(8); this.setState({ seedOpen: d[0] + 1 }); } }; });
    v.seedFields = [fld('conc', 'Cell concentration (cells/mL)', conc, 'cells/mL', 1, 1, '', sci), fld('vol', 'Volume you have (mL)', vol, 'mL', 0.5, 0.1)];
    v.needCells = !total; v.hasUse = !!total && used > 0;
    if (v.hasUse) { const over = used > vol;
      v.useW = Math.min(100, used / vol * 100); v.useA = mL(used); v.useB = over ? '' : mL(vol - used) + ' left'; v.useBg = over ? '#F5C9CC' : SOFT;
      v.useText = over ? 'You need ' + mL(used) + ' but have ' + mL(vol) + '. Seed fewer vessels or use a lower concentration.' : 'Uses ' + mL(used) + ' of ' + mL(vol) + ' · ' + mL(vol - used) + ' left';
      v.useInk = over ? '#C8323C' : '#3D4944'; v.useFw = over ? 700 : 500; }
    const word = r => r.Ves.word;
    v.vessels = rows.map(r => { const vv = r.vv, md = vv.mode, w = word(r), id = vv.id;
      const hint = { split: 'Each ' + w + ' gets 1/' + (vv.val || 'N') + ' of all the cells you harvested.', perml: 'Cells per mL of medium in each ' + w + '.', perves: 'Cells in each ' + w + '.', percm: 'Cells per cm² of growth area.', pct: 'How full each ' + w + ' is when you seed it, from your 100% density.' }[md];
      const stepV = dir => { const x = vv.val; let nx;
        if (md === 'split') nx = Math.max(1, (x || 1) + dir); else if (md === 'pct') nx = Math.min(100, Math.max(1, (x || 0) + dir * 5)); else nx = x ? r2(dir > 0 ? x * 1.1 : x / 1.1) : 1e5;
        hap(6); this.padWrite('vx:' + id, nx); };
      return { title: r.Ves.label + ' × ' + r.k.n, open: vv.open !== false, rot: vv.open !== false ? 180 : 0, foldAria: (vv.open !== false ? 'Close ' : 'Open ') + r.Ves.label,
        toggle: () => { hap(6); this.edit(n => { const x = n.seed.vessels.find(y => y.id === id); x.open = !(x.open !== false); }); },
        del: () => { hap(12); this.edit(n => { n.seed.vessels = n.seed.vessels.filter(y => y.id !== id); }); this.say(r.Ves.label + ' removed'); }, delAria: 'Remove ' + r.Ves.label,
        vesLabel: r.Ves.label, pickVes: () => { hap(8); this.setState({ sheet: 'ves', sheetFor: id }); },
        n: r.k.n, nAria: r.k.n + ' ' + w + 's. Edit', editN: () => this.openPad('vn:' + id, r.k.n, 'How many ' + w + 's'),
        dec: () => { if (r.k.n <= 1) { hap(20); this.say('At least 1'); return; } hap(6); this.padWrite('vn:' + id, r.k.n - 1); }, inc: () => { hap(6); this.padWrite('vn:' + id, r.k.n + 1); },
        decOp: r.k.n > 1 ? 1 : .35, decAria: 'One fewer ' + w, incAria: 'One more ' + w,
        volLabel: mL(r.k.vol) + ' / ' + w, areaLabel: r.k.area + ' cm² / ' + w, volAria: 'Volume per ' + w + ', ' + mL(r.k.vol) + '. Edit', areaAria: 'Growth area per ' + w + ', ' + r.k.area + ' square centimetres. Edit',
        editVol: () => this.openPad('vv:' + id, r.k.vol, 'Medium per ' + w + ' (mL)'), editArea: () => this.openPad('va:' + id, r.k.area, 'Growth area per ' + w + ' (cm²)'),
        modeTitle: md === 'split' ? 'Final concentration (1:N)' : 'Final concentration', modeLabel: (MODES.find(m => m[0] === md) || MODES[0])[1].replace('vessel', w),
        pickMode: () => { hap(8); this.setState({ sheet: 'mode', sheetFor: id }); },
        valShow: vv.val == null ? 'Tap to enter' : md === 'split' ? '1:' + vv.val : md === 'pct' ? vv.val + '%' : sci(vv.val), valInk: vv.val == null ? '#9AA4A0' : '#16201C',
        valAria: 'Final concentration, ' + (vv.val == null ? 'empty' : vv.val) + '. Edit', editVal: () => this.openPad('vx:' + id, vv.val, md === 'split' ? 'Split 1:N, N =' : md === 'pct' ? '% confluent' : (MODES.find(m => m[0] === md) || MODES[0])[1].replace('vessel', w)),
        valDec: () => stepV(-1), valInc: () => stepV(1), valDecAria: 'Lower', valIncAria: 'Higher',
        hint, hintInk: '#5A6862', hasErr: !!r.err, err: r.err,
        hasOut: r.cv != null && !r.err, cellsVol: mL(r.cv), medVol: mL(r.med), medInk: r.med != null && r.med < 0 ? '#C8323C' : '#16201C',
        line: r.per != null ? sci(r.per) + ' cells/' + w + ' · ' + r.k.n + ' × ' + mL(r.k.vol) + ' = ' + mL(r.tv) : '',
        hasConf: r.conf != null, confW: Math.min(100, r.conf || 0), confBg: r.conf > 100 || r.conf < 5 ? '#D9A12B' : '#3E9B5C', confInk: r.conf > 100 || r.conf < 5 ? '#8A5A00' : '#2C7547',
        confLabel: r.conf == null ? '' : '≈ ' + (r.conf >= 10 ? Math.round(r.conf) : r.conf.toFixed(1)) + '% ' + (adh ? 'confluent' : 'of max density') };
    });
    v.addVessel = () => { hap(10); this.edit(n => { n.seed.vessels.forEach(x => { x.open = false; }); n.seed.vessels.push(mkVessel('t75', 1, 'split', 3)); }); };
    v.pip = okRows.map(r => { const d = !!sd.ticks[r.vv.id], w = word(r);
      return { title: r.Ves.label + ' × ' + r.k.n, done: d, bg: d ? '#F2F2F0' : '#FFFFFF', box: d ? ACC : '#FFFFFF', border: d ? '#8E3219' : '#16201C', op: d ? 1 : 0, strike: d ? 'line-through' : 'none',
        text: r.k.n > 1 ? 'Mix ' + mL(r.cv) + ' cells + ' + mL(r.med) + ' medium (' + mL(r.tv) + ' total). Then add ' + mL(r.k.vol) + ' per ' + w + ' · ' + sci(r.per) + ' cells/' + w + '.'
          : 'Add ' + mL(r.cv) + ' cells + ' + mL(r.med) + ' medium (' + mL(r.tv) + ') · ' + sci(r.per) + ' cells.',
        toggle: () => { hap(d ? 8 : 12); this.edit(n => { n.seed.ticks[r.vv.id] = !d; }); } }; });
    v.hasPip = okRows.length > 0; v.noPip = !okRows.length;
    v.pipTotal = 'Total: ' + mL(okRows.reduce((a, r) => a + r.cv, 0)) + ' of your ' + mL(vol) + ' cell suspension'; v.pipTotalInk = used > (vol || 0) ? '#C8323C' : '#16201C';

    // ---------- timer ----------
    const tm = s.tMode || 'calc', t0 = c.tStart || 30, t1 = c.tTarget || 90;
    v.tmodes = [['calc', 'Calculate'], ['date', 'Pick a date']].map(m => { const on = tm === m[0]; return { label: m[1], on, bg: on ? TINT : 'transparent', line: on ? '#16201C' : 'transparent', ink: on ? '#16201C' : '#5A6862', pick: () => { if (on) return; hap(8); this.setState({ tMode: m[0] }); } }; });
    v.isCalc = tm === 'calc'; v.isDate = tm === 'date';
    v.tStart = t0; v.tTarget = t1; v.tStartPos = t0; v.tSpanPos = Math.max(0, t1 - t0);
    v.setTStart = e => { const x = Math.max(1, Math.min(+e.target.value, t1 - 1)); if (x !== t0) this.edit(n => { n.tStart = x; }); };
    v.setTTarget = e => { const x = Math.min(100, Math.max(+e.target.value, t0 + 1)); if (x !== t1) this.edit(n => { n.tTarget = x; }); };
    v.timerIntro = v.isCalc ? 'Slide Now to how confluent the cells are, and Target to when you want to split. BenchSide counts down to it.' : 'Pick when you want to be reminded to split.';
    v.tdFields = [fld('td', 'Doubling time (Td)', c.td, 'h', 1, 1)];
    const tH = c.td > 0 ? c.td * Math.log2(t1 / t0) : null;
    v.tUntil = tH == null ? 'Enter Td' : dur(tH);
    v.tName = s.tName; v.setTName = e => this.setState({ tName: e.target.value });
    v.remindAt = s.remindAt; v.setRemindAt = e => this.setState({ remindAt: e.target.value });
    const remTs = s.remindAt ? new Date(s.remindAt).getTime() : NaN;
    v.startLabel = v.isCalc ? 'Start splitting timer' : 'Set reminder'; v.startIcon = v.isCalc ? 'M8 5l11 7-11 7z' : 'M6 9a6 6 0 0 1 12 0c0 6 3 8 3 8H3s3-2 3-8zM10 20h4';
    v.startOp = (v.isCalc ? tH != null : remTs > now) ? 1 : .45;
    v.startTimer = () => {
      if (v.isCalc && tH == null) { hap(20); this.say('Enter the doubling time first'); return; }
      if (v.isDate && !(remTs > now)) { hap(20); this.say('Pick a time in the future'); return; }
      const t = v.isCalc ? { id: nid('tm'), kind: 'split', name: s.tName.trim() || 'Splitting timer', start: now, endAt: now + tH * 3.6e6, c0: t0, target: t1 }
        : { id: nid('tm'), kind: 'reminder', name: s.tName.trim() || 'Reminder', start: now, endAt: remTs };
      hap(14); this.edit(n => { n.timers.push(t); }, { tName: '', fresh: t.id });
      if (APP() && APP().notifyAt) { try { APP().notifyAt(t.id, c.name + ': ' + t.name, t.endAt); } catch (er) { /* no notifications */ } }
      this.say(t.kind === 'split' ? 'Splitting timer started' : 'Reminder set'); };
    v.runTimers = c.timers.slice().sort((a, b) => a.endAt - b.endAt).map(t => { const due = now >= t.endAt;
      const cur = t.kind === 'split' && c.td ? Math.min(100, Math.round(t.c0 * Math.pow(2, (now - t.start) / 3.6e6 / c.td))) : null;
      return { name: t.name, left: due ? 'Due now' : durS(t.endAt - now), ink: due ? '#C8323C' : '#16201C', bg: due ? '#F3E3A6' : '#FFFFFF', anim: t.id === s.fresh ? 'rise 320ms cubic-bezier(.2,1,.3,1) backwards' : 'none',
        sub: (due ? 'Time to split · ' : dayWord(t.endAt) + ' at ' + hm(t.endAt)) + (cur != null ? ' · now ≈ ' + cur + '%' : ''),
        icon: t.kind === 'split' ? 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z' : 'M6 9a6 6 0 0 1 12 0c0 6 3 8 3 8H3s3-2 3-8zM10 20h4',
        delIcon: due ? 'M5 12.5l4.5 4.5L19 7' : 'M6 6l12 12M18 6L6 18', delAria: (due ? 'Done with ' : 'Cancel ') + t.name,
        del: () => { const go = () => { hap(14); this.edit(n => { n.timers = n.timers.filter(x => x.id !== t.id); }); if (APP() && APP().notifyAt) { try { APP().notifyAt(t.id, '', 0); } catch (er) { /* none */ } } this.say(due ? 'Done' : 'Timer cancelled'); };
          if (due) go(); else this.ask('Cancel this timer?', '“' + t.name + '” is removed and its reminder cancelled.', 'Remove timer', go); } }; });

    // ---------- passages ----------
    v.hasPassages = pas.length > 0; v.noPassages = !pas.length; v.firstP = 'P' + c.startP;
    v.addPassageLabel = pas.length ? 'Passage' : 'First passage';
    v.addPassage = () => {
      if (!latest) { hap(14); this.edit(n => { n.passages.push(mkPassage(n.startP, todayIso())); }); this.say('P' + c.startP + ' recorded'); return; }
      this.ask('Is this passage complete?', 'Check that the medium, antibiotic, incubation and notes for P' + latest.n + ' are right. They stay saved, and P' + (latest.n + 1) + ' starts as a copy so you only change what is different.', 'Create next passage',
        () => { hap(14); this.edit(n => { n.passages.forEach(p => { p.locked = true; p.editing = false; p.open = false; }); const from = n.passages.find(p => p.id === latest.id); n.passages.push(mkPassage(latest.n + 1, todayIso(), from)); }); this.say('P' + (latest.n + 1) + ' started'); }, false); };
    const anyOpen = pas.some(p => p.open);
    v.foldAllAria = anyOpen ? 'Collapse all passages' : 'Expand all passages'; v.foldAllIcon = anyOpen ? 'M7 4l5 5 5-5M7 20l5-5 5 5' : 'M7 9l5-5 5 5M7 15l5 5 5-5';
    v.foldAll = () => { hap(8); this.edit(n => { n.passages.forEach(p => { p.open = !anyOpen; }); }); };
    const pEdit = (id, f) => this.edit(n => { f(n.passages.find(p => p.id === id)); });
    v.passages = pas.map((p, i) => { const cur = i === 0, canEdit = !p.locked || p.editing;
      return { label: 'P' + p.n, when: dmy(p.date) + (cur ? ' · current' : ''), line: cur ? '#16201C' : '#C4CDC9', bg: cur ? '#FFFFFF' : '#F7F8F7', dot: cur ? ACC : '#FFFFFF',
        open: !!p.open, rot: p.open ? 180 : 0, toggle: () => { hap(6); pEdit(p.id, x => { x.open = !x.open; }); },
        canEdit, readOnly: !canEdit, editingPast: p.locked && p.editing,
        date: p.date, dateText: dmy(p.date), dateAria: 'Seeding date of P' + p.n, setDate: e => { const d = e.target.value; if (d) pEdit(p.id, x => { x.date = d; }); },
        fields: [['medium', 'Culture medium', 'e.g. DMEM + 10% FBS'], ['anti', 'Antibiotic', 'e.g. Pen/Strep'], ['incub', 'Incubation conditions', 'e.g. 37 °C, 5% CO₂']].map(f => ({ label: f[1], ph: f[2], v: p[f[0]], show: p[f[0]] || '—', aria: f[1] + ', P' + p.n,
          set: e => { const val = e.target.value; pEdit(p.id, x => { x[f[0]] = val; }); } })),
        notes: p.notes, notesShow: p.notes || '—', notesAria: 'Notes, P' + p.n, notesRows: Math.max(2, Math.ceil((p.notes || '').length / 33)),
        setNotes: e => { const val = e.target.value; pEdit(p.id, x => { x.notes = val; }); },
        unlock: () => { hap(10); pEdit(p.id, x => { x.editing = true; }); }, lock: () => { hap(14); pEdit(p.id, x => { x.editing = false; }); this.say('P' + p.n + ' saved'); } }; });

    // ---------- sheets on this page ----------
    v.isLinesSheet = sh === 'lines';
    v.lines = LINES.map(Lx => { const on = c.line === Lx.id;
      return { name: Lx.name, sub: Lx.id === 'custom' ? 'Your own values' : (Lx.type === 'adherent' ? 'Adherent' : 'Suspension') + ' · ' + Lx.td + ' h', on, bg: on ? TINT : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9',
        pick: () => { hap(10); this.edit(n => { n.line = Lx.id; if (Lx.id !== 'custom') { n.type = Lx.type; n.td = Lx.td; n.dens = Lx.dens; } }, { sheet: null }); this.say(Lx.id === 'custom' ? 'Custom values' : Lx.name + ' values filled in'); } }; });
    const fv = s.sheetFor ? sd.vessels.find(x => x.id === s.sheetFor) : null;
    v.isVesSheet = sh === 'ves';
    v.vesOpts = VESSELS.map(x => { const on = fv && fv.ves === x[0];
      return { label: x[1], sub: x[0] === 'other' ? 'Set your own' : x[2] + ' cm² · ' + x[3] + ' mL', on, bg: on ? TINT : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9',
        pick: () => { hap(10); this.edit(n => { const y = n.seed.vessels.find(z => z.id === s.sheetFor); if (y) { y.ves = x[0]; y.vol = null; y.area = null; } }, { sheet: null }); } }; });
    v.isModeSheet = sh === 'mode';
    const MSUB = { split: 'Each vessel gets 1/N of all your cells', perml: 'A set density in the medium', perves: 'A set number of cells per vessel', percm: 'A set number per cm² of surface', pct: 'How full it is at seeding' };
    v.modeOpts = MODES.map(m => { const on = fv && fv.mode === m[0];
      return { label: m[1], sub: MSUB[m[0]], on, dot: on ? 1 : 0, bg: on ? TINT : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9',
        pick: () => { hap(10); this.edit(n => { const y = n.seed.vessels.find(z => z.id === s.sheetFor); if (y && y.mode !== m[0]) { y.mode = m[0]; y.val = { split: 4, perml: 2e5, perves: 1e6, percm: 4e4, pct: 20 }[m[0]]; } }, { sheet: null }); } }; });
    return v;
