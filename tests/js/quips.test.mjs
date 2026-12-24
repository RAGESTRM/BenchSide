import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => delete mem[k] };
const set = (k, v) => { mem["benchside." + k] = JSON.stringify(v); };
const Q = createRequire(import.meta.url)("../../docs/js/quips.js"); const { BSNotice } = createRequire(import.meta.url)("../../docs/js/kit.js");
const day = (y, m, d, h = 10) => new Date(y, m - 1, d, h), ids = (d, r = "") => Q.today(d, r).map(x => x.id);

test("movable days land on the right date", () => {
  for (const [y, m, d] of [[2027, 3, 28], [2028, 4, 16], [2029, 4, 1], [2030, 4, 21]]) assert.ok(ids(day(y, m, d)).includes("easter"), "Easter " + y);
  for (const [y, m, d] of [[2027, 2, 6], [2028, 1, 26], [2029, 2, 13], [2030, 2, 3]]) assert.ok(ids(day(y, m, d)).includes("lunar"), "Lunar New Year " + y);
  assert.ok(ids(day(2027, 10, 29), "in").includes("diwali")); assert.ok(ids(day(2027, 3, 22), "in").includes("holi")); assert.ok(ids(day(2027, 9, 12), "in").includes("onam"));
  assert.ok(ids(day(2026, 11, 26), "us").includes("thanks")); assert.ok(!ids(day(2026, 11, 26), "in").includes("thanks"));
  const eid = (y, m, r) => Array.from({ length: 31 }, (_, i) => i + 1).filter(d => day(y, m, d).getMonth() === m - 1 && Q.today(day(y, m, d), r).some(x => /^eid/.test(x.id)));
  assert.deepEqual(eid(2027, 3, "gulf"), [9, 10]); assert.deepEqual(eid(2027, 3, "in"), [10, 11]); assert.deepEqual(eid(2027, 5, "gulf"), [16, 17]);
});
test("a list of dates that has run out says nothing", () => { for (let i = 0; i < 366; i++) { const l = ids(new Date(2034, 0, 1 + i, 9), "in"); assert.ok(!l.includes("diwali") && !l.includes("holi") && !l.includes("onam")); } });
test("local days stay local", () => { assert.ok(ids(day(2027, 1, 26), "in").includes("republic")); assert.ok(!ids(day(2027, 1, 26), "north").includes("republic")); assert.ok(ids(day(2026, 12, 2), "gulf").includes("uae"));
  assert.equal(Q.region("Asia/Kolkata"), "in"); assert.equal(Q.region("Asia/Dubai"), "gulf"); assert.equal(Q.region("America/New_York"), "us"); assert.equal(Q.region("Australia/Sydney"), "south"); assert.equal(Q.region("Nowhere"), ""); });
test("birthdays: first in line, 29 February included, and the next one is found", () => {
  assert.equal(Q.nextBirthday(+day(2026, 1, 1)), 0); set("bday", { d: 25, m: 12 }); assert.deepEqual(ids(day(2026, 12, 25)).slice(0, 2), ["birthday", "christmas"]);
  assert.equal(Q.nextBirthday(+day(2026, 12, 25, 8)), +day(2026, 12, 25, 9)); assert.equal(Q.nextBirthday(+day(2026, 12, 25, 10)), +day(2027, 12, 25, 9));
  set("bday", { d: 29, m: 2 }); assert.ok(Q.isBirthday(day(2027, 2, 28))); assert.ok(!Q.isBirthday(day(2028, 2, 28))); assert.ok(Q.isBirthday(day(2028, 2, 29))); set("bday", { d: "x", m: 99 }); assert.equal(Q.birthday(), null); delete mem["benchside.bday"];
});
test("holiday wishes can be turned off, science days stay", () => { set("feasts", false); assert.deepEqual(ids(day(2026, 12, 25)), []); assert.deepEqual(ids(day(2027, 3, 14)), ["pi"]); assert.equal(Q.hello(day(2026, 12, 25)), ""); set("feasts", true); assert.equal(Q.hello(day(2026, 12, 25)), "Merry Christmas"); });
test("every line fits, is unique, and leaves nothing unfilled", () => {
  const home = Q.HOME.map(x => x.t).concat(Q.DAYS.flatMap(x => x.home), Q.BIRTHDAY.home), note = Q.NOTICE.map(x => x.t).concat(Q.DAYS.flatMap(x => x.notice), Q.BIRTHDAY.notice, Object.values(BSNotice.LINES).flat());
  assert.equal(new Set(home).size, home.length); for (const t of home) { assert.ok(t.includes("{n}") || /\.$/.test(t), t); assert.ok(Q.fill(t, day(2027, 1, 2)).replace("{n}", "").length <= 72, t); assert.ok(!/[{}]/.test(Q.fill(t, day(2027, 1, 2)).replace("{n}", "")), t); assert.ok(!/—/.test(t), t); }
  for (const t of note) { assert.ok(t.length <= 80, t); assert.ok(!/—|undefined/.test(t) && !/[{}]/.test(t.replace("{name}", "")), t); }
});
test("every hour of a whole year has ordinary lines, for every part of the world", () => {
  for (const r of ["in", "gulf", "us", "north", "south", ""]) for (let i = 0; i < 366; i++) for (const h of [0, 4, 6, 11, 12, 15, 18, 22, 23]) { const c = Q.ctx(new Date(2027, 0, 1 + i, h), r); assert.ok(Q.HOME.filter(x => x.when(c)).length >= 18, r + i + h); assert.ok(Q.NOTICE.some(x => x.when(c))); }
});
test("notifications follow the day they go off on, keep the fact as the title, and do not repeat the day's line", () => {
  set("noticeStyle", "fun"); const xmas = Q.DAYS.find(x => x.id === "christmas").notice; let hits = [], n = 0;
  for (let i = 0; i < 400; i++) { delete mem["benchside.noticeSeen"]; const w = BSNotice.words({ key: "k" + i, at: +day(2026, 12, 25, 9) + i * 1000, kind: "timer", name: "Trypsin", total: 3e5 }); assert.equal(w.title, "Trypsin is done · 5:00"); if (xmas.includes(w.text)) n++; }
  assert.ok(n > 160 && n < 320, "share " + n); delete mem["benchside.noticeSeen"];
  for (let i = 0; i < 30; i++) { const w = BSNotice.words({ key: "q" + i, at: +day(2026, 12, 25, 11) + i * 1000, kind: "timer", name: "x", total: 1e3 }); if (xmas.includes(w.text)) hits.push(w.text); } assert.equal(new Set(hits).size, hits.length);
  for (let i = 0; i < 200; i++) { const w = BSNotice.words({ key: "e" + i, at: +day(2026, 10, 31, 9) + i * 1000, kind: "event", name: "Lab meeting", lead: "in 15 minutes" }); assert.ok(!/timer/i.test(w.text), w.text); }
  set("noticeStyle", "plain"); assert.equal(BSNotice.words({ key: "p", at: +day(2026, 12, 25), kind: "timer", name: "x" }).text, "BenchSide"); set("noticeStyle", "fun");
});
