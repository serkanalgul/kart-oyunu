// Yerel deneme sunucusu: gerçek SQL'i yerel Postgres'te çalıştırır, sayfayı ve /api'yi sunar. node tapu/test/yerel.mjs [port]
// Gerekli: TAPU_PG bağlantısı (ör. postgres://postgres:x@127.0.0.1:5499/tapu), `npm i pg --no-save`
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { islem } from '../sunucu/islem.js';
const pg = createRequire(process.env.TAPU_MOD || import.meta.url)('pg'), kok = path.resolve(import.meta.dirname, '..');
const db = new pg.Pool({ connectionString: process.env.TAPU_PG, max: 8 });
const rpc = async (ad, v) => { const k = Object.keys(v); return (await db.query(`select public.${ad}(${k.map((x, i) => `${x} => $${i + 1}`)}) as r`, Object.values(v).map(x => x && typeof x === 'object' ? JSON.stringify(x) : x))).rows[0].r; };
const tip = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    let t = ''; for await (const c of q) t += c; let c; try { c = u.pathname === '/api/oku' ? await rpc('tapu_oku', JSON.parse(t)) : await islem(JSON.parse(t), rpc); } catch (e) { console.error(e); c = { hata: 'Sunucu hatası' }; }
    return r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(c));
  }
  const f = path.join(kok, u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
  if (!f.startsWith(kok) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': tip[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
}).listen(+process.argv[2] || 8123, () => console.log('hazır'));
