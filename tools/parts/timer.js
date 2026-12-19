const hap = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
const APP = () => (typeof window !== 'undefined' && window.BSApp) || null;
const NAV = [['Home','M3.5 11L12 4l8.5 7M5.5 9.5V20h13V9.5'],['Protocols','M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6'],['Tools','M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],['Timer','M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'],['Settings','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1']];
const IC = { guide: 'M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z', reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', pen: 'M4 20h4L19 9l-4-4L4 16z', dup: 'M8 8h12v12H8zM4 16V4h12' };
// [name, card tint, liquid]
const TCOL = [['Mint','#D3ECDB','#4FA86C'],['Sky','#D4E6F4','#3F8BC0'],['Lilac','#E6DCF3','#8E6BC1'],['Peach','#F8DFCF','#D9804A'],['Slate','#DEE4EC','#5F7690'],['Rose','#F5D6E2','#C95E87'],['Teal','#D3ECE7','#2E9483'],['Clay','#EEDDD5','#A86F57']];
const PLAY = 'M7 4.5v15l12-7.5z', PAUSE = 'M6.5 4h4v16h-4zM13.5 4h4v16h-4z';
const TABS = [['Timer','M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'],['Stopwatch','M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4M9 2h6M18.5 6.5l1.5-1.5'],['Alarm','M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 1.5M4 4L2 6M20 4l2 2']];
const QUICK = [[60, '1 min'], [300, '5 min'], [600, '10 min'], [900, '15 min'], [1800, '30 min'], [3600, '1 h']];
const fmt = ms => { const t = Math.ceil(Math.max(0, ms) / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0'); };
const fmtW = ms => { const m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000), c = Math.floor(ms % 1000 / 10);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0'); };
const fmtIn = ms => { const t = Math.max(0, Math.round(ms / 60000)), h = Math.floor(t / 60), m = t % 60; return t < 1 ? 'under a minute' : (h ? h + ' h ' : '') + (m ? m + ' min' : '').trim(); };
const hhmm = (h, m) => String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
const h24 = (h12, ap) => (h12 % 12) + (ap === 'PM' ? 12 : 0);
const nextRing = (h, m, from) => { const d = new Date(from); d.setSeconds(0, 0); d.setHours(h, m); if (d.getTime() <= from) d.setDate(d.getDate() + 1); return d.getTime(); };
let uid = 0;
const nid = p => p + Date.now().toString(36) + (uid++);
const mkTimer = (name, sec, col) => ({ id: nid('t'), name, col, total: sec * 1000, left: sec * 1000, endAt: 0 });
const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const GUIDE = [
  ['Timers', 'Name a timer, pick a colour, set hours, minutes and seconds (or a quick chip) and tap Add. Each card has its own play, pause and reset, and any number can run at once. The tube on the left empties as time runs out.'],
  ['When a timer finishes', 'The card turns yellow with 0:00 in red, the phone buzzes and a banner drops from the top. Tap the tick to dismiss it. In the app, timers also ring when BenchSide is closed.'],
  ['Editing and order', 'The ⋮ button on a card edits its name, colour and time, duplicates it or deletes it. Reorder puts the cards in the order you want them.'],
  ['Stopwatch and alarms', 'The stopwatch counts up to the hundredth of a second; Lap marks a split while it runs. An alarm rings once at the time you set and then shows Completed. Switch it back on for the next day.'],
  ['Sound', 'A finished timer or alarm rings until you tap the tick on the banner, for up to a minute. Pick the sound, or Silent, under ⋮ → Alarm sound.']
];
const SOUNDS = [['chime', 'Chime', 'Two soft notes'], ['beep', 'Beep', 'Classic lab-timer beeps'], ['pulse', 'Pulse', 'Fast, hard to miss'], ['none', 'Silent', 'Vibration and banner only']];
class Component extends DCLogic {
  constructor(p) {
    super(p);
    const d = new Date(Date.now() + 30 * 60000), q = Math.ceil(d.getMinutes() / 15) * 15, hr = (d.getHours() + (q === 60 ? 1 : 0)) % 24;
    this.state = { tab: 0, now: Date.now(), timers: [], fresh: null, reordering: false,
      nName: '', nCol: 0, nH: 0, nM: 5, nS: 0,
      sheet: null, colFor: null, editId: null, eName: '', eCol: 0, eH: 0, eM: 0, eS: 0,
      menuFor: null, menuY: 300, kebab: false, dlg: null, toast: null, banner: null,
      wStart: 0, wAcc: 0, laps: [],
      alarms: [], aName: '', aH: (hr % 12) || 12, aM: q % 60, aAP: hr >= 12 ? 'PM' : 'AM', freshA: null, sound: 'chime', ringIds: [] };
    this.boardKey = 'timer'; this.wheelDefs = {};
  }
  componentDidMount() { this.iv = setInterval(() => this.tick(), 90); this.wv = setInterval(() => this.syncWheels(), 110); }
  componentWillUnmount() { clearInterval(this.iv); clearInterval(this.wv); clearTimeout(this.tt); this.stopRing(); }
  // ---- sound: made in the browser, so there is nothing to download ----
  audio() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; if (!this.ac) this.ac = new A(); if (this.ac.state === 'suspended') this.ac.resume(); return this.ac; } catch (e) { return null; } }
  tone(ac, f, t, d, type, v) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.05); }
  playOnce(kind) { const ac = this.audio(); if (!ac || kind === 'none') return; const t = ac.currentTime + 0.02;
    if (kind === 'chime') { this.tone(ac, 784, t, 0.45, 'sine', 0.35); this.tone(ac, 1175, t + 0.22, 0.6, 'sine', 0.3); }
    else if (kind === 'beep') { [0, 0.18, 0.36].forEach(d => this.tone(ac, 1760, t + d, 0.11, 'square', 0.12)); }
    else { [0, 0.11, 0.22, 0.33, 0.44, 0.55].forEach(d => this.tone(ac, 988, t + d, 0.07, 'triangle', 0.3)); } }
  startRing() { this.stopRing(); const k = this.state.sound; this.playOnce(k); this.ringIv = setInterval(() => this.playOnce(this.state.sound), 1300); this.ringStop = setTimeout(() => this.stopRing(), 60000); }
  stopRing() { clearInterval(this.ringIv); clearTimeout(this.ringStop); this.ringIv = null; }
  tick() {
    const s = this.state, now = Date.now(), done = [], rang = [];
    let changed = false;
    const timers = s.timers.map(t => { if (!t.endAt) return t; changed = true; if (now >= t.endAt) { done.push(t); return Object.assign({}, t, { left: 0, endAt: 0 }); } return t; });
    const alarms = s.alarms.map(a => { if (a.on && a.ringAt && now >= a.ringAt) { rang.push(a); return Object.assign({}, a, { on: false, ringAt: 0, done: true }); } return a; });
    if (done.length || rang.length) {
      hap([400, 120, 400]);
      const prev = s.banner && Date.now() - s.banner.at < 60000 ? s.banner.items : [];
      const items = prev.concat(done.map(t => ({ k: 'timer', name: t.name, sub: fmt(t.total) })), rang.map(a => ({ k: 'alarm', name: a.name || 'Alarm', sub: hhmm(a.h, a.m) })));
      this.setState({ timers, alarms, now, banner: { items, at: Date.now() }, ringIds: s.ringIds.concat(done.map(t => t.id)) });
      this.startRing();
      return;
    }
    // redraw only when something on screen is moving
    if (changed || (s.wStart && s.tab === 1) || (s.tab === 2 && s.alarms.some(a => a.on) && now - s.now > 15000)) this.setState({ now });
  }
  say(m) { clearTimeout(this.tt); this.setState({ toast: m }); this.tt = setTimeout(() => this.setState({ toast: null }), 1800); }
  ask(title, body, okLabel, ok, danger) { this.setState({ dlg: { title, body, okLabel, ok, danger: danger !== false }, menuFor: null, kebab: false }); }
  upd(id, f) { this.setState({ timers: this.state.timers.map(t => t.id === id ? Object.assign({}, t, f(t)) : t) }); }
  grab(e) { try { const r = e && e.target && e.target.closest && e.target.closest('[data-bs-root]'); if (r) this.rootEl = r; } catch (er) { /* no DOM event */ } }
  toTop(e) { this.grab(e); const r = this.rootEl; setTimeout(() => { try { r.querySelectorAll('main').forEach(m => { m.scrollTop = 0; }); } catch (er) { /* nothing to scroll */ } }, 30); }
  renderVals() {
    const s = this.state, now = Date.now(), tab = s.tab;
    this.wheelDefs = {};
    const v = { noop: () => {}, toast: s.toast, toastPos: s.sheet ? 'top:88px' : 'bottom:100px', isTimer: tab === 0, isWatch: tab === 1, isAlarm: tab === 2,
      goBack: () => { hap(8); if (s.reordering) { this.setState({ reordering: false }); return; } if (APP()) APP().back(); else this.say('Back to Tools'); },
      openKebab: e => { this.grab(e); hap(8); this.setState({ kebab: true, menuFor: null }); },
      nav: NAV.map((n, i) => ({ label: n[0], icon: n[1], cur: i === 3 ? 'page' : 'false', color: i === 3 ? '#16201C' : '#5A6862', bg: i === 3 ? '#DDEFEB' : 'transparent', line: i === 3 ? '#16201C' : 'transparent',
        pick: () => { hap(8); if (i === 3) return; if (APP()) APP().go(['home', 'protocols', 'tools', 'timer', 'settings'][i]); else this.say(n[0]); } })) };
    v.tabs = TABS.map((t, i) => ({ label: t[0], icon: t[1], on: i === tab, bg: i === tab ? '#DDEFEB' : 'transparent', line: i === tab ? '#16201C' : 'transparent', ink: i === tab ? '#16201C' : '#5A6862',
      pick: e => { if (i === tab) return; hap(8); this.toTop(e); this.setState({ tab: i, reordering: false, menuFor: null }); } }));

    // ---------- new timer ----------
    const nSec = s.nH * 3600 + s.nM * 60 + s.nS, nc = TCOL[s.nCol];
    v.nPh = 'Timer ' + (s.timers.length + 1); v.nName = s.nName; v.setNName = e => this.setState({ nName: e.target.value });
    v.nColBg = nc[1]; v.nColAria = 'Colour: ' + nc[0] + '. Change';
    v.pickNCol = () => { hap(8); this.setState({ sheet: 'colour', colFor: 'new' }); };
    v.nWheels = [mkWheel(this, 'tim-nh', 'Hours', rng(0, 23), s.nH, x => this.setState({ nH: x })), mkWheel(this, 'tim-nm', 'Minutes', rng(0, 59), s.nM, x => this.setState({ nM: x })), mkWheel(this, 'tim-ns', 'Seconds', rng(0, 59), s.nS, x => this.setState({ nS: x }))]; v.nWheelsN = 3;
    v.nQuick = QUICK.map(q => { const on = q[0] === nSec; return { label: q[1], on, bg: on ? '#DDEFEB' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9',
      go: () => { hap(8); this.setState({ nH: Math.floor(q[0] / 3600), nM: Math.floor(q[0] % 3600 / 60), nS: q[0] % 60 }); } }; });
    v.addLabel = nSec ? 'Add ' + fmt(nSec * 1000) : 'Add timer'; v.addOp = nSec ? 1 : .45;
    v.addTimer = () => { if (!nSec) { hap(20); this.say('Set a time first'); return; }
      const t = mkTimer(s.nName.trim() || v.nPh, nSec, s.nCol); hap(14);
      this.setState({ timers: s.timers.concat([t]), fresh: t.id, nName: '', nCol: (s.nCol + 1) % TCOL.length, reordering: false }); this.say(t.name + ' added'); };
    v.makeExample = () => { hap(14); this.audio(); const a = mkTimer('Trypsin', 300, 0), b = mkTimer('Spin down', 180, 1), c = mkTimer('Blocking', 3600, 4);
      a.endAt = Date.now() + a.left; this.setState({ timers: [a, b, c], fresh: null }); this.say('Example timers added'); };

    // ---------- timer cards ----------
    const n = s.timers.length;
    v.hasTimers = n > 0; v.noTimers = !n; v.timerCount = n + (n === 1 ? ' timer' : ' timers');
    v.canReorder = n > 1; v.reordering = s.reordering && n > 1; v.notReordering = !v.reordering;
    v.reorderLabel = v.reordering ? 'Done' : 'Reorder'; v.reorderIcon = v.reordering ? 'M5 12.5l4.5 4.5L19 7' : 'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3';
    v.reorderBg = v.reordering ? '#DDEFEB' : '#FFFFFF'; v.reorderLine = v.reordering ? '#16201C' : '#C4CDC9';
    v.toggleReorder = () => { hap(8); this.setState({ reordering: !s.reordering, menuFor: null }); };
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= n) { hap(20); return; } const a = s.timers.slice(); const x = a[i]; a[i] = a[j]; a[j] = x; hap(8); this.setState({ timers: a }); };
    v.timers = s.timers.map((t, i) => {
      const run = !!t.endAt, left = run ? Math.max(0, t.endAt - now) : t.left, done = left === 0, frac = t.total ? left / t.total : 0, c = TCOL[t.col % TCOL.length];
      const TOP = 12, BOT = 82, y = BOT - frac * (BOT - TOP);
      const ringing = done && s.ringIds.includes(t.id), yy = done ? BOT - 4 : y;
      return { name: t.name, bg: ringing ? '#F3E3A6' : c[1], liquid: done ? '#C8323C' : c[2], clip: 'tc' + t.id, y: yy.toFixed(1), h: (88 - yy).toFixed(1),
        tubeAria: t.name + ', ' + Math.round(frac * 100) + '% of the time left',
        time: fmt(left), ink: done ? '#C8323C' : '#16201C',
        sub: done ? 'Finished · set ' + fmt(t.total) : run ? 'Running · set ' + fmt(t.total) : left < t.total ? 'Paused · set ' + fmt(t.total) : 'Ready · ' + fmt(t.total),
        anim: t.id === s.fresh ? 'rise 320ms cubic-bezier(.2,1,.3,1) backwards' : 'none',
        btn: done ? 'Restart' : run ? 'Pause' : left < t.total ? 'Resume' : 'Start', icon: run ? PAUSE : PLAY,
        btnBg: run ? '#FFFFFF' : '#1F7A6B', btnInk: run ? '#16201C' : '#FFFFFF', mainAria: (done ? 'Restart ' : run ? 'Pause ' : 'Start ') + t.name,
        showReset: run || left < t.total, resetAria: 'Reset ' + t.name, moreAria: 'Options for ' + t.name,
        main: () => { hap(run ? 8 : 12); this.audio();
          if (done) this.upd(t.id, () => ({ left: t.total, endAt: Date.now() + t.total }));
          else if (run) this.upd(t.id, () => ({ left: Math.max(0, t.endAt - Date.now()), endAt: 0 }));
          else this.upd(t.id, () => ({ endAt: Date.now() + t.left })); },
        reset: () => { hap(10); this.upd(t.id, () => ({ left: t.total, endAt: 0 })); },
        more: e => { this.grab(e); hap(10); let y = 300;
          try { const b = e.target.closest('button'), r = b.closest('[data-bs-root]').getBoundingClientRect(), k = r.height / 844 || 1; y = (b.getBoundingClientRect().bottom - r.top) / k + 6; } catch (er) { /* keep the default */ }
          this.setState({ menuFor: t.id, menuY: Math.round(y), kebab: false }); },
        up: () => move(i, -1), down: () => move(i, 1), upOp: i ? 1 : .3, downOp: i < n - 1 ? 1 : .3, upAria: 'Move ' + t.name + ' up', downAria: 'Move ' + t.name + ' down' };
    });

    // ---------- menus ----------
    let menu = [], menuTop = 84;
    const mi = (label, icon, go, color) => ({ label, icon, color: color || '#16201C', go });
    if (s.menuFor) { const t = s.timers.find(x => x.id === s.menuFor);
      if (t) { menu = [
        mi('Edit', IC.pen, () => { const sec = Math.round(t.total / 1000); this.setState({ menuFor: null, sheet: 'edit', editId: t.id, eName: t.name, eCol: t.col, eH: Math.floor(sec / 3600), eM: Math.floor(sec % 3600 / 60), eS: sec % 60 }); }),
        mi('Duplicate', IC.dup, () => { const d = mkTimer(t.name + ' (copy)', Math.round(t.total / 1000), t.col), i = s.timers.indexOf(t), a = s.timers.slice(); a.splice(i + 1, 0, d); hap(14); this.setState({ timers: a, menuFor: null, fresh: d.id }); this.say('Duplicated'); }),
        mi('Delete', IC.del, () => this.ask('Delete this timer?', '“' + t.name + '” is removed' + (t.endAt ? ' and stops running.' : '.'), 'Delete', () => { hap(20); this.setState({ timers: this.state.timers.filter(x => x.id !== t.id) }); this.say('Timer deleted'); }), '#C8323C')];
        menuTop = Math.max(90, Math.min(s.menuY, 844 - 100 - menu.length * 50)); } }
    else if (s.kebab) {
      const nDone = s.timers.filter(t => !t.endAt && t.left === 0).length, nMoved = s.timers.filter(t => t.endAt || t.left < t.total).length;
      menu = [mi('Tool guide', IC.guide, () => this.setState({ kebab: false, sheet: 'guide', guideOpen: 0 })), mi('Alarm sound: ' + SOUNDS.find(x => x[0] === s.sound)[1], 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14', () => this.setState({ kebab: false, sheet: 'sound' }))];
      if (tab === 0 && nMoved) menu.push(mi('Reset all timers', IC.reset, () => { hap(14); this.setState({ kebab: false, timers: s.timers.map(t => Object.assign({}, t, { left: t.total, endAt: 0 })) }); this.say('All timers reset'); }));
      if (tab === 0 && nDone) menu.push(mi(nDone === 1 ? 'Delete the finished timer' : 'Delete ' + nDone + ' finished timers', IC.del, () => this.ask('Delete finished timers?', nDone + (nDone === 1 ? ' timer that has' : ' timers that have') + ' run out will be removed.', 'Delete', () => { hap(20); this.setState({ timers: this.state.timers.filter(t => t.endAt || t.left > 0) }); this.say('Finished timers deleted'); }), '#C8323C'));
      if (tab === 1 && (s.wAcc || s.wStart)) menu.push(mi('Reset stopwatch', IC.reset, () => { hap(14); this.setState({ kebab: false, wStart: 0, wAcc: 0, laps: [] }); }));
      if (tab === 2 && s.alarms.length) menu.push(mi('Delete all alarms', IC.del, () => this.ask('Delete all alarms?', 'All ' + s.alarms.length + (s.alarms.length === 1 ? ' alarm is' : ' alarms are') + ' removed.', 'Delete all', () => { hap(20); this.setState({ alarms: [] }); this.say('Alarms deleted'); }), '#C8323C'));
    }
    v.menuOpen = menu.length > 0; v.menu = menu; v.menuTop = menuTop; v.closeMenu = () => this.setState({ menuFor: null, kebab: false });

    // ---------- sheets ----------
    const sh = s.sheet;
    v.sheetOpen = !!sh; v.closeSheet = () => this.setState({ sheet: null });
    v.sheetTitle = { colour: 'Colour', edit: 'Edit timer', guide: 'Timer guide', sound: 'Alarm sound' }[sh] || ''; v.sheetMax = sh === 'edit' ? 760 : 620;
    v.isColourSheet = sh === 'colour';
    v.colours = TCOL.map((c, i) => { const on = s.nCol === i; return { name: c[0], aria: c[0] + (on ? ', chosen' : ''), on, bw: on ? 3 : 2, bg: c[1], liquid: c[2], op: on ? 1 : 0,
      pick: () => { hap(8); this.setState({ nCol: i, sheet: null }); } }; });
    v.isEditSheet = sh === 'edit';
    if (sh === 'edit') { const t = s.timers.find(x => x.id === s.editId), eSec = s.eH * 3600 + s.eM * 60 + s.eS;
      v.eName = s.eName; v.setEName = e => this.setState({ eName: e.target.value });
      v.eCols = TCOL.map((c, i) => ({ aria: c[0] + (s.eCol === i ? ', chosen' : ''), on: s.eCol === i, bw: s.eCol === i ? 3 : 2, bg: c[1], op: s.eCol === i ? 1 : 0, pick: () => { hap(8); this.setState({ eCol: i }); } }));
      v.eWheels = [mkWheel(this, 'tim-eh', 'Hours', rng(0, 23), s.eH, x => this.setState({ eH: x })), mkWheel(this, 'tim-em', 'Minutes', rng(0, 59), s.eM, x => this.setState({ eM: x })), mkWheel(this, 'tim-es', 'Seconds', rng(0, 59), s.eS, x => this.setState({ eS: x }))]; v.eWheelsN = 3;
      const timeChanged = t && eSec * 1000 !== t.total;
      v.eNote = !eSec ? 'Set a time above 0.' : timeChanged ? 'A new time resets this timer to ' + fmt(eSec * 1000) + '.' : 'Name and colour change without stopping the timer.';
      v.eOp = eSec ? 1 : .45;
      v.saveEdit = () => { if (!t) return; if (!eSec) { hap(20); this.say('Set a time first'); return; }
        hap(14); this.upd(t.id, () => Object.assign({ name: s.eName.trim() || t.name, col: s.eCol }, timeChanged ? { total: eSec * 1000, left: eSec * 1000, endAt: 0 } : {})); this.setState({ sheet: null }); this.say('Saved'); };
      v.delEdit = () => { if (!t) return; this.ask('Delete this timer?', '“' + t.name + '” is removed' + (t.endAt ? ' and stops running.' : '.'), 'Delete', () => { hap(20); this.setState({ timers: this.state.timers.filter(x => x.id !== t.id), sheet: null }); this.say('Timer deleted'); }); };
    }
    v.isSoundSheet = sh === 'sound';
    v.sounds = SOUNDS.map(x => { const on = s.sound === x[0]; return { name: x[1], sub: x[2], on, bg: on ? '#DDEFEB' : '#FFFFFF', line: on ? '#16201C' : '#C4CDC9', dot: on ? 1 : 0, canPlay: x[0] !== 'none', playAria: 'Play ' + x[1],
      pick: () => { hap(8); this.setState({ sound: x[0] }); this.playOnce(x[0]); }, play: () => { hap(6); this.playOnce(x[0]); } }; });
    v.isGuideSheet = sh === 'guide';
    v.guide = GUIDE.map((g, i) => ({ q: g[0], a: g[1], open: s.guideOpen === i, rot: s.guideOpen === i ? 180 : 0, toggle: () => this.setState({ guideOpen: s.guideOpen === i ? -1 : i }) }));

    // ---------- dialog + finish banner ----------
    v.dlg = !!s.dlg; if (s.dlg) { v.dlgTitle = s.dlg.title; v.dlgBody = s.dlg.body; v.dlgOkLabel = s.dlg.okLabel; v.dlgOkBg = s.dlg.danger ? '#C8323C' : '#965A0B'; v.dlgCancel = () => this.setState({ dlg: null }); v.dlgOk = () => { const f = s.dlg.ok; this.setState({ dlg: null }); f(); }; }
    v.banner = !!s.banner;
    if (s.banner) { const it = s.banner.items, nt = it.filter(x => x.k === 'timer').length, na = it.length - nt;
      v.bannerTitle = [nt ? nt + (nt === 1 ? ' timer finished' : ' timers finished') : '', na ? na + (na === 1 ? ' alarm' : ' alarms') : ''].filter(Boolean).join(' · ');
      v.bannerSub = it.map(x => x.name + ' (' + x.sub + ')').join(', ');
      v.bannerIcon = nt ? 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9' : TABS[2][1];
      v.dismissBanner = () => { hap(10); this.stopRing(); this.setState({ banner: null, ringIds: [] }); }; }

    // ---------- stopwatch ----------
    const wMs = s.wAcc + (s.wStart ? now - s.wStart : 0);
    v.watch = fmtW(wMs); v.watchAria = 'Stopwatch ' + fmtW(wMs);
    v.watchSub = s.wStart ? 'Running' : wMs ? 'Stopped' : 'Ready';
    v.watchMainLabel = s.wStart ? 'Stop' : wMs ? 'Resume' : 'Start'; v.watchBg = s.wStart ? '#C8323C' : '#1F7A6B';
    v.watchMain = () => { hap(12); if (s.wStart) this.setState({ wStart: 0, wAcc: wMs }); else this.setState({ wStart: Date.now() }); };
    v.watchSideLabel = s.wStart ? 'Lap' : 'Reset'; v.watchSideOp = s.wStart || wMs ? 1 : .45;
    v.watchSide = () => { if (s.wStart) { hap(10); const prev = s.laps.length ? s.laps[0].ms : 0; this.setState({ laps: [{ ms: wMs, split: wMs - prev }].concat(s.laps) }); }
      else if (wMs) { hap(12); this.setState({ wAcc: 0, laps: [] }); } else { hap(20); this.say('Nothing to reset yet'); } };
    v.hasLaps = s.laps.length > 0;
    v.laps = s.laps.map((l, i) => ({ n: s.laps.length - i, split: '+' + fmtW(l.split), total: fmtW(l.ms), line: i < s.laps.length - 1 ? '1.5px solid #E1E6E3' : '0' }));

    // ---------- alarms ----------
    const aH24 = h24(s.aH, s.aAP);
    v.aName = s.aName; v.setAName = e => this.setState({ aName: e.target.value });
    v.aWheels = [mkWheel(this, 'tim-ah', 'Hour', rng(1, 12), s.aH, x => this.setState({ aH: x })), mkWheel(this, 'tim-am', 'Minute', rng(0, 59), s.aM, x => this.setState({ aM: x })), mkWheel(this, 'tim-ap', 'AM/PM', ['AM', 'PM'], s.aAP, x => this.setState({ aAP: x }), x => x)]; v.aWheelsN = 3;
    v.aAddLabel = 'Add alarm at ' + hhmm(aH24, s.aM);
    v.addAlarm = () => { this.audio(); const a = { id: nid('a'), h: aH24, m: s.aM, name: s.aName.trim(), on: true, ringAt: nextRing(aH24, s.aM, Date.now()) };
      hap(14); this.setState({ alarms: s.alarms.concat([a]).sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m)), aName: '', freshA: a.id }); this.say('Alarm set for ' + hhmm(a.h, a.m)); };
    const today = new Date(now).toDateString();
    v.hasAlarms = s.alarms.length > 0; v.noAlarms = !s.alarms.length; v.alarmCount = s.alarms.length + (s.alarms.length === 1 ? ' alarm' : ' alarms');
    v.alarms = s.alarms.map(a => { const when = a.on && a.ringAt ? (new Date(a.ringAt).toDateString() === today ? 'today' : 'tomorrow') : '';
      return { time: hhmm(a.h, a.m), name: a.name, hasName: !!a.name, on: a.on, bg: a.on ? '#FFFFFF' : '#ECEFEE', ink: a.on ? '#16201C' : '#5A6862',
        sub: a.on ? 'Rings at ' + hhmm(a.h, a.m) + ' ' + when + ' · in ' + fmtIn(a.ringAt - now) : a.done ? 'Completed' : 'Off',
        icon: a.on ? TABS[2][1] : a.done ? 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6' : TABS[2][1], iconInk: a.on ? '#16201C' : a.done ? '#1F7A6B' : '#5A6862', anim: a.id === s.freshA ? 'rise 320ms cubic-bezier(.2,1,.3,1) backwards' : 'none',
        track: a.on ? '#1F7A6B' : '#C4CDC9', knob: a.on ? 28 : 4, switchAria: 'Alarm at ' + hhmm(a.h, a.m) + (a.name ? ', ' + a.name : ''), delAria: 'Delete alarm at ' + hhmm(a.h, a.m),
        toggle: () => { hap(10); this.audio(); const on = !a.on; this.setState({ alarms: s.alarms.map(x => x.id === a.id ? Object.assign({}, x, { on, done: on ? false : x.done, ringAt: on ? nextRing(x.h, x.m, Date.now()) : 0 }) : x) }); },
        del: () => { hap(14); this.setState({ alarms: s.alarms.filter(x => x.id !== a.id) }); this.say('Alarm deleted'); } }; });
    return v;
  }
}
