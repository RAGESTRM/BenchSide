    // ---------- curve page ----------
    v.popScrim = false; v.closePops = () => {};
    v.isOptsSheet = sh === 'opts'; v.isDetSheet = sh === 'details'; v.isFormSheet = sh === 'formula'; v.isImpSheet = sh === 'import';
    v.openTables = () => { hap(8); this.setState({ sheet: null }); if (APP()) APP().go('data'); };
    // new curve
    v.isCreating = sh === 'new';
    const pi = s.newPre == null ? 0 : s.newPre;
    v.pres = PRESETS.map((t, i) => ({ name: t.name, sub: t.sub, on: pi === i, line: pi === i ? '#16201C' : '#C4CDC9', bg: pi === i ? '#E1E8F5' : '#FFFFFF', dot: pi === i ? 1 : 0, pick: () => { hap(8); this.setState({ newPre: i }); } }));
    v.createNew = () => { const t = PRESETS[pi], nm = (s.newName || '').trim() || (t.id === 'blank' ? 'Curve ' + (s.items.length + s.trash.length + 1) : t.name); const b = blank(nm, t); b.example = false; b.folder = s.folder; if (APP()) APP().put(b); hap(14); this.go('count', { items: [b].concat(s.items), cur: b.id, sheet: null, tab: 'curve' }); };
    if (!isCount) { return v; }
    // ---- the fit
    const fit = cfFit(it), ok = !!(fit && fit.ok), q = cfQuality(fit), P = (it.pts || []);
    v.curName = it.name; v.hasErr = !ok; v.errText = ok ? '' : (fit.err || ''); v.hasFit = ok; v.noFit = !ok;
    const tab = s.tab === 'resid' ? 'resid' : 'curve';
    v.modelChips = MODELS.map(m => { const on = it.model === m[0]; return { label: m[1], on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#E1E8F5' : '#FFFFFF', ink: '#16201C',
      pick: () => { hap(8); this.edit(n => { n.model = m[0]; if (m[0] === 'custom' && !(n.customExpr || '').trim()) { n.customExpr = 'a * x + b'; n.customParams = { a: 1, b: 0 }; n.fitted = false; } }, {}); } }; });
    v.tabs = [['curve', 'Curve'], ['resid', 'Residuals']].map(t => ({ label: t[1], on: tab === t[0], line: tab === t[0] ? '#16201C' : '#C4CDC9', bg: tab === t[0] ? '#E1E8F5' : '#FFFFFF', pick: () => { hap(6); this.setState({ tab: t[0] }); } }));
    const ch = cvChart(it, fit, tab, 334, 236);
    v.chW = ch.W; v.chH = ch.H; v.clipX = ch.clip.x; v.clipY = ch.clip.y; v.clipW = ch.clip.w; v.clipH = ch.clip.h;
    v.gridV = ch.gridV; v.gridH = ch.gridH; v.xTicks = ch.xTicks; v.yTicks = ch.yTicks; v.xTitle = ch.xTitle; v.yTitle = ch.yTitle; v.stems = ch.stems; v.dots = ch.dots; v.reads = ch.reads;
    v.hasZero = !!ch.zero; v.zero = ch.zero || { x1: 0, y1: 0, x2: 0, y2: 0 }; v.hasBand = !!ch.band; v.band = ch.band; v.hasCurve = !!ch.curve; v.curve = ch.curve;
    const nOn = P.filter(p => isNum(p.x) && isNum(p.y) && !p.off).length;
    v.chartAria = (tab === 'resid' ? 'Residuals of ' : 'Calibration curve of ') + it.name + (ok ? ', R squared ' + cfNum(fit.r2, 4) : '') + ', ' + nOn + ' points';
    v.hasLegend = tab === 'curve' && (ok || nOn > 0);
    v.legend = tab === 'resid' ? [] : [{ t: 'standards', bg: '#2F55A4', w: 10, h: 10, rad: 5 }, { t: 'fitted curve', bg: '#2F55A4', w: 16, h: 3, rad: 2 }].concat(ch.band ? [{ t: '95% band', bg: '#C3D2EE', w: 16, h: 10, rad: 2 }] : []).concat(ch.reads.length ? [{ t: 'unknowns', bg: '#D07A22', w: 10, h: 10, rad: 5 }] : []);
    // fit panel
    v.eqText = ok ? fit.eq : ''; v.r2Text = ok && fit.r2 != null ? 'R² ' + cfNum(fit.r2, 4) : '';
    v.qLabel = q.label; v.qInk = q.tone === 'good' ? '#2C7547' : q.tone === 'mid' ? '#8A5A00' : q.tone === 'bad' ? '#8A1F28' : '#3D4944'; v.qLine = q.tone === 'good' ? '#3E9B5C' : q.tone === 'mid' ? '#C99A1E' : q.tone === 'bad' ? '#C8323C' : '#C4CDC9';
    v.qNote = q.note; v.hasQNote = !!q.note;
    const warns = [];
    if (ok) {
      if (ch.hidden > 0) warns.push(ch.hidden + (ch.hidden === 1 ? ' point has' : ' points have') + ' a value of 0 or less and cannot be drawn on a log axis.');
      if (fit.conv === false) warns.push('The fit may not have settled. Check that the curve follows your points.');
      const off = fit.all.length - fit.valid.length; if (off > 0) warns.push(off + (off === 1 ? ' standard is' : ' standards are') + ' left out of the fit.');
      if (it.model === 'hill') { const ys = fit.valid.map(p => p.y), rg = Math.max.apply(null, ys) - Math.min.apply(null, ys); if ((fit.hi - fit.lo) > 1.4 * rg) warns.push('The plateaus of the S-curve sit well beyond your data, so signals near the ends are uncertain. Add standards near the top and bottom.'); }
      if (it.model === 'linear' && !fit.tooFew && fit.r2 != null && fit.r2 < 0.98) warns.push('R² is below 0.98. Check the Residuals view; another curve may fit better.');
    }
    v.warns = warns.map(t => ({ t }));
    // standards
    v.xHead = it.xLabel || 'x (known)'; v.yHead = it.yLabel || 'y (signal)';
    const showN = x => isNum(x) ? String(+(+x).toPrecision(8)) : '—';
    v.rows = P.map((p, i) => ({ n: i + 1, x: showN(p.x), y: showN(p.y), bg: p.off ? '#F0F2F1' : '#FFFFFF', ink: p.off ? '#7C8782' : '#16201C',
      xAria: 'Standard ' + (i + 1) + ' x: ' + showN(p.x) + '. Tap to change', yAria: 'Standard ' + (i + 1) + ' y: ' + showN(p.y) + '. Tap to change',
      use: !p.off, useBg: p.off ? '#FFFFFF' : '#2F55A4', tick: p.off ? 0 : 1, useAria: p.off ? 'Standard ' + (i + 1) + ' is left out. Tap to use it' : 'Standard ' + (i + 1) + ' is used. Tap to leave it out',
      toggle: () => { hap(8); this.edit(n => { n.pts[i].off = !n.pts[i].off; }, {}); },
      delAria: 'Remove standard ' + (i + 1), del: () => { hap(10); this.edit(n => { n.pts.splice(i, 1); }, {}); },
      padX: () => this.openPad('px:' + i, p.x, (it.xLabel || 'x') + ', standard ' + (i + 1)), padY: () => this.openPad('py:' + i, p.y, (it.yLabel || 'y') + ', standard ' + (i + 1)) }));
    v.addPoint = () => { hap(8); this.edit(n => { n.pts.push({ x: null, y: null }); }, {}); };
    // unknowns
    v.samples = (it.samples || []).map(sm => { const r = cvSample(it, fit, sm), yx = sm.dir !== 'xy', val = numOrNull(sm.val), dilv = numOrNull(sm.dil) || 1;
      const setDir = d => () => { hap(8); this.edit(n => { const t = n.samples.find(z => z.id === sm.id); if (t) { t.dir = d; t.val = null; } }, {}); };
      return { name: sm.name || '', rename: e => this.edit(n => { const t = n.samples.find(z => z.id === sm.id); if (t) t.name = e.target.value; }, {}),
        delAria: 'Remove ' + (sm.name || 'unknown'), del: () => { hap(10); this.edit(n => { n.samples = n.samples.filter(z => z.id !== sm.id); }, {}); },
        dirs: [['yx', 'Signal → amount'], ['xy', 'Amount → signal']].map(d => ({ label: d[1], on: (sm.dir || 'yx') === d[0], line: (sm.dir || 'yx') === d[0] ? '#16201C' : '#C4CDC9', bg: (sm.dir || 'yx') === d[0] ? '#E1E8F5' : '#FFFFFF', pick: setDir(d[0]) })),
        val: val == null ? (yx ? 'Type the signal' : 'Type the amount') : String(+val.toPrecision(8)), valInk: val == null ? '#7C8782' : '#16201C', valAria: (yx ? 'Signal' : 'Amount') + ' of ' + (sm.name || 'unknown') + '. Tap to change',
        padVal: () => this.openPad('sv:' + sm.id, sm.val, (yx ? 'Signal' : 'Amount') + ' of ' + (sm.name || 'unknown')),
        showDil: yx, dil: String(+dilv.toPrecision(6)), dilAria: 'Dilution factor ' + dilv + '. Tap to change', padDil: () => this.openPad('sd:' + sm.id, dilv, 'Dilution factor (times the sample was diluted)'),
        res: r.ok ? r.text + (it.xLabel && yx ? '' : '') : '—', bigSz: r.ok && r.text.length > 10 ? 22 : 28,
        resSub: r.ok ? (yx ? (it.xLabel || 'amount') : (it.yLabel || 'signal')) + (r.sub ? ' · ' + r.sub : '') : r.sub, hasWarn: !!r.warn, warn: r.warn }; });
    v.addSample = () => { hap(8); this.edit(n => { n.samples.push({ id: nid('s'), name: 'Sample ' + (n.samples.length + 1), dir: 'yx', val: null, dil: 1 }); }, {}); };
    // custom formula
    v.isCustom = it.model === 'custom'; v.fmShow = (it.customExpr || '').trim() ? 'y = ' + it.customExpr : 'Tap to write a formula';
    v.openFormula = () => { hap(8); this.setState({ sheet: 'formula', fmTxt: it.customExpr || '' }); };
    const cc = cfCompile(it.customExpr), pnames = cc.error ? [] : cc.params, cpv = it.customParams || {};
    const seOf = nm => { const pl = ok && fit.paramList ? fit.paramList.find(z => z.name === nm) : null; return pl && pl.se != null && it.fitted ? '± ' + sg(pl.se, it) : ''; };
    v.cparams = pnames.map(nm => ({ name: nm, val: sg(cpv[nm] != null ? cpv[nm] : 1, it), se: seOf(nm), aria: nm + ': ' + sg(cpv[nm] != null ? cpv[nm] : 1, it) + '. Tap to change', pad: () => this.openPad('cp:' + nm, cpv[nm] != null ? cpv[nm] : 1, nm + (it.fitted ? ' (fitted value)' : ' (starting value)')) }));
    v.hasCparams = pnames.length > 0;
    v.fitBtn = it.fitted ? 'Fit again' : 'Fit parameters';
    v.fitNote = it.fitted ? 'Fitted by least squares. The ± is one standard error.' : 'These are starting values, not a fit. Tap Fit parameters to find the best ones.'; v.fitNoteInk = it.fitted ? '#2C7547' : '#8A4E0E';
    v.fitParams = () => { const r = cfAutoFit(it); if (!r.ok) { hap(30); this.say(r.err); return; } hap(14); this.edit(n => { n.customParams = r.params; n.fitted = true; }, {}); this.say(r.conv === false ? 'Fitted, but it may not have settled' : 'Parameters fitted'); };
    // actions
    const slug = (it.name || 'curve').replace(/[^A-Za-z0-9._-]+/g, '_');
    v.shareSummary = () => { hap(10); const t = cvSummary(it, fit); if (APP() && APP().shareText) APP().shareText(it.name, t); else { try { navigator.clipboard.writeText(t); } catch (e) {} this.say('Summary copied'); } };
    v.saveImage = () => { hap(10); const c = cvChart(it, fit, 'curve', 360, 260), svg = cvSvgString(c, it.name), img = new Image();
      img.onload = () => { try { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 520; const g = cv.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 720, 520); g.drawImage(img, 0, 0, 720, 520);
        const b64 = cv.toDataURL('image/png').split(',')[1]; if (APP() && APP().saveFile) APP().saveFile(slug + '.png', b64, 'image/png', true); else this.say('Saving is not available here'); } catch (e) { this.say('Could not make the image'); } };
      img.onerror = () => this.say('Could not make the image'); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); };
    v.notes = it.notes || ''; v.setNotes = e => this.edit(n => { n.notes = e.target.value; }, {});
    v.openDetails = () => { hap(8); this.setState({ sheet: 'details' }); }; v.openOpts = () => { hap(8); this.setState({ sheet: 'opts' }); };
    // ---- options sheet
    const sw = (label, sub, on, f) => ({ label, sub, on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#E1E8F5' : '#FFFFFF', trk: on ? '#2F55A4' : '#FFFFFF', knob: on ? 20 : 2, toggle: () => { hap(8); this.edit(f, {}); } });
    v.optSwitches = [];
    if (it.model === 'linear') { v.optSwitches.push(sw('Line through zero', 'Forces y = 0 at x = 0. R² is then measured against the mean of y.', !!it.forceOrigin, n => { n.forceOrigin = !n.forceOrigin; }));
      v.optSwitches.push(sw('95% band', 'Shades the confidence band of the line (not on log axes).', it.ci !== false, n => { n.ci = n.ci === false; })); }
    v.optSwitches.push(sw('Log x axis', 'Points with x of 0 or less cannot be drawn.', !!it.logX, n => { n.logX = !n.logX; }));
    v.optSwitches.push(sw('Log y axis', 'Points with y of 0 or less cannot be drawn.', !!it.logY, n => { n.logY = !n.logY; }));
    v.sigChips = [3, 4, 5, 6].map(k => { const on = (it.sig || 4) === k; return { label: String(k), on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#E1E8F5' : '#FFFFFF', pick: () => { hap(6); this.edit(n => { n.sig = k; }, {}); } }; });
    v.xLab = it.xLabel || ''; v.yLab = it.yLabel || ''; v.setXLab = e => this.edit(n => { n.xLabel = e.target.value; }, {}); v.setYLab = e => this.edit(n => { n.yLabel = e.target.value; }, {});
    // ---- details sheet
    const dr = [];
    if (ok) {
      (fit.paramList || []).forEach(p => dr.push([p.name, sg(p.val, it) + (p.se != null ? ' ± ' + sg(p.se, it) : '')]));
      dr.push(['Points used', String(fit.valid.length)], ['Fitted values', String(fit.p)]);
      dr.push(['R²', fit.r2 == null ? '—' : cfNum(fit.r2, 5)], ['Adjusted R²', fit.adjR2 == null ? 'needs more points' : cfNum(fit.adjR2, 5)], ['Typical error (RMSE)', sg(fit.rmse, it)], ['Mean absolute error', sg(fit.mae, it)], ['Sum of squared errors', sg(fit.sse, it)]);
    }
    v.detRows = dr.map((r, i) => ({ k: r[0], v: r[1], bg: i % 2 ? '#F7F8F7' : '#FFFFFF', bt: i ? '1px solid #E3E8E5' : '0' }));
    v.detNote = (MODEL_NOTE[it.model] || '') + ' ± is one standard error of the fitted value, from the points you gave. It is shown when there are more points than fitted values.' + (it.model === 'linear' && it.forceOrigin ? ' With the line through zero, R² is measured against the mean of y, so it is lower than the figure a spreadsheet shows.' : '');
    // ---- formula sheet
    const fm = s.fmTxt == null ? (it.customExpr || '') : s.fmTxt, fc = cfCompile(fm);
    v.fmTxt = fm; v.setFm = e => this.setState({ fmTxt: e.target.value });
    v.fmChips = FUNC_CHIPS.map(c => ({ label: c, aria: 'Add ' + c, add: () => { hap(5); this.setState({ fmTxt: fm + c }); } }));
    v.fmBack = () => { hap(5); this.setState({ fmTxt: fm.slice(0, -1) }); };
    v.fmOk = fc.error ? .45 : 1; v.fmInk = fc.error ? '#8A1F28' : '#2C7547';
    v.fmMsg = fc.error ? fc.error : (fc.params.length ? 'Parameters to fit: ' + fc.params.join(', ') : 'No parameters. The curve is plotted as written.');
    v.saveFm = () => { if (fc.error) { hap(30); this.say(fc.error); return; } hap(10); this.edit(n => { const old = n.customParams || {}, np = {}; fc.params.forEach(nm => { np[nm] = old[nm] != null ? old[nm] : 1; }); n.customExpr = fm.trim(); n.customParams = np; n.fitted = false; }, { sheet: null }); };
    // ---- import from a table
    const tables = APP() ? APP().list('dataset') : [], ds = s.impDs ? tables.find(t => t.id === s.impDs) : null;
    v.impNone = !tables.length; v.impPick = tables.length > 0 && !ds; v.impCols = !!ds;
    v.openImport = () => { hap(8); this.setState({ sheet: 'import', impDs: null, impX: -1, impY: [] }); };
    v.impTables = tables.map(t => ({ name: t.name || 'Table', sub: (t.rows || []).length + ' rows · ' + (t.columns || []).slice(0, 4).join(', '), pick: () => { hap(8); this.setState({ impDs: t.id, impX: 0, impY: (t.columns || []).length > 1 ? [1] : [] }); } }));
    if (ds) {
      const cols = ds.columns || [], iy = s.impY || [], ix = s.impX == null ? 0 : s.impX;
      v.impName = ds.name || 'Table';
      v.impXs = cols.map((c, i) => ({ label: c, on: ix === i, line: ix === i ? '#16201C' : '#C4CDC9', bg: ix === i ? '#E1E8F5' : '#FFFFFF', pick: () => { hap(6); this.setState({ impX: i, impY: iy.filter(k => k !== i) }); } }));
      v.impYs = cols.map((c, i) => i === ix ? null : { label: c, on: iy.includes(i), line: iy.includes(i) ? '#16201C' : '#C4CDC9', bg: iy.includes(i) ? '#E1E8F5' : '#FFFFFF', pick: () => { hap(6); this.setState({ impY: iy.includes(i) ? iy.filter(k => k !== i) : iy.concat([i]) }); } }).filter(Boolean);
      const mk = () => { const out = []; (ds.rows || []).forEach(r => { const x = numOrNull(r[ix]), ys = iy.map(k => numOrNull(r[k])).filter(a => a != null); if (x != null && ys.length) out.push({ x, y: +(ys.reduce((a, b) => a + b, 0) / ys.length).toPrecision(10) }); }); return out; };
      const got = mk(); v.impOk = got.length >= 2 && iy.length ? 1 : .45;
      v.impMsg = !iy.length ? 'Pick at least one Y column.' : got.length < 2 ? 'Fewer than 2 rows have numbers in these columns.' : got.length + ' rows will become standards' + (iy.length > 1 ? ' (each Y is the mean of ' + iy.length + ' columns)' : '') + '. Your current standards are replaced.';
      v.impUse = () => { if (got.length < 2 || !iy.length) { hap(30); return; } hap(14); this.edit(n => { n.pts = got.map(g => ({ x: g.x, y: g.y })); if (!n.xLabel) n.xLabel = cols[ix]; if (!n.yLabel) n.yLabel = iy.length === 1 ? cols[iy[0]] : 'Mean of ' + iy.map(k => cols[k]).join(', '); }, { sheet: null }); this.say(got.length + ' standards loaded'); };
    }
    return v;
