import json,re
L=open('src.html').read().split('\n')
def rng(a,b): return '\n'.join(L[a-1:b])
def sub(txt,a,b,count=1):
    assert a in txt, 'MISSING: '+a[:80]
    return txt.replace(a,b) if count==0 else txt.replace(a,b,count)

icons=rng(356,398)
helpers=rng(400,439)
holi=rng(468,505)
sched=rng(507,577)
layers=rng(595,660)
wheel=rng(662,690)
datep=rng(692,739)
mainr=rng(741,931)
navitem=rng(933,959)
editor=rng(961,1120)
settings=rng(1146,1195)
connect=rng(1197,1214)

# ---- helpers: Lab/Cal specific
helpers=sub(helpers,"const $ = s => document.querySelector(s);","const $ = s => PG.querySelector(s);")
# ---- holidays use S + renderMain + toast: ok

# ---- layers: root + column rect
layers=sub(layers,"$('#layers').appendChild(wrap);","LR.appendChild(wrap); { const a = appRect(); wrap.style.left = a.left + 'px'; wrap.style.width = a.width + 'px'; }")
layers=sub(layers,"document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close(); });","")
layers=sub(layers,"const a = document.activeElement; if (a && wrap.contains(a)) a.blur();","const a = LR.activeElement; if (a && wrap.contains(a)) a.blur();")
layers=layers.replace("const app = $('#app').getBoundingClientRect(), r = anchor.getBoundingClientRect();","const app = appRect(), r = anchor.getBoundingClientRect();")
wheel=wheel.replace("const app = $('#app').getBoundingClientRect();","const app = appRect();")
wheel=sub(wheel,"const r = anchor.getBoundingClientRect();\n  let top = r.top - app.top","const r = anchor.getBoundingClientRect();\n  let top = r.top - app.top")
assert "$('#app')" not in layers+wheel

# ---- main rendering patches
mainr=sub(mainr,"""function renderStatic() {
  $('#btnBack').innerHTML = ic('chevL', 22, 2.2);
  $('#btnMore').innerHTML = ic('moreV', 22, 2.4);
  $('#hTitle').innerHTML = ic('cal', 21, 1.8) + '<span>Calendar</span>';
  const vb""","""function renderStatic() {
  const vb""")
mainr=sub(mainr,"""  const nav = [['home','Home'],['file','Protocol'],['tools','Tools'],['tube','Dilution'],['gear','Settings']];
  $('#bnav').innerHTML = nav.map(([i, l]) => `<button data-nav="${l}" class="${l === 'Tools' ? 'on' : ''}">${ic(i, 22, 1.8)}<span>${l}</span></button>`).join('');
""","")
mainr=sub(mainr,"vb[0].innerHTML = ic('cal', 18, 1.8);","vb[0].innerHTML = ic('cal', 20, 1.8);")
mainr=sub(mainr,"vb[1].innerHTML = ic('list', 18, 1.8); vb[2].innerHTML = ic('fork', 17, 1.8);","vb[1].innerHTML = ic('list', 20, 1.8); vb[2].innerHTML = ic('fork', 19, 1.8);")
mainr=sub(mainr,"$('#vind').style.transform = `translateX(${vi * 48}px)`;","$('#vind').style.transform = `translateX(${vi * 54}px)`;")
mainr=sub(mainr,"const cls = [ds === ui.sel ? 'sel' : '', ds === t ? 'today' : '', ds < t ? 'past' : ''].join(' ');","const cls = [ds === ui.sel ? 'sel' : '', ds === t ? 'today' : '', ds < t ? 'past' : ''].join(' ');")
# todos -> daylist
i0=mainr.index("function renderTodos() {")
mainr=mainr[:i0]+"""function renderTodos() {
  const list = H.dayList(ui.sel).tasks || [];
  let h = '<h2>To-dos</h2>';
  list.forEach(t => h += `<div class="todo ${t.done ? 'done' : ''}" data-tid="${t.id}"><button class="cbtnbox" data-ta="tog" role="checkbox" aria-checked="${!!t.done}" aria-label="Done"><span class="cbox ${t.done ? 'on' : ''}">${t.done ? ic('check', 14, 3) : ''}</span></button><input value="${esc(t.t)}" placeholder="Add a to-do..." maxlength="120" data-ta="txt" aria-label="To-do"><button class="del" data-ta="del" aria-label="Delete to-do">${ic('trash', 18, 1.8)}</button></div>`);
  h += `<button class="addbtn" id="addTodo" style="margin-top:${list.length ? 8 : 0}px">${ic('plus', 16, 1.8)}Add</button>`;
  h += `<div class="sdesc" style="margin:10px 2px 0;font-size:12.5px">${ui.sel === todayStr() ? 'These are the same to-dos as the note on Home.' : 'Each day has its own list. Today\\u2019s list is the note on Home.'}</div>`;
  $('#todoCard').innerHTML = h;
}
"""
# chip colours via palette helpers
mainr=mainr.replace("const c = it.color || DEF_COLOR","const c = colHex(it)")
mainr=mainr.replace("const c = o.it.color || DEF_COLOR","const c = colHex(o.it)")
mainr=mainr.replace("const it = o.it, c = it.color || DEF_COLOR","const it = o.it, c = colHex(it)")
mainr=mainr.replace("const it = o.it, c = it.color || DEF_COLOR, bad","const it = o.it, c = colHex(it), bad")
mainr=mainr.replace("tint(c, .84)","soft(c, .84)").replace("tint(c, .72)","soft(c, .72)").replace("tint(c, .45)","soft(c, .45)")
mainr=mainr.replace("data-os=\"${+o.s}\" style=\"background:${rgba(c, .82)};color:${isDark(c) ? '#fff' : 'var(--ink)'}\"","data-os=\"${+o.s}\" style=\"background:${rgba(c, .82)};color:${isDark(c) ? '#fff' : '#1d1b20'}\"")
mainr=mainr.replace("color:${isDark(c) ? '#fff' : '#2a2140'}","color:${isDark(c) ? '#fff' : '#1d1b20'}")
# ---- list/connect sections use it.color too
mainr=mainr.replace("const it = o.it, c = it.color || DEF_COLOR, bad = prevO","const it = o.it, c = colHex(it), bad = prevO")
assert 'DEF_COLOR' not in mainr.replace('DEF_COLOR','',0) or True
mainr=re.sub(r"\bb\.o\.it\.color \|\| DEF_COLOR","colHex(b.o.it)",mainr)
mainr=re.sub(r"\bo\.it\.color \|\| DEF_COLOR","colHex(o.it)",mainr)
mainr=re.sub(r"(?<![.\w])it\.color \|\| DEF_COLOR","colHex(it)",mainr)
mainr=mainr.replace("const c = colHex(o.it)","const c = colHex(o.it)")
mainr=sub(mainr,"allDay.map(o => { const c = o.it.color || DEF_COLOR;","allDay.map(o => { const c = colHex(o.it);") if "allDay.map(o => { const c = o.it.color || DEF_COLOR;" in mainr else mainr
mainr=mainr.replace("'#fff' : '#2a2140'","'#fff' : '#1d1b20'")
mainr=mainr.replace("var(--ink)'}\"","#1d1b20'}\"") if False else mainr

# ---- item actions
i0=navitem.index("function itemMenu")
navitem=navitem[:i0]+"""function itemMenu(anchor, id) {
  const it = findItem(id); if (!it) return;
  const items = [{ label:'Edit', icon:'pencil', fn:() => openEditor(it) }];
  const o = occOf(it, new Date(-8.64e15), new Date(8.64e15))[0];
  if (o && !isRepeat(it) && (it.type === 'experiment' || it.timed)) items.push({ label:'Save as calendar file', icon:'file', fn:() => H.saveIcs(it.title, ymd(o.s), hm(o.s), Math.max(15, Math.round((o.e - o.s) / 6e4)), it.notes) });
  items.push({ label: isRepeat(it) ? 'Delete all repeats' : 'Delete', icon:'trash', danger:true, fn:() => {
    const dependents = S.items.filter(i => i.after === id).map(i => JSON.parse(JSON.stringify(i)));
    const snap = JSON.parse(JSON.stringify(it));
    dependents.forEach(d => { const x = findItem(d.id); if (x) { delete x.after; H.Store.put(x, true); } });
    H.Store.remove(id); refresh(); renderMain();
    H.toast(`Deleted \\u201c${it.title}\\u201d`, 'Undo', () => { H.Store.put(snap, true); dependents.forEach(d => H.Store.put(d, true)); refresh(); renderMain(); });
  } });
  menu(anchor, items, { align:'right' });
}
"""
navitem=sub(navitem,"function findItem(id) { return S.items.find(i => i.id === id); }","function findItem(id) { return S.items.find(i => i.id === id); }") if False else navitem

# ---- editor patches
editor=sub(editor,"F.type === 'experiment')","F.type === 'experiment')") if False else editor
editor=sub(editor,"""    id:null, type:'event', title:'', notes:'', color:DEF_COLOR,""","""    id:null, type:'event', title:'', notes:'', color:TYPE_COLOR.event,""")
editor=sub(editor,"if (!F.phases || !F.phases.length) F.phases = defaultPhases();","if (!F.phases || !F.phases.length) F.phases = defaultPhases();\n  F.kind = 'calevent'; let colorTouched = !!existing;")
editor=sub(editor,"if (!b || b.dataset.t === F.type) return; F.type = b.dataset.t; render(); });","if (!b || b.dataset.t === F.type) return; F.type = b.dataset.t; if (!colorTouched) F.color = TYPE_COLOR[F.type]; render(); });")
editor=sub(editor,"style=\"background:${F.color}\" aria-label=\"Colour\"","style=\"background:${colHex(F)}\" aria-label=\"Colour\"")
editor=sub(editor,"const set = c => { F.color = c; sw.style.background = c; };","const set = c => { F.color = c; colorTouched = true; sw.style.background = colHex(F); };")
editor=sub(editor,"""const html = `<div class="pal"><div class="g">${PALETTE.map(c => `<button class="c ${c === F.color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div><hr><label class="rainbow">${ic('plus', 18, 2)}<input type="color" value="${F.color}"></label></div>`;""","""const html = `<div class="pal"><div class="g">${PALETTE.map(c => `<button class="c ${c === F.color ? 'on' : ''}" data-c="${c}" style="background:${cssHex(c)}" aria-label="${HUE_LABEL[c] || c}"></button>`).join('')}</div><hr><label class="rainbow" aria-label="Pick any colour">${ic('plus', 18, 2)}<input type="color" value="${colHex(F)}"></label></div>`;""")
editor=sub(editor,"""    if (existing) { const i = S.items.findIndex(x => x.id === existing.id); S.items[i] = it; }
    else { it.id = uid(); it.created = Date.now(); S.items.push(it); }
    save(); L.close();""","""    if (existing) it.id = existing.id; else { it.id = uid(); it.created = Date.now(); }
    it.kind = 'calevent'; delete it.colorTouched;
    H.Store.put(it, true); refresh(); L.close();""")
editor=sub(editor,"const L = openSheet();\n  const types","const L = openSheet();\n  const types")
editor=sub(editor,"if (!valid()) return;\n    const it = JSON.parse","if (!valid()) return;\n    const it = JSON.parse")
editor=sub(editor,"""<button class="linkrow ${F.protocol ? 'linked' : ''}" id="fLink">""","""<button class="linkrow ${F.protocol ? 'linked' : ''}" id="fLink">""")
editor=sub(editor,"F.protocol = null; return render(); }","F.protocol = null; F.protocolId = null; return render(); }")
editor=sub(editor,"if (t.closest('#fLink')) return openProtocols(F, () => render());","if (t.closest('#fLink')) return openProtocols(F, () => render());")

# ---- settings patch
settings=sub(settings,"S.settings = D; save(); L.close(); gridScrolledFor = null; renderMain();","S.settings = D; saveCfg(); L.close(); gridScrolledFor = null; renderMain();")

# ---- connect patch
i0=connect.index("function connectTap")
connect="""function setLinks(links) {
  const t2f = {}; links.forEach(l => t2f[l.to] = l.from);
  S.items.forEach(it => { const nf = t2f[it.id] || null; if ((it.after || null) !== nf) { if (nf) it.after = nf; else delete it.after; H.Store.put(it, true); } });
  refresh();
}
function connectTap(id) {
  if (!ui.connecting) return;
  if (!ui.first) { ui.first = id; return renderConnect(); }
  if (ui.first === id) { ui.first = null; return renderConnect(); }
  const a = ui.first, b = id;
  let links = S.links.map(l => ({ from:l.from, to:l.to }));
  const ex = links.findIndex(l => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  if (ex >= 0) links.splice(ex, 1);
  else {
    let c = b, cyc = false; const nx = Object.fromEntries(links.map(l => [l.from, l.to]));
    for (let g = 0; g < 200 && c; g++) { if (c === a) { cyc = true; break; } c = nx[c]; }
    if (cyc) { H.toast('That would create a loop'); ui.first = null; return renderConnect(); }
    links = links.filter(l => l.from !== a && l.to !== b);
    links.push({ from:a, to:b });
  }
  ui.first = null; setLinks(links); renderConnect();
}
"""

consts=rng(441,454)
consts=consts.replace("const PALETTE = ['#cdb4fa','#d4ea4f','#7ec4e0','#fdaa60','#f86565','#f38fba','#fdd85a','#6ccf9c','#aef0e4','#ffffff'];\nconst DEF_COLOR = PALETTE[0];","""const PALETTE = ['g1','g2','g3','g4','g5','g6','g7','g8','g10','g11'];
const HUE_LABEL = { g1:'Blue', g2:'Rust', g3:'Green', g4:'Violet', g5:'Mustard', g6:'Pink', g7:'Teal', g8:'Grey', g10:'Lime', g11:'Orange' };
const TYPE_COLOR = { event:'g1', experiment:'g3', booking:'g4', prep:'g5' };
const FALLBACK = { g1:'#2F7FB0', g2:'#C1532C', g3:'#3E9B5C', g4:'#8C5BB5', g5:'#C99A1E', g6:'#C24A84', g7:'#3A9C9A', g8:'#6B7280', g10:'#7F9A1C', g11:'#D07A22' };
let hexCache = {};
const cssHex = k => { if (!k) k = 'g1'; if (k[0] === '#') return k; if (hexCache[k]) return hexCache[k]; let v = ''; try { v = getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim(); } catch (e) {} return (hexCache[k] = /^#[0-9a-f]{6}$/i.test(v) ? v : (FALLBACK[k] || '#2F7FB0')); };
const colHex = it => cssHex(it && it.color);
const darkTheme = () => document.documentElement.getAttribute('data-theme') === 'dark';
const soft = (c, a) => darkTheme() ? rgba(c, (1 - a) * 0.95) : tint(c, a);""")
consts=consts.replace("const GRID_H = 45, GRID_PAD = 12;","const GRID_H = 45, GRID_PAD = 12;")
# keep protocol templates, rename
consts=consts.replace("const PROTOCOLS = [","const TEMPLATES = [")

state_block = r'''
/* ---------- state (BenchSide Store: one doc per event, one config doc) ---------- */
const DEF_SETTINGS = { useLab:false, arrive:'08:00', leave:'18:00', weekends:'no', lunch:true, lunchAt:'12:00', lunchMin:30, showHol:false, country:'GB', region:'Nationwide only' };
let S = { items:[], links:[], settings:Object.assign({}, DEF_SETTINGS), view:'day' };
function refresh() {
  const cfg = H.Store.get('calconfig') || {};
  S.settings = Object.assign({}, DEF_SETTINGS, cfg.settings || {});
  S.view = cfg.view || 'day';
  S.items = H.Store.list('calevent');
  const ids = new Set(S.items.map(i => i.id));
  S.links = S.items.filter(i => i.after && ids.has(i.after)).map(i => ({ from:i.after, to:i.id }));
}
function saveCfg() { const cfg = H.Store.get('calconfig') || { id:'calconfig', kind:'calconfig' }; cfg.settings = S.settings; cfg.view = S.view; H.Store.put(cfg, true); }
const ui = { sel: todayStr(), view: 'day', connecting:false, first:null };
'''

prot = r'''
/* ---------- protocol picker: your saved protocols first, then starter templates ---------- */
function phasesFromProtocol(p) {
  const out = []; let handsN = 0, handsName = '', handsMin = 0;
  const flush = () => { if (handsMin > 0) { out.push(newPhase('hands', handsN > 1 ? handsName + ' +' + (handsN - 1) : handsName, Math.max(5, handsMin) / 60)); } handsN = 0; handsName = ''; handsMin = 0; };
  (p.steps || []).forEach((s, i) => {
    const secs = (s.timers || []).reduce((a, t) => a + (+t.seconds || 0), 0);
    const name = H.stepName ? H.stepName(s, i) : (s.title || 'Step ' + (i + 1));
    if (secs >= 300) { flush(); out.push(newPhase('incub', name, secs / 3600)); }
    else { if (!handsN) handsName = name; handsN++; handsMin += Math.max(5, Math.round(secs / 60)); }
  });
  flush();
  return out.length ? out : defaultPhases();
}
function openProtocols(F, done) {
  const L = openSheet(); L.sheet.style.height = 'min(640px, calc(100% - 80px))';
  L.body.innerHTML = `<div class="psrch"><label class="field">${ic('search', 18, 1.8)}<input placeholder="Search protocols" id="pq" autocomplete="off" aria-label="Search protocols"></label><button class="sqx" id="px" aria-label="Close">${ic('x', 18, 2)}</button></div><div class="sdesc" style="margin:-6px 2px 14px">Steps with a timer of 5 minutes or more become incubations; the rest are grouped as hands-on time. It is a first guess: change any duration afterwards.</div><div id="pl"></div>`;
  const list = L.body.querySelector('#pl');
  const mine = () => (H.protocols() || []);
  const draw = q => {
    q = q.toLowerCase();
    const my = mine().filter(p => (p.title || '').toLowerCase().includes(q));
    const tp = TEMPLATES.filter(p => p.name.toLowerCase().includes(q));
    const row = (key, name, ds, on) => `<button class="pitem" data-p="${esc(key)}"><span class="nm">${esc(name)}<span class="ds">${esc(ds)}</span></span><span class="cbtnbox" style="width:30px"><span class="cbox ${on ? 'on' : ''}">${on ? ic('check', 14, 3) : ''}</span></span></button>`;
    let h = '';
    if (my.length) h += '<div class="plh">Your protocols</div>' + my.map(p => { const ph = phasesFromProtocol(p); return row('my:' + p.id, p.title || 'Untitled', `${(p.steps || []).length} steps · ${fmtDur(ph.reduce((a, x) => a + x.hours, 0))}`, F.protocolId === p.id); }).join('');
    if (tp.length) h += '<div class="plh" style="margin-top:14px">Starter templates</div>' + tp.map(p => row('tp:' + p.name, p.name, `${p.phases.length} phases · ${fmtDur(p.phases.reduce((a, x) => a + x[2], 0))}`, !F.protocolId && F.protocol === p.name)).join('');
    list.innerHTML = h || '<div class="empty" style="margin:20px 0">No protocols match.</div>';
  };
  draw('');
  L.body.querySelector('#pq').addEventListener('input', e => draw(e.target.value));
  L.body.querySelector('#px').addEventListener('click', () => L.close());
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const [kind, key] = [b.dataset.p.slice(0, 2), b.dataset.p.slice(3)];
    if (kind === 'my') { const p = mine().find(x => x.id === key); if (!p) return; F.protocol = p.title || 'Untitled'; F.protocolId = p.id; F.phases = phasesFromProtocol(p); if (!F.title.trim()) F.title = F.protocol; }
    else { const p = TEMPLATES.find(x => x.name === key); if (!p) return; F.protocol = p.name; F.protocolId = null; F.phases = p.phases.map(([k, n, h]) => newPhase(k, n, h)); if (!F.title.trim()) F.title = p.name; }
    draw(L.body.querySelector('#pq').value);
    setTimeout(() => { L.close(); done(); }, 220);
  });
}
'''

wire = r'''
/* ---------- mount ---------- */
const SKELETON = `<div class="cal2">
  <div class="toolbar">
    <div class="vtoggle" id="vtoggle" role="group" aria-label="Calendar view">
      <i class="ind" id="vind"></i>
      <button data-view="day" aria-label="Day view"></button>
      <button data-view="list" aria-label="List view"></button>
      <button data-view="connect" aria-label="Connect view"></button>
    </div>
    <button class="gear" id="btnGear" aria-label="Calendar settings"></button>
  </div>
  <div class="mhead">
    <button class="nav" id="prevWk" aria-label="Previous week"></button>
    <div class="mtitle" id="mtitle"></div>
    <button class="nav" id="nextWk" aria-label="Next week"></button>
  </div>
  <div id="viewDay">
    <div class="strip" id="strip"></div>
    <div class="gridwrap" id="gridwrap"><div class="allday" id="allday"></div><div class="gview" id="gview"><div class="ginner" id="ginner"></div></div></div>
  </div>
  <div id="viewList" class="hidden"></div>
  <div id="viewConnect" class="hidden"></div>
  <section class="card" id="dayCard"></section>
  <section class="card" id="todoCard"></section>
</div>`;
let PG = null, LR = null, LH = null, tickT = null, wired = false;
const appRect = () => { const r = PG && PG.host ? PG.host.getBoundingClientRect() : { left:0, width:window.innerWidth }; const w = Math.min(Math.max(r.width, 320), window.innerWidth); return { left: Math.max(0, r.left), width: w, top:0, height: window.innerHeight }; };
const CSS = __CSS__;
function ensureLayers() {
  if (LH && document.body.contains(LH)) return;
  LH = document.createElement('div'); LH.id = 'calLayersHost'; LH.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:80';
  LR = LH.attachShadow({ mode:'open' }); LR.innerHTML = '<style>' + CSS + '</style>';
  document.body.appendChild(LH);
}
function wire() {
  renderStatic();
  $('#btnGear').innerHTML = ic('gear', 21, 1.7);
  $('#prevWk').innerHTML = ic('chevL', 22, 2.2); $('#nextWk').innerHTML = ic('chevR', 22, 2.2);
  $('#btnGear').addEventListener('click', openSettings);
  $('#vtoggle').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.view === ui.view) return; ui.view = b.dataset.view; const cfg = H.Store.get('calconfig') || { id:'calconfig', kind:'calconfig' }; cfg.view = ui.view; cfg.settings = S.settings; H.Store.put(cfg, true); ui.connecting = false; ui.first = null; H.haptic('tick'); renderMain(); });
  $('#prevWk').addEventListener('click', () => { ui.sel = addD(ui.sel, -7); ui.first = null; renderMain(-1); });
  $('#nextWk').addEventListener('click', () => { ui.sel = addD(ui.sel, 7); ui.first = null; renderMain(1); });
  $('#strip').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { H.haptic('tick'); selectDay(b.dataset.day); } });
  const root = $('.cal2');
  root.addEventListener('click', e => {
    const occ = e.target.closest('[data-occ]');
    if (occ) return itemMenu(occ, occ.dataset.occ);
    const cc = e.target.closest('[data-cid]'); if (cc) return connectTap(cc.dataset.cid);
    if (e.target.closest('#btnConnect')) { ui.connecting = !ui.connecting; ui.first = null; return renderConnect(); }
    if (e.target.closest('#addEvent')) return openEditor(null);
    if (e.target.closest('#addTodo')) {
      const l = H.dayList(ui.sel); l.tasks = l.tasks || [];
      if (l.tasks.length >= 14) { H.toast('That\u2019s a full list. Tick something off first.'); return; }
      l.tasks.push({ id:uid(), t:'', done:false }); H.saveDayList(l); renderTodos();
      const rows = PG.querySelectorAll('#todoCard .todo input'); rows[rows.length - 1].focus(); return;
    }
    const ta = e.target.closest('[data-ta]');
    if (ta && ta.dataset.ta !== 'txt') {
      const id = ta.closest('.todo').dataset.tid, l = H.dayList(ui.sel), t = (l.tasks || []).find(x => x.id === id); if (!t) return;
      if (ta.dataset.ta === 'tog') { t.done = !t.done; H.haptic(t.done ? 'long' : 'tap'); } else l.tasks = l.tasks.filter(x => x.id !== id);
      H.saveDayList(l); renderTodos();
    }
  });
  $('#todoCard').addEventListener('input', e => {
    if (e.target.dataset.ta !== 'txt') return;
    const id = e.target.closest('.todo').dataset.tid, l = H.dayList(ui.sel), t = (l.tasks || []).find(x => x.id === id);
    if (t) { t.t = e.target.value; H.saveDayList(l); }
  });
  $('#todoCard').addEventListener('focusout', e => {
    if (e.target.dataset.ta !== 'txt' || e.target.value.trim()) return;
    const id = e.target.closest('.todo').dataset.tid, l = H.dayList(ui.sel);
    l.tasks = (l.tasks || []).filter(x => x.id !== id); H.saveDayList(l); setTimeout(renderTodos, 0);
  });
  $('#todoCard').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.ta === 'txt') e.target.blur(); });
  // grid: tap an empty slot to create a timed event, swipe to change day
  const gv = $('#gview'); let sx = null, sy = 0, moved = false;
  gv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; moved = false; });
  gv.addEventListener('pointermove', e => { if (sx != null && (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8)) moved = true; });
  gv.addEventListener('pointerup', e => {
    if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) { selectDay(addD(ui.sel, dx < 0 ? 1 : -1)); moved = true; }
  });
  gv.addEventListener('click', e => {
    if (moved || e.target.closest('[data-occ]')) return;
    const r = $('#ginner').getBoundingClientRect(); const x = e.clientX - r.left; if (x < 37) return;
    const m = Math.floor(((e.clientY - r.top - GRID_PAD) / GRID_H)) * 60; if (m < 0 || m >= 1440) return;
    openEditor(null, { timed:true, startTime:fromMins(m), endTime:fromMins(Math.min(1439, m + 60)) });
  });
}
function mount(host, helpers, opts = {}) {
  H = helpers; refresh();
  stack.length = 0; hexCache = {};
  if (!host.shadowRoot) host.attachShadow({ mode:'open' });
  PG = host.shadowRoot; PG.innerHTML = '<style>' + CSS + '</style>' + SKELETON;
  ensureLayers(); LR.querySelectorAll('.layer').forEach(n => n.remove());
  if (opts.today || !ui.sel) ui.sel = todayStr();
  ui.view = S.view || 'day'; ui.connecting = false; ui.first = null; lastMonthKey = ''; gridScrolledFor = null;
  wire(); renderMain();
  clearInterval(tickT);
  tickT = setInterval(() => {
    if (!PG || !PG.host.isConnected) { clearInterval(tickT); return; }
    const nl = PG.getElementById('nowline');
    if (nl) { const n = new Date(); nl.style.top = (yOf(n.getHours() * 60 + n.getMinutes()) - 1) + 'px'; }
    if (ui.view === 'day' && PG.querySelector('#strip .today') == null && PG.querySelector(`#strip [data-day="${todayStr()}"]`)) renderMain();
  }, 30000);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) stack[stack.length - 1].close(); });
/* what Home needs: today's events and the next one, without mounting the calendar */
function eventsOn(ds) {
  refresh();
  return allOcc(dt(ds), dt(addD(ds, 1))).map(o => ({ id:o.it.id, title:o.it.title, type:o.it.type, allDay:o.allDay, s:o.s, e:o.e, color:o.it.color || 'g1' })).sort((a, b) => (a.allDay - b.allDay) || a.s - b.s);
}
function summary() {
  const ds = todayStr(), ev = eventsOn(ds), now = new Date();
  const timed = ev.filter(x => !x.allDay), next = timed.find(x => x.e > now) || null;
  return { n:ev.length, events:ev, next, nextTime: next ? hm(next.s) : '' };
}
window.BenchCal = { mount, eventsOn, summary, addQuick, version:1 };
'''

quick = r'''
/* add a single timed event from outside (Home note: "add to calendar") */
function addQuick(opts) {
  const { title, date, time, mins: len, notes } = opts;
  refresh();
  const it = { id:uid(), kind:'calevent', created:Date.now(), type:'event', title:String(title || 'Event').slice(0, 120), notes:notes || '', color:TYPE_COLOR.event, startDate:date, endDate:date,
    timed:true, startTime:time, endTime:fromMins(Math.min(1439, mins(time) + (len || 60))), repeat:'none', repeatEnd:null };
  if (mins(time) + (len || 60) > 1439) it.endTime = '23:59';
  H.Store.put(it, true); refresh();
  return it;
}
'''

js = f"""/* BenchSide Calendar tool: day, list and connect views, event/experiment/booking/prep editor,
 * lab hours, holidays (needs a network), and the day's to-dos (shared with the note on Home).
 * Events are Store docs of kind "calevent"; settings are one "calconfig" doc. Everything draws inside a
 * shadow root so none of its styles touch the rest of the app. Exposes window.BenchCal. */
(function () {{
'use strict';
let H = null;
{icons}
{helpers}
{consts}
{state_block}
{holi}
{sched}
function toast(msg) {{ H.toast(msg); }}
{layers}
{wheel}
{datep}
{mainr}
{navitem}
function newPhase(kind, name = '', hours) {{ return {{ id:uid(), kind, name, hours: hours ?? (kind === 'hands' ? 1 : 10), dayLater:false }}; }}
{editor.replace("const newPhase = (kind, name = '', hours) => ({ id:uid(), kind, name, hours: hours ?? (kind === 'hands' ? 1 : 10), dayLater:false });","")}
{prot}
{settings}
{connect}
{quick}
{wire.replace('__CSS__', json.dumps(open('css_final.css').read()))}
}})();
"""
# the file's own helper sections reference these; fix leftover
js=js.replace("const allOcc = (from, to, filter) => S.items.filter(filter || (() => true)).flatMap(it => occOf(it, from, to));\nconst isRepeat = it => it.type === 'event' && it.repeat && it.repeat !== 'none';\nfunction toast","const allOcc = (from, to, filter) => S.items.filter(filter || (() => true)).flatMap(it => occOf(it, from, to));\nconst isRepeat = it => it.type === 'event' && it.repeat && it.repeat !== 'none';\nfunction toast",1)
open('calendar.js','w').write(js)
print(len(js))
