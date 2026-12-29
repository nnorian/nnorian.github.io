// Minimal static file server for e2e fixture builds (astro preview runs one instance per project).
// Usage: node tests/serve-static.ts <dir> <port>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const [dir = 'dist', port = '4331'] = process.argv.slice(2);
const root = path.resolve(dir);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
};

http
  .createServer((req, res) => {
    let url: string;
    try {
      url = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    } catch {
      res.writeHead(400).end('bad request');
      return;
    }
    let file = path.join(root, url);
    if (url.includes('\0') || (file !== root && !file.startsWith(root + path.sep))) {
      res.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      // like GitHub Pages: unknown paths get /404.html with status 404
      const page = path.join(root, '404.html');
      if (fs.existsSync(page)) {
        res.writeHead(404, { 'Content-Type': TYPES['.html'] });
        fs.createReadStream(page).pipe(res);
      } else res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(Number(port), 'localhost', () =>
    console.log(`serving ${root} on http://localhost:${port}/`),
  );
