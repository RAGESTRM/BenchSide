"""Scroll wheels for boards (hours / minutes / seconds, hour / minute / AM-PM).

The board runtime only delivers click and change events, so a wheel is a scroll-snapping column of buttons
that the component checks a few times a second (sync_wheels): once a swipe settles, the centred number
becomes the value; when the value changes another way (a tap, a quick chip), the column scrolls to it.
"""

ITEM = 44      # px per row
ROWS = 5       # rows visible; the middle one sits in the pill


def markup(listvar, tint='#DDEFEB', box=True):
    pad = ITEM * (ROWS // 2)
    h = ITEM * ROWS
    inner = f'''<sc-for list="{{{{{listvar}}}}}" as="w" hint-placeholder-count="3">
              <div style="min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px">
                <div style="position:relative;width:100%;height:{h}px">
                  <div aria-hidden="true" style="position:absolute;left:0;right:0;top:{pad}px;height:{ITEM}px;box-sizing:border-box;border-radius:13px;background:{tint};border:2px solid #16201C"></div>
                  <div class="noscroll" data-wheel="{{{{w.key}}}}" role="listbox" aria-label="{{{{w.aria}}}}" style="position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:y mandatory;padding:{pad}px 0;box-sizing:border-box;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 34%,#000 66%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 34%,#000 66%,transparent 100%)">
                    <sc-for list="{{{{w.opts}}}}" as="o" hint-placeholder-count="5">
                      <button class="wopt" role="option" aria-selected="{{{{o.on}}}}" aria-label="{{{{o.aria}}}}" onClick="{{{{o.pick}}}}" style="display:block;width:100%;height:{ITEM}px;scroll-snap-align:center;border:0;padding:0;background:transparent;font:inherit;font-size:{{{{o.fs}}}}px;font-weight:{{{{o.fw}}}};color:{{{{o.ink}}}};font-variant-numeric:tabular-nums;position:relative;cursor:pointer">{{{{o.t}}}}</button>
                    </sc-for>
                  </div>
                </div>
                <span style="font-size:14px;font-weight:700;color:#3D4944">{{{{w.label}}}}</span>
              </div>
            </sc-for>'''
    grid = f'<div style="display:grid;grid-template-columns:repeat({{{{{listvar}N}}}},minmax(0,1fr));gap:12px">\n            {inner}\n          </div>'
    if not box:
        return grid
    return f'<div style="border:2px solid #16201C;border-radius:20px;background:#FFFFFF;padding:10px 12px 8px">\n          {grid}\n        </div>'


# JS: a helper to describe one wheel, and the component method that keeps the columns and the state in step
HELPERS = r'''const WH = 44;
// self: the component; key: unique on the canvas (e.g. 'tim-h'); vals: the options; cur: the value now; set(v): store a new value
const mkWheel = (self, key, label, vals, cur, set, show) => {
  const i = Math.max(0, vals.indexOf(cur));
  self.wheelDefs[key] = { i, n: vals.length, set: k => set(vals[k]) };
  return { key, label, aria: label, opts: vals.map((v, k) => { const d = Math.abs(k - i), t = show ? show(v) : String(v).padStart(2, '0');
    return { t, on: d === 0, aria: label + ' ' + t, fs: d === 0 ? 28 : d === 1 ? 23 : 21, fw: d === 0 ? 700 : 600, ink: d === 0 ? '#16201C' : d === 1 ? '#3D4944' : '#9AA4A0',
      pick: () => { if (d) { try { navigator.vibrate && navigator.vibrate(6); } catch (e) { /* no vibration */ } set(v); } } }; }) };
};
'''

METHOD = r'''  syncWheels() {
    let R = (this.__host && this.__host.root) || null;
    if (!R) { try { R = (this.rootEl && this.rootEl.isConnected && this.rootEl) || document.querySelector('[data-bs-root="' + this.boardKey + '"]') || document; } catch (e) { return; } }
    const defs = this.wheelDefs || {}, ws = this.ws || (this.ws = {}), now = Date.now();
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    R.querySelectorAll('[data-wheel]').forEach(el => {
      const key = el.getAttribute('data-wheel'), def = defs[key]; if (!def) return;
      const b = el.querySelector('button'), h = (b && b.offsetHeight) || WH, target = def.i * h, top = el.scrollTop;
      let st = ws[key];
      if (!st || st.el !== el) { el.scrollTop = target; ws[key] = { el, top: el.scrollTop, still: 0, user: false, quietUntil: now + 250 }; return; }
      const moved = Math.abs(top - st.top) > 0.5; st.top = top;
      if (moved) { st.still = 0; if (now > st.quietUntil) st.user = true; return; }
      if (++st.still < 2 || now < st.quietUntil) return;
      if (st.user) { st.user = false; const k = Math.max(0, Math.min(def.n - 1, Math.round(top / h)));
        if (k !== def.i) { try { navigator.vibrate && navigator.vibrate(6); } catch (e) { /* no vibration */ } st.quietUntil = now + 300; def.set(k); return; } }
      if (Math.abs(top - target) > 1) { st.quietUntil = now + 650; el.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }
'''
