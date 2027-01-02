// Máy chủ tĩnh nhỏ cho bài thử trình duyệt: phục vụ gốc repo ở http://127.0.0.1:PORT/
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const GOC = resolve(new URL('../..', import.meta.url).pathname);
const PORT = +(process.env.PORT || 8123);
const LOAI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf',
};

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = normalize(join(GOC, p));
  if (!f.startsWith(GOC)) { res.writeHead(403); return res.end(); }
  let st;
  try { st = statSync(f); if (st.isDirectory()) { f = join(f, 'index.html'); st = statSync(f); } }
  catch { res.writeHead(404); return res.end('404'); }
  const dau = { 'Content-Type': LOAI[extname(f).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (r) {
    const a = r[1] ? +r[1] : 0, b = r[2] ? +r[2] : st.size - 1;
    res.writeHead(206, { ...dau, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 });
    return createReadStream(f, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...dau, 'Content-Length': st.size });
  createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`serve ${GOC} on ${PORT}`));
