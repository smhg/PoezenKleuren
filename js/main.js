// Start-up, the gallery, and everything around the sheet: paint box, progress, saving, the notes.
import { PICS } from '../pics/index.js';
import { createSession } from './engine.js';
import * as store from './store.js';
import { t, apply, choose, current } from './i18n.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const gallery = $('gallery'), paint = $('paint'), shelves = $('shelves'), stage = $('stage'), pots = $('pots'), rail = $('rail'), msg = $('msg');

const DEBUG = new URLSearchParams(location.search).has('debug');   // for the desk tests
let sess = null, pic = null, potOf = [], saveT = 0;

const textOn = (hex) => {
  const v = parseInt(hex.slice(1), 16);
  return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) > 165 ? '#2b2a33' : '#fff';
};
const dots = (level) => { const s = el('span', 'lvl'); for (let l = 0; l < 3; l++) s.appendChild(el('i', l <= level ? 'on' : '')); return s; };

// ---------------------------------------------------------------------------------- gallery
function card(p) {
  const s = store.load(p.id), part = s && s.n === p.fields ? s.d / p.fields : 0;
  const b = el('button', 'card');
  const img = el('img');
  img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false;
  img.src = (part > 0 && store.thumb(p.id)) || `img/thumb/${p.id}.webp`;
  b.appendChild(img);
  b.appendChild(el('span', 'name', p[current()] || p.nl));
  b.appendChild(el('span', 'cnt', `${p.colors} ${t('colors')} · ${p.fields} ${t('fields')}`));
  const prog = el('span', 'prog'), bar = el('i');
  bar.style.width = Math.round(part * 100) + '%';
  prog.appendChild(bar); b.appendChild(prog);
  if (part >= 1) b.appendChild(el('span', 'tick', '\u2713'));
  b.onclick = () => { location.hash = '#/' + p.id; };
  return b;
}
function drawGallery() {
  shelves.textContent = '';
  [0, 1, 2].forEach((level) => {
    const list = PICS.filter((p) => p.level === level);
    if (!list.length) return;
    const sec = el('section', 'shelf'), h = el('h2'), row = el('div', 'cards');
    h.appendChild(dots(level)); h.appendChild(document.createTextNode(t('levels')[level]));
    list.forEach((p) => row.appendChild(card(p)));
    sec.append(h, row); shelves.appendChild(sec);
  });
}

// --------------------------------------------------------------------------------- paint box
function showProgress() {
  const part = sess ? sess.done / sess.total : 0;
  $('pct').textContent = Math.floor(part * 100) + '%';
  $('bar').style.width = (part * 100) + '%';
}
function pick(c) {
  if (!sess) return;
  sess.select(c);
  potOf.forEach((b, i) => { if (b) b.classList.toggle('on', i === c); });
  if (c >= 0 && potOf[c]) potOf[c].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function buildPots() {
  pots.textContent = '';
  potOf = [];
  rail.classList.toggle('many', sess.pal.length > 16);
  sess.pal.forEach((hex, c) => {
    if (sess.left[c] <= 0) { potOf[c] = null; return; }
    const b = el('button', 'pot');
    b.style.setProperty('--c', hex); b.style.setProperty('--t', textOn(hex));
    b.appendChild(el('span', 'n', c + 1));
    b.appendChild(el('span', 'left', sess.left[c]));
    b.onclick = () => pick(c);
    pots.appendChild(b); potOf[c] = b;
  });
}
function nextColour(c) {
  const n = sess.pal.length;
  for (let d = 1; d <= n; d++) if (sess.left[(c + d) % n] > 0) return (c + d) % n;
  return -1;
}
function onFill(c, left, done, total) {
  const b = potOf[c];
  if (b) b.lastChild.textContent = left;
  showProgress();
  if (left === 0) {
    // a colour that is used up leaves the paint box
    if (b) { b.classList.add('gone'); setTimeout(() => b.remove(), 260); potOf[c] = null; }
    pick(nextColour(c));
  }
  clearTimeout(saveT);
  if (done === total) { keep(true); party(); } else saveT = setTimeout(() => keep(false), 700);
}
function onWrong() {
  const b = potOf[sess.sel];
  if (!b) return;
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
}
function keep(withThumb) {
  clearTimeout(saveT);
  if (sess && pic) store.save(pic.id, sess.state(), withThumb ? sess.thumb() : undefined);
}

// ------------------------------------------------------------------------------------- notes
function party() {
  const box = $('confetti');
  box.textContent = '';
  for (let i = 0; i < 44; i++) {
    const c = el('i');
    c.style.left = (Math.random() * 100) + '%';
    c.style.setProperty('--c', sess.pal[i % sess.pal.length]);
    c.style.setProperty('--d', (2.4 + Math.random() * 2.2).toFixed(2) + 's');
    c.style.setProperty('--w', (Math.random() * 1.4).toFixed(2) + 's');
    c.style.setProperty('--x', Math.round(Math.random() * 240 - 120) + 'px');
    c.style.setProperty('--r', Math.round(Math.random() * 900 - 450) + 'deg');
    box.appendChild(c);
  }
  $('party').hidden = false;
}
$('party-look').onclick = () => { $('party').hidden = true; $('confetti').textContent = ''; };
$('party-other').onclick = () => { location.hash = ''; };
$('again').onclick = () => { if (sess && sess.done) $('ask').hidden = false; };
$('ask-no').onclick = () => { $('ask').hidden = true; };
$('ask-yes').onclick = () => {
  $('ask').hidden = true;
  if (!sess) return;
  sess.reset();
  keep(false);
  buildPots(); showProgress(); pick(0);
};
$('back').onclick = () => { location.hash = ''; };
$('fit').onclick = () => sess && sess.fit();
$('hint').onclick = () => sess && sess.hint();

// ----------------------------------------------------------------------------------- screens
function say(text) { msg.textContent = text; msg.hidden = !text; }
function closePic() {
  if (sess) { keep(true); sess.destroy(); sess = null; }
  pic = null; potOf = []; pots.textContent = '';
  $('party').hidden = true; $('ask').hidden = true; $('confetti').textContent = '';
  say('');
}
async function openPic(p) {
  closePic();
  pic = p;
  gallery.classList.remove('on'); paint.classList.add('on');
  showProgress();
  say(t('wait'));
  let data;
  try { data = (await import(`../pics/${p.id}.js`)).default; } catch (e) { say(t('fail')); return; }
  if (pic !== p) return;
  say('');
  sess = createSession(stage, data, store.load(p.id), { fill: onFill, wrong: onWrong });
  buildPots(); showProgress();
  pick(sess.left.findIndex((n) => n > 0));
}
function route() {
  const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  // the test sheet "proef" is not in the gallery, but the desk tests may open it
  const p = PICS.find((q) => q.id === id) || (DEBUG && id === 'proef' ? { id, nl: 'Proef', hu: 'Próba', level: 0, fields: 0, colors: 0 } : null);
  if (p) { openPic(p); return; }
  closePic();
  paint.classList.remove('on'); gallery.classList.add('on');
  drawGallery();
}

document.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { choose(b.dataset.lang); drawGallery(); }; });
addEventListener('hashchange', route);
addEventListener('pagehide', () => keep(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(true); });
document.addEventListener('gesturestart', (e) => e.preventDefault());   // iPad: no pinch on the page itself
document.addEventListener('contextmenu', (e) => e.preventDefault());

apply();
route();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

// for the desk tests: open with ?debug
if (DEBUG) {
  window.PK = {
    get sess() { return sess; },
    pick,
    /** Colour the next n waiting fields of the chosen colour, as taps would. */
    fill(n = 1) { for (let i = 0; i < n && sess && sess.sel >= 0; i++) sess.fillNext(); },
  };
}
