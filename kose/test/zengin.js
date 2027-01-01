// Denemeler için ilerlemiş bir şehir hazırlar
import * as M from '../src/motor.js';
export function zengin(s) {
  const p = s.oy[0], c = { simdi: Date.now(), rnd: Math.random }, y = (t, x) => M.uygula(s, p.id, { t, ...x }, c); p.nakit = 9e8; p.xp = { yonetim: 2500, teknik: 300, finans: 500, pazarlik: 400, sosyal: 100 }; p.egitim = ['bilgisayar', 'ehliyet', 'perde', 'muhasebe', 'universite', 'yazilim', 'ingilizce']; p.paz = null;
  for (const [k, semt] of [['perde', 1], ['kafe', 2], ['otobus', 1], ['minibus', 1], ['taksik', 1], ['otel', 3], ['yazilim', 4], ['lokanta', 1], ['oto', 0], ['eticaret', 1]]) y('kur', { k, semt });
  y('kur', { k: 'taksi', semt: 1 }); y('anlas'); for (let i = 0; i < 5; i++) { y('evpaz', { id: s.ilan.at(-1).id, kredi: 0 }); y('anlas'); }
  s.gir.forEach((x, i) => { x.isci = M.isciMax(x); x.sev = 1 + i % 4; x.oto = true; x.sig = true; }); s.ev.forEach((e, i) => i % 2 && y('kiraya', { id: e.id, m: M.evKira(s, e) })); y('buyut', { id: s.gir[0].id });
  s.g -= 45; M.ilerle(s, Date.now(), Math.random); p.nakit = 1234567; p.gorev = M.GOREV.map((_, i) => i).slice(0, 12); p.def = {}; p.ozet = null;
}
