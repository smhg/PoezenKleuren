// Real-time test driver, using the installed google-chrome over the DevTools protocol.
// No dependencies (Node's built-in fetch + WebSocket).
//
//   node dev/cdp.mjs <script.json> [outdir]
//
// script.json: { "url": "index.html?debug", "size": [1280, 800], "steps": [
//    {"wait": 1500}, {"eval": "PK.fill(20)"}, {"click": [640, 400]}, {"shot": "name.png"},
//    {"until": "PK.sess", "timeout": 60000}, {"clickSel": "#back"}, {"size": [800, 1280]},
//    {"wheel": [640, 400, -600]}, {"drag": [600, 400, 300, 200]}, {"pinch": [500, 400, 2.5]} ] }
// A url without http is opened as a file; file pages can load modules because of a Chrome flag.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const outdir = process.argv[3] || join(root, 'dev/shots');
mkdirSync(outdir, { recursive: true });
const [w, h] = script.size || [1280, 800];
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, `--window-size=${w},${h}`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.length) break; } catch (e) { /* not up yet */ }
  await sleep(200);
}
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Log.entryAdded') logs.push('LOG ' + m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
await send('Log.enable');
const setSize = (sw, sh) => send('Emulation.setDeviceMetricsOverride', { width: sw, height: sh, screenWidth: sw, screenHeight: sh, deviceScaleFactor: script.scale || 1, mobile: false });
await setSize(w, h);
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
const url = script.url.startsWith('http') ? script.url : 'file://' + join(root, script.url);
await send('Page.navigate', { url });
await sleep(1200);

async function evaluate(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) logs.push('EVAL ERROR: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
  return r.result?.result?.value;
}
const centre = (sel) => evaluate(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
const touch = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
for (const st of script.steps) {
  if (st.wait) await sleep(st.wait);
  if (st.size) await setSize(st.size[0], st.size[1]);
  if (st.eval) { const v = await evaluate(st.eval); if (st.log) console.log(st.log, JSON.stringify(v)); }
  if (st.clickSel) {
    const r = await centre(st.clickSel);
    if (!r) logs.push('NOT FOUND: ' + st.clickSel); else st.tap = r;
  }
  if (st.click) {
    const [x, y] = st.click;
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  if (st.tap) { await touch('touchStart', [st.tap]); await sleep(40); await touch('touchEnd', []); }
  if (st.wheel) { const [x, y, dy] = st.wheel; await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }); }
  if (st.drag) {
    const [x0, y0, x1, y1] = st.drag;
    await touch('touchStart', [[x0, y0]]);
    for (let i = 1; i <= 10; i++) { await touch('touchMove', [[x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10]]); await sleep(16); }
    await touch('touchEnd', []);
  }
  if (st.pinch) {
    // two fingers around x, y moving apart (factor > 1) or together
    const [x, y, f] = st.pinch, d0 = 60;
    await touch('touchStart', [[x - d0, y], [x + d0, y]]);
    for (let i = 1; i <= 12; i++) { const d = d0 * (1 + (f - 1) * i / 12); await touch('touchMove', [[x - d, y], [x + d, y]]); await sleep(16); }
    await touch('touchEnd', []);
  }
  if (st.cdp) { const r = await send(st.cdp[0], st.cdp[1] || {}); if (st.log) console.log(st.log, JSON.stringify(r.result)); }
  if (st.until) {
    const t0 = Date.now();
    while (Date.now() - t0 < (st.timeout || 30000)) { if (await evaluate(st.until)) break; await sleep(250); }
    if (!(await evaluate(st.until))) logs.push('TIMEOUT waiting for: ' + st.until);
  }
  if (st.shot) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(outdir, st.shot), Buffer.from(r.result.data, 'base64'));
    console.log('shot', join(outdir, st.shot));
  }
}
if (logs.length) console.log(logs.join('\n'));
ws.close(); chrome.kill();
process.exit(0);
