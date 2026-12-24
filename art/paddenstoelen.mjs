// Paddenstoelen: toadstools in a forest clearing, with a snail and a ladybird, under a big sun.
//   node dev/bake.mjs paddenstoelen
//   sh dev/shot.sh "dev/preview.html?id=paddenstoelen&mode=both" dev/shots/paddenstoelen.png 2000 1000
import { Pic, TAU, rect, blob, circle, ellipse, curve, line, leaf, wedge, ribbon, strip, scales, bands, rays, flower, target, leafPair } from './lib.mjs';

export const meta = { id: 'paddenstoelen', nl: 'Paddenstoelen', hu: 'Gombák', level: 0 };

const DEG = Math.PI / 180;
const DARK = '#2b2a33';

export function draw() {
  const p = new Pic();
  const [sky1, sky2, sky3] = p.cols('#c9e6f5', '#8fc7e8', '#5aa3d6');
  const [gold, orange, red, wine] = p.cols('#f6cf45', '#f28c3a', '#e04a3f', '#b8303f');
  const [pink, purple] = p.cols('#f5a3b5', '#8a5aa8');
  const [cream, tan, brown] = p.cols('#fbe9c8', '#e9c48d', '#a86b3c');
  const [lime, green, forest, teal] = p.cols('#b5dc6a', '#5cb85a', '#2f8f58', '#2aa6a0');

  // ---- sky: rings of big pieces round the sun
  const bg = p.field(rect(0, 0, 1000, 1000), sky2);
  const SX = 800, SY = 150;
  const skyR = [128, 270, 410, 550, 690, 830, 990], skyN = [6, 9, 12, 14, 16, 18], skyCols = [sky2, sky3, sky1];
  for (let k = skyN.length - 1; k >= 0; k--) {
    const n = skyN[k], a0 = -Math.PI / 2 - TAU / n / 2;
    for (let j = 0; j < n; j++) p.field(wedge(skyR[k], skyR[k + 1], a0 + j * TAU / n, a0 + (j + 1) * TAU / n).at(SX, SY), skyCols[(k + j) % 3]);
  }
  p.field(circle(SX, SY, 128), cream);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    p.field(leaf(58, 30, 0.35).at(SX + 64 * Math.cos(a), SY + 64 * Math.sin(a), a), i % 2 ? gold : orange);
  }
  target(p, SX, SY, 66, { cols: [gold, orange, gold] });

  // ---- left hill: curved fields
  const HL = [260, 880, 520, 370];
  const hillL = p.field(ellipse(...HL), teal);
  const stemBLine = [[150, 850], [160, 650], [184, 480], [190, 390]];
  const angB = (rm) => {       // where stem B crosses the ring of radius rm (so a field boundary can hide behind it)
    let best = -110 * DEG, err = 0.06;
    for (let s = 0; s < 3; s++) for (let t = 0; t <= 1; t += 0.02) {
      const x = stemBLine[s][0] + (stemBLine[s + 1][0] - stemBLine[s][0]) * t, y = stemBLine[s][1] + (stemBLine[s + 1][1] - stemBLine[s][1]) * t;
      const ux = (x - HL[0]) / HL[2], uy = (y - HL[1]) / HL[3], e = Math.abs(Math.hypot(ux, uy) - rm);
      if (e < err) { err = e; best = Math.atan2(uy, ux); }
    }
    return best;
  };
  const hillRad = [1.01, 0.84, 0.68, 0.52, 0.36, 0.2], hillCols = [teal, forest, green];
  for (let k = 0; k < hillRad.length - 1; k++) {
    const rm = (hillRad[k] + hillRad[k + 1]) / 2, aB = angB(rm), ux = (490 - HL[0]) / HL[2];
    const aA = rm > ux + 0.03 ? -Math.acos(ux / rm) : aB + 66 * DEG;
    const cuts = [-Math.PI, aB - 46 * DEG, aB - 23 * DEG, aB, aB + (aA - aB) / 3, aB + (aA - aB) * 2 / 3, aA, aA + 24 * DEG, 0];
    for (let j = 0; j < cuts.length - 1; j++) p.field(wedge(hillRad[k + 1], hillRad[k], cuts[j], cuts[j + 1]).at(HL[0], HL[1], 0, HL[2], HL[3]), hillCols[(k + j) % 3], { clip: hillL });
  }
  // ---- right hill: scales
  const hillR = p.field(ellipse(800, 950, 480, 370), forest);
  scales(p, hillR, { r: 46, cols: [forest, lime, green], angle: -0.12 });

  // ---- ground: rows of long pieces
  const ground = p.field(strip([[-20, 800], [150, 790], [350, 806], [560, 792], [780, 808], [1020, 794]], [[-20, 1020], [1020, 1020]]), green);
  const rowY = [770, 866, 936, 1012];
  const wavy = (y, x0, x1, ph) => { const o = []; for (let i = 0; i <= 5; i++) { const x = x0 + (x1 - x0) * i / 5; o.push([x, y + 7 * Math.sin(x / 230 * TAU + ph)]); } return o; };
  for (let r = 0; r < 3; r++) {
    for (let k = 0, x = -30 - (r % 2 ? 110 : 0); x < 1010; k++, x += 215) {
      p.field(strip(wavy(rowY[r], x, x + 215, r), wavy(rowY[r + 1], x, x + 215, r + 1)), (r + k) % 2 ? lime : green, { clip: ground });
    }
  }

  // ---- daisies behind the toadstools
  const daisy = (x, y, base, cols, rot) => {
    p.field(ribbon([[x + 6, base], [x - 4, (y + base) / 2], [x, y]], 9), forest);
    flower(p, x, y, 30, { n: 6, cols, mid: gold, rot, midR: 0.34 });
  };
  daisy(372, 716, 812, [pink, cream], 0.2);
  daisy(60, 706, 806, [purple, pink], 0.5);
  daisy(948, 742, 808, [pink, purple], 0);

  // ---- B: tall bell cap, left
  const gillB = p.field(ellipse(190, 402, 114, 40), tan);
  rays(p, gillB, { n: 30, cx: 190, cy: 366, cols: [tan, cream] });
  const stemB = p.field(blob([[170, 388], [210, 388], [212, 480], [192, 650], [182, 800], [174, 842], [150, 856], [126, 842], [122, 800], [130, 650], [156, 480]]), cream);
  bands(p, stemB, { w: 42, cols: [tan, cream, brown], angle: 0.5 });
  const capB = p.field(blob([[188, 148], [232, 200], [264, 280], [292, 356], [306, 400, 1], [250, 410], [190, 414], [130, 412], [72, 406, 1], [90, 356], [118, 280], [148, 200]]), purple);
  for (let k = 6; k >= 1; k--) p.field(circle(188, 118, k * 50), k % 2 ? purple : pink, { clip: capB });
  for (const [r, degs] of [[75, [0]], [175, [-16, 0, 16]], [273, [-17, -6, 6, 17]]]) {
    for (const d of degs) p.field(circle(188 + r * Math.sin(d * DEG), 118 + r * Math.cos(d * DEG), 9.5), gold, { clip: capB });
  }

  // ---- A: big fly agaric
  const gillA = p.field(ellipse(490, 478, 212, 62), tan);
  rays(p, gillA, { n: 40, cx: 490, cy: 400, a0: Math.PI / 2 - TAU / 80, cols: [tan, cream] });
  const stemA = p.field(blob([[452, 460], [528, 460], [536, 560], [548, 700], [560, 800], [540, 840], [490, 848], [440, 840], [420, 800], [432, 700], [444, 560]]), cream);
  bands(p, stemA, { w: [38, 24], cols: [cream, tan], wave: 6, wlen: 90 });
  const skirt = p.field(blob([[430, 568, 1], [550, 568, 1], [562, 620], [530, 604], [516, 626], [490, 608], [464, 626], [450, 604], [418, 620]]), cream);
  p.field(rect(400, 560, 180, 30), tan, { clip: skirt });
  const capA = p.field(blob([[270, 472, 1], [284, 372], [352, 282], [490, 232], [628, 282], [696, 372], [710, 472, 1], [600, 488], [490, 493], [380, 488]]), red);
  rays(p, capA, { n: 26, cx: 490, cy: 140, a0: Math.PI / 2 - TAU / 52, cols: [red, wine] });
  for (const [x, y, r] of [[490, 306, 30], [392, 334, 22], [590, 338, 24], [332, 414, 20], [440, 404, 27], [548, 420, 22], [642, 424, 19], [300, 462, 15], [476, 250, 13], [668, 470, 14]]) p.field(circle(x, y, r), cream, { clip: capA });

  // ---- C: chubby bun, right
  const gillC = p.field(ellipse(805, 615, 160, 56), tan);
  rays(p, gillC, { n: 34, cx: 805, cy: 556, a0: Math.PI / 2 - TAU / 68, cols: [tan, cream] });
  const stemC = p.field(blob([[762, 600], [848, 600], [872, 700], [882, 800], [852, 844], [805, 852], [758, 844], [728, 800], [738, 700]]), cream);
  const edgeC = (f) => [[762, 580], [762, 600], [738, 700], [728, 800], [758, 844], [770, 870]].map(([x, y]) => [x + (805 - x) * 2 * f, y]);   // f = 0 left edge, 1 right edge
  for (let i = 0; i < 5; i++) p.field(strip(edgeC(i / 5 - (i === 0 ? 0.1 : 0)), edgeC((i + 1) / 5 + (i === 4 ? 0.1 : 0))), i % 2 ? tan : cream, { clip: stemC });
  const capC = p.field(blob([[640, 612, 1], [654, 560], [702, 516], [805, 496], [908, 516], [956, 560], [970, 612, 1], [890, 630], [805, 636], [720, 630]]), orange);
  p.field(strip([[620, 584], [720, 603], [805, 609], [890, 603], [990, 584]], [[620, 660], [990, 660]]), brown, { clip: capC });
  target(p, 805, 546, 34, { cols: [cream, gold], clip: capC });
  target(p, 720, 564, 26, { cols: [cream, gold], clip: capC });
  target(p, 890, 564, 26, { cols: [cream, gold], clip: capC });

  // ---- D and E: babies
  p.field(blob([[622, 760], [658, 760], [666, 830], [640, 844], [614, 830]]), cream);
  const capD = p.field(blob([[578, 764, 1], [588, 722], [640, 694], [692, 722], [702, 764, 1], [640, 776]]), teal);
  for (const [x, y, r] of [[640, 722, 12], [606, 750, 10], [674, 750, 10]]) p.field(circle(x, y, r), pink, { clip: capD });
  p.field(blob([[282, 790], [310, 790], [316, 840], [296, 850], [276, 840]]), cream);
  const capE = p.field(blob([[250, 794, 1], [258, 762], [296, 740], [334, 762], [342, 794, 1], [296, 804]]), red);
  for (const [x, y, r] of [[296, 764, 10], [270, 786, 8], [322, 786, 8]]) p.field(circle(x, y, r), cream, { clip: capE });

  // ---- grass in front of the stems
  // blades = [[dx, tilt, length], ...]: they stand left and right of a stem, not across it
  const tuft = (x, y, blades) => blades.forEach(([dx, t, len], i) => p.field(leaf(len, 20, 0.4).at(x + dx, y, -Math.PI / 2 + t), i % 2 ? teal : forest));
  tuft(150, 876, [[-52, -0.55, 60], [-34, -0.15, 82], [34, 0.15, 78], [52, 0.6, 58]]);
  tuft(490, 872, [[-104, -0.6, 56], [-84, -0.2, 80], [-64, 0.1, 56], [66, -0.1, 60], [86, 0.2, 84], [106, 0.65, 56]]);
  tuft(805, 876, [[-104, -0.6, 54], [-86, -0.15, 78], [88, 0.15, 74], [106, 0.6, 56]]);
  tuft(640, 866, [[-40, -0.4, 50], [-26, 0.05, 34]]);
  tuft(296, 866, [[-34, -0.45, 46], [32, 0.4, 50]]);
  tuft(30, 884, [[-8, -0.2, 70], [12, 0.35, 56]]);
  tuft(968, 884, [[-12, -0.4, 56], [8, 0.1, 72]]);
  // pebbles
  for (const [x, y, rx, ry, c] of [[536, 912, 22, 14, brown], [566, 930, 14, 10, tan], [914, 930, 22, 14, brown], [944, 948, 13, 9, tan], [262, 916, 17, 11, brown], [470, 984, 20, 12, brown]]) p.field(ellipse(x, y, rx, ry, 0.1), c);

  // ---- fallen leaves and a ladybird
  leafPair(p, 336, 968, 120, 44, -0.35, { cols: [orange, gold] });
  p.ink(line(336, 968, 336 + 120 * Math.cos(-0.35), 968 + 120 * Math.sin(-0.35)));
  leafPair(p, 60, 972, 170, 64, -0.3, { cols: [forest, teal] });
  const LX = 150, LY = 934, LA = -0.5;
  const lady = (path) => path.at(LX, LY, LA);     // drawn around 0, 0 with the head to the right
  for (const s of [-1, 1]) {
    for (const k of [-1, 0, 1]) p.ink(lady(line(k * 12, 0, k * 19, s * 37)), { w: 2 });
    p.ink(lady(curve([[30, s * 6], [42, s * 10], [48, s * 18]])), { w: 2 });
  }
  p.fixed(lady(circle(24, 0, 14)), DARK);
  p.field(wedge(0, 27, LA, LA + Math.PI).at(LX, LY), red);
  p.field(wedge(0, 27, LA + Math.PI, LA + TAU).at(LX, LY), red);
  for (const [dx, dy] of [[-4, -13], [-14, 4], [8, 12], [-6, 16], [-18, -10]]) p.fixed(circle(LX + dx, LY + dy, 4.5), DARK);

  // ---- snail
  p.ink(line(836, 862, 824, 822), { w: 2.5 });
  p.ink(line(856, 862, 868, 824), { w: 2.5 });
  p.fixed(circle(824, 820, 6), DARK);
  p.fixed(circle(868, 822, 6), DARK);
  p.field(blob([[578, 968, 1], [650, 948], [740, 944], [792, 940], [814, 904], [822, 868], [846, 854], [868, 872], [868, 916], [852, 956], [820, 972], [700, 976]]), tan);
  p.ink(curve([[838, 896], [848, 904], [860, 898]]));
  p.fixed(circle(842, 880, 3), DARK);
  p.fixed(circle(858, 880, 3), DARK);
  const shell = p.field(circle(700, 896, 58), purple);
  for (let j = 0; j < 9; j++) p.field(wedge(38, 60, j * TAU / 9, (j + 1) * TAU / 9).at(700, 896), j % 2 ? pink : purple, { clip: shell });
  for (let j = 0; j < 5; j++) p.field(wedge(18, 38, (j + 0.5) * TAU / 5, (j + 1.5) * TAU / 5).at(700, 896), j % 2 ? gold : orange, { clip: shell });
  p.field(circle(700, 896, 18), wine, { clip: shell });
  return p;
}
