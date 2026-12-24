// Boeket: a patterned vase with a big bunch of flowers, on a checked tablecloth before striped wallpaper.
//   node dev/bake.mjs boeket
//   sh dev/shot.sh "dev/preview.html?id=boeket&mode=both" dev/shots/boeket.png 2000 1000
import { Pic, Path, TAU, rect, poly, blob, circle, ellipse, ribbon, leaf, halfLeaf, drop, petal, wedge,
  scales, bands, rings, grid, flower, target } from './lib.mjs';

export const meta = { id: 'boeket', nl: 'Boeket', hu: 'Virágcsokor', level: 1 };

const UP = -Math.PI / 2;

/** A leaf with a midrib and slanted veins: both halves cut into n pieces, colours c1 and c2 in turn. */
function veinLeaf(p, x, y, len, w, rot, c1, c2, n = 4) {
  for (const s of [1, -1]) {
    const a = s > 0 ? c1 : c2, b = s > 0 ? c2 : c1;
    const half = p.field(halfLeaf(len, w, s, 0.45).at(x, y, rot), a);
    for (let i = 1; i < n; i += 2) {
      const u = len * i / n, v = len * (i + 1) / n, k = len * 0.22;
      p.field(poly([[u, 0], [v, 0], [v + k, -s * w], [u + k, -s * w]]).at(x, y, rot), b, { clip: half });
    }
  }
}

/** A rose seen from above: rings of round petals laid over each other. */
function rose(p, cx, cy, R, cols, rot = 0) {
  let k = 0;
  for (const [n, d, r, off] of [[6, 0.56, 0.46, 0], [5, 0.35, 0.36, 0.5], [3, 0.17, 0.25, 0.2]]) {
    for (let i = 0; i < n; i++) {
      const a = rot + (i + off) * TAU / n;
      p.field(circle(cx + R * d * Math.cos(a), cy + R * d * Math.sin(a), R * r), cols[k++ % cols.length]);
    }
  }
  p.field(circle(cx, cy, R * 0.13), cols[1]);
}

/** A tulip standing on x, y, s high. cols = [left, right, middle]. */
function tulip(p, x, y, s, rot, cols) {
  const one = (a, len, w, c) => {
    const tx = len * Math.cos(UP + a), ty = len * Math.sin(UP + a);
    p.field(drop(len, w).at(tx, ty, UP + a + Math.PI).at(x, y, rot), c);
  };
  one(-0.4, s, s * 0.86, cols[0]);
  one(0.4, s, s * 0.86, cols[1]);
  one(0, s * 0.9, s * 0.84, cols[2]);
}

/** A closed bud with two sepals. */
function bud(p, x, y, s, rot, col, sepal) {
  p.field(drop(s, s * 0.8).at(0, -s, Math.PI / 2).at(x, y, rot), col);
  for (const a of [-0.55, 0.55]) p.field(leaf(s * 0.62, s * 0.3, 0.4).at(0, 0, UP + a).at(x, y, rot), sepal);
}

export function draw() {
  const p = new Pic();
  const [blueL, blueM, blueD] = p.cols('#bfdcf2', '#8fbde6', '#5f93cf');
  const [lilac, violet, cream] = p.cols('#c9b3e6', '#9a7fd0', '#f6ead0');
  const [navy, turq] = p.cols('#3f5fae', '#3fb3b0');
  const [red, coral, pink, magenta, orange, yellow, paleY, purple, brown] = p.cols('#e0453e', '#f2776b', '#f59ab5', '#d6447e', '#f5a030', '#f7d24a', '#fbe98f', '#8a5ab0', '#9a623a');
  const [g1, g2, g3] = p.cols('#a8d67a', '#5fae5a', '#2f7d4f');

  // ------------------------------------------------------------ wallpaper
  const wall = p.field(rect(0, 0, 1000, 1000), blueL);
  // stripes: twelve wide ones with a narrow one between each two, the same left and right
  const PER = 1000 / 12, NARROW = 24;
  for (let m = 0; m <= 12; m++) p.field(rect((m - 0.5) * PER + NARROW / 2, 0, PER - NARROW, 1000), blueL);
  for (let m = 0; m < 12; m++) p.field(rect((m + 0.5) * PER - NARROW / 2, 0, NARROW, 1000), m % 2 ? blueM : blueD);
  // dots on the wide stripes, only where the bunch of flowers leaves them whole
  for (let m = 1; m < 12; m++) {
    const x = m * PER;
    for (let k = 0; k < 5; k++) {
      const y = 52 + k * 160 + (m % 2 ? 80 : 0);
      if (y > 700 || (y > 600 && Math.abs(x - 500) < 300) || ((x - 500) / 440) ** 2 + ((y - 350) / 345) ** 2 < 1) continue;
      target(p, x, y, 15, { cols: [k % 2 ? turq : cream, k % 2 ? cream : turq] });
    }
  }

  // ----------------------------------------------------------- tablecloth
  const table = p.field(rect(0, 742, 1000, 270), lilac);
  grid(p, table, { cell: 94, angle: Math.PI / 4, cols: [lilac, violet], mode: 'diag' });
  // a pink dot on every dark check (the checks sit on a lattice around 500, 877)
  const HALF = 94 * Math.SQRT1_2;
  for (const y of [877 - HALF, 877 + HALF]) for (let k = -7; k <= 7; k += 2) p.field(circle(500 + k * HALF, y, 17), pink);
  for (let k = 0; k < 21; k++) p.field(wedge(0, 24, 0, Math.PI).at(20 + k * 48, 753), cream);
  p.field(rect(0, 730, 1000, 24), pink);

  // ---------------------------------------------------------------- stems
  const MX = 500, MY = 604;
  const stem = (x, y, bend = 0) => p.field(ribbon([[x, y], [(x + MX) / 2 + bend, (y + MY) / 2 - 10], [MX + (x - MX) * 0.04, MY]], 9), g3);
  const S = { x: 500, y: 225 }, RA = { x: 310, y: 310 }, DA = { x: 695, y: 300 }, D1 = { x: 392, y: 478 }, PO = { x: 606, y: 482 };
  const RB = { x: 790, y: 468 }, D2 = { x: 205, y: 470 }, C1 = { x: 118, y: 318 }, C2 = { x: 884, y: 316 };
  const T1 = { x: 250, y: 150 }, T2 = { x: 752, y: 142 }, B1 = { x: 400, y: 100 }, B2 = { x: 600, y: 96 };
  for (const f of [T1, T2, B1, B2, C1, C2, D2, RB, S, RA, DA]) stem(f.x, f.y, (f.x - MX) * 0.12);

  // --------------------------------------------------------------- leaves
  const leaves = [
    [450, 596, 230, 90, 2.80], [550, 596, 230, 90, 0.34],
    [300, 530, 175, 62, 2.45], [700, 530, 175, 62, 0.69],
    [215, 395, 130, 48, 2.95], [785, 395, 130, 48, 0.19],
    [250, 255, 150, 54, -2.75], [750, 255, 150, 54, -0.39],
    [330, 190, 130, 48, -1.9], [670, 190, 130, 48, -1.24],
    [430, 395, 120, 46, 3.0], [570, 395, 120, 46, 0.14],
  ];
  leaves.forEach(([x, y, len, w, rot], i) => veinLeaf(p, x, y, len, w, rot, i % 3 === 0 ? g1 : g2, i % 3 === 2 ? g1 : g3));
  // three leaves standing in the mouth of the vase, in front of the stems
  veinLeaf(p, 492, 610, 118, 50, UP - 0.52, g2, g3, 2);
  veinLeaf(p, 508, 610, 118, 50, UP + 0.52, g3, g2, 2);
  veinLeaf(p, 500, 612, 104, 46, UP, g1, g2, 2);

  // -------------------------------------------------------------- flowers
  tulip(p, T1.x, T1.y, 100, -0.42, [red, coral, orange]);
  tulip(p, T2.x, T2.y, 100, 0.42, [magenta, pink, coral]);
  bud(p, B1.x, B1.y, 54, -0.2, pink, g2);
  bud(p, B2.x, B2.y, 54, 0.2, yellow, g2);
  // cosmos left and right
  flower(p, C1.x, C1.y, 60, { n: 8, cols: [pink, magenta], mid: yellow, rot: 0.2, midR: 0.27 });
  flower(p, C2.x, C2.y, 60, { n: 8, cols: [orange, paleY], mid: brown, rot: 0.1, midR: 0.27 });
  // roses
  rose(p, RA.x, RA.y, 100, [pink, magenta, coral], 0.3);
  rose(p, RB.x, RB.y, 80, [yellow, orange, paleY], 1.1);
  // dahlia: three rings of pointed petals
  for (const [n, len, w, c, off] of [[12, 106, 38, purple, 0], [12, 80, 34, lilac, 0.5], [8, 50, 27, magenta, 0]]) {
    for (let i = 0; i < n; i++) p.field(leaf(len, w, 0.6).at(DA.x, DA.y, (i + off) * TAU / n), c);
  }
  p.field(circle(DA.x, DA.y, 14), yellow);
  // small daisy
  flower(p, D2.x, D2.y, 72, { n: 12, cols: [cream, lilac], rot: 0.15 });
  target(p, D2.x, D2.y, 21, { cols: [orange, yellow] });
  // sunflower
  for (let i = 0; i < 14; i++) p.field(leaf(132, 46, 0.55).at(S.x, S.y, (i + 0.5) * TAU / 14), orange);
  for (let i = 0; i < 14; i++) p.field(leaf(114, 48, 0.55).at(S.x, S.y, i * TAU / 14), yellow);
  const heartS = p.field(circle(S.x, S.y, 62), brown);
  rings(p, heartS, { cx: S.x, cy: S.y, rmax: 62, r0: 18, step: 22, sectors: (k) => 4 + k * 4, cols: [brown, orange, purple], core: yellow });
  // big daisy and poppy in front
  flower(p, D1.x, D1.y, 92, { n: 14, cols: [cream, paleY], rot: 0.1 });
  target(p, D1.x, D1.y, 28, { cols: [orange, yellow, orange] });
  for (let i = 0; i < 6; i++) {
    const a = (i < 3 ? i : i + 0.5) * TAU / 3 + 0.3;
    p.field(circle(PO.x + 44 * Math.cos(a), PO.y + 44 * Math.sin(a), 50), i < 3 ? red : coral);
  }
  p.field(circle(PO.x, PO.y, 34), purple);
  for (let i = 0; i < 8; i++) p.field(circle(PO.x + 23 * Math.cos(i * TAU / 8), PO.y + 23 * Math.sin(i * TAU / 8), 6.3), yellow);
  p.field(circle(PO.x, PO.y, 10), turq);
  // a little blue filler flower in the middle
  flower(p, 500, 394, 40, { n: 5, cols: [turq, blueD], mid: yellow, rot: UP, midR: 0.32 });

  // ----------------------------------------------------------------- vase
  const vase = p.field(blob([[424, 600], [576, 600], [562, 642], [590, 692], [632, 764], [616, 842], [572, 900], [428, 900], [384, 842], [368, 764], [410, 692], [438, 642]]), cream);
  scales(p, vase, { r: 26, rise: 0.7, cols: [cream, blueL, blueM] });
  const band = (y, h, c) => p.field(rect(340, y, 320, h), c, { clip: vase });
  band(590, 34, navy);
  const neck = band(624, 34, turq);
  for (let i = -2; i <= 2; i++) p.field(circle(500 + i * 28, 641, 7.5), yellow, { clip: neck });
  band(658, 10, yellow);
  const zig = band(668, 34, cream);
  for (let i = -4; i <= 4; i++) p.field(poly([[500 + i * 26 - 13, 702], [500 + i * 26, 668], [500 + i * 26 + 13, 702]]), navy, { clip: zig });
  band(826, 12, yellow);
  const low = band(838, 34, turq);
  for (let i = -3; i <= 3; i++) p.field(circle(500 + i * 30, 855, 7.5), yellow, { clip: low });
  band(872, 40, navy);
  // medallion
  p.field(circle(500, 762, 56), navy, { clip: vase });
  p.field(circle(500, 762, 46), cream, { clip: vase });
  flower(p, 500, 762, 41, { n: 8, cols: [red, pink], mid: yellow, clip: vase, midR: 0.28 });
  return p;
}
