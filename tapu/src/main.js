import { KARE, GRUP, KART, KATSAYI, HATKIRA, HATLAR, grupKare } from './tahta.js';
import * as M from './motor.js';
import { gonder, oku } from './ag.js';
import { cal, sesAcik, sesDegis } from './ses.js';

const $ = (q, k = document) => k.querySelector(q), esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), bekle = ms => new Promise(r => setTimeout(r, ms));
const para = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('tr-TR') + '₺';
const TAS = [['🐈', '#e07a3f'], ['🚐', '#4f9ad6'], ['🫖', '#c04a6c'], ['🧿', '#3cb6a4'], ['🐓', '#d9a520'], ['⚽', '#7c8b93'], ['🎩', '#7d5bb5'], ['🌶️', '#5f9e3c']];
const TEPKI = ['😂', '😭', '🔥', '🤝', '😡', '👏', '⏰', '🧿'];
const SIM = { dolmus: '🚐', vapur: '⛴️', metro: '🚇', ucak: '✈️', net: '📶', gaz: '🔥', fal: '☕', muhtar: '📜', vergi: '🧾', basla: '🏁', karakol: '🚓', cay: '🫖', ceza: '🚨' };
const BITIS = { 40: 'Kısa (1 saat)', 150: 'Yarım gün', 300: 'Tüm gün', 0: 'Sınırsız' }, BEKLEME = { 60: '1 dk', 180: '3 dk', 600: '10 dk', 0: 'Sınırsız' };
const renkli = i => KARE[i].t === 'mulk' ? GRUP[KARE[i].g].renk : '#4a4a46', simge = k => SIM[k.s || k.t];
const pul = (p, s = '') => `<span class="pul" style="--r:${TAS[p.tas][1]}${s}">${TAS[p.tas][0]}</span>`;
const depo = { al: (k, d) => { try { return JSON.parse(localStorage.getItem('tapu_' + k)) ?? d; } catch { return d; } }, yaz: (k, v) => { try { localStorage.setItem('tapu_' + k, JSON.stringify(v)); } catch { /* gizli sekme */ } } };

let oda = null;      // {kod, pid, anahtar, surum}
let S = null;        // ekranda görünen durum
let gelen = null;    // sıradaki yeni durum
let gorulen = 0, burada = [], fark = 0, oynuyor = false, mesgul = false, kopuk = false, kagit = null, konum = {}, soz = '', sonDegisim = Date.now(), sonTik = 0, nesil = 0;
const ben = () => S && M.bul(S, oda.pid), ad = id => esc(M.bul(S, id)?.ad ?? '?'), simdi = () => Date.now() + fark;
let bz; const bildir = t => { const b = $('#bildiri'); b.textContent = t; b.className = 'on'; clearTimeout(bz); bz = setTimeout(() => { b.className = ''; }, 2600); };

// ---- Giriş ----
function girisCiz() {
  oda = S = gelen = null; nesil++; kapat(); document.title = 'Tapu Tayfa';
  const k = new URLSearchParams(location.search).get('oda')?.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) || '', o = depo.al('odalar', []), ay = depo.al('ayar', { bitis: 300, bekleme: 180, para: 1500 });
  $('#app').innerHTML = `<main class="ekran"><h1 class="logo">Tapu<br><i>Tayfa</i></h1>
  <p class="not">Arsa al, kat çık, takas yap. Telefonu kapatsan da oyun kaldığı yerden sürer.</p>
  ${!k && o.length ? `<section class="kutu"><h2>Kaldığın yerden devam et</h2>${o.map(x => `<div class="sira"><button class="b ana" data-h="don" data-v="${esc(x.kod)}">${esc(x.kod)} · ${esc(x.ad)}</button><button class="b sade kucuk" style="flex:none" data-h="unut" data-v="${esc(x.kod)}" aria-label="${esc(x.kod)} odasını listeden kaldır">Kaldır</button></div>`).join('')}</section>` : ''}
  <div class="sira" style="align-items:end"><label class="sol">İsmin<input id="ad" maxlength="12" autocomplete="nickname" value="${esc(depo.al('ad', ''))}"></label><label style="width:112px">4 haneli PIN<input id="pin" inputmode="numeric" maxlength="4" autocomplete="off"></label></div>
  <p class="not">PIN'i unutma. Başka telefondan ya da ana ekrandan açarsan aynı isim ve PIN ile yerine dönersin.</p>
  <section class="kutu"><label>Oda kodu<input id="kod" maxlength="5" autocapitalize="characters" autocomplete="off" value="${esc(k)}" style="text-transform:uppercase;letter-spacing:.15em"></label><button class="b ana" data-h="gir">Odaya gir</button></section>
  ${k ? `<button class="b sade" data-h="temiz">Kendi odamı kuracağım</button>` : `<section class="kutu"><h2>Yeni oda kur</h2>${ayarlar(ay, 'yayar')}<button class="b" data-h="ac">Oda kur</button></section>`}</main>`;
}
const secim = (ne, d, l, h) => `<div class="sec" role="group">${l.map(([v, y]) => `<button class="${d === v ? 'on' : ''}" aria-pressed="${d === v}" data-h="${h}" data-k="${ne}" data-v="${v}">${y}</button>`).join('')}</div>`;
const ayarlar = (a, h) => `<div class="not">Oyunun uzunluğu</div>${secim('bitis', a.bitis, M.AYAR.bitis.map(x => [x, BITIS[x]]), h)}<div class="not">Sırası gelen oynamazsa ne kadar beklensin?</div>${secim('bekleme', a.bekleme, M.AYAR.bekleme.map(x => [x, BEKLEME[x]]), h)}<div class="not">Başlangıç parası</div>${secim('para', a.para, M.AYAR.para.map(x => [x, para(x)]), h)}`;
async function girisYap(is) {
  const a = $('#ad').value.trim(), p = $('#pin').value.trim(), k = $('#kod').value.trim().toUpperCase();
  if (a.length < 2) return bildir('İsmini yaz'); if (!/^\d{4}$/.test(p)) return bildir('PIN 4 rakam olmalı'); if (is === 'gir' && k.length !== 5) return bildir('Oda kodu 5 harf');
  depo.yaz('ad', a); const r = await istek({ is, ad: a, pin: p, kod: k, ayar: depo.al('ayar', undefined) }); if (!r) return;
  depo.yaz('odalar', [{ kod: r.kod, ad: a, pid: r.pid, anahtar: r.anahtar }, ...depo.al('odalar', []).filter(x => x.kod !== r.kod)].slice(0, 8)); baglan(r);
}
async function istek(b) {
  if (mesgul) return null; mesgul = true; document.body.classList.add('bekle');
  try { const r = await gonder(b); if (r.hata) { bildir(r.hata); return null; } return r; } catch { bildir('Bağlantı yok, tekrar dene'); return null; } finally { mesgul = false; document.body.classList.remove('bekle'); }
}
function baglan(o) { oda = { kod: o.kod, pid: o.pid, anahtar: o.anahtar, surum: 0 }; S = gelen = null; gorulen = 0; konum = {}; soz = ''; sonDegisim = Date.now(); history.replaceState(null, '', '?oda=' + o.kod); $('#app').innerHTML = '<main class="ekran"><h1 class="logo">Masa<br><i>kuruluyor</i></h1></main>'; yokla(++nesil); }

// ---- Eşitleme ----
function al(r) { if (r.simdi) fark = r.simdi - Date.now(); if (r.durum && r.surum > oda.surum) { oda.surum = r.surum; gelen = r.durum; sonDegisim = Date.now(); oynat(); } }
async function yokla(n) {
  while (n === nesil && oda) {
    if (!document.hidden) {
      try {
        const r = await oku(oda); if (n !== nesil) return;
        if (r.hata) { depo.yaz('odalar', depo.al('odalar', []).filter(x => x.kod !== oda.kod)); bildir('Bu oda artık yok'); return girisCiz(); }
        if (kopuk) { kopuk = false; bildir('Bağlantı geri geldi'); }
        const b = JSON.stringify(r.burada); if (b !== JSON.stringify(burada)) { burada = r.burada; if (S && !oynuyor) ciz(); } al(r);
      } catch { if (!kopuk && n === nesil) { kopuk = true; bildir('Bağlantı koptu, yeniden deneniyor'); } }
    }
    const d = Date.now() - sonDegisim; uyan = null; await new Promise(r => { uyan = r; setTimeout(r, document.hidden ? 4000 : d > 300000 ? 4000 : d > 40000 ? 2200 : 1100); });
  }
}
let uyan; document.addEventListener('visibilitychange', () => { if (!document.hidden) uyan?.(); });
setInterval(() => {
  if (!oda || !S || document.hidden || oynuyor || gelen) return;
  const z = M.sonrakiTik(S, burada.length), t = simdi(); sayac();
  // Aynı işi herkes birden istemesin: bağlı olanlar sırayla dener
  if (z && t > z + Math.max(0, burada.indexOf(oda.pid)) * 1100 && Date.now() - sonTik > 1600) { sonTik = Date.now(); const o = oda; gonder({ is: 'tik', kod: o.kod, anahtar: o.anahtar }).then(r => { if (oda === o && r.durum) al(r); }).catch(() => {}); }
}, 300);
function sayac() { const e = $('#sayac'); if (!e) return; const z = S.mola ? 0 : S.ihale ? S.ihale.son : S.son && burada.length >= 2 && !M.simdiki(S).bot ? S.son : 0, k = Math.max(0, Math.ceil((z - simdi()) / 1000)); e.textContent = z ? k > 90 ? Math.ceil(k / 60) + ' dk' : k + ' sn' : ''; }
async function hamle(h) { const o = oda, r = await istek({ is: 'hamle', kod: o.kod, anahtar: o.anahtar, h }); if (r && oda === o) al(r); return !!r; }

// ---- Canlandırma: yeni olaylar sırayla oynar, sonra ekran son duruma geçer ----
async function oynat() {
  if (oynuyor) return; oynuyor = true; const n = nesil;
  while (gelen && n === nesil) {
    const Y = gelen; gelen = null; const ilk = !S || S.durum !== Y.durum, ol = Y.olay.filter(o => o.n > gorulen), eskiSira = S?.durum === 'oyun' && M.simdiki(S).id; gorulen = Y.on;
    if (ilk) { S = Y; konum = Object.fromEntries(Y.oyuncular.map(p => [p.id, p.yer])); soz = ''; if (Y.durum === 'bitti') cal('bitti'); }
    else if (ol.length < 40) for (const o of ol) { try { await olayOynat(o, Y); } catch (e) { console.error(e); } if (n !== nesil) { oynuyor = false; return; } }
    S = Y; for (const p of Y.oyuncular) konum[p.id] = p.yer; ciz();
    if (Y.durum === 'oyun' && M.simdiki(Y).id === oda.pid && eskiSira !== oda.pid) { cal('sira'); document.title = 'Sıra sende!'; } else if (Y.durum !== 'oyun' || M.simdiki(Y).id !== oda.pid) document.title = 'Tapu Tayfa';
  }
  oynuyor = false;
}
function olayMetni(o) {
  const a = o.p && `<b>${ad(o.p)}</b>`, y = o.i != null && KARE[o.i].ad, m = o.m != null && para(Math.abs(o.m)), ls = l => l.map(i => KARE[i].ad);
  switch (o.t) {
    case 'katildi': return `${a} masaya oturdu`; case 'basla': return 'Oyun başladı'; case 'zar': return `${a} ${o.a} + ${o.b} attı${o.a === o.b ? ', çift!' : ''}`;
    case 'para': return o.m > 0 ? `${a}: ${o.ne}, ${m} aldı` : `${a}: ${o.ne}, ${m} ödedi`; case 'kira': return `${a}, ${ad(o.e)} oyuncusuna ${y} için ${m} kira ödedi`;
    case 'muaf': return `${a} muafiyet kartını kullandı, ${m} kirayı ödemedi`; case 'aldi': return `${a} ${y} tapusunu ${o.ihale ? 'açık artırmada ' : ''}${m} karşılığında aldı`; case 'kart': return `${a}: ${KART[o.d][o.j].y}`;
    case 'karakol': return `${a} Karakol'u boyladı`; case 'cikti': return `${a} Karakol'dan çıktı`; case 'ihale': return `${y} açık artırmaya çıktı`; case 'ihalebos': return `${y} satılamadı`; case 'artir': return `${a} ${m} verdi`;
    case 'kat': return `${a} ${y} arsasına ${o.k === 5 ? 'gökdelen dikti' : o.k + '. katı çıktı'}`; case 'katsat': return `${a} ${y} arsasından kat sattı`; case 'ipotek': return `${a} ${y} tapusunu ipotek etti`; case 'kaldir': return `${a} ${y} ipoteğini kaldırdı`;
    case 'kredi': return o.m > 0 ? `${a} ${m} kredi çekti` : `${a} ${m} kredi ödedi`; case 'konkordato': return `${a} konkordato ilan etti: borcu silindi, ${o.a} tapusunu kaybetti`; case 'iflas': return `${a} oyundan çekildi, tapuları bankaya döndü`;
    case 'teklif': return `${a}, ${ad(o.b)} oyuncusuna takas önerdi`; case 'red': return `${a}, ${ad(o.b)} oyuncusunun takasını reddetti`; case 'takas': return `${a} ile ${ad(o.b)} takas yaptı: ${[...ls(o.ver), o.verP ? para(o.verP) : ''].filter(Boolean).join(', ')} ↔ ${[...ls(o.al), o.alP ? para(o.alP) : ''].filter(Boolean).join(', ')}`;
    case 'haber': return o.iyi ? `Mahalle haberi: ${GRUP[o.g].ad} bölgesinde festival var, 4 tur kiralar yarı yarıya arttı` : `Mahalle haberi: ${GRUP[o.g].ad} bölgesinde yol çalışması var, 4 tur kiralar yarıya indi`;
    case 'mola': return `${a} mola verdi`; case 'devam': return `${a} oyunu devam ettirdi`; case 'dalgin': return `${a} ortada yok, sırası otomatik oynanıyor`; case 'oto': return o.a ? `${a} sırasını otomatiğe aldı` : `${a} geri döndü`; case 'bitti': return 'Oyun bitti';
  } return '';
}
const sozYaz = o => { const t = olayMetni(o); if (!t || o.t === 'sira') return; soz = t; const e = $('#soz'); if (e) e.innerHTML = t; };
function ucur(id, t, c) { const k = $(`.tas[data-p="${id}"]`), m = $('.tahta'); if (!k || !m) return; const a = k.getBoundingClientRect(), b = m.getBoundingClientRect(), e = document.createElement('div'); e.className = 'ucan ' + c; e.textContent = t; e.style.left = Math.min(a.left - b.left, b.width - 74) + 'px'; e.style.top = Math.max(20, a.top - b.top) + 'px'; m.append(e); setTimeout(() => e.remove(), 1300); }
async function olayOynat(o, Y) {
  if (!$('.tahta')) return; if (o.t !== 'tepki') sozYaz(o);
  const vur = () => { const k = $(`.kare[data-i="${o.i}"]`); k?.classList.remove('vur'); void k?.offsetWidth; k?.classList.add('vur'); };
  switch (o.t) {
    case 'zar': cal('zar'); document.querySelectorAll('.zar').forEach(z => z.classList.add('don')); await bekle(650); $('.zarlar').innerHTML = zar(o.a) + zar(o.b); await bekle(350); break;
    case 'yuru': { let x = o.a, n = 0; const uzak = (o.b - o.a + 40) % 40 > 12 && !o.geri; while (x !== o.b && n++ < 40) { x = (x + (o.geri ? 39 : 1)) % 40; konum[o.p] = x; taslar(); if (!uzak || n % 2) cal('adim'); await bekle(uzak ? 55 : 135); } await bekle(150); break; }
    case 'karakol': cal('karakol'); await bekle(300); konum[o.p] = 7; taslar(); await bekle(600); break;
    case 'para': cal(o.m > 0 ? 'kira' : 'eksi'); ucur(o.p, (o.m > 0 ? '+' : '') + para(o.m), o.m > 0 ? 'a' : 'e'); await bekle(650); break;
    case 'kira': cal(o.e === oda.pid ? 'kira' : 'eksi'); ucur(o.p, para(-o.m), 'e'); ucur(o.e, '+' + para(o.m), 'a'); vur(); await bekle(950); break;
    case 'kart': { cal('kart'); const e = document.createElement('div'); e.className = 'kart'; e.innerHTML = `<div class="sim">${SIM[o.d]}</div><b>${o.d === 'fal' ? 'Fal' : 'Muhtar'} · ${ad(o.p)}</b>${KART[o.d][o.j].y}`; $('.tahta').append(e); await bekle(o.p === oda.pid ? 2600 : 1900); e.remove(); break; }
    case 'aldi': cal('al'); S.mulk[o.i] = { ...Y.mulk[o.i] || { s: o.p, k: 0, i: 0 } }; kareler(); vur(); await bekle(600); break;
    case 'kat': cal('kat'); if (S.mulk[o.i]) S.mulk[o.i].k = o.k; kareler(); vur(); await bekle(600); break;
    case 'takas': cal('al'); await bekle(1500); break; case 'konkordato': case 'iflas': cal('eksi'); await bekle(1800); break; case 'haber': cal('kart'); await bekle(2000); break;
    case 'tepki': ucur(o.p, TEPKI[o.e], 't'); await bekle(200); break; case 'artir': cal('kira'); await bekle(150); break;
    case 'muaf': case 'cikti': case 'dalgin': case 'red': await bekle(900); break; default: await bekle(60);
  }
}

// ---- Masa ----
const yerXY = i => i <= 7 ? [7 - i, 13] : i <= 20 ? [0, 20 - i] : i <= 27 ? [i - 20, 0] : [7, i - 27];
const zar = n => `<div class="zar" role="img" aria-label="${n}">${[...Array(9).keys()].map(i => `<i class="${({ 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n]).includes(i) ? 'n' : ''}"></i>`).join('')}</div>`;
function kareIc(i) {
  const k = KARE[i], m = S.mulk[i], p = m && M.bul(S, m.s), alt = p ? `<span class="sahip" style="--r:${TAS[p.tas][1]}">${TAS[p.tas][0]}</span>` : k.f ? `<span class="f">${k.f}</span>` : '';
  if (k.t === 'mulk') return `<span class="bant" style="--g:${GRUP[k.g].renk}">${m?.k === 5 ? '<i class="gok"></i>' : '<i></i>'.repeat(m?.k || 0)}</span><span class="ad" style="font-size:${k.ad.length > 8 ? 10.5 : 12}px">${k.ad}</span>${alt}`;
  return `<span class="sim">${k.t === 'cay' && S.kasa ? '' : simge(k)}</span>${k.t === 'cay' && S.kasa ? `<b style="font-size:14px">${S.kasa}₺</b>` : ''}<span class="ad" style="font-size:${k.ad.length > 8 ? 10 : 11.5}px">${k.ad === 'Çay Bahçesi' ? 'Çay Bhç.' : k.ad}</span>${p ? alt : ''}`;
}
const kareler = () => document.querySelectorAll('.kare').forEach(e => { const i = +e.dataset.i, k = KARE[i]; e.className = `kare ${k.t === 'mulk' ? 'm' : ''} ${[0, 7, 20, 27].includes(i) ? 'kose' : ''} ${S.mulk[i]?.i ? 'ip' : ''} ${S.haber?.g === k.g && k.t === 'mulk' ? 'haber' : ''}`; e.innerHTML = kareIc(i); });
function taslar() {
  const g = {}; for (const p of M.aktif(S)) (g[konum[p.id] ?? p.yer] ||= []).push(p.id); const sira = S.durum === 'oyun' && M.simdiki(S).id;
  for (const p of S.oyuncular) {
    let e = $(`.tas[data-p="${p.id}"]`); if (p.batik) { e?.remove(); continue; }
    if (!e) { e = document.createElement('div'); e.dataset.p = p.id; e.innerHTML = pul(p); $('.tahta').append(e); }
    const y = konum[p.id] ?? p.yer, [c, r] = yerXY(y), l = g[y], j = l.indexOf(p.id), n = l.length; e.className = 'tas' + (sira === p.id ? ' sirada' : ''); e.style.transform = `translate(${c * 100}%,${r * 100}%)`;
    e.style.setProperty('--dx', (n > 1 ? (j % 3 - (Math.min(n, 3) - 1) / 2) * 11 : 0) + 'px'); e.style.setProperty('--dy', (n > 3 ? (Math.floor(j / 3) - .5) * 13 : 0) + 'px');
  }
}
function ciz() {
  if (!S) return; if (S.durum === 'lobi') return lobiCiz(); if (S.durum === 'bitti') return sonCiz();
  if (!$('.masa')) {
    $('#app').innerHTML = `<main class="masa"><header class="ust"><span class="sol" id="ust"></span><button data-h="mola">Mola</button><button data-h="ac-menu">Menü</button></header>
    <div class="tahta">${KARE.map((k, i) => { const [c, r] = yerXY(i); return `<button class="kare" data-h="kare" data-i="${i}" aria-label="${k.ad}" style="grid-area:${r + 1}/${c + 1}"></button>`; }).join('')}<section class="orta"><div class="oyuncular"></div><div class="sahne"><div class="zarlar"></div><div class="soz" id="soz"></div></div><div class="hamle"></div></section></div>
    <nav class="alt"><button data-h="ac-mulk">Tapularım</button><button data-h="ac-takas" id="btakas">Takas</button><button data-h="ac-kredi">Kredi</button><button data-h="ac-tepki">Tepki</button></nav></main>`;
  }
  const sira = M.simdiki(S);
  $('#ust').innerHTML = `Tur <b>${S.raund}${S.ayar.bitis ? '/' + S.ayar.bitis : ''}</b>${S.haber ? ` · ${GRUP[S.haber.g].ad} ${S.haber.c > 1 ? 'festivali ×1,5' : 'yol çalışması ×0,5'}` : ''}${M.zam(S) > 1 ? ` · kira zammı ×${M.zam(S).toLocaleString('tr-TR')}` : ''}`;
  $('.oyuncular').innerHTML = S.oyuncular.map(p => `<button class="oy ${p === sira ? 'on' : ''} ${p.batik ? 'batik' : ''} ${!p.bot && !burada.includes(p.id) ? 'yok' : ''}" data-h="ac-oyuncu" data-id="${p.id}">${pul(p)}<span class="sol"><span>${esc(p.ad)}${p.id === oda.pid ? ' (sen)' : ''}</span><span class="p ${p.para < 0 ? 'eksi' : ''}">${p.batik ? 'Elendi' : para(p.para)}</span></span></button>`).join('');
  $('.zarlar').innerHTML = S.zar ? zar(S.zar[0]) + zar(S.zar[1]) : zar(1) + zar(1); $('#soz').innerHTML = soz;
  $('#btakas').className = S.teklif.some(t => t.b === oda.pid) ? 'rozet' : ''; kareler(); taslar(); $('.hamle').innerHTML = hamleler(); sayac();
  const t = S.teklif.find(t => t.b === oda.pid); if (t && !t.bot && teklifGoster !== t.id && !kagit) { teklifGoster = t.id; ac('teklif'); } else if (kagit) kagitCiz(false);
}
let teklifGoster = 0;
const dug = (h, y, c = '', x = '') => `<button class="b ${c}" data-h="${h}" ${x}>${y}</button>`;
function hamleler() {
  const p = ben(), sira = M.simdiki(S), sen = p === sira, s = `<span id="sayac"></span>`;
  if (S.mola) return `<div class="ne">Oyun molada. Masa sizi bekliyor.</div>${dug('devam', 'Devam et', 'ana buyuk')}`;
  if (p.batik) return `<div class="ne">Elendin, maçı izliyorsun ${s}</div>`;
  if (S.ihale) {
    const a = S.ihale, k = KARE[a.i], lider = a.kim === p.id, cek = a.cekil.includes(p.id);
    return `<div class="ne">Açık artırma: <b>${k.ad}</b> (değeri ${para(k.f)})<br>${a.kim ? `En yüksek: <b>${ad(a.kim)} ${para(a.m)}</b>` : 'Henüz teklif yok'} · ${s}</div>${lider ? '<div class="ne">En yüksek teklif senin</div>' : `<div class="sira">${[10, 50, 100].map(x => dug('artir', para(a.m + x), 'ana kucuk', `data-v="${a.m + x}" ${p.para < a.m + x ? 'disabled' : ''}`)).join('')}</div>${cek ? '<div class="ne">Çekildin, istersen yine girebilirsin</div>' : dug('pas', 'Çekil', 'kucuk')}`}`;
  }
  const oto = p.oto ? `<div class="ne">Sıran otomatik oynanıyor</div>${dug('geri', 'Ben oynayacağım', 'ana')}` : ''; if (oto) return oto;
  if (p.para < 0) {
    const c = M.cokuyor(S, p);
    return `<div class="ne">${para(-p.para)} borcun var.${sen ? ' Kapatmadan devam edemezsin.' : ' Sıran gelene kadar kapat.'} ${sen ? s : ''}</div>${c ? p.kk ? dug('iflas', 'İflası kabul et', 'kotu') : `<div class="ne">Satacak bir şeyin kalmadı. Bir kereye mahsus borcun silinir, tapularının yarısı gider.</div>${dug('konkordato', 'Konkordato ilan et', 'ana')}` : `<div class="sira">${dug('ac-mulk', 'İpotek / sat', 'ana')}${dug('ac-kredi', 'Kredi çek')}</div>`}`;
  }
  if (!sen) return `<div class="ne">Sıra: <b>${esc(sira.ad)}</b> ${s}</div>`;
  if (S.asama === 'al') { const k = KARE[p.yer], y = p.para >= k.f; return `<div class="ne"><b>${k.ad}</b> satılık, sende ${para(p.para)} var ${s}</div>${y ? dug('al', `${para(k.f)} ver, satın al`, 'ana buyuk') : '<div class="ne">Paran yetmiyor. Kredi çekebilir ya da ipotek yapabilirsin.</div>'}<div class="sira">${dug('kare', 'Tapuya bak', 'kucuk', `data-i="${p.yer}"`)}${dug('alma', 'Artırmaya çıkar', 'kucuk')}</div>`; }
  if (S.asama === 'son') return `<div class="ne">Kat çıkabilir, takas yapabilirsin ${s}</div>${dug('son', 'Sırayı bitir', 'ana buyuk')}`;
  if (p.tutuk) return `<div class="ne">Karakoldasın. Çift atarsan çıkarsın, 3. denemede kefalet kesilir. ${s}</div>${dug('zar', 'Çift dene', 'ana buyuk')}<div class="sira">${dug('kefalet', `${M.KEFALET}₺ öde, çık`, 'kucuk', p.para < M.KEFALET ? 'disabled' : '')}${p.cikis ? dug('cikis', 'Kartı kullan', 'kucuk') : ''}</div>`;
  return `<div class="ne">${S.tekrar ? 'Çift attın, bir daha!' : 'Sıra sende'} ${s}</div>${dug('zar', 'Zar at', 'ana buyuk')}`;
}
function lobiCiz() {
  const p = ben(), k = S.oyuncular.find(x => !x.bot)?.id === oda.pid;
  $('#app').innerHTML = `<main class="ekran"><div class="bas"><div><div class="not">Oda kodu</div><div class="kod">${oda.kod}</div></div><button class="b sade kucuk" data-h="ev">Çık</button></div>
  ${dug('davet', 'Arkadaşlarına linki gönder', 'ana')}
  <section class="kutu"><h2>Taşını seç</h2><div class="taslar">${TAS.map((t, i) => `<button class="${p?.tas === i ? 'on' : ''}" aria-label="Taş ${t[0]}" data-h="tas" data-v="${i}" ${S.oyuncular.some(x => x !== p && x.tas === i) ? 'disabled' : ''}><span class="pul" style="--r:${t[1]};width:44px;height:44px;font-size:24px">${t[0]}</span></button>`).join('')}</div></section>
  <section class="kutu"><h2>Masadakiler (${S.oyuncular.length}/8)</h2>${S.oyuncular.map(x => `<div class="kisi">${pul(x)}<span class="sol">${esc(x.ad)}${x.id === oda.pid ? ' (sen)' : ''}</span>${x.bot && k ? dug('botsil', 'Kaldır', 'sade kucuk', `data-id="${x.id}" style="flex:none"`) : ''}</div>`).join('')}${k && S.oyuncular.length < 8 ? dug('bot', 'Bilgisayar oyuncusu ekle', 'sade kucuk') : ''}</section>
  <section class="kutu">${k ? ayarlar(S.ayar, 'ayar') : `<h2>Ayarlar</h2><div>${BITIS[S.ayar.bitis]} · bekleme ${BEKLEME[S.ayar.bekleme]} · ${para(S.ayar.para)} başlangıç</div>`}</section>
  ${k ? dug('basla', 'Oyunu başlat', 'ana', S.oyuncular.length < 2 ? 'disabled' : '') : '<p class="not">Odayı kuran oyunu başlatınca masa açılır.</p>'}${dug('ac-kural', 'Kurallar', 'sade kucuk')}</main>`; if (kagit) kagitCiz(false);
}
function sonCiz() { kapat(); const l = M.siralama(S); $('#app').innerHTML = `<main class="ekran"><h1 class="logo">${esc(l[0].ad)}<br><i>kazandı</i></h1><p class="not">${S.raund} tur sürdü. Sıralama toplam servete göre: para, tapular ve binalar, eksi kredi.</p><ol class="son">${l.map((p, i) => `<li>${pul(p)}<span>${i + 1}. ${esc(p.ad)}</span><span class="sag">${p.batik ? 'Elendi' : para(M.servet(S, p))}</span></li>`).join('')}</ol>${dug('ev', 'Ana sayfaya dön', 'ana')}</main>`; }

// ---- Kâğıtlar ----
let T = null; // hazırlanan takas
function ac(t, x = {}) { kagit = { t, ...x }; kagitCiz(true); } function kapat() { kagit = null; $('#kat').innerHTML = ''; }
function kagitCiz(yeni) {
  const f = KAGIT[kagit.t]?.(kagit); if (!f) return kapat(); const e = $('#kat .kagit'), y = e?.scrollTop || 0;
  if (!yeni && kagit.t === 'takas' && document.activeElement?.tagName === 'INPUT') return;
  $('#kat').innerHTML = `<section class="kagit" role="dialog" aria-modal="true"><div class="bas"><h2>${f[0]}</h2><button data-h="kapat">Kapat</button></div>${f[1]}</section>`; const g = $('#kat .kagit'); if (!yeni) { g.style.animation = 'none'; g.scrollTop = y; }
}
const satir = (i, h, x = '', on = false, kapa = false) => { const m = S.mulk[i]; return `<button class="satir ${on ? 'on' : ''}" style="--g:${renkli(i)}" data-h="${h}" data-i="${i}" ${x} ${kapa ? 'disabled' : ''} ${h === 'kare' ? '' : `aria-pressed="${on}"`}><span>${KARE[i].ad}${m?.i ? ' (ipotekli)' : m?.k ? m.k === 5 ? ' · gökdelen' : ` · ${m.k} kat` : ''}</span><span class="sag">${para(KARE[i].f)}</span></button>`; };
const dizili = id => M.mulkleri(S, id).sort((a, b) => (KARE[a].g ?? 20) - (KARE[b].g ?? 20) || a - b), katli = i => KARE[i].t === 'mulk' && grupKare(KARE[i].g).some(x => S.mulk[x]?.k);
const KAGIT = {
  kare: ({ i }) => {
    const k = KARE[i], m = S.mulk[i], p = ben(), o = m && M.bul(S, m.s), A = { basla: `Her geçişte ${M.MAAS}₺ maaş alırsın. Kredin varsa %10 faizi, en zenginsen servet vergisi burada kesilir. En geride olan mahalle desteği alır.`, karakol: 'Yalnızca ziyaretse bir şey olmaz. Tutukluysan çift atarak, kefaletle ya da kartla çıkarsın.', cay: `Vergi ve cezalar kumbarada birikir, buraya gelen hepsini alır. Şu an ${para(S.kasa)} var.`, ceza: 'Polis çevirmesi. Doğru Karakol\'a gidersin.', vergi: `Kumbaraya ${para(k.f)} ödersin.`, fal: 'Falcı bir kart çeker.', muhtar: 'Muhtar bir kart çeker.' };
    if (A[k.t]) return [k.ad, `<p>${A[k.t]}</p>`]; const z = M.zam(S) * (S.haber?.g === k.g ? S.haber.c : 1), sat = (a, b, on) => `<tr class="${on ? 'bu' : ''}"><td>${a}</td><td>${b}</td></tr>`, tam = o && k.t === 'mulk' && M.grupTam(S, o.id, k.g);
    const tablo = k.t === 'mulk' ? KATSAYI.map((c, j) => sat(j ? j === 5 ? 'Gökdelen' : j + ' kat' : 'Boş arsa', para(Math.round(k.k * c * z)), m && !m.i && m.k === j && !(j === 0 && tam))).join('').replace('</tr>', '</tr>' + sat('Boş arsa, rengin tamamı', para(Math.round(k.k * 2 * z)), m && !m.i && !m.k && tam)) : k.t === 'hat' ? [1, 2, 3, 4].map(n => sat(`${n} hat varsa`, para(HATKIRA[n]), o && HATLAR.filter(x => S.mulk[x]?.s === o.id).length === n)).join('') : sat('Tek kurum', 'zar × 4₺') + sat('İki kurum', 'zar × 10₺');
    let d = ''; if (o && o === p && S.durum === 'oyun') {
      const e = k.t === 'mulk' ? M.insaEdilir(S, p, i) : 1; d = (k.t === 'mulk' ? dug('kat', `${m.k === 4 ? 'Gökdelen dik' : 'Kat çık'} (${para(GRUP[k.g].kat)})`, 'ana', `data-i="${i}" ${e ? 'disabled' : ''}`) + (e ? `<p class="not">${e}</p>` : '') : '') + (m.k ? dug('katsat', `Kat sat (+${para(GRUP[k.g].kat / 2)})`, '', `data-i="${i}" ${M.katSatilir(S, p, i) ? 'disabled' : ''}`) : '') + (m.i ? dug('kaldir', `İpoteği kaldır (${para(M.geriAl(i))})`, 'ana', `data-i="${i}" ${p.para < M.geriAl(i) ? 'disabled' : ''}`) : !katli(i) ? dug('ipotek', `İpotek et (+${para(k.f / 2)}, kira alamazsın)`, '', `data-i="${i}"`) : '');
    } else if (o && !p.batik && !o.batik) d = dug('takas-iste', `${esc(o.ad)} oyuncusuna takas öner`, 'ana', `data-i="${i}"`);
    return [o ? `Sahibi: ${esc(o.ad)}` : 'Satılık', `<div class="senet" style="--g:${renkli(i)}"><div class="t">${k.ad}</div><table>${sat('Fiyatı', para(k.f))}${tablo}${k.t === 'mulk' ? sat('Kat maliyeti', para(GRUP[k.g].kat)) : ''}</table>${m?.i ? '<b>İpotekli: kira alınmaz</b>' : ''}</div>${d}`];
  },
  mulk: () => { const l = dizili(oda.pid), p = ben(); return ['Tapularım', `<p class="not">Servetin ${para(M.servet(S, p))}. Kat çıkmak, ipotek ya da satış için tapuya dokun.${p.cikis ? ` Karakoldan çıkış kartın: ${p.cikis}.` : ''}${p.muaf ? ` Kira muafiyetin: ${p.muaf}.` : ''}</p><div class="liste">${l.map(i => satir(i, 'kare')).join('') || '<p>Henüz tapun yok.</p>'}</div>`]; },
  oyuncu: ({ id }) => { const p = M.bul(S, id); if (!p) return null; const l = dizili(id); return [esc(p.ad), `<p>${para(p.para)} nakit, ${para(p.kredi)} kredi, toplam servet ${para(M.servet(S, p))}.${p.kk ? ' Konkordato hakkını kullandı.' : ''}${p.bot ? ' Bilgisayar oyuncusu.' : burada.includes(id) ? ' Şu an masada.' : ' Şu an masada değil.'}</p>${id !== oda.pid && !p.batik && !ben().batik ? dug('takas-kisi', 'Takas öner', 'ana', `data-id="${id}"`) : ''}${!p.bot && !p.batik && (id === oda.pid || S.kurucu === oda.pid) ? dug('oto', p.oto ? 'Otomatiği kapat' : id === oda.pid ? 'Ben yokken otomatik oyna' : 'Sırasını otomatiğe al', '', `data-id="${id}" data-v="${p.oto ? 0 : 1}"`) : ''}<div class="liste">${l.map(i => satir(i, 'kare')).join('') || '<p class="not">Tapusu yok.</p>'}</div>`]; },
  kredi: () => { const p = ben(), sn = M.krediSiniri(S, p), b = sn - p.kredi; return ['Banka kredisi', `<p>Borcun ${para(p.kredi)}, sınırın ${para(sn)}. Tapun arttıkça sınır yükselir. Başlangıç'tan her geçişte %10 faiz ödersin.</p><div class="sira">${[50, 100, 500].map(x => dug('kredi', '+' + para(x), 'ana kucuk', `data-v="${x}" ${b < x || p.batik ? 'disabled' : ''}`)).join('')}</div><h3>Geri öde</h3><div class="sira">${[50, 100, 500].map(x => dug('kredi', para(x), 'kucuk', `data-v="${-x}" ${p.kredi < x || p.para < x ? 'disabled' : ''}`)).join('')}</div>`]; },
  tepki: () => ['Tepki gönder', `<div class="tepkiler">${TEPKI.map((t, i) => `<button data-h="tepki" data-v="${i}">${t}</button>`).join('')}</div>`],
  menu: () => ['Menü', `${dug('davet', `Davet linki gönder (${oda.kod})`, 'ana')}${dug('ac-kural', 'Kurallar')}${dug('ac-gecmis', 'Neler oldu?')}${dug('ses', sesAcik() ? 'Sesi kapat' : 'Sesi aç')}${ben().batik ? '' : dug('ac-oyuncu', 'Ben yokken otomatik oyna', '', `data-id="${oda.pid}"`)}${dug('ev', 'Ana sayfaya dön (oyun kayıtlı kalır)')}${S.kurucu === oda.pid ? dug('ac-emin', 'Oyunu şimdi bitir', 'sade', 'data-v="bitir"') : ''}${ben().batik ? '' : dug('ac-emin', 'Oyundan tamamen çekil', 'sade', 'data-v="cekil"')}`],
  emin: ({ v }) => v === 'bitir' ? ['Oyun herkes için bitsin mi?', `<p>Şu anki servete göre sıralama açıklanır. Geri alınamaz.</p>${dug('evet', 'Evet, bitir', 'kotu', 'data-v="bitir"')}`] : ['Oyundan çekiliyor musun?', `<p>Tapuların bankaya döner ve bu oyuna geri giremezsin. Yalnızca ara vereceksen ana sayfaya dönmen yeterli.</p>${dug('evet', 'Evet, çekil', 'kotu', 'data-v="cekil"')}`],
  gecmis: () => ['Neler oldu?', `<div class="liste">${[...S.olay].reverse().map(olayMetni).filter(Boolean).map(t => `<p>${t}</p>`).join('')}</div>`],
  kural: () => ['Kurallar', `<h3>Amaç</h3><p>Seçilen tur sayısı bitince en zengin olan ya da tek başına ayakta kalan kazanır.</p><h3>Sıranda</h3><p>Zar at, gittiğin yer satılıksa al. Almazsan herkes açık artırmaya girer. Başkasının yerine gelirsen kira ödersin. Çift atan bir daha atar, üst üste 3 çift Karakol'a götürür.</p><h3>Kat çıkmak</h3><p>Bir rengin tamamını toplayınca kat çıkarsın. Bir sırada en çok ${M.INSAAT} kat çıkılır. 4 kattan sonra gökdelen gelir.</p><h3>Batmak zor</h3><p>Paran eksiye düşerse hemen elenmezsin. İpotek yap, kat sat, kredi çek ya da takas yap. Hiçbiri yetmezse bir kereye mahsus konkordato ilan edersin: borcun silinir, tapularının yarısı gider, ${M.KK_PARA}₺ ile devam edersin. İkincisinde elenirsin.</p><h3>Kopup gitmek de zor</h3><p>Başlangıç'tan geçen en zengin oyuncu servet vergisi öder, en geride kalan destek alır. Vergiler Çay Bahçesi kumbarasında birikir, oraya gelen alır.</p><h3>Mahalle haberleri</h3><p>8 turda bir, bir bölgede festival ya da yol çalışması olur ve kiralar 4 tur değişir.</p><h3>Ara vermek</h3><p>Uygulamayı kapatabilirsin, oyun kaldığı yerde bekler. Masada en az iki kişi varken sırası gelen süresinde oynamazsa onun sırası otomatik oynanır. Herkes ara verecekse Mola'ya basın.</p>`],
  teklif: () => { const l = S.teklif.filter(t => t.b === oda.pid || t.a === oda.pid); if (!l.length) return null; const y = (m, p) => `${m.map(i => satir(i, 'kare')).join('')}${p ? `<b>${para(p)}</b>` : ''}`; return ['Takas teklifi', l.map(t => { const bana = t.b === oda.pid; return `<div class="iki"><div class="liste"><h3>${bana ? ad(t.a) + ' veriyor' : 'Sen veriyorsun'}</h3>${y(t.ver, t.verP)}</div><div class="liste"><h3>${bana ? 'Senden istiyor' : ad(t.b) + ' verecek'}</h3>${y(t.al, t.alP)}</div></div><div class="sira">${bana ? dug('kabul', 'Kabul et', 'ana', `data-v="${t.id}"`) + dug('reddet', 'Reddet', '', `data-v="${t.id}"`) : dug('reddet', 'Teklifimi geri çek', '', `data-v="${t.id}"`)}</div>`; }).join('<hr>') + dug('ac-takasyeni', 'Yeni takas hazırla', 'sade')]; },
  takas: () => {
    const d = M.aktif(S).filter(p => p.id !== oda.pid); if (!d.length || ben().batik) return null; if (!T || !d.some(p => p.id === T.b)) T = { b: d[0].id, ver: [], al: [], verP: '', alP: '' };
    T.ver = T.ver.filter(i => S.mulk[i]?.s === oda.pid); T.al = T.al.filter(i => S.mulk[i]?.s === T.b); const l = (id, k) => dizili(id).map(i => satir(i, 'tsec', `data-v="${k}"`, T[k].includes(i), katli(i))).join('') || '<p class="not">Tapu yok</p>';
    return ['Takas hazırla', `<div class="taslar">${d.map(p => `<button class="${p.id === T.b ? 'on' : ''}" data-h="tkisi" data-id="${p.id}" aria-label="${esc(p.ad)}" aria-pressed="${p.id === T.b}">${pul(p, ';width:42px;height:42px;font-size:23px')}</button>`).join('')}</div><div class="iki"><div class="liste"><h3>Sen verirsin</h3><input id="verP" inputmode="numeric" maxlength="6" placeholder="Para (₺)" aria-label="Vereceğin para" value="${T.verP}">${l(oda.pid, 'ver')}</div><div class="liste"><h3>${ad(T.b)} verir</h3><input id="alP" inputmode="numeric" maxlength="6" placeholder="Para (₺)" aria-label="İstediğin para" value="${T.alP}">${l(T.b, 'al')}</div></div><p class="not">Üzerinde kat olan renkler takas edilemez.</p>${dug('tgonder', 'Teklifi gönder', 'ana')}`];
  },
};
const tOku = () => { for (const k of ['verP', 'alP']) { const e = $('#' + k); if (e) T[k] = e.value.replace(/\D/g, ''); } };
async function davet() { const u = location.origin + location.pathname + '?oda=' + oda.kod, t = `Tapu Tayfa masası kuruldu, oda kodu ${oda.kod}`; try { if (navigator.share) await navigator.share({ title: 'Tapu Tayfa', text: t, url: u }); else { await navigator.clipboard.writeText(u); bildir('Link kopyalandı'); } } catch (e) { if (e.name !== 'AbortError') bildir(u); } }

document.addEventListener('click', async ev => {
  if (ev.target.id === 'kat') return kapat(); const e = ev.target.closest('[data-h]'); if (!e || e.disabled || mesgul) return; const { h, v, id } = e.dataset, i = +e.dataset.i;
  if (h.startsWith('ac-')) { const t = h.slice(3); if (t === 'takas') return ac(S.teklif.some(x => x.a === oda.pid || x.b === oda.pid) ? 'teklif' : 'takas'); if (t === 'takasyeni') return ac('takas'); return ac(t, { id, v }); }
  switch (h) {
    case 'kapat': return kapat(); case 'kare': return ac('kare', { i }); case 'gir': case 'ac': return girisYap(h); case 'davet': return davet(); case 'ev': history.replaceState(null, '', location.pathname); return girisCiz(); case 'temiz': history.replaceState(null, '', location.pathname); return girisCiz();
    case 'don': return baglan(depo.al('odalar', []).find(x => x.kod === v)); case 'unut': depo.yaz('odalar', depo.al('odalar', []).filter(x => x.kod !== v)); return girisCiz();
    case 'yayar': { depo.yaz('ayar', { bitis: 300, bekleme: 180, para: 1500, ...depo.al('ayar', {}), [e.dataset.k]: +v }); e.parentNode.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === e); b.setAttribute('aria-pressed', b === e); }); return; }
    case 'ses': sesDegis(); return kagitCiz(false); case 'ayar': return hamle({ t: 'ayar', [e.dataset.k]: +v }); case 'tas': return hamle({ t: 'tas', i: +v }); case 'botsil': return hamle({ t: 'botsil', id });
    case 'kat': case 'katsat': case 'ipotek': case 'kaldir': return hamle({ t: h, i }); case 'kredi': case 'artir': return hamle({ t: h, m: +v }); case 'tepki': kapat(); return hamle({ t: 'tepki', e: +v });
    case 'mola': return hamle({ t: S.mola ? 'devam' : 'mola' }); case 'geri': return hamle({ t: 'oto', a: false }); case 'oto': kapat(); return hamle({ t: 'oto', id, a: v === '1' }); case 'evet': kapat(); return hamle({ t: v });
    case 'kabul': case 'reddet': if (await hamle({ t: 'yanit', id: +v, e: h === 'kabul' })) kapat(); return;
    case 'takas-iste': T = { b: S.mulk[i].s, ver: [], al: katli(i) ? [] : [i], verP: '', alP: '' }; return ac('takas'); case 'takas-kisi': T = { b: id, ver: [], al: [], verP: '', alP: '' }; return ac('takas');
    case 'tkisi': tOku(); T.b = id; T.al = []; return kagitCiz(false); case 'tsec': tOku(); T[v] = T[v].includes(i) ? T[v].filter(x => x !== i) : [...T[v], i]; return kagitCiz(false);
    case 'tgonder': tOku(); document.activeElement?.blur(); if (await hamle({ t: 'teklif', b: T.b, ver: T.ver, al: T.al, verP: +T.verP || 0, alP: +T.alP || 0 })) { T = null; kapat(); bildir('Teklif gönderildi'); } return;
    default: return hamle({ t: h });
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') kapat(); });
// Linkle gelen ve bu odada kaydı olan kişi doğrudan masaya döner
const lk = new URLSearchParams(location.search).get('oda')?.toUpperCase(), kayit = lk && depo.al('odalar', []).find(x => x.kod === lk);
if (kayit) baglan(kayit); else girisCiz();
