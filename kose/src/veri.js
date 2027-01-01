// Köşeyi Dön · oyun verisi. Tutarlar başlangıç fiyatıyladır, enflasyon endeksi (eko.P) ile çarpılır.
export const GUN_MS = 48 * 60000, AY = 30;          // 1 oyun günü = 48 dk, 1 oyun ayı = 1 gerçek gün (sabah 06:00'da başlar)
// x, y: Beşiktaş'a göre kabaca km, yaka 1 Anadolu. Yalnızca bu dokuz semt var.
export const SEMT = [
  { ad: 'Maltepe', talep: .8, kira: .65, x: 12, y: -13, yaka: 1, ne: 'Kiralar uygun ama işe yol uzun' },
  { ad: 'Kadıköy', talep: 1.1, kira: 1, x: 2, y: -6, yaka: 1, ne: 'Kafesi, çarşısı, genci bitmez' },
  { ad: 'Üsküdar', talep: 1, kira: .85, x: 1, y: -2.5, yaka: 1, ne: 'Sakin, vapurla her yere yakın' },
  { ad: 'Ataşehir', talep: 1.05, kira: 1.1, x: 10, y: -7, yaka: 1, ne: 'Bankalar ve yeni siteler' },
  { ad: 'Eminönü', talep: 1.3, kira: 1.5, x: -3, y: -3, yaka: 0, ne: 'Esnafın kalbi, turist dolu' },
  { ad: 'Beşiktaş', talep: 1.35, kira: 1.8, x: 0, y: 0, yaka: 0, ne: 'Boğaz, plazalar ve yüksek kiralar' },
  { ad: 'Göktürk', talep: .9, kira: 1.05, x: -13, y: 13, yaka: 0, ne: 'Bahçeli siteler, orman havası' },
  { ad: 'Beykoz', talep: .85, kira: 1, x: 6, y: 8, yaka: 1, ne: "Acarkent'in villaları burada" },
  { ad: 'Zekeriyaköy', talep: .8, kira: 1.15, x: 1, y: 18, yaka: 0, ne: 'Ormanın içinde lüks yaşam' },
];
// 10 ev çeşidi: f satış fiyatı, kira aylık (oyunda 1 ay = gerçekte 1 gün), en: oturana enerji, it: oturana itibar
export const EV = [
  { ad: 'Giriş kat stüdyo', e: '🚪', m2: 38, f: 10000000, kira: 20000, en: 0, it: 0, semt: [0, 2] },
  { ad: '1+1 daire', e: '🏠', m2: 55, f: 11500000, kira: 26000, en: 1, it: 0, semt: [2, 0] },
  { ad: '2+1 daire', e: '🏢', m2: 85, f: 13500000, kira: 33000, en: 1, it: 1, semt: [3, 0] },
  { ad: 'Balkonlu 2+1', e: '🪴', m2: 95, f: 15500000, kira: 41000, en: 2, it: 2, semt: [4, 2] },
  { ad: '3+1 site dairesi', e: '🏬', m2: 130, f: 18000000, kira: 50000, en: 2, it: 3, semt: [1, 3] },
  { ad: 'Bahçeli ev', e: '🏡', m2: 150, f: 20500000, kira: 70000, en: 3, it: 5, semt: [6, 7] },
  { ad: 'Dubleks', e: '🏘️', m2: 190, f: 24000000, kira: 100000, en: 3, it: 8, semt: [8, 6] },
  { ad: 'Tasarım loft', e: '🏙️', m2: 170, f: 28000000, kira: 150000, en: 4, it: 12, semt: [1, 3, 5] },
  { ad: 'Havuzlu villa', e: '🏰', m2: 380, f: 34000000, kira: 240000, en: 5, it: 18, semt: [7, 8] },
  { ad: 'Deniz manzaralı penthouse', e: '🌅', m2: 320, f: 40000000, kira: 400000, en: 6, it: 28, semt: [5, 1, 2] },
];
export const YET = { pazarlik: 'Pazarlık', finans: 'Finans', yonetim: 'Yönetim', teknik: 'Teknik', sosyal: 'Çevre' };
// sure: oyun günü. 30 gün = 1 gerçek gün
export const EGITIM = {
  bilgisayar: { ad: 'Bilgisayar kursu', f: 15000, sure: 4, xp: { teknik: 40 }, ne: 'Masabaşı işin ilk adımı' },
  ehliyet: { ad: 'Ticari ehliyet ve SRC', f: 28000, sure: 5, xp: { teknik: 20 }, ne: 'Taksi, minibüs ve otobüs için şart' },
  perde: { ad: 'Perde ustalığı', f: 32000, sure: 7, xp: { teknik: 60 }, ne: 'Plise perdeci için şart' },
  muhasebe: { ad: 'Muhasebe sertifikası', f: 40000, sure: 10, on: ['bilgisayar'], xp: { finans: 80 }, ne: 'Muhasebe işi ve daha az vergi' },
  ingilizce: { ad: 'İngilizce', f: 55000, sure: 14, xp: { sosyal: 80 }, ne: 'Plaza işleri için' },
  emlak: { ad: 'Emlak danışmanlığı', f: 45000, sure: 8, xp: { pazarlik: 90 }, ne: 'Tapu masrafın yarıya iner' },
  yazilim: { ad: 'Yazılım kampı', f: 110000, sure: 24, on: ['bilgisayar'], xp: { teknik: 180 }, ne: 'Yazılımcı ol ya da şirket kur' },
  universite: { ad: 'Açıköğretim: İşletme', f: 140000, sure: 60, on: ['bilgisayar'], xp: { finans: 150, yonetim: 100 }, ne: 'Uzman ve müdür kadroları' },
  mba: { ad: 'Yönetim yüksek lisansı', f: 450000, sure: 75, on: ['universite', 'ingilizce'], xp: { yonetim: 300, finans: 200 }, ne: 'Genel müdürlüğün kapısı' },
};
// Beden ve zihin sağlığı için etkinlikler. f: para, en: enerji, b: beden, z: zihin, bek: tekrar için oyun günü (30 = 1 gerçek gün)
export const AKTIVITE = {
  yuruyus: { ad: 'Sahilde yürüyüş', e: '🚶', f: 0, en: 5, b: 8, z: 9, bek: 10, ne: 'Bedava, her zaman iyi gelir' },
  uyku: { ad: 'Telefonsuz erken uyku', e: '😴', f: 0, en: 0, b: 7, z: 7, bek: 26, ne: 'Günde bir kez, bedava' },
  spor: { ad: 'Spor salonu', e: '🏋️', f: 2500, en: 10, b: 24, z: 6, bek: 10, ne: 'Bedeni en hızlı toparlayan yol' },
  mac: { ad: 'Halı saha', e: '⚽', f: 1500, en: 12, b: 15, z: 14, bek: 14, ne: 'Arkadaşlarla maç, çevren de genişler', xp: 'sosyal' },
  sinema: { ad: 'Sinema ve yemek', e: '🍿', f: 4000, en: 0, b: 0, z: 17, bek: 10, ne: 'Kafanı dağıtır' },
  terapi: { ad: 'Terapi seansı', e: '🛋️', f: 6000, en: 0, b: 0, z: 32, bek: 14, ne: 'Zor günlerin en iyi ilacı' },
  hamam: { ad: 'Hamam ve masaj', e: '🧖', f: 7000, en: 0, b: 20, z: 20, bek: 20, ne: 'İkisine birden' },
  kacamak: { ad: 'Hafta sonu gezisi', e: '🏕️', f: 30000, en: 0, b: 30, z: 45, bek: 60, ne: 'Şehirden uzaklaş', it: 2 },
  tatil: { ad: 'Yurt dışı tatili', e: '✈️', f: 150000, en: 0, b: 60, z: 90, bek: 150, ne: 'Yenilenmiş dönersin', it: 8 },
};
export const MESLEK = {
  garson: { ad: 'Garson', m: 40000, semt: 2, yer: 'Köşe Lokantası', xp: 'sosyal' },
  barista: { ad: 'Barista', m: 45000, semt: 1, yer: 'Köşe Kafe', xp: 'sosyal' },
  kasiyer: { ad: 'Market kasiyeri', m: 43000, semt: 0, yer: 'Hesaplı Market', xp: 'finans' },
  sandvicci: { ad: 'Sandviç ustası', m: 47000, semt: 1, yer: 'Ekmek Arası', xp: 'teknik' },
  ofis: { ad: 'Ofis elemanı', m: 80000, semt: 5, on: ['bilgisayar'], yer: 'Kule Plaza', xp: 'pazarlik', masa: 1 },
  muhasebeci: { ad: 'Muhasebe uzmanı', m: 98000, semt: 5, on: ['muhasebe'], yer: 'Kule Plaza', xp: 'finans', masa: 1 },
  satinalma: { ad: 'Satın alma uzmanı', m: 120000, semt: 5, on: ['universite'], yer: 'Kule Plaza', xp: 'pazarlik', masa: 1 },
  banka: { ad: 'Banka uzmanı', m: 145000, semt: 3, on: ['universite'], yet: { finans: 4 }, yer: 'Güven Bankası', xp: 'finans', masa: 1 },
  yazilimci: { ad: 'Yazılımcı', m: 175000, semt: 3, on: ['yazilim'], yet: { teknik: 3 }, yer: 'Bulut Yazılım', xp: 'teknik', masa: 1 },
  mudur: { ad: 'Şube müdürü', m: 260000, semt: 3, on: ['universite', 'ingilizce'], yet: { yonetim: 5 }, yer: 'Güven Bankası', xp: 'yonetim', masa: 1 },
  genel: { ad: 'Genel müdür', m: 480000, semt: 5, on: ['mba'], yet: { yonetim: 8 }, yer: 'Kule Plaza', xp: 'yonetim', masa: 1 },
};
// kur: kuruluş, talep: günlük müşteri, f: satış fiyatı, mal: birim malzeme, isci: işçi başına günlük kapasite, kendi: işçisiz kapasite, kira: aylık
export const IS = {
  simit: { ad: 'Simit tezgâhı', kur: 60000, kira: 6000, talep: 82, f: 20, mal: 7, kendi: 66, isci: 66, maas: 35000, enc: 1, sektor: 'gida', malAd: 'Un ve susam', birim: 'simit', ne: 'En küçük adım, kendin durursun' },
  eticaret: { ad: 'İnternet mağazası', kur: 250000, kira: 15000, talep: 9.5, f: 750, mal: 430, kendi: 3.2, isci: 8.4, maas: 42000, enc: 2, on: ['bilgisayar'], sektor: 'tekno', malAd: 'Ürün', birim: 'paket', oynak: .5, ne: 'Talep bir gün uçar, bir gün durur' },
  kafe: { ad: 'Kafe', kur: 1000000, kira: 45000, talep: 97, f: 160, mal: 52, kendi: 17.2, isci: 44, maas: 42000, enc: 3, sektor: 'gida', malAd: 'Çekirdek ve süt', birim: 'bardak', ne: 'Semti ve kalitesi her şeydir' },
  oto: { ad: 'Oto yıkama', kur: 1200000, kira: 42000, talep: 22, f: 600, mal: 110, kendi: 3.2, isci: 8.8, maas: 42000, enc: 3, sektor: 'ulasim', malAd: 'Şampuan ve cila', birim: 'araç', ne: 'Sakin ama düzenli' },
  sandvic: { ad: 'Sandviç dükkânı', kur: 1500000, kira: 48000, talep: 80, f: 260, mal: 95, kendi: 18.6, isci: 32, maas: 42000, enc: 4, sektor: 'gida', malAd: 'Ekmek ve malzeme', birim: 'sandviç', siparis: 1, ne: 'Öğle arası kuyruğu, ofislere toplu sipariş' },
  perde: { ad: 'Plise perdeci', kur: 1800000, kira: 48000, talep: 9.3, f: 2600, mal: 1150, kendi: 1.54, isci: 5.2, maas: 48000, enc: 4, on: ['perde'], sektor: 'tekstil', malAd: 'Plise kumaş ve profil', birim: 'perde', siparis: 1, uretim: 1, ne: 'Kumaşı ucuzken al, sipariş kap, zamanında teslim et' },
  yazilim: { ad: 'Yazılım şirketi', kur: 2500000, kira: 60000, talep: 0.73, f: 38000, mal: 2500, kendi: 0.11, isci: 0.22, maas: 140000, enc: 4, on: ['yazilim'], sektor: 'tekno', malAd: 'Sunucu kredisi', birim: 'iş', siparis: 1, oynak: .35, ne: 'Maaşlar ağır, projeler tatlı' },
  lokanta: { ad: 'Lokanta', kur: 3000000, kira: 80000, talep: 87, f: 480, mal: 205, kendi: 7.3, isci: 22, maas: 46000, enc: 5, sektor: 'gida', malAd: 'Et ve sebze', birim: 'tabak', siparis: 1, ne: 'Yoğun iş, kalabalık ekip' },
  taksik: { ad: 'Kiralık plakalı taksi', kur: 400000, kira: 70000, talep: 24, f: 380, mal: 105, kendi: 7.2, isci: 22, maas: 50000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, semtsiz: 1, kalan: .75, malAd: 'Yakıt', birim: 'yolcu', ne: 'Plaka ağasına her ay kira ödersin' },
  taksi: { ad: 'Kendi plakan: taksi', kur: 900000, plaka: 8000000, kira: 5000, talep: 67, f: 380, mal: 105, kendi: 17.3, isci: 53, maas: 50000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, semtsiz: 1, kalan: .75, malAd: 'Yakıt', birim: 'yolcu', ne: 'Plaka hem çalışır hem değerlenir' },
  minibus: { ad: 'Minibüs hattı', kur: 2800000, kira: 20000, talep: 460, f: 38, mal: 9.5, kendi: 116, isci: 447, maas: 52000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, kalan: .8, malAd: 'Yakıt', birim: 'yolcu', siparis: 1, ne: 'Semtin hattını sen işletirsin' },
  otobus: { ad: 'Otobüs', kur: 6500000, kira: 40000, talep: 934, f: 38, mal: 9.8, kendi: 0, isci: 882, maas: 60000, enc: 2, on: ['ehliyet'], sektor: 'ulasim', arac: 1, kalan: .8, malAd: 'Yakıt', birim: 'yolcu', siparis: 1, ne: 'Büyük araç, büyük masraf, sağlam gelir' },
  otel: { ad: 'Butik otel', kur: 45000000, kira: 250000, talep: 22, f: 7500, mal: 1500, kendi: 0, isci: 6.1, maas: 45000, enc: 6, on: ['ingilizce'], sektor: 'turizm', malAd: 'Oda malzemesi', birim: 'oda', oynak: .25, ne: 'Turizm coşarsa köşeyi döndürür' },
};
export const SEKTOR = { gida: 'Gıda', tekno: 'Teknoloji', ulasim: 'Ulaşım', tekstil: 'Tekstil', turizm: 'Turizm', insaat: 'İnşaat', banka: 'Banka' };
export const SEVIYE = { carp: [1, 1.6, 2.4, 3.4, 4.6], f: [0, .9, 1.5, 2.3, 3.3], sure: [0, 4, 9, 18, 32] }; // 5 seviye
export const YATIRIM = {
  altin: { ad: 'Gram altın', f: 7200, oyn: .012, ne: 'Enflasyondan kaçanların limanı' }, dolar: { ad: 'Dolar', f: 46, oyn: .007, ne: 'Kur sakinse uyur, panikte koşar' },
  kumas: { ad: 'Kumaş Sanayi', f: 84, oyn: .024, s: 'tekstil' }, yoltur: { ad: 'Yoltur Ulaşım', f: 132, oyn: .022, s: 'ulasim' }, bulut: { ad: 'Bulut Yazılım', f: 410, oyn: .034, s: 'tekno' },
  guven: { ad: 'Güven Bankası', f: 58, oyn: .02, s: 'banka' }, temel: { ad: 'Temel Yapı', f: 96, oyn: .026, s: 'insaat' }, kiyi: { ad: 'Kıyı Turizm', f: 220, oyn: .03, s: 'turizm' },
  tayfa: { ad: 'TayfaCoin', f: 12, oyn: .07, ne: 'Kimse ne işe yaradığını bilmiyor' },
};
export const TASIT = [{ ad: 'Yürüyerek', f: 0, g: 0 }, { ad: 'Eski şahin', f: 350000, g: 9000, yol: .85, it: 3 }, { ad: 'Aile arabası', f: 1400000, g: 18000, yol: .7, it: 8 }, { ad: 'Makam aracı', f: 6000000, g: 55000, yol: .5, it: 18 }];
// huy: esneklik (pazarlık payı), sabır, kin (sözünde durmayana)
export const BOT = {
  nermin: { ad: 'Nermin Hanım', is: 'Bankacı', e: '👩‍💼', esnek: .05, sabir: 3, ne: 'Kurallara bağlı, düzenli ödeyeni sever' },
  cevdet: { ad: 'Emlakçı Cevdet', is: 'Emlakçı', e: '🧔', esnek: .13, sabir: 4, ne: 'Fiyatı hep şişirir, ısrar edersen iner' },
  saime: { ad: 'Saime Teyze', is: 'Ev sahibi', e: '👵', esnek: .17, sabir: 5, ne: 'Kalbi yumuşak, saygısızlığı affetmez' },
  ferhat: { ad: 'Ferhat Bey', is: 'Yatırımcı', e: '🕴️', esnek: .07, sabir: 2, ne: 'Vakti az, düşük teklife kalkar gider' },
  kadir: { ad: 'Plakacı Kadir', is: 'Plaka ağası', e: '🧢', esnek: .09, sabir: 3, ne: 'Plakanın piyasasını avucunda tutar' },
  leyla: { ad: 'Mimar Leyla', is: 'Mimar', e: '👩‍🎨', esnek: .1, sabir: 3, ne: 'Zamanında teslimi her şeyden çok önemser' },
  orhan: { ad: 'Otelci Orhan', is: 'Otel zinciri', e: '🤵', esnek: .08, sabir: 3, ne: 'Büyük sipariş verir, sıkı pazarlık yapar' },
  sevgi: { ad: 'Müdire Sevgi', is: 'Okul müdürü', e: '👩‍🏫', esnek: .12, sabir: 4, ne: 'Bütçesi belli, sözünde durur' },
  tolga: { ad: 'Girişimci Tolga', is: 'Teknoloji', e: '👨‍💻', esnek: .18, sabir: 3, ne: 'Heyecanlı, fiyatı pek bilmez' },
  aysun: { ad: 'Aysun Hanım', is: 'İnsan kaynakları', e: '👩‍💻', esnek: .11, sabir: 3, ne: 'Maaşta payı var ama söylemez' },
};
export const SIPARISCI = { perde: ['leyla', 'orhan', 'sevgi'], yazilim: ['tolga', 'ferhat', 'orhan'], lokanta: ['orhan', 'sevgi'], sandvic: ['tolga', 'ferhat'], minibus: ['sevgi', 'tolga'], otobus: ['sevgi', 'orhan'] };
export const SIP_AD = { perde: ['yeni sitenin perdeleri', 'otel yenilemesi', 'okul perdeleri', 'villa projesi'], yazilim: ['mobil uygulama', 'stok programı', 'randevu sistemi'], lokanta: ['düğün yemeği', 'öğle yemeği anlaşması'], sandvic: ['plaza toplantı menüsü', 'şantiye öğle yemeği'], minibus: ['okul servisi', 'personel servisi'], otobus: ['gezi turu', 'personel servisi'] };
export const KIRACI = [
  { ad: 'Öğrenciler', g: .62, yip: 1.6, ip: 'Neşeli bir grup, burs bekliyorlar' }, { ad: 'Memur aile', g: .97, yip: .8, ip: 'Maaşı düzenli, biraz indirim istiyor', f: .94 }, { ad: 'Yeni evliler', g: .88, yip: .7, ip: 'Evi gözleri gibi bakacaklarmış' },
  { ad: 'Serbest çalışan', g: .74, yip: 1, ip: 'Geliri dalgalı, üç ay peşin teklif ediyor', pesin: 2 }, { ad: 'Emekli çift', g: .99, yip: .5, ip: 'Sessiz ve düzenli, fiyatı çok buldular', f: .9 }, { ad: 'Gizemli beyefendi', g: .4, yip: 1.3, ip: 'Ne iş yaptığını söylemedi, fazlasını öneriyor', f: 1.18 }, { ad: 'Beyaz yakalı', g: .92, yip: .9, ip: 'Plaza çalışanı, gece geç geliyor', f: 1.03 },
];
// h: sektör etkisi, et: gerçekleşirse talep/hisse, sure: gün
export const HABER = [
  { y: 'Belediye toplu taşımaya destek veriyor', s: 'ulasim', e: .22 }, { y: 'Akaryakıta büyük zam konuşuluyor', s: 'ulasim', e: -.22 }, { y: 'Yeni konut projeleri perde siparişlerini artırdı', s: 'tekstil', e: .28 }, { y: 'İplik ithalatında gecikme var', s: 'tekstil', e: -.28 },
  { y: 'Yabancı yatırımcı yazılım şirketi arıyor', s: 'tekno', e: .3 }, { y: 'Siber saldırı teknoloji şirketlerini sarstı', s: 'tekno', e: -.3 }, { y: 'Turist sayısı rekor kırıyor', s: 'turizm', e: .35 }, { y: 'Uçuş iptalleri otelleri vurdu', s: 'turizm', e: -.35 },
  { y: 'Yeme içme harcamaları hızlandı', s: 'gida', e: .18 }, { y: 'Gıda denetimleri sıklaşıyor', s: 'gida', e: -.18 }, { y: 'Merkez bankasından sıkı duruş', s: 'banka', e: -.22, faiz: 3 }, { y: 'Faiz indirimi beklentisi güçlendi', s: 'banka', e: .2, faiz: -3 },
  { y: 'Kentsel dönüşüm hızlanıyor', s: 'insaat', e: .25, semt: 1 }, { y: 'İnşaat maliyetleri uçtu', s: 'insaat', e: -.25 },
];
// Kişisel olaylar: her seçenek [yazı, sonuç]. Sonuç: p para (P ile), sans: [olasılık, iyi, kötü], it itibar, en enerji, xp
export const OLAY = [
  { y: 'Amcaoğlu acil borç istiyor. Ödeyeceğine yemin ediyor.', s: [['30.000₺ ver', { p: -30000, sonra: [.6, { p: 37500, y: 'Amcaoğlu borcunu fazlasıyla ödedi' }, { y: 'Amcaoğlu telefonlarını açmıyor' }], it: 2 }], ['Geçiştir', { it: -1 }]] },
  { y: 'Kahvede biri "bu hisse uçacak" diye fısıldıyor.', s: [['20.000₺ koy', { p: -20000, sonra: [.38, { p: 52500, y: 'Kahvedeki tüyo tuttu' }, { y: 'Kahvedeki tüyo battı' }] }], ['Kulak asma', { xp: { finans: 10 } }]] },
  { y: 'Eski patronun hafta sonu yardım istiyor.', s: [['Git (20 enerji)', { en: -20, p: 16250, it: 1 }], ['Dinlen', { en: 10 }]] },
  { y: 'Mahallede düğün var, davetiye geldi.', s: [['Altın tak', { p: -17500, it: 4, xp: { sosyal: 25 } }], ['Çiçek gönder', { p: -3750, it: 1 }], ['Gitme', { it: -2 }]] },
  { y: 'Yerde içi dolu bir cüzdan buldun.', s: [['Sahibini bul', { it: 4, sonra: [.5, { p: 12500, y: 'Cüzdanın sahibi ödül verdi' }, { y: 'Cüzdanın sahibi teşekkür etti' }] }], ['Cebine at', { p: 10000, it: -6 }]] },
  { y: 'Dişin zonkluyor.', s: [['Özele git', { p: -22500, en: 15 }], ['Randevu bekle', { en: -25 }]] },
  { y: 'Bir fuar için davetiye var, yol parası senden.', s: [['Katıl', { p: -12500, en: -15, xp: { sosyal: 40, pazarlik: 25 }, it: 2 }], ['Boş ver', {}]] },
  { y: 'Komşun güneş paneli ortaklığı öneriyor.', s: [['50.000₺ koy', { p: -50000, sonra: [.55, { p: 95000, y: 'Güneş paneli ortaklığı kazandırdı' }, { p: 10000, y: 'Güneş paneli işi zarar etti' }] }], ['Dosyayı incele (10 enerji)', { en: -10, xp: { finans: 30 } }]] },
  { y: 'Vergi dairesinden yazı geldi, eski bir beyan eksik.', s: [['Cezayı öde', { p: -15000 }], ['İtiraz et', { en: -15, sonra: [.5, { y: 'Vergi itirazın kabul edildi' }, { p: -27500, y: 'İtirazın reddedildi, faiziyle ödedin' }] }]] },
  { y: 'Telefonda kendini savcı diye tanıtan biri para istiyor.', s: [['Yüzüne kapat', { xp: { finans: 15 } }], ['38.000₺ gönder', { p: -38000, it: -2 }]] },
  { y: 'Muhtar sokak temizliği için gönüllü arıyor.', s: [['Katıl (15 enerji)', { en: -15, it: 4, xp: { sosyal: 20 } }], ['İşim var de', {}]] },
  { y: 'Bir öğrenci sana danışmak istiyor.', s: [['Anlat (10 enerji)', { en: -10, it: 2, xp: { yonetim: 30 } }], ['Vaktin yok', {}]] },
  // Finans kararları: doğru cevap çoğu zaman hesapla bulunur
  { y: 'Peşin alırsan 90.000₺, 12 taksitle toplam 99.000₺ olan ekipmanı almak zorundasın. Enflasyon yıllık %24.', s: [['Taksitle al, para değer kaybediyor', { p: -84000, xp: { finans: 45 } }], ['Peşin al', { p: -90000, xp: { finans: 10 } }]], f: 1 },
  { y: 'Sosyal medyada "ayda %40 garanti kazanç" diyen bir yatırım grubu seni çağırıyor.', s: [['Uzak dur', { xp: { finans: 40 }, it: 1 }], ['50.000₺ dene', { p: -50000, sonra: [.12, { p: 90000, y: 'Yatırım grubu bu sefer ödedi, çoğu kişi parasını alamadı' }, { y: 'Yatırım grubu ortadan kayboldu, paran gitti' }] }]], f: 1 },
  { y: 'Acil durum paran var mı? Kombi bozuldu, kış ortası.', s: [['Hemen yenisini al', { p: -45000, en: 10 }], ['Usta çağır, tamir ettir', { p: -12000, sonra: [.55, { y: 'Kombi tamiri tuttu' }, { p: -48000, y: 'Kombi yine bozuldu, yenisini aldın' }] }]], f: 1 },
  { y: 'Sağlık sigortası teklif ediliyor.', s: [['Yaptır', { p: -24000, sonra: [.5, { y: 'Küçük bir ameliyatı sigorta karşıladı' }, { y: 'Sigortayı bu dönem kullanmadın' }], xp: { finans: 20 } }], ['Gerek yok de', { sonra: [.3, { p: -110000, y: 'Beklenmedik ameliyatı cebinden ödedin' }, { y: 'Sağlığın yerinde, sigortasız atlattın' }] }]], f: 1 },
  { y: 'Arkadaşın kredisine kefil olmanı istiyor.', s: [['Kefil ol', { it: 6, sonra: [.7, { it: 3, y: 'Arkadaşın kredisini düzenli ödedi' }, { p: -130000, y: 'Arkadaşın ödemedi, kefil olarak sen ödedin' }] }], ['Nazikçe reddet', { it: -2, xp: { finans: 20 } }]], f: 1 },
  { y: 'İndirimde lüks bir saat gördün, "yatırım" diyorlar.', s: [['Vazgeç, parayı çalıştır', { xp: { finans: 30 } }], ['60.000₺ ver al', { p: -60000, it: 6, sonra: [.3, { p: 82000, y: 'Saati kârla sattın' }, { p: 38000, y: 'Saati zararına elden çıkardın' }] }]], f: 1 },
  { y: 'Tedarikçi, toplu ödemeye yüzde 15 indirim veriyor.', s: [['100.000₺ peşin bağla', { p: -100000, sonra: [.85, { p: 116000, y: 'Toplu alım indirimi işine yaradı' }, { p: 55000, y: 'Tedarikçi malın yarısını geç ve eksik yolladı' }] }], ['Nakitte kal', { xp: { finans: 10 } }]], f: 1 },
  // Plazada mobbing: yalnızca masabaşı çalışana gelir
  { y: 'Plazada müdürün, toplantıda herkesin önünde emeğini küçümsedi.', s: [['Sakince cevap ver', { z: -6, it: 2, xp: { pazarlik: 40 } }], ['Sineye çek', { z: -18 }], ['İnsan kaynaklarına yaz', { z: -4, sonra: [.6, { z: 14, perf: 10, y: 'Şikâyetin haklı bulundu, müdürün özür diledi' }, { z: -10, y: 'İnsan kaynakları konuyu kapattı' }] }]], mob: 1 },
  { y: 'Akşam dokuzda mesaj geldi: "Bu sunum sabaha hazır olsun."', s: [['Sabahla, yetiştir', { z: -16, b: -14, perf: 15, p: 6000 }], ['Yarın mesaide yaparım de', { z: -3, perf: -8, xp: { yonetim: 25 } }]], mob: 1 },
  { y: 'Yaptığın işi başka biri kendi işi gibi anlattı.', s: [['Kanıtlarınla göster', { z: -5, perf: 10, xp: { pazarlik: 30 } }], ['Boş ver', { z: -15 }]], mob: 1 },
  { y: 'Ekip yemeğine seni çağırmadılar, dışlanıyorsun.', s: [['Ekiple açık konuş', { z: -4, xp: { sosyal: 45 } }], ['İçine at', { z: -17 }], ['Kendini yemeğe çıkar', { p: -4000, z: 6 }]], mob: 1 },
  { y: 'Müdürün iki kişilik işi sana yıktı.', s: [['İş yükünü konuş', { z: -5, perf: -4, xp: { yonetim: 35 } }], ['Hepsini üstlen', { z: -12, b: -16, perf: 18, p: 10000 }]], mob: 1 },
];
export const UNVAN = [[-1e12, 'Borçlu'], [0, 'Hevesli'], [5e5, 'Esnaf'], [2e6, 'İş bilir'], [6e6, 'Girişimci'], [2e7, 'Patron'], [6e7, 'Sanayici'], [2e8, 'Holding sahibi'], [7e8, 'Köşeyi dönen']];
export const KRIZ = { y: 'Piyasalarda panik: bankalar kredi musluğunu kısıyor, müşteri harcamayı kesti', s: 'kriz', e: -.38, faiz: 9 };
