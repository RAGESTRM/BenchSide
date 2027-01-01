/* Colony counting, without the page: finds the dish in a plate photo, then the spots on it.
 * px is RGBA (canvas image data). Used by the Colony counter; tested in tests/js/colony.test.mjs. */
(function (root) {
  "use strict";
  // least-squares circle through points [[x, y], ...]
  function fitCircle(p) {
    let sx = 0, sy = 0; const n = p.length; p.forEach(q => { sx += q[0]; sy += q[1]; }); const mx = sx / n, my = sy / n;
    let uu = 0, vv = 0, uv = 0, uuu = 0, vvv = 0, uvv = 0, vuu = 0;
    p.forEach(q => { const u = q[0] - mx, v = q[1] - my; uu += u * u; vv += v * v; uv += u * v; uuu += u * u * u; vvv += v * v * v; uvv += u * v * v; vuu += v * u * u; });
    const d = 2 * (uu * vv - uv * uv); if (Math.abs(d) < 1e-6) return null;
    const a = ((uuu + uvv) * vv - (vvv + vuu) * uv) / d, b = ((vvv + vuu) * uu - (uuu + uvv) * uv) / d;
    return { cx: a + mx, cy: b + my, r: Math.sqrt(a * a + b * b + (uu + vv) / n) };
  }
  const median = a => { const s = Float64Array.from(a).sort(); return s[s.length >> 1]; };

  /** The agar: grown outwards from the middle of the photo over pixels of the agar's colour, then a circle through its edge.
   *  Returns {cx, cy, r} in pixels, or null when the edge is not a clear circle (the caller then uses the middle of the photo). */
  function findDish(px, W, H) {
    const f = Math.max(1, Math.max(W, H) / 260), w = Math.floor(W / f), h = Math.floor(H / f), c = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)], k = Math.max(1, Math.floor(f));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // small copy, averaged
      const X = Math.floor(x * f), Y = Math.floor(y * f); let n = 0, s0 = 0, s1 = 0, s2 = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const q = (Math.min(H - 1, Y + j) * W + Math.min(W - 1, X + i)) * 4; s0 += px[q]; s1 += px[q + 1]; s2 += px[q + 2]; n++; }
      const o = y * w + x; c[0][o] = s0 / n; c[1][o] = s1 / n; c[2][o] = s2 / n;
    }
    const mid = [[], [], []], q = Math.min(w, h) * .16;
    for (let y = Math.floor(h / 2 - q); y < h / 2 + q; y++) for (let x = Math.floor(w / 2 - q); x < w / 2 + q; x++) for (let i = 0; i < 3; i++) mid[i].push(c[i][y * w + x]);
    const agar = mid.map(median), dist = o => Math.hypot(c[0][o] - agar[0], c[1][o] - agar[1], c[2][o] - agar[2]);
    const spread = median(Array.from({ length: mid[0].length }, (_, i) => Math.hypot(mid[0][i] - agar[0], mid[1][i] - agar[1], mid[2][i] - agar[2])));
    const near = Math.max(26, Math.min(60, spread * 5)), step = Math.max(9, spread * 2.5), seen = new Uint8Array(w * h), st = [];
    for (let y = Math.floor(h / 2 - q); y < h / 2 + q; y++) for (let x = Math.floor(w / 2 - q); x < w / 2 + q; x++) { const o = y * w + x; if (dist(o) < near) { seen[o] = 1; st.push(o); } }
    while (st.length) { // light can fall off slowly across the plate, so a neighbour may also be a little different
      const o = st.pop(), x = o % w, y = (o - x) / w;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h) continue; const n = b * w + a; if (seen[n]) continue;
        const g = Math.hypot(c[0][n] - c[0][o], c[1][n] - c[1][o], c[2][n] - c[2][o]); if (dist(n) < near || (g < step * .5 && dist(n) < near * 1.8)) { seen[n] = 1; st.push(n); } }
    }
    let sx = 0, sy = 0, n = 0; for (let o = 0; o < seen.length; o++) if (seen[o]) { sx += o % w; sy += Math.floor(o / w); n++; }
    if (n < w * h * .08) return null;
    let cx = sx / n, cy = sy / n, fit = null, cut = 0;
    for (let round = 0; round < 3; round++) {
      let pts = []; cut = 0;
      for (let a = 0; a < 120; a++) { const t = a / 120 * 2 * Math.PI, dx = Math.cos(t), dy = Math.sin(t); let last = 0, r = 0, edge = false;
        for (; ; r += .5) { const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r); if (x < 0 || y < 0 || x >= w || y >= h) { edge = true; break; } if (seen[y * w + x]) last = r; else if (r - last > Math.min(w, h) * .07) break; }
        if (edge && r - last < 2) cut++; else pts.push([cx + dx * last, cy + dy * last]); }
      if (pts.length < 45) return null; // the plate runs past the photo on most sides
      fit = fitCircle(pts); if (!fit) return null;
      for (let trim = 0; trim < 3; trim++) { const e = pts.map(p => Math.abs(Math.hypot(p[0] - fit.cx, p[1] - fit.cy) - fit.r)), lim = Math.max(1.2, median(e) * 2.5), keep = pts.filter((p, i) => e[i] <= lim); if (keep.length < 40) break; pts = keep; fit = fitCircle(pts) || fit; }
      const off = pts.map(p => Math.abs(Math.hypot(p[0] - fit.cx, p[1] - fit.cy) - fit.r)); fit.err = median(off) / fit.r; fit.n = pts.length; cx = fit.cx; cy = fit.cy;
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) return null;
    }
    const small = Math.min(w, h);
    if (fit.err > .025 || fit.n < 60 || fit.r < small * .18 || fit.r > small * .62) return null;
    return { cx: (fit.cx + .5) * f, cy: (fit.cy + .5) * f, r: fit.r * f };
  }

  /** Spots inside a circle. o = {cx, cy, r, pol: "auto"|"light"|"dark", sens: 1-10, minA}. Returns [{x, y, a, n}], with three notes on the list:
   *  .pol 1 or -1 (counted as lighter or darker than the agar), .label (which spot, from 1, each pixel belongs to) and .cover (the share of the
   *  agar under colonies: from about a tenth on they run together, hide each other and the count cannot be trusted). */
  // How far each pixel of a spot lies from its edge, in pixels (two passes, steps of 1 and 1.414).
  function depths(comp, label, W, H) {
    const { x0, y0, x1, y1, id } = comp, w = x1 - x0 + 3, h = y1 - y0 + 3, m = new Uint8Array(w * h), d = new Float32Array(w * h), S = Math.SQRT2; let any = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (label[y * W + x] === id) m[(y - y0 + 1) * w + x - x0 + 1] = 1;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (m[i - w - 1] + m[i - w] + m[i - w + 1] + m[i - 1] + m[i] + m[i + 1] + m[i + w - 1] + m[i + w] + m[i + w + 1] > 4) { d[i] = 1e6; any = true; } } // a grain of noise is not an edge
    if (!any) for (let i = 0; i < d.length; i++) if (m[i]) d[i] = 1e6;
    for (let i = w + 1; i < d.length; i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + S, d[i - w + 1] + S);
    for (let i = d.length - w - 2; i >= 0; i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + S, d[i + w - 1] + S);
    return { d, w };
  }
  /** What a spot is, by its outline: {n: colonies in it, thick: radius of its widest round part, fill: its area over that of its round parts (a pen stroke has far more)}.
   *  Every round part has a middle that lies deepest inside. Two middles are two colonies when the outline narrows between them. */
  function shape(comp, label, W, H) {
    const { d, w } = depths(comp, label, W, H), at = []; for (let i = 0; i < d.length; i++) if (d[i] > 0) at.push(i); at.sort((p, q) => d[q] - d[p]);
    const own = new Int32Array(d.length).fill(-1), up = [], peak = [], root = k => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, real = new Set();
    for (const i of at) {
      let me = -1; for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) { if (own[j] < 0) continue; const k = root(own[j]); if (me < 0) { me = k; continue; } if (k === me) continue;
        const lo = peak[k] < peak[me] ? k : me, hi = lo === k ? me : k; if (peak[lo] - d[i] >= Math.max(1, NECK * peak[lo])) real.add(lo); else if (real.has(lo)) real.add(hi); up[lo] = hi; me = hi; }
      if (me < 0) { me = up.length; up.push(me); peak.push(d[i]); } own[i] = me;
    }
    const thick = d[at[0]] - .5, big = peak.reduce((a, b) => Math.max(a, b), 0); let n = 1, disc = Math.PI * thick * thick;
    real.forEach(k => { if (root(k) !== k || peak[k] < big) { if (peak[k] >= .45 * big) { n++; disc += Math.PI * (peak[k] - .5) ** 2; } } });
    return { n, thick, fill: comp.a / disc };
  }
  /** A spot cut by the ring belongs to the count when its middle lies inside. */
  function outsideRing(c, label, W, o) {
    const R = o.r, far = Math.max(...[[c.x0, c.y0], [c.x1, c.y0], [c.x0, c.y1], [c.x1, c.y1]].map(p => Math.hypot(p[0] - o.cx, p[1] - o.cy))); if (far < R - 1.5) return false;
    // a circle through the part of its outline that is not the cut itself
    const pts = [], deep = []; for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) { const p = y * W + x; if (label[p] !== c.id) continue; const d = R - Math.hypot(x - o.cx, y - o.cy); deep.push(d); if (d > 1.6 && (label[p - 1] !== c.id || label[p + 1] !== c.id || label[p - W] !== c.id || label[p + W] !== c.id)) pts.push([x, y]); }
    if (Math.min(...deep) > 1.5) return false; const f = pts.length >= 6 ? fitCircle(pts) : null;
    if (f && f.r < 4 * Math.sqrt(c.a / Math.PI) + 2) return Math.hypot(f.cx - o.cx, f.cy - o.cy) > R;
    return Math.max(...deep) < 2.5; // a sliver
  }
  const WALL = .975; // the circle found in a photo runs along the wall of the dish; the agar inside it is about this much of its radius
  const PART = .4, LEAST = 5; // grey levels at the middle sensitivity: fainter than this is paper, light and noise, on an empty plate too
  const NECK = .15, INK = 2.3;
  function count(px, W, H, o) {
    const gray = new Float32Array(W * H);
    for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = 0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2];
    const rr2 = o.r * o.r, inR = new Uint8Array(W * H), diff = new Float32Array(W * H), some = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - o.cx) ** 2 + (y - o.cy) ** 2 <= rr2) inR[y * W + x] = 1;
    // each pixel against the agar around it; the rim and the bench outside the circle never count
    const lev = levels(gray, inR, W, H, o), soft = new Float32Array(W * H); // the grain of the photo, averaged over 3 by 3 pixels
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!inR[i]) continue; const u = x > 0 ? 1 : 0, v = x < W - 1 ? 1 : 0, p = y > 0 ? W : 0, q = y < H - 1 ? W : 0; soft[i] = (gray[i - p - u] + gray[i - p] + gray[i - p + v] + gray[i - u] + gray[i] + gray[i + v] + gray[i + q - u] + gray[i + q] + gray[i + q + v]) / 9; }
    for (let i = 0; i < gray.length; i++) if (inR[i]) { const x = i % W, d = soft[i] - lev(x, (i - x) / W); if (d === d) { diff[i] = d; if ((i * 7) % 5 === 0) some.push(d); } }
    const out = (l, pol, label, cover) => Object.assign(l, { pol, label, cover }); if (some.length < 50) return out([], 1, null, 0);
    const S = Float64Array.from(some).sort(), m = S[S.length >> 1], noise = 1.4826 * median(some.map(d => Math.abs(d - m))), top = q => Math.abs(S[Math.floor((S.length - 1) * q)] - m), k = (4 - (o.sens - 1) * (2.5 / 9)) / 2.61, stack = new Int32Array(W * H), maxA = 0.02 * Math.PI * rr2;
    // a colony stands out from the grain of the photo and is about as strong as the other colonies; each side (lighter, darker) is judged by itself, so ink does not hide pale colonies
    const limit = pol => k * Math.max(LEAST, 4 * noise, PART * top(pol > 0 ? .999 : .001));
    const spots = pol => {
      const thr = limit(pol);
      const mask = new Uint8Array(W * H), label = new Int32Array(W * H), comps = [];
      for (let i = 0; i < mask.length; i++) if (inR[i] && pol * (diff[i] - m) > thr) mask[i] = 1;
      for (let i = 0; i < mask.length; i++) {
        if (mask[i] !== 1) continue;
        let sp = 0, a = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0, x0 = W, y0 = H, x1 = 0, y1 = 0; const id = comps.length + 1, X = i % W, Y = (i - X) / W; stack[sp++] = i; mask[i] = 2;
        while (sp) {
          const p = stack[--sp], x = p % W, y = (p - x) / W, u = x - X, v = y - Y; a++; sx += u; sy += v; xx += u * u; yy += v * v; xy += u * v; label[p] = id; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (x > 0 && mask[p - 1] === 1) { mask[p - 1] = 2; stack[sp++] = p - 1; }
          if (x < W - 1 && mask[p + 1] === 1) { mask[p + 1] = 2; stack[sp++] = p + 1; }
          if (y > 0 && mask[p - W] === 1) { mask[p - W] = 2; stack[sp++] = p - W; }
          if (y < H - 1 && mask[p + W] === 1) { mask[p + W] = 2; stack[sp++] = p + W; }
        }
        // the spread of its pixels tells a round spot (1) from a letter or a smear (less)
        const mx = sx / a, my = sy / a, A = xx / a - mx * mx + 1 / 12, B = yy / a - my * my + 1 / 12, D = xy / a - mx * my, det = Math.max(1e-9, A * B - D * D), half = Math.sqrt(Math.max(0, (A - B) ** 2 / 4 + D * D)), long = Math.sqrt(((A + B) / 2 + half) / Math.max(1e-9, (A + B) / 2 - half));
        comps.push({ x: X + mx, y: Y + my, a, round: a / (4 * Math.PI * Math.sqrt(det)) > .85 && long < 1.6, id, x0, y0, x1, y1, ok: a >= o.minA && a <= maxA });
        if (comps.length > 20000) break;
      }
      let left = 0; const lot = comps.filter(c => c.ok); lot.forEach(c => { c.n = 1; c.fill = 1; c.thick = Math.sqrt(c.a / Math.PI); if (c.a >= 40) Object.assign(c, shape(c, label, W, H)); });
      lot.forEach(c => { if (outsideRing(c, label, W, o)) c.ok = false; });
      const one = lot.filter(c => c.ok && c.n === 1 && c.round && c.fill < 1.5), typ = one.length >= 5 ? { a: median(one.map(c => c.a)), thick: median(one.map(c => c.thick)) } : null;
      lot.forEach(c => { if (!c.ok) return;
        if (typ ? (c.fill > INK || c.n > 1) && c.thick < .75 * typ.thick : c.fill > INK) { c.ok = false; left++; return; } // long and thin beside the colonies: a pen stroke, a scratch
        if (typ && c.fill > 1.35 && c.a > 2.2 * typ.a && c.thick < 2.5 * typ.thick) c.n = Math.max(c.n, Math.round(c.a / typ.a)); // a heap without clear middles: by its size
      });
      const l = [], to = new Int32Array(comps.length + 1); comps.forEach((c, k) => { if (c.ok) to[k + 1] = l.push(c); }); for (let i = 0; i < label.length; i++) if (label[i]) label[i] = to[label[i]];
      l.left = left; return out(l, pol, label, 0);
    };
    let best;
    if (o.pol === "light" || o.pol === "dark") best = spots(o.pol === "light" ? 1 : -1);
    else { // colonies are the round spots: ink is often far darker than the colonies are light, and must not turn the choice round
      const u = spots(1), d = spots(-1), area = l => l.reduce((s, c) => s + (c.round ? c.a : 0), 0), U = area(u), V = area(d);
      if (Math.max(U, V) < .002 * Math.PI * rr2 || U === V) { // too little to judge by shape: the side with the strongest pixels
        let s3 = 0; for (let q = 0; q < diff.length; q++) if (inR[q]) s3 += (diff[q] - m) ** 3; best = s3 >= 0 ? u : d; } else best = U > V ? u : d;
    }
    best.forEach(c => { ["ok", "id", "x0", "y0", "x1", "y1", "fill", "thick"].forEach(k => delete c[k]); });
    best.cover = covered(gray, inR, W, H, lev); return best;
  }
  // The level of the agar at a place, without the colonies: the middle value of the pixels, tile by tile, and smoothly in between.
  function levels(gray, inR, W, H, o) {
    const S = Math.max(8, Math.round(o.r * .25)), tw = Math.ceil(W / S), th = Math.ceil(H / S), lev = new Float32Array(tw * th).fill(NaN), T = [];
    for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
      const a = [], cx = (tx + .5) * S, cy = (ty + .5) * S; let sx = 0, sy = 0;
      for (let y = Math.max(0, Math.round(cy - S)); y < Math.min(H, cy + S); y += 4) for (let x = Math.max(0, Math.round(cx - S)); x < Math.min(W, cx + S); x += 4) if (inR[y * W + x]) { a.push(gray[y * W + x]); sx += x; sy += y; }
      if (a.length > 20) T.push({ k: ty * tw + tx, x: sx / a.length - o.cx, y: sy / a.length - o.cy, v: median(a), w: a.length });
    }
    // Light from one side: a slope over the whole plate is taken out first. A tile at the ring is only partly agar, so its value belongs to the middle of that part.
    let w = 0, mx = 0, my = 0, mv = 0; T.forEach(t => { w += t.w; mx += t.w * t.x; my += t.w * t.y; mv += t.w * t.v; }); if (!w) return () => NaN; mx /= w; my /= w; mv /= w;
    let xx = 0, yy = 0, xy = 0, xv = 0, yv = 0; T.forEach(t => { const x = t.x - mx, y = t.y - my, v = t.v - mv; xx += t.w * x * x; yy += t.w * y * y; xy += t.w * x * y; xv += t.w * x * v; yv += t.w * y * v; });
    const det = xx * yy - xy * xy, gx = det > 1e-6 ? (xv * yy - yv * xy) / det : 0, gy = det > 1e-6 ? (yv * xx - xv * xy) / det : 0, slope = (x, y) => mv + gx * (x - mx) + gy * (y - my);
    T.forEach(t => { lev[t.k] = t.v - slope(t.x, t.y); });
    return (x, y) => { const u = x / S - .5, v = y / S - .5, i = Math.floor(u), j = Math.floor(v); let s = 0, n = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { if (i + a < 0 || j + b < 0 || i + a >= tw || j + b >= th) continue; const q = lev[(j + b) * tw + i + a], k = Math.abs(1 - a - (u - i)) * Math.abs(1 - b - (v - j)); if (q === q) { s += q * k; n += k; } } return n ? s / n + slope(x - o.cx, y - o.cy) : NaN; };
  }
  // The share of the agar that is not agar-coloured. Measured apart from the spots, whose threshold rises with every colony.
  function covered(gray, inR, W, H, at) {
    const v = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (inR[y * W + x]) { const d = gray[y * W + x] - at(x, y); if (d === d) v.push(d); }
    if (v.length < 100) return 0; const s = Float64Array.from(v).sort(), n = s.length, mid = s[n >> 1], noise = 1.4826 * median(v.map(z => Math.abs(z - mid))), hi = s[Math.floor(n * .995)] - mid, lo = mid - s[Math.floor(n * (1 - .995))], pol = hi > lo ? 1 : -1, t = Math.max(4 * noise, .45 * Math.max(hi, lo)); let c = 0; v.forEach(d => { if (pol * (d - mid) > t) c++; }); return c / n;
  }
  /* ---- marks: what the program found, and what the person added, removed or changed. A new count keeps all of the person's work. ----
   * mark = { x, y, n, manual, adds, fixed }: adds = tapped on a spot that already had a mark (the second of two touching colonies), from = that
   * spot's middle; fixed = its number was set by hand. */
  // the spot at a place: the one that covers it, or whose edge is within tol
  function spotAt(spots, x, y, tol, W) {
    if (!spots) return -1; const i = Math.round(y) * W + Math.round(x), id = spots.label && spots.label[i]; if (id) return id - 1;
    let best = -1, near = tol; spots.forEach((c, k) => { const d = Math.hypot(c.x - x, c.y - y) - Math.sqrt(c.a / Math.PI); if (d < near) { near = d; best = k; } }); return best;
  }
  const reach = (spots, k, tol) => Math.max(tol, Math.sqrt(spots[k].a / Math.PI));
  /** A tap: on a mark (within reach px) it takes the mark away, or hands it back when it stands for several; elsewhere it adds one. */
  function tap(st, x, y, hit, tol, W) {
    let m = null, near = hit; st.marks.forEach(q => { const d = Math.hypot(q.x - x, q.y - y); if (d < near) { near = d; m = q; } });
    if (m && m.n > 1) return { pick: m }; if (m) { drop(st, m); return { gone: m }; }
    const k = spotAt(st.spots, x, y, tol, W), c = k >= 0 ? st.spots[k] : null, adds = !!c && st.marks.some(q => !q.manual && Math.hypot(q.x - c.x, q.y - c.y) < 1), q = { x, y, n: 1, manual: true };
    if (adds) Object.assign(q, { adds: true, from: [c.x, c.y] }); st.removed = st.removed.filter(z => Math.hypot(z.x - x, z.y - y) > tol); st.marks.push(q); return { added: q };
  }
  function drop(st, m) { st.marks = st.marks.filter(q => q !== m); if (!m.adds) st.removed.push({ x: m.x, y: m.y }); }
  /** A new count: hand marks stay, a spot that a hand mark already stands for is not counted again, removed places stay empty. */
  function recount(st, spots, tol, W) {
    const hand = st.marks.filter(m => m.manual), use = spots.map(c => c.n);
    hand.forEach(m => { const k = spotAt(spots, m.x, m.y, tol, W); if (k < 0) return; if (m.fixed) { use[k] = 0; return; } if (m.adds) { const f = spotAt(spots, m.from[0], m.from[1], tol, W); if (f < 0 || f === k) return; } use[k] = Math.max(0, use[k] - m.n); });
    st.removed.forEach(z => { spots.forEach((c, k) => { if (Math.hypot(c.x - z.x, c.y - z.y) <= reach(spots, k, tol)) use[k] = 0; }); });
    st.spots = spots; st.marks = hand.concat(spots.map((c, k) => ({ x: c.x, y: c.y, n: use[k] })).filter(m => m.n > 0)); return st;
  }
  const CROWDED = .1;
  /** The sentence under CFU/mL. o = { n, df, pct, part (share of the plate inside the ring), dish (edge found), cover, auto (marks set by the program), range (text, for few colonies) } */
  function advice(o) {
    const err = o.range ? ` With so few colonies chance alone allows anything from ${o.range} CFU/mL (95 times in 100).` : ` From chance alone about ±${o.pct}% (95 times in 100); diluting and plating add to it.`;
    if (!o.n) return "No separate colonies found. That is an empty plate or a lawn: look at the photo. On an empty plate the result is below what this plate can show (one colony).";
    if (o.auto && o.cover > CROWDED) return "This plate is crowded: colonies run together and hide each other, so the automatic count may be wrong. Check the marks, or use a more diluted plate.";
    if (!o.dish) return "The edge of the plate was not found, so this may not be the whole plate, or not a plate at all." + err;
    return (o.n < 30 && o.n / o.part < 30 ? "Below 30 colonies: too few to count reliably. " + (o.df > 1 ? "Use a less diluted plate." : "Plate a larger volume.") : o.n / o.part > 300 ? "Above 300 colonies on the plate: too many to count reliably. Use a more diluted plate." : o.n < 30 ? "Fewer than 30 colonies are marked: the result rests on few." : "Within the usual countable range (30–300).") + err;
  }
    /** How much of the plate the ring covers, and how much of the plate lies outside the photo (both 0 to 1). dish = the circle found, ring = the circle counted. */
  function shares(dish, ring, W, H) {
    const part = Math.min(1, (ring.r / (dish.r * WALL)) ** 2); let all = 0, off = 0; const R = dish.r * WALL; for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) { if (i * i + j * j > 1600) continue; all++; const x = dish.cx + i / 40 * R, y = dish.cy + j / 40 * R; if (x < 0 || y < 0 || x >= W || y >= H) off++; } return { part, off: off / all };
  }
  root.BSColony = { shares, findDish, count, fitCircle, spotAt, tap, drop, recount, advice, CROWDED };
})(typeof window !== "undefined" ? window : globalThis);
