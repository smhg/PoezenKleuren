// node dev/index.mjs
// Writes pics/index.js: the list of pictures the gallery shows, in the order below.
// Only pictures that have been baked are listed. (The test sheet "proef" is never listed;
// the desk tests open it directly.)
import { writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORDER = ['poes-zit', 'vlinder', 'paddenstoelen', 'poes-slaapt', 'uil', 'poes-mand', 'boeket', 'poes-maan', 'mandala', 'poezensnoet'];

const list = [];
for (const id of ORDER) {
  const file = join(root, 'pics', id + '.js');
  if (!existsSync(file)) { console.log('not baked yet: ' + id); continue; }
  const d = (await import(pathToFileURL(file).href + '?t=' + Date.now())).default;
  list.push({ id: d.id, nl: d.nl, hu: d.hu, level: d.level, fields: d.fields, colors: d.pal.length });
  console.log(`${d.id}: level ${d.level}, ${d.fields} fields, ${d.pal.length} colours, ${d.S.length} shapes`);
}
writeFileSync(join(root, 'pics/index.js'), '// Written by dev/index.mjs. Do not edit.\nexport const PICS = ' + JSON.stringify(list, null, 1) + ';\n');
console.log(list.length + ' pictures listed');
