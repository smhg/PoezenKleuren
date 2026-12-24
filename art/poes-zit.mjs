// Zittende poes: a cat sitting upright, seen from the front, on a round rug in front of striped wallpaper.
//   node dev/bake.mjs poes-zit
//   sh dev/shot.sh "dev/preview.html?id=poes-zit&mode=both" dev/shots/poes-zit.png 2000 1000
import { Pic, Path, rect, poly, blob, circle, ellipse, curve, line, along, strip, wedge, star, drop, petal, leaf, scales, bands, grid, flower, TAU } from './lib.mjs';

export const meta = { id: 'poes-zit', nl: 'Zittende poes', hu: 'Ülő cica', level: 0 };

/** Middle line and both edges of a band along pts whose width is w(0..1). */
function spine(pts, w, spacing = 22) {
  const mid = along(pts, spacing), n = mid.length, left = [], right = [];
  mid.forEach(([x, y, a], i) => {
    const h = w(i / (n - 1)) / 2;
    left.push([x - Math.sin(a) * h, y + Math.cos(a) * h]);
    right.push([x + Math.sin(a) * h, y - Math.cos(a) * h]);
  });
  return { mid, left, right, n };
}
/** A whole flower as one shape: n petals of length r. */
function bloom(n, r, rot = 0) {
  const pts = [], st = TAU / n, at = (a, d) => [d * Math.cos(a), d * Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const a = rot + i * st;
    pts.push([...at(a - st / 2, r * 0.5), 1], at(a - st * 0.3, r * 0.9), at(a, r * 1.04), at(a + st * 0.3, r * 0.9));
  }
  return blob(pts);
}

export function draw() {
  const p = new Pic();
  const [sky1, sky2, sky3, teal, lilac, plum, green] = p.cols('#a9d3ee', '#6aa9dc', '#4a7fc0', '#3fb3ac', '#b7a3e0', '#7d5ba6', '#7cc46a');
  const [fur1, fur2, rust, peach, cream, pink, rose, gold] = p.cols('#f2a24b', '#e07b2e', '#b85c2a', '#f7c98b', '#fbe9c8', '#f5a3b5', '#e0607e', '#f6cf45');

  // ---- wall: wavy wallpaper stripes with stars
  p.field(rect(0, 0, 1000, 1000), sky1);
  const WAVE = 8, WLEN = 300, wav = (y) => WAVE * Math.sin(y / WLEN * TAU);
  const edge = (x) => { const o = []; for (let y = -30; y <= 800; y += WLEN / 4) o.push([x + wav(y), y]); return o; };
  const xs = [-16, 72, 102, 190, 220, 308, 338, 426, 456, 544, 574, 662, 692, 780, 810, 898, 928, 1016];
  // stars and diamonds per wide stripe, counted from the middle stripe outwards (the cat hides the rest)
  const starY = [[80], [48], [70, 220, 520, 670], [145, 295, 445, 595], [70, 220, 370, 520, 670]];
  const diaY = [[], [], [145, 445, 595], [70, 220, 370, 520, 670], [145, 295, 445, 595]];
  for (let k = 0; k < xs.length - 1; k++) {
    const wide = k % 2 === 0;
    p.field(strip(edge(xs[k]), edge(xs[k + 1])), wide ? (k % 4 === 0 ? sky1 : sky2) : lilac);
    if (!wide) continue;
    const m = Math.abs(k / 2 - 4), xc = m === 4 ? (k ? 964 : 36) : (xs[k] + xs[k + 1]) / 2;
    starY[m].forEach((y, j) => p.field(star(5, 19, 8.5).at(xc + wav(y), y, (j + k) * 0.4), gold));
    diaY[m].forEach((y) => p.field(poly([[0, -15], [11, 0], [0, 15], [-11, 0]]).at(xc + wav(y), y), sky3));
  }

  // ---- floor: harlequin tiles, and the round rug
  const floor = p.field(rect(0, 735, 1000, 265), teal);
  grid(p, floor, { cell: 132.5 / Math.SQRT2, angle: Math.PI / 4, cols: [teal, sky3] });   // tile corners meet the wall line exactly
  const RX = 445, RY = 104, RCX = 500, RCY = 882;
  const rug = p.field(ellipse(RCX, RCY, RX, RY), plum);
  const ring = (r1, r2, n, cols, tw = 0) => {
    for (let j = 0; j < n; j++) p.field(wedge(r1, r2, (j + tw) * TAU / n, (j + 1 + tw) * TAU / n).at(RCX, RCY, 0, RX, RY), cols[j % cols.length], { clip: rug });
  };
  ring(0.82, 1.02, 28, [plum, lilac]);
  ring(0.62, 0.82, 20, [gold, green], 0.5);
  p.field(ellipse(RCX, RCY, RX * 0.62, RY * 0.62), plum, { clip: rug });
  // a ball of wool on the floor
  const ball = p.field(circle(912, 786, 56), rose);
  bands(p, ball, { w: 19, cols: [rose, pink], angle: -0.6, wave: 7, wlen: 150 });
  p.ink(curve([[896, 840], [880, 878], [908, 902], [946, 896], [960, 930], [930, 962]]));

  // ---- body with little flowers on its sides
  const body = p.field(blob([[500, 400], [585, 425], [636, 510], [676, 630], [700, 740], [680, 840], [600, 876], [500, 882], [400, 876], [320, 840], [300, 740], [324, 630], [364, 510], [415, 425]]), fur1);
  for (const s of [-1, 1]) for (const [dx, y, r] of [[128, 602, 24], [103, 528, 17]]) {
    p.field(bloom(5, r, s * y).at(500 + s * dx, y), cream, { clip: body });
    p.field(circle(500 + s * dx, y, r * 0.3), rose, { clip: body });
  }
  // chest with scales
  const chest = p.field(blob([[425, 440], [575, 440], [588, 520], [560, 610], [500, 660], [440, 610], [412, 520]]), cream);
  scales(p, chest, { r: 36, cols: [cream, peach, pink], rise: 0.78 });
  // collar and bell
  p.field(poly([[452, 562], [548, 562], [500, 630]]), peach, { clip: chest });
  p.field(strip([[396, 426], [500, 440], [604, 426]], [[396, 460], [440, 477], [500, 490], [560, 477], [604, 460]]), teal, { clip: body });
  p.field(circle(500, 500, 19), gold);
  p.ink(line(487, 504, 513, 504));

  // ---- tail, first part: comes out behind the right haunch
  const T = spine([[640, 790], [745, 786], [806, 834], [776, 888], [670, 902], [520, 896], [400, 892], [292, 882], [222, 848], [202, 790]], (t) => 62 - 16 * t);
  const cut = T.mid.findIndex(([x, y], i) => i > 3 && y > 862);
  const tailCols = [fur2, rust, peach];
  const tailPart = (a, b, shape) => {
    const part = p.field(shape, fur2);
    for (let i = a, k = 0; i < b; k++) {
      const j = Math.min(b, i + (k % 2 ? 1 : 2));
      const q = (m, e) => {
        const [x, y, an] = T.mid[m], f = m === T.n - 1 ? 40 : 0;   // the last stripe also covers the round tip
        return [x - Math.sin(an) * e + Math.cos(an) * f, y + Math.cos(an) * e + Math.sin(an) * f];
      };
      p.field(poly([q(i, 46), q(j, 46), q(j, -46), q(i, -46)]), j === T.n - 1 ? cream : tailCols[k % 2 ? 1 : (k % 4 ? 2 : 0)], { clip: part });
      i = j;
    }
  };
  const pathA = new Path().M(T.left[0][0], T.left[0][1]);
  curve(T.left.slice(0, cut + 1), 1, pathA);
  pathA.L(T.right[cut][0], T.right[cut][1]);
  curve(T.right.slice(0, cut + 1).reverse(), 1, pathA);
  tailPart(0, cut, pathA.Z());

  // ---- haunches with a big flower, hind feet
  for (const s of [-1, 1]) {
    const cx = 500 + s * 142, cy = 762;
    const h = p.field(ellipse(cx, cy, 82, 102, s * 0.12), fur2);
    flower(p, cx, cy - 4, 66, { n: 8, cols: [cream, peach], mid: rose, rot: TAU / 16, clip: h, midR: 0.26 });
    p.field(ellipse(500 + s * 150, 846, 58, 25), peach);
    for (const dx of [-16, 14]) p.ink(line(500 + s * 150 + dx, 846, 500 + s * 150 + dx * 1.2, 864));
  }
  // ---- front legs with stripes, paws
  for (const s of [-1, 1]) {
    const lg = blob([[503, 610], [536, 572], [574, 590], [586, 700], [578, 815], [545, 826], [508, 815], [499, 700]]);
    const leg = p.field(s > 0 ? lg : lg.flipX(), fur1);
    const ys = [556, 596, 613, 645, 662, 694, 711, 743, 760, 792, 809, 845];
    const wl = (y) => [0, 1, 2, 3, 4].map((i) => [500 + s * (i * 24 - 4), y + (i % 2 ? 5 : -3)]);
    for (let k = 0; k < ys.length - 1; k++) p.field(strip(wl(ys[k]), wl(ys[k + 1])), k % 2 ? rust : fur1, { clip: leg });
    p.field(ellipse(500 + s * 46, 840, 46, 27), cream);
    for (const dx of [-14, 12]) p.ink(line(500 + s * 46 + dx, 843, 500 + s * 46 + dx * 1.2, 860));
  }
  // ---- tail, second part: round the front of the paws, tip up at the left
  const [ex, ey, ea] = T.mid[T.n - 1];
  const pathB = curve([...T.left.slice(cut), [ex + Math.cos(ea) * 21, ey + Math.sin(ea) * 21], ...T.right.slice(cut).reverse()]);
  tailPart(cut, T.n - 1, pathB.Z());

  // ---- ears, then head
  for (const flip of [false, true]) {
    const outer = blob([[312, 300], [298, 88, 1], [474, 184]]), inner = blob([[334, 268], [322, 140, 1], [432, 204]]);
    const e = p.field(flip ? outer.flipX() : outer, fur2);
    p.field(flip ? inner.flipX() : inner, pink, { clip: e });
    const deep = blob([[352, 250], [342, 176, 1], [408, 216]]);
    p.field(flip ? deep.flipX() : deep, rose, { clip: e });
  }
  const headR = [[500, 168], [594, 175], [674, 222], [712, 296], [724, 364, 1], [676, 404], [602, 441]];
  const head = p.field(blob([...headR, [500, 452], ...headR.slice(1).reverse().map(([x, y, c]) => [1000 - x, y, c])]), fur1);
  // forehead fan
  for (const [a, len, c] of [[-2, 50, peach], [-1, 62, fur2], [0, 72, rust], [1, 62, fur2], [2, 50, peach]]) {
    const an = -Math.PI / 2 + a * 0.5;
    p.field(drop(len, len * 0.5).at(500 + 34 * Math.cos(an), 296 + 34 * Math.sin(an), an), c, { clip: head });
  }
  // cheeks
  for (const s of [-1, 1]) {
    p.field(ellipse(500 + s * 128, 388, 26, 17), pink, { clip: head });
    const m1 = leaf(58, 17).at(720, 290, Math.PI - 0.1), m2 = leaf(54, 17).at(728, 330, Math.PI - 0.02);
    p.field(s > 0 ? m1 : m1.flipX(), rust, { clip: head });
    p.field(s > 0 ? m2 : m2.flipX(), rust, { clip: head });
  }

  // ---- face
  for (const s of [-1, 1]) {
    p.field(ellipse(500 + s * 80, 318, 50, 54), cream);
    p.field(ellipse(500 + s * 80, 320, 37, 42), green);
    p.field(ellipse(500 + s * 80, 320, 25, 37), gold);
    p.fixed(ellipse(500 + s * 80, 320, 13, 34), '#2b2a33');
    p.fixed(circle(500 + s * 80 - 13, 302, 9), '#ffffff');
  }
  const muzzle = p.field(ellipse(500, 398, 62, 38), cream);
  for (const s of [-1, 1]) for (const [dx, dy] of [[30, -2], [42, 8], [30, 14]]) p.fixed(circle(500 + s * dx, 398 + dy, 2.4), '#2b2a33', { clip: muzzle });
  p.field(blob([[477, 367], [523, 367], [500, 392]]), rose);
  p.ink(curve([[500, 392], [500, 406]]));
  p.ink(curve([[462, 410], [480, 422], [500, 406], [520, 422], [538, 410]]));
  for (const s of [-1, 1]) for (const dy of [-14, 0, 14]) p.ink(line(500 + s * 64, 398 + dy * 0.4, 500 + s * 225, 390 + dy * 2.2));
  return p;
}
