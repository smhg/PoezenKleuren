// Drawing kit for the colouring pictures. Used at the desk only: `node dev/bake.mjs <id>` turns a
// picture written with this kit into the data file the game loads. See dev/ART-GUIDE.md.
//
// A picture is a list of shapes on a 1000 x 1000 sheet, painted in order: a later shape covers an
// earlier one. Every shape is a closed path. A shape can be clipped to an earlier shape (its "part"),
// which is how a pattern stays inside a silhouette.

export const TAU = Math.PI * 2;
const num = (v) => String(Math.round(v * 10) / 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------------------------------- paths
export class Path {
  constructor(c = []) { this.c = c; }
  M(x, y) { this.c.push(['M', x, y]); return this; }
  L(x, y) { this.c.push(['L', x, y]); return this; }
  Q(ax, ay, x, y) { this.c.push(['Q', ax, ay, x, y]); return this; }
  C(ax, ay, bx, by, x, y) { this.c.push(['C', ax, ay, bx, by, x, y]); return this; }
  Z() { this.c.push(['Z']); return this; }
  /** Both paths as one shape (for holes: give the hole the opposite direction). */
  add(o) { return new Path(this.c.concat(o.c)); }
  map(fn) {
    return new Path(this.c.map((k) => {
      const o = [k[0]];
      for (let i = 1; i < k.length; i += 2) { const p = fn(k[i], k[i + 1]); o.push(p[0], p[1]); }
      return o;
    }));
  }
  /** Scale, then rotate (radians, clockwise on screen), then move to x, y. */
  at(x = 0, y = 0, rot = 0, sx = 1, sy = sx) {
    const co = Math.cos(rot), si = Math.sin(rot);
    return this.map((px, py) => [x + px * sx * co - py * sy * si, y + px * sx * si + py * sy * co]);
  }
  /** Mirror left to right around the vertical line x = cx. */
  flipX(cx = 500) { return this.map((x, y) => [2 * cx - x, y]); }
  d() { return this.c.map((k) => k[0] + k.slice(1).map(num).join(' ')).join(''); }
  /** All sub-paths as point lists, curves cut into pieces of about `step` units. */
  pts(step = 1) {
    const out = [];
    let cur = null, px = 0, py = 0;
    const seg = (len) => clamp(Math.ceil(len / step), 2, 120);
    const to = (x, y) => { cur.push([x, y]); px = x; py = y; };
    for (const k of this.c) {
      if (k[0] === 'M') { cur = [[k[1], k[2]]]; out.push(cur); px = k[1]; py = k[2]; }
      else if (k[0] === 'L') to(k[1], k[2]);
      else if (k[0] === 'Q') {
        const sx = px, sy = py, [, ax, ay, x, y] = k;
        const n = seg(Math.hypot(ax - sx, ay - sy) + Math.hypot(x - ax, y - ay));
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; to(u * u * sx + 2 * u * t * ax + t * t * x, u * u * sy + 2 * u * t * ay + t * t * y); }
      } else if (k[0] === 'C') {
        const sx = px, sy = py, [, ax, ay, bx, by, x, y] = k;
        const n = seg(Math.hypot(ax - sx, ay - sy) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by));
        for (let i = 1; i <= n; i++) {
          const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
          to(a * sx + b * ax + c * bx + e * x, a * sy + b * ay + c * by + e * y);
        }
      }
    }
    return out;
  }
  /** The filled outline as polygons. */
  flat(step = 1) { return this.pts(step).filter((p) => p.length > 2); }
  bbox() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of this.pts(3)) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }
}

/** True if x, y lies inside the polygons (as returned by Path.flat). */
export function inside(polys, x, y) {
  let hit = false;
  for (const p of polys) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
  }
  return hit;
}

/** A random number maker that gives the same numbers every time for the same seed. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(r.range(lo, hi + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  return r;
}

// ------------------------------------------------------------------------------------ primitives
// Unless said otherwise a primitive is made around 0, 0: put it in place with .at(x, y, rot, scale).

export function ellipse(cx, cy, rx, ry = rx, rot = 0) {
  const k = 0.5522847, a = rx * k, b = ry * k;
  return new Path().M(rx, 0).C(rx, b, a, ry, 0, ry).C(-a, ry, -rx, b, -rx, 0).C(-rx, -b, -a, -ry, 0, -ry).C(a, -ry, rx, -b, rx, 0).Z().at(cx, cy, rot);
}
export const circle = (cx, cy, r) => ellipse(cx, cy, r, r);

/** Straight-sided shape through the points [[x, y], ...]. */
export function poly(pts) {
  const p = new Path().M(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.L(pts[i][0], pts[i][1]);
  return p.Z();
}
export const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
/** A picture frame: the rectangle x, y, w, h with a hole that leaves a border t wide. */
export const frame = (x, y, w, h, t) => rect(x, y, w, h).add(poly([[x + t, y + t], [x + t, y + h - t], [x + w - t, y + h - t], [x + w - t, y + t]]));

/** Smooth closed shape through the points. A point written [x, y, 1] is a sharp corner (an ear tip). */
export function blob(pts, t = 1) {
  const n = pts.length, p = new Path().M(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * t / 6, p1[1] + (p2[1] - p0[1]) * t / 6];
    const c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * t / 6, p2[1] - (p3[1] - p1[1]) * t / 6];
    p.C(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
  }
  return p.Z();
}
/** Smooth open line through the points (for ink lines, or continued onto `path`). */
export function curve(pts, t = 1, path = null) {
  const n = pts.length, p = path || new Path().M(pts[0][0], pts[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    p.C(p1[0] + (p2[0] - p0[0]) * t / 6, p1[1] + (p2[1] - p0[1]) * t / 6, p2[0] - (p3[0] - p1[0]) * t / 6, p2[1] - (p3[1] - p1[1]) * t / 6, p2[0], p2[1]);
  }
  return p;
}
export const line = (x0, y0, x1, y1) => new Path().M(x0, y0).L(x1, y1);

/** Petal from 0, 0 along +x: pointed at the start, round at the tip. w is the full width. */
export function petal(len, w) {
  const h = w * 0.67;
  return new Path().M(0, 0).C(len * 0.25, -h, len, -h, len, 0).C(len, h, len * 0.25, h, 0, 0).Z();
}
/** Leaf from 0, 0 along +x: pointed at both ends. pos (0..1) moves the widest place. */
export function leaf(len, w, pos = 0.5) {
  return new Path().M(0, 0).Q(len * pos, -w, len, 0).Q(len * pos, w, 0, 0).Z();
}
/** One half of a leaf (side 1 or -1): two of them make a leaf with a vein. */
export function halfLeaf(len, w, side = 1, pos = 0.5) {
  return new Path().M(0, 0).Q(len * pos, -w * side, len, 0).Z();
}
/** Drop from 0, 0 along +x: pointed at the start, fat at the end. */
export function drop(len, w) {
  const h = w * 0.67;
  return new Path().M(0, 0).C(len * 0.4, -h * 0.15, len, -h * 1.1, len, 0).C(len, h * 1.1, len * 0.4, h * 0.15, 0, 0).Z();
}
/** Heart around 0, 0, s wide. */
export function heart(s) {
  return new Path().M(0, -0.25 * s).C(0, -0.6 * s, -0.5 * s, -0.6 * s, -0.5 * s, -0.25 * s).C(-0.5 * s, 0.05 * s, -0.2 * s, 0.25 * s, 0, 0.5 * s)
    .C(0.2 * s, 0.25 * s, 0.5 * s, 0.05 * s, 0.5 * s, -0.25 * s).C(0.5 * s, -0.6 * s, 0, -0.6 * s, 0, -0.25 * s).Z();
}
/** Star with n points around 0, 0: outer radius r1, inner radius r2, first point up. */
export function star(n, r1, r2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return poly(pts);
}
/** Regular polygon with n corners around 0, 0. */
export function ngon(n, r, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return poly(pts);
}
function arcTo(p, r, a1, a2) {
  const n = Math.max(1, Math.ceil(Math.abs(a2 - a1) / (Math.PI / 2) - 1e-9)), da = (a2 - a1) / n, k = 4 / 3 * Math.tan(da / 4);
  for (let i = 0; i < n; i++) {
    const a = a1 + i * da, b = a + da;
    p.C(r * (Math.cos(a) - k * Math.sin(a)), r * (Math.sin(a) + k * Math.cos(a)), r * (Math.cos(b) + k * Math.sin(b)), r * (Math.sin(b) - k * Math.cos(b)), r * Math.cos(b), r * Math.sin(b));
  }
}
/** Piece of a ring around 0, 0 between radius r1 and r2, from angle a1 to a2 (radians). r1 = 0 gives a pie slice. */
export function wedge(r1, r2, a1, a2) {
  const p = new Path();
  if (r1 <= 0) { p.M(0, 0).L(r2 * Math.cos(a1), r2 * Math.sin(a1)); arcTo(p, r2, a1, a2); return p.Z(); }
  p.M(r1 * Math.cos(a1), r1 * Math.sin(a1)).L(r2 * Math.cos(a1), r2 * Math.sin(a1));
  arcTo(p, r2, a1, a2);
  p.L(r1 * Math.cos(a2), r1 * Math.sin(a2));
  arcTo(p, r1, a2, a1);
  return p.Z();
}
/** Open arc around cx, cy (for ink lines such as a closed, sleeping eye). */
export function arc(cx, cy, r, a1, a2) {
  const p = new Path().M(r * Math.cos(a1), r * Math.sin(a1));
  arcTo(p, r, a1, a2);
  return p.at(cx, cy);
}

/** Points along a smooth line through pts, about `spacing` apart, each with its direction: [x, y, angle]. */
export function along(pts, spacing = 20) {
  const dense = pts.length > 2 ? curve(pts).pts(3)[0] : [pts[0], pts[1]];
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = len[len.length - 1], m = Math.max(1, Math.round(total / spacing)), out = [];
  let j = 0;
  for (let i = 0; i <= m; i++) {
    const s = total * i / m;
    while (j < dense.length - 2 && len[j + 1] < s) j++;
    const a = dense[j], b = dense[j + 1], t = len[j + 1] > len[j] ? (s - len[j]) / (len[j + 1] - len[j]) : 0;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]);
  }
  return out;
}
/** A band of width w along a smooth line through pts (a tail, a stem, a branch). w may be a function of 0..1 for a taper. */
export function ribbon(pts, w, spacing = 22) {
  const straight = pts.length === 2 && typeof w !== 'function';
  const mid = along(pts, straight ? 1e9 : spacing), n = mid.length, left = [], right = [];
  mid.forEach(([x, y, a], i) => {
    const h = (typeof w === 'function' ? w(i / (n - 1)) : w) / 2, nx = -Math.sin(a), ny = Math.cos(a);
    left.push([x + nx * h, y + ny * h]); right.push([x - nx * h, y - ny * h]);
  });
  right.reverse();
  if (straight) return poly([...left, ...right]);
  const p = new Path().M(left[0][0], left[0][1]);
  curve(left, 1, p);
  p.L(right[0][0], right[0][1]);
  curve(right, 1, p);
  return p.Z();
}
/** The area between two smooth lines (both given left to right). */
export function strip(top, bottom) {
  const p = new Path().M(top[0][0], top[0][1]);
  curve(top, 1, p);
  const b = bottom.slice().reverse();
  p.L(b[0][0], b[0][1]);
  curve(b, 1, p);
  return p.Z();
}

// -------------------------------------------------------------------------------------- picture
export class Pic {
  constructor() { this.pal = []; this.items = []; this._polys = new Map(); }
  /** The number of a colour in this picture's paint box (added on first use). */
  col(hex) {
    hex = hex.toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(hex)) throw new Error('colour must look like #a1b2c3: ' + hex);
    let i = this.pal.indexOf(hex);
    if (i < 0) { i = this.pal.length; this.pal.push(hex); }
    return i;
  }
  cols(...hexes) { return hexes.flat().map((h) => this.col(h)); }
  _push(it, o) {
    if (o.clip !== undefined && o.clip !== null && o.clip >= 0) {
      if (!this.items[o.clip] || this.items[o.clip].k === 'i') throw new Error('clip must be the number of an earlier shape');
      it.clip = o.clip;
    } else it.clip = -1;
    this.items.push(it);
    return this.items.length - 1;
  }
  /** A field to colour with paint box colour c. Returns the shape's number (use it as clip for a pattern). */
  field(path, c, o = {}) {
    if (!(c >= 0 && c < this.pal.length)) throw new Error('unknown colour number ' + c);
    return this._push({ k: 'f', path, c }, o);
  }
  /** A shape that is already coloured and cannot be painted (a pupil, a shine in an eye). */
  fixed(path, hex, o = {}) { return this._push({ k: 'x', path, hex: hex.toLowerCase() }, o); }
  /** A drawn line that is not a field (whiskers, a mouth, a leaf vein). w = line width, default 1.5. */
  ink(path, o = {}) { return this._push({ k: 'i', path, w: o.w || 0 }, o); }
  polys(i) { if (!this._polys.has(i)) this._polys.set(i, this.items[i].path.flat(2)); return this._polys.get(i); }
  bbox(i) { return this.items[i].path.bbox(); }
}

// ------------------------------------------------------------------------------------- patterns
// Each pattern lays shapes over the part with number `part` and clips them to it. Colours are paint
// box numbers (from pic.col / pic.cols). Shapes that end up hidden or too small are dropped at baking.

const picker = (cols, mode, rnd) => (i, j) => {
  if (mode === 'random') return rnd.pick(cols);
  const k = mode === 'diag' ? i + j : mode === 'col' ? j : i;
  return cols[((k % cols.length) + cols.length) % cols.length];
};
function lattice(pic, part, angle) {
  const [x0, y0, x1, y1] = pic.bbox(part), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const R = Math.hypot(x1 - x0, y1 - y0) / 2, co = Math.cos(angle), si = Math.sin(angle);
  return { cx, cy, R, box: [x0, y0, x1, y1], put: (lx, ly) => [cx + lx * co - ly * si, cy + lx * si + ly * co],
    near: (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m };
}

/** Fish scales / roof tiles / feathers. r = scale size, inner = colours for a dot on each scale (or null). */
export function scales(pic, part, o = {}) {
  const { r = 24, cols, angle = 0, inner = null, mode = 'row', rise = 0.62, rnd = rng(11) } = o;
  const g = lattice(pic, part, angle), pick = picker(cols, mode, rnd), pickIn = inner && picker(inner, mode, rnd);
  const dx = 2 * r * 0.94, dy = r * rise, n = Math.ceil(g.R / dy) + 2, m = Math.ceil(g.R / dx) + 2;
  for (let i = n; i >= -n; i--) {
    for (let j = -m; j <= m; j++) {
      const [x, y] = g.put(j * dx + (i & 1 ? dx / 2 : 0), i * dy);
      if (!g.near(x, y, r)) continue;
      pic.field(circle(x, y, r), pick(i, j), { clip: part });
      if (inner) { const [ix, iy] = g.put(j * dx + (i & 1 ? dx / 2 : 0), i * dy + r * 0.52); pic.field(circle(ix, iy, r * 0.25), pickIn(i + 1, j), { clip: part }); }
    }
  }
}

/** Stripes. w = width (or a list of widths that repeats), wave = height of the waves (0 = straight), dots = { r, cols, step }. */
export function bands(pic, part, o = {}) {
  const { w = 30, cols, angle = 0, wave = 0, wlen = 140, dots = null, mode = 'row', rnd = rng(12) } = o;
  const g = lattice(pic, part, angle), pick = picker(cols, mode, rnd), ws = Array.isArray(w) ? w : [w];
  const pickDot = dots && picker(dots.cols, 'row', rnd);
  const edge = (off) => {
    const pts = [], step = wave ? wlen / 4 : g.R * 2 + 40;
    for (let x = -g.R - 20; x <= g.R + 20 + step * 0.5; x += step) pts.push(g.put(x, off + (wave ? wave * Math.sin(x / wlen * TAU) : 0)));
    return pts;
  };
  let off = -g.R - 20, k = 0;
  while (off < g.R + 20) {
    const wk = ws[k % ws.length], top = edge(off), bot = edge(off + wk);
    pic.field(wave ? strip(top, bot) : poly([top[0], top[top.length - 1], bot[bot.length - 1], bot[0]]), pick(k, 0), { clip: part });
    if (dots && wk >= dots.r * 2.6) {
      const step = dots.step || dots.r * 4;
      for (let x = -g.R; x <= g.R; x += step) {
        const [px, py] = g.put(x + (k & 1 ? step / 2 : 0), off + wk / 2 + (wave ? wave * Math.sin((x + (k & 1 ? step / 2 : 0)) / wlen * TAU) : 0));
        if (g.near(px, py, dots.r)) pic.field(circle(px, py, dots.r), pickDot(k, 0), { clip: part });
      }
    }
    off += wk; k++;
  }
}

/** Rings around cx, cy, largest first. sectors > 0 cuts every ring into that many pieces (or a function of the ring number). */
export function rings(pic, part, o = {}) {
  const { step = 30, cols, sectors = 0, twist = 0.5, r0 = 0, mode = 'diag', rnd = rng(13) } = o;
  const [x0, y0, x1, y1] = pic.bbox(part), cx = o.cx ?? (x0 + x1) / 2, cy = o.cy ?? (y0 + y1) / 2;
  const rmax = o.rmax ?? Math.max(Math.hypot(x0 - cx, y0 - cy), Math.hypot(x1 - cx, y0 - cy), Math.hypot(x0 - cx, y1 - cy), Math.hypot(x1 - cx, y1 - cy));
  const pick = picker(cols, mode, rnd), n = Math.ceil((rmax - r0) / step);
  for (let k = n; k >= 1; k--) {
    const ra = r0 + (k - 1) * step, rb = r0 + k * step, s = typeof sectors === 'function' ? sectors(k) : sectors;
    if (!s) { pic.field(circle(cx, cy, rb), pick(k, 0), { clip: part }); continue; }
    for (let j = 0; j < s; j++) {
      const a = (j + k * twist) * TAU / s;
      pic.field(wedge(ra, rb, a, a + TAU / s).at(cx, cy), pick(k, j), { clip: part });
    }
  }
  if (r0 > 0 && o.core !== undefined) pic.field(circle(cx, cy, r0), o.core, { clip: part });
}

/** Rays (pie slices) from cx, cy. */
export function rays(pic, part, o = {}) {
  const { n = 16, cols, a0 = 0, mode = 'col', rnd = rng(14) } = o;
  const [x0, y0, x1, y1] = pic.bbox(part), cx = o.cx ?? (x0 + x1) / 2, cy = o.cy ?? (y0 + y1) / 2;
  const R = Math.hypot(x1 - x0, y1 - y0), pick = picker(cols, mode, rnd);
  for (let j = 0; j < n; j++) {
    const a = a0 + j * TAU / n, b = a + TAU / n;
    pic.field(poly([[0, 0], [R * Math.cos(a), R * Math.sin(a)], [R * Math.cos(b), R * Math.sin(b)]]).at(cx, cy), pick(0, j), { clip: part });
  }
}

/** Square tiles. inner: 'circle', 'diamond' or null puts a smaller shape on every tile. */
export function grid(pic, part, o = {}) {
  const { cell = 40, cols, angle = 0, inner = null, innerCols = cols, innerSize = 0.55, mode = 'diag', rnd = rng(15) } = o;
  const g = lattice(pic, part, angle), pick = picker(cols, mode, rnd), pickIn = picker(innerCols, mode, rnd), n = Math.ceil(g.R / cell) + 1;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const [x, y] = g.put(j * cell, i * cell);
    if (!g.near(x, y, cell)) continue;
    pic.field(rect(-cell / 2, -cell / 2, cell, cell).at(x, y, angle), pick(i, j), { clip: part });
    if (inner === 'circle') pic.field(circle(x, y, cell * innerSize / 2), pickIn(i + 1, j), { clip: part });
    if (inner === 'diamond') pic.field(ngon(4, cell * innerSize / 2 * 1.3, angle).at(x, y), pickIn(i + 1, j), { clip: part });
  }
}

/** Honeycomb. inner: colours for a dot in every cell (or null). */
export function hexes(pic, part, o = {}) {
  const { r = 26, cols, angle = 0, inner = null, mode = 'diag', rnd = rng(16) } = o;
  const g = lattice(pic, part, angle), pick = picker(cols, mode, rnd), pickIn = inner && picker(inner, mode, rnd);
  const dx = r * Math.sqrt(3), dy = r * 1.5, n = Math.ceil(g.R / dy) + 1, m = Math.ceil(g.R / dx) + 1;
  for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) {
    const [x, y] = g.put(j * dx + (i & 1 ? dx / 2 : 0), i * dy);
    if (!g.near(x, y, r)) continue;
    pic.field(ngon(6, r, angle + Math.PI / 6).at(x, y), pick(i, j), { clip: part });
    if (inner) pic.field(circle(x, y, r * 0.45), pickIn(i + 1, j), { clip: part });
  }
}

/**
 * Loose things strewn over a part. Calls motif(x, y, i, rnd) for every place found.
 * dist = least distance between two places, margin = least distance to the part's edge,
 * avoid = [[x, y, r], ...] circles to keep free. Returns the places.
 */
export function scatter(pic, part, o, motif) {
  const { dist = 60, margin = 0, avoid = [], tries = 4000, rnd = rng(17) } = o;
  const polys = pic.polys(part), [x0, y0, x1, y1] = pic.bbox(part), pts = [];
  for (let t = 0; t < tries; t++) {
    const x = rnd.range(x0, x1), y = rnd.range(y0, y1);
    if (!inside(polys, x, y)) continue;
    if (avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) continue;
    if (pts.some(([px, py]) => Math.hypot(x - px, y - py) < dist)) continue;
    if (margin) {
      let ok = true;
      for (let k = 0; k < 8 && ok; k++) ok = inside(polys, x + margin * Math.cos(k * TAU / 8), y + margin * Math.sin(k * TAU / 8));
      if (!ok) continue;
    }
    pts.push([x, y]);
  }
  pts.forEach(([x, y], i) => motif(x, y, i, rnd));
  return pts;
}

// --------------------------------------------------------------------------------------- motifs
/** Flower: n petals (colours cols, repeating) and a heart (colour mid). */
export function flower(pic, x, y, r, o = {}) {
  const { n = 6, cols, mid, rot = 0, clip = -1, midR = 0.3, shape = petal } = o;
  const w = Math.min(r * 0.95, 1.35 * r * Math.tan(Math.PI / n));
  for (let i = 0; i < n; i++) pic.field(shape(r, w).at(x, y, rot + i * TAU / n), cols[i % cols.length], { clip });
  if (mid !== undefined) pic.field(circle(x, y, r * midR), mid, { clip });
}
/** Circles inside each other, largest first: cols = [outer, ..., inner]. */
export function target(pic, x, y, r, o = {}) {
  const { cols, clip = -1 } = o;
  cols.forEach((c, i) => pic.field(circle(x, y, r * (1 - i / cols.length)), c, { clip }));
}
/** Leaf with a vein: two halves, cols = [one side, other side]. */
export function leafPair(pic, x, y, len, w, rot, o = {}) {
  const { cols, clip = -1 } = o;
  pic.field(halfLeaf(len, w, 1).at(x, y, rot), cols[0], { clip });
  pic.field(halfLeaf(len, w, -1).at(x, y, rot), cols[1 % cols.length], { clip });
}
/** Paisley drop: cols = [outer, inner, dot]. */
export function paisley(pic, x, y, len, rot, o = {}) {
  const { cols, clip = -1 } = o, w = len * 0.62;
  pic.field(drop(len, w).at(x, y, rot), cols[0], { clip });
  const c = Math.cos(rot), s = Math.sin(rot);
  if (cols.length > 1) pic.field(drop(len * 0.62, w * 0.6).at(x + len * 0.3 * c, y + len * 0.3 * s, rot), cols[1], { clip });
  if (cols.length > 2) pic.field(circle(x + len * 0.72 * c, y + len * 0.72 * s, len * 0.09), cols[2], { clip });
}
/** A stem along pts with leaves left and right. stem = colour, leafCols = colours of the leaves. */
export function vine(pic, pts, o = {}) {
  const { w = 7, stem, leafCols, len = 30, lw = 15, step = 42, clip = -1, split = false } = o;
  along(pts, step).forEach(([x, y, a], i) => {
    if (i === 0) return;
    const rot = a + (i % 2 ? -1 : 1) * 0.95;
    if (split) leafPair(pic, x, y, len, lw, rot, { cols: [leafCols[i % leafCols.length], leafCols[(i + 1) % leafCols.length]], clip });
    else pic.field(leaf(len, lw).at(x, y, rot), leafCols[i % leafCols.length], { clip });
  });
  pic.field(ribbon(pts, w), stem, { clip });
}
