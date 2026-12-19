  padWrite(key, val) {
    if (key === 'vol') { this.edit(n => { n.vol = val == null ? 0 : val; }, { pad: null }); return; }
    const m = key.match(/^(conc|stock|mw|amt|inVol)(.+)$/);
    if (m) { this.edit(n => { const c = n.comps.find(x => x.id === m[2]); c[m[1]] = val; if (m[1] === 'mw') c.mwName = ''; }, { pad: null }); return; }
    this.setState({ pad: null });
  }
