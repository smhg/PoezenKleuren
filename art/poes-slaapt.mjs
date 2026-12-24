// Slapende poes: a ginger cat curled up asleep on a round cushion, on a tiled floor.
//   node dev/bake.mjs poes-slaapt
//   sh dev/shot.sh "dev/preview.html?id=poes-slaapt&mode=both" dev/shots/poes-slaapt.png 2000 1000
import { Pic, TAU, rect, poly, blob, circle, ellipse, curve, line, leaf, petal, drop, arc, wedge, along, rng, scales, bands, grid, flower } from './lib.mjs';

export const meta = { id: 'poes-slaapt', nl: 'Slapende poes', hu: 'Alvó cica', level: 1 };

/** A tail along pts: width w0 at the start, w1 at the end, with a round tip. Returns { path, mid, w0, w1 }. */
function tailShape(pts, w0, w1) {
  const mid = along(pts, 16), n = mid.length, left = [], right = [];
  mid.forEach(([x, y, a], i) => {
    const h = (w0 + (w1 - w0) * i / (n - 1)) / 2, nx = -Math.sin(a), ny = Math.cos(a);
    left.push([x + nx * h, y + ny * h]); right.push([x - nx * h, y - ny * h]);
  });
  const [ex, ey, ea] = mid[n - 1], cap = [];
  for (const k of [0.5, 0.25, 0, -0.25, -0.5]) cap.push([ex + w1 * 0.5 * Math.cos(ea + k * Math.PI) * (k ? 1 : 1.05), ey + w1 * 0.5 * Math.sin(ea + k * Math.PI) * (k ? 1 : 1.05)]);
  left[0].push(1);
  right[0].push(1);
  return { path: blob([...left.slice(0, -1), ...cap, ...right.slice(0, -1).reverse()]), mid, w0, w1 };
}
/** A cross stripe of the tail from centre-line point a to point b (made too wide: clip it to the tail). */
function tailStripe(T, a, b) {
  const n = T.mid.length, l = [], r = [];
  for (let i = a; i <= Math.min(b, n - 1); i++) {
    const [x, y, ang] = T.mid[i], h = (T.w0 + (T.w1 - T.w0) * i / (n - 1)) * 0.7, nx = -Math.sin(ang), ny = Math.cos(ang);
    l.push([x + nx * h, y + ny * h]); r.push([x - nx * h, y - ny * h]);
  }
  if (b >= n - 1) { const [x, y, ang] = T.mid[n - 1]; l.push([x + 60 * Math.cos(ang) - 50 * Math.sin(ang), y + 60 * Math.sin(ang) + 50 * Math.cos(ang)]); r.push([x + 60 * Math.cos(ang) + 50 * Math.sin(ang), y + 60 * Math.sin(ang) - 50 * Math.cos(ang)]); }
  return poly([...l, ...r.reverse()]);
}
/** The letter Z, s wide, around 0, 0. */
function zed(s) {
  const a = s / 2, t = s * 0.26;
  return poly([[-a, -a], [a, -a], [a, -a + t], [-a + t * 1.5, a - t], [a, a - t], [a, a], [-a, a], [-a, a - t], [a - t * 1.5, -a + t], [-a, -a + t]]);
}

export function draw() {
  const p = new Pic();
  const [floor1, floor2, floor3, indigo] = p.cols('#c9e6f5', '#8fc7e8', '#5aa3d6', '#4f72c4');
  const [plum, lilac, berry, rose, pink] = p.cols('#8a5aa8', '#c9a6e0', '#b8457f', '#e0607e', '#f5a3b5');
  const [petrol, teal, mint, green, gold] = p.cols('#2e6f8e', '#2aa6a0', '#9fdcc8', '#7cc46a', '#f6cf45');
  const [fur1, fur2, fur3, cream, rust] = p.cols('#f2a24b', '#e07b2e', '#f7c98b', '#fbe9c8', '#b5592a');

  // ---- floor: tiles
  const bg = p.field(rect(0, 0, 1000, 1000), floor2);
  grid(p, bg, { cell: 1000 / 5.5 * Math.SQRT1_2, cols: [floor2, floor1], angle: Math.PI / 4, inner: 'diamond', innerCols: [floor3, indigo], innerSize: 0.38 });

  // sleepy letters, a ball of wool, a toy mouse, a toy fish in the corners
  p.field(zed(38).at(60, 268, -0.2), gold);
  p.field(zed(52).at(94, 180, -0.1), gold);
  p.field(zed(68).at(154, 84, 0.08), gold);
  const wool = p.field(circle(910, 96, 60), rose);
  bands(p, wool, { w: 17, cols: [rose, pink, berry], angle: 0.7, wave: 7, wlen: 90 });
  p.ink(curve([[880, 148], [900, 190], [945, 205], [960, 250], [985, 262]]), { w: 2 });
  // mouse
  p.ink(curve([[66, 922], [40, 936], [24, 906], [40, 874], [28, 850]]), { w: 2 });
  p.field(circle(124, 872, 22), pink);
  const mouse = p.field(drop(150, 92).at(206, 930, Math.PI + 0.1), lilac);
  bands(p, mouse, { w: 24, cols: [plum, lilac], angle: Math.PI / 2 + 0.1 });
  p.field(circle(146, 882, 22), pink);
  p.fixed(circle(172, 914, 4.5), '#2b2a33');
  p.fixed(circle(206, 930, 6), '#2b2a33');
  // fish
  p.field(poly([[905, 915], [960, 880], [950, 915], [960, 952]]), teal);
  const fish = p.field(leaf(110, 62).at(810, 915, 0), mint);
  bands(p, fish, { w: 20, cols: [petrol, mint, green], angle: Math.PI / 2 + 0.25 });
  p.fixed(circle(834, 908, 4), '#2b2a33');

  // ---- cushion: scallops round the rim, then rings
  const CX = 515, CY = 540, NS = 24;
  for (let i = 0; i < NS; i++) {
    const a = i * TAU / NS, x = CX + 392 * Math.cos(a), y = CY + 392 * Math.sin(a);
    p.field(circle(x, y, 51), i % 2 ? plum : lilac);
    p.field(circle(CX + 420 * Math.cos(a), CY + 420 * Math.sin(a), 11), gold);
  }
  p.field(circle(CX, CY, 395), plum);
  for (let i = 0; i < NS; i++) {
    const a = (i + 0.5) * TAU / NS;
    p.field(wedge(338, 395, a, a + TAU / NS).at(CX, CY), [teal, mint, petrol, green][i % 4]);
    const am = a + TAU / NS / 2;
    p.field(circle(CX + 366.5 * Math.cos(am), CY + 366.5 * Math.sin(am), 15), [mint, petrol, mint, teal][i % 4]);
  }
  for (let i = 0; i < NS; i++) {
    const a = (i + 0.5) * TAU / NS;
    p.field(wedge(0, 338, a, a + TAU / NS).at(CX, CY), i % 2 ? rose : berry);
  }
  for (let i = 0; i < NS; i++) {
    const a = (i + 0.5) * TAU / NS;
    p.field(leaf(88, 46).at(CX + 250 * Math.cos(a), CY + 250 * Math.sin(a), a), i % 2 ? pink : lilac);
  }

  // ---- the cat, back to front
  const body = p.field(blob([[292, 440], [390, 322], [540, 268], [700, 290], [812, 384], [856, 520], [834, 668], [752, 770], [560, 784], [380, 752], [280, 660], [258, 540]]), fur1);
  scales(p, body, { r: 40, cols: [fur1, fur3, fur2], angle: 0.3 });
  // front paws under the chin
  const paw1 = p.field(ellipse(246, 738, 74, 34, 0.14), cream);
  for (const x of [252, 286]) p.field(rect(-7, -50, 14, 100).at(x, 742, 0.2), rust, { clip: paw1 });
  const paw2 = p.field(ellipse(388, 752, 70, 33, -0.04), cream);
  for (const x of [362, 396]) p.field(rect(-7, -50, 14, 100).at(x, 752, 0.1), rust, { clip: paw2 });
  p.ink(curve([[200, 720], [192, 736], [198, 752]]));
  p.ink(curve([[222, 716], [214, 738], [220, 760]]));
  // tail: comes out from under the haunch, round the right side and lies along the front
  const T = tailShape([[730, 610], [838, 696], [800, 778], [668, 812], [548, 806], [472, 772]], 86, 62);
  const tail = p.field(T.path, fur2);
  const stripeCols = [rust, fur3, fur2, cream], stripeLen = [2, 1, 2, 1];
  for (let b = T.mid.length - 1, k = 0; b > 0; k++) {   // from the tip back, so the tip is dark
    const a = Math.max(0, b - stripeLen[k % 4]);
    p.field(tailStripe(T, a, b), stripeCols[k % 4], { clip: tail });
    b = a;
  }
  // haunch: a round flower
  const HA = [694, 590, -0.25, 1, 124 / 140];
  const haunch = p.field(ellipse(694, 590, 140, 124, -0.25), fur3);
  for (let i = 0; i < 14; i++) p.field(wedge(100, 142, i * TAU / 14, (i + 1) * TAU / 14).at(...HA), i % 2 ? fur3 : cream, { clip: haunch });
  for (let i = 0; i < 10; i++) p.field(wedge(58, 100, (i + 0.5) * TAU / 10, (i + 1.5) * TAU / 10).at(...HA), i % 2 ? fur2 : gold, { clip: haunch });
  p.field(circle(0, 0, 58).at(...HA), rust, { clip: haunch });
  for (let i = 0; i < 8; i++) p.field(petal(54, 30).at(0, 0, i * TAU / 8).at(...HA), i % 2 ? cream : fur3, { clip: haunch });
  p.field(circle(0, 0, 16).at(...HA), gold, { clip: haunch });

  // head: drawn around 0, 0 and put in place tilted
  const HX = 348, HY = 596, HR = -0.15, HS = 1.16;
  const H = (path) => path.at(HX, HY, HR, HS);
  for (const s of [-1, 1]) {
    const ear = p.field(H(blob([[s * 142, -20], [s * 140, -196, 1], [s * 24, -106]])), fur2);
    p.field(H(blob([[s * 126, -56], [s * 128, -162, 1], [s * 56, -102]])), pink, { clip: ear });
  }
  const headPts = [[0, -112], [70, -104], [126, -64], [156, -4], [158, 46], [122, 90], [62, 112], [0, 118]];
  const head = p.field(H(blob([...headPts, ...headPts.slice(1, -1).reverse().map(([x, y]) => [-x, y])])), fur1);
  // a lighter, heart-shaped face
  p.field(H(blob([[0, -34], [50, -52], [104, -34], [132, 14], [140, 70], [90, 130], [0, 140], [-90, 130], [-140, 70], [-132, 14], [-104, -34], [-50, -52]])), fur3, { clip: head });
  p.field(H(leaf(84, 32).at(0, -138, Math.PI / 2)), rust, { clip: head });
  for (const s of [-1, 1]) {
    p.field(H(leaf(78, 28).at(s * 46, -134, Math.PI / 2 + s * 0.2)), rust, { clip: head });
    p.field(H(leaf(52, 26).at(s * 180, 34, s > 0 ? Math.PI + 0.12 : -0.12)), rust, { clip: head });
    p.field(H(leaf(38, 22).at(s * 164, 68, s > 0 ? Math.PI + 0.3 : -0.3)), rust, { clip: head });
    p.field(H(circle(s * 98, 54, 16)), pink);
  }

  // face
  p.field(H(ellipse(0, 60, 60, 40)), cream);
  for (const s of [-1, 1]) {
    p.ink(H(arc(s * 70, 6, 33, 0.1 * Math.PI, 0.9 * Math.PI)), { w: 3.5 });
    p.ink(H(line(s * 100, 20, s * 112, 30)), { w: 2.5 });
    p.ink(H(line(s * 93, 29, s * 101, 41)), { w: 2.5 });
    for (const dy of [-10, 6, 22]) p.ink(H(line(s * 58, 64 + dy * 0.3, s * (s > 0 ? 160 : 186), 54 + dy * 1.8)));
  }
  p.field(H(blob([[-16, 30], [16, 30], [0, 50]])), rose);
  p.ink(H(curve([[0, 50], [0, 62]])));
  p.ink(H(curve([[-30, 66], [-15, 77], [0, 62], [15, 77], [30, 66]])));
  return p;
}
