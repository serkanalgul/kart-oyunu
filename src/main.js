// Uygulama: çizici, döngü, menü <-> yarış geçişi. URL: ?track=col&mode=race&auto=1&manual=1&q=high&char=riza
import * as THREE from 'three';
import { Game } from './core/game.js'; import { bus } from './core/bus.js'; import { createUI } from './ui/ui.js'; import { audio } from './audio/audio.js'; import { store } from './net/store.js'; import { controls } from './drive/input.js'; import { STEP } from './core/config.js';
const q = new URLSearchParams(location.search), stage = document.getElementById('app'), canvas = document.getElementById('c');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('ui').textContent = 'Oyun açılamadı: 3B çizim (WebGL) kapalı. Safari\'yi kapatıp yeniden aç.'; throw e; } renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const app = { renderer, game: null, controls, audio, store, bus, quality: q.get('q') ?? 'high', pixelRatio: Math.min(devicePixelRatio || 1, 2), size: { w: 1, h: 1 },
  startRace(opts) { this.endRace(); this.game = new Game(renderer, { quality: this.quality, ...opts }); this.resize(); audio.raceStart(this.game); ui.raceStart(this.game); this.last = opts; return this.game; },
  endRace() { if (this.game) { audio.raceStop(); this.game.dispose(); this.game = null; } },
  restart() { return this.startRace(this.last); }, toMenu() { this.endRace(); ui.showMenu(); },
  pause(p) { if (this.game) { if (p) controls.release?.(); this.game.paused = p; audio.setPaused(p); } },
  resize() { // Telefon dik tutulursa sahne CSS ile 90° döner: oyun hep yatay
    const W = innerWidth, H = innerHeight, rot = H > W; stage.classList.toggle('rot', rot); const w = rot ? H : W, h = rot ? W : H; stage.style.width = w + 'px'; stage.style.height = h + 'px'; this.rot = rot; this.size = { w, h }; const z = renderer.getSize(new THREE.Vector2()); if (z.x !== w || z.y !== h || renderer.getPixelRatio() !== this.pixelRatio) renderer.setDrawingBufferSize(w, h, this.pixelRatio); this.game?.resize(w, h); if (this.game?.paused) this.game.render(); },
  /** Ekran (client) koordinatını döndürülmüş sahne koordinatına çevirir */
  toLocal(x, y) { return this.rot ? { x: y, y: innerWidth - x } : { x, y }; } };
const ui = app.ui = createUI(app); bus.on('finish', e => { if (e.kart.isPlayer && app.game) { const g = app.game, r = g.result(); setTimeout(() => app.game === g && ui.raceEnd(r, g), 1800); } });
addEventListener('resize', () => app.resize()); addEventListener('orientationchange', () => setTimeout(() => app.resize(), 250)); document.addEventListener('visibilitychange', () => { if (document.hidden && app.game && app.game.phase !== 'finished') { app.pause(true); ui.showPause?.(); } }); app.resize();
canvas.addEventListener('webglcontextlost', () => { if (app.game && app.game.phase !== 'finished') { app.pause(true); ui.showPause?.(); } }); canvas.addEventListener('webglcontextrestored', () => { app.game?.world.restore?.(); if (app.game?.paused) app.game.render(); });
let t0 = performance.now(); const manual = q.has('manual');
// Safari kare saatini 1 ms'ye yuvarlar (16-17-17...); ekranın gerçek ritmine oturt ki hareket titremesin
const steady = dt => { const n = Math.round(dt * 120); return n > 0 && n < 9 && Math.abs(dt - n / 120) < .0021 ? n / 120 : dt; };
function loop(t) { requestAnimationFrame(loop); const dt = steady((t - t0) / 1000); t0 = t; app.fps = 1 / Math.max(dt, .001); const g = app.game; if (g) { if (g.paused) { ui.idle?.(dt); return; } g.frame(dt); audio.update(dt, g); ui.update(dt, g); app.perf?.(dt); g.render(); } else ui.idle?.(dt); }
if (!manual) requestAnimationFrame(loop);
// Test kancaları (yalnız geliştirme): sim'i çizmeden ilerletir
window.__app = app; window.__adv = (sec, draw = true) => { const g = app.game; for (let i = 0, n = Math.round(sec / STEP); i < n; i++) { g.step(STEP); if (i % 2 === 0 || i > n - 30) g.visual(i > n - 30 ? STEP : 2 * STEP, 1); } if (draw) { g.visual(1e-3, 1); ui.update(STEP, g); g.render(); } const p = g.player; return { t: +g.time.toFixed(2), phase: g.phase, speed: +p.speed.toFixed(1), s: +p.loc.s.toFixed(0), lat: +p.loc.lat.toFixed(1), lap: p.lap, place: p.place, item: p.item, laps: p.lapTimes.map(Math.round), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; };
if (q.has('track')) app.startRace({ trackId: q.get('track'), mode: q.get('mode') ?? 'race', character: q.get('char') ?? 'riza', autopilot: q.has('auto'), seed: +(q.get('seed') ?? 7), playerName: 'Test' }); else ui.showMenu();
