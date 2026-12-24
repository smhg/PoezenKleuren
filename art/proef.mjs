// Test sheet, not in the game: a small cat head on a patterned ground, to try the kit and to show how
// a picture file is written. Bake and look:
//   node dev/bake.mjs proef
//   sh dev/shot.sh "dev/preview.html?id=proef&mode=both" dev/shots/proef.png 2000 1000
import { Pic, rect, blob, circle, ellipse, curve, line, leaf, rng, scales, bands, rings, scatter, flower, target, hexes, vine, leafPair, paisley } from './lib.mjs';

export const meta = { id: 'proef', nl: 'Proef', hu: 'Próba', level: 0 };

export function draw() {
  const p = new Pic();
  // paint box: name every colour once, in the order they should appear in the game
  const [sky1, sky2, sky3] = p.cols('#8fc7e8', '#5aa3d6', '#c9e6f5');
  const [fur1, fur2, fur3, cream] = p.cols('#f2a24b', '#e07b2e', '#f7c98b', '#fbe9c8');
  const [pink, rose, green, leafG, teal] = p.cols('#f5a3b5', '#e0607e', '#7cc46a', '#3f9a58', '#2aa6a0');
  const [gold, plum] = p.cols('#f6cf45', '#8a5aa8');

  // ground: the whole sheet, covered with wavy stripes and dots
  const bg = p.field(rect(0, 0, 1000, 1000), sky1);
  bands(p, bg, { w: [46, 30], cols: [sky1, sky3, sky2], wave: 14, wlen: 180, angle: -0.2, dots: { r: 8, cols: [gold, pink], step: 60 } });

  // a round cushion behind the head: rings cut into pieces
  const cushion = p.field(circle(500, 560, 400), teal);
  rings(p, cushion, { step: 50, r0: 150, sectors: (k) => 10 + k * 4, cols: [teal, green, plum, leafG, gold], core: teal });

  // ears first, the head goes over them
  const earPts = [[300, 330], [270, 120, 1], [470, 250]];
  for (const flip of [false, true]) {
    const outer = blob(earPts), inner = blob([[320, 310], [300, 180, 1], [420, 262]]);
    const e = p.field(flip ? outer.flipX() : outer, fur2);
    p.field(flip ? inner.flipX() : inner, pink, { clip: e });
  }

  // head: a field of its own, with flowers strewn over it and scales on the forehead
  const head = p.field(blob([[500, 230], [620, 245], [710, 330], [730, 450], [680, 570], [590, 640], [500, 655], [410, 640], [320, 570], [270, 450], [290, 330], [380, 245]]), fur1);
  const brow = p.field(blob([[500, 235], [585, 250], [600, 330], [500, 390], [400, 330], [415, 250]]), fur3, { clip: head });
  scales(p, brow, { r: 20, cols: [fur3, fur2, cream], inner: [plum] });
  const r = rng(5);
  scatter(p, head, { dist: 74, margin: 30, avoid: [[500, 330, 125], [400, 450, 70], [600, 450, 70], [500, 540, 80]], rnd: r }, (x, y, i) => {
    if (i % 3 === 0) target(p, x, y, 17, { cols: [rose, cream, plum], clip: head });
    else if (i % 3 === 1) flower(p, x, y, 22, { n: 5, cols: [cream, fur3], mid: rose, rot: r.range(0, 6), clip: head });
    else leafPair(p, x - 16, y, 34, 14, r.range(0, 6), { cols: [green, leafG], clip: head });
  });

  // face: eyes are fields with a fixed pupil and shine; nose is a field; mouth and whiskers are ink
  for (const s of [-1, 1]) {
    p.field(ellipse(500 + s * 100, 450, 46, 50), cream);
    p.field(ellipse(500 + s * 100, 452, 36, 42), green);
    p.fixed(ellipse(500 + s * 100, 452, 13, 34), '#2b2a33');
    p.fixed(circle(500 + s * 100 - 12, 434, 8), '#ffffff');
    for (const dy of [-18, 0, 18]) p.ink(line(500 + s * 150, 540 + dy * 0.4, 500 + s * 290, 530 + dy * 1.6));
  }
  const muzzle = p.field(ellipse(500, 548, 74, 52), cream);
  p.field(blob([[474, 508], [526, 508], [500, 538]]), rose);
  p.ink(curve([[500, 538], [500, 560]]));
  p.ink(curve([[452, 566], [476, 582], [500, 560], [524, 582], [548, 566]]));
  for (const s of [-1, 1]) for (const [dx, dy] of [[26, 0], [40, 12], [24, 20]]) p.fixed(circle(500 + s * dx, 556 + dy, 2.6), '#2b2a33', { clip: muzzle });

  // a strip of honeycomb at the bottom and a vine over it
  const floor = p.field(rect(0, 860, 1000, 140), gold);
  hexes(p, floor, { r: 30, cols: [gold, fur3, pink], inner: [plum, teal] });
  vine(p, [[30, 880], [250, 840], [500, 890], [750, 840], [970, 880]], { stem: leafG, leafCols: [green, leafG], split: true, len: 36, lw: 16 });
  paisley(p, 90, 120, 70, 0.6, { cols: [plum, pink, gold] });
  paisley(p, 910, 120, 70, 2.5, { cols: [plum, pink, gold] });
  return p;
}
