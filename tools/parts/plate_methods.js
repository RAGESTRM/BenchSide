  componentDidMount() { this.boardKey = 'plates'; }
  grab(e) { try { const r = e && e.target && e.target.closest && e.target.closest('[data-bs-root]'); if (r) this.rootEl = r; } catch (er) { /* no DOM event */ } }
  padWrite(key, val) {
    const close = { pad: null }, s = this.state;
    if (key === 'alStart') { this.setState(Object.assign({ alStart: val > 0 ? val : s.alStart }, close)); return; }
    if (key === 'alFold') { this.setState(Object.assign({ alFold: val > 1 ? val : s.alFold }, close)); return; }
    const m = key.match(/^amt:(\d+)$/);
    if (m) { const i = +m[1], it = this.item(), pi = Math.min(s.pl || 0, it.plates.length - 1), W = it.plates[pi].wells, sel = s.wsel || [], first = W[sel[0]];
      if (!first || !first.comps || !first.comps[i]) { this.setState(close); return; }
      const list = JSON.parse(JSON.stringify(first.comps)); list[i].amt = val != null && val >= 0 ? val : null;
      this.edit(n => { const p = n.plates[pi]; sel.forEach(id => { const w = p.wells[id] || (p.wells[id] = { t: '', d: '', col: null, comps: [] }); w.comps = list.map(k => Object.assign({}, k)); }); }, close); return; }
    this.setState(close);
  }
