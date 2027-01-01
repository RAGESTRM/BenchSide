/* Swipe sideways between the pages of the taskbar: Home, Protocols, Tools, the pinned tool and, in the classic layout, Settings. The page follows the finger with the next one beside it.
 * Only on an upright phone, or a window of that shape. On tablets, computers and a phone on its side pages change by tapping the taskbar
 * (her decision, 30 Dec 2026); nothing here listens to scrolling there.
 * The page beside it is a still copy (kept when that page was last left); the real one is drawn underneath once the slide has landed. */
(function () {
  "use strict";
  const MAIN = ["home", "protocols", "tools"], $ = s => document.querySelector(s), cache = new Map(), calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const quickHref = () => { const a = document.getElementById("quickTab"); return a ? a.getAttribute("href").slice(1) : ""; };
  const list = () => { const q = quickHref(); const l = q && !MAIN.includes(q) && q !== "settings" ? MAIN.concat(q) : MAIN.slice(); if (tabFor("settings")) l.push("settings"); return l; };
  const tabFor = r => document.querySelector(`nav.tabs a[data-tab="${r}"]`), isTool = r => !MAIN.includes(r) && r !== "settings";
  const isBoard = () => document.body.classList.contains("board");
  const parts = () => isBoard() ? Array.from(document.querySelectorAll("#bsScreen>.bs-board,#bsScreen>.bs-lab")) : [$("#top"), $("#main")].filter(Boolean);
  const W = () => BSFit.w(), unit = () => BSFit.w() / innerWidth;
  const STILL = "*{animation:none!important;transition:none!important}";
  const css = document.createElement("style");
  /* The notebook paper lies still and what is on it moves: every page here, live or copied, gives up its own paper for the length of a swipe. */
  css.textContent = `.swl{position:fixed;top:0;bottom:0;left:var(--rail,0px);right:0;z-index:21;overflow:hidden;background:none;will-change:transform,opacity;pointer-events:none;contain:strict}
#bsScreen>.swl{position:absolute;left:0;z-index:0}body nav.tabs{z-index:30!important}
.swl *{animation:none!important;transition:none!important}.swl header.top,.swl #main{display:block!important}.swl header.top{background:none!important;border-color:transparent!important}.swl .wrap{max-width:min(var(--col),1680px)}.swl .bs-board,.swl .bs-lab{position:absolute;inset:0;transform:none!important;background:none!important}
.swq{display:flex;align-items:center;justify-content:center;gap:9px;height:76px;font-size:20.5px;font-weight:700;letter-spacing:-.04em}.swq span{display:grid;padding:3px;border:2px solid var(--out);border-radius:10px;background:color-mix(in srgb,var(--c) 20%,var(--surface));color:color-mix(in srgb,var(--c) 82%,var(--ink));transform:rotate(-4deg)}.swq svg{width:27px;height:27px;display:block}
.swhead{padding:16px;font-size:42px;line-height:1.05;font-weight:700;letter-spacing:-.04em}
/* .ready: a page behind a tab lies still. Its paper is already drawn behind it, so a finger can pick it up without the whole screen being painted again */html.ready #bsScreen,html.swiping #bsScreen{background:var(--paper) var(--bg)!important}/* only while it moves: a page that stays a layer of its own keeps its sheets and buttons below the taskbar */html.swiping :is(header.top,#main,#bsScreen>.bs-board,#bsScreen>.bs-lab){will-change:transform,opacity}
/* clipped at the body too: otherwise a page that moves makes the document wider, and its paper is painted again on every frame */html.ready,html.swiping,html.ready body,html.swiping body{overflow-x:clip}html.nosel{user-select:none;-webkit-user-select:none}html.swiping header.top,html.swiping #bsScreen>.bs-board,html.swiping #bsScreen>.bs-lab{background:none!important}html.swiping header.top{border-color:transparent!important}html.swiping :is(header.top,#main,#bsScreen>.bs-board,#bsScreen>.bs-lab){will-change:transform,opacity;animation:none!important}`;
  document.head.appendChild(css);
  const LIE = ".dc-root,.dc-root>div:not([role=dialog]),.bs-side{background:transparent!important}", BARE = LIE + ".dc-root>div>header,.bs-side>header,.dc-root .bs-split>header{background:transparent!important;border-bottom-color:transparent!important}";
  /* Makes the page on screen ready to be picked up (see .ready). */
  function lie(on) {
    document.documentElement.classList.toggle("ready", on); if (!on || !isBoard()) return;
    const b = $("#bsScreen>.bs-board,#bsScreen>.bs-lab"), q = b && b.shadowRoot; if (q && !q.querySelector("style[data-bare=lie]")) { const st = document.createElement("style"); st.dataset.bare = "lie"; st.textContent = LIE; q.appendChild(st); }
  }

  /* A still copy of the page on screen, drawings included. */
  function copy(nodes = parts()) {
    const box = document.createElement("div"); box.style.cssText = "position:absolute;inset:0";
    const fill = (from, to) => { // what cloneNode leaves out: inner layers (shadow roots) at any depth, and what is drawn on canvases
      const A = [from, ...from.querySelectorAll("*")], B = [to, ...to.querySelectorAll("*")];
      A.forEach((n, i) => {
        const m = B[i]; if (!m || !n.localName) return;
        if (n.localName === "canvas") try { if (n.width) m.getContext("2d").drawImage(n, 0, 0); } catch (e) { /* a drawing that can't be copied stays empty */ }
        if (/^(input|select|textarea)$/.test(n.localName)) { if (/^(checkbox|radio)$/.test(n.type)) { m.checked = n.checked; m.removeAttribute("id"); m.removeAttribute("name"); } else if (n.type !== "file") m.value = n.value; }
        if (n.shadowRoot && !m.shadowRoot) try {
          const r = m.attachShadow({ mode: "open" }); n.shadowRoot.childNodes.forEach(k => { if (!(k.dataset && k.dataset.bare)) { const q = k.cloneNode(true); r.appendChild(q); if (q.localName) fill(k, q); } });
          const st = document.createElement("style"); st.textContent = STILL + BARE; r.appendChild(st); r.adoptedStyleSheets = n.shadowRoot.adoptedStyleSheets;
        } catch (e) { /* that part stays empty */ }
      });
    };
    nodes.forEach(p => { const c = p.cloneNode(true); c.style.removeProperty("display"); c.style.transform = c.style.opacity = c.style.clipPath = c.style.visibility = ""; c.classList.remove("pg-push", "pg-pop", "pg-fade", "pg-in"); c.removeAttribute("inert"); fill(p, c); box.appendChild(c); });
    return box;
  }
  const plain = () => !(window.BSBack && BSBack.depth()) && !document.querySelector("#sheetBg,#swBg,#pfBg,#welcome,#splash");
  const deepBoard = () => { const b = $("#bsScreen>.bs-board"), r = b && b.shadowRoot; return MAIN.includes(route()) && !!(r && r.querySelector("header button[aria-label^='Back']")); };
  let side = {}, landing = null; // the copy that is on screen until the real page is drawn under it
  /* Runs just before a new page is drawn. The app then clears away every tool screen it finds, so the waiting copies step out first. */
  function keep(r) {
    document.querySelectorAll(".swl").forEach(l => { if (l !== landing && (l.dataset.r === route() || l.parentNode !== document.body || !l.dataset.r)) l.remove(); }); side = {};
    const c = cache.get(r); if (c && c.key === key(r) && !touched && !isTool(r)) return; // nobody touched it since its picture was made
    if (list().includes(r) && !(isBoard() && deepBoard())) try { cache.set(r, { box: copy(), key: key(r) }); } catch (e) { cache.delete(r); }
  }
  let touched = true; ["click", "input", "change", "keydown", "scroll", "wheel"].forEach(k => addEventListener(k, e => { if (e.isTrusted && !(e.target && e.target.closest && e.target.closest("nav.tabs"))) touched = true; }, { capture: true, passive: true }));
  let changes = 0; Store.subs.add(() => { changes++; });
  const key = r => [innerWidth, innerHeight, BSFit.w(), BSFit.h(), document.documentElement.dataset.theme, document.documentElement.style.cssText.length, pref("tint", ""), pref("font", ""), pref("timeFmt", ""), pref("userName", ""), window.BSTubi ? BSTubi.on() : "", pref("look", ""), pref("look", "") === "yours" ? JSON.stringify(pref("lookMine", "")) : "", isTool(r) ? "" : changes].join("|");
  /* A copy that fits the screen as it is now: turned, resized, in half a split screen, with other text or colours. */
  let drawing = false;
  function fresh(r) {
    const c = cache.get(r), k = key(r); if (c && c.key === k) return true; const typed = document.activeElement; drawing = true; let ok = false;
    try { ok = drawAside(r, n => cache.set(r, { box: copy(n), key: k })); } catch (e) { ok = false; } drawing = false;
    if (typed && typed !== document.activeElement && typed.isConnected && typed !== document.body) try { typed.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
    if (!ok && c && c.key !== k) cache.delete(r); return ok;
  }

  /* All tabs wait as copies. The two neighbours lie right over the page, fully see-through: a browser paints what lies on the screen before
     anything else, but leaves what waits beside it for later, and on a tablet later was too late (an empty page slid in). The others wait beside it. */
  const park = (l, near, side) => { l.style.opacity = near ? "0" : ""; l.style.transform = near ? "none" : `translate3d(${side * 100}%,0,0)`; };
  let mountT = 0;
  const home = () => isBoard() ? $("#bsScreen") : document.body;
  function layerFor(r) {
    const l = document.createElement("div"); l.className = "swl"; l.dataset.r = r; park(l, true, 1); l.setAttribute("aria-hidden", "true"); l.inert = true;
    if (fresh(r)) l.appendChild(cache.get(r).box);
    else { const t = !isTool(r) ? null : (quickTool() || {}).t; l.innerHTML = t ? `<div class="swq" style="${cv(t.hue || "g8")}"><span>${t.icon || ""}</span>${esc(t.hdr || t.title)}</div>` : `<div class="swhead">${{ protocols: "Protocols", tools: "Tools", settings: "Settings" }[r] || ""}</div>`; }
    l.dataset.k = key(r);
    return l;
  }
  function unmount() { document.querySelectorAll(".swl").forEach(l => l.remove()); side = {}; }
  function mount() {
    if (g || busy || d) { settle(400); return; } const l = list(), i = l.indexOf(route()); if (i < 0 || (isBoard() && deepBoard())) { unmount(); return; }
    if (document.querySelector("#splash")) { settle(800); return; }
    const at = home(), have = new Map(); document.querySelectorAll(".swl").forEach(x => { if (x.parentNode === at && x.dataset.r && x.dataset.r !== l[i] && l.includes(x.dataset.r) && x.dataset.k === key(x.dataset.r) && !have.has(x.dataset.r)) have.set(x.dataset.r, x); else x.remove(); }); side = {};
    // one page at a time, the nearest first, and the phone gets a breath in between
    const want = l.filter(r => r !== l[i]).sort((a, b) => Math.abs(l.indexOf(a) - i) - Math.abs(l.indexOf(b) - i)), next = want.find(r => !have.has(r)); let x = null; if (next) { x = layerFor(next); have.set(next, x); }
    have.forEach((n, r) => { const k = l.indexOf(r) - i; park(n, Math.abs(k) === 1, k < 0 ? -1 : 1); if (Math.abs(k) === 1) side[k] = n; }); if (x) at.appendChild(x); lie(true); if (want.some(r => !have.has(r))) settle(60);
  }
  /* The still copy of a page behind a tab, if there is a true one: already waiting beside the screen, or kept. */
  function waiting(r) {
    let x = Array.from(document.querySelectorAll(".swl")).find(n => n.dataset.r === r && n.dataset.k === key(r) && n.parentNode === home() && !n.querySelector(":scope>.swq,:scope>.swhead")); if (x) return x;
    const c = cache.get(r); if (!c || c.key !== key(r)) return null; x = layerFor(r); home().appendChild(x); return x;
  }
  const settle = (ms = 320) => { clearTimeout(mountT); mountT = setTimeout(() => (window.requestIdleCallback || setTimeout)(mount, { timeout: 500 }), ms); };

  /* A page that slides in stands finished: no title rolling in, no tiles popping up on the way. */
  function arrived() { [document.documentElement, ...parts().map(p => p.shadowRoot)].forEach(r => { if (r) r.getAnimations(r === document.documentElement ? { subtree: true } : undefined).forEach(a => { const n = a.effect && a.effect.target; if (n && n.closest && (n.closest("nav.tabs") || n.closest(".swl"))) return; try { if (isFinite(a.effect.getComputedTiming().endTime)) a.finish(); } catch (e) { /* already over */ } }); }); }
  let g = null, busy = null, quiet = false;
  const tabOf = r => { const l = Array.from(document.querySelectorAll("nav.tabs a")), n = isTool(r) ? "quick" : r; return Math.max(0, l.findIndex(a => a.dataset.tab === n)); };
  /* A page that has been scrolled must not show through its own header while the header has no paper. */
  function clip(on) {
    if (!on) { const m = $("#main"); if (m) m.style.clipPath = ""; }
    if (!isBoard()) { const m = $("#main"), t = $("#top"); if (m) m.style.clipPath = on && scrollY > 2 && t ? `inset(${Math.max(0, BSFit.rect(t).bottom - BSFit.rect(m).top)}px -40px -200px -40px)` : ""; return; }
    const b = $("#bsScreen>.bs-board,#bsScreen>.bs-lab"), r = b && b.shadowRoot; if (!r) return; const h = r.querySelector("header");
    r.querySelectorAll("main,.noscroll,.bs-side main").forEach(n => { if (!on) { if (n.dataset.swc) { n.style.clipPath = ""; delete n.dataset.swc; } return; } if (n.scrollTop > 2 && h) { const y = BSFit.rect(h).bottom - BSFit.rect(n).top; if (y > 0) { n.style.clipPath = `inset(${y}px 0 0 0)`; n.dataset.swc = 1; } } });
    let st = r.querySelector("style[data-bare='1']"); if (on && !st) { st = document.createElement("style"); st.dataset.bare = 1; st.textContent = BARE; r.appendChild(st); } else if (!on && st) st.remove();
  }
  /* Pages moved by finger. V: the page on screen may be a copy (V.els) while the page really drawn (V.real) waits unseen. The real one is only
     changed once the finger has been gone for a moment, so several swipes in a row are nothing but moving pictures. */
  let V = null; const REST = 420;
  /* Under the finger a page is moved by turning the clock of a paused animation. Setting its style instead makes the browser look at every
     single thing inside the page again, on every frame (173 of them on Home, against 4). */
  const movers = new Map(), FAR = 6000;
  function put(els, x) {
    els.forEach(p => { let a = movers.get(p); if (!x) { if (a) { a.cancel(); movers.delete(p); } p.style.transform = "none"; return; }
      if (!a) { a = p.animate([{ transform: `translate3d(${-FAR}px,0,0)` }, { transform: `translate3d(${FAR}px,0,0)` }], { duration: 2 * FAR, fill: "both" }); a.pause(); movers.set(p, a); } a.currentTime = FAR + x; });
  }
  const loose = () => { movers.forEach(a => a.cancel()); movers.clear(); }, seen = (els, on) => els.forEach(p => { p.style.opacity = on ? "1" : "0"; });
  const elsOf = r => { if (r === V.real.r) return V.real.els; let x = Array.from(document.querySelectorAll(".swl")).find(n => n.dataset.r === r && n.dataset.k === key(r) && n.parentNode === home()) || waiting(r); if (!x) { x = layerFor(r); home().appendChild(x); } return [x]; };
  // only these pages are on screen; every other one goes back to waiting, unseen (a quick second swipe catches the last page still on its way out)
  const only = keep => [V.real.els, ...Array.from(document.querySelectorAll(".swl")).filter(n => n.style.opacity !== "0" && !V.real.els.includes(n)).map(n => [n])].forEach(x => { if (!keep.includes(x[0])) { put(x, 0); seen(x, false); } });
  const hold = () => { V.runs.forEach(a => a.cancel()); V.runs = []; clearTimeout(V.timer); };
  function start() {
    const l = list(), at = V ? V.at : route(), i = l.indexOf(at); if (i < 0 || (busy && !busy.virtual) || !plain() || (!V && isBoard() && deepBoard())) return false;
    clearTimeout(mountT); let base = 0;
    if (V) { if (V.runs.length) base = shift(V.els[0]); hold(); only(V.els); busy = null; }
    else { if (Array.from(document.querySelectorAll(".swl")).some(x => x.dataset.k !== key(x.dataset.r) || x.parentNode !== home())) unmount(); V = { real: { r: at, els: parts() }, at, els: parts(), runs: [], timer: 0 }; clip(true); document.documentElement.classList.add("swiping"); }
    g = { l, i, from: at, parts: V.els, to: null, dir: 0, next: null, base, x: base, dx: 0, w: W() }; put(g.parts, base); return true;
  }
  function aim(dir) {
    if (g.dir === dir) return; if (g.next) { seen(g.next, false); put(g.next, 0); } g.next = null; g.dir = dir; g.to = g.l[g.i + dir] || null; if (!g.to) return;
    g.next = elsOf(g.to); const x = g.next.find(n => n.classList.contains("swl")); if (x) g.w = x.offsetWidth || W(); put(g.next, g.x + dir * g.w || .01); seen(g.next, true);
  }
  let raf = 0;
  function paint() { raf = 0; if (!g) return; put(g.parts, g.x || .01); if (g.next) put(g.next, g.x + g.dir * g.w || .01); if (window.BSPill && g.to) BSPill.lean(g.x / g.w, tabOf(g.to)); }
  // caught while it was still gliding in: the rest of its way melts into the finger's
  function move(dx) { if (!g) return; g.dx = dx; const x = g.base * (g.base * dx < 0 ? Math.max(0, 1 - Math.abs(dx) / (g.w * 0.3)) : 1) + dx; if (x) aim(x < 0 ? 1 : -1); g.x = g.to ? Math.max(-g.w, Math.min(g.w, x)) : x / (1 + Math.abs(x) / 90); if (!raf) raf = requestAnimationFrame(paint); }

  /* A spring that takes over at the speed of the finger and never overshoots. Returns the places it passes, one every 1/60 s. */
  function spring(from, to, v) {
    const k = 0.0235, d = from - to, out = []; for (let t = 0; t < 620; t += 1000 / 60) { let y = (d + (v + k * d) * t) * Math.exp(-k * t); if (y * d < 0) y = 0; out.push(to + y); if (t && Math.abs(y) < 1) break; } out.push(to); return out;
  }
  function end(go, v = 0) {
    if (!g) return; if (raf) { cancelAnimationFrame(raf); paint(); } let tail = null, tdir = 0;
    if (go && g.dx && g.dir !== (g.dx < 0 ? 1 : -1)) { tail = g.next; tdir = g.dir; g.next = null; aim(g.dx < 0 ? 1 : -1); if (tail === g.next) tail = null; } const s = g; // a quick flick on, before the last page was in place
    g = null; go = go && !!s.next; if (window.BSPill) BSPill.lean(null); let ms = 0, over = false;
    if (!calm()) {
      const xs = spring(s.x, go ? -s.dir * s.w : 0, v), o = { duration: ms = (xs.length - 1) * 1000 / 60, easing: "linear", fill: "both" }, run = (els, off) => els.forEach(p => V.runs.push(p.animate(xs.map(x => ({ transform: `translate3d(${x + off}px,0,0)` })), o)));
      run(s.parts, 0); if (s.next) run(s.next, s.dir * s.w); if (tail) run(tail, tdir * s.w);
    }
    if (go) { const at = tabOf(s.to), nav = $("nav.tabs"); document.querySelectorAll("nav.tabs a").forEach((a, i) => a.setAttribute("aria-current", i === at ? "page" : "false")); if (nav) nav.style.setProperty("--tab", at); haptic("tap"); if (isTool(s.to) !== isTool(s.from)) Tide.set(isTool(s.to)); document.documentElement.dataset.pg = s.to; V.at = s.to; V.els = s.next; }
    const still = () => { // the pages lie still: the one on screen in its place, the other one unseen
      if (over || !V || g) return; over = true; hold(); loose(); put(V.els, 0); seen(V.els, true); only(V.els); if (V.at === V.real.r) { back(); return; } V.timer = setTimeout(land, REST);
    };
    busy = { virtual: true, hold: true, finish() { still(); if (V) land(true); } }; if (ms) V.timer = setTimeout(still, ms); else still();
  }
  /* The page that is really there is on screen again. */
  function back() { hold(); loose(); clip(false); V.real.els.forEach(p => { p.style.transform = p.style.opacity = ""; }); document.documentElement.classList.remove("swiping"); const then = V.then; V = null; busy = null; settle(); if (then) then(); }
  /* Now the page on screen is drawn for real, under its own picture. */
  function land(now) {
    if (!V) return; if (!now && d) { V.timer = setTimeout(land, 160); return; } if (V.at === V.real.r) { back(); return; } // a finger is down: it may be the next swipe
    const s = V, l = s.els[0]; hold(); loose(); quiet = true; landing = l; busy = { finish() {} };
    const landed = () => {
      removeEventListener("hashchange", landed); clearTimeout(guard); V = null; s.real.els.forEach(p => { p.style.transform = p.style.opacity = ""; });
      // the page that was just drawn stands finished: no title rolling in, no tiles popping up for a second time
      arrived(); clip(false); document.documentElement.classList.remove("swiping"); if (l.parentNode !== home()) home().appendChild(l); quiet = false; busy = null; side = {}; landing = null; touched = false;
      requestAnimationFrame(() => requestAnimationFrame(() => { l.remove(); settle(); })); if (s.then) s.then();
    }, guard = setTimeout(landed, 900);
    addEventListener("hashchange", landed); navTab = true; const a = tabFor(isTool(s.at) ? "quick" : s.at); location.hash = a ? a.getAttribute("href").slice(1) : s.at;
  }
  /* A page change without a finger: a tap in the bar, a tool that opens, the way back. Both pages move side by side over paper that
     lies still, and the bar stays on top. Only finished layers move (transform, played by the graphics chip), so nothing that is being
     worked out meanwhile can make them stutter. Not with View Transitions: in the Android app's web view those let the whole page go black for a moment.
       ready   the page behind a tab already waits as a still copy: it slides in at once, the real one is drawn under it when it has landed
       other   a still copy of the old page leaves while the new page, just drawn, comes in
     draw() makes the new page. bar: the change comes from the taskbar. False: nothing slides, and the caller draws it plainly. */
  const EASE = "cubic-bezier(.3,.74,.1,1)", lasts = () => Math.round(Math.min(480, 380 + Math.max(0, innerWidth - 600) * 0.12));
  const shift = n => { const t = getComputedStyle(n).transform; return t && t !== "none" ? new DOMMatrixReadOnly(t).m41 : 0; };
  function play(n, from, to, ms, more) { const a = n.animate([Object.assign({ transform: `translate3d(${from}px,0,0)` }, more && more[0]), Object.assign({ transform: `translate3d(${to}px,0,0)` }, more && more[1])], { duration: ms, easing: EASE, fill: "both" }); a.id = "bs-slide"; return a; }
  function slide(dir, draw, from, bar) { // dir: "push" (from the right), "pop" (from the left), "fade"
    if (V && !quiet) { document.querySelectorAll(".swl").forEach(x => { park(x, true, 1); }); back(); } // the app went somewhere by itself in the middle of a swipe
    if (calm() || document.hidden || g || document.querySelector("#splash,#welcome")) return false;
    const to = route(), way = dir === "pop" ? -1 : 1, root = document.documentElement, l = list();
    let old = null; if (busy) { if (busy.pass && bar && l.includes(to) && busy.first !== to) old = busy.pass(); else busy.finish(); } // tapped again on the way: the page that was coming in now leaves
    clearTimeout(mountT); const real = old ? old.real : parts(), first = old ? old.first : from, runs = old ? old.runs : [], ms = lasts();
    const x0 = old ? old.x : 0, outs = old ? [old.layer] : real; let layer = null, over = false, timer = 0, held = false;
    const lift = () => { clip(true); root.classList.add("swiping"); };
    const tidy = () => { clearTimeout(timer); clip(false); runs.forEach(a => a.cancel()); real.forEach(p => { p.style.visibility = ""; }); root.classList.remove("swiping"); };
    if (bar && dir !== "fade" && l.includes(to) && l.includes(first) && !(isBoard() && deepBoard())) layer = waiting(to);
    if (old && !layer) { old.layer.remove(); real.forEach(p => { p.style.visibility = ""; }); runs.forEach(a => a.cancel()); landing = null; }
    if (layer) { // the picture of the page is ready
      held = true; document.querySelectorAll(".swl").forEach(x => { if (x !== layer && !outs.includes(x) && x.style.opacity !== "0" && Math.abs(shift(x)) < 1) x.remove(); }); layer.style.opacity = "1"; lift(); if (old) real.forEach(p => { p.style.visibility = "hidden"; });
      const w = layer.offsetWidth || W(); outs.forEach(p => runs.push(play(p, x0, x0 - way * w, ms))); runs.push(play(layer, x0 + way * w, 0, ms)); layer.style.transform = "none";
      const at = tabOf(to), nav = $("nav.tabs"); document.querySelectorAll("nav.tabs a").forEach((a, i) => a.setAttribute("aria-current", i === at ? "page" : "false")); if (nav) nav.style.setProperty("--tab", at); if (isTool(to) !== isTool(first)) Tide.set(isTool(to)); root.dataset.pg = to;
      const finish = () => {
        if (over) return; over = true; clearTimeout(timer); quiet = true; landing = layer; held = false; keep(first); tidy(); if (old) old.layer.remove(); draw(); arrived(); touched = false;
        if (layer.parentNode !== home()) home().appendChild(layer); quiet = false; busy = null; landing = null; side = {}; const seen = layer; requestAnimationFrame(() => requestAnimationFrame(() => { seen.remove(); settle(); }));
      };
      busy = { finish, first, get hold() { return held; }, bar: true, pass() { over = true; clearTimeout(timer); const x = shift(layer), q = { real, first, runs, layer, x }; runs.splice(0).forEach(a => { if (a.effect.target === layer) a.cancel(); else runs.push(a); }); layer.style.transform = `translate3d(${x}px,0,0)`; busy = null; if (old) old.layer.remove(); return q; } };
      runs[runs.length - 1].onfinish = finish; timer = setTimeout(finish, ms + 700); return true;
    }
    let box; try { box = copy(); } catch (e) { return false; } // the old page, as it is now, scrolled where it is
    if (l.includes(from) && !(isBoard() && deepBoard())) cache.set(from, { box, key: key(from) }); const y = isBoard() ? 0 : scrollY, at = scrolled(parts(), box);
    unmount(); draw(); arrived(); touched = false; if (route() !== to && !document.querySelector("#main,#bsScreen")) return true;
    layer = document.createElement("div"); layer.className = "swl"; layer.setAttribute("aria-hidden", "true"); layer.inert = true; box.style.cssText = "position:absolute;top:0;left:0;right:0;min-height:100%"; layer.appendChild(box); home().appendChild(layer); layer.scrollTop = y; at.forEach(([n, t, x]) => { n.scrollTop = t; n.scrollLeft = x; });
    const now = parts(), w = layer.offsetWidth || W(); lift();
    if (dir === "fade") { runs.push(play(layer, 0, 0, 150, [{ opacity: 1 }, { opacity: 0 }])); now.forEach(p => runs.push(play(p, 0, 0, 230, [{ opacity: 0 }, { opacity: 1 }]))); }
    else { runs.push(play(layer, 0, -way * w, ms)); now.forEach(p => runs.push(play(p, way * w, 0, ms))); }
    const finish = () => { if (over) return; over = true; tidy(); layer.remove(); busy = null; settle(); };
    busy = { finish }; runs[runs.length - 1].onfinish = finish; timer = setTimeout(finish, ms + 700); return true;
  }
  /* Where the inner lists of the old page are scrolled to, so that its copy leaves from the same place. */
  function scrolled(nodes, box) {
    const out = [], go = (a, b) => { const A = [a, ...a.querySelectorAll("*")], B = [b, ...b.querySelectorAll("*")]; A.forEach((n, i) => { if (!B[i] || B[i].localName !== n.localName) return; if (n.scrollTop || n.scrollLeft) out.push([B[i], n.scrollTop, n.scrollLeft]); if (n.shadowRoot && B[i].shadowRoot) { const p = Array.from(n.shadowRoot.children).filter(k => !k.dataset.bare), q = Array.from(B[i].shadowRoot.children); p.forEach((k, m) => q[m] && go(k, q[m])); } }); };
    try { nodes.forEach((n, i) => box.children[i] && go(n, box.children[i])); } catch (e) { /* it leaves from its top */ } return out;
  }
  /* To a neighbour without a finger: the arrow keys. */
  function step(dir) {
    if (busy) { busy.finish(); return false; } const l = list(), to = l[l.indexOf(route()) + dir]; if (g || !to || !l.includes(route()) || !plain() || (isBoard() && deepBoard())) return false;
    const a = tabFor(isTool(to) ? "quick" : to); navTab = true; location.hash = a ? a.getAttribute("href").slice(1) : to; return true;
  }

  /* What a sideways drag already means something else on. */
  function mine(e, touch) {
    for (const n of e.composedPath()) {
      if (n === document || n === window) break; if (n.nodeType !== 1) continue;
      if (/^(canvas|iframe)$/.test(n.localName) || n.matches("[type=range],[role=slider],[role=dialog],[data-noswipe]")) return false;
      if ((/^(input|textarea|select)$/.test(n.localName) || n.isContentEditable) && (!touch || n.matches(":focus"))) return false; // a box that is being typed in keeps its finger; otherwise a swipe may start on it
      const c = getComputedStyle(n); if (/^(none|pan-y)$/.test(c.touchAction)) return false;
      if (/auto|scroll/.test(c.overflowX) && n.scrollWidth > n.clientWidth + 4 && n !== document.documentElement && n !== document.body) return false;
    }
    return true;
  }
  const phone = matchMedia("(max-width:599px) and (orientation:portrait)");
  let d = null; // the drag being watched
  const drop = () => { d = null; };
  function down(e, x, y, touch) {
    d = null; const inBar = e.composedPath().some(n => n.localName === "nav"); if (busy && !(busy.bar && inBar) && !(busy.virtual && touch && !inBar)) busy.finish(); if (!phone.matches || g || (!quiet && !list().includes(route())) || (!V && !mine(e, touch))) return; // a swipe may follow hard on another const E = 18; if (touch && (x < E || x > innerWidth - E)) return; // the phone's own back gesture starts there
    d = { x, y, x0: x, el: e.composedPath()[0], on: false, touch, t: performance.now(), px: x, v: 0 };
  }
  function drag(e, x, y) {
    if (!d) return; const dx = x - d.x, dy = y - d.y;
    if (!d.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drop(); if (V && busy) busy.finish(); return; }
      if (Math.abs(dx) < (d.touch ? 10 : 14) || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (busy && !busy.virtual && e.cancelable !== false) { if (d.touch) e.preventDefault(); return; } // the last page is just landing: hold on to this swipe
      if (e.cancelable === false || !start()) { drop(); return; } if (d.touch) e.preventDefault(); d.on = true; if (!d.touch) document.documentElement.classList.add("nosel"); // claimed at once, or the browser starts scrolling with it
      d.x = x; try { getSelection().removeAllRanges(); } catch (err) { /* nothing selected */ } return;
    }
    if (e.cancelable) e.preventDefault(); const now = performance.now(), dt = Math.max(1, now - d.t); d.v = d.v * 0.4 + (x - d.px) / dt * 0.6; d.t = now; d.px = x; move((x - d.x) * unit());
  }
  function up() {
    document.documentElement.classList.remove("nosel"); if (!d) return; const s = d; d = null; if (!s.on && V && busy) busy.finish(); /* a tap: the page has to be there for it */ if (!s.on || !g) return; const v = performance.now() - s.t > 90 ? 0 : s.v, way = (s.px - s.x0) * unit(), far = Math.abs(way) > Math.min((g.w || W()) * 0.25, 200), flick = Math.abs(v) > 0.25 && Math.sign(v) === Math.sign(way) && Math.abs(way) > 14, back = Math.abs(v) > 0.35 && Math.sign(v) !== Math.sign(way);
    end((far && !back) || flick, Math.max(-4, Math.min(4, v * unit())));
    if (!s.touch) { const stop = c => { c.preventDefault(); c.stopPropagation(); }; addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 60); }
  }
  /* The finger's events go on arriving at whatever it first touched, even if that page has been redrawn since: listen there. */
  const tm = e => { if (d && d.touch) drag(e, e.touches[0].clientX, e.touches[0].clientY); }, off = n => { ["touchmove", "touchend", "touchcancel"].forEach((k, i) => n.removeEventListener(k, [tm, te, tc][i])); };
  const te = e => { off(e.currentTarget); if (d && d.touch) up(); }, tc = e => { off(e.currentTarget); if (d && d.on && g) end(false); drop(); };
  addEventListener("touchstart", e => {
    if (e.touches.length > 1) { if (d && d.on && g) end(false); drop(); return; } down(e, e.touches[0].clientX, e.touches[0].clientY, true);
    if (d) { d.el.addEventListener("touchmove", tm, { passive: false }); d.el.addEventListener("touchend", te); d.el.addEventListener("touchcancel", tc); }
  }, { passive: true });
  addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0) down(e, e.clientX, e.clientY, false); }, { passive: true });
  addEventListener("pointermove", e => { if (d && !d.touch && e.pointerType === "mouse") { if (!(e.buttons & 1)) { up(); return; } drag(e, e.clientX, e.clientY); } });
  addEventListener("pointerup", e => { if (d && !d.touch && e.pointerType === "mouse") up(); });
  addEventListener("dragstart", e => { if (d) e.preventDefault(); });
  // a finger comes down on a tab: its page is painted while the tap is still under way
  addEventListener("pointerdown", e => { const a = !busy && !g && e.target.closest && e.target.closest("nav.tabs a[data-tab]"); if (!a) return; const r = a.dataset.tab === "quick" ? quickHref() : a.dataset.tab, x = r !== route() && Array.from(document.querySelectorAll(".swl")).find(n => n.dataset.r === r); if (x) park(x, true, 1); }, { passive: true, capture: true });
  document.addEventListener("gotpointercapture", e => { if (d && !d.on && !(d.touch && e.composedPath()[0] === d.el)) drop(); }, true); // something on the page is being dragged; a touch always belongs to what it landed on
  let sum = 0, wt = 0, rest = false, tv = 0;
  const wheel = e => { // the page follows two fingers on the trackpad as well
    clearTimeout(wt); wt = setTimeout(() => { if (g && !d) end(Math.abs(g.x) > Math.min(g.w * 0.2, 100), 0); sum = 0; rest = false; }, 110);
    if (rest) { e.preventDefault(); return; } if (e.ctrlKey || (!sum && Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5)) return;
    if (!sum && !V && (!list().includes(route()) || !mine(e))) return; e.preventDefault(); const px = e.deltaX * (e.deltaMode ? 16 : 1); sum -= px; if (!g && (Math.abs(sum) < 6 || !start())) return;
    tv = tv * 0.5 - px / 16 * 0.5; move(sum * unit()); if (g.to && Math.abs(g.x) > Math.min(g.w * 0.42, 340)) { rest = true; end(true, Math.max(-3, Math.min(3, tv))); sum = 0; } // one swipe is one page, however long it coasts
  };
  // Both make the browser ask before it scrolls, so they are only there while swiping is. The empty one says up front that a touch may be claimed.
  const claim = () => {}, tune = () => { ["touchmove", "wheel"].forEach((k, i) => { const f = i ? wheel : claim; removeEventListener(k, f); if (phone.matches) addEventListener(k, f, { passive: false }); }); if (!phone.matches) { clearTimeout(wt); sum = 0; rest = false; if (g) end(false); drop(); } };
  phone.addEventListener("change", tune); tune();
  addEventListener("keydown", e => {
    if (!phone.matches || (e.key !== "ArrowRight" && e.key !== "ArrowLeft") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || isTool(route())) return;
    const a = document.activeElement; if (a && a !== document.body && a !== $("#bsScreen>.bs-board")) return; if (step(e.key === "ArrowRight" ? 1 : -1)) e.preventDefault();
  });

  const stale = () => { if (!g && !busy) { unmount(); settle(350); } };
  let was = ""; addEventListener("resize", () => { const n = innerWidth + "x" + innerHeight; if (n !== was) { was = n; stale(); } }); addEventListener("orientationchange", () => setTimeout(stale, 250)); ["bs-theme", "bs-look"].forEach(k => addEventListener(k, stale));
  addEventListener("hashchange", () => { if (!list().includes(route())) lie(false); if (!quiet && !busy) { unmount(); settle(600); } });
  settle(700); addEventListener("bs-splash-end", () => settle(1500));
  /* The page the person sees while it is not yet the one the app is on ("" at rest), and rush(): make it so now, then go on. */
  const rush = then => { if (g) { g.dx = 0; end(false); } if (!V) { then(); return; } V.then = then; hold(); only(V.els); if (V.at === V.real.r) back(); else land(true); };
  window.BSSwipe = { rush, get on() { return phone.matches; }, get seen() { return V ? V.at : ""; }, keep, stale, step, slide, get sliding() { return !!busy; }, get hold() { return !!(busy && busy.hold); }, clear: unmount, order: list, get quiet() { return quiet; }, get drawing() { return drawing; }, get showing() { return Array.from(document.querySelectorAll(".swl")).filter(l => { if (l.style.opacity === "0") return false; const q = l.getBoundingClientRect(), o = parseFloat(getComputedStyle(l).left) || 0; return q.left < innerWidth - 2 && q.right > (l.parentNode === document.body ? o : l.parentNode.getBoundingClientRect().left) + 2; }).length; }, get cached() { return Array.from(cache.keys()); } };
})();
