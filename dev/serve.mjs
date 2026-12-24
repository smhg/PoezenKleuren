// node dev/serve.mjs [port]
// A tiny local web server for the game (modules and service workers need http, not file://).
// For the offline test it can also play dead:  /__off  makes every later request fail (503),
// /__on  brings it back, /__quit  stops the server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, resolve, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 8378);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
let off = false;

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/__quit') { res.end('bye'); server.close(); setTimeout(() => process.exit(0), 100); return; }
  if (path === '/__on') { off = false; res.end('on'); return; }
  if (path === '/__off') { off = true; res.end('off'); return; }
  if (off) { res.writeHead(503); res.end('offline'); return; }
  const file = join(root, normalize(path.endsWith('/') ? path + 'index.html' : path));
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
server.listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
