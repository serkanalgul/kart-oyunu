// Tek tek kural denetimleri. node kose/test/kural.mjs
import assert from 'node:assert/strict'; import * as M from '../src/motor.js'; import { IS } from '../src/veri.js';
let z = 5, t = 1.8e12; const rnd = () => (z = z * 1664525 + 1013904223 >>> 0) / 2 ** 32, yeni = () => { const s = M.yeniSehir(t, { rnd }); for (const a of ['a', 'b', 'c']) M.oyuncuEkle(s, a, a.toUpperCase(), t); return s; };
const y = (s, p, k, x) => M.uygula(s, p, { t: k, ...x }, { simdi: t, rnd }), tamam = (...a) => assert.equal(y(...a), null), ret = (...a) => assert.ok(y(...a)), O = M.oyuncu;
{ // borç anlaşması ve ödemesi
  const s = yeni(); tamam(s, 'a', 'oner', { b: 'b', tur: 'borcver', m: 20000, oran: 3, v: 6 }); ret(s, 'c', 'yanit', { id: s.teklif[0].id, e: true }); ret(s, 'a', 'yanit', { id: s.teklif[0].id, e: true }); tamam(s, 'b', 'yanit', { id: s.teklif[0].id, e: true });
  assert.equal(O(s, 'a').nakit, 80000); assert.equal(O(s, 'b').nakit, 120000); assert.equal(M.servet(s, O(s, 'a')), 100000); for (let d = 1; d <= 2; d++) M.ilerle(s, t + d * 864e5, rnd); assert.equal(s.borc[0].vade, 4); assert.ok(O(s, 'a').nakit > 5000);
}
{ // ortaklık: pay kadar bölüşme ve satış
  const s = yeni(); O(s, 'a').nakit = O(s, 'b').nakit = 1e6; tamam(s, 'a', 'kur', { k: 'simit', semt: 1 }); const x = s.gir[0]; tamam(s, 'a', 'oner', { b: 'b', tur: 'ortak', mal: x.id, pay: 40, m: 9000 }); tamam(s, 'b', 'yanit', { id: s.teklif[0].id, e: true }); ret(s, 'a', 'oner', { b: 'c', tur: 'ortak', mal: x.id, pay: 10, m: 1 });
  x.kasa = 10000; const a = O(s, 'a').nakit, b = O(s, 'b').nakit; tamam(s, 'a', 'topla', { id: x.id }); assert.equal(O(s, 'a').nakit - a, 5280); assert.equal(O(s, 'b').nakit - b, 3520); ret(s, 'b', 'isayar', { id: x.id, isci: 1 }); ret(s, 'a', 'kur', { k: 'perde', semt: 1 });
}
{ // kredi: 1 milyon çek, 22 gün 50 bin öde; etkinlik ve sağlık
  const s = yeni(), p = O(s, 'a'); p.is = { k: 'ofis', m: 1e5, perf: 90, gitti: 0, ay: 0 }; s.eko.faiz = 12; assert.deepEqual([M.krediPlan(s, p, 1e6, 22).taksit, M.krediPlan(s, p, 1e6, 22).toplam], [50000, 1100000]); tamam(s, 'a', 'kredi', { m: 1e6, v: 22 }); let u = t, k = p.kredi[0].id, od = 0; p.nakit = 1e8; for (let d = 0; d < 25 && p.kredi.length; d++) { u += 864e5; p.son = u; p.gecikme = 0; M.ilerle(s, u, rnd); od++; } assert.equal(od, 22);
  p.zihin = 50; p.beden = 50; p.enerji = 100; tamam(s, 'a', 'etkinlik', { k: 'spor' }); assert.ok(p.beden > 70); ret(s, 'a', 'etkinlik', { k: 'spor' }); ret(s, 'a', 'etkinlik', { k: 'yok' }); p.zihin = 1; p.son = u; M.ilerle(s, u + 48 * 6e4, rnd); assert.ok(p.zihin > 40);
}
{ // pazarlık: gizli sınırın altına inilmez, saçma teklif masayı dağıtır
  let anl = 0, kalk = 0; for (let n = 0; n < 200; n++) { const s = yeni(), i = s.ilan[0], p = O(s, 'a'); p.nakit = 1e8; tamam(s, 'a', 'evpaz', { id: i.id, kredi: 0 }); const rez = s.gizli.paz.a.rez, f0 = p.paz.f; assert.ok(rez < f0); while (p.paz) { const m = n % 2 ? f0 * .5 : p.paz.f - (p.paz.f - rez) * .5; if (y(s, 'a', 'teklif', { m })) break; if (p.paz) assert.ok(p.paz.f >= rez * .985, p.paz.f + ' ' + rez); } if (s.ev.length) { anl++; assert.ok(s.ev[0].al >= rez * .99 && s.ev[0].al <= f0); } else kalk++; } console.log('pazarlık', { anl, kalk });
}
{ // haciz ve iflas: karakter kalır, mal ihaleye gider
  const s = yeni(), p = O(s, 'a'); p.nakit = 3e6; tamam(s, 'a', 'kur', { k: 'kafe', semt: 1 }); p.egitim.push('bilgisayar'); p.nakit = -9e7; let u = t; for (let d = 1; d <= 6; d++) { u += 864e5; p.son = u; M.ilerle(s, u, rnd); } assert.equal(p.say.iflas, 1); assert.ok(p.sicil > 0 && p.nakit < 260000 && p.egitim.length === 1); assert.equal(s.gir.length, 0); assert.ok(s.ihale || s.sirada?.length); assert.equal(M.krediSinir(s, p, 'ihtiyac'), 0);
}
{ // ihale: para bloke edilir, geçilince döner
  const s = yeni(); O(s, 'a').nakit = O(s, 'b').nakit = 1e9; let u = t; while (!s.ihale) { u += 48 * 6e4; M.ilerle(s, u, rnd); } O(s, 'a').nakit = O(s, 'b').nakit = 1e9; const h = s.ihale, m = Math.ceil(h.m * 1.1); tamam(s, 'a', 'ihale', { id: h.id, m }); assert.equal(O(s, 'a').nakit, 1e9 - m); ret(s, 'b', 'ihale', { id: h.id, m }); tamam(s, 'b', 'ihale', { id: h.id, m: m * 9 }); assert.equal(O(s, 'a').nakit, 1e9); while (s.ihale?.id === h.id) { u += 48 * 6e4; M.ilerle(s, u, rnd); } assert.equal(M.evleri(s, 'b').length, 1);
}
{ // uzun süre gelmeyen dondurulur
  const s = yeni(); M.ilerle(s, t + 4 * 864e5, rnd); const n = O(s, 'a').nakit; M.ilerle(s, t + 9 * 864e5, rnd); assert.equal(O(s, 'a').nakit, n);
}
{ // rastgele saldırı: bozuk girdiler motoru bozmasın
  const s = yeni(); let u = t; const D = [-1, 0, 1, .5, 1e9, NaN, 'x', null, undefined, {}, [], '__proto__', 'a', 'b', true, 1000, 12]; for (let n = 0; n < 40000; n++) { const v = () => { const r = rnd(); return r < .3 && s.gir.length ? s.gir[Math.floor(rnd() * s.gir.length)].id : r < .4 && s.ev.length ? s.ev[0].id : r < .5 && s.ilan.length ? s.ilan[0].id : r < .6 ? Object.keys(IS)[Math.floor(rnd() * 12)] : D[Math.floor(rnd() * D.length)]; }, k = structuredClone(s), p = 'abc'[n % 3], h = { t: M.HAMLE[Math.floor(rnd() * M.HAMLE.length)] }; for (const q of ['id', 'k', 'm', 'i', 'b', 'semt', 'kredi', 'n', 'v', 'o', 'oran', 'tur', 'mal', 'pay', 'f', 'isci', 'e', 'a', 'gir', 'ev', 'rek']) h[q] = v(); if (rnd() < .5) h.tur = ['borcver', 'ortak', 'satis', 'borcal'][n % 4]; let e; try { e = M.uygula(s, p, h, { simdi: u, rnd }); } catch (x) { console.log(h); throw x; } if (e) { for (const q in s) delete s[q]; Object.assign(s, k); } if (n % 20 === 0) { u += 48 * 6e4; M.ilerle(s, u, rnd); if (rnd() < .1) O(s, p).nakit += 3e6; } for (const q of s.oy) assert.ok(Number.isFinite(q.nakit) && Number.isFinite(M.servet(s, q)) && q.vadeli >= 0, JSON.stringify([h, q.nakit, q.vadeli])); JSON.stringify(s); } console.log('fuzz tamam', s.gir.length, s.ev.length);
}
console.log('kurallar tamam');
