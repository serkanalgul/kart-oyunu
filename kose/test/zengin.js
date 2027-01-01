// Denemeler için ilerlemiş bir şehir hazırlar
import * as M from '../src/motor.js'; import { EGITIM } from '../src/veri.js';
export function zengin(s) {
  const p = s.oy[0], c = { simdi: Date.now(), rnd: Math.random }, y = (t, x) => M.uygula(s, p.id, { t, ...x }, c); p.nakit = 9e8; p.xp = { yonetim: 2500, teknik: 300, finans: 500, pazarlik: 400, sosyal: 100 }; p.egitim = Object.keys(EGITIM).filter(k => !['mba', 'otel2', 'otobus2', 'perde3', 'borsa'].includes(k)); p.paz = null; p.tec = { perde: 800, eticaret: 400, kafe: 200 }; y('basvur');
  for (const [k, semt] of [['perde', 1], ['kafe', 2], ['otobus', 1], ['otel', 3], ['sandvic', 4], ['eticaret', 1]]) y('kur', { k, semt });
  s.gir.forEach((x, i) => { x.sev = 1 + i % 3; const n = M.isciMax(x); x.ekip = i % 3 === 0 ? [1, 0, n - 1] : [0, n, 0]; x.oto = true; x.sig = true; }); y('buyut', { id: s.gir[1].id }); y('tasin', { i: 7 }); y('al', { k: 'THYAO', m: 2e6 }); y('al', { k: 'altin', m: 1e6 });
  s.g -= 45; for (const k of ['enerji', 'beden', 'zihin']) p[k] = 80; M.ilerle(s, Date.now(), Math.random); s.gir[0].sorun = { j: 0, m: 42000, son: s.g + 12 }; p.nakit = 12345678; p.enerji = 90; p.beden = 74; p.zihin = 68; p.sicil = 0; p.gorev = M.GOREV.map((_, i) => i).slice(0, 12); p.def = {}; p.ozet = null;
}
