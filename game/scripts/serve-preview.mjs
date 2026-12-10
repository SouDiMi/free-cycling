import http from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';

const args = process.argv.slice(2);
const open = args.includes('--open');
const ports = args.filter(arg => arg !== '--open');
if (ports.length > 1 || ports.some(arg => !/^\d+$/.test(arg) || Number(arg) > 65535)) {
  console.error('Usage: node scripts/serve-preview.mjs [port] [--open]');
  process.exit(1);
}
const port = Number(ports[0] ?? 0);
const host = '127.0.0.1';
const rootPath = resolve(dirname(fileURLToPath(import.meta.url)), '../build/web-desktop');
const inside = (root, path) => {
  const tail = relative(root, path);
  return !isAbsolute(tail) && tail !== '..' && !tail.startsWith('..' + sep);
};
let root;
try {
  root = await realpath(rootPath);
  const home = await realpath(resolve(root, 'index.html'));
  if (!inside(root, home) || !(await stat(home)).isFile()) throw new Error('No index');
} catch {
  console.error('Missing build/web-desktop/index.html. Build the Web Desktop preview first.');
  process.exit(1);
}

const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.json':'application/json', '.map':'application/json', '.wasm':'application/wasm',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.ico':'image/x-icon', '.woff':'font/woff',
  '.woff2':'font/woff2', '.ttf':'font/ttf', '.mp3':'audio/mpeg', '.ogg':'audio/ogg',
};

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET','HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow:'GET, HEAD' }).end();
    return;
  }
  try {
    const requestPath = decodeURIComponent((req.url ?? '').split('?')[0]);
    if (!requestPath.startsWith('/') || requestPath.startsWith('//') ||
      /[\\:\x00-\x1f]/.test(requestPath) ||
      requestPath.split('/').some(part => part === '..' || part === '.')) {
      res.writeHead(400).end();
      return;
    }
    const path = resolve(root, '.' + (requestPath === '/' ? '/index.html' : requestPath));
    if (!inside(root, path)) { res.writeHead(403).end(); return; }
    const canonical = await realpath(path);
    if (!inside(root, canonical)) { res.writeHead(403).end(); return; }
    const file = await stat(canonical);
    if (!file.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, {
      'Content-Type': mime[extname(canonical).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': file.size,
    });
    if (req.method === 'HEAD') res.end();
    else await pipeline(createReadStream(canonical), res);
  } catch (err) {
    if (!res.headersSent && !res.destroyed) res.writeHead(err instanceof URIError ? 400 : 404).end();
    else res.destroy();
  }
});

server.on('error', err => { console.error(err.message); process.exitCode = 1; });
server.listen(port, host, () => {
  const url = 'http://' + host + ':' + server.address().port + '/';
  console.log('Preview: ' + url + '\nPress Ctrl+C to stop.');
  if (open && process.platform === 'win32') {
    const browser = spawn('cmd.exe', ['/d', '/c', 'start', '', url], { stdio:'ignore', windowsHide:true });
    browser.on('error', () => console.error('Open the URL above in your browser.'));
    browser.unref();
  }
});
process.on('SIGINT', () => { server.close(); server.closeAllConnections(); });
