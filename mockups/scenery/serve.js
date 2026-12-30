// Serves the mockup with the game's own animals, which stay in game/src.   node mockups/scenery/serve.js   http://localhost:8141
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = resolve(fileURLToPath(new URL('.', import.meta.url))), GAME = resolve(HERE, '../../game/src'), PORT = +process.env.PORT || 8141;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname), ours = !path.startsWith('/src/'), root = ours ? HERE : GAME;
    const file = normalize(root + sep + (ours ? (path === '/' ? 'index.html' : path) : path.slice(5))); if (!file.startsWith(root + sep)) throw new Error('outside');
    const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(PORT, 'localhost', () => console.log(`The scenery sheet is at http://localhost:${PORT}/`));
