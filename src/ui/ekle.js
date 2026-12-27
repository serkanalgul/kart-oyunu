// "Oyunu telefonuna ekle" ekranı. Oyun gibi yan dönmez: telefon nasıl tutulursa öyle dik okunur, çünkü asıl düğmeler tarayıcının kendi çubuğundadır.
import { el } from './dom.js'; import { ic } from './icons.js';

const ua = navigator.userAgent, IOS = /iP(hone|od|ad)/.test(ua), ANDROID = /Android/.test(ua), app = () => navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
/** Tarayıcı türü: adımlar buna göre değişir */
export const tarayici = (u = ua) => /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|Twitter|GSA\//i.test(u) || IOS && !/Safari\//.test(u) ? 'ic' : /Android/.test(u) ? 'android' : /CriOS/.test(u) ? 'chrome' : /FxiOS|EdgiOS|OPT\/|OPiOS/.test(u) ? 'diger' : +(/Version\/(\d+)/.exec(u)?.[1] ?? 0) >= 26 ? 'safari26' : 'safari';
let istem = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; document.querySelector('.ekle')?.dispatchEvent(new Event('istem')); }); // Android: gerçek yükleme penceresi
export const eklenebilir = () => (IOS || ANDROID) && !app();

const PAY = `<b class="simge">${ic('share')}</b>`, UC = '<b class="simge uc">•••</b>', NOKTA = '<b class="simge uc dik">•••</b>', EKLE = `<b class="simge">${ic('plus')}</b>`;
const LISTE = `Açılan listede aşağı kaydır, <b>Ana Ekrana Ekle</b> ${EKLE} satırına dokun. <small>Görünmüyorsa önce "Daha Fazla"ya dokun.</small>`, SON = 'Sağ üstte çıkan <b>Ekle</b> yazısına dokun. Sonra oyunu ana ekrandaki <b>Nitro Tayfa</b> simgesinden aç.';
const ADIM = {
  safari: ['Safari', [`Safari'nin çubuğundaki <b>Paylaş</b> ${PAY} düğmesine dokun. <small>Telefonu dik tutunca altta, yan tutunca üstte.</small>`, LISTE, SON]],
  safari26: ['Safari', [`Safari'nin çubuğundaki ${UC} düğmesine dokun, <b>Paylaş</b> ${PAY} seç. <small>Paylaş simgesi zaten görünüyorsa doğrudan ona dokun.</small>`, LISTE, SON]],
  chrome: ['Chrome', [`Chrome'da adres çubuğunun yanındaki <b>Paylaş</b> ${PAY} düğmesine dokun. <small>Göremiyorsan ${UC} menüsünü aç, Paylaş'ı seç.</small>`, LISTE, SON]],
  diger: ['Tarayıcı', [`Tarayıcının menüsünden <b>Paylaş</b> ${PAY} seç. <small>Bulamazsan linki kopyalayıp Safari'de aç.</small>`, LISTE, SON]],
  ic: ['', ['Bu sayfa başka bir uygulamanın içinde açıldı, buradan eklenemez. Aşağıdaki <b>Linki kopyala</b> düğmesine dokun.', '<b>Safari</b>\'yi ya da <b>Chrome</b>\'u aç, linki adres çubuğuna yapıştır.', 'Oyun orada açılınca ekleme adımlarını göreceksin.']],
  android: ['Chrome', [`Chrome'un sağ üstündeki ${NOKTA} menüsüne dokun.`, '<b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b> satırına dokun.', 'Onayla. Sonra oyunu ana ekrandaki <b>Nitro Tayfa</b> simgesinden aç.']],
};

/** kapat: ekrandan çıkınca çağrılır (gerçek dokunuş içinde) */
export function ekleEkrani(ctx, kapat, devam = 'Tarayıcıda devam et') {
  const tur = tarayici(), [ad, adimlar] = ADIM[tur]; if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  const not = el('p.not', { text: tur === 'ic' ? 'Eklemek için linki Safari ya da Chrome\'da açman gerekiyor.' : `Bu adımları ${ad === 'Tarayıcı' ? 'tarayıcının' : ad + '\'' + (ad === 'Safari' ? 'nin' : 'un')} kendi düğmeleriyle yapacaksın. Aşağıdakiler düğme değil, tarif.` });
  const liste = el('ol', { onclick: () => { not.classList.remove('vur'); void not.offsetWidth; not.classList.add('vur'); } }, adimlar.map((t, i) => { const li = el('li', null, el('span.no', { text: String(i + 1) }), el('p')); li.lastChild.innerHTML = t; return li; }));
  const kopya = el('button.kop', { type: 'button', text: 'Linki kopyala', onclick: async () => { const url = location.origin + location.pathname; let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); ok = !!document.execCommand?.('copy'); t.remove(); } kopya.textContent = ok ? 'Kopyalandı' : url; } });
  const yukle = el('button.yuk', { type: 'button', text: 'Uygulamayı yükle', hidden: true, onclick: async () => { const e = istem; istem = null; yukle.hidden = true; if (!e) return; e.prompt(); const r = await e.userChoice.catch(() => null); if (r?.outcome === 'accepted') not.textContent = 'Yüklendi. Oyunu ana ekrandaki Nitro Tayfa simgesinden aç.'; } });
  const kok = el('div.ekle', { role: 'dialog', 'aria-label': 'Oyunu telefonuna ekle' }, el('div.ic', null, el('div.ust', null, el('img', { src: 'icons/icon-192.png', alt: '' }), el('h1', { text: 'Oyunu telefonuna ekle' })), not, yukle, liste, el('div.alt', null, kopya, el('button.dev', { type: 'button', text: devam, onclick: () => { kok.remove(); kapat(); } }))));
  const goster = () => { yukle.hidden = !istem; }; kok.addEventListener('istem', goster); goster(); document.querySelector('.ekle')?.remove(); document.body.append(kok); return kok;
}
