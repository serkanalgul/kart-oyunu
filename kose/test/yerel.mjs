// Yerel deneme sunucusu: gerçek SQL'i yerel Postgres'te çalıştırır, sayfayı ve /api'yi sunar. node kose/test/yerel.mjs [port]
// Gerekli: KOSE_PG bağlantısı (ör. postgres://postgres:x@127.0.0.1:5499/kose), `npm i pg --no-save`
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { islem } from '../sunucu/islem.js'; import { zengin } from './zengin.js';
const pg = createRequire(process.env.KOSE_MOD || import.meta.url)('pg'), kok = path.resolve(import.meta.dirname, '..');
const db = new pg.Pool({ connectionString: process.env.KOSE_PG, max: 8 });
const rpc = async (ad, v) => { const k = Object.keys(v); return (await db.query(`select public.${ad}(${k.map((x, i) => `${x} => $${i + 1}`)}) as r`, Object.values(v).map(x => x && typeof x === 'object' ? JSON.stringify(x) : x))).rows[0].r; };
const KOK2 = path.resolve(kok, '..'); const tip = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    let t = ''; for await (const c of q) t += c; let c; if (u.pathname === '/api/zengin') { /* yalnız yerel deneme: şehri dolu göster */ const { kod } = JSON.parse(t), { rows: [o] } = await db.query('select durum from kose.oda where kod=$1', [kod]); zengin(o.durum); await db.query('update kose.oda set durum=$1, surum=surum+1 where kod=$2', [JSON.stringify(o.durum), kod]); return r.end('ok'); } try { c = u.pathname === '/api/oku' ? await rpc('kose_oku', JSON.parse(t)) : await islem(JSON.parse(t), rpc); } catch (e) { console.error(e); c = { hata: 'Sunucu hatası' }; }
    return r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(c));
  }
  const f = path.join(KOK2, u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
  if (!f.startsWith(KOK2) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': tip[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f));
}).listen(+process.argv[2] || 8123, () => console.log('hazır'));
