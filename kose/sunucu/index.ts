// Supabase Edge Function "kose". Kimlik denetimi: odaya girişte verilen gizli anahtar (islem.js).
import { islem } from './sunucu/islem.js';
const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rpc = async (ad: string, veri: unknown) => {
  const r = await fetch(`${url}/rest/v1/rpc/${ad}`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(veri) });
  if (!r.ok) throw new Error(`${ad} ${r.status}`); return r.json();
};
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
Deno.serve(async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response('ok', { headers: cors });
  let c; try { const t = await q.text(); c = t.length > 4000 ? { hata: 'Geçersiz istek' } : await islem(JSON.parse(t), rpc); } catch (e) { console.error(String(e)); c = { hata: 'Sunucuya ulaşılamadı, tekrar dene' }; }
  return new Response(JSON.stringify(c), { headers: { ...cors, 'Content-Type': 'application/json' } });
});
