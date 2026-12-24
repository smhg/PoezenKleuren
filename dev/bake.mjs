// node dev/bake.mjs <id> [<id> ...]
// Turns art/<id>.mjs (a picture written with art/lib.mjs) into pics/<id>.js, the data the game loads.
//
// What baking works out:
//  - which part of every shape is still visible once the later shapes are painted over it
//  - where the numbers go: one in every visible piece of a field, a few more in long winding fields
//  - shapes that are completely hidden are dropped; fields that are too small to tap are coloured in already
//  - the outline of a part is drawn again after its pattern, so patterns do not eat the silhouette line
// It prints a report; read it, it tells you when a picture is too easy, too fiddly or wastes colours.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RES = 3, N = 1000 * RES;          // the sheet is checked on a 3000 x 3000 grid
const LW = 1.5;                         // line width in sheet units (the game draws the same)
const R_MIN = 2.2;                      // smallest field: a circle of this radius must fit in it
const FS_MAX = 14;                      // largest number
const EXTRA_DIST = 130, EXTRA_R = 4.5;  // more numbers in big fields: this far apart, where this much room

function scan(polys, emit) {
  const edges = [];
  let ymin = Infinity, ymax = -Infinity;
  for (const p of polys) {
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      let x0 = a[0] * RES, y0 = a[1] * RES, x1 = b[0] * RES, y1 = b[1] * RES;
      if (y0 === y1) continue;
      const dir = y1 > y0 ? 1 : -1;
      if (dir < 0) { [x0, y0, x1, y1] = [x1, y1, x0, y0]; }
      edges.push([y0, y1, x0, (x1 - x0) / (y1 - y0), dir]);
      if (y0 < ymin) ymin = y0;
      if (y1 > ymax) ymax = y1;
    }
  }
  if (!edges.length) return;
  const r0 = Math.max(0, Math.ceil(ymin - 0.5)), r1 = Math.min(N - 1, Math.ceil(ymax - 0.5) - 1);
  if (r1 < r0) return;
  const rows = Array.from({ length: r1 - r0 + 1 }, () => []);
  for (const [y0, y1, x0, k, dir] of edges) {
    const a = Math.max(r0, Math.ceil(y0 - 0.5)), b = Math.min(r1, Math.ceil(y1 - 0.5) - 1);
    for (let r = a; r <= b; r++) rows[r - r0].push([x0 + (r + 0.5 - y0) * k, dir]);
  }
  rows.forEach((row, i) => {
    row.sort((p, q) => p[0] - q[0]);
    let w = 0, xs = 0;
    for (const [x, dir] of row) {
      if (w === 0) xs = x;
      w += dir;
      if (w === 0) { const a = Math.max(0, Math.ceil(xs - 0.5)), b = Math.min(N - 1, Math.ceil(x - 0.5) - 1); if (b >= a) emit(r0 + i, a, b); }
    }
  });
}

async function bake(name) {
  const mod = await import(pathToFileURL(join(root, 'art', name + '.mjs')).href + '?t=' + Date.now());
  const meta = mod.meta, pic = mod.draw();
  if (!meta || !meta.id || !meta.nl || !meta.hu) throw new Error('art file must export meta = { id, nl, hu, level }');
  const items = pic.items, n = items.length;
  const chain = (i) => { const out = []; for (let p = items[i].clip; p >= 0; p = items[p].clip) out.push(p); return out; };

  // 1. paint shape numbers onto the grid
  const id = new Int32Array(N * N).fill(-1);
  const masks = new Map();
  const maskOf = (p) => {
    if (masks.has(p)) return masks.get(p);
    const m = new Uint8Array(N * N), up = items[p].clip >= 0 ? maskOf(items[p].clip) : null;
    scan(items[p].path.flat(0.4), (r, a, b) => { const o = r * N; for (let x = a; x <= b; x++) if (!up || up[o + x]) m[o + x] = 1; });
    if (masks.size > 3) masks.delete(masks.keys().next().value);
    masks.set(p, m);
    return m;
  };
  items.forEach((it, i) => {
    if (it.k === 'i') return;
    const m = it.clip >= 0 ? maskOf(it.clip) : null;
    scan(it.path.flat(0.4), (r, a, b) => { const o = r * N; for (let x = a; x <= b; x++) if (!m || m[o + x]) id[o + x] = i; });
  });
  masks.clear();

  // 2. distance of every grid cell to the nearest edge of its shape (3 across, 4 diagonal).
  //    Drawn lines (whiskers, a mouth) count as edges too, so numbers keep clear of them.
  const inked = new Uint8Array(N * N);
  items.forEach((it) => {
    if (it.k !== 'i') return;
    for (const p of it.path.pts(0.15)) for (const [px, py] of p) {
      const x = Math.floor(px * RES), y = Math.floor(py * RES);
      if (x >= 0 && y >= 0 && x < N && y < N) inked[y * N + x] = 1;
    }
  });
  const dist = new Uint16Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = y * N + x, v = id[o];
    const edge = inked[o] || x === 0 || y === 0 || x === N - 1 || y === N - 1 || id[o - 1] !== v || id[o + 1] !== v || id[o - N] !== v || id[o + N] !== v;
    dist[o] = edge ? 2 : 60000;
  }
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const o = y * N + x; let d = dist[o];
    if (d > 2) { d = Math.min(d, dist[o - 1] + 3, dist[o - N] + 3, dist[o - N - 1] + 4, dist[o - N + 1] + 4); dist[o] = d; }
  }
  for (let y = N - 2; y > 0; y--) for (let x = N - 2; x > 0; x--) {
    const o = y * N + x; let d = dist[o];
    if (d > 2) { d = Math.min(d, dist[o + 1] + 3, dist[o + N] + 3, dist[o + N + 1] + 4, dist[o + N - 1] + 4); dist[o] = d; }
  }
  const toR = (d) => d / 3 / RES;

  // 3. visible pieces of every shape
  const comp = new Int32Array(N * N).fill(-1), stack = new Int32Array(N * N), pieces = [];
  for (let s = 0; s < N * N; s++) {
    if (id[s] < 0 || comp[s] >= 0) continue;
    const v = id[s], c = pieces.length, pc = { item: v, area: 0, d: 0, at: s, x0: N, y0: N, x1: 0, y1: 0 };
    let top = 0;
    stack[top++] = s; comp[s] = c;
    while (top) {
      const o = stack[--top], x = o % N, y = (o - x) / N;
      pc.area++;
      if (dist[o] > pc.d) { pc.d = dist[o]; pc.at = o; }
      if (x < pc.x0) pc.x0 = x; if (x > pc.x1) pc.x1 = x; if (y < pc.y0) pc.y0 = y; if (y > pc.y1) pc.y1 = y;
      if (x > 0 && id[o - 1] === v && comp[o - 1] < 0) { comp[o - 1] = c; stack[top++] = o - 1; }
      if (x < N - 1 && id[o + 1] === v && comp[o + 1] < 0) { comp[o + 1] = c; stack[top++] = o + 1; }
      if (y > 0 && id[o - N] === v && comp[o - N] < 0) { comp[o - N] = c; stack[top++] = o - N; }
      if (y < N - 1 && id[o + N] === v && comp[o + N] < 0) { comp[o + N] = c; stack[top++] = o + N; }
    }
    pieces.push(pc);
  }
  const byItem = items.map(() => []);
  pieces.forEach((pc, c) => { pc.c = c; byItem[pc.item].push(pc); });

  // 4. decide what every shape becomes
  const isParent = new Uint8Array(n);
  items.forEach((it) => { if (it.clip >= 0) isParent[it.clip] = 1; });
  let hidden = 0, tiny = 0;
  items.forEach((it, i) => {
    if (it.k === 'i') { it.out = 'ink'; return; }
    const best = byItem[i].reduce((m, pc) => Math.max(m, toR(pc.d)), 0);
    if (!byItem[i].length) { it.out = isParent[i] ? 'clip' : 'drop'; hidden++; return; }
    if (it.k === 'x') { it.out = 'fixed'; return; }
    if (best < R_MIN) { it.out = 'tiny'; it.hex = pic.pal[it.c]; tiny++; return; }
    it.out = 'field';
  });
  // A sliver too small to be a field takes its colour together with the field it touches most
  // (so the empty sheet shows no coloured specks). With no field beside it, it is coloured in from the start.
  const isTiny = new Uint8Array(n), touch = new Map();
  items.forEach((it, i) => { if (it.out === 'tiny') { isTiny[i] = 1; touch.set(i, new Map()); } });
  if (tiny) {
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const o = y * N + x, v = id[o];
      if (v < 0 || !isTiny[v]) continue;
      const t = touch.get(v);
      for (const u of [id[o - 1], id[o + 1], id[o - N], id[o + N]]) if (u !== v && u >= 0) t.set(u, (t.get(u) || 0) + 1);
    }
  }
  let alone = 0;
  items.forEach((it, i) => {
    if (it.out !== 'tiny') return;
    const best = [...touch.get(i)].filter(([u]) => items[u].out === 'field').sort((a, b) => b[1] - a[1])[0];
    it.out = 'fixed';
    if (best) it.master = best[0]; else alone++;
  });

  // 5. numbers
  const labels = [];
  let split = 0;
  const fsFor = (r, c) => Math.round(Math.min(FS_MAX, (r - LW / 2) * (c + 1 >= 10 ? 1.3 : 1.7)) * 2) / 2;
  items.forEach((it, i) => {
    if (it.out !== 'field') return;
    const good = byItem[i].filter((pc) => toR(pc.d) >= R_MIN);
    if (good.length > 1) split++;
    for (const pc of good) {
      const mine = [[(pc.at % N + 0.5) / RES, (Math.floor(pc.at / N) + 0.5) / RES, toR(pc.d)]];
      if (Math.hypot(pc.x1 - pc.x0, pc.y1 - pc.y0) / RES > EXTRA_DIST) {
        const cand = [];
        for (let y = pc.y0; y <= pc.y1; y += 6) for (let x = pc.x0; x <= pc.x1; x += 6) {
          const o = y * N + x;
          if (comp[o] === pc.c && toR(dist[o]) >= EXTRA_R) cand.push(o);
        }
        cand.sort((a, b) => dist[b] - dist[a]);
        for (const o of cand) {
          if (mine.length >= 14) break;
          const x = (o % N + 0.5) / RES, y = (Math.floor(o / N) + 0.5) / RES;
          if (mine.every(([mx, my]) => Math.hypot(x - mx, y - my) >= EXTRA_DIST)) mine.push([x, y, toR(dist[o])]);
        }
      }
      for (const [x, y, r] of mine) labels.push({ item: i, x, y, r });
    }
  });

  // 6. new order: drop hidden shapes, draw each part's outline again after the last shape clipped to it
  const lastChild = new Map();
  items.forEach((it, i) => { if (it.out !== 'drop') for (const p of chain(i)) lastChild.set(p, i); });
  const order = [], newIndex = new Int32Array(n).fill(-1);
  items.forEach((it, i) => {
    if (it.out === 'drop') return;
    newIndex[i] = order.length;
    order.push({ it, i });
    const closing = [...lastChild].filter(([, last]) => last === i).map(([p]) => p).sort((a, b) => b - a);
    for (const p of closing) order.push({ outline: p });
  });

  // 7. paint box: only colours that still have fields, numbered in the order the picture named them
  const used = new Array(pic.pal.length).fill(0);
  items.forEach((it) => { if (it.out === 'field') used[it.c]++; });
  const palMap = [], pal = [];
  used.forEach((u, c) => { if (u) { palMap[c] = pal.length; pal.push(pic.pal[c]); } });
  for (const l of labels) l.fs = fsFor(l.r, palMap[items[l.item].c]);

  const S = order.map((e) => {
    if (e.outline !== undefined) {
      const o = { o: newIndex[e.outline] };
      if (items[e.outline].clip >= 0) o.p = newIndex[items[e.outline].clip];
      return o;
    }
    const { it } = e, bb = it.path.bbox();
    const o = { d: it.path.d(), b: [Math.floor(bb[0] - LW), Math.floor(bb[1] - LW), Math.ceil(bb[2] + LW), Math.ceil(bb[3] + LW)] };
    if (it.out === 'field') o.c = palMap[it.c];
    else if (it.out === 'fixed') { o.f = it.hex; if (it.master !== undefined) o.m = newIndex[it.master]; }
    else if (it.out === 'ink') { o.k = 2; if (it.w) o.w = it.w; }
    else o.k = 4;
    if (it.clip >= 0) o.p = newIndex[it.clip];
    return o;
  });
  const L = labels.filter((l) => l.fs >= 2).sort((a, b) => a.fs - b.fs)
    .map((l) => [newIndex[l.item], Math.round(l.x * 10) / 10, Math.round(l.y * 10) / 10, l.fs]);
  const fields = S.filter((s) => s.c !== undefined).length;
  const data = { id: meta.id, nl: meta.nl, hu: meta.hu, level: meta.level || 0, fields, lw: LW, pal, S, L };
  mkdirSync(join(root, 'pics'), { recursive: true });
  const text = 'export default ' + JSON.stringify(data) + ';\n';
  writeFileSync(join(root, 'pics', meta.id + '.js'), text);

  // report
  const perCol = pal.map((_, c) => S.filter((s) => s.c === c).length);
  const areaOf = (i) => byItem[i].reduce((a, pc) => a + pc.area, 0) / (N * N) * 100;
  const big = items.map((it, i) => [it.out === 'field' ? areaOf(i) : 0, i]).sort((a, b) => b[0] - a[0])[0];
  const small = labels.filter((l) => l.fs < 4).length;
  console.log(`${meta.id}: ${fields} fields, ${pal.length} colours, ${L.length} numbers, ${(text.length / 1024).toFixed(0)} KB`);
  console.log(`  fields per colour: ${perCol.map((v, c) => `${c + 1}:${v}`).join(' ')}`);
  console.log(`  dropped (hidden) ${hidden}, too small to be a field ${tiny} (${alone} of them coloured in from the start), fields in several pieces ${split}, very small numbers ${small}`);
  console.log(`  largest field covers ${big[0].toFixed(1)}% of the sheet`);
  const warn = [];
  perCol.forEach((v, c) => { if (v < 3) warn.push(`colour ${c + 1} (${pal[c]}) has only ${v} field(s)`); });
  if (big[0] > 12) warn.push('one field covers more than 12% of the sheet: put a pattern on it');
  if (tiny > fields * 0.25) warn.push('many shapes are too small to be fields: use larger motifs');
  if (small > fields * 0.3) warn.push('many fields are very small: the picture will be fiddly');
  warn.forEach((w) => console.log('  WARNING: ' + w));
}

const names = process.argv.slice(2);
if (!names.length) { console.log('usage: node dev/bake.mjs <id> [<id> ...]'); process.exit(1); }
for (const name of names) await bake(name);
