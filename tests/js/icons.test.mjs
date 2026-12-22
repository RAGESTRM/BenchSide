import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = f => readFileSync(new URL("../../" + f, import.meta.url), "utf8");
globalThis.window = globalThis;
for (const f of ["icons", "art-flask", "art"]) (0, eval)(read(`docs/js/${f}.js`));
const ids = [...read("docs/index.html").matchAll(/^ {2}\{ id: "(\w+)", href: "[^"]+", sec: "/gm)].map(m => m[1]);

test("every tool has an icon and a drawing, and none is broken", () => {
  assert.ok(ids.length >= 27, "tools found: " + ids.length);
  for (const id of ids) {
    assert.ok(BSIcons.ids.includes(id), "no icon for " + id); assert.ok(BSArt.has(id), "no drawing for " + id);
    for (const s of [BSIcons.inner(id), BSArt.inner(id)]) assert.ok(s.length > 60 && !/NaN|undefined|Infinity|null/.test(s), id);
    const art = BSArt.inner(id); for (const [, r] of art.matchAll(/url\(#([^)]+)\)/g)) assert.ok(art.includes(`id="${r}"`), `${id} uses a missing ${r}`);
  }
});
test("boards only ask for icons and drawings that exist, and dots are never invisible", () => {
  const g = read("docs/js/boards-gen.js");
  for (const [, i] of g.matchAll(/d=\\?"@(\w+)/g)) assert.ok(BSIcons.has(i), i);
  for (const [, i] of g.matchAll(/data-art=\\?"(\w+)/g)) assert.ok(BSArt.has(i), i);
  const out = BSIcons.expand('<svg width="28" stroke="#123456"><path d="@plates"></path></svg>');
  assert.match(out, /color="#123456"/); assert.ok(!out.includes("@"));
  // a dot is a line of no length: without round ends nothing is drawn (this is how Plate maps lost its wells)
  for (const [svg] of g.matchAll(/<svg [^>]*>(?:(?!<\/svg>).)*h\.01(?:(?!<\/svg>).)*<\/svg>/gs)) assert.ok(svg.includes("stroke-linecap"), svg.slice(0, 160));
});
