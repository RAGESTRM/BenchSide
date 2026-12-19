  padWrite(key, val) {
    const s = this.state;
    if (key === 'rx' || key === 'ov' || key === 'rxVol') { this.edit(n => { n[key] = val == null ? 0 : val; }, { pad: null }); return; }
    if (key.startsWith('per')) { const id = key.slice(3); this.edit(n => { n.rows.find(r => r.id === id).per = val; }, { pad: null }); return; }
    if (key.startsWith('stock')) { const id = key.slice(5); this.edit(n => { n.rows.find(r => r.id === id).stock = val; }, { pad: null }); return; }
    this.setState({ pad: null });
  }
