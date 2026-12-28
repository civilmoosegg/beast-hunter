// A tiny local server with no dependencies. Browsers refuse to load JavaScript modules from a
// double-clicked file, so the game has to come from an address.
//   node game/serve.js            serve the game
//   node game/serve.js --open     and open the browser
//   PORT=9000 ROOT=some/folder node game/serve.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { exec } from 'node:child_process';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(process.env.ROOT || fileURLToPath(new URL('.', import.meta.url)));
const PORT = +process.env.PORT || 8123;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT + sep)) throw new Error('outside the root');
    const body = await readFile(file);
    // no caching, so a refresh always shows the latest change
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  }
});

const url = `http://localhost:${PORT}/`;
const open = () => { if (process.argv.includes('--open')) exec(process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`); };
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Port ${PORT} is already in use. If that is the game, it is already running at ${url}`);
  open();
});
// only this computer can reach it
server.listen(PORT, 'localhost', () => { console.log(`Beast hunter is running at ${url}  (Ctrl+C stops it)`); open(); });
