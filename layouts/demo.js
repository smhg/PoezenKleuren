/* Shared engine for the three layout mockups. Placeholder drawings only (generated patterns). */
(function () {
  'use strict';

  const qs = new URLSearchParams(location.search);
  const LANG = qs.get('lang') === 'hu' ? 'hu' : 'nl';
  const TEXT = {
    nl: { pick: 'Kies een tekening', colors: 'kleuren', sample: 'Voorbeeld', start: 'Kleuren',
          done: 'Klaar! Mooi gedaan!', levels: ['Makkelijk', 'Gemiddeld', 'Moeilijk'] },
    hu: { pick: 'Válassz egy rajzot', colors: 'szín', sample: 'Minta', start: 'Színezés',
          done: 'Kész! Szép munka!', levels: ['Könnyű', 'Közepes', 'Nehéz'] }
  };
  const T = TEXT[LANG];

  const COLORS = [
    '#e8453c', '#f58a1f', '#f7c531', '#8ecf4a', '#2fa866', '#1fb5ad', '#3d8fe0', '#3a55b8',
    '#7b4fc4', '#c85bc0', '#f27aa6', '#8a5a3b', '#f4c9a0', '#5c6670', '#9fd6f2', '#ffe37a',
    '#b5e3b0', '#f5b8c8', '#cdb6ee', '#b0522d', '#2e6e62', '#e06a4f', '#9aa7b5', '#6b3fa0'
  ];

  // Ten placeholder patterns: sectors per ring, number of colours, level (0 easy .. 2 hard).
  const DEFS = [
    { rings: [1, 4, 8], n: 4, level: 0 },
    { rings: [1, 6, 6], n: 5, level: 0 },
    { rings: [1, 6, 12], n: 6, level: 0 },
    { rings: [1, 5, 10, 10], n: 8, level: 1 },
    { rings: [1, 8, 8, 16], n: 9, level: 1 },
    { rings: [1, 6, 12, 12], n: 10, level: 1 },
    { rings: [1, 6, 12, 12, 24], n: 12, level: 1 },
    { rings: [1, 8, 16, 16, 16], n: 14, level: 2 },
    { rings: [1, 7, 14, 14, 28, 28], n: 17, level: 2 },
    { rings: [1, 8, 16, 16, 32, 32], n: 20, level: 2 }
  ];

  const C = 500, R = 480;
  const pt = (r, a) => (C + r * Math.cos(a)).toFixed(1) + ' ' + (C + r * Math.sin(a)).toFixed(1);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const divisors = s => { const o = []; for (let p = 1; p <= s; p++) if (s % p === 0) o.push(p); return o; };

  const cache = [];
  function build(id) {
    if (cache[id]) return cache[id];
    const def = DEFS[id], rings = def.rings, k = rings.length, n = def.n;
    const per = rings.map(s => (s === 1 ? 1 : divisors(s)[1]));
    const total = () => per.reduce((a, b) => a + b, 0) + 1;
    while (total() < n) {
      let best = -1, ratio = 1;
      rings.forEach((s, i) => { if (s / per[i] > ratio) { ratio = s / per[i]; best = i; } });
      if (best < 0) break;
      const dv = divisors(rings[best]);
      per[best] = dv[dv.indexOf(per[best]) + 1];
    }
    const step = [7, 5, 3, 11, 13, 1].find(x => gcd(x, n) === 1);
    const regions = [];
    let slot = 0;
    rings.forEach((s, i) => {
      const r1 = R * i / k, r2 = R * (i + 1) / k;
      const off = (i % 2) * Math.PI / s - Math.PI / 2;
      for (let j = 0; j < s; j++) {
        const c = ((slot + (j % per[i])) * step) % n;
        if (s === 1) {
          regions.push({ c, x: C, y: C, fs: Math.min(60, r2 * 0.7),
            d: `M${C - r2} ${C}a${r2} ${r2} 0 1 0 ${2 * r2} 0a${r2} ${r2} 0 1 0 ${-2 * r2} 0Z` });
          continue;
        }
        const a1 = off + 2 * Math.PI * j / s, a2 = a1 + 2 * Math.PI / s, am = (a1 + a2) / 2;
        const rm = r1 === 0 ? r2 * 0.62 : (r1 + r2) / 2;
        const d = r1 === 0
          ? `M${C} ${C}L${pt(r2, a1)}A${r2} ${r2} 0 0 1 ${pt(r2, a2)}Z`
          : `M${pt(r1, a1)}L${pt(r2, a1)}A${r2} ${r2} 0 0 1 ${pt(r2, a2)}L${pt(r1, a2)}A${r1} ${r1} 0 0 0 ${pt(r1, a1)}Z`;
        const size = Math.min(r2 - r1, (a2 - a1) * rm);
        regions.push({ c, d, x: C + rm * Math.cos(am), y: C + rm * Math.sin(am), fs: Math.min(60, size * 0.42) });
      }
      slot += per[i];
    });
    const cc = (slot * step) % n;
    for (let q = 0; q < 4; q++) {
      const a1 = q * Math.PI / 2, a2 = a1 + Math.PI / 2, am = a1 + Math.PI / 4;
      const cx = C + 500 * Math.sign(Math.cos(am)), cy = C + 500 * Math.sign(Math.sin(am));
      regions.push({ c: cc, x: C + 590 * Math.cos(am), y: C + 590 * Math.sin(am), fs: 40,
        d: `M${pt(R, a1)}A${R} ${R} 0 0 1 ${pt(R, a2)}L${pt(500, a2)}L${cx} ${cy}L${pt(500, a1)}Z` });
    }
    return (cache[id] = { n, regions });
  }

  function thumb(id) {
    const d = build(id);
    return '<svg class="thumb" viewBox="0 0 1000 1000">' +
      d.regions.map(r => `<path d="${r.d}"/>`).join('') + '</svg>';
  }

  function card(id) {
    const def = DEFS[id];
    const b = document.createElement('button');
    b.className = 'card';
    b.innerHTML = thumb(id) +
      `<span class="meta"><span class="name">${T.sample} ${id + 1}</span>` +
      `<span class="lvl">${[0, 1, 2].map(l => `<i class="${l <= def.level ? 'on' : ''}"></i>`).join('')}</span></span>` +
      `<span class="cnt">${def.n} ${T.colors}</span>`;
    b.onclick = () => { location.hash = 'd=' + id; };
    return b;
  }

  const textColor = hex => {
    const v = parseInt(hex.slice(1), 16);
    const l = 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255);
    return l > 165 ? '#2b2a33' : '#fff';
  };

  // ---- one colouring session -------------------------------------------------------------
  const NS = 'http://www.w3.org/2000/svg';
  let cur = null;

  function open(id, opt) {
    const data = build(id), regions = data.regions, n = data.n;
    const stage = opt.stage;
    stage.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'dsvg');
    const g = document.createElementNS(NS, 'g');
    const gp = document.createElementNS(NS, 'g'), gt = document.createElementNS(NS, 'g');
    const paths = [], texts = [], filled = regions.map(() => false);
    const left = new Array(n).fill(0);
    regions.forEach((r, i) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', r.d); p.setAttribute('class', 'r'); p.dataset.i = i;
      gp.appendChild(p); paths.push(p);
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', r.x.toFixed(1)); t.setAttribute('y', r.y.toFixed(1));
      t.setAttribute('font-size', r.fs.toFixed(1)); t.setAttribute('class', 'n');
      t.textContent = r.c + 1;
      gt.appendChild(t); texts.push(t);
      left[r.c]++;
    });
    g.appendChild(gp); g.appendChild(gt); svg.appendChild(g); stage.appendChild(svg);
    const banner = document.createElement('div');
    banner.className = 'done-banner'; banner.textContent = T.done;
    stage.appendChild(banner);

    // palette
    const pal = opt.palette;
    pal.innerHTML = '';
    const sw = [];
    for (let c = 0; c < n; c++) {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.style.setProperty('--c', COLORS[c]);
      b.style.setProperty('--t', textColor(COLORS[c]));
      b.innerHTML = `<span class="num">${c + 1}</span><span class="left">${left[c]}</span>`;
      b.onclick = () => select(c, true);
      pal.appendChild(b); sw.push(b);
    }

    const v = { s: 1, x: 0, y: 0 };
    let W = 0, H = 0, s0 = 1, raf = 0, lastS = -1, sel = -1, doneCount = 0;

    function draw() {
      raf = 0;
      g.setAttribute('transform', `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${v.s.toFixed(4)})`);
      if (v.s !== lastS) {
        lastS = v.s;
        for (let i = 0; i < texts.length; i++) texts[i].style.display = regions[i].fs * v.s < 8 ? 'none' : '';
      }
    }
    function apply() {
      v.s = Math.max(s0 * 0.7, Math.min(s0 * 10, v.s));
      const size = 1000 * v.s, m = Math.min(W, H) * 0.35;
      v.x = Math.max(m - size, Math.min(W - m, v.x));
      v.y = Math.max(m - size, Math.min(H - m, v.y));
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function fit() {
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height;
      const ins = typeof opt.inset === 'function' ? opt.inset(W, H) : (opt.inset || { t: 14, r: 14, b: 14, l: 14 });
      const aw = W - ins.l - ins.r, ah = H - ins.t - ins.b;
      s0 = Math.min(aw, ah) / 1000;
      v.s = s0; v.x = ins.l + (aw - 1000 * s0) / 2; v.y = ins.t + (ah - 1000 * s0) / 2;
      apply();
    }
    function zoomAt(px, py, k) {
      const ns = Math.max(s0 * 0.7, Math.min(s0 * 10, v.s * k));
      k = ns / v.s;
      v.x = px - (px - v.x) * k; v.y = py - (py - v.y) * k; v.s = ns;
    }
    function select(c, byUser) {
      sel = c;
      sw.forEach((b, i) => b.classList.toggle('on', i === c));
      for (let i = 0; i < paths.length; i++) paths[i].classList.toggle('hl', !filled[i] && regions[i].c === c);
      if (c >= 0 && sw[c].scrollIntoView && pal.scrollWidth + pal.scrollHeight > 0) {
        sw[c].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      if (opt.onSelect) opt.onSelect(c, COLORS[c], textColor(COLORS[c] || '#fff'), c >= 0 ? left[c] : 0, !!byUser);
    }
    function fill(i) {
      const r = regions[i];
      filled[i] = true; doneCount++;
      paths[i].style.fill = COLORS[r.c];
      paths[i].classList.remove('hl'); paths[i].classList.add('f');
      texts[i].classList.add('f');
      left[r.c]--;
      sw[r.c].querySelector('.left').textContent = left[r.c];
      if (left[r.c] === 0) {
        // a colour that is used up leaves the palette
        const b = sw[r.c];
        b.classList.add('done');
        setTimeout(() => { b.remove(); if (opt.onPalette) opt.onPalette(); }, 260);
      }
      if (opt.onProgress) opt.onProgress(doneCount, regions.length);
    }
    function tap(i) {
      if (filled[i]) return;
      const r = regions[i];
      if (r.c !== sel) {
        const t = texts[i];
        t.classList.remove('no'); void t.getBBox(); t.classList.add('no');
        return;
      }
      fill(i);
      if (left[r.c] === 0) {
        let nx = -1;
        for (let d = 1; d <= n; d++) if (left[(r.c + d) % n] > 0) { nx = (r.c + d) % n; break; }
        select(nx, false);
        if (nx < 0) banner.classList.add('on');
      } else if (opt.onSelect) {
        opt.onSelect(sel, COLORS[sel], textColor(COLORS[sel]), left[sel], false);
      }
    }

    if (!stage.dataset.bound) {
      stage.dataset.bound = '1';
      stage.addEventListener('pointerdown', onDown);
      stage.addEventListener('wheel', e => {
        if (!cur) return;
        e.preventDefault();
        const r = stage.getBoundingClientRect();
        cur.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0022));
        cur.apply();
      }, { passive: false });
    }

    cur = { stage, svg, v, apply, fit, zoomAt, tap, select, rect: null };
    fit();
    const auto = parseInt(qs.get('auto'), 10);
    if (auto) for (let i = 0; i < regions.length; i++) if ((i * 37) % 100 < auto) fill(i);
    select(left.findIndex(x => x > 0), false);
    if (opt.onProgress) opt.onProgress(doneCount, regions.length);
    return cur;
  }

  // ---- pan, pinch, tap -------------------------------------------------------------------
  const ptrs = new Map();
  let moved = false, multi = false, sx = 0, sy = 0, lastD = 0, lastMx = 0, lastMy = 0;
  function pinchStart() {
    const [a, b] = [...ptrs.values()];
    lastD = Math.hypot(a.x - b.x, a.y - b.y) || 1; lastMx = (a.x + b.x) / 2; lastMy = (a.y + b.y) / 2;
  }
  function onDown(e) {
    if (!cur) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { moved = false; multi = false; sx = e.clientX; sy = e.clientY; cur.rect = cur.stage.getBoundingClientRect(); }
    else if (ptrs.size === 2) { multi = true; pinchStart(); }
  }
  addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p || !cur) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (ptrs.size === 1) {
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return;
      moved = true; p.x = e.clientX; p.y = e.clientY;
      cur.v.x += dx; cur.v.y += dy; cur.apply();
    } else if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cur.zoomAt(mx - cur.rect.left, my - cur.rect.top, d / lastD);
      cur.v.x += mx - lastMx; cur.v.y += my - lastMy;
      lastD = d; lastMx = mx; lastMy = my;
      cur.apply();
    }
  });
  function onUp(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0 && !moved && !multi && e.type === 'pointerup' && cur) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el.classList.contains('r') && cur.svg.contains(el)) cur.tap(+el.dataset.i);
    }
  }
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('resize', () => { if (cur) cur.fit(); });

  // ---- page helpers ----------------------------------------------------------------------
  function pill(which) {
    const el = document.createElement('nav');
    el.className = 'pill';
    const go = (file, lang) => () => { location.href = file + '.html?lang=' + lang + location.hash; return false; };
    [['a', 'A'], ['b', 'B'], ['c', 'C']].forEach(([f, label]) => {
      const a = document.createElement('a');
      a.href = f + '.html'; a.textContent = label; a.className = f === which ? 'on' : '';
      a.onclick = go(f, LANG); el.appendChild(a);
    });
    const sep = document.createElement('span'); sep.className = 'sep'; el.appendChild(sep);
    ['nl', 'hu'].forEach(l => {
      const a = document.createElement('a');
      a.href = '?lang=' + l; a.textContent = l.toUpperCase(); a.className = l === LANG ? 'on' : '';
      a.onclick = go(which, l); el.appendChild(a);
    });
    document.body.appendChild(el);
  }

  function route(h) {
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T[el.dataset.t]; });
    const go = () => {
      const m = /d=(\d+)/.exec(location.hash);
      const id = m ? Math.min(+m[1], DEFS.length - 1) : -1;
      document.getElementById('gallery').classList.toggle('on', id < 0);
      document.getElementById('paint').classList.toggle('on', id >= 0);
      if (id >= 0) h.paint(id);
    };
    addEventListener('hashchange', go);
    go();
  }

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M14 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M10 5l7 7-7 7"/></svg>',
    fit: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'
  };
  function icons() {
    document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICON[el.dataset.icon]; });
  }

  window.Demo = { T, LANG, drawings: DEFS, card, thumb, open, pill, route, icons, qs };
})();
