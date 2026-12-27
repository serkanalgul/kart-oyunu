// Arayüzün girişi: ekran yöneticisi, ayarlar, yarış başlatma akışı. Sözleşme: docs/EKIP.md
import { eklenebilir } from './ekle.js'; import { el, nextFrame, wait } from './dom.js'; import { makeScreens, fmtDelta } from './screens.js'; import { createHud } from './hud.js'; import { createShowroom } from './showroom.js'; import { ic } from './icons.js'; import { LAPS, CHARACTERS, TRACK_IDS } from '../core/config.js';
const DEF = { char: null, track: 'col', mode: 'buttons', sens: 1, assist: .6, lefty: false, music: .6, sfx: .9, quality: 'auto', calm: null, diff: null, races: 0, tips: null, ghost_race: 'off', ghost_time: 'usta', boardMode: 'race', autoLevel: 0 };
const CUP_PTS = [10, 8, 6, 5, 4, 3, 2, 1];
const TILT_ERR = { denied: 'Hareket izni verilmedi. Safari\'yi kapatıp yeniden aç, sorunca "İzin Ver"e dokun. Şimdilik tuşlarla oyna.', gesture: 'İzin alınamadı, bir kez daha dokun.', insecure: 'Eğme yalnız https ile açılan sayfada çalışır.', unsupported: 'Bu cihazda eğme algılayıcısı yok.', silent: 'Telefondan eğme bilgisi gelmiyor. Tuşlarla devam.' };
const SFX = { tap: 'move', key: 'type', start: 'select' }; const LEVELS = [['high', 2], ['high', 1.5], ['mid', 1.25], ['low', 1]], FIXED = { low: 1, mid: 1.5, high: 2 };

const GHOST = ['mine', 'leader', 'usta', 'off'], SAYI = { sens: [.5, 2], assist: [0, 1], music: [0, 1], sfx: [0, 1], autoLevel: [0, 3], races: [0, 1e6] }, SEC = { track: TRACK_IDS, mode: ['buttons', 'tilt'], quality: ['auto', 'low', 'mid', 'high'], char: CHARACTERS.map(c => c.id), boardMode: ['race', 'time'], diff: [null, 0, 1, 2], ghost_race: GHOST, ghost_time: GHOST };
/** Bozuk ya da eski sürümden kalan ayarları varsayılana çeker */
function temiz(s) { const o = { ...DEF, ...s }; for (const k in SAYI) { const [a, b] = SAYI[k]; o[k] = Number.isFinite(o[k]) ? Math.min(b, Math.max(a, o[k])) : DEF[k]; } for (const k in SEC) if (!SEC[k].includes(o[k])) o[k] = DEF[k]; o.autoLevel |= 0; if (!o.tips || typeof o.tips !== 'object') o.tips = {}; return o; }
export function createUI(app) {
  const ui = document.getElementById('ui'), store = app.store, stage = document.getElementById('app'), q = new URLSearchParams(location.search), set = temiz(store.settings);
  if (set.calm == null) set.calm = !!app.controls.reducedMotion; const scr = el('div.screens'), toastBox = el('div.toast', { role: 'status' }), cover = el('div.cover'), turn = el('div.turn', null, el('i', { svg: ic('phone') }), el('span', { text: 'Telefonu yan çevir' }));
  let room = null, cur = null, name = '', onShow = false, starting = false, toastT = 0; const showroom = () => room ??= createShowroom(app);

  const ctx = { app, store, set, fmtDelta, onkey: null, tick: null,
    sfx: n => { if (n !== 'none') app.audio.ui?.(SFX[n] ?? n); }, best: (t, m) => store.best(t, m),
    toast(t, ms = 2600) { toastBox.textContent = t; toastBox.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastBox.classList.remove('on'), ms); },
    save(p) { Object.assign(set, p); store.saveSettings(p); applySettings(p); },
    unlock() { app.audio.unlock?.(); app.audio.playMusic?.('menu'); if (set.mode === 'tilt') { const p = ctx.askTilt(); p.then(e => e && ctx.toast(e, 5000)); } if (!ctx.canInstall() || set.tarayici2) ctx.tamEkran(); },
    tamEkran() { if (!matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !/iP(hone|od)/.test(navigator.userAgent)) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); },
    /** Dokunuş içinde, eşzamanlı çağrılmalı. Dönüş: null = tamam, metin = neden olmadı */
    askTilt() { const C = app.controls; if (!C.requestTilt) { return Promise.resolve(TILT_ERR.unsupported); } const p = C.requestTilt(); return p.then(ok => { if (ok) { ctx.setMode('tilt'); return null; } ctx.setMode('buttons'); return TILT_ERR[C.tiltStatus] ?? TILT_ERR.silent; }, () => { ctx.setMode('buttons'); return TILT_ERR.gesture; }); },
    setMode(m) { if (m === 'buttons') app.controls.stopTilt?.(); ctx.save({ mode: m }); },
    show(x, z) { onShow = true; const s = showroom(); s.clearPod(); s.set(set.char ?? 'zipir'); s.frame(x, z); }, endRace() { hud.stop(); app.endRace(); app.audio.playMusic?.('result'); }, podium: ids => showroom().podium(ids), showChar: id => showroom().set(id ?? 'zipir'),
    portraitQ: [], portrait(id, cb) { const s = showroom(); if (s.hasThumb(id)) cb(s.thumb(id)); else ctx.portraitQ.push([id, cb]); },
    canInstall: eklenebilir,
    go, pause: () => { if (!app.game || app.game.player.finished) return; app.pause(true); showPause(); }, async resume() { const g = app.game, my = ctx.rs = (ctx.rs ?? 0) + 1; clear(); hud.release(); if (g.phase === 'race' && !q.has('manual')) for (let n = 3; n; n--) { hud.count(n); ctx.sfx('count'); await wait(520); if (app.game !== g || name || my !== ctx.rs) return; } hud.count(0); app.pause(false); }, quit() { ctx.cup = null; app.toMenu(); app.audio.playMusic?.('menu'); go('menu'); }, retry: () => ctx.start(ctx.lastOpts(app.game)),
    lastOpts: g => ({ trackId: g.track.id, mode: g.mode, difficulty: g.opts.difficulty ?? set.diff, ghostPick: g.opts.ghostPick ?? 'off', cup: g.opts.cup }), start,
    /** Seçilmediyse ilk 3 yarış Kolay, sonra Orta */
    diff: () => set.diff ?? (set.races < 3 ? 0 : 1),
    /** Her gücün açıklaması ilk iki alınışta gösterilir */
    itemTip(id) { const n = set.tips[id] ?? 0; if (n >= 2) return false; ctx.save({ tips: { ...set.tips, [id]: n + 1 } }); return true; },
    /** Telefonun paylaşım penceresi, yoksa panoya kopyala */
    async share(text) { const url = location.origin + location.pathname, all = `${text} ${url}`; if (navigator.share) try { await navigator.share({ title: 'Nitro Tayfa', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(all); ctx.toast('Kopyalandı, arkadaşına yapıştır'); } catch { const t = document.createElement('textarea'); t.value = all; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand?.('copy'); t.remove(); ctx.toast(ok ? 'Kopyalandı, arkadaşına yapıştır' : 'Paylaşım bu tarayıcıda açılmadı'); } },
    // ---- kupa: 4 pist art arda, puanlar toplanır
    cup: null, startCup(diff) { ctx.cup = { i: 0, diff, time: 0, table: {}, last: null }; ctx.nextCup(); },
    nextCup() { const k = ctx.cup; ctx.start({ trackId: TRACK_IDS[k.i], mode: 'race', difficulty: k.diff, ghostPick: 'off', cup: { index: k.i, total: TRACK_IDS.length } }); },
    /** Biten yarışı puan tablosuna bir kez işler */
    cupAdd(res) { const k = ctx.cup; if (!k || k.last === res) return; k.last = res; res.order.forEach((r, i) => { const t = k.table[r.characterId] ??= { characterId: r.characterId, name: r.name, isPlayer: r.isPlayer, pts: 0, gain: 0, time: 0, was: 0 }; t.gain = CUP_PTS[i] ?? 0; t.pts += t.gain; t.time += r.time; }); k.time += res.time; k.i++; },
    cupRows() { return Object.values(ctx.cup.table).sort((a, b) => b.pts - a.pts || a.time - b.time); } };
  const hud = createHud(app, ctx), S = makeScreens(ctx); ui.append(hud.root, scr, cover, toastBox, turn);

  function clear() { ctx.onkey = ctx.tick = null; cur?.remove(); cur = null; name = ''; onShow = false; ctx.portraitQ.length = 0; ui.classList.remove('dim'); }
  function go(n, args = {}) { clear(); name = n; cur = S[n](args); cur.dataset.name = n; if (!set.calm) cur.classList.add('enter'); scr.append(cur); ui.classList.toggle('dim', !!app.game); }
  function showPause() { if (!app.game || name === 'pause' || name === 'settings' || name === 'loading' || app.game.phase === 'finished') return; hud.release(); go('pause'); }

  function applySettings(p = set) {
    const C = app.controls; if ('mode' in p) C.mode = set.mode; if ('sens' in p) C.sensitivity = set.sens; if ('assist' in p) C.assist = set.assist; if ('calm' in p) { C.reducedMotion = app.reduceMotion = !!set.calm; ui.classList.toggle('calm', !!set.calm); }
    if ('music' in p || 'sfx' in p) app.audio.setVolumes?.({ music: set.music, sfx: set.sfx }); if (('quality' in p || 'autoLevel' in p) && !q.has('q')) { const a = set.quality === 'auto', l = LEVELS[Math.min(3, set.autoLevel | 0)], pr = Math.min(devicePixelRatio || 1, a ? l[1] : FIXED[set.quality] ?? 2); app.quality = a ? l[0] : set.quality; if (pr !== app.pixelRatio) { app.pixelRatio = pr; if (app.resize && app.size.w > 1) app.resize(); } }
    if (app.game && ('mode' in p || 'lefty' in p)) { hud.root.classList.toggle('lefty', !!set.lefty); hud.measure(); }
  }
  // Otomatik kalite: ortalama kare süresi uzunsa önce çözünürlüğü, sonra (bir sonraki yarışta) ayrıntıyı düşürür
  const perf = { d: new Float32Array(120), n: 0, T: 1 / 60, skip: 2, kotu: 0, once: 0, iyi: 0, tum: 0, bekle: 0, ceza: 0, dur: false };
  function tazeleme(dt) { if (dt > .1) return; perf.d[perf.n++] = dt; if (perf.n < 120) return; perf.n = 0; perf.T = Math.min(1 / 28, Math.max(1 / 60, perf.d.slice().sort()[30])); } // menüde ölçülen ekran hızı: 60, 48 ya da düşük güçte 30
  function yeniYaris() { if (perf.tum >= 8 && perf.iyi / perf.tum > .95 && set.autoLevel > 0 && --perf.bekle < 0) ctx.save({ autoLevel: set.autoLevel - 1 }); Object.assign(perf, { n: 0, skip: 5, kotu: 0, once: 0, iyi: 0, tum: 0, dur: false }); }
  function watch(dt) {
    if (set.quality !== 'auto' || q.has('q') || dt > .25) return; if (perf.skip > 0) { perf.skip -= dt; return; } perf.d[perf.n++] = dt; if (perf.n < 120) return; perf.n = 0;
    let gec = 0, top = 0; for (const x of perf.d) { top += x; if (x > perf.T * 1.35) gec++; } gec /= 120; perf.tum++; if (gec < .03) perf.iyi++;
    if (perf.once) { const o = perf.once; perf.once = 0; if (top > o * .92) { perf.dur = true; ctx.save({ autoLevel: set.autoLevel - 1 }); return; } }
    if (perf.dur) return; if (gec <= .12) { perf.kotu = 0; return; } if (++perf.kotu < 2 || set.autoLevel >= 3) return;
    perf.kotu = 0; perf.once = top; perf.skip = 1.5; perf.bekle = perf.ceza = Math.min(8, perf.ceza * 2 || 1); ctx.save({ autoLevel: set.autoLevel + 1 });
  }

  async function start(o) {
    if (starting) return; starting = true; if (!TRACK_IDS.includes(o.trackId)) o = { ...o, trackId: 'col' };
    try {
      app.endRace(); hud.stop(); go('loading', o); app.renderer.clear();
      const pick = o.ghostPick ?? 'off'; let ghost = null; if (pick !== 'off') { ghost = await Promise.race([pick === 'usta' ? store.usta(o.trackId) : pick === 'mine' ? store.myGhost(o.trackId, o.mode) : store.ghost(o.trackId, o.mode), wait(4000).then(() => null)]).catch(() => null); if (!ghost && pick !== 'usta') ctx.toast(pick === 'mine' ? 'Bu pistte henüz hayaletin yok' : 'Tabloda henüz hayalet yok'); }
      await nextFrame(); await nextFrame(); clearShowroom(); room?.clearPod();
      const g = app.startRace({ trackId: o.trackId, mode: o.mode, character: set.char ?? 'zipir', playerName: store.player?.name ?? 'Sen', difficulty: o.difficulty ?? 1, ghost, ghostPick: pick, laps: LAPS, cup: o.cup });
      go('loading', o); cur.classList.remove('enter'); g.paused = true; // gölgelendiriciler hazır olana dek geri sayım başlamasın
      await Promise.race([app.renderer.compileAsync(g.scene, g.camera).catch(() => {}), wait(5000)]); try { g.visual(1e-3, 1); g.warm(); g.render(); } catch (e) { console.error(e); } await nextFrame();
      if (app.game !== g) return; clear(); if (document.hidden) { app.pause(true); showPause(); } else { app.pause(false); cover.classList.remove('go'); void cover.offsetWidth; cover.classList.add('go'); } yeniYaris();
    } catch (e) { console.error('[yarış açılışı]', e); ctx.cup = null; app.endRace(); go('menu'); ctx.toast('Pist açılamadı, yeniden dene'); } finally { starting = false; }
  }
  let warmN = 0; function portraits() { const s = showroom(); if (ctx.portraitQ.length) { const [id, cb] = ctx.portraitQ.shift(); cb(s.thumb(id)); } else if (!app.game && s.ready && ++warmN % 12 === 0) { const c = CHARACTERS.find(c => !s.hasThumb(c.id)); if (c) s.thumb(c.id); } } // boş zamanda portreleri hazırla, yarış sonu takılmasın
  function clearShowroom() { onShow = false; }

  const layout = () => { const r = stage.classList.contains('rot'), W = innerWidth, H = innerHeight, w = Math.max(W, H), h = Math.min(W, H); const u = Math.min(1.45, Math.max(.7, Math.min(w / 780, h / 372))); document.documentElement.style.fontSize = u * 10 + 'px'; ui.classList.toggle('rotd', H > W); ui.classList.toggle('low', h / u < 366); if (H > W && !turn.dataset.seen) { turn.dataset.seen = 1; turn.classList.add('on'); setTimeout(() => turn.classList.remove('on'), 6000); } if (H <= W) { turn.classList.remove('on'); delete turn.dataset.seen; } requestAnimationFrame(() => hud.measure()); };
  addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 300)); new ResizeObserver(() => hud.measure()).observe(stage); document.fonts?.ready.then(() => hud.measure()); layout();
  // iOS: kaydırma, iki parmak yakınlaştırma, basılı tutma menüsü yok
  document.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); for (const t of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, e => e.preventDefault()); let lastTap = 0; document.addEventListener('touchend', e => { const n = e.timeStamp; if (n - lastTap < 320 && !e.target.closest?.('button,.btn,.splash') && e.cancelable) e.preventDefault(); lastTap = n; }, { passive: false });
  document.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'Escape' && app.game) { name === 'pause' ? ctx.resume() : !name && ctx.pause(); return; } if (ctx.onkey && e.key !== 'Tab') { if (['Enter', ' ', 'Backspace'].includes(e.key)) e.preventDefault(); ctx.onkey(e.key); } });
  applySettings();

  return {
    showMenu() { hud.stop(); if (starting) return; go(name === '' && !cur && !app._seen ? (app._seen = true, 'splash') : store.player ? 'menu' : 'login'); },
    raceStart(game) { app._seen = true; if (!starting) clear(); hud.start(game); },
    update(dt, game) { if (ctx.portraitQ.length) portraits(); hud.update(dt, game); if (!app.perf) watch(dt); },
    raceEnd(result, game) { if (app.game !== game) return; hud.root.hidden = true; if (game.mode === 'race') ctx.save({ races: set.races + 1 }); if (game.opts.cup) ctx.cupAdd(result); go('result', { res: result, game }); if (cur.classList.contains('isrec')) ctx.sfx('record'); },
    showPause,
    idle(dt) { ctx.tick?.(); if (!app.game && !starting) tazeleme(dt); if (app.game || starting) return; portraits(); if (onShow && room) room.render(dt, set.calm); },
    go, ctx,
  };
}
