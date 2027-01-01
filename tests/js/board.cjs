// Loads one tool screen (design/NAME.dc.html) without a browser, so that a test can set its numbers and read what it would show.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), root = path.join(__dirname, "../..");
class DCLogic { constructor(p) { this.props = p || {}; } setState(o, cb) { this.state = Object.assign({}, this.state, typeof o === "function" ? o(this.state) : o); if (cb) cb(); } forceUpdate() {} }
module.exports = (name, extra = [], app = null) => {
  const html = fs.readFileSync(path.join(root, "design", name + ".dc.html"), "utf8"), a = html.indexOf(">", html.indexOf("data-dc-script")) + 1, src = html.slice(a, html.indexOf("</script>", a));
  const win = { BSApp: app }, store = {}, noop = () => {}; Object.assign(win, { window: win, DCLogic, console, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop, requestAnimationFrame: noop, cancelAnimationFrame: noop, addEventListener: noop, removeEventListener: noop, performance, navigator: {},
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, matchMedia: () => ({ matches: false, addEventListener: noop }), document: { addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({ style: {}, getContext: () => null }), documentElement: { style: {}, dataset: {} } } });
  const ctx = vm.createContext(win), run = f => vm.runInContext(fs.readFileSync(path.join(root, "docs/js", f), "utf8"), ctx, { filename: f });
  ["core.js", "reagents.js"].forEach(run); extra.forEach(run);
  const names = [...new Set([...src.matchAll(/^(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]))];
  vm.runInContext(src + "\n;globalThis.__x={" + names.map(n => `get ${n}(){return ${n}}`).join(",") + "};", ctx, { filename: name });
  const X = ctx.__x, c = new X.Component({}); c.state = c.state || {}; return { X, c, win };
};
