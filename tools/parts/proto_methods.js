  componentDidMount() {
    this.boardKey = 'protocols'; this.wv = setInterval(() => this.syncWheels(), 110);
    // one ticker for the run screen: redraws running clocks and catches timers that just finished
    this.iv = setInterval(() => {
      const s = this.state; if (s.screen !== 'count' || s.pmode !== 'run') return;
      const now = Date.now(), cl = s.clocks, fin = []; let any = false;
      Object.keys(cl).forEach(k => { const c = cl[k]; if (!c.run) return; any = true; if (c.ms && c.acc + now - c.t0 >= c.ms) fin.push(k); });
      if (fin.length) { const n = Object.assign({}, cl); fin.forEach(k => { n[k] = Object.assign({}, n[k], { run: false, acc: n[k].ms, t0: 0 }); });
        hap(400); this.setState({ clocks: n }); this.say((cl[fin[0]].label || 'Timer') + ' is done'); }
      else if (any) this.setState({ tick: now });
    }, 250);
  }
  // the runtime reuses one <main> between screens, so its scroll position would carry over: send it back to the top
  grab(e) { try { const r = e && e.target && e.target.closest && e.target.closest('[data-bs-root]'); if (r) this.rootEl = r; } catch (er) { /* no DOM event */ } }
  toTop(e) { this.grab(e); const r = this.rootEl; setTimeout(() => { try { r.querySelectorAll('main').forEach(mm => { mm.scrollTop = 0; }); } catch (er) { /* nothing to scroll */ } }, 30); }
  leaveMode() {
    const s = this.state, pm = s.pmode || 'edit';
    if (pm === 'reorder') { const out = () => { this.setState({ pmode: 'edit', ord: null, ordDirty: false, gen: s.gen + 1, dir: -1 }); this.toTop(); };
      if (s.ordDirty) this.ask('Discard the new order?', 'Your steps stay in the order they were.', 'Discard', out); else out(); return true; }
    if (pm === 'run') { this.ask('Leave this run?', 'Running timers stop. Your ticks and table entries stay.', 'Leave run', () => { this.setState({ pmode: 'edit', clocks: {}, gen: s.gen + 1, dir: -1 }); this.toTop(); }, false); return true; }
    if (pm === 'done') { this.setState({ pmode: 'edit', gen: s.gen + 1, dir: -1 }); this.toTop(); return true; }
    return false;
  }
