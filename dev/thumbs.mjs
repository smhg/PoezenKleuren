// node dev/thumbs.mjs [id ...]
// Makes img/thumb/<id>.webp (the empty sheet, small) for every picture in pics/index.js, or for the ids given.
// Uses the installed google-chrome, headless: the page dev/thumb.html paints the sheet and hands the picture back as text.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIZE = 400;
let ids = process.argv.slice(2);
if (!ids.length) ids = (await import(pathToFileURL(join(root, 'pics/index.js')).href)).PICS.map((p) => p.id);
mkdirSync(join(root, 'img/thumb'), { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'thumbs-'));
for (const id of ids) {
  let m = null;
  for (let attempt = 0; attempt < 3 && !m; attempt++) {     // now and then Chrome hands the page back too early
    const r = spawnSync('google-chrome', ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${profile}`,
      '--virtual-time-budget=5000', '--dump-dom', `file://${join(root, 'dev/thumb.html')}?id=${id}&size=${SIZE}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    m = /data:image\/webp;base64,([A-Za-z0-9+/=]+)/.exec(r.stdout || '');
  }
  if (!m) { console.log(`${id}: FAILED`); continue; }
  const bytes = Buffer.from(m[1], 'base64');
  writeFileSync(join(root, 'img/thumb', id + '.webp'), bytes);
  console.log(`${id}: ${(bytes.length / 1024).toFixed(0)} KB`);
}
