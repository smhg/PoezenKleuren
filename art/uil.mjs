// Uil: an owl seen from the front on a branch, evening sky with a moon and stars.
//   node dev/bake.mjs uil
//   sh dev/shot.sh "dev/preview.html?id=uil&mode=both" dev/shots/uil.png 2000 1000
import { Pic, rect, blob, circle, ellipse, poly, ribbon, strip, along, wedge, petal, drop, leaf, star, inside, rng, scales, vine, leafPair, TAU } from './lib.mjs';

export const meta = { id: 'uil', nl: 'Uil', hu: 'Bagoly', level: 1 };

const INK = '#2b2a33';

/** A sickle moon around 0, 0: the circle R with the circle r around (cx, cy) taken out of it. */
function sickle(R, cx, cy, r) {
  const d = Math.hypot(cx, cy), f = Math.atan2(cy, cx);
  const a = Math.acos((d * d + R * R - r * r) / (2 * d * R)), b = Math.acos((R * R - d * d - r * r) / (2 * d * r));
  const pts = [], n = 40;
  for (let i = 0; i <= n; i++) { const t = f + a + (TAU - 2 * a) * i / n; pts.push([R * Math.cos(t), R * Math.sin(t)]); }
  for (let i = 1; i < n; i++) { const t = f - b + TAU - (TAU - 2 * b) * i / n; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return poly(pts);
}

export function draw() {
  const p = new Pic();
  const [sky1, sky2, sky3, sky4, sky5] = p.cols('#3f4f9e', '#5a72c4', '#8a7fd0', '#b795d6', '#e6b3d9');
  const [moon, gold] = p.cols('#fdf07a', '#f5c63f');
  const [brown, chest, tan, cream, rust] = p.cols('#8a5a3c', '#b8743f', '#dba768', '#f6e2c4', '#e8693a');
  const [teal, aqua] = p.cols('#2f9e9a', '#8fd6cc');
  const [bark1, bark2] = p.cols('#6e6259', '#b3a594');
  const [green, dgreen, pine] = p.cols('#7dbf5c', '#3f8f57', '#2c6475');

  const mir = (path) => path.flipX(500);

  // ---- the silhouettes (painted further down, but the stars must know where they are)
  const bodyPath = blob([[500, 330], [640, 360], [712, 480], [716, 600], [670, 730], [590, 806], [500, 822], [410, 806], [330, 730], [284, 600], [288, 480], [360, 360]]);
  const wingL = blob([[300, 420], [258, 520], [262, 640], [300, 742], [326, 790, 1], [372, 700], [392, 580], [372, 470], [340, 420]]);
  const tuftL = blob([[286, 250], [258, 112, 1], [404, 176]]);
  const headR = [[0, -152], [100, -156], [190, -118], [232, -30], [222, 62], [170, 132], [84, 164], [0, 172]];
  const headPath = blob([...headR.map(([x, y]) => [500 + x, 322 + y]), ...headR.slice(1, -1).reverse().map(([x, y]) => [500 - x, 322 + y])]);
  const branchPts = [[-30, 858], [240, 842], [500, 826], [760, 800], [1030, 762]];
  const branchPath = ribbon(branchPts, (t) => 50 - 16 * t);
  const feet = [];
  for (const s of [-1, 1]) for (const dx of [-26, 26, 0]) feet.push(ellipse(500 + s * 62 + dx, 828 + (dx ? 0 : 5), 13, 25));
  const MX = 858, MY = 128;
  const twigs = [
    [[196, 842], [150, 772], [118, 694], [66, 640]],
    [[806, 792], [862, 724], [896, 646], [950, 596]],
    [[884, 786], [928, 850], [944, 926]],
  ];
  const solid = [bodyPath, wingL, mir(wingL), tuftL, mir(tuftL), headPath, branchPath, circle(MX, MY, 96), rect(0, 892, 1000, 108),
    ...twigs.map((t) => ribbon(t, 96))].map((q) => q.flat(4));
  const free = (x, y, r) => { for (let k = 0; k < 9; k++) { const a = k * TAU / 8, d = k === 8 ? 0 : r; if (solid.some((s) => inside(s, x + d * Math.cos(a), y + d * Math.sin(a)))) return false; } return true; };

  // ---- evening sky: wavy bands from dark blue to pink, stars and dots in a pattern
  p.field(rect(0, 0, 1000, 1000), sky2);
  const skyCols = [sky1, sky2, sky1, sky2, sky3, sky2, sky3, sky2, sky3, sky4, sky3, sky4, sky5, sky4, sky5, sky4];
  const wave = (k) => { const pts = []; for (let x = -40; x <= 1040; x += 60) pts.push([x, -8 + k * 59 + (k === 0 ? -20 : 11 * Math.sin(x / 250 * TAU + k * 1.9))]); return pts; };
  skyCols.forEach((c, k) => p.field(strip(wave(k), wave(k + 1)), c));
  for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) {
    const x = (i % 2 ? 0 : 62.5) + j * 125, y = 46 + i * 86;
    if (i % 2 === 0) { if (free(x, y, 24)) p.field(star(4, 19, 7).at(x, y), moon); }
    else if (x > 10 && x < 990 && free(x, y, 14)) p.field(circle(x, y, 7), gold);
  }

  // ---- moon: a sickle in a ring of rays
  const halo = p.field(circle(MX, MY, 92), sky4);
  for (let j = 0; j < 14; j++) p.field(wedge(0, 100, j * TAU / 14, (j + 1) * TAU / 14).at(MX, MY), j % 2 ? sky5 : sky3, { clip: halo });
  p.field(circle(MX, MY, 64), sky2);
  p.field(sickle(64, 28, -16, 50).at(MX, MY), moon);
  p.field(star(4, 15, 6).at(MX + 30, MY - 16), gold);

  // ---- far treetops: rows of round crowns, the nearest row last
  const rt = rng(7);
  [[sky1, 938], [pine, 962], [dgreen, 990]].forEach(([c, y], i) => {
    for (let j = -1; j <= 11; j++) p.field(circle(j * 92 + (i % 2 ? 46 : 0) + rt.range(-8, 8), y + rt.range(-7, 7) + 40, rt.range(50, 62)), c);
  });

  // ---- tail feathers under the branch
  [-0.56, 0.56, -0.28, 0.28, 0].forEach((a, i) => {
    const f = p.field(petal(150, 64).at(500, 790, Math.PI / 2 + a), i < 2 ? brown : i < 4 ? chest : tan);
    p.field(circle(500 + 150 * Math.cos(Math.PI / 2 + a), 790 + 150 * Math.sin(Math.PI / 2 + a), 30), cream, { clip: f });
  });

  // ---- twigs with leaves, then the branch
  for (const t of twigs) {
    const [ex, ey] = t[t.length - 1], [qx, qy] = t[t.length - 2], a = Math.atan2(ey - qy, ex - qx);
    leafPair(p, ex - 6 * Math.cos(a), ey - 6 * Math.sin(a), 60, 26, a, { cols: [green, dgreen] });
    vine(p, t, { w: 11, stem: bark1, leafCols: [green, dgreen], split: true, len: 60, lw: 27, step: 46 });
  }
  const branch = p.field(branchPath, bark1);
  along(branchPts, 58).forEach(([x, y, a], i) => p.field(rect(-29, -40, 58, 80).at(x, y, a + 0.3), i % 2 ? bark2 : bark1, { clip: branch }));

  // ---- body: cream, with rows of hanging feathers
  const body = p.field(bodyPath, cream);
  const bodyPoly = bodyPath.flat(3), cover = [wingL, mir(wingL), headPath, ...feet].map((q) => q.flat(3));
  const onBelly = (x, y) => inside(bodyPoly, x, y) && !cover.some((c) => inside(c, x, y));
  for (let i = 0; i < 12; i++) for (let j = -5; j <= 5; j++) {
    const x = 500 + j * 46 + (i % 2 ? 23 : 0), y = 498 + i * 34;
    if (onBelly(x, y - 4) && onBelly(x, y + 42) && onBelly(x - 17, y + 28) && onBelly(x + 17, y + 28)) p.field(drop(38, 30).at(x, y, Math.PI / 2), [rust, tan, chest][i % 3]);
  }

  // ---- wings: rows of feathers, the longest at the bottom
  const rows = [[742, 40, 170, chest], [668, 40, 150, brown], [600, 38, 124, teal], [540, 36, 94, tan], [492, 34, 72, aqua], [450, 34, 62, brown]];
  const wingPoly = wingL.flat(3);
  for (const flip of [false, true]) {
    const wing = p.field(flip ? mir(wingL) : wingL, brown);
    rows.forEach(([cy, fw, fl, c], i) => {
      for (let j = -3; j <= 3; j++) {
        const fx = 325 + j * fw * 0.92 + (i % 2 ? fw * 0.46 : 0);
        // leave out a feather whose showing end would be a mere sliver at the wing's edge
        const seen = [[0, 0.34], [-0.22, 0.26], [0.22, 0.26], [0, 0.12], [-0.3, 0.08], [0.3, 0.08]].filter(([a, b]) => inside(wingPoly, fx + a * fw, cy + b * fl)).length;
        if (seen < 1) continue;
        const q = ellipse(fx, cy, fw / 2, fl / 2);
        p.field(flip ? mir(q) : q, c, { clip: wing });
      }
    });
  }

  // ---- feet
  for (const q of feet) p.field(q, gold);

  // ---- ear tufts: three feathers each
  for (const flip of [false, true]) {
    const f = (q) => (flip ? mir(q) : q);
    p.field(f(leaf(146, 38, 0.45).at(376, 236, -2.66)), brown);
    p.field(f(leaf(150, 38, 0.45).at(326, 252, -1.86)), brown);
    p.field(f(leaf(172, 42, 0.45).at(354, 246, -2.24)), chest);
  }

  // ---- head: small feather scales
  const head = p.field(headPath, tan);
  scales(p, head, { r: 26, rise: 0.85, cols: [tan, chest, cream] });

  // ---- face: two discs of rays, eyes of rings, beak
  for (const s of [-1, 1]) {
    const ex = 500 + s * 104, ey = 334;
    const disc = p.field(circle(ex, ey, 104), cream, { clip: head });
    for (let j = 0; j < 14; j++) p.field(wedge(84, 110, j * TAU / 14, (j + 1) * TAU / 14).at(ex, ey), j % 2 ? cream : tan, { clip: disc });
    for (let j = 0; j < 14; j++) p.field(wedge(0, 84, (j + 0.5) * TAU / 14, (j + 1.5) * TAU / 14).at(ex, ey), j % 2 ? aqua : cream, { clip: disc });
    p.field(circle(ex, ey, 64), teal);
    p.field(circle(ex, ey, 54), rust);
    p.field(circle(ex, ey, 41), gold);
    p.fixed(circle(ex, ey, 27), INK);
    p.fixed(circle(ex - 10, ey - 11, 8.5), '#ffffff');
    p.fixed(circle(ex + 10, ey + 11, 4), '#ffffff');
  }
  p.field(blob([[500, 364], [528, 392], [500, 448, 1], [472, 392]]), rust);
  p.field(blob([[500, 364], [528, 392], [500, 448, 1]]), gold);
  return p;
}
