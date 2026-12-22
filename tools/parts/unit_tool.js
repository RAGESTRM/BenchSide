    const m = s.mode, sh = s.sheet, d = s.data[m] || null, rnd = s.rnd || { mode: 'auto', n: 3 };
    v.isRoundSheet = sh === 'round'; v.isUnitSheet = sh === 'unit'; v.isRotorSheet = sh === 'rotors'; v.isPickSheet = sh === 'rotpick';
    // rounding
    const setRnd = r => { hap(10); this.setState({ rnd: r, sheet: null }); };
    v.rndAuto = rnd.mode === 'auto'; v.autoLine = v.rndAuto ? '#16201C' : '#C4CDC9'; v.autoBg = v.rndAuto ? '#CDD6E4' : '#FFFFFF'; v.pickAuto = () => setRnd({ mode: 'auto', n: 3 });
    const chip = (mode, n) => { const on = rnd.mode === mode && rnd.n === n; return { label: String(n), on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#CDD6E4' : '#FFFFFF', pick: () => setRnd({ mode, n }) }; };
    v.dpChips = [0, 1, 2, 3, 4, 5, 6, 7].map(n => chip('dp', n)); v.sfChips = [1, 2, 3, 4, 5, 6, 7, 8].map(n => chip('sf', n));
    v.rndLabel = rnd.mode === 'auto' ? 'Rounding: auto' : rnd.n + (rnd.mode === 'dp' ? ' dp' : ' sig. fig.'); v.openRound = () => { hap(8); this.setState({ sheet: 'round' }); };
    v.modes = MODES.map(mm => ({ label: mm[1], on: m === mm[0], line: m === mm[0] ? '#16201C' : '#C4CDC9', bg: m === mm[0] ? '#CDD6E4' : '#FFFFFF', pick: () => { hap(8); this.setState({ mode: mm[0] }); } }));
    v.notRpm = m !== 'rpm'; v.isRpm = m === 'rpm';
    Object.assign(v, { unitChips: [], rotGroups: [], rboxes: [] });
    const clear = () => { if (m === 'rpm') this.setState({ rpm: '', rcf: '' }); else { const nd = Object.assign({}, s.data); nd[m] = Object.assign({}, d, { val: '' }); this.setState({ data: nd }); } hap(10); };
    const extra = [{ label: m === 'rpm' ? 'Clear RPM and RCF' : 'Clear the value', icon: IC.reset, go: clear }];
    if (m !== 'rpm') {
      const x = numS(d.val), mw = numS(s.mw), r = convert(m, x, d.from, d.to, mw), fl = ulbl(m, d.from), tl = ulbl(m, d.to);
      v.valShow = d.val === '' ? 'Enter a value' : eqFmt(x, { mode: 'auto' }); v.valInk = d.val === '' ? '#7C8782' : '#16201C'; v.valSz = d.val === '' || v.valShow.length > 14 ? 22 : 30;
      v.valAria = 'Value: ' + (d.val === '' ? 'empty' : d.val) + '. Tap to type';
      const setVal = nv => { const nd = Object.assign({}, s.data); nd[m] = Object.assign({}, d, { val: nv }); this.setState({ data: nd }); };
      v.dec = () => { hap(8); setVal(String(+((x == null ? 0 : x) - 1).toPrecision(12))); }; v.inc = () => { hap(8); setVal(String(+((x == null ? 0 : x) + 1).toPrecision(12))); };
      v.padVal = () => this.openPad('val', d.val, 'Value (' + fl + ')', m === 'temp');
      v.fromLbl = fl; v.toLbl = tl; v.fromAria = 'From unit: ' + fl + '. Tap to change'; v.toAria = 'To unit: ' + tl + '. Tap to change';
      v.pickFrom = () => { hap(8); this.setState({ sheet: 'unit', unitFor: 'from' }); }; v.pickTo = () => { hap(8); this.setState({ sheet: 'unit', unitFor: 'to' }); };
      v.swap = () => { hap(10); const nd = Object.assign({}, s.data); nd[m] = Object.assign({}, d, { from: d.to, to: d.from }); this.setState({ data: nd }); };
      const uf = s.unitFor; v.unitChips = Object.keys(UNITS[m]).map(u => { const on = d && d[uf] === u; return { label: ulbl(m, u), on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#CDD6E4' : '#FFFFFF', pick: () => { hap(8); const nd = Object.assign({}, s.data); nd[m] = Object.assign({}, d, { [uf]: u }); this.setState({ data: nd, sheet: null }); } }; });
      v.needMW = m === 'molar' && ((d.from in MOLAR) !== (d.to in MOLAR)); v.mwShow = mw ? mw + ' g/mol' : 'Tap to enter'; v.mwAria = 'Molar mass: ' + (mw ? mw + ' grams per mole' : 'empty') + '. Tap to type';
      v.padMW = () => this.openPad('mw', s.mw, 'Molar mass (g/mol)');
      v.lookupMW = () => { hap(8); if (APP()) APP().go('lib-ptable'); else this.say('Open Periodic table, then Molar mass'); };
      v.resText = r.ok ? eqFmt(r.val, rnd) : '—'; v.resInk = r.ok ? '#16201C' : '#7C8782'; v.resSz = v.resText.length > 13 ? 28 : 44; v.resHasUnit = r.ok;
      v.hasHint = !r.ok && !!r.note; v.hint = r.note; v.hasErr = !!r.err; v.err = r.err;
      const note = m === 'temp' ? tempFormula(d.from, d.to) : m === 'pct' ? 'Assumes a dilute water-like solution: 1 % w/v = 10 mg/mL = 10 000 ppm.' : (v.needMW && r.ok) ? 'Using a molar mass of ' + mw + ' g/mol.' : '';
      v.hasNote = !!note && r.ok; v.note = note;
      v.copyRes = () => { if (!r.ok) { hap(30); this.say(r.err || r.note || 'Nothing to copy yet'); return; } hap(10); this.clip(v.resText.replace(/×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/, (a, g) => 'e' + g.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, ch => '0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(ch)])) + ' ' + tl, 'Result copied'); };
    } else {
      const mine = s.rotors.find(x => x.id === s.rot), known = ROTORS.find(x => x.id === s.rot), sav = mine || known, custom = !sav, r = custom ? numS(s.customR) : sav.r;
      const pick = id => () => { hap(8); this.setState({ rot: id, sheet: null }); };
      const row = (x, own) => { const on = s.rot === x.id; return { name: x.name, sub: x.sub || '', hasSub: !!x.sub, r: x.r + ' cm', aria: x.name + ', ' + x.r + ' centimetres', on, line: on ? '#16201C' : '#C4CDC9', bg: on ? '#CDD6E4' : '#FFFFFF', pick: pick(x.id), mine: !!own,
        del: () => { hap(14); const was = { rotors: s.rotors, rot: s.rot }; this.setState({ rotors: s.rotors.filter(q => q.id !== x.id), rot: on ? 'custom' : s.rot, customR: on ? String(x.r) : s.customR }); if (APP() && APP().toast) APP().toast('Rotor deleted.', 'Undo', () => this.setState(was)); else this.say('Rotor deleted'); } }; };
      v.rotGroups = (s.rotors.length ? [{ title: 'My rotors', rows: s.rotors.map(x => row(x, true)) }] : []).concat([{ title: 'Common rotors', rows: ROTORS.map(x => row(x)) },
        { title: 'Something else', rows: [{ name: 'Type a radius', sub: '', hasSub: false, r: '', aria: 'Type a radius', on: custom, line: custom ? '#16201C' : '#C4CDC9', bg: custom ? '#CDD6E4' : '#FFFFFF', mine: false, pick: () => { this.setState({ rot: 'custom', sheet: null }); this.openPad('cr', custom ? s.customR : String(r), 'Rotor radius r_max (cm)'); } }] }]);
      v.rotShow = custom ? (r ? 'My own radius' : 'Choose a rotor') : sav.name; v.rotAria = 'Rotor: ' + v.rotShow + '. Tap to choose'; v.openPick = () => { hap(8); this.setState({ sheet: 'rotpick' }); };
      v.rotNote = known ? known.sub + '. Check the radius on your own rotor.' : 'The maximum radius (r_max) is on the rotor or in its manual.';
      v.openRotors = () => { hap(8); this.setState({ sheet: 'rotors', rname: '', rr: custom && r ? String(r) : '' }); };
      v.radShow = r ? r + ' cm' : 'Tap to enter'; v.radAria = 'Rotor radius: ' + (r ? r + ' centimetres' : 'empty') + '. Tap to type';
      v.padRad = () => { if (!custom) this.setState({ rot: 'custom', customR: String(r) }); this.openPad('cr', r == null ? '' : String(r), 'Rotor radius r_max (cm)'); };
      const typed = s.solve === 'rcf' ? numS(s.rpm) : numS(s.rcf); let rpm = null, rcf = null, hint = '';
      if (!(r > 0)) hint = 'Enter the rotor radius'; else if (typed == null) hint = s.solve === 'rcf' ? 'Enter the RPM' : 'Enter the RCF';
      else if (s.solve === 'rcf') { rpm = typed; rcf = rcfOf(r, typed); } else { rcf = typed; rpm = rpmOf(r, typed); }
      const whole = x => rnd.mode === 'auto' && x >= 100 ? Math.round(x) : x; // nobody sets a third of an rpm
      const show = (x, calc) => calc ? (x == null ? '—' : eqFmt(whole(x), rnd)) : (x == null ? 'Tap to type' : eqFmt(x, { mode: 'auto' }));
      const rpmCalc = s.solve === 'rpm', rcfCalc = s.solve === 'rcf';
      const box = (label, key, val, calc, unit) => { const raw = key === 'rpm' ? numS(s.rpm) : numS(s.rcf), shown = calc ? val : (raw == null ? null : raw); return { label, aria: label + (calc ? ' (calculated)' : ' (typed)') + ': ' + (shown == null ? 'empty' : eqFmt(shown, { mode: 'auto' })) + '. Tap to type',
        line: calc ? '#6C8F78' : '#16201C', bg: calc ? '#DDEFE4' : '#FFFFFF', val: show(shown, calc), sz: 28, ink: shown == null ? '#7C8782' : '#16201C', tag: calc ? 'calculated' : 'typed', pad: () => this.openPad(key, calc ? '' : (key === 'rpm' ? s.rpm : s.rcf), label) }; };
      v.rboxes = [box('RPM', 'rpm', rpm, rpmCalc), box('RCF (× g)', 'rcf', rcf, rcfCalc)];
      v.rHint = !!hint; v.rHintText = hint;
      v.copyRpm = () => { if (rpm == null || rcf == null) { hap(30); this.say(hint || 'Nothing to copy yet'); return; } hap(10); this.clip('RPM ' + eqFmt(whole(rpm), rnd) + ' = RCF ' + eqFmt(whole(rcf), rnd) + ' × g (r = ' + r + ' cm)', 'Copied'); };
      v.rname = s.rname; v.setRname = e => this.setState({ rname: e.target.value }); v.rrShow = numS(s.rr) ? numS(s.rr) + ' cm' : 'Tap to enter'; v.rrAria = 'Maximum radius: ' + (numS(s.rr) ? s.rr + ' centimetres' : 'empty') + '. Tap to type';
      v.padRR = () => this.openPad('rr', s.rr, 'Maximum radius r_max (cm)');
      v.saveRotor = () => { const nm = (s.rname || '').trim(), rr = numS(s.rr); if (!nm) { hap(30); this.say('Give the rotor a name'); return; } if (!(rr > 0)) { hap(30); this.say('Enter the maximum radius in cm'); return; }
        hap(14); const id = nid('r'); this.setState({ rotors: s.rotors.concat([{ id, name: nm, r: rr }]), rot: id, rname: '', rr: '', sheet: null }); this.say('Rotor saved'); };
    }
    return extra;
