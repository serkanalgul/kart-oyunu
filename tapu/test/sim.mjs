// Botlarla hızlı oyunlar: denge ölçümü ve kural denetimi. node tapu/test/sim.mjs [oyun] [kişi] [bitis]
import { yeniOyun, oyuncuEkle, uygula, tik, sonrakiTik, servet, siralama, mulkleri } from '../src/motor.js';
import { KARE, grupKare } from '../src/tahta.js';
const [N = 200, K = 4, B = 0] = process.argv.slice(2).map(Number), ort = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '-', med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const r = { bit: [], kk: [], ilk: [], lider: [], tur: 0, adim: [], fark: [], lid: [], batik: [], zirve: [] };
let seed = 7; const rnd = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 2 ** 32; };
export function denetle(s) {
  for (const i in s.mulk) { const m = s.mulk[i], k = KARE[i]; if (!k.f || m.k < 0 || m.k > 5 || (m.k && (m.i || k.t !== 'mulk'))) throw Error('mülk bozuk ' + i + JSON.stringify(m)); const p = s.oyuncular.find(p => p.id === m.s); if (!p || p.batik) throw Error('sahip bozuk'); if (k.g != null) { const a = grupKare(k.g).map(x => s.mulk[x]?.k || 0); if (Math.max(...a) - Math.min(...a) > 1) throw Error('dengesiz kat'); } }
  for (const p of s.oyuncular) if (!Number.isInteger(p.para) || p.kredi < 0 || p.yer < 0 || p.yer > 39) throw Error('oyuncu bozuk ' + JSON.stringify(p));
}
for (let n = 0; n < N; n++) {
  const s = yeniOyun({ bitis: B }); oyuncuEkle(s, 'h', 'İnsan'); for (let i = 1; i < K; i++) uygula(s, 'h', { t: 'bot' }, { simdi: 0, rnd });
  uygula(s, 'h', { t: 'basla' }, { simdi: 0, rnd }); s.oyuncular.find(p => p.id === 'h').bot = true;
  let t = 0, a = 0, kk = 0, ilk = 0, lider = null, d = 0, on = 0;
  while (s.durum === 'oyun' && s.raund < 600) {
    t = Math.max(t, sonrakiTik(s, 2)) + 1; if (!tik(s, { simdi: t, rnd, burada: 2 })) throw Error('tıkandı ' + s.asama); a++; if (a > 60000) throw Error('sonsuz ' + JSON.stringify(s).slice(0, 900)); denetle(s);
    for (const o of s.olay) if (o.n > on) { if (o.t === 'konkordato') kk++; if (o.t === 'iflas' && !ilk) ilk = s.raund; } on = s.on;
    const l = siralama(s)[0].id; if (l !== lider) { d++; lider = l; }
  }
  if (s.durum === 'bitti') r.bit.push(s.raund); else r.tur++; r.kk.push(kk); if (ilk) r.ilk.push(ilk); r.lider.push(d); r.adim.push(a); r.zirve.push(servet(s, siralama(s)[0])); r.batik.push(s.oyuncular.filter(p => p.batik).length);
}
console.log({ oyun: N, kisi: K, biten: r.bit.length, bitisRaundOrta: med(r.bit), bitisMin: Math.min(...r.bit), bitmeyen600: r.tur, ilkElenmeOrta: med(r.ilk), ilkElenmeMin: Math.min(...r.ilk), elenenOrt: ort(r.batik), konkordatoOrt: ort(r.kk), liderDegisim: ort(r.lider), zirveServet: ort(r.zirve), adim: ort(r.adim) });
