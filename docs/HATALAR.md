# Son tur (9e5dddd üzeri)
Yeni kod gözden geçirildi. **Düzeltildi:** (1) `world/tracks/kar.js`: col/dag'dan sonra Buzul Zirve zamana karşı açılınca önceki pistin atlası GPU'da kalıyordu, artık pistin kendi gölge malzemesi var (12 yarışta doku 9 yerine sabit); (2) `net/store.js` cup(): bozuk kupa kaydı eleniyor; (3) `audio/audio.js` ui(): rekor/madalya sesi, yarıştan çıkılınca menüde geç çalmıyor.
**Testler:** `hata-fuzz` kupa (4 yarış → podyum, puan toplamı 39×yarış) ve paylaşma (başarı/vazgeçme/izin yok/hiç yok) içeriyor; `hata-safari` WebKit'te menü → kupa → 4 yarış → podyum → menü.
**Kalan:** kötü ağda ortak tablo en geç 8 sn'de gelir (yerel tablo hemen görünür). Gerçek iPhone denenmedi.
Aşağısı ilk turun kaydıdır; 1-11 işlendi.

# HATALAR: hata avı ve iPhone başarımı

**Nasıl bakıldı:** kaynak ve `node build.mjs` çıktısı (depodaki dist/ ellenmedi, /tmp'de derlendi), masaüstü Chrome + yazılım çizici. **Gerçek iPhone'da ve Safari'de hiçbir şey denenmedi**; iOS'a özgü maddeler ayrı işaretli. Kod değiştirilmedi.
**Kanıt:** `node tests/hata-kanit.mjs [ad]`, `hata-ag`, `hata-baglam`, `hata-sizinti`, `hata-fuzz <tohum> <adım>`, `hata-perf cizim|cpu|ilk`, `hata-dagilim`. Başına `HEDEF=yayin` koyunca derlenmiş sürüm sınanır (`hata-ag` hariç).
**Hazır düzeltme:** 1-11'in tamamı `node tests/hata-duzelt.mjs /home/user/kart` ile uygulanır (yalnız metin değiştirir, bulamadığını atlayıp söyler; ikinci parametre dosya süzgeci). /tmp kopyasında uygulandı: aşağıdaki kanıtların hepsi TAMAM'a döndü (10'daki bekleme süresi hariç), derleme ve fuzz temiz. Satır numaraları 9c938c3 sürümüne göredir.

## A: mutlaka

1. **Telefonda WebGL kaybından sonra Buzul Zirve kararıyor, oyun arkada sürüyor.** Kök neden: `world/tracks/kar.js:104`, `neon.js:109` ortam haritası yalnız GPU'da üretiliyor, geri gelince boş; `main.js` kaybı hiç dinlemiyor. Üretme: `hata-baglam.mjs`: kar karesinde piksellerin %75'i, neon'da %14'ü değişiyor (col, dag aynı). Düzeltme: iki pistte `let env = …` ve dönüşe `restore() { env = envFrom(rd, sky, scene, .8); }` (neon .7); main.js'e:
   ```js
   canvas.addEventListener('webglcontextlost', () => { if (app.game && app.game.phase !== 'finished') { app.pause(true); ui.showPause?.(); } });
   canvas.addEventListener('webglcontextrestored', () => { app.game?.world.restore?.(); if (app.game?.paused) app.game.render(); });
   ```
   Sahibi: Manzara B + Şef.
2. **Yükleme sırasında başka uygulamaya geçip dönünce yarış motor ve efekt sesi olmadan başlıyor.** Kök neden: `ui/ui.js:47` yalnız `g.paused = false` yapıyor, `main.js:16`'nın verdiği ses duraklatması kalkmıyor. Üretme: `hata-kanit sessiz` (sürüş kazancı 0). Düzeltme: `g.paused = false` yerine `app.pause(false)`. Sahibi: Arayüz.
3. **Yarış bir daha hiç açılmıyor.** Kök neden: `ui/ui.js:40` `starting = true` ve `go('loading')` `try` dışında; bilinmeyen pist kimliği hata atınca bayrak açık kalıyor. Üretme: `hata-kanit gecersiz` (kayıtlı pist adı eski/bozuksa olur). Düzeltme: `app.endRace(); hud.stop(); go('loading', o); app.renderer.clear();` satırını `try` içine al, öncesine `if (!TRACK_IDS.includes(o.trackId)) o = { ...o, trackId: 'col' };`. Sahibi: Arayüz.
4. **İsim çakışınca gerçek sahibinin hesabı kilitleniyor** (Supabase açılınca). Kök neden: `net/store.js:74` `_flush` yanlış PIN alan kaydı sonsuza dek yeniden yolluyor; `supabase.sql:70` her 5 yanlışta kilitliyor. Üretme: `hata-ag` (açılışta 3, üç bağlantı olayından sonra 12 yanlış deneme; sahte sunucu). Düzeltme: `r.error === 'pin'` olunca oyuncuya `pinHatali: true` yaz, döngü başında `if (pl?.pinHatali) continue;`. Doğru girişte `login` kaydı yeniden yazdığı için bayrak silinir. Ayrıca arayüz `store.problem === 'pin'` iken "Bu isim başkasının, yeniden giriş yap" demeli (hazır düzeltmede yok). Sahibi: Arayüz+rekor.
5. **Eğme seçiliyken veri gelmezse kart yönetilemiyor.** Kök neden: `drive/input.js` `tiltSteer` 0 döndürüyor, `ui/hud.js` yön tuşlarını gizliyor. Üretme: `hata-kanit egme`. iOS'ta sayfa her açılışta izni yeniden ister; izin penceresi kapatılırsa bu duruma düşülebilir (telefonda denenmedi). Düzeltme: `hud.js:50`: `const eg = ctx.set.mode === 'tilt' && app.controls.tiltLive; if (eg !== egik) { egik = eg; root.classList.toggle('tilt', eg); measure(); }`; `start()`'ta `egik = null`; `ui.js` applySettings'teki `toggle('tilt', …)` kalkar. Sahibi: Arayüz.
6. **Otomatik kalite bir kez düşünce bir daha yükselmiyor, 48 Hz ekranı yavaş sanıyor.** Kök neden: `ui/ui.js:37` sabit 20,5 ms ortalama; düşen `autoLevel` kalıcı. Üretme: `hata-kanit kalite`: bir sıcak yarıştan sonra 4 serin yarış hâlâ seviye 1; 48 Hz'te gereksiz düşüş; düşük güç modunda (30 kare) yarış içinde iki kez yeniden boyutlama. Düzeltme (hata-duzelt.mjs'de tam hâli): ekran hızını menüde ölç (120 karenin %25'lik değeri), `dt > 1,35 × ekran periyodu` olan kare oranı arka arkaya iki pencerede %12'yi geçerse düşür, kazanç %8'den azsa geri al ve o yarışta bırak; yükseltmeyi yalnız yarış başında, temiz yarıştan sonra ve artan beklemeyle (1, 2, 4, 8 yarış) dene. Benzetimde sınandı, telefonda ayarlanmalı. Sahibi: Arayüz.

## B: önemli

7. **Bozuk kayıt oyunu açtırmıyor ya da tabloyu çökertiyor.** `autoLevel: -1` → `ui/ui.js:33` açılışta çöker; `nt.runs` içinde `null` → `net/store.js:50` pist ve rekor ekranı çöker. Üretme: `hata-kanit bozuk`. Normal kullanımda oluştuğu görülmedi. Düzeltme: `createUI`'da `set = temiz(store.settings)` (sayıları aralığa, seçenekleri listeye sıkıştırır); store'da `kosular()` geçersiz satırları eler. Sahibi: Arayüz+rekor.
8. **Duraklatılmışken telefon çevrilince ya da grafik ayarı değişince arka plan düz mora dönüyor.** Kök neden: `main.js:11` tuvali boşaltıyor, döngü duraklatmada çizmiyor; üstelik `setPixelRatio` + `setSize` tamponu iki kez ayırıyor. Üretme: `hata-kanit duraklat`, `hata-kanit cift`. Düzeltme: boyut/oran gerçekten değiştiyse tek `renderer.setDrawingBufferSize(w, h, this.pixelRatio)`, ardından `if (this.game?.paused) this.game.render()`. Sahibi: Şef.
9. **WebGL açılamazsa boş ekran.** `main.js:5`. Üretme: `hata-baglam`. Düzeltme: `try/catch` ile `#ui`'ye "Oyun açılamadı… Safari'yi kapatıp yeniden aç" yaz. Sahibi: Şef.
10. **Kötü ağda sonuç ekranı 16 sn "Kaydediliyor…"; bu sırada "Rekorlar"a dokunmak bir şey yapmıyor ve sonra da yenilenmiyor.** Kök neden: `ui/screens.js:123` ağı bekliyor (8 + 8 sn), sekme `rows` boşken yutuluyor. Üretme: `hata-ag`. Düzeltme: `store.submit(res)` çağrısından hemen sonra yerel tabloyu göster, seçili sekmeyi `sekme`'de tut, veri gelince o sekmeyi yenile; `store.js` TIMEOUT 8000→4000 (ortak tablo en geç 8 sn'de gelir). Sahibi: Arayüz.
11. **Eğmeye geçiş anında parmak yön tuşundaysa hata.** `ui/hud.js:28` `steerZ` null. Üretme: `hata-kanit hud`. Düzeltme: `if (!steerZ) return;`. Sahibi: Arayüz.
12. **Kare başına ≈110-135 KB çöp** (sim + görsel + ses + arayüz; profil açıkken ölçüldü, değer şişmiş olabilir). Okumadan görülen adaylar: `core/game.js` `ranks()` her adımda dizi kopyalayıp sıralıyor, `karts.forEach` kapanışları, `ui/hud.js` güç kurasında 85 ms'de bir `innerHTML`. Payları ayrı ölçülmedi. Düzeltme: `ranks()` tek diziyi yerinde sıralasın (`this.order`), kapanışlar `for` olsun, kura simgeleri baştan DOM'da durup yalnız `hidden` değişsin. Sahibi: Şef, Arayüz.

## Başarım ölçümleri (844x390, yüksek kalite, 8 kart, gölge geçişi dahil, 3 sn'de bir)

| Pist | Ort. / en çok çağrı | Ort. / en çok üçgen | Gölgenin ort. payı |
|---|---|---|---|
| Kızıl Kanyon | 80 / 116 | 271 bin / **379 bin** | 12 çağrı, 62 bin |
| Yeşil Geçit | 77 / 124 | 226 bin / **373 bin** | 9 çağrı, 40 bin |
| Neon Liman | 62 / 99 | 156 bin / 275 bin | 3 çağrı, 21 bin |
| Buzul Zirve | 65 / 108 | 171 bin / 291 bin | 10 çağrı, 47 bin |

- Çağrı bütçesi (160) tutuyor; **üçgen bütçesi (300 bin) col ve dag'da aşılıyor**. En pahalı 5 an: col geri sayım 379 bin/116; dag geri sayım 373 bin/124; col 14. sn (tur %32) 365 bin; col 17. sn (%41) 349 bin; col 26. sn (%64) 347 bin.
- col %32'de dağılım: zemin 74 bin, 7 rakip 73 bin, `nesne` 56 bin, `uzakNesne` 38 bin, oyuncu 28 bin (kart payları gölge dahil). Gölge haritasında kartlar 56 bin, dünya 28 bin.
- Ölçülen sahnelerde (col, dag, kar) dünya + kart dokuları 23-32 MB (hesap), 1024 px üstü yok. Neon'un MB'ı ölçülmedi.
- **JS süresi (4x yavaşlatma, çizim hariç):** ort. 1,4-2,3 ms, p95 3,5-4,7 ms, en çok 13-19 ms. İşlemci darboğaz görünmüyor; çizim komutlarının süresi bu ölçümde yok. İlk 10 (col, ölçüm aracının kendi payı ve çöp toplama çıkarıldı): `kartModel.js:35` animate %5,5, `kartModel.js:33` update %5,3, `fx.js:115` kart %4,9, `kart.js:39` step %3,4, `game.js:31` ranks sıralaması %3,3, `items.js:57` step %2,7, three `setFromEuler` %2,5, `fx.js:165` update %2,4, `driver.js:54` step %2,3, `track.js:49` deltaS %2,2.
- **Yarış açılışı (4x yavaşlatma, yazılım çizici):** toplam 5,4-6,7 sn. Dünya + modeller tek parça **2,5-4,1 sn ana iş parçacığını donduruyor**; gölgelendirici derleme ≈0,6 sn. İlk 75 sn'lik sürüşte yeni program ya da doku yüklenmedi: yarış ortası derleme takılması görülmedi.
- **Sızıntı yok:** art arda 12 yarışta geometri 17→19, doku 6, program 5→6, dinleyici 65 sabit; yığın 9→12 MB.
- **İndirme:** JS 1.167 KB (gzip 378, brotli 317), CSS 33 KB (gzip 11), simgeler 396 KB.

## iPhone'da 60 kare için öneriler (tahmini kazanç sırasıyla; kazançlar telefonda ölçülmedi)

1. **Rakipler gölge haritasına girmesin** (`models/kartModel.js:21` `k.castShadow = !ghost && isPlayer`, altlarına yumuşak leke): ölçülen dağılıma göre ≈42 bin üçgen. Tek başına col'u bütçeye sokmaz. Sahibi: Karakter.
2. **Zemin ve `nesne`/`uzakNesne` sadeleştirme** (col, dag): 90 m ötesinde yarı çözünürlük zemin, sade kaya/kaktüs. Hedef -60 bin. Sahibi: Manzara A.
3. **iPhone 11/12'de başlangıç dpr'si 1,5**: piksel sayısı dpr 2'ye göre %44 az. Otomatik kalite temizse yükseltir (madde 6 sonrası). Sahibi: Arayüz.
4. **Orta kalitede gölge haritası 1024→768 ve iki karede bir güncelleme** (`shadow.autoUpdate = false`). Sahibi: Şef.
5. **Dünyayı parça parça kur** (kare başına ≤12 ms) ya da "Tekrar"da aynı pisti yeniden kullan: 2,5-4 sn donma kalkar. Kare hızını değil, açılışı düzeltir. Sahibi: Şef + Manzara.
6. **Üst üste saydam katmanlar ve aniso 8**: maliyeti burada ölçülemedi (yazılım çizici); telefonda sis/duman/halo kapalıyken karşılaştır, aniso'yu 4'e indir. Sahibi: Efekt, Manzara.

## Sorunsuz çıkanlar
Fuzz: düzeltmesiz 5 tohum, 570 adım (4'ü kaynak, 1'i yayın): menü, duraklat/sürdür, döndürme, çoklu dokunuş, gizleme, bitirme; takılma, NaN, sayfa hatası yok. Dik telefonda 3 parmak doğru tuşlara düşüyor. Kapalı localStorage, bozuk JSON, kopuk ağ, HTTP 500, tabloda HTML içeren isim sorunsuz. Yayında ses Worker'ı çalışıyor.

## Bakılamayanlar
Gerçek iPhone: fps, ısınma, bellekten sayfa atılması, sessiz anahtarı, arama sonrası ses, hareket izni penceresi, çentik ve alt çubuk hareketleri, ProMotion. Çok uzun/geniş isimlerin ekrana sığması denenmedi. Dönüş sırasında `visualViewport` dinlenmiyor, yalnız `orientationchange` + 250 ms var (`main.js:16`): telefonda çevirince kenarda boşluk kalıyor mu diye bak. Fuzz ağsız kurulumla yapıldı.
