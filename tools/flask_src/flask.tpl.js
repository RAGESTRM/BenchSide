/* BenchSide: the cell culture flask's moving media (BenchFlask).
 * The wave data (D) is the captured loop from tools/flask_src/cell-culture-flask.html, byte for byte: six principal shapes of the media
 * surface plus 80 keyframes of how much of each is in play over one period. Each frame is mean + sum(coef_k * shape_k),
 * with the keyframes blended by a periodic Catmull-Rom curve, so the loop closes on itself without a seam.
 * Boards draw the flask with <svg data-flask> holding .fk-m (media) and .fk-d (deeper band); boards.js calls
 * BenchFlask.paint(root) after every render, and one shared animation frame moves every live flask on screen.
 * No DOM is needed to compute a frame, so the build can bake the still frame used for list thumbnails. */
(function (root) {
  "use strict";
  const D = @@DATA@@;
  const N = D.n, NK = D.coef.length, NC = D.comps.length, BOTTOM = 600;
  const y = new Float32Array(2 * N), c = new Float32Array(NC), tmp = new Float32Array(N);

  function coefAt(phase) { // periodic Catmull-Rom between keyframes
    const f = phase * NK, i = Math.floor(f), t = f - i;
    const p0 = D.coef[(i - 1 + NK) % NK], p1 = D.coef[i % NK], p2 = D.coef[(i + 1) % NK], p3 = D.coef[(i + 2) % NK];
    const t2 = t * t, t3 = t2 * t;
    for (let k = 0; k < NC; k++) c[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
  }
  function edgePath(off) {
    let s = "M" + D.x0 + "," + y[off].toFixed(1);
    for (let i = 1; i < N; i++) s += "L" + (D.x0 + i * D.dx) + "," + y[off + i].toFixed(1);
    const xe = D.x0 + (N - 1) * D.dx;
    return s + "L" + xe + "," + BOTTOM + "L" + D.x0 + "," + BOTTOM + "Z";
  }
  function frame(phase) { // -> { m, d } path strings for the media and the deeper band
    coefAt(phase);
    for (let j = 0; j < 2 * N; j++) { let v = D.mean[j]; for (let k = 0; k < NC; k++) v += c[k] * D.comps[k][j]; y[j] = v; }
    for (let p = 0; p < 2; p++) { // light [1 4 6 4 1] smoothing along each edge to remove per-column sampling noise
      const o = p * N; for (let i = 0; i < N; i++) tmp[i] = y[o + i];
      for (let i = 2; i < N - 2; i++) y[o + i] = (tmp[i - 2] + 4 * tmp[i - 1] + 6 * tmp[i] + 4 * tmp[i + 1] + tmp[i + 2]) / 16;
    }
    return { m: edgePath(0), d: edgePath(N) };
  }

  /* ---- animation (browser only) ---- */
  const roots = new Set(); let raf = 0, t0 = 0, skip = 0, last = D.phase0;
  const still = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function apply(els, f) {
    els.forEach(el => { const m = el.querySelector(".fk-m"), d = el.querySelector(".fk-d"); if (m) m.setAttribute("d", f.m); if (d) d.setAttribute("d", f.d); });
  }
  function live(r) { return r.host && r.host.isConnected ? r.querySelectorAll("[data-flask]") : []; }
  function tick(now) {
    raf = 0; if (!t0) t0 = now;
    let any = false, f = null;
    roots.forEach(r => {
      const els = live(r); if (!els.length) { roots.delete(r); return; }
      any = true; if (!f) { last = still.matches ? D.phase0 : (D.phase0 + (now - t0) / 1000 / D.period) % 1; f = frame(last); }
      apply(els, f);
    });
    if (any) raf = requestAnimationFrame(still.matches ? (n => setTimeout(() => tick(n), 250)) : tick);
  }
  function paint(r) { // called by a board after it renders: draw the current frame now, and keep it moving
    const els = r.querySelectorAll("[data-flask]"); if (!els.length) return;
    roots.add(r); apply(els, frame(last));
    if (!raf) raf = requestAnimationFrame(tick);
  }
  root.BenchFlask = { D, frame, paint, STILL: D.phase0 };
  if (typeof module !== "undefined" && module.exports) module.exports = root.BenchFlask;
})(typeof window !== "undefined" ? window : globalThis);
