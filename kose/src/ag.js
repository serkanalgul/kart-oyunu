// Sunucu bağlantısı. Yerel adreste deneme sunucusuna gider, gerçek şehirlere dokunmaz.
const yerel = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const URL_ = 'https://uifiniwtnxmsjgtmmmie.supabase.co', KEY = 'sb_publishable_YyjXFLj-B_3cfkTAQrhKKA_reIBi9hw';
async function post(u, b) {
  const a = new AbortController(), z = setTimeout(() => a.abort(), 15000);
  try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(yerel ? {} : { apikey: KEY }) }, body: JSON.stringify(b), signal: a.signal }); if (!r.ok) throw Error(r.status); return await r.json(); }
  finally { clearTimeout(z); }
}
export const gonder = b => post(yerel ? '/api/kose' : URL_ + '/functions/v1/kose', b);
export const oku = o => post(yerel ? '/api/oku' : URL_ + '/rest/v1/rpc/kose_oku', { p_kod: o.kod, p_anahtar: o.anahtar, p_surum: o.surum || 0 });
export const otomatik = null, ileri = null;   // yalnız yayın öncesi denemede dolu (test/deneme-ag.js)
