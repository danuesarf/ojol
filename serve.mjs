// Server kecil buat main di laptop, atau di HP yang satu Wi-Fi. node serve.mjs [folder] [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), process.argv[2] || 'site'), port = +(process.argv[3] || process.env.PORT || 8080);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
createServer(async (req, res) => {
  let file; try { file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))); } catch { res.writeHead(400).end(); return; }
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; } if (file === root || file.endsWith(sep)) file = join(file, 'index.html');
  try { const body = await readFile(file); res.writeHead(200, { 'Content-Type': TYPE[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body); } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Tidak ada'); }
}).listen(port, () => {
  console.log(`Di laptop ini: http://localhost:${port}`); for (const l of Object.values(networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal) console.log(`Dari HP satu Wi-Fi: http://${a.address}:${port}`);
});
