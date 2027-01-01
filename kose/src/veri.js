// Köşeyi Dön · oyun verisi. Maaş, kira ve taksit günlüktür (1 gerçek gün = 30 oyun adımı). Tutarlar başlangıç fiyatıyladır, enflasyon endeksi (eko.P) ile çarpılır.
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
// 10 kiralık ev: kira günlük, en: oturana enerji, it: oturana itibar
export const EV = [
  { ad: 'Giriş kat stüdyo', e: '🚪', m2: 38, kira: 20000, en: 0, it: 0, semt: [0, 2] },
  { ad: '1+1 daire', e: '🏠', m2: 55, kira: 26000, en: 1, it: 0, semt: [2, 0] },
  { ad: '2+1 daire', e: '🏢', m2: 85, kira: 33000, en: 1, it: 1, semt: [3, 0] },
  { ad: 'Balkonlu 2+1', e: '🪴', m2: 95, kira: 41000, en: 2, it: 2, semt: [4, 2] },
  { ad: '3+1 site dairesi', e: '🏬', m2: 130, kira: 50000, en: 2, it: 3, semt: [1, 3] },
  { ad: 'Bahçeli ev', e: '🏡', m2: 150, kira: 70000, en: 3, it: 5, semt: [6, 7] },
  { ad: 'Dubleks', e: '🏘️', m2: 190, kira: 100000, en: 3, it: 8, semt: [8, 6] },
  { ad: 'Tasarım loft', e: '🏙️', m2: 170, kira: 150000, en: 4, it: 12, semt: [1, 3, 5] },
  { ad: 'Havuzlu villa', e: '🏰', m2: 380, kira: 240000, en: 5, it: 18, semt: [7, 8] },
  { ad: 'Deniz manzaralı penthouse', e: '🌅', m2: 320, kira: 400000, en: 6, it: 28, semt: [5, 1, 2] },
];
export const YET = { pazarlik: 'Pazarlık', finans: 'Finans', yonetim: 'Yönetim', teknik: 'Teknik', sosyal: 'Çevre' };
// Aynı anda bir eğitim alınır, en çok 5 gerçek saat. maas: masabaşı günlük maaşa eklenen, dal+gel: o işin kazancına yüzde katkı, dal tek başına: işi açar
export const EGITIM = {
  bilgisayar: { ad: 'Ofis programları', f: 15000, saat: 1, maas: 20000, xp: { teknik: 40 } },
  sunum: { ad: 'İletişim ve sunum', f: 30000, saat: 1, maas: 20000, xp: { sosyal: 60, pazarlik: 40 } },
  muhasebe: { ad: 'Muhasebe', f: 45000, saat: 2, maas: 20000, on: ['bilgisayar'], xp: { finans: 80 }, ne: 'İşletme vergini de üçte bir azaltır' },
  ingilizce: { ad: 'İngilizce', f: 70000, saat: 3, maas: 25000, xp: { sosyal: 80 } },
  isletme: { ad: 'İşletme diploması', f: 180000, saat: 5, maas: 45000, on: ['muhasebe'], xp: { finans: 120, yonetim: 100 } },
  proje: { ad: 'Proje yönetimi', f: 260000, saat: 4, maas: 50000, on: ['isletme'], xp: { yonetim: 150 } },
  mba: { ad: 'Yönetim yüksek lisansı', f: 600000, saat: 5, maas: 85000, on: ['proje', 'ingilizce'], xp: { yonetim: 250, finans: 150 } },
  eticaret1: { ad: 'E-ticarete giriş', f: 30000, saat: 1, dal: 'eticaret', xp: { teknik: 30 } },
  eticaret2: { ad: 'Reklam ve ürün seçimi', f: 120000, saat: 3, dal: 'eticaret', gel: 20, on: ['eticaret1'], xp: { finans: 40 } },
  eticaret3: { ad: 'Depo ve kargo yönetimi', f: 400000, saat: 4, dal: 'eticaret', gel: 25, on: ['eticaret2'], xp: { yonetim: 80 } },
  kafe1: { ad: 'Kafe işletmeciliği', f: 25000, saat: 1, dal: 'kafe', xp: { sosyal: 30 } },
  kafe2: { ad: 'Usta barista', f: 150000, saat: 3, dal: 'kafe', gel: 20, on: ['kafe1'], xp: { teknik: 50 } },
  sandvic1: { ad: 'Gıda ve hijyen belgesi', f: 30000, saat: 1, dal: 'sandvic', xp: { teknik: 30 } },
  sandvic2: { ad: 'Menü ve şube yönetimi', f: 180000, saat: 3, dal: 'sandvic', gel: 20, on: ['sandvic1'], xp: { yonetim: 60 } },
  perde1: { ad: 'Plise perde ustalığı', f: 60000, saat: 2, dal: 'perde', xp: { teknik: 60 } },
  perde2: { ad: 'Ölçü ve kusursuz montaj', f: 200000, saat: 3, dal: 'perde', gel: 15, on: ['perde1'], xp: { teknik: 90 } },
  perde3: { ad: 'Toplu proje satışı', f: 600000, saat: 4, dal: 'perde', gel: 25, on: ['perde2'], xp: { pazarlik: 120 } },
  otobus1: { ad: 'Halk otobüsü işletme belgesi', f: 150000, saat: 3, dal: 'otobus', xp: { teknik: 40, yonetim: 40 } },
  otobus2: { ad: 'Filo ve hat planlama', f: 500000, saat: 4, dal: 'otobus', gel: 20, on: ['otobus1'], xp: { yonetim: 120 } },
  otel1: { ad: 'Turizm ve otelcilik', f: 800000, saat: 5, dal: 'otel', on: ['ingilizce'], xp: { sosyal: 120, yonetim: 80 } },
  otel2: { ad: 'Otel genel müdürlüğü', f: 2000000, saat: 5, dal: 'otel', gel: 25, on: ['otel1'], xp: { yonetim: 200 } },
  ekip: { ad: 'Ekip yönetimi', f: 80000, saat: 2, xp: { yonetim: 110 }, ne: 'Daha çok iş yeri açabilirsin' },
  borsa: { ad: 'Borsa ve yatırım', f: 35000, saat: 1, xp: { finans: 90 }, ne: 'Borsa komisyonun yarıya iner' },
};
// Masabaşı iş: kimse batırmaz, ama maaş yalnız eğitimle büyür
export const MESLEK = { memur: { ad: 'Masabaşı çalışan', m: 45000, yer: 'Kule Plaza', semt: 5, xp: 'finans', masa: 1 } };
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
// kur: kuruluş, talep: adımda müşteri, f: satış fiyatı, mal: birim malzeme, isci: bir normal elemanın kapasitesi, kendi: elemansız kapasite. kira ve maaş günlük
export const IS = {
  eticaret: { ad: 'İnternet mağazası', kur: 500000, kira: 15000, talep: 15.8, f: 750, mal: 430, kendi: 4.52, isci: 9.49, maas: 42000, enc: 3, on: ['eticaret1'], sektor: 'tekno', malAd: 'Ürün', birim: 'paket', oynak: .35, ne: 'Moda ürünü yakala, kargoyu iyi yönet' },
  kafe: { ad: 'Kafe', kur: 1000000, kira: 45000, talep: 110, f: 160, mal: 52, kendi: 19.4, isci: 49.7, maas: 42000, enc: 3, on: ['kafe1'], sektor: 'gida', malAd: 'Çekirdek ve süt', birim: 'bardak', ne: 'Semti ve menüsü her şeydir' },
  sandvic: { ad: 'Sandviç dükkânı', kur: 1500000, kira: 48000, talep: 90.4, f: 260, mal: 95, kendi: 21, isci: 36.2, maas: 42000, enc: 4, on: ['sandvic1'], sektor: 'gida', malAd: 'Ekmek ve malzeme', birim: 'sandviç', siparis: 1, ne: 'Öğle kuyruğu ve ofislere toplu sipariş' },
  perde: { ad: 'Plise perdeci', kur: 1800000, kira: 48000, talep: 10.5, f: 2600, mal: 1150, kendi: 1.74, isci: 5.88, maas: 48000, enc: 4, on: ['perde1'], sektor: 'tekstil', malAd: 'Plise kumaş ve profil', birim: 'perde', siparis: 1, ne: 'Esnaflık işi: kumaşı ucuzken al, siparişi zamanında teslim et' },
  otobus: { ad: 'Halk otobüsü', kur: 10000000, kira: 40000, talep: 1170, f: 38, mal: 9.8, kendi: 0, isci: 594, maas: 45000, enc: 3, on: ['otobus1'], sektor: 'ulasim', arac: 1, kalan: .8, malAd: 'Yakıt', birim: 'yolcu', siparis: 1, ne: 'Hattını seç, şoförünü bul, bakımı aksatma' },
  otel: { ad: 'Otel', kur: 40000000, kira: 250000, talep: 19.8, f: 7500, mal: 1500, kendi: 0, isci: 5.49, maas: 45000, enc: 6, on: ['otel1'], sektor: 'turizm', malAd: 'Oda malzemesi', birim: 'oda', oynak: .25, ne: 'En büyük iş: turizm coşarsa köşeyi döndürür' },
};
// Eleman: ucuzu az iş yapar ve sorun çıkarır, ustası pahalıdır ama işi büyütür
export const ELEMAN = [{ ad: 'Ucuz', m: .65, kap: .75, t: .92, sorun: 2.4 }, { ad: 'Normal', m: 1, kap: 1, t: 1, sorun: 1 }, { ad: 'Usta', m: 1.55, kap: 1.35, t: 1.12, sorun: .25 }];
// Günlük yönetim kararları. Etkiler çarpandır: t müşteri, f fiyat, m malzeme, s sorun, k kalite değişimi
export const TREND = ['Telefon aksesuarı', 'Spor giyim', 'Ev ve dekor', 'Oyuncak', 'Kişisel bakım'];
export const OPS = {
  eticaret: [{ id: 'urun', ad: 'Ne satıyorsun?', s: TREND.map((ad, i) => ({ ad, tr: i })) }, { id: 'kargo', ad: 'Kargo', s: [{ ad: 'En ucuz', m: .94, s: 1.7, k: -.5, ne: 'Kâr artar ama paket kaybolur' }, { ad: 'Standart' }, { ad: 'Ertesi gün', m: 1.07, t: 1.14, s: .6, k: .5, ne: 'Maliyetli ama müşteri bayılır' }] }],
  kafe: [{ id: 'menu', ad: 'Menü', s: [{ ad: 'Sade', m: .9, t: .93, ne: 'Az çeşit, düşük maliyet' }, { ad: 'Tatlılı', ne: 'Dengeli' }, { ad: 'Nitelikli kahve', m: 1.25, f: 1.16, t: .98, ne: 'Kaliteli elemanla çok kazandırır', s: 1.2 }] }],
  sandvic: [{ id: 'malzeme', ad: 'Malzeme', s: [{ ad: 'Ekonomik', m: .8, t: .88, s: 1.5, ne: 'Ucuz ama şikâyet gelir' }, { ad: 'Günlük taze' }, { ad: 'Seçkin', m: 1.2, f: 1.13, s: .7, ne: 'Pahalı ama övülür' }] }],
  perde: [{ id: 'kumas', ad: 'Kumaş', s: [{ ad: 'Ekonomik', m: .78, f: .93, s: 1.7, ne: 'Ucuz ama sararır, iade gelir' }, { ad: 'Standart' }, { ad: 'Birinci sınıf', m: 1.25, f: 1.17, s: .6, ne: 'Pahalı ama tavsiye edilirsin' }] }, { id: 'termin', ad: 'Teslim sözü', s: [{ ad: 'Hızlı', t: 1.16, s: 1.6, ne: 'Çok iş gelir, hata artar' }, { ad: 'Normal' }, { ad: 'Özenli', t: .93, f: 1.05, s: .5, ne: 'Az iş, temiz iş' }] }],
  otobus: [{ id: 'hat', ad: 'Hat', s: [{ ad: 'Sahil hattı', t: .88, m: .85, s: .6, ne: 'Sakin, az yıpratır' }, { ad: 'Merkez hattı' }, { ad: 'Köprü hattı', t: 1.18, m: 1.2, s: 1.5, ne: 'Dolu gider ama yorar' }] }],
  otel: [{ id: 'hizmet', ad: 'Hizmet', s: [{ ad: 'Yalnız oda', m: .75, f: .9 }, { ad: 'Kahvaltı dahil' }, { ad: 'Her şey dahil', m: 1.5, f: 1.25, s: 1.3, ne: 'Kadron güçlüyse çok kazandırır' }] }],
};
// Çıkan sorunlar: zamanında çözersen masrafı az, bırakırsan iki katından fazla
export const SORUN = {
  eticaret: ['Kargoda paketler kayboldu', 'Toplu iade geldi', 'Sahte sipariş verildi', 'Ürün görseli yanıltıcı diye şikâyet var'], kafe: ['Kahve makinesi arızalandı', 'Kasada açık çıktı', 'Müşteri kötü yorum yazdı'],
  sandvic: ['Buzdolabı bozuldu, malzeme yandı', 'Yanlış toplu sipariş hazırlandı', 'Müşteri şikâyet etti'], perde: ['Ölçü yanlış alındı, perdeler olmadı', 'Kumaş defolu çıktı', 'Montajda duvar zarar gördü', 'Müşteri perdeyi iade ediyor'],
  otobus: ['Otobüs yolda kaldı', 'Küçük bir kaza oldu', 'Şoför seferi kaçırdı'], otel: ['Odaları su bastı', 'Çift rezervasyon yapıldı', 'Müşteri kötü yorum yazdı', 'Klima sistemi durdu'],
};
export const SEKTOR = { gida: 'Gıda', tekno: 'Teknoloji', ulasim: 'Ulaşım', tekstil: 'Tekstil', turizm: 'Turizm', insaat: 'İnşaat', banka: 'Banka', enerji: 'Enerji', sanayi: 'Sanayi', maden: 'Maden', iletisim: 'İletişim' };
export const SEVIYE = { carp: [1, 1.6, 2.4, 3.4, 4.6], f: [0, .9, 1.5, 2.3, 3.3], sure: [0, 4, 9, 18, 32] }; // 5 seviye
// oyn: bir günlük tipik oynama. Başlangıç fiyatları 31 Aralık 2026 kapanışıdır, sonrası oyunun kendi piyasasıdır.
export const YATIRIM = {
  altin: { ad: 'Gram altın', f: 5964, oyn: .016, ne: 'Kriz zamanlarının limanı' }, gumus: { ad: 'Gram gümüş', f: 70.56, oyn: .028, ne: 'Altından daha hareketli' }, bitcoin: { ad: 'Bitcoin', f: 2467000, oyn: .04, ne: 'En oynak yatırım, kesri de alınır' },
  ISCTR: { ad: 'İş Bankası', f: 14.25, oyn: .03, s: 'banka' },
  AKBNK: { ad: 'Akbank', f: 61.05, oyn: .03, s: 'banka' },
  GARAN: { ad: 'Garanti BBVA', f: 142, oyn: .03, s: 'banka' },
  YKBNK: { ad: 'Yapı Kredi', f: 34.64, oyn: .03, s: 'banka' },
  VAKBN: { ad: 'VakıfBank', f: 27.68, oyn: .03, s: 'banka' },
  THYAO: { ad: 'Türk Hava Yolları', f: 344, oyn: .03, s: 'turizm' },
  PGSUS: { ad: 'Pegasus', f: 170.4, oyn: .03, s: 'turizm' },
  TAVHL: { ad: 'TAV Havalimanları', f: 288.5, oyn: .03, s: 'turizm' },
  ASELS: { ad: 'Aselsan', f: 406.75, oyn: .03, s: 'tekno' },
  TUPRS: { ad: 'Tüpraş', f: 374.5, oyn: .03, s: 'enerji' },
  ASTOR: { ad: 'Astor Enerji', f: 151, oyn: .03, s: 'enerji' },
  PETKM: { ad: 'Petkim', f: 15.65, oyn: .03, s: 'enerji' },
  KCHOL: { ad: 'Koç Holding', f: 186.7, oyn: .03, s: 'sanayi' },
  SAHOL: { ad: 'Sabancı Holding', f: 78.45, oyn: .03, s: 'sanayi' },
  SISE: { ad: 'Şişecam', f: 32.9, oyn: .03, s: 'sanayi' },
  FROTO: { ad: 'Ford Otosan', f: 63.25, oyn: .03, s: 'sanayi' },
  TOASO: { ad: 'Tofaş', f: 306.75, oyn: .03, s: 'sanayi' },
  GUBRF: { ad: 'Gübre Fabrikaları', f: 279.25, oyn: .03, s: 'sanayi' },
  SASA: { ad: 'Sasa Polyester', f: 1.35, oyn: .03, s: 'tekstil' },
  EREGL: { ad: 'Ereğli Demir Çelik', f: 32.5, oyn: .03, s: 'maden' },
  KRDMD: { ad: 'Kardemir', f: 33.26, oyn: .03, s: 'maden' },
  TRALT: { ad: 'Türk Altın İşletmeleri', f: 34.98, oyn: .03, s: 'maden' },
  TRMET: { ad: 'TR Anadolu Metal', f: 107.1, oyn: .03, s: 'maden' },
  BIMAS: { ad: 'BİM', f: 417, oyn: .03, s: 'gida' },
  MGROS: { ad: 'Migros', f: 426, oyn: .03, s: 'gida' },
  AEFES: { ad: 'Anadolu Efes', f: 14.94, oyn: .03, s: 'gida' },
  TCELL: { ad: 'Turkcell', f: 83.95, oyn: .03, s: 'iletisim' },
  TTKOM: { ad: 'Türk Telekom', f: 42.7, oyn: .03, s: 'iletisim' },
  ENKAI: { ad: 'Enka İnşaat', f: 82.45, oyn: .03, s: 'insaat' },
  EKGYO: { ad: 'Emlak Konut', f: 15.55, oyn: .03, s: 'insaat' },
};
export const TASIT = [{ ad: 'Yürüyerek', f: 0, g: 0 }, { ad: 'Eski şahin', f: 350000, g: 9000, yol: .85, it: 3 }, { ad: 'Aile arabası', f: 1400000, g: 18000, yol: .7, it: 8 }, { ad: 'Makam aracı', f: 6000000, g: 55000, yol: .5, it: 18 }];
// huy: esneklik (pazarlık payı), sabır, kin (sözünde durmayana)
export const BOT = {
  nermin: { ad: 'Nermin Hanım', is: 'Bankacı', e: '👩‍💼', esnek: .05, sabir: 3, ne: 'Kurallara bağlı, düzenli ödeyeni sever' },
  cevdet: { ad: 'Tüccar Cevdet', is: 'Tüccar', e: '🧔', esnek: .13, sabir: 4, ne: 'Fiyatı hep şişirir, ısrar edersen iner' },
  ferhat: { ad: 'Ferhat Bey', is: 'Yatırımcı', e: '🕴️', esnek: .07, sabir: 2, ne: 'Vakti az, düşük teklife kalkar gider' },
  leyla: { ad: 'Mimar Leyla', is: 'Mimar', e: '👩‍🎨', esnek: .1, sabir: 3, ne: 'Zamanında teslimi her şeyden çok önemser' },
  orhan: { ad: 'Otelci Orhan', is: 'Otel zinciri', e: '🤵', esnek: .08, sabir: 3, ne: 'Büyük sipariş verir, sıkı pazarlık yapar' },
  sevgi: { ad: 'Müdire Sevgi', is: 'Okul müdürü', e: '👩‍🏫', esnek: .12, sabir: 4, ne: 'Bütçesi belli, sözünde durur' },
  tolga: { ad: 'Girişimci Tolga', is: 'Teknoloji', e: '👨‍💻', esnek: .18, sabir: 3, ne: 'Heyecanlı, fiyatı pek bilmez' },
};
export const SIPARISCI = { perde: ['leyla', 'orhan', 'sevgi'], sandvic: ['tolga', 'ferhat'], otobus: ['sevgi', 'orhan'] };
export const SIP_AD = { perde: ['yeni sitenin perdeleri', 'otel yenilemesi', 'okul perdeleri', 'villa projesi'], sandvic: ['plaza toplantı menüsü', 'şantiye öğle yemeği'], otobus: ['gezi turu', 'personel servisi'] };
// h: sektör etkisi, et: gerçekleşirse talep/hisse, sure: gün
export const HABER = [
  { y: 'Belediye toplu taşımaya destek veriyor', s: 'ulasim', e: .22 }, { y: 'Akaryakıta büyük zam konuşuluyor', s: 'ulasim', e: -.22 }, { y: 'Yeni konut projeleri perde siparişlerini artırdı', s: 'tekstil', e: .28 }, { y: 'İplik ithalatında gecikme var', s: 'tekstil', e: -.28 },
  { y: 'Yabancı yatırımcı yazılım şirketi arıyor', s: 'tekno', e: .3 }, { y: 'Siber saldırı teknoloji şirketlerini sarstı', s: 'tekno', e: -.3 }, { y: 'Turist sayısı rekor kırıyor', s: 'turizm', e: .35 }, { y: 'Uçuş iptalleri otelleri vurdu', s: 'turizm', e: -.35 },
  { y: 'Yeme içme harcamaları hızlandı', s: 'gida', e: .18 }, { y: 'Gıda denetimleri sıklaşıyor', s: 'gida', e: -.18 }, { y: 'Merkez bankasından sıkı duruş', s: 'banka', e: -.22, faiz: 3 }, { y: 'Faiz indirimi beklentisi güçlendi', s: 'banka', e: .2, faiz: -3 },
  { y: 'Kentsel dönüşüm hızlanıyor', s: 'insaat', e: .25 }, { y: 'Rafinericilerin kârı beklentiyi aştı', s: 'enerji', e: .22 }, { y: 'Petrol fiyatları sert düştü', s: 'enerji', e: -.22 }, { y: 'İhracat siparişleri hızlandı', s: 'sanayi', e: .2 }, { y: 'Fabrikalarda enerji maliyeti arttı', s: 'sanayi', e: -.2 }, { y: 'Metal fiyatları yükseliyor', s: 'maden', e: .25 }, { y: 'Çelik talebi zayıfladı', s: 'maden', e: -.25 }, { y: 'Yeni şebeke yatırımları açıklandı', s: 'iletisim', e: .18 }, { y: 'İletişim vergileri tartışılıyor', s: 'iletisim', e: -.18 },
  { y: 'İnşaat maliyetleri uçtu', s: 'insaat', e: -.25 },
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
  { y: 'Akşam dokuzda mesaj geldi: "Bu sunum sabaha hazır olsun."', s: [['Sabahla, yetiştir', { z: -16, b: -14, perf: 15 }], ['Yarın mesaide yaparım de', { z: -3, perf: -8, xp: { yonetim: 25 } }]], mob: 1 },
  { y: 'Yaptığın işi başka biri kendi işi gibi anlattı.', s: [['Kanıtlarınla göster', { z: -5, perf: 10, xp: { pazarlik: 30 } }], ['Boş ver', { z: -15 }]], mob: 1 },
  { y: 'Ekip yemeğine seni çağırmadılar, dışlanıyorsun.', s: [['Ekiple açık konuş', { z: -4, xp: { sosyal: 45 } }], ['İçine at', { z: -17 }], ['Kendini yemeğe çıkar', { p: -4000, z: 6 }]], mob: 1 },
  { y: 'Müdürün iki kişilik işi sana yıktı.', s: [['İş yükünü konuş', { z: -5, perf: -4, xp: { yonetim: 35 } }], ['Hepsini üstlen', { z: -12, b: -16, perf: 18 }]], mob: 1 },
];
export const UNVAN = [[-1e12, 'Borçlu'], [0, 'Hevesli'], [5e5, 'Esnaf'], [2e6, 'İş bilir'], [6e6, 'Girişimci'], [2e7, 'Patron'], [6e7, 'Sanayici'], [2e8, 'Holding sahibi'], [7e8, 'Köşeyi dönen']];
export const KRIZ = { y: 'Piyasalarda panik: bankalar kredi musluğunu kısıyor, müşteri harcamayı kesti', s: 'kriz', e: -.38, faiz: 9 };
