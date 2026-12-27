// Bir yarış oturumu: sabit adımlı simülasyon + çizim enterpolasyonu.
import * as THREE from 'three';
import { STEP, LAPS, CHARACTERS } from './config.js'; import { bus } from './bus.js'; import { lerp, wrapAngle, rng } from './util.js';
import { Track } from './track.js'; import { Kart, interact } from '../drive/kart.js'; import { ChaseCamera } from '../drive/camera.js'; import { controls } from '../drive/input.js';
import { createWorld, trackDef } from '../world/world.js'; import { createKartModel } from '../models/kartModel.js'; import { createDriver } from '../ai/driver.js'; import { createItems } from '../items/items.js'; import { createFx } from '../fx/fx.js';
import { GhostRecorder, GhostPlayer } from './ghost.js';

export class Game {
  /** opts: {trackId, mode:'race'|'time', character, playerName, laps, quality, ghost, autopilot, seed, opponents} */
  constructor(renderer, opts) {
    this.renderer = renderer; this.opts = opts; this.mode = opts.mode ?? 'race'; this.laps = opts.laps ?? LAPS; this.quality = opts.quality ?? 'high';
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.3, 1400);
    this.track = new Track(trackDef(opts.trackId)); this.world = createWorld(this.track, this.scene, { renderer, quality: this.quality, camera: this.camera });
    this.phase = 'countdown'; this.clock = -3.6; this.time = 0; this.acc = 0; this.elapsed = 0; this.count = 4; this.rand = rng(opts.seed ?? (Date.now() & 0xffff)); this.paused = false;
    const me = CHARACTERS.find(c => c.id === opts.character) ?? CHARACTERS[0]; this.karts = []; const n = this.mode === 'time' ? 0 : opts.opponents ?? 7, others = CHARACTERS.filter(c => c !== me).sort(() => this.rand() - .5);
    const dz = opts.difficulty ?? 1, mine = Math.min(n, ({ kolay: 3, normal: 4, zor: 7, 0: 3, 1: 4, 2: 7 })[dz] ?? 4);
    for (let i = 0; i < n; i++) { const c = others[i % others.length], k = new Kart({ id: i + 1, name: c.name, character: c, track: this.track }); const sl = this.track.gridSlot(i < mine ? i : i + 1); k.reset(sl.s, sl.lat); this.karts.push(k); }
    this.player = new Kart({ id: 0, name: opts.playerName ?? 'Sen', character: me, isPlayer: true, track: this.track }); const sl = this.track.gridSlot(mine); this.player.reset(sl.s, sl.lat); this.karts.push(this.player);
    this.drivers = this.karts.map((k, i) => k.isPlayer ? null : createDriver(k, this, { skill: .55 + .45 * (1 - i / 7), seed: 11 + i * 7 })); this.autoDriver = createDriver(this.player, this, { skill: 1, seed: 5 });
    this.models = this.karts.map(k => { const m = createKartModel(k.character, { quality: this.quality, isPlayer: k.isPlayer }); this.scene.add(m.root); k.model = m; k.view = { pos: new THREE.Vector3(), heading: 0, kart: k }; return m; });
    this.recorder = new GhostRecorder(this.player); this.ghost = opts.ghost ? new GhostPlayer(opts.ghost, this) : null;
    this.items = this.mode === 'race' ? createItems(this) : createItems(this, { orbsOnly: true }); this.fx = createFx(this); this.chase = new ChaseCamera(this.camera);
    if (this.world.sun) { const s = this.world.sun; s.castShadow = this.quality !== 'low'; s.shadow.mapSize.set(1024, 1024); const c = s.shadow.camera; c.left = c.bottom = -28; c.right = c.top = 28; c.near = 1; c.far = 160; s.shadow.bias = -.0006; s.shadow.normalBias = .04; }
    this.ranks(); this.interp(1);
  }
  get autopilot() { return this.opts.autopilot || this.player.finished; }
  step(dt) {
    this.clock += dt; this.elapsed += dt; const go = this.clock >= 0;
    if (!go) { const c = Math.ceil(-this.clock); if (c < this.count && c <= 3) { this.count = c; bus.emit('countdown', { n: c }); } } else if (this.phase === 'countdown') { this.phase = 'race'; bus.emit('countdown', { n: 0 }); bus.emit('go', {}); }
    if (go) this.time += dt; const frozen = !go;
    if (this.autopilot) this.autoDriver.step(dt, this.elapsed); else controls.read(this.player.input);
    for (let i = 0; i < this.karts.length; i++) { const k = this.karts[i]; this.drivers[i]?.step(dt, this.elapsed); if (frozen) k.input.nitro = k.input.item = k.input.drift = false; if (k.isPlayer && k.finished) { const I = k.input; I.nitro = I.item = I.drift = false; k.boostTime = 0; I.brake = k.speed > 17 ? .4 : 0; I.throttle = k.speed > 14 ? 0 : .6; } k.step(dt, !frozen); } interact(this.karts, dt); if (go) this.items.step(dt);
    for (const k of this.karts) this.lapCheck(k); this.ranks(); if (go && !this.player.finished) this.recorder.step(dt, this.time);
  }
  lapCheck(k) { if (k.finished) return; const L = this.track.length, lap = Math.floor(k.dist / L); if (lap > k.lap) { const v = Math.max(k.speed, 1), over = k.dist - lap * L, t = Math.max(0, this.time - over / v); k.lap = lap; k.lapTimes.push((t - k.lapStart) * 1000); k.lapStart = t;
      if (lap >= this.laps) { k.finished = true; k.finishTime = t * 1000; bus.emit('finish', { kart: k, time: k.finishTime, place: k.place }); if (k.isPlayer) { this.phase = 'finished'; } } else bus.emit('lap', { kart: k, lap, time: k.lapTimes.at(-1) }); } }
  ranks() { const o = (this.order ??= [...this.karts]).sort(this._cmp ??= (a, b) => a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.dist - a.dist); for (let i = 0; i < o.length; i++) { const k = o[i]; if (k.place !== i + 1) { const from = k.place; k.place = i + 1; if (k.isPlayer && this.phase === 'race') bus.emit('position', { kart: k, from, to: i + 1 }); } } }
  /** Sonuç: bitmeyenlerin süresi tahmin edilir */
  result() { let last = 0; const L = this.track.length * this.laps, p = this.player; return { trackId: this.track.id, mode: this.mode, characterId: p.character.id, time: Math.round(p.finishTime), lapTimes: p.lapTimes.map(Math.round), bestLap: Math.round(Math.min(...p.lapTimes)), place: p.place, ghost: this.recorder.encode(), order: this.order.map(k => ({ name: k.name, characterId: k.character.id, isPlayer: k.isPlayer, time: last = k.finished ? Math.round(k.finishTime) : Math.max(last + 40, Math.round((this.time + (L - k.dist) / 31) * 1000)) })) }; }
  interp(a) { for (const k of this.karts) { const v = k.view; v.pos.lerpVectors(k.prev, k.pos, a); v.heading = k.prevHeading + wrapAngle(k.heading - k.prevHeading) * a; } }
  /** Gerçek zamanlı kare. dt sn */
  frame(dt) { if (this.paused) return; dt = Math.min(dt, .1); this.acc += dt; let g = 0; while (this.acc >= STEP && g++ < 7) { this.step(STEP); this.acc -= STEP; } if (g >= 7) this.acc = 0; this.visual(dt, this.acc / STEP); }
  visual(dt, a = 1) {
    this.interp(a); const q = this._q ??= { m: new THREE.Matrix4(), x: new THREE.Vector3(), z: new THREE.Vector3() };
    for (const k of this.karts) { const v = k.view, r = k.model.root; k.camDist = this.camera.position.distanceTo(v.pos); if (!k.isPlayer) r.visible = !(this.player.finished && k.camDist < 6); r.position.copy(v.pos); q.z.set(Math.sin(v.heading), 0, Math.cos(v.heading)); q.x.crossVectors(k.up, q.z).normalize(); q.z.crossVectors(q.x, k.up); q.m.makeBasis(q.x, k.up, q.z); r.quaternion.setFromRotationMatrix(q.m); k.model.update(dt, k); }
    this.ghost?.update(this.time, dt, this.player.view.pos); this.chase.update(dt, this.player.view); this.items.update(dt); this.fx.update(dt); this.world.update(dt, { camera: this.camera, player: this.player, time: this.elapsed });
    const s = this.world.sun; if (s) { const p = this.player.view.pos; const h = this.player.view.heading, o = 12; s.target.position.set(p.x + Math.sin(h) * o, p.y, p.z + Math.cos(h) * o); s.position.copy(s.target.position).addScaledVector(this.world.sunDir, 80); }
  }
  /** Yükleme ekranında bir kez: gizli ya da görüş dışı her şeyi çizdirir. Yoksa parça ve gölgelendiriciler ilk göründükleri anda yüklenir ve yarış takılır. */
  warm() {
    const back = []; this.scene.traverse(o => { const d = o.geometry?.drawRange, r = { o, visible: o.visible, culled: o.frustumCulled, count: o.count, range: d?.count }; back.push(r); o.visible = true; o.frustumCulled = false;
      if (o.isInstancedMesh && o.count === 0 && o.instanceMatrix.count > 0) o.count = 1; if (d && d.count === 0) d.count = 3; });
    try { this.render(); } finally { for (const r of back.reverse()) { r.o.visible = r.visible; r.o.frustumCulled = r.culled; if (r.count !== undefined) r.o.count = r.count; if (r.range !== undefined) r.o.geometry.drawRange.count = r.range; } }
  }
  render() { this.world.render ? this.world.render(this.renderer, this.scene, this.camera) : this.renderer.render(this.scene, this.camera); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  dispose() { this.chase.dispose(); this.items.dispose(); this.fx.dispose(); this.ghost?.dispose(); this.models.forEach(m => m.dispose()); this.world.sun?.shadow?.map?.dispose(); this.world.sun?.dispose?.(); this.world.dispose(); this.scene.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material ?? [])) { for (const v of Object.values(m)) if (v?.isTexture && !v.userData.shared) v.dispose(); m.dispose?.(); } }); this.renderer.renderLists.dispose(); }
}
