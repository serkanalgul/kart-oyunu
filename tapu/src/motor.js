// Oyun kuralları. Sunucu, telefon ve testler aynı dosyayı kullanır. Zar yalnız sunucuda atılır.
import { KARE, GRUP, KART, KATSAYI, HATKIRA, HATLAR, KURUMLAR, grupKare } from './tahta.js';
export const AYAR = { bitis: [40, 150, 300, 0], bekleme: [60, 180, 600, 0], para: [1500, 2000, 2500] };
export const MAAS = 200, KEFALET = 50, KK_PARA = 400, INSAAT = 2, TAS = 8, EN_COK = 8;
const SON_OLAY = 60, tl = Math.round, on = x => Math.floor(x / 10) * 10;

export const bul = (s, id) => s.oyuncular.find(p => p.id === id);
export const aktif = s => s.oyuncular.filter(p => !p.batik);
export const simdiki = s => s.oyuncular[s.sira];
export const mulkleri = (s, id) => Object.keys(s.mulk).filter(i => s.mulk[i].s === id).map(Number);
export const grupTam = (s, id, g) => grupKare(g).every(i => s.mulk[i]?.s === id);
const grupKatli = (s, i) => KARE[i].t === 'mulk' && grupKare(KARE[i].g).some(x => s.mulk[x]?.k > 0);
export function servet(s, p) {
  let w = p.para - p.kredi;
  for (const i of mulkleri(s, p.id)) { const m = s.mulk[i]; w += m.i ? KARE[i].f / 2 : KARE[i].f; if (m.k) w += m.k * GRUP[KARE[i].g].kat; }
  return tl(w);
}
export const krediSiniri = (s, p) => 300 + Math.floor(mulkleri(s, p.id).reduce((a, i) => a + KARE[i].f, 0) * .3 / 50) * 50;
// Elden çıkarılabilecek her şeyle toplanabilecek para
export const toplanabilir = (s, p) => mulkleri(s, p.id).reduce((a, i) => { const m = s.mulk[i]; return a + (m.i ? 0 : KARE[i].f / 2) + (m.k ? m.k * GRUP[KARE[i].g].kat / 2 : 0); }, Math.max(0, krediSiniri(s, p) - p.kredi));
export const cokuyor = (s, p) => p.para < 0 && p.para + toplanabilir(s, p) < 0;
export const geriAl = i => tl(KARE[i].f * .55);
// Sınırsız oyun da bir gün bitsin: 150. turdan sonra arsa kiraları her 50 turda bir kat daha artar
export const zam = s => s.ayar.bitis || s.raund <= 150 ? 1 : 1 + Math.floor((s.raund - 150) / 10) * .2;
export function kira(s, i, zar = 7) {
  const k = KARE[i], m = s.mulk[i]; if (!m || m.i) return 0;
  if (k.t === 'hat') return HATKIRA[HATLAR.filter(x => s.mulk[x]?.s === m.s).length];
  if (k.t === 'kurum') return zar * (KURUMLAR.every(x => s.mulk[x]?.s === m.s) ? 10 : 4);
  let r = k.k * KATSAYI[m.k || 0]; if (!m.k && grupTam(s, m.s, k.g)) r *= 2;
  if (s.haber?.g === k.g) r *= s.haber.c;
  return tl(r * zam(s));
}
export function insaEdilir(s, p, i) {
  const k = KARE[i], m = s.mulk[i];
  if (k.t !== 'mulk' || m?.s !== p.id) return 'Bu arsa senin değil';
  if (!grupTam(s, p.id, k.g)) return 'Önce bu rengin tamamını topla';
  const g = grupKare(k.g);
  if (g.some(x => s.mulk[x].i)) return 'Bu renkte ipotekli arsa var';
  if (m.k >= 5) return 'Zaten gökdelen var';
  if (g.some(x => s.mulk[x].k < m.k)) return 'Önce diğer arsalara kat çık';
  if (simdiki(s) !== p || !['zar', 'son'].includes(s.asama)) return 'İnşaat kendi sıranda yapılır';
  if (s.insaat >= INSAAT) return `Bir sırada en çok ${INSAAT} kat çıkılır`;
  if (p.para < GRUP[k.g].kat) return 'Paran yetmiyor';
  return null;
}
export function katSatilir(s, p, i) {
  const m = s.mulk[i]; if (m?.s !== p.id || !m.k) return 'Satılacak kat yok';
  return grupKare(KARE[i].g).some(x => s.mulk[x].k > m.k) ? 'Önce yüksek binadan kat sat' : null;
}

export const yeniOyun = (ayar = {}) => ({
  ver: 1, durum: 'lobi', ayar: { bitis: AYAR.bitis.includes(ayar.bitis) ? ayar.bitis : 300, bekleme: AYAR.bekleme.includes(ayar.bekleme) ? ayar.bekleme : 180, para: AYAR.para.includes(ayar.para) ? ayar.para : 1500 },
  oyuncular: [], mulk: {}, sira: 0, raund: 0, asama: 'zar', zar: null, cift: 0, insaat: 0, kasa: 0, teklif: [], tn: 0, olay: [], on: 0, son: 0, mola: null, haber: null, ihale: null,
});
const olay = (s, t, x = {}) => { s.olay.push({ n: ++s.on, t, ...x }); if (s.olay.length > SON_OLAY) s.olay.splice(0, s.olay.length - SON_OLAY); };
export function oyuncuEkle(s, id, ad, bot = false) {
  if (bul(s, id)) return null;
  if (s.durum === 'bitti') return 'Bu oyun bitmiş';
  if (s.oyuncular.length >= EN_COK) return 'Oda dolu, en çok 8 kişi';
  const dolu = s.oyuncular.map(p => p.tas), tas = [...Array(TAS).keys()].find(i => !dolu.includes(i));
  // Sonradan gelen çok geride başlamasın: ortalama servetin yarısı ya da başlangıç parası, hangisi fazlaysa
  const a = aktif(s), ort = a.length ? a.reduce((x, p) => x + servet(s, p), 0) / a.length : 0;
  s.oyuncular.push({ id, ad, tas, bot, oto: false, dalgin: false, para: s.durum === 'oyun' ? Math.max(s.ayar.para, on(ort / 2)) : s.ayar.para, kredi: 0, yer: 0, tutuk: 0, kk: 0, batik: false, cikis: 0, muaf: 0 });
  olay(s, 'katildi', { p: id });
  return null;
}
const ver = (s, p, mik, ne) => { p.para += mik; olay(s, 'para', { p: p.id, m: mik, ne }); };
function sonAyar(s, c, ek = 0) {
  if (s.durum !== 'oyun') { s.son = 0; return; }
  const p = simdiki(s);
  s.son = p.bot || p.oto ? c.simdi + 1500 + ek : p.dalgin ? c.simdi + 8000 + ek : s.ayar.bekleme ? c.simdi + s.ayar.bekleme * 1000 : 0;
}
function siraGec(s, c) {
  const onceki = s.sira; let i = onceki;
  do { i = (i + 1) % s.oyuncular.length; } while (s.oyuncular[i].batik);
  if (i <= onceki) {
    if (s.ayar.bitis && s.raund >= s.ayar.bitis) return bitir(s);
    s.raund++;
    if (s.haber && s.raund >= s.haber.r) s.haber = null;
    if (s.raund % 8 === 0) { const g = Math.floor(c.rnd() * 8), iyi = c.rnd() < .6; s.haber = { g, c: iyi ? 1.5 : .5, r: s.raund + 4 }; olay(s, 'haber', { g, iyi }); }
  }
  s.sira = i; s.asama = 'zar'; s.cift = 0; s.insaat = 0; s.tekrar = false;
  olay(s, 'sira', { p: s.oyuncular[i].id });
}
export const siralama = s => [...s.oyuncular].sort((a, b) => (a.batik - b.batik) || (b.batik || 0) - (a.batik || 0) || servet(s, b) - servet(s, a));
function bitir(s) { s.durum = 'bitti'; s.ihale = null; s.teklif = []; s.mola = null; s.son = 0; olay(s, 'bitti', { p: siralama(s)[0].id }); }

function baslangicGec(s, p) {
  ver(s, p, MAAS, 'Maaş');
  if (p.kredi) ver(s, p, -Math.ceil(p.kredi * .1), 'Kredi faizi');
  const a = aktif(s); if (a.length < 2) return;
  const w = a.map(x => servet(s, x)), ort = w.reduce((x, y) => x + y, 0) / a.length, ben = servet(s, p);
  if (ben >= Math.max(...w) && ben > ort * 1.25) { const v = tl((ben - ort) * .25); ver(s, p, -v, 'Servet vergisi'); s.kasa += v; }
  else if (ben <= Math.min(...w) && ben < ort * .8) ver(s, p, Math.min(600, 100 + tl((ort - ben) * .15)), 'Mahalle desteği');
}
function yuru(s, p, hedef, geri = false) {
  const den = p.yer; p.yer = hedef; olay(s, 'yuru', { p: p.id, a: den, b: hedef, geri });
  if (!geri && hedef < den) baslangicGec(s, p);
}
function karakola(s, p) { olay(s, 'karakol', { p: p.id, a: p.yer }); p.yer = 7; p.tutuk = 1; s.cift = 0; s.asama = 'son'; }
function coz(s, p, c) {
  const i = p.yer, k = KARE[i], z = s.zar ? s.zar[0] + s.zar[1] : 7; s.asama = 'son';
  if (k.f && k.t !== 'vergi') {
    const m = s.mulk[i];
    if (!m) { s.asama = 'al'; return; }
    if (m.s === p.id || m.i) return;
    const e = bul(s, m.s), r = kira(s, i, z); if (!r) return;
    if (p.muaf && r >= 50) { p.muaf--; olay(s, 'muaf', { p: p.id, i, m: r }); return; }
    p.para -= r; e.para += r; olay(s, 'kira', { p: p.id, e: e.id, i, m: r });
  } else if (k.t === 'vergi') { ver(s, p, -k.f, k.ad); s.kasa += k.f; }
  else if (k.t === 'ceza') karakola(s, p);
  else if (k.t === 'cay') { if (s.kasa) { const x = s.kasa; s.kasa = 0; ver(s, p, x, 'Çay Bahçesi kumbarası'); } }
  else if (KART[k.t]) {
    const d = KART[k.t], j = Math.floor(c.rnd() * d.length), q = d[j]; olay(s, 'kart', { p: p.id, d: k.t, j });
    if (q.p) { ver(s, p, q.p, k.ad); if (q.p < 0) s.kasa -= q.p; }
    if (q.kart) p[q.kart]++;
    if (q.herkes) for (const o of aktif(s)) if (o !== p) { o.para -= q.herkes; p.para += q.herkes; }
    if (q.bakim) { const v = mulkleri(s, p.id).reduce((a, x) => { const kk = s.mulk[x].k || 0; return a + (kk === 5 ? q.bakim[1] : kk * q.bakim[0]); }, 0); if (v) { ver(s, p, -v, 'Çatı bakımı'); s.kasa += v; } }
    if (q.karakol) karakola(s, p);
    if (q.git != null) { yuru(s, p, q.git); coz(s, p, c); }
    if (q.geri) { yuru(s, p, (p.yer - q.geri + 40) % 40, true); coz(s, p, c); }
  }
}
const ciftBak = s => { if (s.asama === 'son' && s.cift > 0) { s.asama = 'zar'; s.tekrar = true; } };
function ihaleAc(s, i, c) { s.asama = 'ihale'; s.ihale = { i, m: 0, kim: null, son: c.simdi + 20000, bot: c.simdi + 1500, cekil: [] }; olay(s, 'ihale', { i }); }
function ihaleBitir(s, c) {
  const h = s.ihale; s.ihale = null;
  if (h.kim) { const p = bul(s, h.kim); p.para -= h.m; s.mulk[h.i] = { s: p.id, k: 0, i: 0 }; olay(s, 'aldi', { p: p.id, i: h.i, m: h.m, ihale: 1 }); } else olay(s, 'ihalebos', { i: h.i });
  s.asama = 'son'; ciftBak(s); sonAyar(s, c);
}
const ihaleyeUygun = s => aktif(s).filter(p => p.para >= s.ihale.m + 10 && p.id !== s.ihale.kim && !s.ihale.cekil.includes(p.id));
function teklifGecerli(s, t) {
  const a = bul(s, t.a), b = bul(s, t.b); if (!a || !b || a.batik || b.batik) return 'Oyuncu oyunda değil';
  for (const [l, p] of [[t.ver, a], [t.al, b]]) for (const i of l) { if (s.mulk[i]?.s !== p.id) return 'Mülk el değiştirmiş'; if (grupKatli(s, i)) return 'Üzerinde kat olan renk takas edilemez, önce katları sat'; }
  if (t.verP && a.para < t.verP) return `${a.ad} bu parayı karşılayamıyor`; if (t.alP && b.para < t.alP) return `${b.ad} bu parayı karşılayamıyor`;
  return null;
}
const bankaya = (s, l) => { for (const i of l) delete s.mulk[i]; s.teklif = s.teklif.filter(t => !teklifGecerli(s, t)); };
function batir(s, p, c) {
  const sirasi = simdiki(s) === p; bankaya(s, mulkleri(s, p.id));
  p.batik = s.on + 1; p.para = 0; p.kredi = 0; s.teklif = s.teklif.filter(t => t.a !== p.id && t.b !== p.id); olay(s, 'iflas', { p: p.id });
  if (s.ihale?.kim === p.id) { s.ihale.kim = null; s.ihale.m = 0; }
  if (aktif(s).length < 2) return bitir(s);
  if (sirasi) { s.ihale = null; siraGec(s, c); sonAyar(s, c); }
}

// Bir hamleyi uygular. Hata varsa Türkçe metin döner ve durum kaydedilmemelidir.
export function uygula(s, pid, h, c) {
  const p = bul(s, pid); if (!p) return 'Bu odada değilsin';
  const kurucu = s.oyuncular.find(x => !x.bot) === p, t = h?.t, tam = x => Number.isInteger(x);
  if (t === 'tepki') { if (!tam(h.e) || h.e < 0 || h.e > 7) return 'Geçersiz tepki'; if (c.simdi - (p.tz || 0) < 1000) return 'Biraz yavaş'; p.tz = c.simdi; olay(s, 'tepki', { p: pid, e: h.e }); return null; }
  if (s.durum === 'bitti') return 'Oyun bitti';
  if (s.durum === 'lobi') {
    if (t === 'tas') { if (!tam(h.i) || h.i < 0 || h.i >= TAS) return 'Geçersiz taş'; if (s.oyuncular.some(x => x !== p && x.tas === h.i)) return 'Bu taşı biri aldı'; p.tas = h.i; return null; }
    if (!kurucu) return 'Bunu yalnız odayı kuran yapabilir';
    if (t === 'ayar') { for (const k of Object.keys(AYAR)) if (AYAR[k].includes(h[k])) s.ayar[k] = h[k]; for (const x of s.oyuncular) x.para = s.ayar.para; return null; }
    if (t === 'bot') { const a = ['Bot Nuri', 'Bot Şükran', 'Bot Rıfat', 'Bot Cavidan', 'Bot Hilmi', 'Bot Müjgan', 'Bot Sabri'].find(a => !s.oyuncular.some(x => x.ad === a)); return oyuncuEkle(s, 'b' + (++s.tn), a, true); }
    if (t === 'botsil') { const i = s.oyuncular.findIndex(x => x.bot && x.id === h.id); if (i < 0) return 'Bot yok'; s.oyuncular.splice(i, 1); return null; }
    if (t === 'basla') {
      if (s.oyuncular.length < 2) return 'En az 2 oyuncu gerekli';
      const o = s.oyuncular; s.kurucu = pid; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(c.rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      s.durum = 'oyun'; s.raund = 1; s.sira = 0; olay(s, 'basla'); olay(s, 'sira', { p: o[0].id }); sonAyar(s, c); return null;
    }
    return 'Oyun henüz başlamadı';
  }
  const yonet = s.kurucu === pid;
  if (t === 'mola') { if (s.mola) return 'Oyun zaten molada'; s.mola = { p: pid, k: c.simdi }; olay(s, 'mola', { p: pid }); return null; }
  if (t === 'devam') {
    if (!s.mola) return null; const d = c.simdi - s.mola.k; s.mola = null; if (s.son) s.son += d; if (s.ihale) { s.ihale.son += d; s.ihale.bot += d; } for (const x of s.teklif) if (x.bot) x.bot += d;
    olay(s, 'devam', { p: pid }); return null;
  }
  if (s.mola) return 'Oyun molada, önce devam ettirin';
  if (t === 'oto') { const o = h.id ? bul(s, h.id) : p; if (!o || o.bot) return 'Oyuncu yok'; if (o !== p && !yonet) return 'Bunu yalnız odayı kuran yapabilir'; o.oto = !!h.a; o.dalgin = false; olay(s, 'oto', { p: o.id, a: o.oto }); if (simdiki(s) === o) sonAyar(s, c); return null; }
  if (t === 'bitir') { if (!yonet) return 'Oyunu yalnız odayı kuran bitirebilir'; bitir(s); return null; }
  if (p.batik) return 'Elendin, artık izleyicisin';
  if (!c.oto) { if (p.oto) p.oto = false; p.dalgin = false; }
  return hamle(s, p, h, c, tam);
}
function hamle(s, p, h, c, tam) {
  const t = h?.t, sen = simdiki(s) === p, i = h.i, m = tam(i) ? s.mulk[i] : null;
  switch (t) {
    case 'cekil': batir(s, p, c); return null;
    case 'kat': { const e = insaEdilir(s, p, tam(i) && KARE[i] ? i : 0); if (e) return e; p.para -= GRUP[KARE[i].g].kat; m.k++; s.insaat++; olay(s, 'kat', { p: p.id, i, k: m.k }); sonAyar(s, c); return null; }
    case 'katsat': { const e = katSatilir(s, p, i); if (e) return e; m.k--; p.para += GRUP[KARE[i].g].kat / 2; olay(s, 'katsat', { p: p.id, i, k: m.k }); return null; }
    case 'ipotek': if (m?.s !== p.id) return 'Bu senin değil'; if (m.i) return 'Zaten ipotekli'; if (grupKatli(s, i)) return 'Önce bu renkteki katları sat'; m.i = 1; p.para += KARE[i].f / 2; olay(s, 'ipotek', { p: p.id, i }); return null;
    case 'kaldir': if (m?.s !== p.id || !m.i) return 'İpotek yok'; if (p.para < geriAl(i)) return 'Paran yetmiyor'; m.i = 0; p.para -= geriAl(i); olay(s, 'kaldir', { p: p.id, i }); return null;
    case 'kredi': { const x = h.m; if (!tam(x) || x % 50 || x === 0) return 'Geçersiz tutar'; if (x > 0 && p.kredi + x > krediSiniri(s, p)) return 'Kredi sınırını aşıyor'; if (x < 0 && (-x > p.kredi || p.para < -x)) return 'Bu kadar ödeyemezsin'; p.kredi += x; p.para += x; olay(s, 'kredi', { p: p.id, m: x }); return null; }
    case 'konkordato': {
      if (!cokuyor(s, p)) return 'Henüz çökmedin, satacak ya da çekecek paran var'; if (p.kk) return 'Bu hakkını kullandın';
      const l = mulkleri(s, p.id); for (const x of l) s.mulk[x].k = 0;
      const git = l.sort((a, b) => KARE[b].f - KARE[a].f).slice(0, Math.ceil(l.length / 2)); bankaya(s, git);
      p.kk = 1; p.kredi = 0; p.para = KK_PARA; olay(s, 'konkordato', { p: p.id, a: git.length }); if (sen) sonAyar(s, c); return null;
    }
    case 'iflas': if (!cokuyor(s, p)) return 'Henüz iflas etmedin'; if (!p.kk) return 'Önce konkordato hakkın var'; batir(s, p, c); return null;
    case 'teklif': {
      const b = bul(s, h.b), ok = l => Array.isArray(l) && l.length <= 12 && new Set(l).size === l.length && l.every(tam), pa = x => tam(x) && x >= 0 && x <= 1e6;
      if (!b || b === p || !ok(h.ver) || !ok(h.al) || !pa(h.verP) || !pa(h.alP)) return 'Geçersiz teklif';
      if (!h.ver.length && !h.verP || !h.al.length && !h.alP) return 'İki taraf da bir şey vermeli'; if (!h.ver.length && !h.al.length) return 'En az bir mülk seç';
      const q = { id: ++s.tn, a: p.id, b: b.id, ver: h.ver, al: h.al, verP: h.verP, alP: h.alP, bot: b.bot || b.oto ? c.simdi + 2500 : 0 }, e = teklifGecerli(s, q); if (e) return e;
      s.teklif = s.teklif.filter(x => x.a !== p.id); s.teklif.push(q); olay(s, 'teklif', { p: p.id, b: b.id }); return null;
    }
    case 'yanit': {
      const q = s.teklif.find(x => x.id === h.id); if (!q || (q.b !== p.id && q.a !== p.id)) return 'Teklif artık yok'; if (h.e && q.b !== p.id) return 'Bunu karşı taraf onaylar';
      if (h.e) {
        const e = teklifGecerli(s, q); if (e) return e; const a = bul(s, q.a);
        for (const x of q.ver) s.mulk[x].s = p.id; for (const x of q.al) s.mulk[x].s = a.id; a.para += q.alP - q.verP; p.para += q.verP - q.alP;
        s.teklif = s.teklif.filter(x => x !== q && !teklifGecerli(s, x)); olay(s, 'takas', { p: a.id, b: p.id, ver: q.ver, al: q.al, verP: q.verP, alP: q.alP });
      } else { s.teklif = s.teklif.filter(x => x !== q); if (q.b === p.id) olay(s, 'red', { p: p.id, b: q.a }); }
      return null;
    }
    case 'artir': {
      const a = s.ihale; if (!a) return 'Açık artırma bitti'; if (!tam(h.m) || h.m < a.m + 10) return 'Teklif geride kaldı'; if (a.kim === p.id) return 'En yüksek teklif zaten senin'; if (p.para < h.m) return 'Paran yetmiyor';
      a.m = h.m; a.kim = p.id; a.cekil = a.cekil.filter(x => x !== p.id); a.son = Math.max(a.son, c.simdi + 10000); a.bot = c.simdi + 1300; olay(s, 'artir', { p: p.id, m: h.m }); if (!ihaleyeUygun(s).length) a.son = Math.min(a.son, c.simdi + 1500); return null;
    }
    case 'pas': { const a = s.ihale; if (!a) return null; if (a.kim === p.id) return 'En yüksek teklif senin'; if (!a.cekil.includes(p.id)) a.cekil.push(p.id); if (!ihaleyeUygun(s).length) ihaleBitir(s, c); return null; }
  }
  if (!sen) return 'Sıra sende değil';
  switch (t) {
    case 'zar': {
      if (s.asama !== 'zar') return 'Zar zaten atıldı'; if (p.para < 0) return 'Önce borcunu kapat';
      const a = 1 + Math.floor(c.rnd() * 6), b = 1 + Math.floor(c.rnd() * 6); s.zar = [a, b]; s.tekrar = false; olay(s, 'zar', { p: p.id, a, b });
      if (p.tutuk) {
        if (a === b) { p.tutuk = 0; olay(s, 'cikti', { p: p.id }); }
        else if (p.tutuk >= 3) { p.tutuk = 0; ver(s, p, -KEFALET, 'Kefalet'); s.kasa += KEFALET; }
        else { p.tutuk++; s.asama = 'son'; s.cift = 0; sonAyar(s, c, 1500); return null; }
        s.cift = 0;
      } else if (a === b) { if (++s.cift === 3) { karakola(s, p); sonAyar(s, c, 1500); return null; } } else s.cift = 0;
      yuru(s, p, (p.yer + a + b) % 40); coz(s, p, c); ciftBak(s); sonAyar(s, c, 1500 + (a + b) * 130); return null;
    }
    case 'kefalet': case 'cikis':
      if (!p.tutuk || s.asama !== 'zar') return 'Karakolda değilsin';
      if (t === 'cikis') { if (!p.cikis) return 'Kartın yok'; p.cikis--; } else { if (p.para < KEFALET) return 'Paran yetmiyor'; ver(s, p, -KEFALET, 'Kefalet'); s.kasa += KEFALET; }
      p.tutuk = 0; olay(s, 'cikti', { p: p.id }); sonAyar(s, c); return null;
    case 'al': { if (s.asama !== 'al') return 'Satın alınacak yer yok'; const f = KARE[p.yer].f; if (p.para < f) return 'Paran yetmiyor'; p.para -= f; s.mulk[p.yer] = { s: p.id, k: 0, i: 0 }; s.asama = 'son'; olay(s, 'aldi', { p: p.id, i: p.yer, m: f }); ciftBak(s); sonAyar(s, c); return null; }
    case 'alma': if (s.asama !== 'al') return 'Geçersiz'; ihaleAc(s, p.yer, c); sonAyar(s, c); return null;
    case 'son': if (s.asama !== 'son') return 'Sıra henüz bitmedi'; if (p.para < 0) return 'Önce borcunu kapat'; siraGec(s, c); sonAyar(s, c); return null;
  }
  return 'Bilinmeyen hamle';
}

// ---- Botlar ve dalgın oyuncular ----
function deger(s, pid, i) {
  const k = KARE[i], f = s.mulk[i]?.i ? k.f * .6 : k.f; if (k.t === 'hat') return f * (1 + .2 * HATLAR.filter(x => x !== i && s.mulk[x]?.s === pid).length);
  if (k.t === 'kurum') return f; const g = grupKare(k.g).filter(x => x !== i), n = g.filter(x => s.mulk[x]?.s === pid).length;
  return f * (n === g.length ? 2.3 : 1 + n * .35);
}
const yastik = s => Math.min(500, 100 + s.raund * 6);
function teklifIyi(s, t) {
  const b = bul(s, t.b); let al = t.verP, ve = t.alP; for (const i of t.ver) al += deger(s, b.id, i);
  for (const i of t.al) { ve += deger(s, b.id, i); const k = KARE[i]; if (k.t === 'mulk' && grupKare(k.g).every(x => x === i || s.mulk[x]?.s === t.a || t.al.includes(x))) ve += k.f * .9; }
  return al >= ve * 1.1 && b.para - t.alP >= 0;
}
export function botHamle(s, p, c) {
  const l = mulkleri(s, p.id);
  if (p.para < 0) {
    const kat = l.filter(i => !katSatilir(s, p, i)).sort((a, b) => KARE[a].f - KARE[b].f), ip = l.filter(i => !s.mulk[i].i && !grupKatli(s, i)).sort((a, b) => deger(s, p.id, a) - deger(s, p.id, b));
    if (cokuyor(s, p)) return { t: p.kk ? 'iflas' : 'konkordato' };
    if (ip.length) return { t: 'ipotek', i: ip[0] };
    const bos = Math.min(krediSiniri(s, p) - p.kredi, Math.ceil(-p.para / 50) * 50); if (bos >= 50) return { t: 'kredi', m: bos };
    return { t: 'katsat', i: kat[0] };
  }
  const y = yastik(s);
  if (s.asama === 'al') { const f = KARE[p.yer].f; return { t: p.para >= f && (p.para - f >= y * .4 || deger(s, p.id, p.yer) > f * 1.3) ? 'al' : 'alma' }; }
  if (s.asama === 'zar' && !s.tekrar || s.asama === 'son') {
    if (p.kredi >= 50 && p.para > y + 50) return { t: 'kredi', m: -Math.min(p.kredi, Math.floor((p.para - y) / 50) * 50) };
    const ip = l.filter(i => s.mulk[i].i && p.para - geriAl(i) > y).sort((a, b) => KARE[b].f - KARE[a].f); if (ip.length) return { t: 'kaldir', i: ip[0] };
    const in_ = l.filter(i => !insaEdilir(s, p, i) && p.para - GRUP[KARE[i].g].kat >= y).sort((a, b) => s.mulk[a].k - s.mulk[b].k || KARE[b].f - KARE[a].f); if (in_.length) return { t: 'kat', i: in_[0] };
  }
  if (s.asama === 'son') {
    if (!p.oto && !p.dalgin && p.bot && s.raund >= (p.tr || 0) && !s.teklif.some(t => t.a === p.id)) {
      for (const i of Object.keys(s.mulk).map(Number)) {
        const k = KARE[i], o = s.mulk[i].s; if (o === p.id || k.t !== 'mulk' || grupKatli(s, i) || !grupKare(k.g).every(x => x === i || s.mulk[x]?.s === p.id)) continue;
        const e = bul(s, o), m = Math.min(tl(k.f * (1.6 + c.rnd() * 1.2) / 10) * 10, p.para - 60), tk = l.filter(x => KARE[x].g !== k.g && !grupKatli(s, x) && KARE[x].t === 'mulk' && grupKare(KARE[x].g).some(q => q !== x && s.mulk[q]?.s === e.id))[0];
        p.tr = s.raund + 4 + Math.floor(c.rnd() * 4); if (tk != null) return { t: 'teklif', b: o, ver: [tk], al: [i], verP: Math.max(0, Math.min(tl(m / 20) * 10, p.para)), alP: 0 }; if (m > k.f) return { t: 'teklif', b: o, ver: [], al: [i], verP: m, alP: 0 };
      }
    }
    return { t: 'son' };
  }
  if (p.tutuk) return p.cikis ? { t: 'cikis' } : s.raund < 25 && p.para > 300 ? { t: 'kefalet' } : { t: 'zar' };
  return { t: 'zar' };
}
// Sıradaki otomatik işin zamanı (telefon bu saatte sunucuya "tik" yollar). burada: şu an bağlı insan sayısı
export function sonrakiTik(s, burada = 2) {
  if (s.durum !== 'oyun' || s.mola) return 0; const z = [];
  for (const t of s.teklif) if (t.bot) z.push(t.bot);
  if (s.ihale) { z.push(s.ihale.son); if (ihaleyeUygun(s).some(p => p.bot || p.oto)) z.push(s.ihale.bot); }
  else if (s.son) { const p = simdiki(s); if (p.bot || p.oto || burada >= 2) z.push(s.son); }
  return z.length ? Math.min(...z) : 0;
}
// Süresi gelen işi yapar; yapılacak iş yoksa false
export function tik(s, c) {
  const z = sonrakiTik(s, c.burada); if (!z || c.simdi < z) return false; const gec = c.simdi - z;
  const q = s.teklif.find(t => t.bot && t.bot <= c.simdi);
  if (q) { const b = bul(s, q.b); if (!(b.bot || b.oto)) q.bot = 0; else if (uygula(s, q.b, { t: 'yanit', id: q.id, e: !teklifGecerli(s, q) && teklifIyi(s, q) }, { ...c, oto: 1 })) s.teklif = s.teklif.filter(t => t !== q); return true; }
  if (s.ihale) {
    const a = s.ihale;
    // Herkes çıkmışken kalan artırma, biri dönünce hemen kapanmasın
    if (gec > 60000) { a.son = c.simdi + 20000; a.bot = c.simdi + 1500; return true; }
    if (c.simdi >= a.son) { ihaleBitir(s, c); return true; }
    a.bot = c.simdi + 1300; const b = ihaleyeUygun(s).filter(p => p.bot || p.oto); if (!b.length) return true;
    const p = b[Math.floor(c.rnd() * b.length)], ust = Math.min(deger(s, p.id, a.i) * .95, p.para - yastik(s) * .3), m = a.m + (a.m < 60 ? 20 : 10) * (1 + Math.floor(c.rnd() * 3));
    uygula(s, p.id, m <= ust ? { t: 'artir', m } : { t: 'pas' }, { ...c, oto: 1 }); return true;
  }
  const p = simdiki(s), oto = p.bot || p.oto;
  if (!oto && gec > 20000) { s.son = c.simdi + (s.ayar.bekleme || 180) * 1000; return true; }   // oda uyumuştu, süre baştan
  if (!oto && !p.dalgin) { p.dalgin = true; olay(s, 'dalgin', { p: p.id }); }
  const e = uygula(s, p.id, botHamle(s, p, c), { ...c, oto: 1 });
  if (e) { const k = { t: s.asama === 'al' ? 'alma' : s.asama === 'son' ? 'son' : 'zar' }; if (uygula(s, p.id, k, { ...c, oto: 1 })) s.son = c.simdi + 5000; }
  else if (s.durum === 'oyun' && simdiki(s) === p && s.son <= c.simdi) sonAyar(s, c);
  return true;
}
