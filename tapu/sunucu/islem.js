// Sunucu mantığı. rpc(ad, veri) veritabanı işlevini çağırır; Edge Function ve yerel deneme sunucusu aynı kodu kullanır.
import { yeniOyun, oyuncuEkle, uygula, tik } from '../src/motor.js';
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const HATA = { oda: 'Böyle bir oda yok, kodu kontrol et', kilit: 'Çok fazla yanlış PIN. 5 dakika sonra dene', pin: 'Bu isim odada var ama PIN yanlış', dolu: 'Oda dolu, en çok 8 kişi' };
async function degistir(rpc, kod, anahtar, f) {
  for (let d = 0; d < 5; d++) {
    const o = await rpc('tapu_getir', { p_kod: kod, p_anahtar: anahtar }); if (!o) return { hata: 'Bu odaya yeniden girmen gerekiyor', yok: true };
    const h = f(o.durum, o.pid, { simdi: Date.now(), rnd, burada: o.burada.length });
    if (h === false) return { surum: o.surum }; if (h) return { hata: h };
    if (await rpc('tapu_yaz', { p_kod: kod, p_surum: o.surum, p_durum: o.durum })) return { surum: o.surum + 1, durum: o.durum, pid: o.pid, simdi: Date.now() };
    await new Promise(r => setTimeout(r, 30 + Math.random() * 120));
  }
  return { hata: 'Herkes aynı anda bastı, tekrar dene' };
}
export async function islem(b, rpc) {
  const kod = String(b?.kod || '').toUpperCase(), anahtar = String(b?.anahtar || '');
  if (b?.is === 'ac' || b?.is === 'gir') {
    const ad = String(b.ad || '').trim().replace(/\s+/g, ' '), pin = String(b.pin || '');
    if (!/^[A-Za-z0-9ÇĞİÖŞÜçğıöşü ._-]{2,12}$/.test(ad) || /^bot /i.test(ad)) return { hata: 'İsim 2-12 harf olsun' }; if (!/^\d{4}$/.test(pin)) return { hata: 'PIN 4 rakam olmalı' };
    let k = kod;
    if (b.is === 'ac') {
      let r; for (let i = 0; i < 4; i++) { k = Array.from({ length: 5 }, () => 'ABCDEFGHKLMNPRSTUVYZ'[Math.floor(rnd() * 20)]).join(''); r = await rpc('tapu_ac', { p_kod: k, p_durum: yeniOyun(b.ayar) }); if (r !== 'var') break; }
      if (r !== 'tamam') return { hata: 'Şu an yeni oda açılamıyor, biraz sonra dene' };
    } else if (!/^[A-Z]{5}$/.test(k)) return { hata: 'Oda kodu 5 harf' };
    const g = await rpc('tapu_giris', { p_kod: k, p_ad: ad, p_pin: pin }); if (g.hata) return { hata: HATA[g.hata] || 'Girilemedi' };
    const r = await degistir(rpc, k, g.anahtar, (s, pid, c) => s.oyuncular.some(p => p.id === pid) ? false : oyuncuEkle(s, pid, ad)); if (r.hata) return r;
    return { kod: k, pid: g.pid, anahtar: g.anahtar };
  }
  if (!/^[A-Z]{5}$/.test(kod) || !/^[0-9a-f-]{36}$/.test(anahtar)) return { hata: 'Geçersiz istek' };
  if (b.is === 'tik') return degistir(rpc, kod, anahtar, (s, _, c) => tik(s, c) ? null : false);
  if (b.is === 'hamle') return degistir(rpc, kod, anahtar, (s, pid, c) => uygula(s, pid, b.h, c));
  return { hata: 'Geçersiz istek' };
}
