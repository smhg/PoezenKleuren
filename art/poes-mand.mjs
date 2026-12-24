// Poesje in de mand: a kitten peeking out of a woven basket, two balls of wool beside it.
//   node dev/bake.mjs poes-mand
//   sh dev/shot.sh "dev/preview.html?id=poes-mand&mode=both" dev/shots/poes-mand.png 2000 1000
import { Pic, rect, blob, circle, ellipse, curve, line, poly, ribbon, along, wedge, leaf, heart, inside, grid, TAU } from './lib.mjs';

export const meta = { id: 'poes-mand', nl: 'Poesje in de mand', hu: 'Cica a kosárban', level: 1 };

const CX = 440;            // the kitten and the basket are built around this line
const INK = '#2b2a33';

// The front of the basket as a bent sheet: u runs 0..1 from left to right, v 0..1 from rim to foot.
const hw = (v) => 286 + 22 * Math.sin(Math.PI * v) - 70 * v ** 3;
const bx = (u, v) => CX + (2 * u - 1) * hw(v);
const by = (u, v) => 618 + v * 287 + (35 - 23 * v) * (1 - (2 * u - 1) ** 2);
function cell(u0, u1, v0, v1) {
  const pts = [], n = Math.max(2, Math.ceil((u1 - u0) * 30));
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; pts.push([bx(u, v0), by(u, v0)]); }
  for (let i = n; i >= 0; i--) { const u = u0 + (u1 - u0) * i / n; pts.push([bx(u, v1), by(u, v1)]); }
  return poly(pts);
}

/** A tail-like band along pts with a round tip at the end. */
function tailShape(pts, w0, w1) {
  const mid = along(pts, 26), n = mid.length, L = [], R = [];
  mid.forEach(([x, y, a], i) => {
    const h = (w0 + (w1 - w0) * i / (n - 1)) / 2, nx = -Math.sin(a), ny = Math.cos(a);
    L.push([x + nx * h, y + ny * h]); R.push([x - nx * h, y - ny * h]);
  });
  const [ex, ey, ea] = mid[n - 1];
  L[0].push(1); R[0].push(1);
  return blob([...L, [ex + Math.cos(ea) * w1 * 0.5, ey + Math.sin(ea) * w1 * 0.5], ...R.reverse()]);
}

/** A ball of wool: curved bands in three directions. */
function wool(p, cx, cy, r, cols, rot = 0) {
  const ball = p.field(circle(cx, cy, r), cols[0]);
  const put = (dx, dy) => [cx + r * (dx * Math.cos(rot) - dy * Math.sin(rot)), cy + r * (dx * Math.sin(rot) + dy * Math.cos(rot))];
  // bands of equal width around the far-away point c, exactly covering the part (so no slivers at its ends)
  const group = (part, c, n, k0) => {
    let lo = Infinity, hi = 0;
    for (const [qx, qy] of p.items[part].path.flat(3)[0]) {
      if (Math.hypot(qx - cx, qy - cy) > r + 0.5) continue;
      const d = Math.hypot(qx - c[0], qy - c[1]);
      if (d < lo) lo = d; if (d > hi) hi = d;
    }
    for (let k = 0; k < n; k++) p.field(circle(c[0], c[1], hi + 2 - (hi - lo + 2) * k / n), cols[(k + k0) % cols.length], { clip: part });
  };
  group(ball, put(-1.5, 1.2), 8, 0);
  const [lx, ly] = put(0.16, -0.2);
  const lens = p.field(ellipse(lx, ly, r * 0.86, r * 0.5, rot - 0.62), cols[1], { clip: ball });
  group(lens, put(1.3, 1.5), 6, 1);
  const [sx, sy] = put(-0.3, 0.36);
  const small = p.field(ellipse(sx, sy, r * 0.5, r * 0.26, rot + 0.5), cols[2], { clip: ball });
  group(small, put(-1.2, -1.6), 4, 0);
  return ball;
}

export function draw() {
  const p = new Pic();
  const [wall1, wall2, wall3] = p.cols('#bcd9f2', '#8fb4e3', '#6b86c9');
  const [floor1, floor2] = p.cols('#b9a3cf', '#9079b5');
  const [teal, mint] = p.cols('#2f9c98', '#8fd6b4');
  const [wick1, wick2, wick3, rimC] = p.cols('#e6cf86', '#cf9a4e', '#7a4a2c', '#b0633a');
  const [fur1, fur2, fur3, cream] = p.cols('#f4a548', '#e3771f', '#fbc086', '#fdebcb');
  const [pink, rose, berry] = p.cols('#f7a8b8', '#e8648a', '#b83f77');
  const [gold, green] = p.cols('#f7d24a', '#79c267');

  const mir = (path) => path.flipX(CX);
  const both = (path) => [path, mir(path)];

  // ---- the silhouettes (painted further down, but the wall pattern must know where they are)
  const tailPts = [[668, 620], [716, 545], [760, 470], [776, 395], [752, 335], [706, 318]];
  const tailPath = tailShape(tailPts, 50, 40);
  const earO = blob([[CX - 186, 350], [CX - 208, 168, 1], [CX - 36, 258]]);
  const earI = blob([[CX - 168, 322], [CX - 186, 210, 1], [CX - 84, 264]]);
  const headR = [[0, -142], [96, -130], [166, -72], [192, 0], [192, 34], [216, 62, 1], [184, 76], [202, 108, 1], [152, 124], [100, 146], [0, 160]];
  const headPath = blob([...headR.map(([x, y, s]) => [CX + x, 385 + y, s]), ...headR.slice(1, -1).reverse().map(([x, y, s]) => [CX - x, 385 + y, s])]);
  const backRimPath = ellipse(CX, 582, 305, 46);
  const solid = [tailPath, earO, mir(earO), headPath, backRimPath, rect(CX - 250, 448, 500, 100)].map((q) => q.flat(4));
  const free = (x, y, r) => { for (let k = 0; k < 9; k++) { const a = k * TAU / 8, d = k === 8 ? 0 : r; if (solid.some((s) => inside(s, x + d * Math.cos(a), y + d * Math.sin(a)))) return false; } return true; };

  // ---- wall: wallpaper stripes with hearts and dots
  p.field(rect(0, 0, 1000, 1000), wall1);
  let x = -10.5, k = 0;
  while (x < 1000) {
    const wide = k % 2 === 1, w = wide ? 90 : 21;
    p.field(rect(x, 0, w, 640), wide ? (k % 4 === 1 ? wall1 : wall2) : wall3);
    if (wide) {
      const mx = x + w / 2, odd = k % 4 === 1;
      for (let y = (odd ? 52 : 110); y < 600; y += 116) {
        if (free(mx, y, 26)) p.field(heart(30).at(mx, y), odd ? pink : gold);
        if (y + 58 < 612 && free(mx, y + 58, 16)) p.field(circle(mx, y + 58, 8.5), odd ? gold : cream);
      }
    }
    x += w; k++;
  }
  p.field(rect(0, 632, 1000, 26), wall3);

  // ---- floor boards
  for (let i = 0; i < 6; i++) {
    const y = 658 + i * 57, off = [-70, -200, -120, -250, -30, -170][i];
    for (let j = 0; j < 6; j++) p.field(rect(off + j * 262, y, 262, 57), (i + j) % 2 ? floor2 : floor1);
  }

  // ---- round rug under the basket: two rings of tiles with a gold band between them
  const RX = 452, RY = 90, RCX = 462, RCY = 902;
  const rug = p.field(ellipse(RCX, RCY, RX, RY), teal);
  const NSEC = 30;
  for (let j = 0; j < NSEC; j++) p.field(wedge(0.76, 1.02, j * TAU / NSEC, (j + 1) * TAU / NSEC).at(RCX, RCY, 0, RX, RY), j % 2 ? teal : mint, { clip: rug });
  p.field(ellipse(RCX, RCY, RX * 0.76, RY * 0.76), gold, { clip: rug });
  for (let j = 0; j < NSEC; j++) p.field(wedge(0, 0.69, (j + 0.5) * TAU / NSEC, (j + 1.5) * TAU / NSEC).at(RCX, RCY, 0, RX, RY), j % 2 ? mint : teal, { clip: rug });

  // ---- basket, back: far rim and the dark opening
  p.field(backRimPath, rimC);
  p.field(ellipse(CX, 588, 282, 32), wick3);

  // ---- tail tip coming up behind the rim: striped, with a cream tip
  const tail = p.field(tailPath, fur1);
  along(tailPts, 30).forEach(([tx, ty, a], i, all) => {
    if (i === all.length - 1) p.field(circle(tx + 12 * Math.cos(a), ty + 12 * Math.sin(a), 30), cream, { clip: tail });
    else p.field(rect(-15, -40, 30, 80).at(tx, ty, a), i % 2 ? fur2 : fur1, { clip: tail });
  });

  // ---- kitten: body with a scaly bib
  const body = p.field(blob([[CX, 480], [CX + 120, 500], [CX + 172, 570], [CX + 176, 660], [CX - 176, 660], [CX - 172, 570], [CX - 120, 500]]), fur1);
  const bib = p.field(ellipse(CX, 560, 66, 80), fur3, { clip: body });
  for (let i = 5; i >= 0; i--) for (let j = -3; j <= 3; j++) {
    p.field(circle(CX + j * 30 + (i % 2 ? 15 : 0), 528 + i * 17, 16), (i % 2 ? fur3 : cream), { clip: bib });
  }

  // ---- basket, front: strands woven over and under upright stakes
  const edge = [];
  for (const v of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.94]) edge.push([bx(1, v), by(1, v)]);
  for (const u of [0.95, 0.75, 0.5, 0.25, 0.05]) edge.push([bx(u, 1), by(u, 1)]);
  for (const v of [0.94, 0.84, 0.7, 0.55, 0.4, 0.25, 0.12, 0]) edge.push([bx(0, v), by(0, v)]);
  const basket = p.field(blob([[152, 608, 1], [CX, 642], [728, 608, 1], ...edge]), wick1);
  const ROWS = 8, NS = 12, SW = 0.3 / NS;
  for (let i = 0; i < ROWS; i++) {
    const v0 = i / ROWS, v1 = i === ROWS - 1 ? 1.1 : (i + 1) / ROWS;
    for (let j = -2; j <= NS; j++) {
      if ((i + j) % 2 !== 0) continue;
      const u = (j + 0.5) / NS;     // a stake shows here, the strand runs from it to the next but one
      p.field(cell(u - SW / 2, u + SW / 2, v0, v1), wick3, { clip: basket });
      p.field(cell(u + SW / 2, u + 2 / NS - SW / 2, v0, v1), i % 2 ? wick2 : wick1, { clip: basket });
    }
  }

  // ---- rim: a twisted rope
  const rim = p.field(blob([[128, 584], [150, 572], [290, 598], [CX, 607], [590, 598], [730, 572], [752, 584], [748, 612], [730, 622], [590, 648], [CX, 657], [290, 648], [150, 622], [132, 612]]), rimC);
  for (let j = 0; j < 36; j++) {
    const rx = 112 + j * 18.5;
    p.field(poly([[rx + 22, 560], [rx + 40.5, 560], [rx + 18.5, 670], [rx, 670]]), j % 2 ? rimC : wick1, { clip: rim });
  }

  // ---- a little blanket hanging out over the rim
  const hem = [];
  for (let j = 0; j <= 8; j++) hem.push([330 - j * 19, 792 + (j % 2 ? -14 : 8) - j * 1.5]);
  const blanketPts = [[196, 578], [262, 566], [326, 574], [342, 630], [340, 720], ...hem, [166, 720], [170, 630]];
  const blanket = p.field(blob(blanketPts), berry);
  const inner = p.field(blob(blanketPts.map(([qx, qy]) => [qx, qy - 24])), pink, { clip: blanket });
  grid(p, inner, { cell: 38, angle: Math.PI / 4, cols: [pink, cream], inner: 'circle', innerCols: [gold, rose], innerSize: 0.42, mode: 'row' });

  // ---- paws hanging over the rim
  for (const s of [-1, 1]) {
    const px = CX + s * 108;
    const paw = p.field(blob([[px - 27, 530], [px, 520], [px + 27, 530], [px + 30, 630], [px + 38, 660], [px + 24, 684], [px, 690], [px - 24, 684], [px - 38, 660], [px - 30, 630]]), cream);
    p.field(rect(px - 50, 500, 100, 82), fur1, { clip: paw });
    p.field(rect(px - 50, 582, 100, 16), fur2, { clip: paw });
    p.field(rect(px - 50, 598, 100, 16), fur1, { clip: paw });
    p.field(rect(px - 50, 614, 100, 16), fur2, { clip: paw });
    p.ink(line(px - 12, 664, px - 12, 687));
    p.ink(line(px + 12, 664, px + 12, 687));
  }

  // ---- ears
  for (const f of [(q) => q, mir]) {
    const e = p.field(f(earO), fur2);
    p.field(f(earI), pink, { clip: e });
  }

  // ---- head: tabby stripes, lighter cheeks
  const head = p.field(headPath, fur1);
  p.field(ellipse(CX, 512, 150, 62), fur3, { clip: head });
  p.field(leaf(86, 13).at(CX, 236, Math.PI / 2), fur2, { clip: head });
  for (const q of both(leaf(72, 12).at(CX - 46, 240, Math.PI / 2 + 0.22))) p.field(q, fur2, { clip: head });
  for (const q of both(leaf(64, 12).at(CX - 204, 372, -0.12))) p.field(q, fur2, { clip: head });
  for (const q of both(leaf(58, 11).at(CX - 204, 414, 0.1))) p.field(q, fur2, { clip: head });

  // ---- face
  for (const s of [-1, 1]) {
    const ex = CX + s * 84, ey = 398;
    p.field(ellipse(ex, ey, 45, 49), cream);
    p.field(ellipse(ex, ey + 2, 36, 41), green);
    p.field(ellipse(ex, ey + 3, 25, 33), gold);
    p.fixed(ellipse(ex, ey + 3, 13, 31), INK);
    p.fixed(circle(ex - 12, ey - 14, 8.5), '#ffffff');
    p.fixed(circle(ex + 9, ey + 21, 4), '#ffffff');
  }
  const muzzle = p.field(blob([[CX, 452], [CX + 50, 462], [CX + 70, 498], [CX + 40, 532], [CX, 540], [CX - 40, 532], [CX - 70, 498], [CX - 50, 462]]), cream);
  for (const s of [-1, 1]) for (const [dx, dy] of [[30, 478], [45, 486], [55, 498]]) p.fixed(circle(CX + s * dx, dy, 2.4), INK, { clip: muzzle });
  p.field(blob([[CX - 22, 462], [CX + 22, 462], [CX, 486]]), rose);
  p.ink(line(CX, 486, CX, 502));
  p.ink(curve([[CX - 36, 506], [CX - 18, 518], [CX, 502], [CX + 18, 518], [CX + 36, 506]]));
  for (const s of [-1, 1]) for (const dy of [-12, 2, 16]) p.ink(curve([[CX + s * 78, 496 + dy * 0.5], [CX + s * 150, 488 + dy * 1.3], [CX + s * 232, 478 + dy * 2.6]]));

  // ---- balls of wool with a loose thread
  p.field(ribbon([[786, 880], [744, 924], [690, 946], [628, 948], [566, 934], [500, 947], [436, 932], [382, 946], [346, 950], [332, 934], [352, 926]], 10, 16), rose);
  p.field(ribbon([[148, 926], [196, 962], [250, 952], [268, 974]], 10, 18), green);
  wool(p, 858, 815, 102, [rose, pink, berry], 0);
  wool(p, 112, 880, 64, [teal, mint, green], 0.8);
  return p;
}
