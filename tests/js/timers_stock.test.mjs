import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import vm from "node:vm"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url), load = require("./board.cjs"), J = x => JSON.parse(JSON.stringify(x));
const src = f => fs.readFileSync(new URL("../../docs/" + f, import.meta.url), "utf8");
const timer = o => Object.assign({ id: "t1", name: "Gel", col: 0, total: 300000, left: 300000, endAt: Date.now() + 297000 }, o);

test("TIM-1: one more minute leaves the set time alone", () => {
  let st = { timers: [timer()] }; const w = {}; const ctx = { window: w, console, Date, Math, JSON, Object, localStorage: { getItem: () => JSON.stringify(st), setItem: (k, v) => { st = JSON.parse(v); } }, document: { addEventListener() {} }, setInterval() {}, setTimeout() {} };
  const line = src("js/running.js").split("\n").find(l => l.includes("tim: k =>") && l.includes("+ 6e4")).split(" // ")[0]; const before = st.timers[0].endAt;
  const f = vm.runInNewContext("const board=(n,f)=>f(S);({" + line + "}).tim", { S: st, Date, Math }); f("t1");
  assert.equal(st.timers[0].total, 300000); assert.ok(Math.abs(st.timers[0].endAt - before - 60000) < 50);
});
test("TIM-1: Edit and Save with nothing changed keeps the timer running, also with a part of a second", () => {
  for (const total of [300000, 337600]) {
    const { c } = load("Timer"); const t = timer({ total, left: total }); c.state.timers = [t]; c.state.menuFor = "t1"; const v = c.renderVals();
    const edit = (v.menu || v.items || []).find(m => m.label === "Edit"); assert.ok(edit, "menu"); edit.go(); const e = c.renderVals(); assert.match(e.eNote, /without stopping/); e.saveEdit();
    assert.equal(c.state.timers[0].endAt, t.endAt); assert.equal(c.state.timers[0].total, total);
    c.state.menuFor = "t1"; c.renderVals().menu.find(m => m.label === "Edit").go(); c.setState({ eM: 9 }); c.renderVals().saveEdit(); assert.equal(c.state.timers[0].endAt, 0); assert.equal(c.state.timers[0].total % 1000, 0);
  }
});
test("TIM-2: an alarm follows the clock into another time zone, a snoozed one does not", () => {
  const was = process.env.TZ;
  try {
    process.env.TZ = "Asia/Kolkata"; const d = new Date(Date.now() + 3 * 3600e3); d.setSeconds(0, 0); const at = +d, h = d.getHours(), m = d.getMinutes(); process.env.TZ = "Asia/Dubai"; new Date().getHours();
    const { c } = load("Timer"); c.state.alarms = [{ id: "a", h, m, name: "", on: true, ringAt: at }, { id: "b", h, m, name: "", on: true, snoozed: true, ringAt: at }]; c.tick();
    const [a, b] = c.state.alarms, r = new Date(a.ringAt); assert.equal(r.getHours(), h); assert.equal(r.getMinutes(), m); assert.notEqual(a.ringAt, at); assert.equal(b.ringAt, at); const once = a.ringAt; c.tick(); assert.equal(c.state.alarms[0].ringAt, once);
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
});
test("PRO-5: a run types into its own tables", () => {
  const { c, win } = load("Protocols"); let saved = null; win.BSApp = Object.assign(win.BSApp || {}, { put() {}, saveRun(o) { saved = o; return "r1"; } });
  const s = src("../design/Protocols.dc.html"); assert.ok(/own\[ci\] = t; this\.setState\(\{ runCells/.test(s)); assert.ok(s.includes("cells: s.runCells || {}"));
  assert.ok(!s.slice(s.indexOf("v.runTables ="), s.indexOf("v.runTables =") + 700).includes("editItem")); assert.ok(src("index.html").includes('"clocks", "runCells"')); assert.equal(typeof J(c.state.runCells), "object");
});
const cal = () => { const s = src("js/calendar.js"), g = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a))); const pre = s.split("\n").filter(l => /^const (pad|ymd|P|addD|mins|fromMins)\b/.test(l)).join("\n") + "\n" + s.split("\n").filter(l => /^function (pad|ymd|P|addD)\b/.test(l)).join("\n"); return vm.runInNewContext(pre + "\n" + g("const overnight = ", "function hex2rgb") + ";({overnight,moveEnd,moveStart})", { Date, Math, String, Number, Object }); };
test("CAL-1: 22:00 to 1:00 ends on the next day", () => {
  const { overnight, moveEnd, moveStart } = cal(), F = { type: "event", timed: true, startDate: "2027-01-31", endDate: "2027-01-31", startTime: "22:00", endTime: "23:00" };
  const a = Object.assign({}, F, moveEnd(F, "01:00")); assert.equal(a.endDate, "2027-02-01"); assert.equal(a.endTime, "01:00"); assert.ok(overnight(a));
  const back = Object.assign({}, a, moveEnd(a, "23:30")); assert.equal(back.endDate, "2027-01-31");
  const early = Object.assign({}, a, moveStart(a, "09:00")); assert.deepEqual([early.endDate, early.endTime], ["2027-01-31", "12:00"]);
  const late = Object.assign({}, F, moveStart(F, "23:30")); assert.deepEqual([late.endDate, late.endTime], ["2027-02-01", "00:30"]);
  const same = Object.assign({}, F, moveEnd(F, "22:00")); assert.deepEqual([same.endDate, same.endTime], ["2027-01-31", "23:00"]);
});
const store = () => { const w = {}, core = (require("../../docs/js/core.js"), globalThis.BenchCore); const X = new Proxy({}, { get: () => () => "" }); w.BSExp = { _: { $: () => null, $$: () => [], ico: () => "", I: {}, pl: () => "", num: v => (v === "" || v == null ? NaN : core.toNumber(v)), seg: () => "", importSheet() {}, csv() {}, fileName() {}, X }, T: {} };
  vm.runInNewContext(src("js/exp-store.js"), { window: w, BenchCore: core, addEventListener() {}, document: { addEventListener() {}, createElement: () => ({ style: {} }), head: { append() {}, appendChild() {} }, getElementById: () => null }, Date, Math, console, setTimeout, setInterval() {} }); return w.BSExp.store; };
test("STK-1: dates are read or left empty, never guessed", () => {
  const { readDate } = store(); const C = { "Jun-27": "2027-06-30", "June 2027": "2027-06-30", "06/27": "2027-06-30", "05/2027": "2027-05-31", "2027-02": "2027-02-28", "02/2028": "2028-02-29", "31/05/2027": "2027-05-31", "05/31/2027": "2027-05-31", "31 May 2027": "2027-05-31", "31-May-27": "2027-05-31", "May 31, 2027": "2027-05-31", "May 3rd, 2027": "2027-05-03", "2027-05-31T00:00": "2027-05-31", "EXP 06/2027": "2027-06-30", "JUN27": "2027-06-30", "27-Jun": "2027-06-27?", "05/06": "", "soon": "", "31/02/2027": "", "12": "", "45000": "", "": "" };
  for (const [k, v] of Object.entries(C)) if (k !== "27-Jun") assert.equal(readDate(k), v, k); assert.equal(readDate("27-Jun"), "");
});
test("STK-2, STK-3: amounts are read cell by cell", () => {
  const { readAmount, readStock } = store(); const n = v => (readAmount(v) || {}).n;
  assert.equal(n("1,000"), 1000); assert.equal(n("1,5"), 1.5); assert.equal(n("2 bottles"), 2); assert.equal(n("0,500"), 0.5); assert.equal(n("1,234.5"), 1234.5); assert.equal(n("12,000,000"), 12e6); assert.equal(readAmount("two"), null); assert.equal(readAmount("-3"), null); assert.equal(readAmount("3/4"), null); assert.equal(readAmount("2 x 500 mL").rest, "x 500 mL");
  const z = readStock([["Name", "Amount", "Unit", "Warn at", "Expiry", "Notes"], ["Tips", "1,000", "", "200", "Jun-27", ""], ["Tween", "1,5", "mL", "2 bottles", "xx", "cold"]]), l = J(z.list || z.items || z.rows || z);
  assert.equal(l[0].amount, "1000"); assert.equal(l[0].expiry, "2027-06-30"); assert.equal(l[1].amount, "1.5"); assert.equal(l[1].low, "2"); assert.equal(l[1].expiry, ""); assert.match(l[1].notes, /cold\. Expiry: xx/);
});
/* ---- chunk 26 ---- */
test("TIM-3, 5, 6: how long ago, a question before running timers stop, the time at the tap", () => {
  const { c } = load("Timer"); const now = Date.now(); c.state.timers = [timer({ id: "a", endAt: now - 3 * 3600e3 - 5000 }), timer({ id: "b" })]; c.tick(); assert.match(c.renderVals().timers[0].sub, /^Finished 3 h ago · set 5:00/);
  c.state.banner = null; c.state.kebab = true; c.renderVals().menu.find(m => /Reset all/.test(m.label)).go(); assert.match(c.state.dlg.title, /Reset all timers/); assert.ok(c.state.timers[1].endAt); c.renderVals().dlgOk(); assert.ok(!c.state.timers[1].endAt); assert.equal(c.state.timers[0].left, 300000);
  Object.assign(c.state, { tab: 1, wStart: Date.now() - 1000, wAcc: 0 }); const v = c.renderVals(); const t0 = Date.now(); while (Date.now() - t0 < 60); v.watchMain(); assert.ok(c.state.wAcc >= 1055, String(c.state.wAcc));
});
test("NOT-2 to 5: bold, table to lines, Undo keeps the bar, Backspace joins", () => {
  const { c, X } = load("Notes"), n = X.blank("N"); n.blocks = [X.mkB("text", "ab"), X.mkB("text", "cd", { bold: true }), X.mkB("bullet", "ef")]; c.state.items = [n]; c.state.cur = n.id; c.state.screen = "count"; const B = () => c.state.items[0].blocks;
  assert.match(c.renderVals().blocks[1].ta, /font-weight:700/); c.joinUp(B()[1].id); assert.equal(B()[0].text, "abcd"); assert.equal(c.state.focusAt, "2"); c.renderVals(); c.joinUp(B()[1].id); assert.equal(B()[1].type, "text"); c.renderVals(); c.joinUp(B()[1].id); assert.equal(B()[0].text, "abcdef"); c.renderVals(); assert.equal(c.joinUp(B()[0].id), false);
  const t = X.mkB("table", ""); Object.assign(t, { rows: 2, cols: 2, cells: ["Ab", "Dilution", "GAPDH", "1:5000"] }); B().splice(0, B().length, t); c.state.act = t.id; c.state.sheet = "style"; const v = c.renderVals(), b = Object.values(v).filter(Array.isArray).flat().find(x => x && /Bullet/.test(x.label || x.name || "")); (b.go || b.pick)(); assert.deepEqual(J(B().map(x => [x.type, x.text])), [["bullet", "Ab · Dilution"], ["bullet", "GAPDH · 1:5000"]]);
  c.state.sheet = null; c.state.act = B()[1].id; const u = Object.values(c.renderVals()).filter(Array.isArray).flat().find(x => x && (x.aria || x.label) === "Undo"); u.go(); assert.equal(B().length, 1); assert.equal(c.state.act, B()[0].id);
});
test("CAL-2, CAL-4: lengths as written, a calendar file with its own reminder and notes", () => {
  const s = src("js/calendar.js"), a = s.indexOf("function parseDur"), p = vm.runInNewContext("(" + s.slice(a, s.indexOf("\n}", a) + 2) + ")"), near = (t, h) => assert.ok(Math.abs(p(t) - h) < 1e-9, t + " " + p(t));
  near("7.5 min", .125); near("1 h 30", 1.5); near("1h30m", 1.5); near("2 days", 48); near("1 day 4 h", 28); near("1:30", 1.5); near("1,5", 1.5); near("90 min", 1.5); near("1.5 hours", 1.5); near("1 week", 168); near("45m", .75); for (const t of ["overnight", "1 h 90", "5 x", "30 s", "1:75", "2 h 3 days", "h"]) assert.equal(p(t), null, t);
  const i = src("index.html"), from = i.indexOf("const icsFold"), f = vm.runInNewContext(i.slice(from, i.indexOf("\nfunction openCalSheet")) + ";taskIcs", { TextEncoder, newId: () => "x", Date, Math }), o = f("Split", "2027-01-05", "09:00", 60, "Use P9; 1:5 split, " + "µ".repeat(60), 30);
  assert.match(o, /TRIGGER:-PT30M/); assert.match(o, /DESCRIPTION:Use P9\\; 1:5 split\\,/); assert.ok(o.split("\r\n").every(l => Buffer.byteLength(l) <= 75)); assert.ok(!/VALARM/.test(f("a", "2027-01-05", "09:00", 60, "", -1)));
});
test("CAL-5, CAL-6: an experiment begins with its first step, a repeated event keeps its clock time", () => {
  const was = process.env.TZ; try { process.env.TZ = "America/New_York"; new Date().getHours();
    const st = {}, items = [{ id: "x", kind: "calevent", type: "experiment", title: "Seed", startDate: "2027-01-02", startTime: "09:00", endDate: "2027-01-02", phases: [{ kind: "hands", name: "a", hours: 1 }] }, { id: "n", kind: "calevent", type: "event", timed: true, title: "Night run", startDate: "2027-03-12", startTime: "22:00", endDate: "2027-03-13", endTime: "06:00", repeat: "daily" }];
    const el = () => ({ style: {}, classList: { add() {} }, appendChild() {}, setAttribute() {} }), w = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) }; w.window = w;
    const ctx = Object.assign(w, { console, Date, Math, JSON, Object, Array, Set, Map, setTimeout() {}, setInterval() {}, clearInterval() {}, localStorage: { getItem: k => st[k] ?? null, setItem() {} }, document: { addEventListener() {}, createElement: el, head: el(), body: el(), querySelector: () => null, documentElement: el() }, navigator: {} });
    vm.runInNewContext(src("js/calendar.js"), ctx); ctx.BenchCal.init({ Store: { list: () => items, get: k => k === "calconfig" ? { settings: { useLab: true, arrive: "09:00", leave: "18:00", weekends: "no" } } : null, put() {} }, toast() {}, dayList: () => ({ tasks: [] }), protocols: () => [] });
    assert.equal(ctx.BenchCal.eventsOn("2027-01-02").length, 0); const m = ctx.BenchCal.eventsOn("2027-01-04"); assert.equal(m.length, 1); assert.equal(new Date(m[0].s).getDate(), 4);
    const nights = ctx.BenchCal.eventsOn("2027-03-14").filter(e => e.id === "n").map(e => new Date(e.e).getHours()); assert.deepEqual(nights, [6, 6]);
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
});
