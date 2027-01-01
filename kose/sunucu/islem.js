// Sunucu mantığı. rpc(ad, veri) veritabanı işlevini çağırır; Edge Function ve yerel deneme sunucusu aynı kodu kullanır.
import { yeniSehir, oyuncuEkle, uygula, ilerle } from '../src/motor.js';
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const HATA = { oda: 'Böyle bir şehir yok, kodu kontrol et', kilit: 'Çok fazla yanlış PIN. 5 dakika sonra dene', pin: 'Bu isim şehirde var ama PIN yanlış', dolu: 'Şehir dolu, en çok 6 kişi' };
const acik = ({ gizli, ...s }) => s;   // gizli bilgiler (satıcının sınırı, evin gerçek hâli) telefona gitmez
async function degistir(rpc, kod, anahtar, f) {
  for (let d = 0; d < 6; d++) {
    const o = await rpc('kose_getir', { p_kod: kod, p_anahtar: anahtar }); if (!o) return { hata: 'Bu şehre yeniden girmen gerekiyor', yok: true };
    const t = Date.now(), n = ilerle(o.durum, t, rnd), onceki = n ? structuredClone(o.durum) : null; let h = f(o.durum, o.pid, { simdi: t, rnd }), s = o.durum;
    if (h && n) s = onceki; else if ((h || h === false) && !n) return h ? { hata: h } : { surum: o.surum };   // hamle geçersizse yalnız geçen zaman kaydedilir
    if (await rpc('kose_yaz', { p_kod: kod, p_surum: o.surum, p_durum: s })) return { ...(h ? { hata: h } : {}), surum: o.surum + 1, durum: acik(s), simdi: t };
    await new Promise(r => setTimeout(r, 30 + Math.random() * 150));
  }
  return { hata: 'Şehir çok kalabalık, tekrar dene' };
}
export async function islem(b, rpc) {
  const kod = String(b?.kod || '').toUpperCase(), anahtar = String(b?.anahtar || '');
  if (b?.is === 'ac' || b?.is === 'gir') {
    const ad = String(b.ad || '').trim().replace(/\s+/g, ' '), pin = String(b.pin || '');
    if (!/^[A-Za-z0-9ÇĞİÖŞÜçğıöşü ._-]{2,12}$/.test(ad)) return { hata: 'İsim 2-12 harf olsun' }; if (!/^\d{4}$/.test(pin)) return { hata: 'PIN 4 rakam olmalı' };
    let k = kod;
    if (b.is === 'ac') {
      let r; for (let i = 0; i < 4; i++) { k = Array.from({ length: 5 }, () => 'ABCDEFGHKLMNPRSTUVYZ'[Math.floor(rnd() * 20)]).join(''); r = await rpc('kose_ac', { p_kod: k, p_durum: yeniSehir(Date.now(), { rnd }) }); if (r !== 'var') break; }
      if (r !== 'tamam') return { hata: 'Şu an yeni şehir kurulamıyor, biraz sonra dene' };
    } else if (!/^[A-Z]{5}$/.test(k)) return { hata: 'Şehir kodu 5 harf' };
    const g = await rpc('kose_giris', { p_kod: k, p_ad: ad, p_pin: pin }); if (g.hata) return { hata: HATA[g.hata] || 'Girilemedi' };
    const r = await degistir(rpc, k, g.anahtar, (s, pid, c) => s.oy.some(p => p.id === pid) ? false : oyuncuEkle(s, pid, ad, c.simdi)); if (r.hata) return { hata: r.hata };
    return { kod: k, pid: g.pid, anahtar: g.anahtar };
  }
  if (!/^[A-Z]{5}$/.test(kod) || !/^[0-9a-f-]{36}$/.test(anahtar)) return { hata: 'Geçersiz istek' };
  if (b.is === 'tik') return degistir(rpc, kod, anahtar, () => false);
  if (b.is === 'hamle') return degistir(rpc, kod, anahtar, (s, pid, c) => uygula(s, pid, b.h, c));
  return { hata: 'Geçersiz istek' };
}
