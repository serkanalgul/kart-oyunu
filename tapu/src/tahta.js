// Tahta verisi: 40 kare, 8x14 dikdörtgen halka (dik telefon için). Köşeler: 0, 7, 20, 27.
export const GRUP = [
  { ad: 'Yokuş', renk: '#8a5a3c', kat: 50 }, { ad: 'Sanayi', renk: '#3f9fd1', kat: 50 },
  { ad: 'Çarşı', renk: '#c94f92', kat: 100 }, { ad: 'Kampüs', renk: '#e8842c', kat: 100 },
  { ad: 'Sahil', renk: '#d23b36', kat: 150 }, { ad: 'Yayla', renk: '#e0b416', kat: 150 },
  { ad: 'Plaza', renk: '#2f9457', kat: 200 }, { ad: 'Yalı', renk: '#3b4fa8', kat: 200 },
];
const m = (ad, g, f, k) => ({ t: 'mulk', ad, g, f, k }), h = (ad, s) => ({ t: 'hat', ad, f: 200, s }), u = (ad, s) => ({ t: 'kurum', ad, f: 150, s });
const fal = { t: 'fal', ad: 'Fal' }, muhtar = { t: 'muhtar', ad: 'Muhtar' };
export const KARE = [
  { t: 'basla', ad: 'Başlangıç' }, m('Yokuşbaşı', 0, 60, 4), muhtar, m('Dereboyu', 0, 70, 6), { t: 'vergi', ad: 'Vergi', f: 150 }, h('Dolmuş', 'dolmus'), m('Tornacı', 1, 100, 8),
  { t: 'karakol', ad: 'Karakol' }, m('Kaportacı', 1, 100, 8), m('Hurdacı', 1, 120, 10), fal, m('Bakırcı', 2, 140, 12), u('İnternet', 'net'), m('Baharatçı', 2, 140, 12), m('Kuyumcu', 2, 160, 14), h('Vapur', 'vapur'), m('Kantin', 3, 180, 16), muhtar, m('Yurtlar', 3, 180, 16), m('Kafeler', 3, 200, 18),
  { t: 'cay', ad: 'Çay Bahçesi' }, m('İskele', 4, 220, 20), fal, m('Balıkçı', 4, 220, 20), m('Kordon', 4, 240, 22), h('Metro', 'metro'), m('Bağevi', 5, 260, 24),
  { t: 'ceza', ad: 'Çevirme' }, m('Taş Otel', 5, 260, 24), u('Doğalgaz', 'gaz'), m('Göl Evi', 5, 280, 26), m('Ofisler', 6, 300, 28), m('Finans', 6, 300, 28), muhtar, m('Rezidans', 6, 320, 30), h('Uçak', 'ucak'), fal, m('Köşk', 7, 360, 36), { t: 'vergi', ad: 'Lüks Vergi', f: 100 }, m('Yalı', 7, 400, 46),
];
export const KATSAYI = [1, 3, 6, 10, 14, 18];       // kira çarpanı: boş arsa, 1-4 kat, gökdelen
export const HATKIRA = [0, 25, 50, 100, 200];
export const grupKare = g => KARE.map((k, i) => k.g === g ? i : -1).filter(i => i >= 0);
export const HATLAR = [5, 15, 25, 35], KURUMLAR = [12, 29];

// Kartlar: p = para, git = kareye git, geri = geri yürü, herkes = herkesten al (eksi: herkese ver)
export const KART = {
  fal: [
    { y: 'Fincanda yol göründü. Başlangıç\'a git, maaşını al.', git: 0 },
    { y: 'Denize nazır bir kısmet var. Kordon\'a git.', git: 24 },
    { y: 'Kuş çıktı, haber geliyor. Uçak hattına git.', git: 35 },
    { y: 'Telvede altın parlıyor. Kuyumcu\'ya git.', git: 14 },
    { y: 'Yolun önce geriye düşüyor. 3 kare geri git.', geri: 3 },
    { y: 'Falda üniforma çıktı. Doğru Karakol\'a.', karakol: 1 },
    { y: 'Komiser tanıdık çıktı. Bu kart seni Karakol\'dan bir kez ücretsiz çıkarır.', kart: 'cikis' },
    { y: 'Nazar değmeyecek sana. 50₺ ve üstü ilk kirayı ödemeyeceksin.', kart: 'muaf' },
    { y: 'Yastık altından altın çıktı.', p: 150 }, { y: 'Kripton uçtu, tam zamanında sattın.', p: 200 },
    { y: 'Kripton çakıldı.', p: -120 }, { y: 'Dolmuşta cüzdanını unuttun.', p: -60 },
    { y: 'Düğün sezonu açıldı. Herkese 25₺ takı tak.', herkes: -25 }, { y: 'Halı sahada iddiayı kazandın. Herkesten 30₺ al.', herkes: 30 },
  ],
  muhtar: [
    { y: 'Mahalle güzelleştirme ödülü senin.', p: 100 }, { y: 'Vergi iaden yattı.', p: 80 },
    { y: 'Doğum günün kutlu olsun! Herkesten 25₺ al.', herkes: 25 }, { y: 'Apartman toplantısında yönetici seçildin. Herkese 15₺ çay ısmarla.', herkes: -15 },
    { y: 'Su borusu patladı.', p: -80 }, { y: 'Aidat borcun birikmiş.', p: -50 },
    { y: 'Çatı aktarma zamanı. Kat başına 25₺, gökdelen başına 90₺ öde.', bakim: [25, 90] },
    { y: 'Kentsel dönüşüm desteği çıktı.', p: 120 }, { y: 'Yanlış park cezası.', p: -40 },
    { y: 'Muhtar seni Çay Bahçesi\'ne çağırıyor.', git: 20 }, { y: 'Gürültü şikâyeti var. Karakol\'a git.', karakol: 1 },
    { y: 'Muhtardan iyi hal kâğıdı aldın. Karakol\'dan bir kez ücretsiz çıkarsın.', kart: 'cikis' },
    { y: 'Esnaf dayanışması. 50₺ ve üstü ilk kirayı ödemeyeceksin.', kart: 'muaf' }, { y: 'Kermeste köfteler kapış kapış gitti.', p: 60 },
  ],
};
