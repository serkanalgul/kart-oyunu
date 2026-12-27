// Takip kamerası. Bütün yumuşatmalar, hedef kare içinde doğrusal gidiyormuş gibi TAM çözülür:
// kare süresi değişse de gecikme aynı kalır, kart ekranda titremez.
import * as THREE from 'three';
import { clamp, lerp, smooth, wrapAngle } from '../core/util.js';
import { bus } from '../core/bus.js';
import { controls } from './input.js';

/** Hareketli hedefi üstel izleyen süzgeç (kare hızından bağımsız) */
class Follow { constructor(v = 0) { this.x = this.t = v; }
  set(v) { this.x = this.t = v; }
  to(t, k, dt) { const r = (t - this.t) / dt / k; this.x = t - r + (this.x - this.t + r) * Math.exp(-k * dt); this.t = t; return this.x; } }
/** Sönümlü yay (iniş vurması): alt adımlı, dt'den bağımsız */
class Spring { constructor(w, z) { this.w = w; this.z = z; this.x = this.v = 0; }
  step(dt) { const { w, z } = this, d = w * Math.sqrt(1 - z * z), e = Math.exp(-w * z * dt), c = Math.cos(d * dt), s = Math.sin(d * dt), x = this.x, v = this.v; this.x = e * (x * c + (v + w * z * x) / d * s); this.v = e * (v * c - (v * w * z + w * w * x) / d * s); return this.x; } }

const INTRO = 3.0;
export class ChaseCamera {
  constructor(camera) {
    this.cam = camera; this.t = 0; this.first = true; this.shake = 0; this.fr = {}; this.lo = {}; this.look = new THREE.Vector3(); this.intro = 0; this.orbit = 0; this.end = 0; this.kart = null;
    this.h = new Follow(); this.y = new Follow(); this.sl = new Follow(); this.turn = new Follow(); this.sp = new Follow(); this.push = new Follow(); this.swing = new Follow(); this.lx = new Follow(); this.ky = 15; this.lag = .5; this.dip = new Spring(17, 0.42); this.punch = 0; this.hint = -1;
    const mine = (t, f) => bus.on(t, e => { if (e.kart && e.kart === this.kart) f(e); });
    this.off = [mine('wall', e => this.kick(clamp(e.impact * .03, 0, .5))), mine('hit', () => this.kick(.75)), mine('bump', e => this.kick(clamp(e.impact * .025, 0, .3))), bus.on('bump', e => { if (e.other && e.other === this.kart) this.kick(clamp(e.impact * .025, 0, .3)); }),
      mine('land', e => { const p = clamp((e.impact - 2) * .12, 0, 1.2); this.dip.v -= p * (controls.reducedMotion ? .3 : 1); this.kick(clamp(e.impact * .018, 0, .25)); }), mine('boost', e => { this.soft = e.source === 'land' || e.source === 'trick'; if (!this.soft) this.punch = 1; }), mine('nitro:start', () => { this.punch = 1; })];
  }
  kick(a) { this.shake = clamp(this.shake + a, 0, 1); }
  /** view: {pos, heading, kart} (game.interp ile ara değerlenmiş) */
  update(dt, view) {
    const k = view.kart, p = view.pos, tr = k.track, calm = controls.reducedMotion; dt = clamp(dt, 1e-4, .1); this.kart = k; this.t += dt;
    const jump = !this.first && Math.hypot(p.x - this.ox, p.z - this.oz) > 8; this.ox = p.x; this.oz = p.z;
    const f = tr ? tr.frameAt(k.loc.s + 1, this.fr) : null, slope0 = f ? f.slope : 0;
    if (this.first || jump) { this.h.set(view.heading); this.y.set(p.y); this.sl.set(slope0); this.turn.set(0); this.sp.set(clamp(k.speed / 33, 0, 1.45)); this.push.set(0); this.swing.set(0); this.lx.set(0); this.hint = -1; if (this.first && (calm || k.speed > 3)) this.intro = INTRO; this.first = false; }
    // --- yön: açıyı sarmadan izle
    const boost = k.boostTime > 0 || k.nitroOn, dr = k.drifting; let tgt = this.h.t + wrapAngle(view.heading - this.h.t);
    this.h.to(tgt, dr ? 5.2 : 7.5, dt); if (Math.abs(this.h.t) > 50) { const w = Math.round(this.h.t / (2 * Math.PI)) * 2 * Math.PI; this.h.x -= w; this.h.t -= w; }
    const swing = this.swing.to(dr * (calm ? .05 : .13), 3.2, dt); // drift'te kamera dışa süzülüp viraja bakar
    // --- viraj içine bakış: ilerideki ortalama eğrilik
    let cv = 0; if (tr && !k.wrongWay) { const a = 8 + Math.max(0, k.speed) * .35; for (let i = 0; i < 4; i++) cv += tr.frameAt(k.loc.s + a + i * 6, this.fr).curv * .25; }
    const turn = this.turn.to(clamp(cv * 7, -.26, .26) + dr * .06, 2.8, dt), sp = this.sp.to(clamp(k.speed / 33, 0, 1.45), 5, dt), ps = this.push.to((boost ? this.soft && !k.nitroOn ? .35 : 1 : 0) + (calm ? 0 : this.punch * .45), boost ? 6 : 2.4, dt); this.punch *= Math.exp(-4 * dt);
    const lat = this.lx.to(clamp(k.latG / 45, -1, 1), 5, dt);
    // --- yükseklik: yokuşu izler, uçarken gevşer
    this.ky += ((k.grounded ? 15 : k.vy > 0 ? 9 : 18) - this.ky) * (1 - Math.exp(-9 * dt)); this.y.to(p.y, this.ky, dt);
    this.lag += ((k.grounded || k.vy > 0 ? .45 : .13) - this.lag) * (1 - Math.exp(-(k.grounded ? 2 : 8) * dt)); const gap = p.y - this.y.x, y = p.y - this.lag * Math.tanh(gap / this.lag), // kart ekranda en çok bu kadar kayar: inişte zıplamaz
       sl = this.sl.to(slope0, 4.5, dt), dip = this.dip.step(dt);
    let d = 4.8 + sp * .5 + ps * (calm ? .2 : .55), up = 2.5 + sp * .1 - ps * .12, fov = 53 + sp * 7 + ps * (calm ? 3 : 9), yaw = this.h.x - swing, ah = 6, ly = 1.18, yo = turn;
    // --- yarış başı süzülme: önden, yol kenarından karta bakıp arkaya dolanır
    if (this.intro < INTRO) { this.intro += dt * (k.speed > 2 ? 4 : 1); const u = clamp(this.intro / INTRO, 0, 1), e = u * u * u * (u * (6 * u - 15) + 10), w = 1 - e, side = k.loc.lat >= 0 ? 1 : -1; yaw += side * 2.35 * w; d += w * .2 + Math.sin(e * Math.PI) * 1.6; up += -1.25 * w + Math.sin(e * Math.PI) * .9; fov -= 9 * w; ah *= smooth(.45, 1, e); ly -= w * .12; yo *= e; }
    // --- bitiş: kartın çevresinde dönüş
    if (k.finished) { this.side ??= k.loc.lat >= 0 ? 1 : -1; this.end = Math.min(1, this.end + dt / 1.2); this.orbit += dt * (calm ? .12 : .42) * this.end; }
    const ew = this.end * this.end * (3 - 2 * this.end); if (ew > 0) { yaw += this.side * ew * (.9 + .95 * (1 - Math.cos(this.orbit * 1.1))); // yolun dış yanında kalır: arkadan öne dolanıp döner, rakipler öbür yandan geçer
      d = lerp(d, 5.2, ew); up = lerp(up, 1.75 + Math.sin(this.orbit * .7) * .45, ew); fov = lerp(fov, 50, ew); ah *= 1 - ew; ly = lerp(ly, .95, ew); yo *= 1 - ew; }
    // --- konum
    const hx = Math.sin(this.h.x), hz = Math.cos(this.h.x), bx = Math.sin(yaw), bz = Math.cos(yaw), along = bx * hx + bz * hz;
    let cx = p.x - bx * d, cy = y + up - sl * d * along * .75 + dip * .6, cz = p.z - bz * d;
    if (tr) { if (this.hint < 0) this.hint = k.loc.hint ?? -1; const L = tr.locate(cx, cz, this.hint, this.lo); this.hint = L.hint; // bariyerin dışına ve yolun altına girme
      const lim = L.limit - .35, o = Math.abs(L.lat) - lim; if (o > -1 && o < 8) { const q = Math.sign(L.lat) * (o > 1 ? o : .25 * (o + 1) * (o + 1)); cx -= L.rx * q; cz -= L.rz * q; }
      const base = L.y + L.bank * clamp(L.lat, -lim, lim) + 1.25, over = base - cy; if (over > -.8) cy += over > .8 ? over : .3125 * (over + .8) * (over + .8); }
    this.look.set(p.x + hx * ah - hz * turnLat(yo, d + ah), y + ly + sl * ah * .8 + dip * .25, p.z + hz * ah + hx * turnLat(yo, d + ah));
    const c = this.cam; c.position.set(cx, cy, cz);
    // --- sarsıntı: küçük, yumuşak; hızda ve nitroda ince titreşim
    this.shake = Math.max(0, this.shake - dt * 1.7); if (!calm) { const s = this.shake * this.shake, t = this.t, hum = ps * .008 + (k.offroad ? clamp(sp, 0, 1) * .02 : 0), a = s * .26 + hum;
      if (a > 1e-4) { const nx = Math.sin(t * 47) + Math.sin(t * 31.3 + 1.7), ny = Math.sin(t * 53 + .6) + Math.sin(t * 37.1); c.position.x += nx * a * -hz * .5; c.position.z += nx * a * hx * .5; c.position.y += ny * a * .5; this.look.x += nx * a * -hz * .3; this.look.z += nx * a * hx * .3; this.look.y += ny * a * .3; } }
    c.lookAt(this.look); if (!calm && ew < 1) c.rotateZ(-lat * .035 * (1 - ew));
    // geniş ekranda yatay görüş çok açılmasın, dar ekranda daralmasın
    fov = clamp(fov * lerp(1, clamp(Math.sqrt(2.1 / c.aspect), .85, 1.25), .7), 36, 84); if (Math.abs(c.fov - fov) > .004) { c.fov = fov; c.updateProjectionMatrix(); }
  }
  dispose() { this.off.forEach(f => f()); }
}
const turnLat = (a, r) => Math.tan(a) * r;
