  /* Gemini bottle engine (22 Dec): layers are level bands, solvent at the bottom, first component on top.
     Heights are shares of the final volume, so a half-made recipe shows a half-full bottle. With no volume yet the
     bottle is split evenly. Bands glide to new heights and the top surface ripples once on every change.
     Shake to mix: the layers blend into one colour, a swirl crosses the liquid and the bottle shakes. A firm
     shake of the phone (three sharp jolts inside 0.7 s) does the same; gentle rocking and walking do not. */
  blStack(it, comps, calcs, finalML, liquidML, solventML, even) {
    const TOP = 114, BOT = 269, MH = BOT - TOP, out = []; let y = BOT;
    const nm = (c, i) => c.name || 'Component ' + (i + 1);
    const push = (id, label, col, h, txt) => { out.push({ id, label, col, tb: y, tt: y - h, txt }); y -= h; };
    const solvName = it.solvent || 'Solvent';
    if (even || !(finalML > 0 || liquidML > 0)) {
      const n = comps.length, sh = MH * (n >= 2 ? 0.22 : 0.5), ch = (MH - sh) / Math.max(1, n);
      push('solv', solvName, n >= 2 ? '#F3F6F9' : SOLVENT_COL, sh, '');
      for (let i = n - 1; i >= 0; i--) push(comps[i].id, nm(comps[i], i), COLS[comps[i].col % COLS.length][0], ch, '');
    } else {
      const den = Math.max(finalML, liquidML, 1e-9);
      push('solv', solvName, SOLVENT_COL, Math.max(0, solventML) / den * MH, solventML >= 0 ? fmtVol(solventML, 2) : '');
      for (let i = comps.length - 1; i >= 0; i--) push(comps[i].id, nm(comps[i], i), COLS[comps[i].col % COLS.length][0], calcs[i].err ? 0 : calcs[i].vol / den * MH, calcs[i].out);
    }
    return out;
  }
  blRgb(h) { const n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  blMixHex(stack) {
    let r = 0, g = 0, b = 0, w = 0;
    stack.forEach(l => { const k = Math.max(0, l.tb - l.tt); if (k <= 0.1) return; const c = this.blRgb(l.col); r += c[0] * k; g += c[1] * k; b += c[2] * k; w += k; });
    return w ? [r / w, g / w, b / w] : [185, 226, 242];
  }
  blReduced() { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  blKick() {
    const B = this.bl; if (!B || B.raf) return;
    if (this.blReduced()) { B.layers.forEach(l => { l.cb = l.tb; l.ct = l.tt; }); B.amp = 0; B.mix = B.mixT; B.swirl = 0; return; }
    B.last = performance.now();
    const step = now => {
      B.raf = 0; if (this.bl !== B || (this.__host && this.__host.dead)) return;
      const dt = Math.min(0.05, (now - B.last) / 1000); B.last = now;
      const k = 1 - Math.exp(-9.2 * dt); let moving = false;
      B.layers.forEach(l => {
        l.cb += (l.tb - l.cb) * k; l.ct += (l.tt - l.ct) * k;
        if (Math.abs(l.tb - l.cb) > 0.05 || Math.abs(l.tt - l.ct) > 0.05) moving = true; else { l.cb = l.tb; l.ct = l.tt; }
      });
      B.mix += (B.mixT - B.mix) * (1 - Math.exp(-3.4 * dt)); if (Math.abs(B.mixT - B.mix) < 0.002) B.mix = B.mixT; else moving = true;
      B.swirl *= Math.pow(0.18, dt); if (B.swirl < 0.02) B.swirl = 0;
      B.ph += dt * 7.5; B.amp *= Math.pow(0.08, dt); if (B.amp < 0.04) B.amp = 0;
      if (this.__host) this.__host.schedule();
      if (moving || B.amp > 0 || B.swirl > 0) B.raf = requestAnimationFrame(step);
    };
    B.raf = requestAnimationFrame(step);
  }
  blBands(it, comps, calcs, finalML, liquidML, solventML) {
    const target = this.blStack(it, comps, calcs, finalML, liquidML, solventML, false).filter(l => isFinite(l.tb) && isFinite(l.tt)); // amounts too big to draw are left out of the picture
    const sig = JSON.stringify(target.map(l => [l.id, Math.round(l.tb * 10), Math.round(l.tt * 10)]));
    let B = this.bl;
    if (!B || B.id !== it.id) {
      if (B && B.raf) cancelAnimationFrame(B.raf);
      const em = new Map(this.blStack(it, comps, calcs, finalML, liquidML, solventML, true).map(l => [l.id, l]));
      B = this.bl = { id: it.id, amp: 1.8, ph: 0, sig, raf: 0, mix: it.mixed ? 1 : 0, mixT: it.mixed ? 1 : 0, swirl: 0, layers: target.map(t => { const e = em.get(t.id); return Object.assign({}, t, { cb: e ? e.tb : t.tb, ct: e ? e.tt : t.tb }); }) };
      this.blKick();
    } else {
      const prev = new Map(B.layers.map(l => [l.id, l]));
      B.layers = target.map(t => { const p = prev.get(t.id); return Object.assign({}, t, p ? { cb: p.cb, ct: p.ct } : { cb: t.tb, ct: t.tb }); });
      if (sig !== B.sig) { B.sig = sig; B.amp = Math.max(B.amp, 1.4); this.blKick(); }
      const want = it.mixed ? 1 : 0; if (B.mixT !== want) { B.mixT = want; this.blKick(); }
    }
    B.mixRgb = this.blMixHex(target);
    let topIdx = -1, botY = 269;
    for (let i = B.layers.length - 1; i >= 0; i--) if (B.layers[i].cb - B.layers[i].ct > 0.5) { topIdx = i; break; }
    const f = n => n.toFixed(2), r1 = Math.sin(B.ph) * B.amp, out = [], dop = Math.max(0, 1 - B.mix * 1.25);
    const shown = (c) => { const a = this.blRgb(c), m = B.mixRgb, t = B.mix; return 'rgb(' + Math.round(a[0] + (m[0] - a[0]) * t) + ',' + Math.round(a[1] + (m[1] - a[1]) * t) + ',' + Math.round(a[2] + (m[2] - a[2]) * t) + ')'; };
    B.layers.forEach((l, idx) => {
      const h = l.cb - l.ct; if (h < 0.4) return;
      const yT = l.ct, yB = l.cb, isTop = idx === topIdx;
      const edge = 'M 40,' + f(yT - 2.2 + r1 * 0.5) + ' Q 47,' + f(yT + 0.5) + ' 62,' + f(yT + 0.5 - r1 * 0.4) + ' Q 110,' + f(yT + 0.5 + r1) + ' 158,' + f(yT + 0.5 - r1 * 0.4) + ' Q 173,' + f(yT + 0.5) + ' 180,' + f(yT - 2.2 + r1 * 0.5);
      const fs = h < 12 ? 7.2 : h < 18 ? 9.5 : 11.8, nmL = l.label.length > 16 ? l.label.slice(0, 15) + '…' : l.label;
      const tip = B.mix > 0.65 ? 'Mixed: ' + (it.name || 'recipe') : l.label + (l.txt ? ' · ' + l.txt : '');
      out.push({ isTop, flat: !isTop, y: f(yT), h: f(h + 0.6), d: isTop ? edge + ' L 180,' + f(yB) + ' L 40,' + f(yB) + ' Z' : '', edge: isTop ? edge : '',
        col: shown(l.col), dop: f(0.42 * dop), showLabel: h >= 7.5 && dop > 0.05, ty: f((yT + yB) / 2 + fs * 0.34), fs, lop: f((h < 8.5 ? 0.85 : 1) * dop), name: nmL,
        tap: () => { hap(6); this.say(tip); } });
    });
    return out;
  }
  /* values the figure and the Shake row bind to */
  blExtras(it) {
    const B = this.bl, v = {}, s = this.state, nTop = B.layers.filter(l => l.cb - l.ct > 0.5);
    const top = nTop.length ? nTop[nTop.length - 1].ct : 200, bot = nTop.length ? nTop[0].cb : 269, mid = (top + bot) / 2, name = it.name || 'Mixed';
    v.mixShow = B.mix > 0.35 && nTop.length > 0; v.mixOp = Math.min(1, (B.mix - 0.35) / 0.5).toFixed(3);
    v.mixY1 = (mid - 3).toFixed(1); v.mixY2 = (mid + 11).toFixed(1); v.mixTitle = name.length > 16 ? name.slice(0, 15) + '…' : name;
    const sw = B.swirl > 0.03, dy = Math.sin(B.ph * 1.1) * 14, sx = Math.cos(B.ph * 0.9) * 12;
    v.swirlOn = sw; v.swirlOp = (B.swirl * 0.62).toFixed(2);
    v.sw1 = 'M ' + (58 + sx).toFixed(1) + ',' + (178 + dy).toFixed(1) + ' Q 110,' + (145 - dy).toFixed(1) + ' ' + (162 - sx).toFixed(1) + ',' + (186 + dy * 0.5).toFixed(1);
    v.sw2 = 'M ' + (64 - sx).toFixed(1) + ',' + (212 - dy * 0.6).toFixed(1) + ' Q 112,' + (238 + dy * 0.7).toFixed(1) + ' ' + (158 + sx).toFixed(1) + ',' + (205 - dy).toFixed(1);
    v.shakeCls = s.shakeN ? (s.shakeN % 2 ? 'shkA' : 'shkB') : '';
    v.shakeLabel = it.mixed ? 'Mixed · Shake again' : 'Shake to mix';
    v.shakeBg = it.mixed ? '#DFF6E4' : '#EFE8F6';
    v.shakeAria = (it.mixed ? 'Mixed. Shake again' : 'Shake to mix') + '. You can also shake your phone firmly.';
    v.pips = [0, 1, 2].map(i => ({ bg: i < (s.pips || 0) ? '#7F5EC9' : '#C7C7D2', sc: i < (s.pips || 0) ? 1.25 : 1 }));
    v.canUnmix = !!it.mixed; v.needMotion = !!this.motionAsk;
    v.doShake = () => this.doMix();
    v.doUnmix = () => { hap(8); this.edit(n => { n.mixed = false; }); this.bl.amp = Math.max(this.bl.amp, 1.8); this.say('Separated layers'); };
    v.enableMotion = () => this.askMotion();
    return v;
  }
  doMix() {
    const it = this.item(), B = this.bl; if (!it || !B) return;
    if (!it.mixed) this.edit(n => { n.mixed = true; });
    B.mixT = 1; B.swirl = 1; B.amp = Math.max(B.amp, 4); this.blKick();
    try { if (navigator.vibrate) navigator.vibrate([25, 35, 25]); } catch (e) {}
    this.setState({ shakeN: (this.state.shakeN || 0) + 1 });
    this.say('Mixed thoroughly!');
  }
  /* phone shake: three sharp jolts inside 0.7 s, linear acceleration above 15.5 m/s² (gravity removed) */
  onMotion(e) {
    const s = this.state; if (s.screen !== 'count' || s.sheet || s.pad || !this.item()) return;
    let ax, ay, az; const a = e.acceleration, g = e.accelerationIncludingGravity, G = this.grav || (this.grav = { x: 0, y: 0, z: 0 });
    if (a && (a.x != null || a.y != null || a.z != null)) { ax = a.x || 0; ay = a.y || 0; az = a.z || 0; }
    else if (g) { G.x = 0.8 * G.x + 0.2 * (g.x || 0); G.y = 0.8 * G.y + 0.2 * (g.y || 0); G.z = 0.8 * G.z + 0.2 * (g.z || 0); ax = (g.x || 0) - G.x; ay = (g.y || 0) - G.y; az = (g.z || 0) - G.z; }
    else return;
    const mag = Math.hypot(ax, ay, az), now = performance.now(), M = this.mot || (this.mot = { peaks: [], last: 0, fired: 0 });
    if (mag > 15.5 && now - M.last > 115 && now - M.fired > 1300) {
      M.last = now; M.peaks = M.peaks.filter(t => now - t <= 700); M.peaks.push(now);
      this.setState({ pips: M.peaks.length }); clearTimeout(this.pipT); this.pipT = setTimeout(() => this.setState({ pips: 0 }), 800);
      if (M.peaks.length >= 3) { M.peaks = []; M.fired = now; this.setState({ pips: 3 }); this.doMix(); }
    }
  }
  askMotion() {
    const D = window.DeviceMotionEvent; if (!D || typeof D.requestPermission !== 'function') return;
    D.requestPermission().then(r => { if (r === 'granted') { this.motionAsk = false; this.say('Shake sensor on'); } else this.say('Motion permission denied'); this.setState({}); }).catch(() => this.say('Could not turn on the shake sensor'));
  }
  componentDidMount() {
    this.motionFn = e => this.onMotion(e);
    try {
      const D = window.DeviceMotionEvent; if (!D) return;
      if (typeof D.requestPermission === 'function') { this.motionAsk = true; this.setState({}); }
      window.addEventListener('devicemotion', this.motionFn);
    } catch (e) {}
  }
