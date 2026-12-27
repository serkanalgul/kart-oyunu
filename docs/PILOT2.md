# Test pilotu — 2. tur

**Nasıl oynandı:** 24 yarış (4 pist × Kolay/Orta × 3 tohum), kupa (4 yarış), zamana karşı + Usta, q=low. Oyuncu, dokunmatik düğmeleri 0,2 sn tepkiyle ve ara sıra hatayla kullanan bir betik. Bilgisayarda, yazılımsal çizimle. Gerçek iPhone değil.

**Zorluk oturdu:** ortalama sıra Kolay 5,0 → 2,3 · Orta 6,8 → 4,6. Kalkış hızı 24/24 çalıştı, yapılan bütün numaralar temiz indi.

## Yapılacaklar (öncelik sırasıyla)

1. **Yarım rampanın yanından girince kart tek karede zıplıyor** — Şef (`src/core/track.js` `rampHeight`) + Manzara A/B (rampa yan yüzü). Kenar dik basamak; kart bir adımda 0,27 m çıkıyor. Yarışta tek karelik sıçrama: dag s505 21 px, kar s761-768 15 px, col s1349 13 px. Rampa eninin son 0,8-1 m'sini eğimle sıfıra indir, örgü de aynı eğimi izlesin. Hedef: < 5 px.
2. **Fişek uyarısı zayıf** — Arayüz (`css/style.css:175` `.warn`). Ok kartın arkasına ve hız rakamına biniyor, 7 karenin 4'ünde koyu ve küçük; yazı da kalkmış. İlk görünüşten çarpmaya ~0,7 sn var. Oku ~1,5 kat büyüt, opaklığı %60'ın altına düşürme, hız rakamının üstüne taşı, yanına "Fişek!" yaz.
3. **Orta'da darbe serisi yarışı bitiriyor** — Güçler+zekâ (`src/items`, `src/ai`). İki 8.'lik: col tohum 44 (6 darbe: 4 yağ, 2 fişek; 10,8 sn geride) ve kar tohum 21 (4 darbe; 6,2 sn). Orta'da oyuncuya son darbeden sonra ~6 sn yeni fişek kilitlenmesin; yağ, oyuncunun hemen önüne art arda dökülmesin.
4. **Usta hayaleti iyi oyuncu için de çok hızlı, kıyas da yok** — Arayüz (sonuç ekranı) + Şef (`data/usta-*.json`). Kar: Usta 1:41,3, pilot 1:52,0. Sonuçta yalnız oyuncunun satırı var. "Usta 1:41,265 · +10,7 sn" satırı ekle; mümkünse gümüş/bronz tempolu ikinci hayalet koy.
5. **Usta ilk 13-16 sn arkada, görünmüyor** — Şef (kayıt). Kalkış hızı yapan oyuncunun 8-46 m gerisinde kalıyor (neon t<13, kar t<16,4 sn). Kayıtta kalkış hızı yok gibi duruyor; kaydı onunla yenile. Öne geçince düzgün çiziliyor.
6. **Hayalet neon'da soluk** — Karakter (`src/models/kartModel.js`). 8-17 m önde ince, neredeyse saydam mavi tel gibi; onu yalnız "Usta" etiketi belli ediyor. Neon'da opaklığı ~%30 artır ya da açık renk dış çizgi ver.
7. **Yakın rakipte solma noktaları kaba** — Karakter (`kartModel.js:34`). dpr 1'de iri nokta/ağ deseni (kar q=low 3,7 m; neon s323). Rakip yarışın %1,8-9,4'ünde 3,4 m içinde. Daha ince desen dene; kararı gerçek telefonda (dpr 2) ver. ~3,1 m'de rakip sol okların altında hâlâ iri duruyor (neon t=3 sn).
8. **Neon yelkenlileri yola çok yakın ve dev** — Manzara B (neon). s≈623-660'ta yelken sağ kenarı, harita ve güç düğmesi bölgesini kaplıyor. Yoldan en az 15 m uzağa al ya da yarıya küçült.
9. **"SÜPER KALKIŞ!" başlangıç takındaki "NİTRO TAYFA" ile üst üste** — Arayüz. İlk ~0,6 sn (dag, neon, kar). Yazıyı 0,5 sn geciktir ya da ~60 px aşağı al.
10. **Kalkış hızı yarışta hiç öğretilmiyor** — Arayüz. Yalnız Yardım > Ustalık'ta yazıyor. İlk 3 yarışta sayaç "1"deyken nitro düğmesi parlasın, altında "Şimdi bas!" yazsın.
11. **Bitişten sonra kart gaza devam ediyor** — Şef (`src/core/game.js`) + Sürüş. Sonuç kamerası dönerken 38-42 m/sn ve nitro alevi sürüyor (dag). Bitişte nitro/turboyu kes, 1,5 sn'de ~15 m/sn'ye indir.
12. **Yazılar birbirini eziyor** — Arayüz. (a) Arka arkaya iki "… kaydı!" mesajında ikincisi ilkini ~0,15 sn'de siliyor; en az 0,7 sn göster. (b) Bitişte güç adı ("FİŞEK") "6. OLDUN" ile birlikte kalıyor; bitişte `.got`'u temizle.
13. **Küçük metin/harita hataları** — Arayüz. (a) Haritada "Usta" etiketi oyuncu noktasının altında kalıyor ("Jsta" okunuyor); 12 px kaydır ya da yakınken gizle. (b) Kupada 3. bitirene "Bu pistte ilk süren. Tabloda lidersin!" çıkıyor; bunu yalnız süre tablosuna bağla, kupada gösterme.
14. **Kendi mıknatısın yolu kapatıyor** — Efekt (`src/fx`). 4 sn boyunca başın üstünde, tam ilerideki yolun önünde. ~%40 küçült ya da ilk 0,6 sn'den sonra yarı saydam yap.

## A listesi
- **Kapandı:** 1, 2, 5, 6, 7, 8, 9, 12, 13; 11 tam enli rampalarda (yarım rampa → madde 1).
- **Büyük ölçüde kapandı:** 4 (solma çalışıyor → madde 7), 10 (~0,1 sn'lik parlama kartı örtüyor, sonra açılıyor).
- **Doğrulanmadı:** 3 (rakip mıknatısı yakından denk gelmedi).
- B'den kapandığı görülenler: 15-22. 29 ve 30'a bakılmadı.

## Sorun görülmeyenler
- Kupa: 4 yarış, ara puanlar, kürsü ve toplam doğru.
- q=low: dört pist de tutarlı ve okunaklı (solma noktaları dışında).
- Yük: yüksek kalitede en çok 270 bin üçgen, 120 çizim çağrısı.
- z-fighting: gözle görülmedi. 3 mm kamera kaydırma testinde en çok %0,35 piksel değişti (col s1408, dag s1275, neon s1341, kar s1310). Test sıradan kenar titremesini de saydığından zayıf kanıt; bu dört noktaya telefonda bakılsın.

## Denenmedi
Gerçek iPhone, gerçek fps/ısınma, ses, eğerek sürüş (ayar betikle açıldı ama ekran düğme düzeninde kaldı; hata mı, sensör olmadığı için mi belli değil), Zor seviye, bariyere yapışma.
