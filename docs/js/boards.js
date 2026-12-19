/* BenchSide 2.8.1: runs the approved mockup boards as app screens, so a screen looks exactly like its board.
   Each board is its markup + styles + logic (generated into js/boards-gen.js by scripts/port_boards.py).
   A board renders into its own shadow root, so the app's older styles cannot change it and its styles stay inside. */
(function () {
  "use strict";
  const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ESC[c]);
  const EVENTS = { onclick: "click", onchange: "change", oninput: "change" };

  class DCLogic {
    constructor(p) { this.props = p || {}; this.state = {}; this.W = 390; }
    setState(u) {
      const n = typeof u === "function" ? u(this.state) : u;
      this.state = Object.assign({}, this.state, n);
      if (this.__host) this.__host.schedule();
    }
  }
  window.DCLogic = DCLogic;

  /* Dark theme: the boards are drawn in light. In dark mode every colour on a board is mapped the way the app's
     own dark theme is built: page and cards go near-black, pastel tints become deep tints of the same hue, ink and
     lines flip, and accents are lifted so they read on black. Illustrations (liquids, caps) keep their colours. */
  const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";
  const darkCache = {};
  function darkHex(hex) {
    const k = hex.toUpperCase(); if (darkCache[k]) return darkCache[k];
    let h6 = k.slice(1); if (h6.length === 3) h6 = h6.split("").map(c => c + c).join("");
    const r = parseInt(h6.slice(0, 2), 16) / 255, g = parseInt(h6.slice(2, 4), 16) / 255, b = parseInt(h6.slice(4, 6), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sat = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    let L = l, S = sat;
    if (sat < 0.12) { L = l >= 0.97 ? 0.1 : l >= 0.9 ? 0.055 : 1 - l; S = sat * 0.5; }
    else if (l >= 0.8) { L = 0.1 + (1 - l) * 0.9; S = sat * 0.5; }
    else if (l <= 0.22) { L = 0.88; S = sat * 0.25; }
    else if (l < 0.5) { L = Math.min(0.72, l + 0.25); }
    const q = L < 0.5 ? L * (1 + S) : L + S - L * S, p2 = 2 * L - q;
    const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const to = v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0");
    return (darkCache[k] = "#" + (S === 0 ? to(L) + to(L) + to(L) : to(f(h + 1 / 3)) + to(f(h)) + to(f(h - 1 / 3))).toUpperCase());
  }
  const toDark = str => str.replace(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g, darkHex);

  const defs = {};
  const compiled = {};
  function compile(name) {
    if (!compiled[name]) { const t = document.createElement("template"); t.innerHTML = defs[name].html; compiled[name] = t.content; }
    return compiled[name];
  }
  function lookup(scope, path) {
    path = path.trim();
    if (path === "true") return true;
    if (path === "false") return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    const parts = path.split(".");
    let v;
    for (let i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (let k = 1; k < parts.length && v != null; k++) v = v[parts[k]];
    return v;
  }
  const RX = /\{\{([^}]+)\}\}/g;
  const whole = s => { const m = /^\s*\{\{([^}]+)\}\}\s*$/.exec(s); return m ? m[1] : null; };
  const fill = (s, scope) => s.replace(RX, (_, p) => { const v = lookup(scope, p); return v == null ? "" : String(v); });

  function renderNodes(nodes, scope, ctx) {
    let out = "";
    for (const n of nodes) out += renderNode(n, scope, ctx);
    return out;
  }
  function renderNode(n, scope, ctx) {
    if (n.nodeType === 3) return esc(fill(n.nodeValue, scope));
    if (n.nodeType !== 1) return "";
    const tag = n.localName;
    if (tag === "sc-for") {
      const list = lookup(scope, whole(n.getAttribute("list")) || "") || [];
      const as = n.getAttribute("as") || "item";
      let out = "";
      list.forEach((item, i) => { out += renderNodes(n.childNodes, scope.concat([{ [as]: item, $index: i }]), ctx); });
      return out;
    }
    if (tag === "sc-if") {
      const v = lookup(scope, whole(n.getAttribute("value")) || "");
      return v ? renderNodes(n.childNodes, scope, ctx) : "";
    }
    let attrs = "";
    for (const a of Array.from(n.attributes)) {
      const name = a.name;
      if (name.startsWith("hint-")) continue;
      const ev = EVENTS[name.toLowerCase()];
      if (ev) {
        const fn = lookup(scope, whole(a.value) || "");
        if (typeof fn === "function") { ctx.handlers.push(fn); attrs += ` data-dc-${ev}="${ctx.handlers.length - 1}"`; }
        continue;
      }
      attrs += ` ${name}="${esc(fill(a.value, scope))}"`;
    }
    if (VOID.has(tag)) return `<${tag}${attrs}>`;
    return `<${tag}${attrs}>${renderNodes(n.childNodes, scope, ctx)}</${tag}>`;
  }

  function syncAttrs(a, b) {
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if ((a.localName === "input" || a.localName === "textarea" || a.localName === "select") && a.getRootNode().activeElement !== a) {
      const v = b.getAttribute("value");
      if (v != null && a.value !== v) a.value = v;
      if (a.type === "checkbox") a.checked = b.hasAttribute("checked");
    }
  }
  function morph(live, next) {
    const L = Array.from(live.childNodes), N = Array.from(next.childNodes);
    for (let i = 0; i < N.length; i++) {
      const a = L[i], b = N[i];
      if (!a) { live.appendChild(b); continue; }
      if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { live.replaceChild(b, a); continue; }
      if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; continue; }
      syncAttrs(a, b);
      morph(a, b);
    }
    for (let i = N.length; i < L.length; i++) L[i].remove();
  }

  class Host {
    constructor(el, name, props) {
      this.el = el; this.name = name;
      this.root = el.shadowRoot || el.attachShadow({ mode: "open" });
      const def = defs[name];
      this.root.innerHTML = `<style></style><div class="dc-root"></div>`;
      this.style = this.root.querySelector("style"); this.css = def.css; this.theme();
      this.box = this.root.querySelector(".dc-root");
      const C = def.make(DCLogic);
      this.c = new C(props || {});
      this.c.__host = this;
      this.persist = (props && props.persist) || null; this.key = props && props.storeKey; this.onRender = (props && props.onRender) || null;
      if (this.persist && this.key) { try { const saved = JSON.parse(localStorage.getItem(this.key) || "null"); if (saved) this.persist.forEach(k => { if (k in saved) this.c.state[k] = saved[k]; }); } catch (e) { /* keep the board's defaults */ } }
      this.handlers = [];
      this.pending = false;
      const fire = (type, e) => {
        let t = e.target;
        while (t && t !== this.box) {
          if (t.dataset && t.dataset["dc" + type[0].toUpperCase() + type.slice(1)] != null) {
            const fn = this.handlers[+t.dataset["dc" + type[0].toUpperCase() + type.slice(1)]];
            if (fn) { fn(e); this.flush(); }
            return;
          }
          t = t.parentNode;
        }
      };
      this.box.addEventListener("click", e => fire("click", e));
      this.box.addEventListener("input", e => fire("change", e));
      this.box.addEventListener("change", e => { if (e.target.localName === "select") fire("change", e); });
      this.render();
      if (this.c.componentDidMount) this.c.componentDidMount();
    }
    theme() { this.dark = isDark(); this.style.textContent = BASE_CSS + (this.dark ? ":host{color-scheme:dark}" + toDark(this.css) : this.css); }
    schedule() { if (this.pending || this.dead) return; this.pending = true; requestAnimationFrame(() => { if (this.pending) this.render(); }); }
    flush() { if (this.pending) this.render(); }
    render() {
      this.pending = false;
      if (this.dead) return;
      this.c.W = this.el.clientWidth || 390;
      const vals = this.c.renderVals();
      if (!vals.appBack) vals.appBack = () => window.BSApp && BSApp.back();
      if (!vals.appMenu) vals.appMenu = () => window.BSApp && BSApp.menu();
      const ctx = { handlers: [] };
      let html = renderNodes(compile(this.name).childNodes, [vals], ctx);
      if (this.dark) html = toDark(html);
      this.handlers = ctx.handlers;
      const t = document.createElement("template");
      t.innerHTML = html;
      morph(this.box, t.content);
      if (this.persist && this.key) {
        const pick = {}; this.persist.forEach(k => { pick[k] = this.c.state[k]; });
        const js = JSON.stringify(pick);
        if (js !== this.saved) { this.saved = js; try { localStorage.setItem(this.key, js); } catch (e) { /* storage full or off */ } }
      }
      if (this.onRender) { try { this.onRender(this.c.state); } catch (e) { console.warn("board hook", e); } }
    }
    destroy() { this.dead = true; if (this.c.componentWillUnmount) this.c.componentWillUnmount(); }
  }

  const BASE_CSS = ":host{all:initial;display:block;position:absolute;inset:0;font-family:'Figtree',system-ui,sans-serif;-webkit-font-smoothing:antialiased}" +
    ".dc-root{position:absolute;inset:0}.dc-root>*{width:100% !important;height:100% !important}button{font-family:inherit}" +
    "*:focus-visible{outline:3px solid #965A0B;outline-offset:2px}";

  let current = null;
  new MutationObserver(() => { if (current) { current.theme(); current.render(); } window.dispatchEvent(new Event("bs-theme")); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.BSBoards = {
    register(name, def) { defs[name] = def; },
    has(name) { return !!defs[name]; },
    mount(el, name, props) {
      this.unmount();
      el.querySelectorAll(".bs-board").forEach(n => n.remove());
      const box = document.createElement("div");
      box.className = "bs-board";
      el.insertBefore(box, el.firstChild);
      current = new Host(box, name, props);
      return current.c;
    },
    unmount() { if (current) { current.destroy(); current = null; } },
    current() { return current ? current.c : null; },
    refresh() { if (current) current.schedule(); },
    color(hex) { return isDark() ? darkHex(hex) : hex; }
  };
})();
