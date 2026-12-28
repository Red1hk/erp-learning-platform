// Minimal static hosting to model a GitHub Pages project subpath and real 404s.
// Do not introduce SPA history fallback: GitHub Pages does not have one.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';

const root = resolve('dist');
const prefix = '/erp-learning-platform/';
const contentTypes = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json', '.wasm':'application/wasm', '.svg':'image/svg+xml',
  '.woff':'font/woff', '.woff2':'font/woff2', '.png':'image/png', '.jpg':'image/jpeg',
  '.webp':'image/webp', '.txt':'text/plain; charset=utf-8', '.zip':'application/zip',
};
const server = createServer(async (req,res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (!path.startsWith(prefix)) {res.writeHead(404);res.end('Not found'); return;}
    let file = resolve(root, path.slice(prefix.length) || 'index.html');
    if (!file.startsWith(root+sep) || !(await stat(file)).isFile()) {res.writeHead(404);res.end('Not found');return;}
    const bytes = await readFile(file);
    res.writeHead(200, {'content-type':contentTypes[extname(file)] || 'application/octet-stream','content-length':bytes.length});
    res.end(req.method==='HEAD' ? undefined : bytes);
  } catch {res.writeHead(404);res.end('Not found');}
});
server.listen(4173,'127.0.0.1',()=>console.log('Production preview at http://127.0.0.1:4173/erp-learning-platform/'));
