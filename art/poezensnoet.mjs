// Poezensnoet: a large cat face, symmetric, every area its own zentangle pattern.
//   node dev/bake.mjs poezensnoet
//   sh dev/shot.sh "dev/preview.html?id=poezensnoet&mode=both" dev/shots/poezensnoet.png 2000 1000
import { Pic, TAU, rect, blob, circle, ellipse, curve, line, petal, halfLeaf, drop, heart, ngon, wedge, inside, along, rng,
  scales, bands, flower, leafPair } from './lib.mjs';

export const meta = { id: 'poezensnoet', nl: 'Poezensnoet', hu: 'Cicapofi', level: 2 };

const DARK = '#2b2a33';
const UP = -Math.PI / 2;

export function draw() {
  const p = new Pic();
  // ---------------------------------------------------------------- paint box
  const [sky1, sky2, sky3, navy] = p.cols('#8fc1e3', '#5d93cc', '#cfe6f2', '#4a6fb0');
  const [lime, green, leafG, teal, aqua] = p.cols('#b4dc62', '#62b85f', '#2f8a54', '#2f9c9c', '#7fd6cb');
  const [emerald] = p.cols('#3fb98a');
  const [cream, fur3, tan, amber, fur1, fur2, rust, brown] = p.cols('#fbe9c8', '#f7c98b', '#dba56c', '#f6b540', '#f29a4b', '#e07b2e', '#b5532a', '#8a5a3c');
  const [pink, coral, rose, crimson, magenta] = p.cols('#f6a9bd', '#f58a6e', '#e2607f', '#d1495b', '#b83a78');
  const [lilac, plum, butter, gold] = p.cols('#c9aee6', '#8a5aa8', '#fbe58a', '#f8d648');

  // both sides at once: the shape and its mirror image
  const both = (path, c, clipR = -1, clipL = clipR) => [p.field(path, c, { clip: clipR }), p.field(path.flipX(), c, { clip: clipL })];
  // a stand-in for the picture that also paints the mirror image of everything a kit pattern lays on partR
  const twin = (partR, partL) => ({
    bbox: (i) => p.bbox(i), polys: (i) => p.polys(i),
    field: (path, c, o = {}) => { p.field(path.flipX(), c, { ...o, clip: partL }); return p.field(path, c, o); },
  });
  // flower whose gaps between the petals are fields of their own
  const rosette = (x, y, r, n, cols, gaps, o = {}) => {
    const { rot = UP, clip = -1, mid, midR = 0.3, gapR = 0.9, shape = petal } = o;
    for (let i = 0; i < n; i++) p.field(wedge(0, r * gapR, rot + i * TAU / n, rot + (i + 1) * TAU / n).at(x, y), gaps[i % gaps.length], { clip });
    flower(p, x, y, r, { n, cols, mid, rot, clip, midR, shape });
  };

  // ---------------------------------------------------------------- shapes of the cat (needed early, to keep the ground motifs off it)
  const earOut = blob([[535, 300], [610, 185], [790, 40, 1], [846, 170], [870, 300], [800, 440]]);
  const earIn = blob([[610, 300], [668, 205], [776, 96, 1], [812, 200], [828, 330], [780, 360]]);
  const headPts = [[500, 240], [620, 247], [730, 284], [815, 352], [862, 442], [880, 545],
    [928, 628, 1], [872, 662], [898, 724, 1], [838, 742], [842, 790, 1], [770, 802], [680, 840], [590, 864], [500, 872]];
  const headPath = blob(headPts.concat(headPts.slice(1, -1).reverse().map(([x, y, s]) => [1000 - x, y, s])));
  const collarPath = blob([[236, 770, 1], [316, 884], [500, 942], [684, 884], [764, 770, 1], [640, 800], [500, 810], [360, 800]]);
  const solid = [headPath, earOut, collarPath, circle(500, 232, 70), circle(608, 250, 52), heart(56).at(500, 948)].map((s) => s.flat(3));
  const onCat = (x, y, m) => {
    for (let k = 0; k < 12; k++) {
      const px = x + m * Math.cos(k * TAU / 12), py = y + m * Math.sin(k * TAU / 12);
      if (solid.some((s) => inside(s, px, py))) return true;
    }
    return solid.some((s) => inside(s, x, y));
  };

  // ---------------------------------------------------------------- ground: a sunburst with leaves, rings and dots
  const bg = p.field(rect(0, 0, 1000, 1000), sky1);
  const NR = 15, skyCols = [sky1, sky3, sky2];
  for (let k = 0; k <= NR; k++) {
    const a = UP + (k - 0.5) * Math.PI / NR, b = a + Math.PI / NR;
    if (k === 0 || k === NR) p.field(wedge(0, 760, a, b).at(500, 540), skyCols[k % 3]);
    else both(wedge(0, 760, a, b).at(500, 540), skyCols[k % 3]);
  }
  const rb = rng(8), spots = [];
  for (let t = 0; t < 6000; t++) {
    const x = rb.range(534, 968), y = rb.range(32, 968);
    if (onCat(x, y, 36)) continue;
    if (spots.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 80)) continue;
    spots.push([x, y]);
  }
  spots.forEach(([x, y], i) => {
    const out = Math.atan2(y - 540, x - 500) + rb.range(-0.7, 0.7);
    const kind = i % 4;
    if (kind === 0 || kind === 2) {
      const cs = kind === 0 ? [green, leafG] : [lime, green];
      // two halves, so the leaf has a vein
      const x0 = x - 29 * Math.cos(out), y0 = y - 29 * Math.sin(out);
      both(halfLeaf(58, 22, 1).at(x0, y0, out), cs[0]); both(halfLeaf(58, 22, -1).at(x0, y0, out), cs[1]);
    } else if (kind === 1) {
      both(circle(x, y, 21), navy); both(circle(x, y, 11), butter);
    } else {
      both(circle(x, y, 17), teal); both(circle(x, y, 8), aqua);
    }
  });

  // ---------------------------------------------------------------- collar (behind the chin)
  const collar = p.field(collarPath, plum);
  along([[296, 838], [392, 892], [500, 912], [608, 892], [704, 838]], 23).forEach(([x, y, a], i, arr) => {
    if (Math.abs(i - (arr.length - 1) / 2) < 1.5) return;
    if (i % 2 === 0) p.field(circle(x, y, 13), i % 4 ? aqua : gold, { clip: collar });
    else p.field(ngon(4, 8.5, a).at(x, y), lilac, { clip: collar });
  });
  p.field(heart(56).at(500, 948), crimson);
  p.field(heart(26).at(500, 947), gold);

  // ---------------------------------------------------------------- ears
  const [earR, earL] = both(earOut, fur2);
  const [innR, innL] = both(earIn, pink, earR, earL);
  bands(twin(innR, innL), innR, { w: [26, 14], cols: [pink, magenta, cream, rose], angle: -0.5 });
  // pearls along the rim of the ears
  const headPoly = headPath.flat(3);
  const clear = (x, y, m) => { for (let k = 0; k < 8; k++) if (inside(headPoly, x + m * Math.cos(k * TAU / 8), y + m * Math.sin(k * TAU / 8))) return false; return true; };
  for (const rim of [[[590, 262], [636, 196], [708, 124], [781, 66]], [[790, 92], [821, 150], [840, 220], [850, 300], [838, 372]]]) {
    along(rim, 31).forEach(([x, y], i) => { if (clear(x, y, 15)) both(circle(x, y, 9.5), i % 2 ? cream : amber, earR, earL); });
  }

  // ---------------------------------------------------------------- head: fur scales first, the other areas go over them
  const head = p.field(headPath, fur1);
  scales(p, head, { r: 36, cols: [fur1, fur3, fur2] });

  // around the muzzle: rays, like fur that grows away from the nose
  const muzPts = [[500, 606], [562, 640], [640, 690], [674, 762], [644, 832], [574, 868], [500, 884]];
  const muz = p.field(blob(muzPts.concat(muzPts.slice(1, -1).reverse().map(([x, y]) => [1000 - x, y]))), cream, { clip: head });
  const NM = 13, muzCols = [cream, tan, fur3];
  for (let k = 0; k <= NM; k++) {
    const a = UP + (k - 0.5) * Math.PI / NM, b = a + Math.PI / NM;
    if (k === 0 || k === NM) p.field(wedge(0, 300, a, b).at(500, 716), muzCols[k % 3], { clip: muz });
    else both(wedge(0, 300, a, b).at(500, 716), muzCols[k % 3], muz);
  }

  // forehead: a fan of arcs around the place between the eyes
  const browPts = [[500, 150], [720, 170], [900, 300], [884, 500], [770, 428], [660, 404], [560, 438], [500, 500]];
  const brow = p.field(blob(browPts.concat(browPts.slice(1, -1).reverse().map(([x, y]) => [1000 - x, y]))), fur2, { clip: head });
  const FX = 500, FY = 560;
  const fan = [[150, 212, 5, [cream, fur3], null], [212, 228, 0, [rust]], [228, 292, 7, [fur1, amber], brown], [292, 308, 0, [rust]],
    [308, 376, 9, [fur3, cream], null], [376, 392, 0, [rust]], [392, 470, 11, [amber, fur2], null]];
  for (let i = fan.length - 1; i >= 0; i--) {
    const [r1, r2, n, cs, dot] = fan[i];
    if (!n) { both(wedge(r1, r2, UP, 0.2).at(FX, FY), cs[0], brow); continue; }
    for (let k = 0; k <= n; k++) {
      const a = UP + k * (Math.PI / 2) / n, b = a + (Math.PI / 2) / n, m = (a + b) / 2, rm = (r1 + r2) / 2;
      both(wedge(r1, r2, a, b).at(FX, FY), cs[k % 2], brow);
      if (dot !== null) both(circle(FX + rm * Math.cos(m), FY + rm * Math.sin(m), 11), dot, brow);
    }
  }

  // blaze: a drop with pearls, a flower and rings
  p.field(drop(326, 172).at(500, 632, UP), rust, { clip: head });
  const inner = p.field(drop(250, 112).at(500, 590, UP), cream, { clip: head });
  // pearls between the two drops
  const mid = drop(292, 144).at(500, 612, UP).pts(4)[0];
  let acc = 0;
  for (let i = 1; i < mid.length; i++) {
    acc += Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]);
    if (acc >= 29 && mid[i][1] < 560 && mid[i][1] > 300 && mid[i][0] >= 500) { acc = 0; both(circle(mid[i][0], mid[i][1], 8.5), gold, head); }
  }
  flower(p, 500, 388, 40, { n: 8, cols: [coral, rose], mid: gold, rot: UP, clip: inner });
  p.field(circle(500, 456, 20), teal, { clip: inner });
  p.field(circle(500, 456, 10), aqua, { clip: inner });
  p.field(circle(500, 500, 14), crimson, { clip: inner });
  p.field(circle(500, 533, 9), teal, { clip: inner });

  // cheeks: a rosette each
  for (const s of [1, -1]) {
    const cx = 500 + s * 252, cy = 702;
    const ch = p.field(circle(cx, cy, 84), cream, { clip: head });
    rosette(cx, cy, 80, 12, [pink, coral], [cream, fur3], { clip: ch, gapR: 1.06 });
    flower(p, cx, cy, 46, { n: 8, cols: [gold, butter], mid: plum, rot: UP, midR: 0.36, clip: ch });
    p.field(circle(cx, cy, 8), lilac, { clip: ch });
  }

  // ---------------------------------------------------------------- face
  const eyeRim = blob([[552, 552, 1], [600, 462], [668, 436], [738, 462], [778, 496, 1], [746, 576], [672, 606], [600, 596]]);
  const eyeShape = blob([[566, 548, 1], [608, 474], [668, 450], [730, 474], [762, 500, 1], [736, 568], [670, 592], [606, 584]]);
  for (const s of [1, -1]) {
    const f = (path) => (s > 0 ? path : path.flipX());
    const ex = 500 + s * 166, ey = 522;
    p.field(f(eyeRim.at(666 * -0.2, 522 * -0.2, 0, 1.2)), cream, { clip: head });
    p.field(f(eyeRim), brown);
    const eye = p.field(f(eyeShape), sky3);
    for (let k = 0; k < 12; k++) p.field(wedge(0, 66, k * TAU / 12, (k + 1) * TAU / 12).at(ex, ey), k % 2 ? emerald : leafG, { clip: eye });
    p.field(circle(ex, ey, 45), lime, { clip: eye });
    p.field(circle(ex, ey, 30), gold, { clip: eye });
    p.fixed(ellipse(ex, ey, 17, 52), DARK, { clip: eye });
    p.fixed(circle(ex - 22, ey - 26, 13), '#ffffff', { clip: eye });
    p.fixed(circle(ex + 20, ey + 26, 6), '#ffffff', { clip: eye });
  }
  // muzzle
  p.field(ellipse(500, 800, 62, 40), cream);
  both(ellipse(563, 736, 74, 56, -0.12), cream);
  p.field(blob([[462, 652], [500, 646], [538, 652], [528, 684], [500, 702], [472, 684]], 0.9), rose);
  p.ink(line(500, 702, 500, 726), { w: 2.2 });
  p.ink(curve([[500, 726], [528, 758], [566, 762], [596, 744]]), { w: 2.2 });
  p.ink(curve([[500, 726], [528, 758], [566, 762], [596, 744]]).flipX(), { w: 2.2 });
  for (const s of [1, -1]) {
    for (const [dx, dy] of [[52, 716], [84, 712], [66, 740], [100, 736], [80, 764]]) p.fixed(circle(500 + s * dx, dy, 3.4), DARK);
    for (const [y0, x1, y1, bend] of [[722, 440, 660, -18], [738, 452, 740, -6], [754, 430, 820, 10]]) {
      const w = curve([[592, y0], [592 + (x1 - 110) * 0.5, (y0 + y1) / 2 + bend], [500 + x1, y1]]);
      p.ink(s > 0 ? w : w.flipX(), { w: 1.8 });
    }
  }

  // ---------------------------------------------------------------- flower crown
  for (const [x, y, a] of [[452, 222, 0.3], [548, 222, -0.3], [350, 250, 0.3], [650, 250, -0.3]]) leafPair(p, x, y, 50, 20, Math.PI / 2 + a, { cols: [green, leafG] });
  for (const s of [1, -1]) leafPair(p, 500 + s * 220, 318, 56, 20, s > 0 ? 0.5 : Math.PI - 0.5, { cols: s > 0 ? [green, leafG] : [leafG, green] });
  const crown = [[500, 232, 62, 10], [392, 250, 46, 8], [608, 250, 46, 8], [306, 292, 36, 7], [694, 292, 36, 7]];
  crown.forEach(([x, y, r, n], i) => {
    flower(p, x, y, r, { n, cols: i === 0 ? [rose, pink] : i < 3 ? [gold, butter] : [lilac, plum], mid: i === 0 ? gold : i < 3 ? crimson : gold, rot: UP, midR: 0.34 });
    if (i === 0) p.field(circle(x, y, r * 0.16), magenta);
  });
  return p;
}
