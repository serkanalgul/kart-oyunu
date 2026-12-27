# Nitro Tayfa: ekip sözleşmesi

Telefonda (iPhone Safari, YATAY) oynanan 3B kart yarışı. Three.js 0.186, derleme yok (yayında esbuild). Metinler Türkçe, sade. Kalite hedefi: ticari mobil oyun. Parlak, neşeli, hızlı, okunaklı. 60 fps.

## Kırmızı çizgiler
- ÖZGÜN: bilinen oyunların (özellikle kart oyunları) karakterine, pistine, nesnesine, HUD düzenine, müziğine benzeyen hiçbir şey yok. "?" işaretli kutu, muz, kabuk, mantar, yıldız, altın para, boru, yarı şeffaf yuvarlatılmış sol alt para/tur hapları + sağ altta dev sıra rakamı düzeni KULLANILMAZ. Gerçek marka yok.
- Dış varlık indirme yok, ücretli servis yok. Her şey kodla (geometri, canvas dokusu, WebAudio).
- Yalnız KENDİ dosyalarını değiştir. Başkasının dosyasında değişiklik gerekiyorsa raporunda yaz. `git commit` yapma, yalnız şef yapar. `Agent` aracını kullanma. İnternete, kullanıcıya, mesaj araçlarına dokunma.
- Fizikte Math.random/Date.now yok (seed'li `rng`). Kare başına nesne üretme (GC takılması). Olay dinleyicilerini dispose()'da bırak.
- Aynı anda birçok ajan çalışıyor; makine 4 çekirdekli, GPU'suz. Tek seferde en fazla 1 tarayıcı aç, kare sayısını az tut. Başkasının dosyası geçici bozuksa 1-2 dk bekle ve yeniden dene, başkasının sürecini öldürme.

## Çalıştırma ve bakma
`node tests/shot.mjs <etiket> "track=col&auto=1&seed=7" 6,8,10 [w h]` → simülasyonu ilerletir, `shots/<etiket>-N.jpg` (salt 3B) ve `-N-ui.jpg` (arayüzlü) yazar, konsol hatalarını basar. `auto=1` otomatik pilot, `mode=time` zamana karşı, `char=<id>`, `q=low|mid|high`. Kendi testin için `import {open} from './shot.mjs'` (sayfada `__app`, `__adv(sn)`). İlk 3,6 sn geri sayımdır.
Yaptığın görseli MUTLAKA Read ile aç, eleştir, düzelt, tekrar bak (en az 4 tur). "Kod çalışıyor" yetmez, güzel görünmeli.

## Bütçe (en kötü an, 8 kart ekranda, gölge geçişi dahil)
≤160 çizim çağrısı, ≤300 bin üçgen, doku ≤1024 px (yol 1024 olabilir), toplam doku ≤64 MB. Dünya ≤70 çağrı/170 bin üçgen; her kart ≤5 çağrı (köşe rengi + birleştirme), oyuncu ≤14 bin, rakip ≤6 bin üçgen; efekt ≤12 çağrı; güçler ≤10 çağrı. Tekrarlar InstancedMesh ya da birleştirilmiş geometri. MeshLambert/Standard; Physical yok.

## Sahiplik
| Rol | Dosyalar |
|---|---|
| Şef | src/core/*, src/main.js, index.html, tests/shot.mjs, docs/EKIP.md |
| Sürüş | src/drive/* |
| Manzara A | src/world/tracks/col.js, dag.js, src/world/kitA/* |
| Manzara B | src/world/tracks/neon.js, kar.js, src/world/kitB/* |
| Karakter | src/models/* (items hariç) |
| Efekt/animasyon | src/fx/* |
| Ses | src/audio/* |
| Güçler+rakip zekâsı | src/items/*, src/ai/* |
| Arayüz+rekor | src/ui/*, src/net/*, css/*, docs/supabase.sql, manifest/ikon |
world/road.js, world/basic.js, core/terrain.js ortak araçtır (şef); eksikse kitA/kitB içinde kendi sürümünü yaz.

## Sözleşmeler
- Koordinat: metre, Y yukarı. İleri=(sin h, cos h) (x,z). `steer>0` ve `lat>0` = sağ. Modellerin önü +z, tekerlek altı y=0. Kart ~1,3 m geniş, 2,1 m uzun, sürücüyle ~1,7 m.
- `Track` (core/track.js): `length, frameAt(s), pointAt(s,lat,up), locate(x,z,hint), w[],curv[],px/py/pz[]…`, `ramps,pads,boxes,orbs`.
- Pist modülü: `export const def` (points [x,z,y,genişlik?], width, shoulder, ramps/pads {at:0..1,lat}, boxes [0..1], orbs {at,lat,n,latEnd}, `env`) ve `export function build(track, scene, ctx{renderer,quality,camera}) → {sun, sunDir(Vector3, birim, güneşe doğru), update(dt,{camera,player,time}), dispose(), render?(renderer,scene,camera)}`. sun = DirectionalLight, gölgeyi çekirdek ayarlar.
- `def.env = { surface:'toprak'|'asfalt'|'kar', dust:'#renk', skid:'#renk', offroad:'#renk', night:bool, music:'<pist id>', reverb:0..1 }` (efekt ve ses bunu okur).
- Kart alanları: `speed, top, side, steer(-1..1), yawRate, drifting(-1|0|1), driftLevel(0..3), driftTime, slipAngle, boostTime, nitro(0..1), nitroOn, offroad, grounded, airTime, vy, slip, stun, shield, slow, inv, magnet, item, itemRoll, place, lap, dist, loc{s,lat,w,half,curv}, finished, isPlayer, character, view{pos,heading}, model, input`. `kart.boost(t,güç,kaynak)`, `addNitro(v)`, `hit(tür,stun)`.
- `createKartModel(character,{ghost,quality,isPlayer}) → {root, update(dt,kart), dispose(), anchors:{exhaustL,exhaustR,wheelRL,wheelRR,top}}`. Menü de bunu kullanır (kart yerine sahte durum nesnesi verir; eksik alanlara dayanıklı ol).
- `createItems(game,{orbsOnly}) → {step(dt), update(dt), dispose()}`; kullanma: `kart.input.item` yükselen kenarı. Güç kimlikleri core/config ITEMS. `kart.itemRoll>0` iken kura dönüyor.
- `createDriver(kart,game,{skill,seed}) → {step(dt,zaman)}` yalnız `kart.input` yazar.
- `createFx(game) → {update(dt), dispose()}`. `audio`: src/audio/audio.js'teki imzalar sabit. `createUI(app) → {showMenu, raceStart(game), update(dt,game), raceEnd(result,game), showPause, idle(dt)}`. `controls` (drive/input.js): `mode:'buttons'|'tilt'`, `touch{steer,drift,nitro,brake,item}`, `requestTilt()`, `calibrate()`, `sensitivity`.
- `store` (net/store.js): `player{name,pin}|null, login(name,pin), logout(), submit(result), leaderboard(trackId,mode)→[{name,time,characterId,me}], ghost(trackId)→{name,characterId,time,data}|null, online`.
- Telefon dik tutulursa `#app` CSS ile 90° döner (`app.rot`). Dokunma koordinatını `app.toLocal(clientX,clientY)` ile çevir; medya sorgusu yerine `#app` boyutuna göre yerleş. Güvenli alan (çentik) payı: yatayda sol/sağ ~50 px, altta 21 px.

## Olaylar (core/bus.js)
countdown{n:3,2,1,0} go lap{kart,lap,time} finish{kart,time,place} position{kart,from,to} · drift:start/level{level}/end{level} boost{kart,source:pad|drift|slip|land|item,time} nitro:start/stop · wall{impact} bump{kart,other,impact} jump land{impact,air} · hit{kart,kind} shield:block{kart,kind} · item:box{kart,pos} item:get{kart,item} item:use{kart,item} orb{kart,pos} explode{pos} oil:place{pos} lightning{by,targets} (item*, orb, explode, oil, lightning olaylarını güçler ajanı yayar)

## Oyunun kuralları
Gaz otomatik. 3 tur, 7 rakip. Drift 3 kademe → mini hızlanma + nitro dolumu. Nitro tuşu basılı tutulur. Nitro yalnız drift yaptıkça (ve havada şovla) dolar; toplanan küre yok. Kutular: altıgen parlak "sürpriz kapsül". Zamana karşı modunda rakip/kutu yok, hayalet var.
Güçler: turbo (ani hız), fuze (öndekini kovalayan havai fişek roketi), kalkan (balon), yag (arkaya sızan çay/yağ gölü), simsek (öndekileri yavaşlatır), miknatis (öndekine çeker), yay (zıplatır), davul (yakındakileri savurur, gelen fişeği patlatır), nazar (saldırıyı sahibine çevirir), parasut (öndekini yavaşlatır).
Karakterler core/config.js'te.

## Tur 2 eklemeleri
- `kart.camDist`: kamera ile kart arası metre (şef her kare yazar). `pose.nearDist` (hayalet): oyuncuya uzaklık.
- Havada numara: havadayken drift tuşuna yeni basış → `kart.trick` (0..1 ilerleme, -1/1 yön `trickDir`), olay `trick{kart}`; inişte `trick:land{kart}` + kısa hız + nitro. Sürüş ajanı yapar; karakter takla/dönüş animasyonunu, efekt parıltıyı, ses sesini ekler.
- Kalkış hızı: olay `start:boost{kart}`.
- Drift kademe renkleri: 1 nane #2ff0b0, 2 sarı #ffd21f, 3 kırmızı #ff3b2f (HUD, efekt, yardım aynı).
- `ITEM_INFO[id].tip`: 3-4 kelimelik açıklama (güçler ajanı).
- Olay `oil:hit{kart,by}`; `lightning{by,targets}`.
- `core/medals.js` → `MEDALS[trackId][mode] = {altin,gumus,bronz}` (ms) ve `medalFor(trackId,mode,ms) → 'altin'|'gumus'|'bronz'|null`. Hazır "Usta" hayaleti: `data/usta-<pist>.json` → {name:'Usta',characterId,time,laps,data}. Şef üretir.
- Kupa modu: `opts.cup={index,total}`; 4 pist art arda, puanlar 10,8,6,5,4,3,2,1; arayüz yönetir.
