import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => delete mem[k] };
const set = (k, v) => { mem["benchside." + k] = JSON.stringify(v); };
const { BSTime, BSAlert, BSNotice } = createRequire(import.meta.url)("../../docs/js/kit.js");
const at = (h, m) => new Date(2026, 11, 24, h, m), NB = "\u00a0";

test("times in both formats, at the awkward hours", () => {
  set("timeFmt", "24"); assert.deepEqual([[0, 0], [0, 5], [9, 5], [12, 0], [23, 59]].map(([h, m]) => BSTime.clock(at(h, m))), ["00:00", "00:05", "09:05", "12:00", "23:59"]);
  set("timeFmt", "12"); assert.deepEqual([[0, 0], [0, 5], [9, 5], [12, 0], [23, 59]].map(([h, m]) => BSTime.clock(at(h, m)).replace(NB, " ")), ["12:00 AM", "12:05 AM", "9:05 AM", "12:00 PM", "11:59 PM"]);
  assert.equal(BSTime.range(at(9, 0), at(11, 30)).replaceAll(NB, " "), "9:00 – 11:30 AM"); assert.equal(BSTime.range(at(11, 30), at(13, 0)).replaceAll(NB, " "), "11:30 AM – 1:00 PM");
  assert.equal(BSTime.hour(0).replace(NB, " "), "12 AM"); assert.equal(BSTime.hour(24).replace(NB, " "), "12 AM");
});
test("same as phone follows what the phone reports", () => {
  set("timeFmt", "auto"); set("phone24", true); assert.equal(BSTime.clock(at(19, 1)), "19:01"); set("phone24", false); assert.equal(BSTime.clock(at(19, 1)), "7:01" + NB + "PM");
});
test("the Timer tool's old sound moves into the one setting, once", () => {
  delete mem["benchside.alert"]; set("board.Timer", { sound: "pulse" }); BSAlert.moveOld(); assert.equal(BSAlert.prefs().sound, "pulse"); set("board.Timer", { sound: "chime" }); BSAlert.moveOld(); assert.equal(BSAlert.prefs().sound, "pulse");
  set("alert", { sound: "soft", repeat: 6, vibrate: false }); const p = BSAlert.prefs(); assert.deepEqual([p.sound, p.seconds, p.vibrate, p.onSilent, "repeat" in p], ["soft", 45, false, true, false]); set("alert", { sound: "nonsense", seconds: 9999 }); assert.deepEqual([BSAlert.prefs().sound, BSAlert.prefs().seconds], ["beeps", 45]);
});
test("no line of a set comes back before the whole set was used", () => {
  for (const s of Object.keys(BSNotice.LINES)) { const n = BSNotice.LINES[s].length; for (let round = 0; round < 3; round++) { const seen = Array.from({ length: n }, () => BSNotice.next(s)); assert.equal(new Set(seen).size, n, s); } }
});
test("words: the fact is the title, picked once, and plain has no jokes", () => {
  set("timeFmt", "24"); set("noticeStyle", "fun"); const T = Date.now() + 6e4, base = { at: T, total: 3e5, name: "Trypsin", key: "tim-1", kind: "timer" };
  const a = BSNotice.words(base), b = BSNotice.words(base); assert.deepEqual(a, b); assert.equal(a.title, "Trypsin is done · 5:00"); assert.ok(BSNotice.LINES.timer.includes(a.text));
  const all = Object.values(BSNotice.LINES).flat();
  const kinds = [["alarm", {}], ["alarm", { name: "" }], ["timer", {}], ["timer", { name: "x".repeat(300) }], ["step", { step: 4, next: "Wash" }], ["step", { step: 9, last: true }], ["step", { name: "" }], ["cue", { name: "Sample 3" }], ["cue", { name: "" }], ["split", { name: "HEK293T" }], ["split", { name: "" }], ["event", { lead: "in 10 min", where: "14:00" }], ["booking", { name: "", lead: "now" }]];
  for (const style of ["fun", "plain"]) for (const hide of [false, true]) { set("noticeStyle", style); set("noticeHide", hide); kinds.forEach(([kind, x], i) => {
    const w = BSNotice.words(Object.assign({}, base, { kind, key: style + hide + i }, x)); for (const v of [w.title, w.text, w.big]) { assert.equal(typeof v, "string"); assert.ok(v && !/undefined|null|NaN|\{name\}/.test(v), kind + ": " + v); } assert.ok(w.title.length < 80, w.title);
    if (style === "plain") assert.ok(!all.some(l => w.big.includes(l)), w.big); if (hide) assert.ok(!/Trypsin|HEK|Sample 3|Wash/.test(w.title + w.big), w.title + w.big); }); }
  set("noticeStyle", "fun"); set("noticeHide", false); assert.equal(BSNotice.words(Object.assign({}, base, { kind: "step", key: "n", step: 4, next: "Wash twice" })).text, "Next: Wash twice");
});
