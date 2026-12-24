// Mandala: a classic round mandala with 16-fold symmetry, with a few cat touches (cat heads in the outer
// ring, paw prints between the lotus petals and in the corner flowers).
//   node dev/bake.mjs mandala
//   sh dev/shot.sh "dev/preview.html?id=mandala&mode=both" dev/shots/mandala.png 2000 1000
import { Pic, Path, TAU, rect, blob, circle, ellipse, line, petal, leaf, drop, ngon, wedge, flower, leafPair } from './lib.mjs';

export const meta = { id: 'mandala', nl: 'Mandala', hu: 'Mandala', level: 2 };

const DARK = '#2b2a33';
const C = 500, N = 16, STEP = TAU / N, HALF = STEP / 2;

/** Pointed arch around the +x axis: straight sides from radius r1 to r2 at the angles -h and +h, then curving to a tip at rTip. */
function arch(r1, r2, rTip, h) {
  const co = Math.cos(h), si = Math.sin(h), rc = r2 + (rTip - r2) * 0.62;
  return new Path().M(r1 * co, -r1 * si).L(r2 * co, -r2 * si).Q(rc * co, -rc * si, rTip, 0).Q(rc * co, rc * si, r2 * co, r2 * si).L(r1 * co, r1 * si).Z();
}

export function draw() {
  const p = new Pic();
  // ---------------------------------------------------------------- paint box, from the centre outwards
  const [butter, gold, amber, orange, vermilion, crimson] = p.cols('#fbe58a', '#f8d048', '#f5a93b', '#ee7f33', '#e2553d', '#c93a55');
  const [blush, pink, rose, magenta] = p.cols('#f9c1cf', '#f394b3', '#e0608f', '#b93a85');
  const [lilac, violet, purple] = p.cols('#cdb4ec', '#9f7fd6', '#7650ad');
  const [ice, sky, blue, royal] = p.cols('#cfe6f5', '#8fc4ea', '#5b95d6', '#4169b8');
  const [aqua, teal, deep] = p.cols('#8fded2', '#35a9a4', '#1f7c84');
  const [mint, lime, green, forest] = p.cols('#c4ebaa', '#93cf5a', '#4fae5f', '#2f8552');
  const [cream, navy, indigo] = p.cols('#fbeed2', '#3f5796', '#56489a');

  // a shape made along +x, put at distance r from the centre in direction a, pointing outwards
  const out = (shape, r, a) => shape.at(C + r * Math.cos(a), C + r * Math.sin(a), a);
  // n times round the centre: fn(angle, i)
  const round = (n, off, fn) => { for (let i = 0; i < n; i++) fn(off + i * TAU / n, i); };
  // a disc cut into n pie pieces, the cuts at off + i * TAU / n
  const pie = (r, n, off, cols) => round(n, off, (a, i) => p.field(wedge(0, r, a, a + TAU / n).at(C, C), cols[i % cols.length]));

  // ---------------------------------------------------------------- ground and corners
  p.field(rect(0, 0, 1000, 1000), navy);
  pie(760, N, 0, [navy, indigo]);
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const x = C + sx * 406, y = C + sy * 406, toC = Math.atan2(-sy, -sx);
    flower(p, x, y, 74, { n: 12, cols: [rose, pink], rot: toC });
    p.field(circle(x, y, 44), cream);
    // paw print walking towards the middle
    const px = x - 9 * Math.cos(toC), py = y - 9 * Math.sin(toC);
    p.field(ellipse(px, py, 13, 16, toC), purple);
    for (const da of [-1.0, -0.35, 0.35, 1.0]) p.field(circle(px + 24 * Math.cos(toC + da), py + 24 * Math.sin(toC + da), 7.5), magenta);
    // a leaf, a dot and a small diamond along each edge
    for (const [ex, ey] of [[sx, 0], [0, sy]]) {
      const at = (d, e) => (ex ? [C + ex * e, C + sy * d] : [C + sx * d, C + ey * e]);   // d along the edge from the middle, e out from the middle
      const dir = ex ? Math.atan2(-sy, 0) : Math.atan2(0, -sx);
      leafPair(p, ...at(322, 452), 64, 22, dir, { cols: [green, lime] });
      p.field(circle(...at(228, 462), 9), gold);
      p.field(ngon(4, 11).at(...at(150, 470)), lilac);
    }
  }

  // ---------------------------------------------------------------- ring 8: big pointed petals, cat heads and round petals between them
  round(N, HALF, (a) => {
    p.field(out(leaf(110, 88, 0.42), 370, a), green);
    p.field(out(leaf(78, 56, 0.42), 382, a), lime);
    p.field(out(drop(38, 24).at(38, 0, Math.PI), 418, a), mint);
    p.field(out(circle(0, 0, 7), 408, a), gold);
  });
  const catHead = blob([[-19, 0], [-14, 17], [0, 25], [12, 23], [31, 24, 1], [19, 9], [17, 0], [19, -9], [31, -24, 1], [12, -23], [0, -25], [-14, -17]]).at(0, 0, 0, 1.25);
  round(N, 0, (a, i) => {
    if (i % 2 === 0) {
      p.field(out(catHead, 433, a), i % 4 ? amber : orange);
      for (const s of [1, -1]) {
        p.fixed(out(circle(5, s * 11, 3.6), 433, a), DARK);
        p.ink(out(line(-10, s * 8, -14, s * 34), 433, a), { w: 1.2 });
        p.ink(out(line(-6, s * 9, -3, s * 36), 433, a), { w: 1.2 });
      }
      p.fixed(out(circle(-7, 0, 2.8), 433, a), '#d9486b');
    } else {
      p.field(out(petal(64, 56), 384, a), forest);
      p.field(out(circle(0, 0, 10), 426, a), mint);
    }
  });

  // ---------------------------------------------------------------- ring 7: a band of beads and leaves
  pie(398, N, 0, [teal]);
  round(N, 0, (a) => p.field(out(circle(0, 0, 12), 379, a), cream));
  round(N, HALF, (a) => p.field(out(leaf(46, 20).at(0, -23, Math.PI / 2), 379, a), aqua));

  // ---------------------------------------------------------------- ring 6: lotus petals, paw prints and rings in the gaps
  pie(360, N, 0, [deep]);
  round(N, 0, (a, i) => {
    p.field(out(leaf(116, 102, 0.4), 240, a), i % 2 ? blue : royal);
    p.field(out(leaf(84, 68, 0.4), 250, a), sky);
    p.field(out(leaf(52, 34, 0.45), 258, a), ice);
  });
  round(N, HALF, (a, i) => {
    if (i % 2 === 0) {
      p.field(out(ellipse(0, 0, 11, 14), 322, a), cream);
      for (const [dr, dt] of [[18, -19], [25, 0], [18, 19]]) p.field(out(circle(dr, dt, 7.2), 322, a), aqua);
    } else {
      p.field(out(circle(0, 0, 15), 334, a), aqua);
      p.field(out(circle(0, 0, 7.5), 334, a), cream);
    }
  });

  // ---------------------------------------------------------------- ring 5: scallops round a rope
  round(3 * N, 0, (a, i) => p.field(out(circle(0, 0, 16.5), 252, a), i % 2 ? lilac : cream));
  pie(252, 2 * N, 0, [violet, purple]);

  // ---------------------------------------------------------------- ring 4: round petals with a pearl in every gap
  pie(234, N, HALF, [indigo]);
  round(N, HALF, (a) => {
    p.field(out(petal(84, 72), 146, a), pink);
    p.field(out(petal(58, 42), 152, a), blush);
    p.field(out(circle(0, 0, 7.5), 192, a), magenta);
  });
  round(N, 0, (a) => p.field(out(circle(0, 0, 8.5), 223, a), gold));

  // ---------------------------------------------------------------- ring 3: a band of tiles with dots
  pie(150, N, 0, [magenta, rose]);
  round(N, HALF, (a) => p.field(out(circle(0, 0, 8), 137, a), butter));

  // ---------------------------------------------------------------- ring 2: pointed arches
  pie(124, N, 0, [crimson]);
  round(N, 0, (a, i) => {
    p.field(arch(40, 88, 121, HALF).at(C, C, a), i % 2 ? orange : vermilion);
    p.field(arch(40, 80, 104, HALF * 0.42).at(C, C, a), i % 2 ? gold : amber);
  });

  // ---------------------------------------------------------------- ring 1 and the heart of the mandala
  pie(64, N, HALF, [butter, amber]);
  p.field(circle(C, C, 46), crimson);
  flower(p, C, C, 42, { n: 8, cols: [gold, butter], mid: vermilion, midR: 0.34 });
  p.field(circle(C, C, 6.5), cream);
  return p;
}
