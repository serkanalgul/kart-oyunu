// Köşeyi Dön · oyun verisi. Tutarlar başlangıç fiyatıyladır, enflasyon endeksi (eko.P) ile çarpılır.
export const GUN_MS = 48 * 60000, AY = 30;          // 1 oyun günü = 48 dk, 1 oyun ayı = 1 gerçek gün (sabah 06:00'da başlar)
export const SEMT = [
  { ad: 'Yokuşbaşı', m2: 7500, talep: .75, kira: .65, ne: 'Ucuz, hareketli, geleceği belirsiz' },
  { ad: 'Çarşıiçi', m2: 11000, talep: 1.1, kira: 1, ne: 'Esnafın kalbi, herkes buradan geçer' },
  { ad: 'Kampüs', m2: 10000, talep: 1, kira: .9, ne: 'Öğrenci dolu, kiracı hiç bitmez' },
  { ad: 'İskele', m2: 17000, talep: 1.25, kira: 1.4, ne: 'Yazın dolup taşar' },
  { ad: 'Plaza', m2: 22000, talep: 1.4, kira: 1.9, ne: 'Maaşlar yüksek, kiralar da' },
  { ad: 'Yalıboyu', m2: 42000, talep: 1.15, kira: 2.6, ne: 'Az ev, çok para' },
];
export const KIRA_ORAN = .016;                      // aylık kira / ev değeri
export const YET = { pazarlik: 'Pazarlık', finans: 'Finans', yonetim: 'Yönetim', teknik: 'Teknik', sosyal: 'Çevre' };
// sure: oyun günü. 30 gün = 1 gerçek gün
export const EGITIM = {
  bilgisayar: { ad: 'Bilgisayar kursu', f: 6000, sure: 4, xp: { teknik: 40 }, ne: 'Masabaşı işin ilk adımı' },
  ehliyet: { ad: 'Ticari ehliyet ve SRC', f: 9000, sure: 5, xp: { teknik: 20 }, ne: 'Taksi, minibüs ve otobüs için şart' },
  perde: { ad: 'Perde ustalığı', f: 12000, sure: 7, xp: { teknik: 60 }, ne: 'Plise perde atölyesi için şart' },
  muhasebe: { ad: 'Muhasebe sertifikası', f: 14000, sure: 10, on: ['bilgisayar'], xp: { finans: 80 }, ne: 'Muhasebe işi ve daha az vergi' },
  ingilizce: { ad: 'İngilizce', f: 18000, sure: 14, xp: { sosyal: 80 }, ne: 'Plaza işleri için' },
  emlak: { ad: 'Emlak danışmanlığı', f: 16000, sure: 8, xp: { pazarlik: 90 }, ne: 'Tapu masrafın yarıya iner' },
  yazilim: { ad: 'Yazılım kampı', f: 35000, sure: 24, on: ['bilgisayar'], xp: { teknik: 180 }, ne: 'Yazılımcı ol ya da şirket kur' },
  universite: { ad: 'Açıköğretim: İşletme', f: 45000, sure: 60, on: ['bilgisayar'], xp: { finans: 150, yonetim: 100 }, ne: 'Uzman ve müdür kadroları' },
  mba: { ad: 'Yönetim yüksek lisansı', f: 140000, sure: 75, on: ['universite', 'ingilizce'], xp: { yonetim: 300, finans: 200 }, ne: 'Genel müdürlüğün kapısı' },
};
export const MESLEK = {
  garson: { ad: 'Garson', m: 27000, yer: 'Köşe Lokantası', xp: 'sosyal' },
  kasiyer: { ad: 'Market kasiyeri', m: 29000, yer: 'Hesaplı Market', xp: 'finans' },
  cagri: { ad: 'Çağrı merkezi', m: 35000, on: ['bilgisayar'], yer: 'Alo Destek', xp: 'pazarlik', masa: 1 },
  muhasebeci: { ad: 'Muhasebe elemanı', m: 47000, on: ['muhasebe'], yer: 'Denk Müşavirlik', xp: 'finans', masa: 1 },
  ofis: { ad: 'Satın alma uzmanı', m: 62000, on: ['universite'], yer: 'Kule Holding', xp: 'pazarlik', masa: 1 },
  banka: { ad: 'Banka uzmanı', m: 78000, on: ['universite'], yet: { finans: 4 }, yer: 'Güven Bankası', xp: 'finans', masa: 1 },
  yazilimci: { ad: 'Yazılımcı', m: 92000, on: ['yazilim'], yet: { teknik: 3 }, yer: 'Bulut Yazılım', xp: 'teknik', masa: 1 },
  mudur: { ad: 'Şube müdürü', m: 135000, on: ['universite', 'ingilizce'], yet: { yonetim: 5 }, yer: 'Güven Bankası', xp: 'yonetim', masa: 1 },
  genel: { ad: 'Genel müdür', m: 240000, on: ['mba'], yet: { yonetim: 8 }, yer: 'Kule Holding', xp: 'yonetim', masa: 1 },
};
// kur: kuruluş, talep: günlük müşteri, f: satış fiyatı, mal: birim malzeme, isci: işçi başına günlük kapasite, kendi: işçisiz kapasite, kira: aylık
export const IS = {
  simit: { ad: 'Simit tezgâhı', kur: 24000, kira: 1500, talep: 41, f: 15, mal: 5.5, kendi: 33, isci: 33, maas: 13000, enc: 1, sektor: 'gida', malAd: 'Un ve susam', birim: 'simit', ne: 'En küçük adım, kendin durursun' },
  eticaret: { ad: 'İnternet mağazası', kur: 85000, kira: 4000, talep: 6.6, f: 340, mal: 190, kendi: 2.27, isci: 5.8, maas: 20000, enc: 2, on: ['bilgisayar'], sektor: 'tekno', malAd: 'Ürün', birim: 'paket', oynak: .5, ne: 'Talep bir gün uçar, bir gün durur' },
  kafe: { ad: 'Kafe', kur: 170000, kira: 15000, talep: 49, f: 85, mal: 27, kendi: 8.7, isci: 22, maas: 22000, enc: 3, sektor: 'gida', malAd: 'Çekirdek ve süt', birim: 'bardak', ne: 'Semti ve kalitesi her şeydir' },
  oto: { ad: 'Oto yıkama', kur: 230000, kira: 16000, talep: 13.2, f: 320, mal: 55, kendi: 1.91, isci: 5.2, maas: 22000, enc: 3, sektor: 'ulasim', malAd: 'Şampuan ve cila', birim: 'araç', ne: 'Sakin ama düzenli' },
  perde: { ad: 'Plise perde atölyesi', kur: 300000, kira: 17000, talep: 6.6, f: 950, mal: 430, kendi: 1.09, isci: 3.7, maas: 27000, enc: 4, on: ['perde'], sektor: 'tekstil', malAd: 'Plise kumaş ve profil', birim: 'perde', siparis: 1, uretim: 1, ne: 'Kumaşı ucuzken al, sipariş kap, zamanında teslim et' },
  yazilim: { ad: 'Yazılım şirketi', kur: 420000, kira: 22000, talep: 1, f: 7600, mal: 500, kendi: 0.15, isci: 0.31, maas: 62000, enc: 4, on: ['yazilim'], sektor: 'tekno', malAd: 'Sunucu kredisi', birim: 'iş', siparis: 1, oynak: .35, ne: 'Maaşlar ağır, projeler tatlı' },
  lokanta: { ad: 'Lokanta', kur: 520000, kira: 34000, talep: 50, f: 230, mal: 98, kendi: 4.2, isci: 12.3, maas: 26000, enc: 5, sektor: 'gida', malAd: 'Et ve sebze', birim: 'tabak', siparis: 1, ne: 'Yoğun iş, kalabalık ekip' },
  taksik: { ad: 'Kiralık plakalı taksi', kur: 130000, kira: 33000, talep: 23, f: 185, mal: 48, kendi: 6.7, isci: 21, maas: 32000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, semtsiz: 1, kalan: .75, malAd: 'Yakıt', birim: 'yolcu', ne: 'Plaka ağasına her ay kira ödersin' },
  taksi: { ad: 'Kendi plakan: taksi', kur: 190000, plaka: 1100000, kira: 2000, talep: 29, f: 185, mal: 48, kendi: 7.5, isci: 23, maas: 32000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, semtsiz: 1, kalan: .75, malAd: 'Yakıt', birim: 'yolcu', ne: 'Plaka hem çalışır hem değerlenir' },
  minibus: { ad: 'Minibüs hattı', kur: 620000, kira: 9000, talep: 222, f: 24, mal: 6, kendi: 56, isci: 216, maas: 36000, enc: 1, on: ['ehliyet'], sektor: 'ulasim', arac: 1, kalan: .8, malAd: 'Yakıt', birim: 'yolcu', siparis: 1, ne: 'Semtin hattını sen işletirsin' },
  otobus: { ad: 'Otobüs', kur: 1650000, kira: 18000, talep: 479, f: 24, mal: 6.2, kendi: 0, isci: 452, maas: 42000, enc: 2, on: ['ehliyet'], sektor: 'ulasim', arac: 1, kalan: .8, malAd: 'Yakıt', birim: 'yolcu', siparis: 1, ne: 'Büyük araç, büyük masraf, sağlam gelir' },
  otel: { ad: 'Butik otel', kur: 4200000, kira: 60000, talep: 7.6, f: 3100, mal: 620, kendi: 0, isci: 2.03, maas: 28000, enc: 6, on: ['ingilizce'], sektor: 'turizm', malAd: 'Oda malzemesi', birim: 'oda', oynak: .25, ne: 'Turizm coşarsa köşeyi döndürür' },
};
export const SEKTOR = { gida: 'Gıda', tekno: 'Teknoloji', ulasim: 'Ulaşım', tekstil: 'Tekstil', turizm: 'Turizm', insaat: 'İnşaat', banka: 'Banka' };
export const SEVIYE = { carp: [1, 1.6, 2.4, 3.4, 4.6], f: [0, .9, 1.5, 2.3, 3.3], sure: [0, 4, 9, 18, 32] }; // 5 seviye
export const YATIRIM = {
  altin: { ad: 'Gram altın', f: 7200, oyn: .012, ne: 'Enflasyondan kaçanların limanı' }, dolar: { ad: 'Dolar', f: 46, oyn: .007, ne: 'Kur sakinse uyur, panikte koşar' },
  kumas: { ad: 'Kumaş Sanayi', f: 84, oyn: .024, s: 'tekstil' }, yoltur: { ad: 'Yoltur Ulaşım', f: 132, oyn: .022, s: 'ulasim' }, bulut: { ad: 'Bulut Yazılım', f: 410, oyn: .034, s: 'tekno' },
  guven: { ad: 'Güven Bankası', f: 58, oyn: .02, s: 'banka' }, temel: { ad: 'Temel Yapı', f: 96, oyn: .026, s: 'insaat' }, kiyi: { ad: 'Kıyı Turizm', f: 220, oyn: .03, s: 'turizm' },
  tayfa: { ad: 'TayfaCoin', f: 12, oyn: .07, ne: 'Kimse ne işe yaradığını bilmiyor' },
};
export const EV_SEV = [
  { ad: 'Kiralık oda', kira: 6000, enerji: 0 }, { ad: 'Kiralık 1+1', kira: 13000, enerji: 1 }, { ad: 'Kiralık geniş daire', kira: 30000, enerji: 2 },
];
export const TASIT = [{ ad: 'Yürüyerek', f: 0, g: 0 }, { ad: 'Eski şahin', f: 90000, g: 3500, it: 3 }, { ad: 'Aile arabası', f: 420000, g: 7000, it: 8 }, { ad: 'Makam aracı', f: 1900000, g: 20000, it: 18 }];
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
export const SIPARISCI = { perde: ['leyla', 'orhan', 'sevgi'], yazilim: ['tolga', 'ferhat', 'orhan'], lokanta: ['orhan', 'sevgi'], minibus: ['sevgi', 'tolga'], otobus: ['sevgi', 'orhan'] };
export const SIP_AD = { perde: ['yeni sitenin perdeleri', 'otel yenilemesi', 'okul perdeleri', 'villa projesi'], yazilim: ['mobil uygulama', 'stok programı', 'randevu sistemi'], lokanta: ['düğün yemeği', 'öğle yemeği anlaşması'], minibus: ['okul servisi', 'personel servisi'], otobus: ['gezi turu', 'personel servisi'] };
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
  { y: 'Amcaoğlu acil borç istiyor. Ödeyeceğine yemin ediyor.', s: [['12.000₺ ver', { p: -12000, sonra: [.6, { p: 15000, y: 'Amcaoğlu borcunu fazlasıyla ödedi' }, { y: 'Amcaoğlu telefonlarını açmıyor' }], it: 2 }], ['Geçiştir', { it: -1 }]] },
  { y: 'Kahvede biri "bu hisse uçacak" diye fısıldıyor.', s: [['8.000₺ koy', { p: -8000, sonra: [.38, { p: 21000, y: 'Kahvedeki tüyo tuttu' }, { y: 'Kahvedeki tüyo battı' }] }], ['Kulak asma', { xp: { finans: 10 } }]] },
  { y: 'Eski patronun hafta sonu yardım istiyor.', s: [['Git (20 enerji)', { en: -20, p: 6500, it: 1 }], ['Dinlen', { en: 10 }]] },
  { y: 'Mahallede düğün var, davetiye geldi.', s: [['Altın tak', { p: -7000, it: 4, xp: { sosyal: 25 } }], ['Çiçek gönder', { p: -1500, it: 1 }], ['Gitme', { it: -2 }]] },
  { y: 'Yerde içi dolu bir cüzdan buldun.', s: [['Sahibini bul', { it: 4, sonra: [.5, { p: 5000, y: 'Cüzdanın sahibi ödül verdi' }, { y: 'Cüzdanın sahibi teşekkür etti' }] }], ['Cebine at', { p: 4000, it: -6 }]] },
  { y: 'Dişin zonkluyor.', s: [['Özele git', { p: -9000, en: 15 }], ['Randevu bekle', { en: -25 }]] },
  { y: 'Bir fuar için davetiye var, yol parası senden.', s: [['Katıl', { p: -5000, en: -15, xp: { sosyal: 40, pazarlik: 25 }, it: 2 }], ['Boş ver', {}]] },
  { y: 'Komşun güneş paneli ortaklığı öneriyor.', s: [['20.000₺ koy', { p: -20000, sonra: [.55, { p: 38000, y: 'Güneş paneli ortaklığı kazandırdı' }, { p: 4000, y: 'Güneş paneli işi zarar etti' }] }], ['Dosyayı incele (10 enerji)', { en: -10, xp: { finans: 30 } }]] },
  { y: 'Vergi dairesinden yazı geldi, eski bir beyan eksik.', s: [['Cezayı öde', { p: -6000 }], ['İtiraz et', { en: -15, sonra: [.5, { y: 'Vergi itirazın kabul edildi' }, { p: -11000, y: 'İtirazın reddedildi, faiziyle ödedin' }] }]] },
  { y: 'Telefonda kendini savcı diye tanıtan biri para istiyor.', s: [['Yüzüne kapat', { xp: { finans: 15 } }], ['15.000₺ gönder', { p: -15000, it: -2 }]] },
  { y: 'Muhtar sokak temizliği için gönüllü arıyor.', s: [['Katıl (15 enerji)', { en: -15, it: 4, xp: { sosyal: 20 } }], ['İşim var de', {}]] },
  { y: 'Bir öğrenci sana danışmak istiyor.', s: [['Anlat (10 enerji)', { en: -10, it: 2, xp: { yonetim: 30 } }], ['Vaktin yok', {}]] },
];
export const UNVAN = [[-1e12, 'Borçlu'], [0, 'Hevesli'], [2e5, 'Esnaf'], [1e6, 'İş bilir'], [3e6, 'Girişimci'], [1e7, 'Patron'], [3e7, 'Sanayici'], [1e8, 'Holding sahibi'], [4e8, 'Köşeyi dönen']];
export const KRIZ = { y: 'Piyasalarda panik: bankalar kredi musluğunu kısıyor, müşteri harcamayı kesti', s: 'kriz', e: -.38, faiz: 9 };
