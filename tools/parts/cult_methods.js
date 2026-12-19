  componentDidMount() {
    // split timers count down every second; one that comes due buzzes and says so once
    this.boardKey = 'culture'; this.fired = {};
    this.iv = setInterval(() => {
      const s = this.state; if (s.screen !== 'count') return;
      const it = s.items.find(i => i.id === s.cur); if (!it || !it.timers.length) return;
      const now = Date.now(), due = it.timers.find(t => t.endAt <= now && !this.fired[t.id]);
      if (due) { this.fired[due.id] = true; hap([400, 120, 400]); this.say(it.name + ': ' + (due.kind === 'split' ? 'time to split' : due.name)); }
      if (s.ctab === 3 || s.ctab === 0 || due) this.setState({ now });
    }, 1000);
  }
  grab(e) { try { const r = e && e.target && e.target.closest && e.target.closest('[data-bs-root]'); if (r) this.rootEl = r; } catch (er) { /* no DOM event */ } }
  toTop(e) { this.grab(e); const r = this.rootEl; setTimeout(() => { try { r.querySelectorAll('main').forEach(m => { m.scrollTop = 0; }); } catch (er) { /* nothing to scroll */ } }, 30); }
  padWrite(key, val) {
    const close = { pad: null };
    if (['td', 'dens', 'maxP', 'startP'].includes(key)) {
      if (val != null && (key === 'maxP' || key === 'startP')) val = Math.max(key === 'startP' ? 0 : 1, Math.round(val));
      if (val != null && val <= 0 && (key === 'td' || key === 'dens')) val = null;
      this.edit(n => { n[key] = val; }, close); return; }
    if (key === 'conc' || key === 'vol') { this.edit(n => { n.seed[key] = val != null && val > 0 ? val : null; }, close); return; }
    const m = key.match(/^(vn|vv|va|vx):(.+)$/);
    if (m) { this.edit(n => { const v = n.seed.vessels.find(x => x.id === m[2]); if (!v) return;
      if (m[1] === 'vn') v.n = Math.max(1, Math.round(val || 1));
      if (m[1] === 'vv') v.vol = val > 0 ? val : null;
      if (m[1] === 'va') v.area = val > 0 ? val : null;
      if (m[1] === 'vx') v.val = val > 0 ? (v.mode === 'split' ? Math.max(1, Math.round(val)) : v.mode === 'pct' ? Math.min(100, val) : val) : null; }, close); return; }
    this.setState(close);
  }
