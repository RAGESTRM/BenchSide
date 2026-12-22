// Tablet layout plans (docs/js/boards-wide.js) must match the boards: one entry per block of each tool's <main>.
import { readFileSync } from "node:fs";
const wide = readFileSync(new URL("../docs/js/boards-wide.js", import.meta.url), "utf8"), gen = readFileSync(new URL("../docs/js/boards-gen.js", import.meta.url), "utf8");
const PLANS = Function("return " + /const PLANS = (\{[\s\S]*?\n  \});/.exec(wide)[1])(), VOID = /^(input|br|hr|img|path|rect|circle|line|ellipse|polyline|polygon|stop|use)$/;
export function mains(html) { // each <main> as a small tree of tags
  const out = [], st = []; let m; const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  while ((m = re.exec(html))) {
    if (m[1]) { while (st.length && st.pop().tag !== m[2]); continue; }
    const n = { tag: m[2], kids: [] }; if (st.length) st[st.length - 1].kids.push(n); if (m[2] === "main") out.push(n);
    if (!/\/$/.test(m[3]) && !VOID.test(m[2])) st.push(n);
  }
  return out;
}
const boards = {}; Function("BSBoards", gen)({ register: (name, b) => { boards[name] = b; } }); const bad = [];
for (const [name, plan] of Object.entries(PLANS)) {
  const b = boards[name]; if (!b) { bad.push(name + ": no such board"); continue; }
  const ms = mains(b.html || b.tpl || b.template || ""); if (ms.length !== plan.length) bad.push(`${name}: ${ms.length} screens, ${plan.length} in the plan`);
  ms.forEach((m, i) => { const p = plan[i]; if (!p) return; if (p.length !== m.kids.length) bad.push(`${name} screen ${i + 1}: ${m.kids.length} blocks, ${p.length} in the plan`);
    p.forEach((l, j) => { const k = m.kids[j]; if (Array.isArray(l) && k && k.kids.length !== l.length) bad.push(`${name} screen ${i + 1}, block ${j + 1}: ${k.kids.length} parts, ${l.length} in the plan`); }); });
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
console.log(`OK: tablet plans match ${Object.keys(PLANS).length} boards`);
