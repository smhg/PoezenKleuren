// One colouring session: the sheet on screen, pinch and drag, tapping fields.
//
// Built to stay smooth on a slow tablet:
//  - the whole picture lives on one fixed-size canvas (the "sheet"). Dragging and pinching only move
//    and scale that canvas with a CSS transform, so nothing is repainted while fingers move.
//  - when the fingers rest, a second canvas the size of the screen is painted sharp at the current zoom
//    and laid on top.
//  - colouring a field repaints only the small box around that field, on both canvases.
import { prepare, paintAll, paintOne, hit } from './render.js';

const S_MAX = 8;            // closest zoom: screen pixels per sheet unit
const NUM_PX = 6.5;         // numbers smaller than this on screen are left out of the sharp layer
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e; };

export function createSession(stage, data, save, on = {}) {
  const P = prepare(data);
  const st = { filled: new Uint8Array(P.n), sel: -1 };
  const left = P.perCol.slice(), total = P.fields.length;
  let done = 0, dead = false;

  if (save && save.n === total && typeof save.f === 'string') {
    P.fields.forEach((k, i) => {
      if ((parseInt(save.f[i >> 2] || '0', 16) >> (i & 3)) & 1) { st.filled[k] = 1; left[P.col[k]]--; done++; }
    });
  }

  // ---- the two layers
  const CS = navigator.deviceMemory && navigator.deviceMemory <= 2 ? 1536 : 2048;
  const CACHE_MIN_FS = 5 * 1000 / CS;
  stage.textContent = '';
  const sheet = el('div', 'sheet'), cache = el('canvas', 'cache'), crisp = el('canvas', 'crisp'), ping = el('div', 'ping');
  cache.width = cache.height = CS;
  sheet.appendChild(cache);
  stage.append(sheet, crisp, ping);
  const cctx = cache.getContext('2d', { alpha: false }), xctx = crisp.getContext('2d');

  const v = { s: 1, x: 0, y: 0 };
  let W = 0, H = 0, pr = 1, fitV = { s: 1, x: 0, y: 0 }, atFit = true, crispOn = false, idleT = 0, raf = 0, anim = 0;

  function paintCache() {
    cctx.setTransform(CS / 1000, 0, 0, CS / 1000, 0, 0);
    paintAll(cctx, P, st, { minFs: CACHE_MIN_FS });
  }
  function paintCrisp() {
    idleT = 0;
    if (dead || !W) return;
    const k = v.s * pr;
    xctx.setTransform(1, 0, 0, 1, 0, 0);
    xctx.clearRect(0, 0, crisp.width, crisp.height);
    xctx.setTransform(k, 0, 0, k, v.x * pr, v.y * pr);
    paintAll(xctx, P, st, { box: [-v.x / v.s, -v.y / v.s, (W - v.x) / v.s, (H - v.y) / v.s], minFs: NUM_PX / v.s });
    crisp.style.visibility = 'visible';
    crispOn = true;
  }
  function paintShape(k) {
    cctx.setTransform(CS / 1000, 0, 0, CS / 1000, 0, 0);
    paintOne(cctx, P, st, k, { minFs: CACHE_MIN_FS });
    if (crispOn) {
      const q = v.s * pr;
      xctx.setTransform(q, 0, 0, q, v.x * pr, v.y * pr);
      paintOne(xctx, P, st, k, { minFs: NUM_PX / v.s });
    }
  }
  function paintField(k) {
    paintShape(k);
    const fl = P.followers[k];          // slivers that take their colour when this field does
    if (fl) fl.forEach(paintShape);
  }
  // After a change that touches many fields (another colour chosen): the sharp layer is what the
  // player sees, so it is painted at once; the sheet underneath follows a moment later.
  let cacheDirty = false, cacheT = 0;
  function flushCache() {
    if (!cacheDirty) return;
    cacheDirty = false; clearTimeout(cacheT);
    paintCache();
  }
  function paintEverything() {
    cacheDirty = true;
    clearTimeout(cacheT);
    if (crispOn) { paintCrisp(); cacheT = setTimeout(flushCache, 40); } else flushCache();
  }

  // ---- the view
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    pr = Math.min(window.devicePixelRatio || 1, 2);
    const px = W * H * pr * pr;
    if (px > 4.2e6) pr *= Math.sqrt(4.2e6 / px);
    crisp.width = Math.round(W * pr); crisp.height = Math.round(H * pr);
    crisp.style.visibility = 'hidden';
    crispOn = false;
    const m = 14, s = Math.min(W - 2 * m, H - 2 * m) / 1000;
    fitV = { s, x: (W - 1000 * s) / 2, y: (H - 1000 * s) / 2 };
  }
  function limit() {
    v.s = clamp(v.s, fitV.s * 0.8, Math.max(S_MAX, fitV.s * 2));
    const size = 1000 * v.s, m = Math.min(W, H) * 0.3;
    v.x = clamp(v.x, m - size, W - m); v.y = clamp(v.y, m - size, H - m);
  }
  function show() { raf = 0; sheet.style.transform = `translate3d(${v.x.toFixed(2)}px,${v.y.toFixed(2)}px,0) scale(${v.s.toFixed(5)})`; }
  function moved() {
    limit();
    atFit = false;
    flushCache();
    if (crispOn) { crisp.style.visibility = 'hidden'; crispOn = false; }
    if (!raf) raf = requestAnimationFrame(show);
    clearTimeout(idleT);
    idleT = setTimeout(paintCrisp, 110);
  }
  function zoomAt(px, py, k) {
    const ns = clamp(v.s * k, fitV.s * 0.8, Math.max(S_MAX, fitV.s * 2));
    k = ns / v.s;
    v.x = px - (px - v.x) * k; v.y = py - (py - v.y) * k; v.s = ns;
  }
  function animate(to, ms, then) {
    cancelAnimationFrame(anim);
    const from = { s: v.s, x: v.x, y: v.y }, t0 = performance.now();
    const step = (t) => {
      const u = clamp((t - t0) / ms, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      v.s = from.s * Math.pow(to.s / from.s, e); v.x = from.x + (to.x - from.x) * e; v.y = from.y + (to.y - from.y) * e;
      moved();
      if (u < 1) anim = requestAnimationFrame(step); else { anim = 0; if (then) then(); }
    };
    anim = requestAnimationFrame(step);
  }
  function fit(now) {
    if (now) { v.s = fitV.s; v.x = fitV.x; v.y = fitV.y; moved(); atFit = true; return; }
    animate(fitV, 280, () => { atFit = true; });
  }
  function resize() {
    const wasFit = atFit;
    measure();
    if (!W || !H) return;
    if (wasFit) { v.s = fitV.s; v.x = fitV.x; v.y = fitV.y; }
    moved();
    atFit = wasFit;
  }

  // ---- colouring
  function fill(k) {
    const c = P.col[k];
    st.filled[k] = 1; done++; left[c]--;
    paintField(k);
    if (on.fill) on.fill(c, left[c], done, total);
  }
  const wants = (k) => k >= 0 && !st.filled[k] && P.col[k] === st.sel;
  function tap(px, py) {
    const x = (px - v.x) / v.s, y = (py - v.y) / v.s;
    const k = hit(P, x, y);
    if (wants(k)) { fill(k); return; }
    if (st.sel >= 0) {
      // a finger is not a needle: look around the tap for a waiting field of the chosen colour
      for (const r of [9, 17]) {
        for (let a = 0; a < 8; a++) {
          const n = hit(P, x + r / v.s * Math.cos(a * Math.PI / 4), y + r / v.s * Math.sin(a * Math.PI / 4));
          if (wants(n)) { fill(n); return; }
        }
      }
    }
    if (k >= 0 && !st.filled[k] && on.wrong) on.wrong(P.col[k]);
  }
  function select(c) {
    if (c === st.sel) return;
    const old = st.sel;
    st.sel = c;
    const ks = P.fields.filter((k) => !st.filled[k] && (P.col[k] === old || P.col[k] === c));
    if (ks.length > 24) paintEverything(); else ks.forEach(paintField);
  }
  function hint() {
    if (st.sel < 0 || !W) return;
    const cx = (W / 2 - v.x) / v.s, cy = (H / 2 - v.y) / v.s;
    let best = null, bd = Infinity;
    for (const k of P.fields) {
      if (st.filled[k] || P.col[k] !== st.sel) continue;
      for (const li of P.labelsOf[k] || []) {
        const l = P.labels[li], d = Math.hypot(l[1] - cx, l[2] - cy);
        if (d < bd) { bd = d; best = l; }
      }
    }
    if (!best) return;
    const s = clamp(Math.max(v.s, 20 / best[3]), fitV.s, Math.max(S_MAX, fitV.s * 2));
    const sx = best[1] * v.s + v.x, sy = best[2] * v.s + v.y;
    const seen = s === v.s && sx > W * 0.12 && sx < W * 0.88 && sy > H * 0.12 && sy < H * 0.88;
    const mark = () => {
      ping.style.left = (best[1] * v.s + v.x) + 'px'; ping.style.top = (best[2] * v.s + v.y) + 'px';
      ping.classList.remove('on'); void ping.offsetWidth; ping.classList.add('on');
    };
    if (seen) mark(); else animate({ s, x: W / 2 - best[1] * s, y: H / 2 - best[2] * s }, 380, mark);
  }
  function reset() {
    st.filled.fill(0); done = 0;
    P.perCol.forEach((n, c) => { left[c] = n; });
    st.sel = -1;
    paintEverything();
  }

  // ---- fingers
  const ptrs = new Map();
  let dragged = false, multi = false, sx = 0, sy = 0, lastD = 1, lastMx = 0, lastMy = 0, rect = null;
  const pinchStart = () => {
    const [a, b] = [...ptrs.values()];
    lastD = Math.hypot(a.x - b.x, a.y - b.y) || 1; lastMx = (a.x + b.x) / 2; lastMy = (a.y + b.y) / 2;
  };
  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimationFrame(anim); anim = 0;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { dragged = false; multi = false; sx = e.clientX; sy = e.clientY; rect = stage.getBoundingClientRect(); }
    else if (ptrs.size === 2) { multi = true; pinchStart(); }
  }
  function move(e) {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    if (ptrs.size === 1) {
      if (!dragged && Math.hypot(e.clientX - sx, e.clientY - sy) < 9) return;
      dragged = true;
      v.x += e.clientX - p.x; v.y += e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      moved();
    } else if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomAt(mx - rect.left, my - rect.top, d / lastD);
      v.x += mx - lastMx; v.y += my - lastMy;
      lastD = d; lastMx = mx; lastMy = my;
      moved();
    }
  }
  function up(e) {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 1) { const q = [...ptrs.values()][0]; sx = q.x; sy = q.y; dragged = true; }
    if (ptrs.size === 0 && !dragged && !multi && e.type === 'pointerup') tap(e.clientX - rect.left, e.clientY - rect.top);
  }
  function wheel(e) {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0022));
    moved();
  }
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  paintCache();
  measure();
  fit(true);

  return {
    pal: data.pal, left, total,
    get done() { return done; },
    get sel() { return st.sel; },
    select, fit: () => fit(false), hint, reset,
    /** For the desk tests: colour the next waiting field of the chosen colour. */
    fillNext() { const k = P.fields.find((f) => !st.filled[f] && P.col[f] === st.sel); if (k !== undefined) fill(k); },
    view: v,
    /** For the desk tests: milliseconds for [the whole sheet, the sharp layer, one field]. */
    bench() {
      // reading a pixel back makes the browser finish the painting before the clock is read
      const settle = () => { cctx.getImageData(0, 0, 1, 1); xctx.getImageData(0, 0, 1, 1); return performance.now(); };
      const t0 = settle(); paintCache();
      const t1 = settle(); paintCrisp();
      const t2 = settle();
      for (let i = 0; i < 20; i++) paintField(P.fields[(i * 37) % total]);
      const t3 = settle();
      return [t1 - t0, t2 - t1, (t3 - t2) / 20].map((ms) => Math.round(ms * 10) / 10);
    },
    /** What to keep so the picture can be continued later. */
    state() {
      let f = '';
      for (let i = 0; i < total; i += 4) {
        let nib = 0;
        for (let b = 0; b < 4 && i + b < total; b++) if (st.filled[P.fields[i + b]]) nib |= 1 << b;
        f += nib.toString(16);
      }
      return { n: total, d: done, f };
    },
    /** A small picture of the sheet as it is now, for the gallery. */
    thumb(size = 360) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const x = c.getContext('2d', { alpha: false }), lw = P.lw;
      x.setTransform(size / 1000, 0, 0, size / 1000, 0, 0);
      P.lw = lw * 1.6;                       // a little bolder, so the lines survive the small size
      paintAll(x, P, { filled: st.filled, sel: -1 }, { numbers: false });
      P.lw = lw;
      try { return c.toDataURL('image/webp', 0.8); } catch (e) { return ''; }
    },
    destroy() {
      dead = true;
      clearTimeout(idleT); clearTimeout(cacheT); cancelAnimationFrame(raf); cancelAnimationFrame(anim);
      ro.disconnect();
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stage.textContent = '';
    },
  };
}
