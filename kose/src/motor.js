// Köşeyi Dön · oyun kuralları. Sunucu, telefon ve testler aynı dosyayı kullanır. Rastgelelik ve gizli bilgiler (s.gizli) yalnız sunucuda durur.
import { AKTIVITE, GUN_MS, AY, SEMT, EGITIM, MESLEK, IS, ELEMAN, OPS, SORUN, TREND, SEVIYE, YATIRIM, EV, TASIT, BOT, SIPARISCI, SIP_AD, HABER, OLAY, UNVAN, SEKTOR, KRIZ } from './veri.js';
const OFF = 3 * 3600e3, r0 = Math.round, kis = (x, a, b) => Math.max(a, Math.min(b, x)), on = x => r0(x / 100) * 100, yuv = x => Math.abs(x) >= 1e5 ? r0(x / 1000) * 1000 : Math.abs(x) >= 2000 ? r0(x / 100) * 100 : r0(x);
export const gunNo = t => Math.floor((t - OFF) / GUN_MS), gunZamani = g => g * GUN_MS + OFF;
export const EN_COK = 8, BASLANGIC = 1000000, VERGI = .12, DONMA = 3 * 864e5, GECIM = 8000, KREDI_VADE = [11, 22, 44], HACIZ = 5, TIK = 10000, SINIR = .1;
const sec = (l, c) => l[Math.floor(c.rnd() * l.length)], ara = (a, b, c) => a + (b - a) * c.rnd(), zil = c => (c.rnd() + c.rnd() + c.rnd() - 1.5) / .5;

// ---- Hesaplar ----
export const oyuncu = (s, id) => s.oy.find(p => p.id === id), gir = (s, id) => s.gir.find(x => x.id === id);
export const isleri = (s, id) => s.gir.filter(x => x.s === id), ortakligi = (s, id) => s.gir.filter(x => x.pay?.[id]);
export const sev = (p, k) => Math.min(10, Math.floor(Math.sqrt((p.xp[k] || 0) / 25))), sevXp = n => n * n * 25;
export const P = (s, x) => yuv(x * s.eko.P);
export const kurF = (s, k, semt = 1) => yuv(IS[k].kur * s.eko.P * (IS[k].semtsiz ? 1 : .7 + .3 * SEMT[semt].kira));
export function girDeger(s, x) { let y = 1; for (let i = 1; i < x.sev; i++) y += SEVIYE.f[i] * .8; return on(IS[x.k].kur * s.eko.P * y * (.45 + .35 * x.kal / 100) + stokDeger(s, x)); }
export const malF = (s, k) => IS[k].mal * s.eko.P * s.eko.mal[IS[k].sektor], stokDeger = (s, x) => (x.stok || 0) * IS[x.k].mal * s.eko.P * .8;
export const stoklu = k => !IS[k].arac && k !== 'otel', depo = x => Math.ceil(IS[x.k].talep * SEVIYE.carp[x.sev - 1] * 45);
export const isciMax = x => Math.ceil(IS[x.k].enc * SEVIYE.carp[x.sev - 1]), ekipSay = x => x.ekip.reduce((a, n) => a + n, 0), kapasite = x => (IS[x.k].kendi + IS[x.k].isci * x.ekip.reduce((a, n, i) => a + n * ELEMAN[i].kap, 0)) * (1 + .12 * (x.sev - 1));
// Tecrübe: işi yönettikçe artar, kazancı büyütür. Dal eğitimleri de eklenir.
export const tecSev = (p, k) => Math.min(10, Math.floor(Math.sqrt((p.tec?.[k] || 0) / 30))), tecXp = n => n * n * 30;
export const ustalik = (s, x) => { const p = oyuncu(s, x.s); return p ? 1.12 + .05 * tecSev(p, x.k) + p.egitim.reduce((a, e) => a + (EGITIM[e].dal === x.k ? (EGITIM[e].gel || 0) / 100 : 0), 0) : 1; };
export const opsEtki = (s, x) => { const o = { t: 1, f: 1, m: 1, s: 1, k: 0 }; const n = ekipSay(x); if (n) o.t *= x.ekip.reduce((a, v, i) => a + v * ELEMAN[i].t, 0) / n; for (const A of OPS[x.k]) { const q = A.s[x.ops?.[A.id] ?? (A.s.length === 3 ? 1 : 0)]; for (const k of ['t', 'f', 'm', 's']) o[k] *= q[k] || 1; o.k += q.k || 0; if (q.tr != null) o.t *= s.eko.trend[q.tr]; } return o; };
// Sorun çıkma ihtimali: elemanın kalitesi, yönetim kararları ve bakım belirler
export const sorunOran = (s, x) => { const n = ekipSay(x), e = n ? x.ekip.reduce((a, v, i) => a + v * ELEMAN[i].sorun, 0) / n : 1; return .014 * e * opsEtki(s, x).s * (1.5 - x.kal / 100) * (x.mud ? .7 : 1) * (1 - .05 * tecSev(oyuncu(s, x.s) || {}, x.k)); };
export const REKLAM = [{ ad: 'Yok', c: 1, f: 0 }, { ad: 'Mahalle', c: 1.18, f: .05 }, { ad: 'Şehir geneli', c: 1.36, f: .13 }];
export function gunluk(s, x, sans = 1) { // bir günün tahmini
  const T = IS[x.k], rakip = s.gir.filter(y => y !== x && y.k === x.k && (T.semtsiz || y.semt === x.semt)).length, S = T.semtsiz ? { talep: 1, kira: 1 } : SEMT[x.semt];
  const O = opsEtki(s, x), us = ustalik(s, x), talep = us * O.t * T.talep * SEVIYE.carp[x.sev - 1] * S.talep * s.eko.sek[T.sektor] * (1 + s.eko.buyume * .16) * Math.pow(x.f, -2.2) * (.4 + .6 * x.kal / 100) * REKLAM[x.rek].c * (x.bst ? 1.5 : 1) * sans / (1 + rakip * .45);
  const kap = us * kapasite(x) * (x.yuk ? .5 : 1) * (T.arac && x.kal < 20 ? 0 : 1), f = T.f * s.eko.P * x.f * O.f, mal = O.m * malF(s, x.k) * (stoklu(x.k) ? 1.15 : 1);
  const gider = (T.kira * S.kira * (.4 + .6 * SEVIYE.carp[x.sev - 1]) + T.maas * x.ekip.reduce((a, n, i) => a + n * ELEMAN[i].m, 0) + (x.mud ? T.maas * 1.3 + 15000 : 0) + (x.sig ? T.kur * .006 : 0) + T.talep * SEVIYE.carp[x.sev - 1] * T.f * 30 * REKLAM[x.rek].f) * s.eko.P / 30;
  return { talep, kap, f, mal, gider };
}
export const aylikKar = (s, x) => { const q = gunluk(s, x), n = Math.min(q.talep, q.kap); return r0((n * (q.f - q.mal) - q.gider) * 30); };
export const kasaSinir = (s, x) => { const q = gunluk(s, x); return on(Math.max(Math.min(q.talep, q.kap) * (q.f - q.mal * .8), 300 * s.eko.P) * 32); };
export const maasi = (s, p) => P(s, MESLEK.memur.m + p.egitim.reduce((a, e) => a + (EGITIM[e].maas || 0), 0));
export const gelirTah = (s, p) => r0(Math.max(35000 * s.eko.P, (p.is ? maasi(s, p) : 0) + isleri(s, p.id).reduce((a, x) => a + Math.max(0, aylikKar(s, x)) * .6, 0)));
export const taksitler = p => p.kredi.reduce((a, k) => a + k.taksit, 0);
// İhtiyaç kredisi toplam farkla konuşulur: 1 milyon çek, 22 gün 50 bin öde, toplam 1,1 milyon
export function krediPlan(s, p, m, v) { const k = kis(2 - p.skor / 1100, .7, 1.5) * kis(s.eko.faiz / 12, .8, 1.5), fark = Math.round(({ 11: .06, 22: .1, 44: .2 })[v] * k * 200) / 200, taksit = Math.ceil(m * (1 + fark) / v - 1e-6); let a = 0, b = 15; for (let i = 0; i < 40; i++) { const o = (a + b) / 2; if (taksitHesap(m, o || 1e-6, v) < taksit) a = o; else b = o; } return { fark, taksit, toplam: r0(m * (1 + fark)), oran: b }; }
export const krediSinir = (s, p, tur, v = 22) => p.sicil > 0 || p.skor < 600 || p.nakit < 0 ? 0 : Math.max(0, on((gelirTah(s, p) * .65 - taksitler(p)) * ({ 11: 10.4, 22: 20, 44: 27 })[v] * kis(p.skor / 1100, .5, 1.3)));
export const taksitHesap = (m, o, v) => r0(m * (o / 100) / (1 - Math.pow(1 + o / 100, -v)));
// Canlı fiyat: her 10 saniyede bir oynar. Tohum ortak olduğu için bütün telefonlar ve sunucu aynı fiyatı görür.
const KODLAR = Object.keys(YATIRIM), ATIM = GUN_MS / TIK, kar = n => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
function yuru(s, k, n) { const i = KODLAR.indexOf(k), A = s.eko.ac[k], u = A * (1 + SINIR), a = A * (1 - SINIR), q = YATIRIM[k].oyn / 26.8; let f = s.eko.fiyat[k], h = Math.imul(s.tohum + i * 7919, 2654435761) + Math.imul(s.g, 1597334677) | 0; for (let j = 0; j < n; j++) { h = h + 1831565813 | 0; f *= 1 + (kar(h) - .5) * q; if (f > u) f = u; else if (f < a) f = a; } return f; }
export const komisyon = p => p.egitim.includes('borsa') ? .001 : .002;
export const canli = (s, k, t) => yuru(s, k, kis(Math.floor((t - gunZamani(s.g)) / TIK), 0, ATIM));
export const yatDeger = (s, p, t) => r0(Object.entries(p.yat).reduce((a, [k, y]) => a + y.a * (t ? canli(s, k, t) : s.eko.fiyat[k]), 0));
export function servet(s, p, t) {
  let w = p.nakit + p.vadeli + yatDeger(s, p, t) + (p.tasit ? TASIT[p.tasit].f * s.eko.P * .6 : 0) - p.kredi.reduce((a, k) => a + k.kalan, 0);
  for (const x of s.gir) { const pay = x.s === p.id ? 1 - Object.values(x.pay || {}).reduce((a, b) => a + b, 0) / 100 : (x.pay?.[p.id] || 0) / 100; if (pay) w += (girDeger(s, x) + x.kasa) * pay; }
  for (const b of s.borc) { if (b.a === p.id) w += b.kalan; if (b.b === p.id) w -= b.kalan; } if (s.ihale?.kim === p.id) w += s.ihale.m;
  return r0(w);
}
export const unvan = (s, p) => { const w = servet(s, p) / s.eko.P; return [...UNVAN].reverse().find(u => w >= u[0])[1]; };
export const girSinir = p => 3 + sev(p, 'yonetim');
export const enerjiHiz = p => +((6 + (p.en || 0)) * kis(.55 + .6 * p.beden / 100, .55, 1.15)).toFixed(1);
export const uygun = (p, q) => (q.on || []).every(e => p.egitim.includes(e)) && Object.entries(q.yet || {}).every(([k, v]) => sev(p, k) >= v);
// Çalışmadan gelen para ve sabit giderler: pasif gelir gideri geçince finansal özgürlük
export const gider = (s, p) => P(s, GECIM) + P(s, EV[p.konut].kira) + P(s, TASIT[p.tasit].g) + taksitler(p) + s.borc.filter(b => b.b === p.id).reduce((a, b) => a + b.taksit, 0);
export const pasif = (s, p) => r0(p.vadeli * s.eko.faiz / 1200 * .85 + s.gir.reduce((a, x) => a + (x.s === p.id && x.mud ? Math.max(0, aylikKar(s, x)) * (100 - Object.values(x.pay).reduce((m, v) => m + v, 0)) / 100 : (x.pay[p.id] || 0) / 100 * Math.max(0, aylikKar(s, x))), 0));
// Evden işe yol: uzaklık, karşıya geçiş ve araba. Yol hem enerji hem sağlık götürür.
export const evSemt = (s, p) => EV[p.konut].semt[0];
export const yolDk = (a, b, tasit = 0) => { const A = SEMT[a], B = SEMT[b]; return r0((10 + Math.hypot(A.x - B.x, A.y - B.y) * 2.2 + (A.yaka !== B.yaka ? 15 : 0)) * (TASIT[tasit].yol || 1)); };
export const isYol = (s, p) => p.is ? yolDk(evSemt(s, p), MESLEK[p.is.k].semt, p.tasit) : 0, isEnerji = (s, p) => 16 + r0(isYol(s, p) / 8);
export const zorda = p => p.nakit < 0 || p.sicil > 0;
export const GOREV = [
  ['Masabaşı işe başla', (s, p) => p.is, 20000], ['Bir eğitime yazıl', (s, p) => p.kurs || p.egitim.length, 20000], ['Kendine iyi bak: bir etkinliğe katıl', (s, p) => p.say.akt > 0, 10000], ['Borsada ilk yatırımını yap', (s, p) => p.say.yat > 0, 15000], ['İlk iş yerini aç', (s, p) => isleri(s, p.id).length, 50000],
  ['İş yerinin kasasını topla', (s, p) => p.say.topla > 0, 20000], ['İlk elemanını işe al', (s, p) => isleri(s, p.id).some(x => ekipSay(x)), 25000], ['Çıkan bir sorunu zamanında çöz', (s, p) => p.say.coz > 0, 40000], ['Maltepe\'den taşın', (s, p) => p.konut > 0, 30000], ['Üç eğitimi bitir', (s, p) => p.egitim.length > 2, 50000],
  ['E-ticarete gir', (s, p) => isleri(s, p.id).some(x => x.k === 'eticaret'), 60000], ['Plise perdeci aç', (s, p) => isleri(s, p.id).some(x => x.k === 'perde'), 100000], ['Bir siparişi zamanında teslim et', (s, p) => p.say.sip > 0, 100000], ['Arkadaşınla ortak ol ya da borç anlaşması yap', (s, p) => p.say.ark > 0, 75000], ['Bir işte 5. tecrübe seviyesine ulaş', (s, p) => Object.keys(p.tec).some(k => tecSev(p, k) > 4), 150000],
  ['Servetini 5 milyona çıkar', (s, p) => servet(s, p) > 5e6, 150000], ['Halk otobüsü al', (s, p) => isleri(s, p.id).some(x => x.k === 'otobus'), 400000], ['Finansal özgürlük: pasif gelirin giderini geçsin', (s, p) => pasif(s, p) > gider(s, p), 300000], ['Günde 1 milyon kazan', (s, p) => isleri(s, p.id).reduce((a, x) => a + aylikKar(s, x), 0) > 1e6 * s.eko.P, 500000],
  ['Deniz manzaralı penthouse\'a taşın', (s, p) => p.konut === 9, 900000], ['Otel aç', (s, p) => isleri(s, p.id).some(x => x.k === 'otel'), 1500000], ['Servetini 250 milyona çıkar', (s, p) => servet(s, p) > 2.5e8, 3000000],
];

// ---- Kurulum ----
export function yeniSehir(t, c) {
  const s = { ver: 1, g: gunNo(t), g0: gunNo(t), n: 0, tohum: Math.floor(c.rnd() * 1e9), oy: [], gir: [], sip: [], borc: [], teklif: [], ihale: null, akis: [], gizli: { paz: {}, haber: [] },
    eko: { P: 1, faiz: 12, enf: 4, buyume: .2, trend: TREND.map(() => ara(.75, 1.35, c)), sek: {}, mal: {}, fiyat: {}, ac: {}, gec: {}, haber: [] } };
  for (const k in SEKTOR) { s.eko.sek[k] = 1; s.eko.mal[k] = ara(.85, 1.15, c); }
  for (const k in YATIRIM) { s.eko.fiyat[k] = s.eko.ac[k] = YATIRIM[k].f; s.eko.gec[k] = []; }
  for (let i = 0; i < 30; i++) piyasa(s, c); s.eko.P = 1; for (const k in YATIRIM) { const o = YATIRIM[k].f / s.eko.fiyat[k]; s.eko.gec[k] = s.eko.gec[k].map(f => +(f * o).toPrecision(5)); s.eko.fiyat[k] = s.eko.ac[k] = YATIRIM[k].f; }
  return s;
}
export function oyuncuEkle(s, id, ad, t) {
  if (oyuncu(s, id)) return null; if (s.oy.length >= EN_COK) return 'Şehir dolu, en çok 8 kişi';
  const w = s.oy.length ? s.oy.reduce((a, p) => a + Math.max(0, servet(s, p)), 0) / s.oy.length : 0;
  s.oy.push({ id, ad, yuz: s.oy.length % 8, nakit: r0(Math.max(BASLANGIC * s.eko.P, w * .3)), skor: 1100, enerji: 100, itibar: 10, beden: 80, zihin: 80, xp: {}, egitim: [], kurs: null, tec: {}, is: null, konut: 0, tasit: 0, kredi: [], gecikme: 0, sicil: 0, vadeli: 0, yat: {}, iliski: {}, olay: [], def: {}, ozet: null, gorev: [], say: {}, son: t, paz: null, kus: {}, gec: [], bil: [] });
  akis(s, `${ad} şehre taşındı`, id); return null;
}
const akis = (s, y, p = null, o = 0) => { s.akis.push({ n: ++s.n, g: s.g, y, p, o }); if (s.akis.length > 60) s.akis.shift(); };
const bil = (s, p, y) => { p.bil.push({ n: ++s.n, g: s.g, y }); if (p.bil.length > 25) p.bil.shift(); };
const para = (p, m, kat) => { m = r0(m); p.nakit += m; p.def[kat] = (p.def[kat] || 0) + m; };
const xp = (p, k, n) => { p.xp[k] = (p.xp[k] || 0) + n; }, iliski = (p, b, n) => { p.iliski[b] = kis((p.iliski[b] || 0) + n, -100, 100); };
const donuk = (s, p) => gunZamani(s.g) - p.son > DONMA;

// ---- Zaman ----
function piyasa(s, c) {
  const e = s.eko, et = {}; for (const h of s.gizli.haber) { et[h.s] = (et[h.s] || 0) + h.e / h.sure; h.k--; } s.gizli.haber = s.gizli.haber.filter(h => h.k > 0);
  const gunEnf = e.enf / 100 / 360;
  for (const k in YATIRIM) {
    const Y = YATIRIM[k]; let d = gunEnf; if (Y.s) d += ((et[Y.s] || 0) + (et.kriz || 0)) * .3 + e.buyume * .0003; if (k === 'altin' || k === 'gumus') d -= (et.kriz || 0) * .2;
    e.fiyat[k] = Math.max(.01, +kis(yuru(s, k, ATIM) * (1 + d), e.ac[k] * (1 - SINIR), e.ac[k] * (1 + SINIR)).toPrecision(8)); e.gec[k].push(+e.fiyat[k].toPrecision(5)); if (e.gec[k].length > 30) e.gec[k].shift();
  }
  if ((s.g + 1) % AY === 0) for (const k in YATIRIM) e.ac[k] = e.fiyat[k]; // günlük yüzde 10 sınırı her sabah yenilenir
  e.trend = e.trend.map(v => +kis(v + (1 - v) * .025 + zil(c) * .045, .55, 1.65).toFixed(3));
  for (const k in SEKTOR) { e.sek[k] = kis(e.sek[k] + (1 - e.sek[k]) * .03 + ((et[k] || 0) + (et.kriz || 0)) * .9 + zil(c) * .008, .5, 1.7); e.mal[k] = kis(e.mal[k] + (1 - e.mal[k]) * .04 + zil(c) * .045, .65, 1.6); }
  e.P *= 1 + gunEnf * .9;
}
export function ilerle(s, t, rnd) {
  const c = { rnd }, h = gunNo(t); let n = 0; if (h - s.g > 300) s.g = h - 300; while (s.g < h) { gunIsle(s, c, t); n++; } n += kursBit(s, t); return n;
}
function kursBit(s, t) { let n = 0; for (const p of s.oy) if (p.kurs && t >= p.kurs.son) { const k = EGITIM[p.kurs.k]; p.egitim.push(p.kurs.k); for (const y in k.xp) xp(p, y, k.xp[y]); bil(s, p, `${k.ad} eğitimi bitti${k.maas ? `, maaşın günde ${tl(P(s, k.maas))} arttı` : k.gel ? `, ${IS[k.dal].ad} gelirin %${k.gel} arttı` : k.dal ? `, artık ${IS[k.dal].ad} açabilirsin` : ''}`); akis(s, `${p.ad}, ${k.ad} eğitimini bitirdi`, p.id, 1); p.kurs = null; n++; } return n; }
function gunIsle(s, c, t) {
  piyasa(s, c); s.g++; kursBit(s, Math.min(t, gunZamani(s.g)));
  if (c.rnd() < .09) { const h = c.rnd() < .035 ? KRIZ : sec(HABER, c), dogru = c.rnd() < .76, sure = 10 + Math.floor(c.rnd() * 8); s.eko.haber.push({ g: s.g, y: h.y, s: h.s }); if (s.eko.haber.length > 8) s.eko.haber.shift(); s.gizli.haber.push({ s: h.s, e: dogru ? h.e : -h.e * .4, sure, k: sure }); if (h.faiz) s.eko.faiz = kis(s.eko.faiz + h.faiz * (dogru ? 1 : -.4), 7, 30); }
  for (const x of [...s.gir]) { const p = oyuncu(s, x.s); if (!donuk(s, p)) girGun(s, x, p, c); }
  for (const p of s.oy) if (!donuk(s, p)) oyGun(s, p, c);
  s.sip = s.sip.filter(i => i.son > s.g); sipAc(s, c); ihaleGun(s, c); for (const q of [...s.teklif]) if (s.g - q.g > 60) s.teklif = s.teklif.filter(x => x !== q);
  if (s.g % AY === 0) ayIsle(s, c);
}
function girGun(s, x, p, c) {
  const T = IS[x.k]; if (x.yuk && s.g >= x.yuk) { x.yuk = 0; x.sev++; bil(s, p, `${x.ad} ${x.sev}. seviyeye çıktı`); }
  if (x.bst && s.g >= x.bst) x.bst = 0;
  const q = gunluk(s, x, 1 + (T.oynak || .15) * zil(c)); let kap = q.kap, gelir = 0, mal = 0;
  const cek = n => { if (!stoklu(x.k)) { mal += n * q.mal; return n; } const v = Math.min(n, x.stok); x.stok -= v; if (x.oto && v < n) { mal += (n - v) * q.mal; return n; } return v; };
  if (x.sip) {
    const n = Math.floor(cek(Math.min(x.sip.kalan, Math.ceil(kap * .8))) * 10) / 10; x.sip.kalan = +(x.sip.kalan - n).toFixed(1); kap -= n;
    if (x.sip.kalan <= .05) { const gec = s.g > x.sip.bit, m = r0(x.sip.adet * x.sip.f * (gec ? .85 : 1)); gelir += m; iliski(p, x.sip.bot, gec ? -12 : 10); p.itibar += gec ? -1 : 3; if (!gec) p.say.sip = (p.say.sip || 0) + 1; bil(s, p, `${x.sip.ad} teslim edildi, ${tl(m)} kasaya girdi${gec ? ' (gecikme kesintisiyle)' : ''}`); x.sip = null; }
    else if (s.g > x.sip.bit + 10) { iliski(p, x.sip.bot, -30); p.itibar -= 5; bil(s, p, `${BOT[x.sip.bot].ad} siparişi iptal etti, yetişmedi`); x.sip = null; }
  }
  const sat = cek(Math.max(0, Math.min(q.talep, kap))); gelir += sat * q.f; const net = gelir - mal - q.gider, dolu = x.kasa >= kasaSinir(s, x);
  if (!(dolu && net > 0)) x.kasa = r0(x.kasa + net); x.sat = +sat.toFixed(1); x.tal = +q.talep.toFixed(1); x.gec.push(r0(net)); if (x.gec.length > 30) x.gec.shift();
  x.kal = kis(x.kal + (x.mud ? (x.kal < 78 ? 2 : -1) : T.arac ? -.9 : ekipSay(x) ? -1 : -.7) + opsEtki(s, x).k, 5, 100);
  (p.tec ||= {})[x.k] = (p.tec[x.k] || 0) + (x.kal > 45 ? .6 : .2);
  if (x.sorun && s.g >= x.sorun.son) { const m = r0(x.sorun.m * 2.2); x.kasa -= m; x.kal = Math.max(5, x.kal - 22); bil(s, p, `${x.ad}: "${SORUN[x.k][x.sorun.j]}" çözülmedi, ${tl(m)} zarar yazdı`); x.sorun = null; }
  else if (!x.sorun && c.rnd() < sorunOran(s, x)) { const m = on(Math.max(P(s, 4000), Math.max(0, aylikKar(s, x)) * ara(.08, .28, c)) * (x.sig ? .45 : 1)); x.sorun = { j: Math.floor(c.rnd() * SORUN[x.k].length), m, son: s.g + 15 }; bil(s, p, `${x.ad}: ${SORUN[x.k][x.sorun.j]}. 12 saat içinde ilgilen`); }
  if (x.kasa < -kasaSinir(s, x) * .5) { para(p, x.kasa, 'İş yeri açığı'); x.kasa = 0; }
  if (c.rnd() < .007) {
    const z = c.rnd(), a = x.ad;
    if (z < .3) { if (x.sig) bil(s, p, `${a}: hırsız girdi, zararı sigorta karşıladı`); else { const m = r0(Math.max(0, x.kasa) * .4); x.kasa -= m; bil(s, p, `${a}: hırsız girdi, ${tl(m)} gitti. Sigortan yoktu`); } }
    else if (z < .55) { if (x.sig) bil(s, p, `${a}: arıza çıktı, sigorta karşıladı`); else { x.kal = Math.max(8, x.kal - 32); bil(s, p, `${a}: ${T.arac ? 'araç arızalandı' : 'makine bozuldu'}, durumu düştü`); } }
    else if (z < .75) { if (x.kal < 45) { const m = P(s, T.kur * .06); para(p, -m, 'Ceza'); bil(s, p, `${a}: denetimden ${tl(m)} ceza çıktı`); } else { p.itibar++; bil(s, p, `${a}: denetimi temiz geçti`); } }
    else { x.bst = s.g + 6; bil(s, p, `${a}: bir fenomen seni övdü, 5 saat müşteri yağacak`); }
  }
}
function oyGun(s, p, c) {
  p.enerji = Math.min(100, p.enerji + enerjiHiz(p));
  if (p.olay.length < 3 && c.rnd() < .07) { const j = Math.floor(c.rnd() * OLAY.length); if (!OLAY[j].mob && !p.olay.some(o => o.j === j)) p.olay.push({ id: ++s.n, j }); }
  p.beden = Math.max(0, +(p.beden - .22).toFixed(2)); p.zihin = Math.max(0, +(p.zihin - .22 - (p.nakit < 0 ? .25 : 0)).toFixed(2));
  if (p.is && MESLEK[p.is.k].masa && p.olay.length < 4 && c.rnd() < .018 && !p.olay.some(o => OLAY[o.j].mob)) { const l = OLAY.map((o, j) => j).filter(j => OLAY[j].mob); p.olay.push({ id: ++s.n, j: sec(l, c) }); bil(s, p, 'Plazada canını sıkan bir şey oldu'); }
  if (p.beden < 4 || p.zihin < 4) { const b = p.beden < 4, m = Math.min(Math.max(0, p.nakit) * .2, P(s, 25000)); para(p, -m, 'Sağlık'); if (b) p.beden = 45; else p.zihin = 45; if (p.is) p.is.gitti = 1; p.enerji = Math.min(p.enerji, 30); bil(s, p, `${b ? 'Bedenin iflas etti, hastanede yattın' : 'Tükendin, doktor dinlenmeni istedi'}${m > 1 ? `: ${tl(m)}` : ''}`); }
  for (const o of p.gec.filter(o => s.g >= o.g)) { sonuc(s, p, o.x); if (o.x.y) bil(s, p, o.x.y); } p.gec = p.gec.filter(o => s.g < o.g);
  for (const k in p.kus) if (p.kus[k] <= s.g) delete p.kus[k];
}
function ayIsle(s, c) {
  const e = s.eko; e.buyume = kis(e.buyume * .8 + zil(c) * .28, -1, 1); e.enf = kis(e.enf + (4 - e.enf) * .15 + e.buyume * .3 + (12 - e.faiz) * .04 + zil(c) * .5, 1, 14); e.faiz = kis(e.faiz + (e.enf * 1.25 + 7 - e.faiz) * .15 + zil(c) * .5, 7, 30); e.faiz = +e.faiz.toFixed(1); e.enf = +e.enf.toFixed(1);
  for (const p of s.oy) {
    if (donuk(s, p)) continue;
    if (p.is) { para(p, maasi(s, p) * (.7 + .3 * p.is.perf / 100), 'Maaş'); if (!p.is.gitti) p.is.perf = Math.max(0, p.is.perf - 22); p.is.gitti = 0; p.is.ay++; if (p.is.perf < 15) { bil(s, p, `${MESLEK[p.is.k].yer} seni işten çıkardı, işe hiç uğramadın`); p.is = null; } }
    para(p, -P(s, GECIM), 'Geçim'); para(p, -P(s, EV[p.konut].kira), 'Ev kirası'); if (p.tasit) para(p, -P(s, TASIT[p.tasit].g), 'Araba');
    if (p.vadeli) { const f = r0(p.vadeli * e.faiz / 1200 * .85); p.vadeli += f; p.def['Mevduat faizi'] = (p.def['Mevduat faizi'] || 0) + f; }
    for (const k of p.kredi) { const f = r0(k.kalan * k.oran / 100), t = Math.min(k.taksit, k.kalan + f); if (p.nakit < t && (k.ert || 0) < 6) { k.ert = (k.ert || 0) + 1; k.kalan += f; p.skor = Math.max(0, p.skor - 25); bil(s, p, `Paran yetmedi, banka taksiti erteledi (${k.ert}/6)`); continue; } para(p, -t, 'Kredi taksiti'); k.kalan = r0(k.kalan + f - t); k.vade--; if (k.vade <= 0 || k.kalan <= 5) k.kalan = 0; } p.kredi = p.kredi.filter(k => k.kalan > 0);
  }
  for (const b of s.borc) { const a = oyuncu(s, b.a), q = oyuncu(s, b.b); if (donuk(s, q)) continue; const f = r0(b.kalan * b.oran / 100), t = Math.min(b.taksit, b.kalan + f); para(q, -t, 'Arkadaş borcu'); para(a, t, 'Arkadaştan tahsilat'); b.kalan = r0(b.kalan + f - t); if (--b.vade <= 0 || b.kalan <= 5) { b.kalan = 0; akis(s, `${q.ad}, ${a.ad} ile hesabını kapattı`, q.id, 1); } } s.borc = s.borc.filter(b => b.kalan > 0);
  for (const p of s.oy) {
    if (donuk(s, p)) continue;
    if (p.nakit < 0 && servet(s, p) < P(s, 3e5) && s.g - (p.say.aile || -9999) > 300) { const m = P(s, 60000); p.say.aile = s.g; para(p, m, 'Aile desteği'); bil(s, p, `Ailen sıkıştığını duydu, ${tl(m)} gönderdi`); }
    if (p.nakit < 0) { p.gecikme++; p.skor = Math.max(0, p.skor - 30 * p.gecikme); para(p, p.nakit * .02, 'Eksi hesap faizi'); bil(s, p, p.gecikme < HACIZ ? `Hesabın ekside. ${HACIZ - p.gecikme} gün içinde kapatmazsan haciz gelir` : 'Haciz memurları geldi'); if (p.gecikme >= HACIZ) haciz(s, p, c); }
    else { p.gecikme = 0; p.skor = Math.min(1900, p.skor + (p.kredi.length ? 14 : 4)); } if (p.sicil) p.sicil--;
    p.itibar = kis(r0(p.itibar * .99), -50, 200); p.ozet = { g: s.g, k: p.def, w: servet(s, p) }; p.def = {}; (p.wg ||= []).push(p.ozet.w); if (p.wg.length > 40) p.wg.shift();
  }
}
const tl = n => r0(n).toLocaleString('tr-TR') + '₺';
function sipAc(s, c) {
  for (const k in SIPARISCI) {
    const l = s.gir.filter(x => x.k === k); if (!l.length || s.sip.filter(x => x.k === k).length >= 2 || c.rnd() > .09) continue;
    const x = sec(l, c), T = IS[k], kap = Math.max(kapasite(x), T.isci * .6), gun = 8 + Math.floor(c.rnd() * 14), adet = Math.max(3, r0(kap * .8 * gun * ara(.45, .95, c))), f = T.f * s.eko.P * ara(.84, 1.02, c) * s.eko.sek[T.sektor];
    s.sip.push({ id: ++s.n, k, bot: sec(SIPARISCI[k], c), ad: sec(SIP_AD[k], c), adet, f: f > 400 ? r0(f) : +f.toFixed(1), gun, son: s.g + 16 });
  }
}
function ihaleAc(s, mal, tur, f) { (s.sirada ||= []).push({ mal, tur, f }); if (s.sirada.length > 5) s.sirada.shift(); }
function ihaleGun(s, c) {
  const h = s.ihale;
  if (!h) {
    if (!s.oy.length) return; const q = s.sirada?.shift(); if (!q) return;
    s.ihale = { id: ++s.n, ...q, m: yuv(q.f * .55), kim: null, bot: null, son: s.g + 22 }; s.gizli.ihale = q.f * ara(.72, 1.02, c); akis(s, `İcra ihalesi açıldı: ${ihaleAd(s.ihale)}`, null, 1); return;
  }
  if (s.g >= h.son) {
    if (h.kim) { const p = oyuncu(s, h.kim); p.def['İş alımı'] = (p.def['İş alımı'] || 0) - h.m; const x = h.mal; x.s = p.id; x.pay = {}; s.gir.push(x); akis(s, `${p.ad}, ihaleden ${ihaleAd(h)} aldı: ${tl(h.m)}`, p.id, 1); bil(s, p, `İhaleyi kazandın: ${ihaleAd(h)}`); } else akis(s, `İhale bitti: ${ihaleAd(h)} ${h.bot ? BOT[h.bot].ad + ' kazandı' : 'satılmadı'}`);
    s.ihale = null; return;
  }
  if ((h.kim || !h.bot) && c.rnd() < .5) { const m = yuv(h.m * ara(1.02, 1.07, c)); if (m < s.gizli.ihale) { iade(s, `${BOT.ferhat.ad} seni geçti`); h.m = m; h.kim = null; h.bot = sec(['ferhat', 'cevdet'], c); } }
}
const iade = (s, y) => { const h = s.ihale; if (h.kim) { const p = oyuncu(s, h.kim); p.nakit += h.m; bil(s, p, `İhalede geçildin, paran iade edildi`); } };
export const ihaleAd = h => h.mal.ad;
function haciz(s, p, c) {
  if (p.vadeli) { para(p, p.vadeli, 'Haciz'); p.vadeli = 0; } for (const k in p.yat) if (p.nakit < 0) { para(p, p.yat[k].a * s.eko.fiyat[k] * .95, 'Haciz'); delete p.yat[k]; }
  for (const x of isleri(s, p.id).sort((a, b) => girDeger(s, a) - girDeger(s, b))) if (p.nakit < 0) { const d = girDeger(s, x), pay = 1 - Object.values(x.pay).reduce((a, b) => a + b, 0) / 100; para(p, d * .65 * pay + Math.min(0, x.kasa), 'Haciz'); for (const o in x.pay) para(oyuncu(s, o), d * .65 * x.pay[o] / 100, 'Ortaklık'); s.gir = s.gir.filter(y => y !== x); s.teklif = s.teklif.filter(q => q.mal !== x.id); x.kasa = 0; x.sip = null; x.pay = {}; ihaleAc(s, x, 'gir', d); akis(s, `${p.ad} için haciz: ${x.ad} ihaleye gidiyor`, p.id, 1); }
  p.gecikme = 1; p.skor = Math.max(0, p.skor - 150); if (p.nakit < 0) iflas(s, p);
}
export const iflasOlur = (s, p) => p.nakit < 0 && servet(s, p) < 0;
function iflas(s, p) {
  for (const x of isleri(s, p.id)) { x.kasa = 0; x.sip = null; for (const o in x.pay) para(oyuncu(s, o), girDeger(s, x) * .5 * x.pay[o] / 100, 'Ortaklık'); x.pay = {}; ihaleAc(s, x, 'gir', girDeger(s, x)); } s.gir = s.gir.filter(x => x.s !== p.id);
  for (const x of s.gir) delete x.pay[p.id];
  if (s.ihale?.kim === p.id) { s.ihale.kim = null; s.ihale.bot = 'ferhat'; }
  s.teklif = s.teklif.filter(q => q.a !== p.id && q.b !== p.id); s.borc = s.borc.filter(b => b.b !== p.id);
  Object.assign(p, { nakit: r0(300000 * s.eko.P), vadeli: 0, yat: {}, kredi: [], konut: 0, en: 0, evIt: 0, tasit: 0, skor: 700, gecikme: 0, sicil: 4, itibar: Math.min(p.itibar, 0), paz: null }); p.say.iflas = (p.say.iflas || 0) + 1; bil(s, p, 'İflas ettin. Borçların silindi, bilgin ve yeteneklerin sende kaldı. Yeniden başla'); akis(s, `${p.ad} iflas etti, sıfırdan başlıyor`, p.id, 1);
}
function sonuc(s, p, x, c) {
  if (x.p) para(p, P(s, x.p), 'Hayat'); if (x.it) p.itibar += x.it; if (x.b) p.beden = kis(p.beden + x.b, 0, 100); if (x.z) p.zihin = kis(p.zihin + x.z, 0, 100); if (x.perf && p.is) p.is.perf = kis(p.is.perf + x.perf, 0, 100); if (x.en) p.enerji = kis(p.enerji + x.en, 0, 100); for (const k in x.xp || {}) xp(p, k, x.xp[k]);
  if (x.sonra && c) p.gec.push({ g: s.g + 3 + Math.floor(c.rnd() * 8), x: c.rnd() < x.sonra[0] ? x.sonra[1] : x.sonra[2] });
}

// ---- Pazarlık: bütün anlaşmalar aynı masada ----
const SOZ = { ac: ['Buyur, otur. Rakamım bu.', 'Hoş geldin. Lafı uzatmayalım.', 'Çayını iç, sonra konuşalım.'], kar: ['O olmaz ama bir adım atarım.', 'Ortada buluşalım.', 'Seni sevdim, bu kadar yaparım.'], son: ['Son sözüm bu, altına inmem.', 'Bundan sonrası bana zarar.'], sonA: ['Son sözüm bu, üstüne çıkmam.', 'Bütçem burada bitiyor.'], kus: ['Dalga mı geçiyorsun? Ciddi bir rakam söyle.', 'Ayıp oluyor ama.'], git: ['Benim işim var, sonra konuşuruz.'] };
function pazAc(s, p, o, c) {
  const B = BOT[o.bot], es = Math.max(.01, (o.es ?? 0) + B.esnek * ara(.5, 1.1, c) + sev(p, 'pazarlik') * .007 + (p.iliski[o.bot] || 0) * .0006 + p.itibar * .0002);
  p.paz = { tur: o.tur, ref: o.ref, bot: o.bot, yon: o.yon, ad: o.ad, adet: o.adet || 1, f: o.f, ilk: o.f, sabir: B.sabir, y: sec(SOZ.ac, c), ek: o.ek }; s.gizli.paz[p.id] = { rez: o.f * (1 - o.yon * es) }; return null;
}
const yuvF = f => f < 400 ? +f.toFixed(1) : yuv(f);
function pazTeklif(s, p, m, c) {
  const z = p.paz, rez = s.gizli.paz[p.id].rez, B = BOT[z.bot], y = z.yon; if (!(m > 0) || !isFinite(m)) return 'Geçerli bir rakam yaz';
  if ((z.f - m) * y <= 0) return pazBitir(s, p, z.f, c);
  const acik = Math.abs(z.f - rez) || 1, iyi = (m - rez) * y >= 0; xp(p, 'pazarlik', 4);
  if (iyi && c.rnd() < .25 + .75 * (1 - kis(Math.abs(z.f - m) / acik, 0, 1))) return pazBitir(s, p, m, c);
  const fark = (rez - m) * y / rez; z.sabir -= fark > .2 ? 2 : 1; if (fark > .2) iliski(p, z.bot, -3);
  if (z.sabir <= 0) { z.sabir = 0; if (Math.abs(z.f - rez) / rez < .01 || c.rnd() < .5) { p.kus[z.tur + z.ref] = s.g + 10; p.paz = null; bil(s, p, `${B.ad} masadan kalktı: "${sec(SOZ.git, c)}"`); return null; } }
  const hedef = iyi ? m : rez; z.f = yuvF(z.f + (hedef - z.f) * (z.sabir ? ara(.3, .6, c) : 1)); if ((z.f - rez) * y < 0) z.f = yuvF(rez); z.teklif = m; z.y = sec(fark > .2 ? SOZ.kus : z.sabir ? SOZ.kar : y > 0 ? SOZ.son : SOZ.sonA, c); return null;
}
function pazBitir(s, p, f, c) {
  const z = p.paz, e = ANLAS[z.tur](s, p, z, f, c); if (e) return e; p.paz = null; iliski(p, z.bot, 4); p.say.paz = (p.say.paz || 0) + 1; xp(p, 'pazarlik', 12); return null;
}
const ANLAS = {
  sip(s, p, z, f) { const i = s.sip.find(x => x.id === z.ref), x = gir(s, z.ek); if (!i) { p.paz = null; return 'Siparişi başkası aldı'; } if (!x || x.s !== p.id || x.sip) return 'Uygun iş yerin yok'; x.sip = { ad: i.ad, bot: i.bot, adet: i.adet, kalan: i.adet, f, bit: s.g + i.gun }; s.sip = s.sip.filter(q => q !== i); akis(s, `${p.ad}, ${BOT[i.bot].ad} ile anlaştı: ${i.ad}`, p.id, 1); return null; },
};
function isKur(s, p, k, semt) { const n = s.gir.filter(x => x.s === p.id && x.k === k).length + 1; s.gir.push({ id: 'g' + (++s.n), s: p.id, k, ad: `${IS[k].semtsiz ? '' : SEMT[semt].ad + ' '}${IS[k].ad}${n > 1 ? ' ' + n : ''}`, semt, sev: 1, ekip: [0, 0, 0], ops: {}, sorun: null, f: 1, rek: 0, kal: 75, stok: stoklu(k) ? IS[k].talep * 15 : 0, kasa: 0, oto: !stoklu(k), sig: false, mud: false, yuk: 0, bst: 0, pay: {}, sip: null, sat: 0, tal: 0, gec: [] }); akis(s, `${p.ad} iş kurdu: ${s.gir.at(-1).ad}`, p.id, 1); }
function krediEkle(s, p, tur, m, v) { m = r0(m); const pl = krediPlan(s, p, m, v), o = pl.oran; p.kredi.push({ id: ++s.n, tur, kalan: m, ilk: m, oran: o, vade: v, taksit: pl.taksit }); }

// ---- Hamleler: hata varsa Türkçe metin döner ve durum kaydedilmez ----
const tecAl = (p, x, n) => { (p.tec ||= {})[x.k] = (p.tec[x.k] || 0) + n; };
const yerles = (p, i) => { p.itibar += EV[i].it - (p.evIt || 0); p.evIt = EV[i].it; p.en = EV[i].en; };
const tam = Number.isInteger, H = {
  isegit(s, p) { if (!p.is) return 'Bir işin yok'; if (p.is.gitti) return 'Bugün işe gittin'; const yol = isYol(s, p), ene = isEnerji(s, p); if (p.enerji < ene) return 'Yorgunsun, enerjin dolsun'; p.enerji -= ene; p.is.gitti = 1; p.is.perf = Math.min(100, p.is.perf + (p.zihin < 30 ? 6 : 12)); const ms = MESLEK[p.is.k].masa; p.beden = Math.max(0, p.beden - (ms ? 3 : 7) - yol * .06); p.zihin = Math.max(0, p.zihin - (ms ? 6 : 3) - yol * .1); xp(p, MESLEK[p.is.k].xp, 28); xp(p, 'yonetim', MESLEK[p.is.k].masa ? 10 : 4); return null; },
  basvur(s, p) { if (p.is) return 'Zaten çalışıyorsun'; p.is = { k: 'memur', perf: 75, gitti: 0, ay: 0 }; akis(s, `${p.ad}, Kule Plaza\'da masabaşı işe başladı`, p.id, 1); return null; },
  etkinlik(s, p, h) { const A = AKTIVITE[h.k]; if (!A) return 'Geçersiz'; if (p.kus['ak' + h.k]) return 'Bunu yakında yaptın, biraz bekle'; const f = P(s, A.f); if (p.nakit < f) return 'Paran yetmiyor'; if (p.enerji < A.en) return 'Yorgunsun, enerjin dolsun'; if (f) para(p, -f, 'Sağlık ve gezi'); p.enerji -= A.en; p.beden = Math.min(100, p.beden + A.b); p.zihin = Math.min(100, p.zihin + A.z); if (A.it) p.itibar += A.it; if (A.xp) xp(p, A.xp, 20); p.kus['ak' + h.k] = s.g + A.bek; p.say.akt = (p.say.akt || 0) + 1; return null; },
  istifa(s, p) { if (!p.is) return 'Bir işin yok'; p.is = null; return null; },
  kurs(s, p, h, c) { const k = EGITIM[h.k]; if (!k || p.egitim.includes(h.k)) return 'Bu eğitimi aldın'; if (p.kurs) return 'Aynı anda bir eğitim alınır'; if (!uygun(p, k)) return 'Önce gereken eğitimi bitir'; const f = P(s, k.f); if (p.nakit < f) return 'Paran yetmiyor'; para(p, -f, 'Eğitim'); p.kurs = { k: h.k, bas: c.simdi, son: c.simdi + k.saat * 36e5 }; return null; },
  tasin(s, p, h) { if (h.i === p.konut) return 'Zaten buradasın'; const E = EV[h.i]; if (!E) return 'Geçersiz'; const dep = P(s, E.kira); if (h.i > 0 && p.nakit < dep) return 'Taşınmak için bir günlük kira gerekiyor'; if (h.i > 0) para(p, -dep, 'Taşınma'); p.konut = h.i; yerles(p, h.i); return null; },
  tasit(s, p, h) { const T = TASIT[h.i]; if (!T || h.i === p.tasit) return 'Geçersiz'; const f = P(s, T.f) - r0(TASIT[p.tasit].f * s.eko.P * .6); if (p.nakit < f) return 'Paran yetmiyor'; para(p, -f, 'Araba'); p.itibar += (T.it || 0) - (TASIT[p.tasit].it || 0); p.tasit = h.i; return null; },
  kur(s, p, h, c) {
    const T = IS[h.k]; if (!T || !SEMT[h.semt]) return 'Geçersiz'; if (!uygun(p, T)) return 'Önce gereken eğitimi bitir'; if (isleri(s, p.id).length >= girSinir(p)) return 'Daha fazla iş yönetemezsin, Yönetim yeteneğini geliştir';
    const f = kurF(s, h.k, h.semt); if (p.nakit < f) return 'Paran yetmiyor'; para(p, -f, 'İş kurma'); isKur(s, p, h.k, h.semt); return null;
  },
  topla(s, p, h) {
    const l = h.id ? [gir(s, h.id)].filter(x => x?.s === p.id) : isleri(s, p.id); let n = 0;
    for (const x of l) if (x.kasa > 0) { const v = r0(x.kasa * (p.egitim.includes('muhasebe') ? VERGI * .65 : VERGI)), net = x.kasa - v; let ben = net; for (const o in x.pay) { const q = r0(net * x.pay[o] / 100); ben -= q; para(oyuncu(s, o), q, 'Ortaklık'); } para(p, ben, 'İş yerleri'); n += ben; x.kasa = 0; xp(p, 'yonetim', 3); tecAl(p, x, 1); }
    if (!n) return 'Toplanacak para yok'; p.say.topla = (p.say.topla || 0) + 1; return null;
  },
  isayar(s, p, h) {
    const x = gir(s, h.id); if (x?.s !== p.id) return 'Bu iş senin değil';
    if (h.f != null) { if (!(h.f >= .6 && h.f <= 1.8)) return 'Geçersiz fiyat'; x.f = +(+h.f).toFixed(2); } if (h.isci != null) { if (!ELEMAN[h.i] || !tam(h.isci) || h.isci < 0 || ekipSay(x) - x.ekip[h.i] + h.isci > isciMax(x)) return 'Bu kadar eleman sığmaz'; x.ekip[h.i] = h.isci; } if (h.k != null) { const A = OPS[x.k].find(a => a.id === h.k); if (!A?.s[h.v]) return 'Geçersiz'; x.ops[A.id] = h.v; }
    if (h.rek != null) { if (!REKLAM[h.rek]) return 'Geçersiz'; x.rek = h.rek; } if (h.oto != null) x.oto = !stoklu(x.k) || !!h.oto; if (h.sig != null) x.sig = !!h.sig; if (h.mud != null) x.mud = !!h.mud; return null;
  },
  stok(s, p, h) { const x = gir(s, h.id); if (x?.s !== p.id || !stoklu(x.k)) return 'Stok tutulmuyor'; const n = Math.min(h.n, Math.floor(depo(x) - x.stok)); if (!(n > 0) || !tam(h.n)) return 'Depo dolu'; const f = r0(n * malF(s, x.k)); if (p.nakit < f) return 'Paran yetmiyor'; para(p, -f, 'Malzeme'); x.stok += n; return null; },
  ilgilen(s, p, h) { const x = gir(s, h.id); if (x?.s !== p.id) return 'Bu iş senin değil'; if (x.kal >= 99) return 'Her şey yolunda'; if (p.enerji < 10) return 'Yorgunsun, enerjin dolsun'; const f = IS[x.k].arac ? P(s, IS[x.k].kur * .006) : 0; if (p.nakit < f) return 'Bakım parası yetmiyor'; if (f) para(p, -f, 'Bakım'); p.enerji -= 10; x.kal = Math.min(100, x.kal + (IS[x.k].arac ? 40 : 24)); xp(p, 'yonetim', 6); tecAl(p, x, 4); return null; },
  coz(s, p, h) { const x = gir(s, h.id); if (x?.s !== p.id || !x.sorun) return 'Sorun kalmamış'; if (p.enerji < 5) return 'Yorgunsun, enerjin dolsun'; if (p.nakit < x.sorun.m) return 'Paran yetmiyor'; para(p, -x.sorun.m, 'Sorun masrafı'); p.enerji -= 5; x.kal = Math.min(100, x.kal + 3); x.sorun = null; tecAl(p, x, 8); p.say.coz = (p.say.coz || 0) + 1; return null; },
  buyut(s, p, h) { const x = gir(s, h.id); if (x?.s !== p.id) return 'Bu iş senin değil'; if (x.yuk) return 'Zaten büyüyor'; if (x.sev >= 5) return 'En üst seviyede'; const f = P(s, IS[x.k].kur * SEVIYE.f[x.sev]); if (p.nakit < f) return 'Paran yetmiyor'; para(p, -f, 'İş alımı'); x.yuk = s.g + SEVIYE.sure[x.sev]; return null; },
  issat(s, p, h) { const x = gir(s, h.id); if (x?.s !== p.id) return 'Bu iş senin değil'; if (x.sip) return 'Önce siparişi teslim et'; const m = girDeger(s, x) * .9 + x.kasa; let ben = m; for (const o in x.pay) { const q = m * x.pay[o] / 100; ben -= q; para(oyuncu(s, o), q, 'Ortaklık'); } para(p, ben, 'İş satışı'); s.gir = s.gir.filter(y => y !== x); s.teklif = s.teklif.filter(q => q.mal !== x.id); akis(s, `${p.ad}, ${x.ad} işini devretti`, p.id, 1); return null; },
  sip(s, p, h, c) { const i = s.sip.find(x => x.id === h.id), x = gir(s, h.gir); if (!i) return 'Siparişi başkası aldı'; if (x?.s !== p.id || x.k !== i.k) return 'Uygun iş yerin yok'; if (x.sip) return 'Bu iş yerinde zaten sipariş var'; if (p.paz) return 'Önce masadaki pazarlığı bitir'; if (p.kus['sip' + i.id]) return 'Müşteri seninle görüşmek istemiyor'; return pazAc(s, p, { tur: 'sip', ref: i.id, bot: i.bot, yon: -1, f: i.f, adet: i.adet, ad: `${i.ad}, birim fiyat`, ek: x.id }, c); },
  teklif(s, p, h, c) { return p.paz ? pazTeklif(s, p, +h.m, c) : 'Masada kimse yok'; }, anlas(s, p, h, c) { return p.paz ? pazBitir(s, p, p.paz.f, c) : 'Masada kimse yok'; },
  kalk(s, p) { if (p.paz) { const z = p.paz; if (z.teklif) p.kus[z.tur + z.ref] = s.g + 3; p.paz = null; } return null; },
  kredi(s, p, h) { if (!tam(h.m) || h.m < 1000 || !KREDI_VADE.includes(h.v)) return 'Geçersiz tutar'; if (h.m > krediSinir(s, p, 'ihtiyac', h.v)) return 'Banka bu kadar vermiyor'; krediEkle(s, p, 'ihtiyac', h.m, h.v); para(p, h.m, 'Çekilen kredi'); iliski(p, 'nermin', 1); return null; },
  kapat(s, p, h) { const k = p.kredi.find(k => k.id === h.id); if (!k) return 'Kredi yok'; if (p.nakit < k.kalan) return 'Paran yetmiyor'; para(p, -k.kalan, 'Kredi kapama'); p.kredi = p.kredi.filter(x => x !== k); p.skor = Math.min(1900, p.skor + 20); return null; },
  yapilandir(s, p, h) { const k = p.kredi.find(k => k.id === h.id); if (!k) return 'Kredi yok'; if (k.yap) return 'Bu kredi bir kez uzatıldı'; if (p.sicil) return 'Banka kabul etmiyor'; const q = krediPlan(s, p, k.kalan, 44); if (q.taksit >= k.taksit) return 'Uzatmak taksiti düşürmüyor'; Object.assign(k, { yap: 1, vade: 44, taksit: q.taksit, oran: q.oran }); return null; },
  vadeli(s, p, h) { if (!tam(h.m) || !h.m) return 'Geçersiz tutar'; if (h.m > 0 && p.nakit < h.m) return 'Paran yetmiyor'; if (h.m < 0 && p.vadeli < -h.m) return 'Mevduatında bu kadar yok'; p.nakit -= h.m; p.vadeli += h.m; return null; },
  al(s, p, h, c) { const f = YATIRIM[h.k] && canli(s, h.k, c.simdi); if (!f || !tam(h.m) || h.m < 100) return 'En az 100₺ yaz'; if (p.nakit < h.m) return 'Paran yetmiyor'; const a = h.m * (1 - komisyon(p)) / f, y = p.yat[h.k] ||= { a: 0, m: 0 }; p.nakit -= h.m; y.a += a; y.m += h.m; p.say.yat = (p.say.yat || 0) + 1; xp(p, 'finans', Math.min(12, 2 + h.m / 5000 / s.eko.P)); return null; },
  sat(s, p, h, c) { const y = p.yat[h.k], o = h.o; if (!y || !(o > 0 && o <= 1)) return 'Satacak bir şey yok'; const g = r0(y.a * o * canli(s, h.k, c.simdi) * (1 - komisyon(p))), m = y.m * o; p.nakit += r0(m); para(p, g - r0(m), 'Yatırım kârı'); y.a *= 1 - o; y.m *= 1 - o; if (o === 1 || y.a * s.eko.fiyat[h.k] < 1) delete p.yat[h.k]; return null; },
  ihale(s, p, h) { const i = s.ihale; if (!i || i.id !== h.id) return 'İhale bitmiş'; if (i.kim === p.id) return 'En yüksek teklif zaten senin'; if (!tam(h.m) || h.m < i.m * 1.01) return 'Teklif geride kaldı'; if (isleri(s, p.id).length >= girSinir(p)) return 'Daha fazla iş yönetemezsin'; if (p.nakit < h.m) return 'Paran yetmiyor'; iade(s); p.nakit -= h.m; i.m = h.m; i.kim = p.id; i.bot = null; if (i.son - s.g < 3) i.son = s.g + 3; return null; },
  olay(s, p, h, c) { const o = p.olay.find(o => o.id === h.id), x = o && OLAY[o.j].s[h.i]; if (!x) return 'Geçersiz'; if (x[1].p < 0 && p.nakit < -P(s, x[1].p)) return 'Paran yetmiyor'; if (x[1].en < 0 && p.enerji < -x[1].en) return 'Enerjin yetmiyor'; p.olay = p.olay.filter(q => q !== o); sonuc(s, p, x[1], c); return null; },
  gorev(s, p, h) { const g = GOREV[h.i]; if (!g || p.gorev.includes(h.i) || !g[1](s, p)) return 'Henüz tamamlanmadı'; para(p, P(s, g[2]), 'Hedef ödülü'); p.gorev.push(h.i); return null; },
  // Arkadaşlar arası
  oner(s, p, h) {
    const b = oyuncu(s, h.b); if (!b || b === p) return 'Arkadaşını seç'; if (!tam(h.m) || h.m < 1 || h.m > 1e12) return 'Geçersiz tutar'; if (s.teklif.filter(q => q.a === p.id).length >= 5) return 'Çok fazla bekleyen teklifin var'; const q = { id: ++s.n, g: s.g, a: p.id, b: b.id, tur: h.tur, m: h.m };
    if (h.tur === 'borcver' || h.tur === 'borcal') { if (!(h.oran >= 0 && h.oran <= 15) || ![3, 6, 12, 24].includes(h.v)) return 'Geçersiz koşul'; q.oran = +h.oran; q.v = h.v; if (h.tur === 'borcver' && p.nakit < h.m) return 'Paran yetmiyor'; }
    else if (h.tur === 'ortak') { const x = gir(s, h.mal); if (x?.s !== p.id) return 'İş yerini seç'; if (!tam(h.pay) || h.pay < 5 || Object.values(x.pay).reduce((a, c) => a + c, 0) + h.pay > 49) return 'Ortaklara en çok %49 verilir'; q.mal = x.id; q.pay = h.pay; }
    else if (h.tur === 'satis') { const x = gir(s, h.mal); if (x?.s !== p.id) return 'Satılacak malı seç'; if (x.sip || Object.keys(x.pay || {}).length) return 'Ortağı ya da siparişi olan iş satılamaz'; q.mal = x.id; }
    else return 'Geçersiz'; s.teklif.push(q); bil(s, b, `${p.ad} sana bir teklif yolladı`); return null;
  },
  yanit(s, p, h) {
    const q = s.teklif.find(q => q.id === h.id); if (!q || (q.b !== p.id && q.a !== p.id)) return 'Teklif artık yok'; const a = oyuncu(s, q.a), b = oyuncu(s, q.b);
    if (!h.e) { s.teklif = s.teklif.filter(x => x !== q); if (q.b === p.id) bil(s, a, `${b.ad} teklifini geri çevirdi`); return null; } if (q.b !== p.id) return 'Bunu arkadaşın onaylar';
    if (q.tur === 'borcver' || q.tur === 'borcal') { const v = q.tur === 'borcver' ? a : b, al = v === a ? b : a; if (v.nakit < q.m) return `${v.ad} bu parayı karşılayamıyor`; para(v, -q.m, 'Verilen borç'); para(al, q.m, 'Alınan borç'); s.borc.push({ id: ++s.n, a: v.id, b: al.id, kalan: q.m, ilk: q.m, oran: q.oran, vade: q.v, taksit: q.oran ? taksitHesap(q.m, q.oran, q.v) : Math.ceil(q.m / q.v) }); akis(s, `${v.ad}, ${al.ad} oyuncusuna ${tl(q.m)} borç verdi`, v.id, 1); }
    else { if (b.nakit < q.m) return 'Paran yetmiyor'; const x = gir(s, q.mal); if (x?.s !== a.id) return 'Mal el değiştirmiş';
      if (q.tur === 'ortak') { if (Object.values(x.pay).reduce((m, c) => m + c, 0) + q.pay > 49) return 'Hisse kalmamış'; para(b, -q.m, 'Ortaklık'); para(a, q.m, 'Ortaklık'); x.pay[b.id] = (x.pay[b.id] || 0) + q.pay; akis(s, `${b.ad}, ${x.ad} işine %${q.pay} ortak oldu`, b.id, 1); }
      else { if (x.sip || Object.keys(x.pay || {}).length) return 'Bu iş şu an devredilemez'; if (x.k && isleri(s, b.id).length >= girSinir(b)) return 'Daha fazla iş yönetemezsin'; para(b, -q.m, 'İş alımı'); para(a, q.m + Math.max(0, x.kasa), 'Mal satışı'); x.kasa = 0; x.s = b.id; akis(s, `${a.ad}, ${x.ad} işini ${b.ad} oyuncusuna sattı: ${tl(q.m)}`, a.id, 1); } }
    a.say.ark = (a.say.ark || 0) + 1; b.say.ark = (b.say.ark || 0) + 1; s.teklif = s.teklif.filter(x => x !== q && (q.tur !== 'satis' || x.mal !== q.mal)); bil(s, a, `${b.ad} teklifini kabul etti`); return null;
  },
  ortakcik(s, p, h) { const x = gir(s, h.id); if (!x?.pay[p.id]) return 'Ortak değilsin'; const sa = oyuncu(s, x.s), m = r0(girDeger(s, x) * x.pay[p.id] / 100 * .9); if (sa.nakit < m) return `${sa.ad} payını alacak paraya sahip değil`; para(sa, -m, 'Ortaklık'); para(p, m, 'Ortaklık'); delete x.pay[p.id]; akis(s, `${p.ad}, ${x.ad} ortaklığından ayrıldı`, p.id, 1); return null; },
  mesaj(s, p, h) { const y = String(h.y || '').trim().replace(/\s+/g, ' ').slice(0, 140); if (!y) return 'Boş mesaj'; (s.sohbet ||= []).push({ n: ++s.n, p: p.id, y }); if (s.sohbet.length > 40) s.sohbet.shift(); return null; },
  yuz(s, p, h) { if (!tam(h.i) || h.i < 0 || h.i > 7) return 'Geçersiz'; p.yuz = h.i; return null; },
  iflas(s, p) { if (!iflasOlur(s, p)) return 'Borcunu ödeyecek malın var, iflas edemezsin'; iflas(s, p); return null; }, gir() { return null; },
};
export function uygula(s, pid, h, c) { const p = oyuncu(s, pid); if (!p) return 'Bu şehirde değilsin'; if (!Object.hasOwn(H, h?.t)) return 'Bilinmeyen hamle'; for (const k in h) if (typeof h[k] === 'string' && k !== 'y' && (h[k] in Object.prototype || h[k].length > 20) || h[k] && typeof h[k] === 'object') return 'Geçersiz istek'; for (const k of ['i', 'semt', 'rek']) if (h[k] != null && !tam(h[k])) return 'Geçersiz istek'; const d = p.son; p.son = c.simdi; if (c.simdi - d > DONMA) bil(s, p, 'Uzun süre yoktun, hesabın donduruldu. Kaldığın yerden devam'); return H[h.t](s, p, h, c); }
export const HAMLE = Object.keys(H);
