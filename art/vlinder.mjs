// Vlinder: a butterfly seen from above, wings spread, over a garden ground of leaves and flowers.
//   node dev/bake.mjs vlinder
//   sh dev/shot.sh "dev/preview.html?id=vlinder&mode=both" dev/shots/vlinder.png 2000 1000
import { Pic, rect, blob, circle, ellipse, curve, line, along, ribbon, strip, wedge, drop, leaf, bands, scales, flower } from './lib.mjs';

export const meta = { id: 'vlinder', nl: 'Vlinder', hu: 'Pillangó', level: 0 };

const DEG = Math.PI / 180;

/**
 * One wing (right side). lead: points from the root out along the front edge; margin: points along the
 * outer edge; trail: points back to the root. The outer edge gets n scallops of height bump.
 * Returns the outline, two smaller shapes inside it (zone1 = without the edge band, zone2 = also without
 * the next band of width depth) and the middle of every scallop on the edge band (spots) and on its inner side (moons).
 */
function wingShape(root, lead, margin, trail, n, bump, band, depth) {
  const total = along(margin, 4).length * 4, M = along(margin, total / (2 * n));
  const out = ([x, y, a], d) => [x + Math.sin(a) * d, y - Math.cos(a) * d];
  const edge = M.map((m, i) => (i % 2 ? out(m, bump) : [...out(m, 0), 1]));
  // the second band is measured towards the wing root, so its edge cannot fold over itself in a tight bend
  const zone = (d) => M.slice(1, -1).map((m) => {
    const [x, y] = out(m, -band), l = Math.hypot(root[0] - x, root[1] - y);
    return [x + (root[0] - x) * d / l, y + (root[1] - y) * d / l];
  });
  // zone2 runs on past the front and back edge of the wing (it is clipped to zone1), so its edge has no kink there
  const z = zone(depth), nz = z.length;
  const past = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) * 160 / l, a[1] + (a[1] - b[1]) * 160 / l]; };
  const mids = M.filter((_, i) => i % 2);
  return { outline: blob([...lead, ...edge, ...trail]), zone1: blob([...lead, ...zone(0), ...trail]),
    zone2: blob([[root[0] - 60, root[1]], past(z[0], z[1]), ...z, past(z[nz - 1], z[nz - 2])]),
    spots: mids.map((m) => out(m, bump - band / 2 - 4)), moons: mids.map((m) => out(m, -band - 2)) };
}

export function draw() {
  const p = new Pic();
  const [g1, g2, g3, g4] = p.cols('#cfe8a6', '#a5d47c', '#6fb85e', '#3f8f55');
  const [cream, yellow, orange] = p.cols('#fbe9c8', '#f6cf45', '#f58a3c');
  const [pink, magenta, lilac, indigo, sky, turq, brown] = p.cols('#f5a3c6', '#d9479a', '#b79be0', '#4a55a8', '#8fd0ee', '#35b5c9', '#8a5a3c');

  // ---- garden ground: soft wavy stripes, leafy stems, flowers with leaves
  const bg = p.field(rect(0, 0, 1000, 1000), g1);
  bands(p, bg, { w: [72, 52], cols: [g1, g2], angle: -0.5, wave: 16, wlen: 230 });
  let lf = 0;
  const leafAt = (x, y, len, w, rot) => {
    p.field(leaf(len, w).at(x, y, rot), lf++ % 2 ? g4 : g3);
    p.ink(line(x + Math.cos(rot) * len * 0.12, y + Math.sin(rot) * len * 0.12, x + Math.cos(rot) * len * 0.8, y + Math.sin(rot) * len * 0.8));
  };
  const stem = (pts, step, len) => {
    along(pts, step).forEach(([x, y, a], i) => { if (i) leafAt(x, y, len, len * 0.48, a + (i % 2 ? -1 : 1) * 0.95); });
    p.field(ribbon(pts, 13), g4);
  };
  const daisy = (x, y, r, n, cols, mid, core, leaves = []) => {
    for (const a of leaves) leafAt(x + Math.cos(a * DEG) * r * 0.55, y + Math.sin(a * DEG) * r * 0.55, r * 1.25, r * 0.56, a * DEG);
    flower(p, x, y, r, { n, cols, mid, rot: -Math.PI / 2, midR: r > 45 ? 0.44 : 0.36 });
    if (r > 45) p.field(circle(x, y, r * 0.15), core);
  };
  for (const s of [-1, 1]) {
    const fl = (pts) => pts.map(([x, y]) => [500 + s * (x - 500), y]), A = (a) => (s > 0 ? a : 180 - a);
    stem(fl([[150, 950], [250, 928], [350, 952], [440, 934]]), 78, 56);
    stem(fl([[322, 84], [376, 62], [436, 74]]), 58, 44);
    daisy(500 + s * 268, 84, 48, 7, [pink], yellow, orange, [A(20), A(165)]);
    daisy(500 + s * 444, 512, 38, 6, [cream], yellow, orange, [A(-80), A(85)]);
    daisy(500 + s * 408, 898, 56, 8, [cream, lilac], yellow, magenta, [A(-55), A(-135)]);
  }
  daisy(500, 118, 50, 8, [cream], yellow, orange);
  daisy(500, 905, 50, 7, [pink], yellow, orange);

  // ---- wings: right side first, then mirrored
  for (const flip of [false, true]) {
    const put = (path) => (flip ? path.flipX() : path);
    // veins: slices from the wing root at these angles (degrees), clipped to a zone of the wing
    const slices = (part, rx, ry, angs, cols) => {
      for (let j = 0; j < angs.length - 1; j++) p.field(put(wedge(0, 700, angs[j] * DEG, angs[j + 1] * DEG).at(rx, ry)), cols[j % cols.length], { clip: part });
    };
    const eye = (x, y, r, cols, clip) => {
      [1, 0.7, 0.43].forEach((f, i) => p.field(put(circle(x, y, r * f)), cols[i], { clip }));
      p.fixed(put(circle(x, y, r * 0.2)), '#2b2a33', { clip });
      p.fixed(put(circle(x - r * 0.07, y - r * 0.08, r * 0.07)), '#ffffff', { clip });
    };
    // lower wing
    const lo = wingShape([512, 476], [[508, 468], [600, 466], [720, 486], [820, 516]], [[878, 556], [908, 650], [872, 748], [792, 826], [690, 862], [598, 838]], [[546, 760], [516, 640], [506, 540]], 7, 19, 48, 88);
    const lw = p.field(put(lo.outline), indigo);
    const l1 = p.field(put(lo.zone1), lilac, { clip: lw });
    const lAng = [-10, 14, 26, 38, 50, 62, 74, 100];
    slices(l1, 512, 476, lAng, [lilac, pink]);
    const l2 = p.field(put(lo.zone2), yellow, { clip: l1 });
    slices(l2, 512, 476, lAng, [yellow, orange]);
    p.field(put(circle(512, 476, 122)), magenta, { clip: l2 });
    eye(742, 684, 48, [indigo, sky, turq], l1);
    for (const [x, y] of lo.moons) p.field(put(circle(x, y, 27)), sky, { clip: l1 });
    for (const [x, y] of lo.spots) p.field(put(circle(x, y, 12)), yellow, { clip: lw });
    // upper wing
    const up = wingShape([514, 424], [[506, 444], [522, 392], [572, 318], [660, 234], [770, 168]], [[882, 136], [932, 222], [926, 332], [886, 432], [818, 506]], [[718, 500], [610, 478], [530, 468]], 6, 19, 50, 84);
    const uw = p.field(put(up.outline), indigo);
    const u1 = p.field(put(up.zone1), turq, { clip: uw });
    const uAng = [-80, -40, -31, -22, -12, -1, 8, 45];
    slices(u1, 514, 424, uAng, [turq, sky]);
    const u2 = p.field(put(up.zone2), pink, { clip: u1 });
    slices(u2, 514, 424, uAng, [magenta, pink]);
    p.field(put(circle(514, 424, 118)), orange, { clip: u2 });
    p.field(put(drop(172, 60).at(514, 424, -33 * DEG)), yellow, { clip: u2 });
    p.field(put(drop(94, 38).at(565, 391, -33 * DEG)), cream, { clip: u2 });
    eye(790, 290, 48, [indigo, yellow, orange], u1);
    for (const [x, y] of up.moons) p.field(put(circle(x, y, 27)), yellow, { clip: u1 });
    for (const [x, y] of up.spots) p.field(put(circle(x, y, 12)), cream, { clip: uw });
  }

  // ---- body
  p.ink(curve([[492, 348], [470, 280], [420, 215], [392, 196]]));
  p.ink(curve([[508, 348], [530, 280], [580, 215], [608, 196]]));
  for (const s of [-1, 1]) p.field(circle(500 + s * 110, 194, 9), brown);
  const abdomen = p.field(blob([[500, 458], [524, 480], [527, 560], [520, 650], [500, 714], [480, 650], [473, 560], [476, 480]]), brown);
  const ys = [450, 502, 537, 572, 607, 642, 677, 720];
  for (let k = 0; k < ys.length - 1; k++) p.field(strip([[460, ys[k]], [500, ys[k] + 7], [540, ys[k]]], [[460, ys[k + 1]], [500, ys[k + 1] + 7], [540, ys[k + 1]]]), k % 2 ? orange : brown, { clip: abdomen });
  const thorax = p.field(ellipse(500, 428, 33, 55), brown);
  [[500, 460, 28, yellow], [478, 432, 25, brown], [522, 432, 25, brown], [500, 408, 25, orange], [478, 384, 25, yellow], [522, 384, 25, yellow]]
    .forEach(([x, y, r, c]) => p.field(circle(x, y, r), c, { clip: thorax }));
  p.field(circle(500, 362, 26), brown);
  for (const s of [-1, 1]) {
    p.fixed(circle(500 + s * 13, 354, 7), '#2b2a33');
    p.fixed(circle(500 + s * 13 - 2, 352, 2.5), '#ffffff');
  }
  return p;
}
