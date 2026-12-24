// Paints a picture (the data baked into pics/<id>.js) onto a canvas. Used by the game, by the
// gallery thumbnails and by the desk tools in dev/.
//
// Shapes are painted in order, a later one over an earlier one. A shape may be clipped to an earlier
// shape (its part). State: st.filled[k] = 1 when field k is coloured, st.sel = the chosen colour.

export const LINE = '#2b2a33';
export const PAPER = '#ffffff';
export const MARK = '#c6cfdf';       // fields of the chosen colour that still wait
const NUMBER = '#4a4854';
const FONT = 'ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';

const FIELD = 0, FIXED = 1, INK = 2, OUTLINE = 3, CLIP = 4;

export function prepare(data) {
  const S = data.S, n = S.length;
  const P = {
    data, n, pal: data.pal, lw: data.lw || 1.5,
    path: new Array(n), kind: new Uint8Array(n), col: new Int16Array(n).fill(-1), clip: new Int32Array(n).fill(-1),
    fix: new Array(n), w: new Float32Array(n), bb: new Float32Array(n * 4),
    // a sliver too small to tap follows a neighbouring field: master[sliver] = that field
    master: new Int32Array(n).fill(-1), followers: new Array(n),
    labels: data.L, labelsOf: new Array(n), fields: [], perCol: new Array(data.pal.length).fill(0),
  };
  for (let i = 0; i < n; i++) {
    const s = S[i];
    if (s.o !== undefined) {
      P.path[i] = P.path[s.o]; P.kind[i] = OUTLINE;
      for (let k = 0; k < 4; k++) P.bb[i * 4 + k] = P.bb[s.o * 4 + k];
    } else {
      P.path[i] = new Path2D(s.d);
      P.kind[i] = s.c !== undefined ? FIELD : s.f ? FIXED : s.k === 2 ? INK : CLIP;
      for (let k = 0; k < 4; k++) P.bb[i * 4 + k] = s.b[k];
      if (s.c !== undefined) { P.col[i] = s.c; P.fields.push(i); P.perCol[s.c]++; }
      if (s.f) P.fix[i] = s.f;
      if (s.w) P.w[i] = s.w;
      if (s.m !== undefined) { P.master[i] = s.m; (P.followers[s.m] || (P.followers[s.m] = [])).push(i); }
    }
    if (s.p !== undefined) P.clip[i] = s.p;
  }
  data.L.forEach((l, li) => { (P.labelsOf[l[0]] || (P.labelsOf[l[0]] = [])).push(li); });
  return P;
}

function colourOf(P, st, j) {
  if (P.kind[j] === FIXED) {
    const m = P.master[j];
    return m < 0 || st.filled[m] ? P.fix[j] : P.col[m] === st.sel ? MARK : PAPER;
  }
  return st.filled[j] ? P.pal[P.col[j]] : P.col[j] === st.sel ? MARK : PAPER;
}

function clipTo(ctx, P, p) {
  for (; p >= 0; p = P.clip[p]) ctx.clip(P.path[p]);
}

function run(ctx, P, st, list) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = LINE;
  let cur = -1;
  for (let a = 0; a < list.length; a++) {
    const j = list[a], cl = P.clip[j], kind = P.kind[j];
    if (kind === CLIP) continue;
    if (cl !== cur) {
      if (cur >= 0) ctx.restore();
      if (cl >= 0) { ctx.save(); clipTo(ctx, P, cl); }
      cur = cl;
    }
    if (kind <= FIXED) { ctx.fillStyle = colourOf(P, st, j); ctx.fill(P.path[j]); }
    ctx.lineWidth = P.w[j] || P.lw;
    ctx.stroke(P.path[j]);
  }
  if (cur >= 0) ctx.restore();
}

function number(ctx, P, st, li, minFs, state) {
  const l = P.labels[li], k = l[0], fs = l[3];
  if (st.filled[k] || fs < minFs) return;
  if (fs !== state.fs) { ctx.font = `700 ${fs}px ${FONT}`; state.fs = fs; }
  ctx.fillText(P.col[k] + 1, l[1], l[2] + fs * 0.06);
}
function numberStyle(ctx) { ctx.fillStyle = NUMBER; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; }

/**
 * Paint the whole picture. The canvas transform must already map sheet units (0..1000) to pixels.
 * o.box = [x0, y0, x1, y1] in sheet units: only what touches it is painted.
 * o.numbers = false leaves the numbers out, o.minFs skips numbers smaller than this (sheet units).
 */
export function paintAll(ctx, P, st, o = {}) {
  const box = o.box, bb = P.bb;
  let list;
  if (box) {
    list = [];
    for (let j = 0; j < P.n; j++) if (bb[j * 4] < box[2] && bb[j * 4 + 2] > box[0] && bb[j * 4 + 1] < box[3] && bb[j * 4 + 3] > box[1]) list.push(j);
  } else { list = P.all || (P.all = Array.from({ length: P.n }, (_, i) => i)); }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 1000, 1000); ctx.clip();
  run(ctx, P, st, list);
  if (o.numbers !== false) {
    numberStyle(ctx);
    const state = { fs: -1 }, minFs = o.minFs || 0, L = P.labels;
    for (let li = 0; li < L.length; li++) {
      if (box && (L[li][1] < box[0] - 20 || L[li][1] > box[2] + 20 || L[li][2] < box[1] - 20 || L[li][2] > box[3] + 20)) continue;
      number(ctx, P, st, li, minFs, state);
    }
  }
  ctx.restore();
}

/**
 * Paint field k again (after it was coloured, marked or unmarked).
 * Everything inside the field's bounding box is painted afresh, cut off on whole pixels. (Cutting
 * along the field's own outline would leave a faint seam where the outline runs under other shapes,
 * because a soft-edged cut never restores the pixels on its edge completely.)
 */
export function paintOne(ctx, P, st, k, o = {}) {
  const m = ctx.getTransform(), bb = P.bb;
  const x0 = Math.floor(bb[k * 4] * m.a + m.e) - 1, y0 = Math.floor(bb[k * 4 + 1] * m.d + m.f) - 1;
  const x1 = Math.ceil(bb[k * 4 + 2] * m.a + m.e) + 1, y1 = Math.ceil(bb[k * 4 + 3] * m.d + m.f) + 1;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  ctx.setTransform(m);
  paintAll(ctx, P, st, { ...o, box: [(x0 - m.e) / m.a, (y0 - m.f) / m.d, (x1 - m.e) / m.a, (y1 - m.f) / m.d] });
  ctx.restore();
}

let probe = null;
/** The topmost shape at sheet point x, y: a field number, -1 for nothing, -2 for something that is not a field. */
export function hit(P, x, y) {
  if (!probe) probe = document.createElement('canvas').getContext('2d');
  const bb = P.bb;
  for (let j = P.n - 1; j >= 0; j--) {
    const kind = P.kind[j];
    if (kind > FIXED) continue;
    if (x < bb[j * 4] || x > bb[j * 4 + 2] || y < bb[j * 4 + 1] || y > bb[j * 4 + 3]) continue;
    if (!probe.isPointInPath(P.path[j], x, y)) continue;
    let ok = true;
    for (let p = P.clip[j]; p >= 0 && ok; p = P.clip[p]) ok = probe.isPointInPath(P.path[p], x, y);
    if (!ok) continue;
    return kind === FIELD ? j : P.master[j] >= 0 ? P.master[j] : -2;
  }
  return -1;
}

/** A fresh state: nothing coloured, no colour chosen. */
export function blank(P) { return { filled: new Uint8Array(P.n), sel: -1 }; }
/** A state with everything coloured (the finished picture). */
export function finished(P) { return { filled: new Uint8Array(P.n).fill(1), sel: -1 }; }
