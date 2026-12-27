// Kart simülasyonu: girdi -> konum. Görsel içermez, sabit adımda çalışır, deterministiktir.
import * as THREE from 'three';
import { clamp, lerp, damp, wrapAngle } from '../core/util.js';
import { bus } from '../core/bus.js';
import { T } from './tuning.js';

const TAU = Math.PI * 2;
/** değeri hedefe en çok d kadar yaklaştırır */
const toward = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

export class Kart {
  constructor({ id, name, character, isPlayer = false, track }) {
    Object.assign(this, { id, name, character, isPlayer, track });
    const s = character.stats;
    this.top = T.maxSpeed * (1 + s.speed * 0.012); this.acc = T.accel * (1 + s.accel * 0.06); this.hand = 1 + s.handling * 0.04; this.mass = 1 + s.weight * 0.12;
    this.surf = T.surface[track.def?.env?.surface] ?? 1;
    this.input = { steer: 0, throttle: 0, brake: 0, drift: false, nitro: false, item: false, assist: 0 };
    this.pos = new THREE.Vector3(); this.prev = new THREE.Vector3(); this.vel = new THREE.Vector3(); // vel.y kullanılmaz -> vy
    this.up = new THREE.Vector3(0, 1, 0);
    this.loc = {}; this._fr = {}; this.reset(0, 0);
  }
  reset(s, lat) {
    const t = this.track; t.pointAt(s, lat, 0, this.pos); this.prev.copy(this.pos); this.vel.set(0, 0, 0);
    const f = t.frameAt(s); this.heading = this.prevHeading = f.heading; t.locate(this.pos.x, this.pos.z, -1, this.loc);
    this.dist = t.deltaS(0, this.loc.s); this.lap = 0; this.lapTimes = []; this.lapStart = 0; this.finished = false; this.finishTime = null; this.place = 1;
    Object.assign(this, { speed: 0, side: 0, vy: 0, grounded: true, airTime: 0, steer: 0, yawRate: 0, drifting: 0, driftTime: 0, driftLevel: 0, slipAngle: 0, boostTime: 0, boostPower: 1, nitro: 0.3, nitroOn: false, offroad: false, slip: 0, slipping: false, stun: 0, stunMax: 1, spin: 0, shield: 0, slow: 0, inv: 0, magnet: 0, nazar: 0, chute: 0, item: null, itemRoll: 0, wrongWay: false, bumpCd: 0,
      pitch: 0, accelG: 0, latG: 0, wallT: 0, wallDir: 0, stuck: 0, _drift: false, _arm: false, trick: 0, trickDir: 0, _trickRate: 0, _wait: true, _raw: false, _press: 9, _exit: 0, _pad: null });
  }
  get lapDist() { return this.dist; }
  boost(time, power = 1, source = 'pad') { this.boostPower = this.boostTime > 0 ? Math.max(this.boostPower, power) : power; if (time > this.boostTime) this.boostTime = time; bus.emit('boost', { kart: this, source, time }); }
  addNitro(v) { this.nitro = clamp(this.nitro + v, 0, 1); }
  /** Güçlerden gelen darbe. true: etkilendi */
  hit(kind, stun = 1.1) { if (this.inv > 0 || this.finished) return false; if (this.shield > 0) { this.shield = 0; this.inv = 0.6; bus.emit('shield:block', { kart: this, kind }); return false; }
    this.stun = this.stunMax = stun; this.inv = stun + 1.4; this.boostTime = 0; this.trick = this.trickDir = 0; this.endDrift(false); this.vel.multiplyScalar(0.4); bus.emit('hit', { kart: this, kind }); return true; }
  /** Yerden zıplatır (Zıpzıp) */
  leap(vy) { if (!this.grounded) { this.vy = Math.max(this.vy, vy * 0.7); return; } this.grounded = false; this.airTime = 0; this.vy = vy; bus.emit('jump', { kart: this }); }
  endDrift(reward) { if (!this.drifting) return; const l = this.driftLevel; if (reward && l > 0) { this.boost(T.driftBoost[l - 1], 0.75 + l * 0.12, 'drift'); this.addNitro(T.driftNitro[l - 1]); } bus.emit('drift:end', { kart: this, level: reward ? l : 0 }); this.drifting = 0; this.driftTime = 0; this.driftLevel = 0; this._exit = T.driftExit; this._arm = false; }
  /** Pistin ortasına, yola bakarak geri koyar (tıkanma son çaresi) */
  respawn() { const t = this.track, L = this.loc, lat = clamp(L.lat, -L.half * 0.5, L.half * 0.5); t.pointAt(L.s, lat, 0, this.pos); this.prev.copy(this.pos); this.heading = this.prevHeading = L.heading; this.vel.set(L.tx * 8, 0, L.tz * 8); this.vy = 0; this.grounded = true; this.trick = this.trickDir = 0; this.stuck = 0; this.wallT = 0; this.yawRate = 0; this.inv = Math.max(this.inv, 1); }

  step(dt, active = true) {
    const inp = this.input, t = this.track, L = this.loc; this.prev.copy(this.pos); this.prevHeading = this.heading;
    this.boostTime = Math.max(0, this.boostTime - dt); this.stun = Math.max(0, this.stun - dt); this.shield = Math.max(0, this.shield - dt); this.slow = Math.max(0, this.slow - dt); this.inv = Math.max(0, this.inv - dt);
    this.bumpCd = Math.max(0, this.bumpCd - dt); this.magnet = Math.max(0, this.magnet - dt); this.nazar = Math.max(0, this.nazar - dt); this.chute = Math.max(0, this.chute - dt); this.wallT = Math.max(0, this.wallT - dt); this._exit = Math.max(0, this._exit - dt);
    const u = this.stun / this.stunMax; this.spin = u > 0 ? TAU * 2 * u * u : 0; // görsel: çarpılınca iki tur, yavaşlayarak
    const rawSteer = clamp(+inp.steer || 0, -1, 1); this.steer = damp(this.steer, rawSteer, T.steerResp, dt);
    let fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    let v = this.vel.x * fx + this.vel.z * fz, side = this.vel.x * -fz + this.vel.z * fx; const v0 = v;
    const canDrive = active && this.stun <= 0;

    // --- kalkış hızı: başlamadan önceki son 0,35 sn'de nitroya yeni basan kazanır, erken basana ceza yok
    if (this._wait) { const raw = !!(inp.nitroRaw ?? inp.nitro); if (!active) { this._press += dt; if (raw && !this._raw) this._press = 0; this._raw = raw; } else { this._wait = false; if (this._press <= T.startWindow) { this.boost(T.startBoost, 1, 'start'); bus.emit('start:boost', { kart: this }); } } }
    // --- havada numara: drift tuşuna yeni basış; ilerleme inişte 1'e varacak hızda
    if (inp.drift && !this._drift && canDrive && !this.grounded && !this.trickDir && this.airTime > T.trickAir) { const h = Math.max(0, this.pos.y - L.ground), left = (this.vy + Math.sqrt(this.vy * this.vy + 2 * T.gravity * h)) / T.gravity;
      if (left > 0.12) { this.trickDir = Math.abs(rawSteer) > 0.2 ? Math.sign(rawSteer) : (this.id & 1 ? -1 : 1); this._trickRate = 1 / clamp(left, 0.2, 0.7); bus.emit('trick', { kart: this }); } }
    if (this.trickDir) this.trick = Math.min(1, this.trick + this._trickRate * dt);
    // --- drift. Tuş basılıyken yön verilince başlar (önce tuş sonra yön de olur); havada basılırsa inişte başlar.
    if (inp.drift && !this._drift) this._arm = true; if (!inp.drift) this._arm = false; this._drift = !!inp.drift;
    if (canDrive && this._arm && !this.drifting && this.grounded && v > T.driftMinSpeed && Math.abs(rawSteer) > 0.25) { this.drifting = Math.sign(rawSteer); this.driftTime = 0; this.driftLevel = 0; this._age = 0; this._exit = 0; bus.emit('drift:start', { kart: this }); }
    if (this.drifting && (!inp.drift || v < T.driftMinSpeed * 0.7)) this.endDrift(v >= T.driftMinSpeed * 0.7);
    const into = this.steer * this.drifting; // +1: viraj içine, -1: dışına
    if (this.drifting && this.grounded) { this._age += dt; this.driftTime += dt * (0.8 + 0.4 * Math.max(0, into)); if (!this.nitroOn && !this.offroad) this.addNitro(T.driftFill * dt); let l = 0; while (l < 3 && this.driftTime > T.driftLevels[l]) l++; if (l > this.driftLevel) { this.driftLevel = l; bus.emit('drift:level', { kart: this, level: l }); } }

    // --- hız
    const wasNitro = this.nitroOn; this.nitroOn = canDrive && !!inp.nitro && this.nitro > 0 && (wasNitro || this.nitro > 0.05); if (this.nitroOn) this.nitro = Math.max(0, this.nitro - T.nitroDrain * dt);
    if (this.nitroOn !== wasNitro) { if (this.nitroOn && v > 5) v += T.nitroKick; bus.emit(this.nitroOn ? 'nitro:start' : 'nitro:stop', { kart: this }); }
    const boosting = this.boostTime > 0; let top = this.top; if (this.slow > 0) top *= 0.62; if (this.chute > 0) top *= T.chuteTop; if (this.offroad && !boosting) top *= this.nitroOn ? T.offroadNitro : T.offroad;
    if (this.slipping) top += T.slipTop; if (boosting) top += T.boostSpeed * this.boostPower; if (this.nitroOn) top += T.nitroSpeed * (boosting ? 0.45 : 1);
    top *= 1 - (this.drifting ? T.driftSlow : T.cornerScrub * this.steer * this.steer);
    top -= clamp((L.slope || 0) * Math.sign(v), -0.2, 0.2) * T.slopeEffect;
    if (canDrive) {
      if (inp.brake > 0) v -= (v > 0 ? T.brake : T.accel * 0.6) * inp.brake * dt; else if (inp.throttle > 0 || boosting || this.nitroOn) {
        const a = boosting ? T.boostAccel : this.nitroOn ? T.nitroAccel : v < 0 ? T.brake : this.acc * Math.pow(clamp(1 - v / (top * 1.04), 0, 1), 0.55) * 1.25 * inp.throttle; if (v < top) v = Math.min(top, v + a * dt); }
      else v = toward(v, 0, T.coast * dt);
      if (v > top) v = Math.max(top, v - (this.offroad && !boosting ? T.offroadDecel : T.overDecel) * dt); if (v < -T.reverseMax) v = -T.reverseMax;
    } else v *= Math.exp(-(this.stun > 0 ? 1.6 : 3) * dt);

    // --- dönüş (steer>0 sağ -> heading azalır)
    const av = Math.abs(v), sp = clamp(av / T.maxSpeed, 0, 1), roll = clamp(av / 6, 0, 1); let yaw;
    if (this.drifting) yaw = this.drifting * Math.max(T.driftMin, T.driftBase + T.driftSteer * into) * this.hand;
    else yaw = this.steer * lerp(T.turnLow, T.turnHigh, sp) * this.hand * roll * (v < 0 ? -1 : 1);
    if (!this.grounded) yaw *= T.airTurn;
    const rel = wrapAngle(this.heading - L.heading); // + = yolun soluna bakıyor
    if (canDrive) {
      yaw += this.assistYaw(+inp.assist || 0, v, yaw);
      if (this.wallT > 0) { if (yaw * this.wallDir > 0) yaw *= 0.1; yaw += this.wallYaw(rel, Math.abs(rawSteer) > 0.3); }
      if (inp.throttle > 0 && inp.brake <= 0 && !this.drifting) { // ters dönmüş ya da takılmış: yola yumuşakça çevir
        if (this.stuck > T.stuckTime) yaw = clamp(rel * 5, -3, 3); else if (this.wrongWay && this.stun <= 0 && Math.abs(rawSteer) < 0.3) yaw += (Math.abs(L.lat) > L.half - 2 ? Math.sign(L.lat) : Math.sign(rel || 1)) * 2.3;
      }
    } else yaw = 0;
    this.yawRate = damp(this.yawRate, yaw, this.stuck > T.stuckTime || this.wallT > 0 ? 16 : !this.grounded ? T.yawRespAir : this.drifting ? T.yawRespDrift : T.yawResp, dt);
    if (canDrive) this.heading = wrapAngle(this.heading - this.yawRate * dt);
    // hız vektörü dünyada kalır, yeni yöne göre ayrıştırılır: yan kayma tutuşla söner, enerji ileri hıza döner
    const wx = fx * v - fz * side, wz = fz * v + fx * side, mag = Math.hypot(wx, wz);
    if (this._exit > 0 && this.grounded && !this.drifting && v > 5) { // drift çıkışı: burun gidiş yönüne yaklaşır, savrulma olmaz
      const slip = Math.atan2(wx * -Math.cos(this.heading) + wz * Math.sin(this.heading), wx * Math.sin(this.heading) + wz * Math.cos(this.heading)); this.heading = wrapAngle(this.heading - slip * (1 - Math.exp(-3.5 * dt))); }
    fx = Math.sin(this.heading); fz = Math.cos(this.heading);
    let nv = wx * fx + wz * fz, ns = wx * -fz + wz * fx;
    if (this.grounded) { const gr = (this.drifting ? lerp(T.driftGripStart, T.driftGrip, clamp(this._age / 0.45, 0, 1)) : T.grip) * this.surf; ns *= Math.exp(-gr * dt);
      if (nv > 0) nv += (Math.sqrt(Math.max(0, mag * mag - ns * ns)) - nv) * 0.95 * clamp(nv / (mag + 0.01), 0, 1); }
    this.vel.set(fx * nv - fz * ns, 0, fz * nv + fx * ns); this.speed = nv; this.side = ns;
    this.slipAngle = damp(this.slipAngle, this.drifting ? this.drifting * (0.44 + 0.16 * into) : 0, this.drifting ? 8 : 6.5, dt);

    // --- konum
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; const s0 = L.s; t.locate(this.pos.x, this.pos.z, L.hint, L);
    this.dist += t.deltaS(s0, L.s); this.wrongWay = Math.cos(this.heading - L.heading) < -0.3 && av > 1;
    this.barrier(dt);
    if (this.wallT > 0 && canDrive && inp.throttle > 0 && inp.brake <= 0) { // bariyerde çakılma yok: yol boyunca hız tabanı
      const al = this.vel.x * L.tx + this.vel.z * L.tz, dir = Math.abs(rel) > 2.3 && al < 0 ? -1 : 1, add = Math.min(T.wallFloor - al * dir, 90 * dt); if (add > 0) { this.vel.x += L.tx * dir * add; this.vel.z += L.tz * dir * add; this.speed = this.vel.x * fx + this.vel.z * fz; } }
    this.offroad = !L.onRoad && this.grounded;
    if (canDrive && inp.throttle > 0 && inp.brake <= 0 && Math.abs(this.speed) < 2.5) { this.stuck += dt; if (this.stuck > T.stuckTime) { this.vel.x += (L.tx * 14 - L.rx * Math.sign(L.lat) * 5) * dt; this.vel.z += (L.tz * 14 - L.rz * Math.sign(L.lat) * 5) * dt; } if (this.stuck > T.respawnTime) this.respawn(); } else if (Math.abs(this.speed) > 6 || !active || inp.brake > 0) this.stuck = 0;

    this.vertical(dt, canDrive);
    // hızlanma şeridi
    const pad = this.grounded ? t.padAt(L.s, L.lat) : null; if (pad && this._pad !== pad && canDrive) this.boost(1.0, 1, 'pad'); this._pad = pad;
    // model/kamera için yumuşatılmış ivme (m/sn²): accelG>0 hızlanıyor, latG>0 sağa dönüyor (gövde sola yatar)
    this.accelG = damp(this.accelG, clamp((this.speed - v0) / dt, -40, 40), 8, dt); this.latG = damp(this.latG, this.yawRate * this.speed, 10, dt);
  }

  /** Görünmez yardım: 0,6 sn sonraki konum bariyere/yol dışına taşıyorsa hafifçe geri kırar */
  assistYaw(a, v, yaw) {
    if (a <= 0 || v < 8 || this.stun > 0) return 0; const L = this.loc, al = this.vel.x * L.tx + this.vel.z * L.tz; if (al < 6) return 0;
    const la = this.vel.x * L.rx + this.vel.z * L.rz, tm = T.assistTime, cv = this.track.frameAt(L.s + al * tm * 0.6, this._fr).curv;
    const p = L.lat + la * tm + 0.5 * tm * tm * (yaw * al - cv * al * al), ap = Math.abs(p), lim = p > 0 ? L.half + L.shR : L.half + L.shL;
    const c = Math.min(T.assistWallMax, Math.max(0, ap - (lim - T.kartRadius - 1.2)) * T.assistWall) + Math.min(T.assistEdgeMax, Math.max(0, ap - (L.half - 0.6)) * T.assistEdge);
    return a * ((this.drifting ? 0.7 : 1) * -Math.sign(p) * c + (this.drifting ? 0 : T.assistFollow * cv * al));
  }
  /** Bariyere değince burnu bariyere paralel (hafif içeri) çeviren dönüş */
  wallYaw(rel, held) { const d = this.wallDir, back = Math.abs(rel) > 2.3; if (back && !held) return 0; if (!back && rel * d > 0.12) return 0; const to = back ? Math.PI * -d : 0.09 * d, e = wrapAngle(rel - to); return clamp(e * T.wallAlign, -T.wallAlignMax, T.wallAlignMax); }

  barrier(dt) {
    const L = this.loc, lim = L.limit - T.kartRadius; if (Math.abs(L.lat) <= lim) return;
    const d = Math.sign(L.lat), over = Math.abs(L.lat) - lim; this.pos.x -= L.rx * d * over; this.pos.z -= L.rz * d * over; L.lat = d * lim; L.ground = L.y + L.bank * L.lat + this.track.rampHeight(L.s, L.lat);
    const out = (this.vel.x * L.rx + this.vel.z * L.rz) * d; if (out <= 0) return;
    const fresh = this.wallT <= 0; this.wallT = 0.2; this.wallDir = d;
    const k = out * (1 + (out > 5 ? T.wallBounce : 0)); this.vel.x -= L.rx * d * k; this.vel.z -= L.rz * d * k;
    const m = Math.hypot(this.vel.x, this.vel.z); if (m > 0.5) { let keep = Math.max(0, m - (m > 18 ? T.wallScrape * dt : 0)) / m; if (fresh || out > 6) keep *= 1 - clamp((out - 2.5) * T.wallLoss, 0, T.wallLossMax); this.vel.multiplyScalar(keep); }
    if (out > 3 && this.bumpCd <= 0) { this.bumpCd = 0.3; bus.emit('wall', { kart: this, impact: out }); if (out > 10) this.endDrift(false); }
    this.speed = this.vel.x * Math.sin(this.heading) + this.vel.z * Math.cos(this.heading);
  }

  vertical(dt, canDrive) {
    const L = this.loc, t = this.track, g = L.ground, al = this.vel.x * L.tx + this.vel.z * L.tz;
    // rampa eğimi (rampa ucundaki ani düşüş sayılmaz)
    const r0 = t.rampHeight(L.s, L.lat); let rs = 0; if (r0 > 0) rs = Math.max(0, (r0 - t.rampHeight(L.s - 0.7, L.lat)) / 0.7);
    const gv = (L.slope + rs) * al + L.bank * (this.vel.x * L.rx + this.vel.z * L.rz); // yüzeyin dikey hızı
    if (this.grounded) {
      const gap = this.pos.y - g;
      if (gap > 0.35) { this.grounded = false; this.airTime = 0; this.vy = clamp(this.vy * 1.05, 0, T.maxLaunch); bus.emit('jump', { kart: this }); }
      else { this.pos.y += clamp(g - this.pos.y, -T.climbRate * dt, T.climbRate * dt); this.vy = lerp(this.vy, clamp(gv, -14, 14), 0.5); }
    }
    if (!this.grounded) { this.airTime += dt; this.vy -= T.gravity * dt; this.pos.y += this.vy * dt;
      if (this.pos.y <= g) { const imp = Math.max(0, gv - this.vy); this.pos.y = g; this.grounded = true; this.vy = clamp(gv, -14, 14); bus.emit('land', { kart: this, impact: imp, air: this.airTime }); if (this.trickDir) { this.trick = this.trickDir = 0; if (canDrive) { this.boost(T.trickBoost, 0.85, 'trick'); this.addNitro(T.trickNitro); bus.emit('trick:land', { kart: this }); } } else if (this.airTime > T.landBoostAir && canDrive) this.boost(0.5, 0.7, 'land'); } }
    // Yüzey normali (görsel): uçarken burun uçuş yayını izler, inişe doğru hafif aşağı bakar
    const air = !this.grounded, sl = air ? clamp(this.vy / Math.max(12, Math.abs(al)), -0.42, 0.3) * 0.85 - 0.03 : L.slope + rs, bk = air ? L.bank * 0.4 : L.bank;
    const nx = -L.tx * sl - L.rx * bk, nz = -L.tz * sl - L.rz * bk, q = 1 - Math.exp(-(air ? 7 : 14) * dt), nl = Math.hypot(nx, 1, nz), U = this.up;
    U.x += (nx / nl - U.x) * q; U.y += (1 / nl - U.y) * q; U.z += (nz / nl - U.z) * q; U.normalize();
    this.pitch = Math.asin(clamp(U.x * Math.sin(this.heading) + U.z * Math.cos(this.heading), -1, 1)); // + = burun aşağı (up'a zaten işlendi)
  }
}

/** Kartların birbirine çarpması + rüzgâr altı (slipstream) */
export function interact(karts, dt) {
  const n = karts.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const A = karts[a], B = karts[b]; if (Math.abs(A.pos.y - B.pos.y) > 1.6) continue; const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z; if (dx * dx + dz * dz > 5.3) continue;
    // Temas elipsi (dar yan, uzun boy), iki kartın ortak yönünde
    let hx = Math.sin(A.heading) + Math.sin(B.heading), hz = Math.cos(A.heading) + Math.cos(B.heading); const hl = Math.hypot(hx, hz); if (hl < 0.3) { hx = Math.sin(A.heading); hz = Math.cos(A.heading); } else { hx /= hl; hz /= hl; }
    let lo = dx * hx + dz * hz, la = -dx * hz + dz * hx; if (Math.abs(la) + Math.abs(lo) < 0.05) la = 0.05; const e = Math.hypot(la / T.bumpW, lo / T.bumpL); if (e >= 1) continue;
    let gl = la / (T.bumpW * T.bumpW), gf = lo / (T.bumpL * T.bumpL); const gm = Math.hypot(gl, gf), pen = Math.min(0.8, (1 - e) * e / gm); gl /= gm; gf /= gm;
    const nx = hx * gf - hz * gl, nz = hz * gf + hx * gl, m = A.mass + B.mass, ka = B.mass / m, kb = A.mass / m, o = pen * T.bumpPush; // yumuşak ayırma: sıçrama görünmez
    A.pos.x -= nx * o * ka; A.pos.z -= nz * o * ka; B.pos.x += nx * o * kb; B.pos.z += nz * o * kb;
    const rv = (A.vel.x - B.vel.x) * nx + (A.vel.z - B.vel.z) * nz; if (rv > 0) { const j = rv * T.bumpBounce; A.vel.x -= nx * j * ka; A.vel.z -= nz * j * ka; B.vel.x += nx * j * kb; B.vel.z += nz * j * kb;
      if (rv > 2 && A.bumpCd <= 0 && B.bumpCd <= 0) { A.bumpCd = B.bumpCd = 0.25; bus.emit('bump', { kart: A, other: B, impact: rv }); } } }
  for (let a = 0; a < n; a++) { const K = karts[a]; let ok = false; if (K.speed > 20 && K.boostTime <= 0 && !K.nitroOn && K.stun <= 0) { const fx = Math.sin(K.heading), fz = Math.cos(K.heading); for (let b = 0; b < n; b++) { if (a === b) continue; const O = karts[b], dx = O.pos.x - K.pos.x, dz = O.pos.z - K.pos.z, f = dx * fx + dz * fz; if (f > 2 && f < T.slipDist && Math.abs(-dx * fz + dz * fx) < T.slipWidth && O.speed > 15 && Math.abs(O.pos.y - K.pos.y) < 3) { ok = true; break; } } }
    K.slipping = ok; K.slip = ok ? K.slip + dt : Math.max(0, K.slip - dt * 2); if (K.slip >= T.slipTime) { K.slip = 0; K.slipping = false; K.boost(T.slipBoost, 0.7, 'slip'); } }
}
