// Yayın öncesi tek kişilik deneme: sunucu yerine aynı kurallar telefonun içinde çalışır. ag.js'in yerine geçer (deneme-kur.mjs).
import { islem } from '../sunucu/islem.js'; import { zengin } from './zengin.js';
const gercek = Date.now.bind(Date), A = 'kose_deneme_kayit'; let K = null, fark = 0; Date.now = () => gercek() + fark;
try { K = JSON.parse(localStorage.getItem(A)); fark = K?.fark || 0; } catch { /* kayıt yok */ }
const yaz = () => { try { localStorage.setItem(A, JSON.stringify({ ...K, fark })); } catch { /* kaydedilemese de oynanır */ } };
const rpc = async (ad, v) => { switch (ad) {
  case 'kose_ac': K = { kod: v.p_kod, durum: v.p_durum, surum: 1, kim: [] }; return 'tamam';
  case 'kose_giris': { const pid = 'o' + (K.kim.length + 1), anahtar = crypto.randomUUID(); K.kim.push({ pid, anahtar }); return { pid, anahtar }; }
  case 'kose_getir': { const k = K.kim.find(k => k.anahtar === v.p_anahtar); return k && structuredClone({ pid: k.pid, surum: K.surum, durum: K.durum }); }
  case 'kose_yaz': K.durum = v.p_durum; K.surum++; yaz(); return true; } };
export const gonder = b => islem(b, rpc);
export const oku = async o => { const { gizli, ...d } = K.durum; return { pid: 'o1', surum: K.surum, durum: K.surum !== o.surum ? structuredClone(d) : null, burada: ['o1'], simdi: Date.now() }; };
export async function otomatik(dolu, yeni) {
  if (!K?.kim?.length || yeni) { const r = await gonder({ is: 'ac', ad: 'Sen', pin: '1111' }); for (const ad of ['Arkadaş 1', 'Arkadaş 2']) await gonder({ is: 'gir', kod: r.kod, ad, pin: '1111' }); if (dolu) { zengin(K.durum); K.surum++; } yaz(); }
  return { kod: K.kod, pid: 'o1', anahtar: K.kim[0].anahtar };
}
export const ileri = n => { fark += n; if (K) for (const p of K.durum.oy) p.son = Date.now(); yaz(); };
