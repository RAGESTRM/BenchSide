// Gel / Blot and Photo Measure: their own engine checks, and one ladder list shared with the Ladders tool.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = p => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const engine = (file, name) => {
  const src = read(file), end = src.indexOf("/* Fallbacks for the hooks"); assert.ok(end > 0, "engine block not found in " + file);
  const box = vm.createContext({ console }); vm.runInContext(src.slice(0, end), box); return vm.runInContext("globalThis." + name, box);
};

for (const [file, name] of [["docs/js/gel.js", "GelEngine"], ["docs/js/photo-measure.js", "MeasureEngine"]]) {
  test(name + " passes its own checks", () => {
    const r = engine(file, name).selfTest(); assert.ok(r.length >= 30);
    assert.equal(r.filter(x => !x.pass).map(x => x.name).join("; "), "");
  });
}

test("the gel tool and the Ladders tool list the same ladders", () => {
  const gel = read("docs/js/gel.js"), i = gel.indexOf("window.BENCH_LADDERS = ["), list = vm.runInNewContext(gel.slice(gel.indexOf("[", i), gel.indexOf("];", i) + 1));
  const head = read("tools/parts/ladders_head.js"), own = vm.runInNewContext("(() => {" + head.slice(head.indexOf("const LCOL"), head.indexOf("const nf =")) + "; return LADDERS; })()");
  assert.equal(JSON.stringify(list), JSON.stringify(own));
});
