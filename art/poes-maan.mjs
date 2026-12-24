// Poes en de maan: a cat seen from behind on a roof ridge, looking up at a big moon.
//   node dev/bake.mjs poes-maan
//   sh dev/shot.sh "dev/preview.html?id=poes-maan&mode=both" dev/shots/poes-maan.png 2000 1000
import { Pic, Path, TAU, rect, poly, blob, circle, line, ribbon, along, star, wedge, leaf, drop, heart, rng,
  scales, bands, rings, rays, grid, scatter, flower, target } from './lib.mjs';

export const meta = { id: 'poes-maan', nl: 'Poes en de maan', hu: 'Cica és a hold', level: 2 };

const STAGE = 3; // 1 = silhouettes only, 3 = everything

/** A band along pts cut into cross stripes; returns the part number of the whole band. */
function stripedRibbon(p, pts, wFn, cols, spacing, every) {
  const part = p.field(ribbon(pts, wFn, spacing), cols[0]);
  if (STAGE < 2) return part;
  const mid = along(pts, spacing), n = mid.length;
  const side = (i, s) => { const [x, y, a] = mid[i], h = wFn(i / (n - 1)) / 2 * 1.2; return [x - Math.sin(a) * h * s, y + Math.cos(a) * h * s]; };
  let k = 0;
  for (let i = 0; i < n - 1; i += every, k++) {
    const j = Math.min(n - 1, i + every), l = [], r = [];
    for (let m = i; m <= j; m++) { l.push(side(m, 1)); r.push(side(m, -1)); }
    p.field(poly([...l, ...r.reverse()]), cols[k % cols.length], { clip: part });
  }
  return part;
}

/** A wind swirl: a disc with a spiral band on it. */
function swirl(p, cx, cy, R, c1, c2, turns, a0, dir) {
  const disc = p.field(circle(cx, cy, R), c1);
  const pitch = R / (turns + 0.75), pts = [];
  for (let t = 0; t <= turns * TAU + 0.01; t += 0.3) {
    const r = pitch * 0.5 + pitch * t / TAU, a = a0 + dir * t;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  p.field(ribbon(pts, pitch / 2, 7), c2, { clip: disc });
}

export function draw() {
  const p = new Pic();
  const [sky1, sky2, sky3, sky4, halo] = p.cols('#3b4d9a', '#5672c8', '#86a3e6', '#7a5fc0', '#c3d0f5');
  const [moonY, gold, cream, lilacL, lilac] = p.cols('#f9e58c', '#f5c93f', '#f6ead0', '#d9c8ee', '#b08ac8');
  const [fur1, fur2, fur3, pink, magenta, teal, turq] = p.cols('#f2954a', '#e0702a', '#f8c690', '#f594b4', '#d4447c', '#26a39c', '#86d9cf');
  const [brick, plum, brown, sage, green, grey, slate, deep] = p.cols('#b5413d', '#8c4876', '#a8714e', '#93b88c', '#4f8f5e', '#9aa0b4', '#5b8296', '#22707a');
  const full = STAGE >= 2;

  // ------------------------------------------------------------------ sky
  const bg = p.field(rect(0, 0, 1000, 1000), sky1);
  if (full) bands(p, bg, { w: [44, 30, 38], cols: [sky1, sky2, sky1, sky4, sky2, sky3], wave: 18, wlen: 240, angle: -0.3 });

  const MX = 610, MY = 285, MR = 235, HALO = 28;
  const swirls = [[128, 118, 66, 0.4, 1], [170, 352, 52, 2.2, -1], [930, 96, 50, 1.2, 1], [934, 452, 46, 3.6, -1]];
  if (full) {
    swirls.forEach(([x, y, R, a0, dir], i) => swirl(p, x, y, R, i % 2 ? sky2 : sky4, i % 2 ? halo : sky3, R > 60 ? 1.9 : 1.5, a0, dir));
    const r = rng(41);
    const avoid = [[MX, MY, MR + HALO + 36], [385, 440, 185], [205, 478, 55], ...swirls.map(([x, y, R]) => [x, y, R + 34])];
    scatter(p, bg, { dist: 66, margin: 28, avoid, rnd: r }, (x, y, i) => {
      if (y > 500) return;
      if (i % 3 === 0) { p.field(star(5, 25, 11).at(x, y, r.range(-0.3, 0.3)), gold); p.field(circle(x, y, 6.5), cream); }
      else if (i % 3 === 1) p.field(star(4, 23, 8).at(x, y, r.range(-0.2, 0.2)), moonY);
      else target(p, x, y, 12, { cols: [cream, gold] });
    });
  }

  // ----------------------------------------------------------------- moon
  const haloPart = p.field(circle(MX, MY, MR + HALO), sky3);
  if (full) for (let j = 0; j < 24; j++) p.field(wedge(MR - 2, MR + HALO + 4, j * TAU / 24, (j + 1) * TAU / 24).at(MX, MY), j % 2 ? halo : sky3, { clip: haloPart });
  const moon = p.field(circle(MX, MY, MR), moonY);
  const DX = MX - 30, DY = MY + 26, DR = 185;
  if (full) {
    rays(p, moon, { n: 34, cols: [gold, moonY], cx: DX, cy: DY, a0: 0.05 });
    const disc = p.field(circle(DX, DY, DR), cream, { clip: moon });
    rings(p, disc, { cx: DX, cy: DY, rmax: DR, r0: 35, step: 50, sectors: (k) => 4 + k * 4, cols: [cream, moonY, lilacL], core: gold });
    for (const [x, y, r] of [[660, 190, 30], [560, 150, 20], [705, 330, 24], [600, 395, 30], [500, 250, 22], [690, 440, 17]]) {
      target(p, x, y, r, { cols: [lilac, lilacL, moonY] });
    }
  }

  // --------------------------------------------------------------- houses
  const win2 = (x, y, lit, arch) => {
    for (const s of [-1, 1]) p.field(rect(x + (s < 0 ? -18 : 3), y - 20, 15, 40), lit ? (s < 0 ? gold : moonY) : (s < 0 ? sky2 : sky1));
    if (arch !== undefined) p.field(wedge(0, 19, Math.PI, TAU).at(x, y - 25), arch);
  };
  const win4 = (x, y, lit, shut) => {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      p.field(rect(x + (sx < 0 ? -18 : 3), y + (sy < 0 ? -21 : 2), 15, 19), lit ? (sx * sy < 0 ? gold : moonY) : (sx * sy < 0 ? sky2 : sky3));
    }
    if (shut !== undefined) for (const s of [-1, 1]) p.field(rect(x + (s < 0 ? -33 : 22), y - 22, 11, 44), shut);
  };
  const roofOf = (pts, c) => p.field(poly(pts), c);

  // far left, half off the sheet
  p.field(rect(-10, 672, 128, 200), lilac);
  let rf = roofOf([[-20, 678], [-20, 604], [96, 604], [136, 678]], slate);
  if (full) {
    bands(p, rf, { w: 19, cols: [slate, deep, grey], wave: 5, wlen: 40 });
    win2(36, 722, true); win2(86, 722, false); win2(36, 790, false); win2(86, 790, true);
  }
  // left, with a pointed roof
  p.field(rect(216, 542, 26, 70), brick);
  p.field(rect(210, 530, 38, 14), grey);
  p.field(rect(118, 630, 136, 240), sage);
  rf = roofOf([[98, 636], [184, 534], [270, 636]], brick);
  if (full) {
    scales(p, rf, { r: 21, rise: 0.7, cols: [brick, brown] });
    target(p, 184, 592, 17, { cols: [cream, gold] });
    win4(166, 686, true, green); win4(166, 772, false, green);
  }
  // right of the cat
  p.field(rect(590, 652, 142, 220), grey);
  rf = roofOf([[566.7, 657.3], [660, 564], [753.3, 657.3]], plum);
  if (full) {
    grid(p, rf, { cell: 22, angle: Math.PI / 4, cols: [plum, brick], mode: 'row' });
    target(p, 660, 626, 15.5, { cols: [cream, gold] });
    win2(628, 708, true, lilacL); win2(694, 708, true, lilacL); win2(628, 776, false, lilacL); win2(694, 776, true, lilacL);
  }
  // the tall one
  p.field(rect(828, 486, 28, 50), brick);
  p.field(rect(822, 474, 40, 14), grey);
  p.field(rect(730, 606, 152, 260), brown);
  rf = roofOf([[712, 612], [744, 530], [866, 530], [898, 612]], slate);
  if (full) {
    scales(p, rf, { r: 23, rise: 0.7, cols: [slate, deep, grey] });
    win4(769, 660, true, sage); win4(845, 660, false, sage); win4(769, 742, false, sage); win4(845, 742, true, sage);
  }
  // far right
  p.field(rect(880, 678, 130, 200), lilacL);
  rf = roofOf([[862, 684], [942, 596], [1022, 684]], brick);
  if (full) {
    bands(p, rf, { w: 22, cols: [brick, brown, plum] });
    win2(916, 730, true, plum); win2(968, 730, false, plum); win2(916, 796, true); win2(968, 796, true);
  }

  // ------------------------------------------------- the roof the cat sits on
  const roof = p.field(rect(0, 850, 1000, 160), slate);
  if (full) scales(p, roof, { r: 40, rise: 0.7, cols: [slate, deep, plum] });
  for (let k = 16; k >= -1; k--) {
    const x = k * 64 - 20;
    p.field(new Path().M(x, 834).L(x + 60, 834).Q(x + 80, 846, x + 60, 858).L(x, 858).Z(), k % 2 ? grey : lilac);
  }

  // ----------------------------------------------------------------- tail
  const tailPts = [[505, 824], [590, 814], [668, 824], [738, 856], [772, 912], [742, 963], [674, 966], [637, 924], [662, 890], [704, 889], [722, 914]];
  stripedRibbon(p, tailPts, (t) => 50 - 27 * t, [fur2, fur3, fur1, fur3], 14, 2);
  p.field(circle(722, 914, 12), cream);

  // ----------------------------------------------------------------- body
  const CX = 385;
  const body = p.field(blob([[CX, 528], [CX + 58, 540], [CX + 98, 596], [CX + 132, 668], [CX + 166, 742], [CX + 176, 806], [CX + 142, 852], [CX, 862],
    [CX - 142, 852], [CX - 176, 806], [CX - 166, 742], [CX - 132, 668], [CX - 98, 596], [CX - 58, 540]]), fur1);
  if (full) {
    scales(p, body, { r: 24, rise: 0.7, cols: [fur1, fur3, fur2] });
    // a flowered cape over the shoulders
    const cape = p.field(blob([[CX - 70, 525], [CX + 70, 525], [CX + 124, 598], [CX + 156, 656], [CX + 70, 686], [CX, 656], [CX - 70, 686], [CX - 156, 656], [CX - 124, 598]]), fur3, { clip: body });
    [[-66, 618, 0.3], [-104, 650, 1.1], [-52, 656, 2.0], [66, 618, 0.9], [104, 650, 0.1], [52, 656, 1.5]].forEach(([dx, y, rot], i) => {
      flower(p, CX + dx, y, 20, { n: 5, cols: i % 2 ? [pink] : [magenta], mid: i % 2 ? teal : gold, rot, clip: cape, midR: 0.33 });
    });
    // folded hind legs with a shell pattern
    for (const s of [-1, 1]) {
      const leg = p.field(blob([[CX + s * 22, 860], [CX + s * 26, 792], [CX + s * 60, 738], [CX + s * 110, 721], [CX + s * 182, 716], [CX + s * 202, 790], [CX + s * 190, 862]]), fur2, { clip: body });
      rings(p, leg, { cx: CX + s * 108, cy: 866, rmax: 152, r0: 32, step: 30, twist: 0, sectors: (k) => 4 + k * 4, cols: [fur2, fur3, magenta, fur1], core: teal });
    }
    // a stripe with hearts down the back
    p.field(blob([[CX, 640, 1], [CX + 22, 700], [CX + 29, 780], [CX + 29, 862], [CX - 29, 862], [CX - 29, 780], [CX - 22, 700]]), turq, { clip: body });
    p.field(circle(CX, 690, 8.5), gold, { clip: body });
    for (let k = 0; k < 3; k++) {
      p.field(heart(40).at(CX, 732 + k * 44), magenta, { clip: body });
      p.field(heart(20).at(CX, 731 + k * 44), pink, { clip: body });
    }
    // collar and bow
    const collar = p.field(ribbon([[CX - 84, 552], [CX - 42, 574], [CX, 582], [CX + 42, 574], [CX + 84, 552]], 24), teal, { clip: body });
    for (const dx of [-58, -34, 34, 58]) p.field(circle(CX + dx, dx * dx > 2000 ? 568 : 576.5, 7.5), gold, { clip: collar });
    for (const s of [-1, 1]) {
      p.field(leaf(52, 13).at(CX + s * 4, 600, Math.PI / 2 - s * 0.42), pink);
      p.field(drop(56, 50).at(CX + s * 4, 598, s > 0 ? -0.22 : Math.PI + 0.22), magenta);
      p.field(drop(34, 28).at(CX + s * 20, 598 - 3.5, s > 0 ? -0.22 : Math.PI + 0.22), pink);
    }
    p.field(circle(CX, 598, 11.5), gold);
  }

  // ----------------------------------------------- head, tilted up to the moon
  const HX = 385, HY = 470, TILT = 0.14;
  const put = (path) => path.at(HX, HY, TILT);
  for (const s of [-1, 1]) {
    p.field(put(new Path().M(s * 114, -22).Q(s * 128, -112, s * 102, -160).Q(s * 46, -124, s * 10, -84).Z()), fur2);
    if (full) p.field(put(new Path().M(s * 98, -52).Q(s * 106, -104, s * 94, -130).Q(s * 62, -110, s * 40, -86).Z()), pink);
  }
  const head = p.field(put(blob([[0, -94], [58, -88], [102, -56], [124, -8], [136, 32, 1], [114, 48], [104, 74], [60, 91], [0, 97],
    [-60, 91], [-104, 74], [-114, 48], [-136, 32, 1], [-124, -8], [-102, -56], [-58, -88]])), fur1);
  if (full) {
    const lens = [112, 138, 152, 138, 112];
    for (let k = -2; k <= 2; k++) {
      const a = -Math.PI / 2 + k * 0.46, len = lens[k + 2], odd = k & 1;
      p.field(put(drop(len, 46).at(0, 80, a)), odd ? magenta : fur2, { clip: head });
      p.field(put(drop(len * 0.56, 26).at(len * 0.36 * Math.cos(a), 80 + len * 0.36 * Math.sin(a), a)), odd ? pink : fur3, { clip: head });
    }
    for (const b of [-0.69, -0.23, 0.23, 0.69]) p.field(put(circle(134 * Math.sin(b), 80 - 134 * Math.cos(b), 7.5)), turq, { clip: head });
  }
  for (const s of [-1, 1]) for (const [y0, x1, y1] of [[30, 205, 6], [42, 212, 40], [54, 202, 74]]) p.ink(put(line(s * 116, y0, s * x1, y1)));
  return p;
}
