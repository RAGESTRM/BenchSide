  /* Finds the lanes in a grey picture of the gel (d: W x H values, NaN where there is no photo).
     Bands and wells change the brightness quickly down a lane, and the gaps between lanes stay smooth. So: how busy is each
     column, then the evenly spaced comb that puts its teeth on busy columns and its gaps on quiet ones.
     Returns { n, at, width } in pixels, or null when no comb stands out. */
  function findLanes(d, W, H) {
    const b = gelBox(d, W, H); if (!b) return comb(d, W, H);
    const w = b.x1 - b.x0, h = b.y1 - b.y0, s = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s[y * w + x] = d[(y + b.y0) * W + x + b.x0];
    const f = comb(s, w, h); if (!f) return comb(d, W, H);
    f.at = f.at.map(x => x + b.x0); f.top = b.y0; f.bottom = b.y1; return f;
  }
  // The gel inside a photo with a plain surround (a dark box, a light table), or null when the gel fills the frame.
  function gelBox(d, W, H) {
    const m = Math.max(2, Math.round(Math.min(W, H) * 0.02)), rim = [], all = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const v = d[y * W + x]; if (v !== v) continue; all.push(v); if (x < m || y < m || x >= W - m || y >= H - m) rim.push(v); }
    if (rim.length < 40) return null; rim.sort((a, b) => a - b); all.sort((a, b) => a - b);
    const bg = rim[rim.length >> 1], spread = rim[Math.floor(rim.length * 0.9)] - rim[Math.floor(rim.length * 0.1)], far = Math.max(all[Math.floor(all.length * 0.9)] - bg, bg - all[Math.floor(all.length * 0.1)]), cut = Math.max(far * 0.3, 10);
    if (spread > cut) return null; // the surround is not plain
    const col = new Float64Array(W), row = new Float64Array(H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.abs(d[y * W + x] - bg) > cut) { col[x]++; row[y]++; }
    const span = (a, n) => { const top = Array.from(a).sort((x, y) => y - x)[Math.floor(n * 0.2)] * 0.6; let i = 0, j = n - 1; while (i < n && a[i] < top) i++; while (j > i && a[j] < top) j--; return [i, j + 1]; };
    const [x0, x1] = span(col, W), [y0, y1] = span(row, H), w = x1 - x0, h = y1 - y0;
    if (w < W * 0.35 || h < H * 0.25 || (w > W * 0.96 && h > H * 0.96)) return null;
    let fill = 0; for (let x = x0; x < x1; x++) fill += col[x]; if (fill < w * h * 0.6) return null; // a gel is a filled sheet, not a few bright bands
    const ix = Math.round(w * 0.025), iy = Math.round(h * 0.05); return { x0: x0 + ix, x1: x1 - ix, y0: y0 + iy, y1: y1 - iy }; // step inside its bright rim
  }
  function comb(d, W, H) {
    const e = new Float64Array(W), hw = Math.max(3, Math.round(H / 24)), pre = new Float64Array(H + 1), cnt = new Float64Array(H + 1);
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) { const v = d[y * W + x], ok = v === v; pre[y + 1] = pre[y] + (ok ? v : 0); cnt[y + 1] = cnt[y] + (ok ? 1 : 0); }
      const q = []; for (let y = 0; y < H; y++) { const v = d[y * W + x]; if (v !== v) continue; const a = Math.max(0, y - hw), b = Math.min(H, y + hw + 1), n = cnt[b] - cnt[a]; q.push(Math.abs(v - (pre[b] - pre[a]) / n)); }
      if (q.length < H / 3) continue; q.sort((a, b) => b - a); const m = Math.max(4, Math.round(q.length * 0.12)); let s = 0; for (let i = 0; i < m; i++) s += q[i]; e[x] = s / m; // the busiest eighth of the column
    }
    const sm = (src, r) => { const o = new Float64Array(W); for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) { s += src[k]; n++; } o[x] = s / n; } return o; };
    const s = sm(e, Math.max(1, Math.round(W / 200))), sorted = Array.from(s).sort((a, b) => a - b), low = sorted[Math.floor(W * 0.15)], high = sorted[Math.floor(W * 0.9)];
    if (!(high > low * 1.35 + 0.8)) return null;
    // Local contrast: a faint lane between two bright ones still counts, and a very bright one cannot outvote the rest.
    const R = Math.round(W / 7), v = new Float64Array(W);
    for (let x = 0; x < W; x++) { let lo = Infinity, hi = 0; for (let k = Math.max(0, x - R); k <= Math.min(W - 1, x + R); k++) { if (s[k] < lo) lo = s[k]; if (s[k] > hi) hi = s[k]; } const span = Math.max(hi - lo, (high - low) * 0.35); v[x] = Math.pow(clamp((s[x] - lo) / span, 0, 1), 0.6); }
    const c = new Float64Array(W + 1); for (let x = 0; x < W; x++) c[x + 1] = c[x] + v[x];
    const mean = (a, b) => { a = clamp(a, 0, W); b = clamp(b, 0, W); const i = Math.floor(a), j = Math.floor(b), f = q => c[q] + (q < W ? v[q] : 0) * 0; return b - a < 0.5 ? v[clamp(i, 0, W - 1)] : (f(j) + (j < W ? v[j] * (b - j) : 0) - f(i) - (i < W ? v[i] * (a - i) : 0)) / (b - a); };
    let best = null;
    for (let n = 2; n <= 20; n++) {
      const lo = W * 0.35 / n, hi = W / n;
      for (let st = Math.max(lo, 8); st <= hi + 1e-9; st += Math.max(0.35, st * 0.008)) for (let x0 = st / 2; x0 + st * (n - 1) + st / 2 <= W + 1e-6; x0 += Math.max(1, st * 0.05)) {
        let on = 0, off = 0, least = 1; for (let i = 0; i < n; i++) { const m = x0 + i * st, q = mean(m - st * 0.24, m + st * 0.24); on += q; if (q < least) least = q; } for (let i = 0; i <= n; i++) { const m = x0 + (i - 0.5) * st; off += mean(m - st * 0.08, m + st * 0.08); }
        const outside = (c[clamp(Math.round(x0 - st / 2), 0, W)] + c[W] - c[clamp(Math.round(x0 + st * (n - 0.5)), 0, W)]) / Math.max(1, c[W]); // busy columns the comb leaves out
        const score = on / n - off / (n + 1) - outside * 1.1 + Math.min(least, 0.25) * 0.5; if (!best || score > best.score) best = { score, n, st, x0, on: on / n, off: off / (n + 1) };
      }
    }
    if (!best || best.on - best.off < 0.22) return null;
    // Settle each lane on the middle of its own busy stretch, a little way at most.
    const at = [], ws = []; for (let i = 0; i < best.n; i++) { const m = best.x0 + i * best.st, a = Math.max(0, Math.round(m - best.st / 2)), b = Math.min(W - 1, Math.round(m + best.st / 2)); let top = 0; for (let x = a; x <= b; x++) top = Math.max(top, v[x]); let l = -1, r = -1; for (let x = a; x <= b; x++) if (v[x] >= top * 0.6) { if (l < 0) l = x; r = x; } const mid = l < 0 ? m : clamp((l + r) / 2, m - best.st * 0.18, m + best.st * 0.18); at.push(mid); if (l >= 0) ws.push(r - l + 1); }
    ws.sort((a, b) => a - b); return { n: best.n, at, width: clamp(ws.length ? ws[ws.length >> 1] : best.st * 0.74, best.st * 0.5, best.st * 0.9) };
  }
  // Lanes at given places. They count as placed by hand, so moving an end lane does not shift them.
  function setLanes(p, xs, width) { makeLanes(p, xs.length); p.lanes.width = width; p.lanes.list.forEach((l, i) => { l.x = xs[i]; l.pinned = true; }); return p; }
