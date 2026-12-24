// node dev/filelist.mjs
// Writes sw-files.js: the list of every file the game needs offline, and a version made from their contents.
// Run it before publishing. Also reports files that are listed but missing.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
files.push(...readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js')).sort().map((f) => 'js/' + f));
files.push('pics/index.js');
const { PICS } = await import(pathToFileURL(join(root, 'pics/index.js')).href);
for (const p of PICS) files.push(`pics/${p.id}.js`, `img/thumb/${p.id}.webp`);

const hash = createHash('sha1');
let bytes = 0;
const missing = [];
for (const f of files) {
  if (!existsSync(join(root, f))) { missing.push(f); continue; }
  const b = readFileSync(join(root, f));
  bytes += b.length;
  hash.update(f).update(b);
}
const version = hash.digest('hex').slice(0, 10);
writeFileSync(join(root, 'sw-files.js'), `// Written by dev/filelist.mjs. Do not edit.\nself.SW_VERSION = '${version}';\nself.SW_FILES = ${JSON.stringify(files, null, 1)};\n`);
console.log(`${files.length} files (${PICS.length} pictures), ${(bytes / 1048576).toFixed(1)} MB, version ${version}`);
if (missing.length) { console.log('MISSING:\n' + missing.join('\n')); process.exit(1); }
