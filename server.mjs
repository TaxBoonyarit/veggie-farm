// เซิร์ฟเวอร์เล่นในเครื่อง: npm run dev (เพิ่ม HOST=0.0.0.0 เพื่อเปิดจากมือถือในวง Wi-Fi เดียวกัน)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('./dist/', import.meta.url);
const types = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', mjs: 'text/javascript; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', mp3: 'audio/mpeg', webmanifest: 'application/manifest+json' };
const port = Number(process.env.PORT) || 4174, host = process.env.HOST || '127.0.0.1';
http.createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = new URL(path === '/' ? 'index.html' : path.slice(1), root);
    if (!fileURLToPath(file).startsWith(fileURLToPath(root))) throw new Error('Invalid path');
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[file.pathname.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(content);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, host, () => console.log(`Local: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`));
