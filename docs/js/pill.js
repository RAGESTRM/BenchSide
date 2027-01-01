/* The taskbar as a glass pill (Settings > Taskbar > Shape). It is a coat over the same bar: the same five links, in the same order, with
 * the same taps. This file only adds what is painted: the liquid inside, and a glass bubble that lies on the page you are on.
 * With the shape set to "wave" nothing here is on the page.
 *   the bubble  slides to a tapped tab and stretches with its speed. That trip is worked out beforehand and played by the graphics
 *               chip (glide), so a page that is being drawn meanwhile can't make it stutter. Hold the bubble and drag it along the bar to go to another page
 *   the glass   while the bubble is held it is clear: what is under it grows, and it bends it at the rim
 *   the liquid  tips over when the bubble moves and settles again
 * --lx is where the bubble is, counted in tabs. Styles: "the glass pill" in index.html. Check: tools/checks/pill_tap.py. */
(function () {
  "use strict";
  const root = document.documentElement, nav = document.querySelector("nav.tabs"), box = nav && nav.querySelector(".in"); if (!nav) return;
  const read = () => { try { return JSON.parse(localStorage.getItem("benchside.barShape")) === "pill" ? "pill" : "wave"; } catch (e) { return "wave"; } };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, links = () => Array.from(box.querySelectorAll("a"));
  const at = () => links().findIndex(a => a.getAttribute("aria-current") === "page");
  const up = () => { const r = nav.getBoundingClientRect(); return r.height > r.width; }; // standing at the side on wide screens
  let inside = null, lens, glass, liquid, edge, size, on = false;
  // three springs: where the bubble is, how far it is lifted, how much the liquid tips
  const S = { x: { v: 0, x: 0, to: 0, k: 260, c: 22 }, lift: { v: 0, x: 0, to: 0, k: 420, c: 30 }, tip: { v: 0, x: 0, to: 0, k: 95, c: 9 } };
  let raf = 0, last = 0, lean = null;

  /* The bend. A small picture says for every point of the bubble where to look instead: nothing changes in
     the middle, and at the rim it looks sharply inwards, as thick glass does. The icon grows by itself, so it stays crisp. Browsers without it show clear glass that does not bend. */
  let bent = "";
  function bend() {
    if (!lens) return; const w = Math.round(lens.offsetWidth), h = Math.round(lens.offsetHeight), key = w + "x" + h; if (!w || !h || key === bent) return; bent = key;
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), d = x.createImageData(w, h), r = Math.min(w, h) / 2, MAX = 6, RIM = 10;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + 0.5 - w / 2, py = j + 0.5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), ax = Math.max(qx, 0), ay = Math.max(qy, 0), len = Math.hypot(ax, ay), deep = r - (len + Math.min(Math.max(qx, qy), 0));
      const e = Math.max(0, 1 - deep / RIM), pull = 6 * e * e, nx = len ? ax / len * Math.sign(px) : 0, ny = len ? ay / len * Math.sign(py) : 0;
      const o = (j * w + i) * 4, to = v => Math.round(127.5 + Math.max(-1, Math.min(1, v / MAX)) * 127.5); d.data[o] = to(-nx * pull); d.data[o + 1] = to(-ny * pull); d.data[o + 2] = 0; d.data[o + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    lens.querySelector("svg").innerHTML = `<filter id="plbend" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${MAX * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  }
  const now = new WeakMap(); function set(k, v, ...els) { els.forEach(e => { if (!e) return; let m = now.get(e); if (!m) now.set(e, m = {}); if (m[k] !== v) { m[k] = v; e.style.setProperty(k, v); } }); }
  function put() {
    if (!lens) return; const v = Math.min(1, Math.abs(S.x.v) / 16), l = S.lift.x;
    // on the few parts that use them, not on the bar: there every icon and letter would be looked at again, 60 times a second
    set("--lx", S.x.x.toFixed(4), lens, glass); set("--ls", (1 + v * 0.34 + l * 0.12).toFixed(4), lens, glass); set("--lq", (1 - v * 0.16 + l * 0.16).toFixed(4), lens, glass); set("--lift", Math.max(0, Math.min(1, l)).toFixed(3), lens, glass, ...links()); set("--tip", S.tip.x.toFixed(3) + "deg", liquid); const clear = l > 0.04; if (nav.classList.contains("clear") !== clear) nav.classList.toggle("clear", clear);
    links().forEach((a, i) => set("--near", Math.max(0, 1 - Math.abs(i - S.x.x)).toFixed(2), a));
  }
  function step(t) {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let busy = !!drag;
    S.tip.to = Math.max(-7, Math.min(7, -S.x.v * 0.6));
    for (const k in S) { const s = S[k]; for (let i = 0; i < 2; i++) { s.v += ((s.to - s.x) * s.k - s.v * s.c) * dt / 2; s.x += s.v * dt / 2; } if (Math.abs(s.to - s.x) > 0.002 || Math.abs(s.v) > 0.02) busy = true; else { s.x = s.to; s.v = 0; } }
    put(); raf = busy && on ? requestAnimationFrame(step) : 0;
  }
  const run = () => { if (!on) return; if (calm()) { for (const k in S) { S[k].x = S[k].to = k === "x" ? S.x.to : 0; S[k].v = 0; } put(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  /* The trip to a tab, worked out from start to rest at once and handed over as finished pictures of where everything is, 60 a second. */
  let trip = null;
  function here() { if (!trip) return; const t = trip, f = Math.min(t.path.length - 1, Math.max(0, Math.round((performance.now() - t.t0) / 1000 * 60))), p = t.path[f]; trip = null; clearTimeout(t.end); t.runs.forEach(a => a.cancel()); S.x.x = p.x; S.x.v = p.v; S.tip.x = p.tip; S.tip.v = p.tv; put(); }
  function glide(i) {
    here(); cancelAnimationFrame(raf); raf = 0; S.x.to = i; S.x.k = 260; S.x.c = 22; S.lift.to = 0; if (calm() || !lens.animate || document.hidden) { run(); return; }
    const x = { x: S.x.x, v: S.x.v }, tip = { x: S.tip.x, v: S.tip.v }, path = []; let still = 0;
    for (let f = 0; f < 110; f++) { path.push({ x: x.x, v: x.v, tip: tip.x, tv: tip.v }); if (Math.abs(x.x - i) < .001 && Math.abs(x.v) < .02 && !still) still = f + 1; for (let n = 0; n < 4; n++) { const h = 1 / 240, want = Math.max(-5, Math.min(5, -x.v * .5)); x.v += ((i - x.x) * S.x.k - x.v * S.x.c) * h; x.x += x.v * h; tip.v += ((want - tip.x) * S.tip.k - tip.v * S.tip.c) * h; tip.x += tip.v * h; } }
    const last = path[path.length - 1]; last.x = i; last.v = last.tip = last.tv = 0; const side = up(), o = { duration: (path.length - 1) * 1000 / 60, easing: "linear" };
    const lx = path.map(p => { const v = Math.min(1, Math.abs(p.v) / 16), a = (1 + v * .26).toFixed(3), b = (1 - v * .13).toFixed(3), d = (p.x * 100).toFixed(2); return { transform: side ? `translate3d(0,${d}%,0) scale(${b},${a})` : `translate3d(${d}%,0,0) scale(${a},${b})` }; });
    const runs = [lens.animate(lx, o), liquid.animate(path.map(p => ({ transform: `rotate(${p.tip.toFixed(3)}deg)` })), o)];
    S.x.x = i; S.x.v = S.tip.x = S.tip.v = S.lift.x = S.lift.v = 0; put(); trip = { path, runs, t0: performance.now(), end: setTimeout(() => { trip = null; }, o.duration + 60) };
  }
  let tail = false; // a finger's swipe is over: the bubble finishes that way
  function aim() { if (!on || drag || lean !== null) return; const i = at(), fresh = nav.classList.contains("nolens"); nav.classList.toggle("nolens", i < 0); if (i < 0) return; if (fresh) { here(); S.x.x = S.x.to = i; S.x.v = 0; put(); return; } if (S.x.to !== i || tail || (!trip && Math.abs(S.x.x - i) > .002)) { tail = false; if (!(trip && S.x.to === i)) glide(i); } }

  /* A finger or the mouse on the bar. A plain tap is left alone: the link is clicked as ever. Only once the finger has really travelled along
     the bar does the bubble come with it, and letting go there clicks that link. */
  let drag = null;
  const spot = e => { const r = box.getBoundingClientRect(), s = up(), n = links().length, a = links()[0].getBoundingClientRect(), z = links()[n - 1].getBoundingClientRect(), from = s ? a.top + a.height / 2 : a.left + a.width / 2, to = s ? z.top + z.height / 2 : z.left + z.width / 2; return ((s ? e.clientY : e.clientX) - from) / ((to - from) || r.width) * (n - 1); };
  function down(e) { if (!on || (e.pointerType === "mouse" && e.button)) return; watch = { id: e.pointerId, x: e.clientX, y: e.clientY, off: spot(e) - S.x.x, hold: setTimeout(() => { if (watch) { here(); S.lift.to = 1; run(); } }, 170) }; }
  let watch = null;
  function move(e) {
    if (!watch || e.pointerId !== watch.id) return; const n = links().length;
    if (!drag) { const d = Math.abs(up() ? e.clientY - watch.y : e.clientX - watch.x); if (d < 14) return; clearTimeout(watch.hold); here(); S.lift.to = 1; drag = { i: Math.round(S.x.x), off: Math.abs(watch.off) < 0.6 ? watch.off : 0 }; try { nav.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } nav.classList.add("drag"); }
    let x = spot(e) - drag.off; if (x < 0) x = x / 3; if (x > n - 1) x = n - 1 + (x - n + 1) / 3; S.x.to = x; S.x.k = 700; S.x.c = 46;
    const i = Math.max(0, Math.min(n - 1, Math.round(x))); if (i !== drag.i) { drag.i = i; if (window.BSPill.tick) window.BSPill.tick(); } run();
  }
  function done(e) {
    if (!watch || (e && e.pointerId !== undefined && e.pointerId !== watch.id)) return; const d = drag, held = S.lift.to > 0; clearTimeout(watch.hold); watch = drag = null; S.lift.to = 0; S.x.k = 260; S.x.c = 22; nav.classList.remove("drag"); if (held) run();
    if (!d) return; const stop = c => { if (c.isTrusted) { c.preventDefault(); c.stopPropagation(); } }; addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 60);
    if (e && e.type === "pointerup" && d.i !== at()) links()[d.i].click(); setTimeout(aim);
  }
  nav.addEventListener("pointerdown", down, { passive: true }); nav.addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", done); addEventListener("pointercancel", done); nav.addEventListener("lostpointercapture", e => { if (e.target === nav) done(); }); nav.addEventListener("dragstart", e => { if (on) e.preventDefault(); });
  new MutationObserver(aim).observe(box, { attributes: true, attributeFilter: ["aria-current"], subtree: true, childList: true });

  function apply() {
    const want = read() === "pill"; root.dataset.bar = want ? "pill" : "wave"; if (want === on) return; on = want;
    if (!on) { if (trip) { clearTimeout(trip.end); trip = null; } cancelAnimationFrame(raf); raf = 0; if (size) size.disconnect(); [inside, lens, glass, edge].forEach(n => n && n.remove()); inside = lens = glass = edge = null; links().forEach(a => { a.style.removeProperty("--near"); a.style.removeProperty("--lift"); now.delete(a); }); nav.classList.remove("nolens", "drag", "clear"); return; }
    inside = document.createElement("div"); inside.className = "plin"; inside.setAttribute("aria-hidden", "true"); inside.innerHTML = '<div class="plq"></div>'; liquid = inside.firstChild; nav.querySelectorAll(":scope>.wave").forEach(w => { const c = w.cloneNode(true); c.className = "plw" + (w.classList.contains("side") ? " side" : ""); liquid.appendChild(c); });
    lens = document.createElement("div"); lens.className = "pllens"; lens.setAttribute("aria-hidden", "true"); lens.innerHTML = "<i></i>"; glass = document.createElement("div"); glass.className = "pllens glass"; glass.setAttribute("aria-hidden", "true"); glass.innerHTML = "<u></u>"; lens.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute"></svg>');     edge = document.createElement("div"); edge.className = "pledge"; edge.setAttribute("aria-hidden", "true"); nav.prepend(edge, inside, lens); nav.append(glass); bent = ""; requestAnimationFrame(bend); (size = size || new ResizeObserver(bend)).observe(lens);
    S.x.x = S.x.to = Math.max(0, at()); S.x.v = 0; put(); nav.classList.toggle("nolens", at() < 0);
  }
  window.BSPill = {
    apply, get on() { return on; }, tick: null,
    set(v) { try { localStorage.setItem("benchside.barShape", JSON.stringify(v)); } catch (e) { /* storage is off */ } apply(); },
    /** While a page is swiped: how far, from -1 to 1, and to which tab. null when the finger is gone. */
    lean(part, to) { if (!on) return; if (part === null) { lean = null; tail = true; setTimeout(aim); return; } here(); lean = part; const i = at(); if (i < 0 || calm()) return; S.x.to = i + (to - i) * Math.min(1, Math.abs(part)); run(); }
  };
  apply();
})();
