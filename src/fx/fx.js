// Efekt yöneticisi: kart durumunu ve olayları parçacık/şerit/leke/alev havuzlarına çevirir. 7 çizim çağrısı.
import * as THREE from 'three';
import { bus } from '../core/bus.js'; import { clamp, damp, rng } from '../core/util.js';
import { Particles, preset } from './particles.js'; import { TILE } from './atlas.js'; import { Decals, DK } from './decals.js'; import { Strips, Trail } from './strips.js'; import { Flames } from './flames.js'; import { Screen } from './screen.js';

const _c = new THREE.Color(); const C = (hex, m = 1) => { _c.set(hex); return [_c.r * m, _c.g * m, _c.b * m]; };
const mul = (c, m) => [c[0] * m, c[1] * m, c[2] * m]; const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Palet: drift kademeleri, itiş kaynakları, konfeti
const LV = [C('#fff1c4', 1.1), C('#2ff0b0', 1.4), C('#ffd21f', 1.6), C('#ff3b2f', 1.8)], NITRO = C('#1f7dff', 2.3), HOTB = C('#c9f4ff', 1.7), HOTW = C('#fff2c8', 1.7), WHITE = [1, 1, 1];
const C1 = C('#35d8ff', 1.7);
const SRC = { pad: C('#ff9d17', 2), slip: C('#3fdcff', 1.6), land: C('#ffcf5a', 1.6), item: C('#ff5a1f', 2.2), trick: C('#c27bff', 1.7), start: C('#ff7a1c', 2.1) };
const PARTY = ['#ff4d6d', '#ffc531', '#2fd6a3', '#3aa0ff', '#b45cff', '#ff8a3a'].map(h => C(h, 1.15)), SPARKY = PARTY.map(c => mul(c, 1.9)), CRYS = [C('#6ff0ff', 1.5), C('#a98bff', 1.5), C('#ffe07a', 1.4), C('#ffffff', 1.2)], ELEC = C('#9a5cff', 1.8), CLOUD = C('#8d8aa3', .95), OIL = C('#5a3410'), TEA = C('#8a4a16');
const P = {
  smoke: preset({ tile: TILE.puff, life: .62, s0: .24, s1: 1.1, drag: 2.4, grav: 1.5, erode: 1, spin: .8, rot: 1.2 }),
  exhaust: preset({ tile: TILE.puff2, life: .5, s0: .09, s1: .42, drag: 3, grav: 1.4, erode: 1, spin: 1 }),
  dust: preset({ tile: TILE.puff3, life: .95, s0: .35, s1: 1.6, drag: 2.2, grav: .7, erode: 1, spin: .7, rot: 1.6 }),
  spray: preset({ tile: TILE.flakes, life: .7, s0: .17, s1: .42, drag: 1.2, grav: -9, spin: 2 }),
  clod: preset({ tile: TILE.clod, life: .8, s0: .11, s1: .1, drag: .5, grav: -17, spin: 9 }),
  blade: preset({ tile: TILE.blade, life: .9, s0: .17, s1: .15, drag: 1.1, grav: -13, spin: 7 }),
  spark: preset({ tile: TILE.streak, life: .34, s0: .05, s1: .028, drag: 1.6, grav: -15, mode: 1, add: 1, stretch: .032 }),
  bigspark: preset({ tile: TILE.streak, life: .8, s0: .13, s1: .05, drag: 2.7, grav: -7, mode: 1, add: 1, stretch: .055 }),
  ember: preset({ tile: TILE.glow, life: .45, s0: .16, s1: .05, drag: 2, grav: 1, add: 1 }),
  flare: preset({ tile: TILE.glow, life: .16, lifeR: .1, s0: .5, s1: 1.3, drag: 1, add: 1 }),
  flash: preset({ tile: TILE.glow, life: .3, lifeR: .05, s0: 2, s1: 5, drag: 1, add: 1 }),
  puffFire: preset({ tile: TILE.glow, life: .24, s0: .36, s1: .1, drag: 2, grav: 2, add: 1 }),
  crack: preset({ tile: TILE.crack, life: .26, lifeR: .05, s0: .7, s1: 1.9, drag: 1, add: .75, spin: .4 }),
  ring: preset({ tile: TILE.ring, life: .4, lifeR: 0, s0: .4, s1: 2.4, drag: 1, add: 1, spin: 0 }),
  hexring: preset({ tile: TILE.hexring, life: .34, lifeR: 0, s0: .7, s1: 2.2, drag: 1, add: 1, spin: 1.2, rot: .5 }),
  crystal: preset({ tile: TILE.crystal, life: .75, s0: .24, s1: .08, drag: 1.5, grav: -9, mode: 2, add: .25, spin: 3 }),
  paper: preset({ tile: TILE.paper, life: 2.6, s0: .13, s1: .13, drag: 1.7, grav: -3.2, mode: 2, spin: 2.4 }),
  paperPop: preset({ tile: TILE.paper, life: 1.3, s0: .14, s1: .12, drag: 2.6, grav: -8, mode: 2, spin: 3.5 }),
  bubble: preset({ tile: TILE.bubble, life: .24, lifeR: 0, s0: 1.35, s1: 2.1, drag: 1, add: .6, spin: 0, rot: 0 }),
  bubblet: preset({ tile: TILE.bubble, life: .6, s0: .2, s1: .08, drag: 2.6, grav: -3, add: .5, rot: 0, spin: 0 }),
  glint: preset({ tile: TILE.glint, life: .4, s0: .3, s1: .1, drag: 3, add: 1, spin: 2 }),
  drop: preset({ tile: TILE.drop, life: .6, s0: .105, s1: .06, drag: .8, grav: -16, mode: 1, stretch: .011 }),
  moteDust: preset({ tile: TILE.glow, life: 1.3, s0: .13, s1: .13, drag: .2 }), moteSnow: preset({ tile: TILE.glow, life: 1.4, s0: .14, s1: .14, drag: .2 }), moteLight: preset({ tile: TILE.glow, life: 1.3, s0: .16, s1: .1, drag: .2, add: 1 }),
  moteLeaf: preset({ tile: TILE.drop, life: 1.6, s0: .12, s1: .12, drag: .3, grav: -.3, mode: 2, spin: 2 }),
  wind: preset({ tile: TILE.streak, life: .3, lifeR: .2, s0: .05, s1: .03, drag: .01, mode: 1, add: .7, stretch: .05 }),
};
const OFF = [-.62, .28, -.72, .62, .28, -.72, -.3, .5, -1.12, .3, .5, -1.12]; // çapasız modelde teker/egzoz yerleri
P.smokeR = { ...P.smoke, stretch: 5 }; P.dustR = { ...P.dust, stretch: 5 }; // rakip dumanı kamera ile oyuncu arasına girince söner (oyuncuyu perdelemesin)
const isObj = a => a && a.isObject3D;

export function createFx(game) {
  const Q = { low: 0, mid: 1, high: 2 }[game.quality] ?? 2, K = game.karts, N = K.length, rate = [.45, .72, 1][Q], R = rng(4242), track = game.track, cam = game.camera;
  const env = { surface: 'asfalt', dust: '#d9c7a0', skid: '#26262c', offroad: '#7fae4c', night: false, ...track.def.env };
  const smokeCol = env.night ? C('#a79fd6', .95) : env.surface === 'kar' ? C('#f4faff', 1.1) : C('#f3efe8', 1.0), dustCol = C(env.dust, env.night ? .7 : 1.05), offCol = C(env.offroad, env.night ? .7 : 1), skidCol = C(env.skid), exCol = C(env.night ? '#77749a' : '#b9b9c2'), snow = env.surface === 'kar', soil = env.surface === 'toprak', skidA = snow ? .5 : soil ? .42 : .55;
  const GL = env.night ? .5 : .24; for (const p of Object.values(P)) if ((p.a0 ?? p.add) >= .5) p.add = (p.a0 ??= p.add) * GL; // gündüz: parlak zeminde renk yıkanmasın diye kısmi örtme
  const root = new THREE.Group(); root.name = 'fx'; root.matrixAutoUpdate = false; game.scene.add(root);
  const LIVE = N * 4, norm = new Particles([260, 460, 720][Q] + N * 3, N * 3, 6, 'fx-parca', R), add = new Particles([300, 520, 800][Q] + LIVE, LIVE, 8, 'fx-isik', R), dec = new Decals([40, 56, 72][Q] + N * 2, N * 2, 2), skid = new Strips([240, 520, 900][Q], false, 1), beam = new Strips([260, 380, 520][Q], true, 5, GL), fl = new Flames(N * 4, 7, GL), scr = new Screen([20, 32, 44][Q]);
  add.glowAdd = GL; norm.glowAdd = 0;
  for (const s of [norm, add, dec, skid, beam, fl, scr]) root.add(s.mesh);
  const MOTE = env.night ? { sys: add, p: P.moteLight, c: [C1, SRC.trick, LV[2]], a: .75, vy: .3, w: 0 } : snow ? { sys: norm, p: P.moteSnow, c: [[1.1, 1.12, 1.18]], a: .9, vy: -1.2, w: 1.2 } : soil ? { sys: norm, p: P.moteDust, c: [mul(dustCol, 1.15), [1, .93, .8]], a: .6, vy: .1, w: 1.4 } : { sys: norm, p: P.moteLeaf, c: [C('#8cc63f', 1.1), C('#d9b23a', 1.1), C('#e8794a', 1.05)], a: 1, vy: -.7, w: .8 };
  let moteA = 0, t = 0, windA = 0, rain = 0, rainA = 0, speedAmt = 0; const gateQ = []; for (let i = 0; i < 4; i++) gateQ.push({ on: false, t: 0 });

  // --- kart başına durum
  const S = K.map((k, i) => ({ k, i, col: C(k.character.color, 1.4), p: new Float64Array(12), o: new Float64Array(12), seen: false, f: 0, pop: 0, bc: SRC.pad, lvPop: 0, orb: 0, cloud: 0, pour: 0, oil: 0, oilAt: -9, cf: 1, aO: 0, aT: 0, aC: 0, aS: 0, aP: 0, aE: 0, aD: 0, aG: 0, aW: 0, aZ: 0, dx: 0, dy: 0, dz: 0, gy: 0, lod: 1, air: false, zap: 0, tr: [new Trail(beam, false), new Trail(beam, false), new Trail(beam, false), new Trail(beam, false)], sk: [new Trail(skid, true), new Trail(skid, true)], vh: 0 }));
  const of = k => S[K.indexOf(k)]; const v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** Yol yüzeyi yüksekliği (kartın izdüşüm çerçevesinden, ucuz) */
  const ground = (k, x, z) => { const L = k.loc, dx = x - L.x, dz = z - L.z, lat = dx * L.rx + dz * L.rz, al = dx * L.tx + dz * L.tz; return L.y + L.bank * lat + L.slope * al + (track.ramps.length ? track.rampHeight(track.wrapS(L.s + al), lat) : 0); };
  // p: tekerSol, tekerSağ, egzozSol, egzozSağ (xyz)
  function anchors(s) {
    const k = s.k, A = k.model?.anchors, w = k.view, h = w.heading, drawn = isObj(A?.exhaustL) && isObj(A?.wheelRL); s.o.set(s.p);
    if (drawn) { const e = A.exhaustL; s.an ??= [A.wheelRL, A.wheelRR ?? A.wheelRL, e, A.exhaustR ?? e]; let j = 0; for (const a of s.an) { a.getWorldPosition(v); s.p[j++] = v.x; s.p[j++] = v.y; s.p[j++] = v.z; } const m = (e.parent ?? e).matrixWorld.elements, l = Math.hypot(m[8], m[9], m[10]) || 1; s.dx = -m[8] / l; s.dy = -m[9] / l + .16; s.dz = -m[10] / l; }
    else { const vh = h - (k.slipAngle || 0) * .9, fx = Math.sin(vh), fz = Math.cos(vh), U = k.up, L = OFF; for (let j = 0; j < 4; j++) { const r = L[j * 3], u = L[j * 3 + 1], f = L[j * 3 + 2]; s.p[j * 3] = w.pos.x + fx * f - fz * r + U.x * u; s.p[j * 3 + 2] = w.pos.z + fz * f + fx * r + U.z * u; s.p[j * 3 + 1] = w.pos.y + u - (U.x * (fx * f - fz * r) + U.z * (fz * f + fx * r)) / U.y; } s.dx = -fx; s.dy = .2; s.dz = -fz; }
    s.vh = Math.atan2(-s.dx, -s.dz); if (!s.seen) { s.o.set(s.p); s.seen = true; }
    s.gy = ground(k, w.pos.x, w.pos.z);
  }
  /** Birikimli sayaç: kare hızından bağımsız doğum. Dönen sayıda parça doğar */
  const tick = (s, key, perSec, dt) => { s[key] += perSec * dt; const n = Math.floor(s[key]); s[key] -= n; return Math.min(n, 6); };
  const r2 = () => R() * 2 - 1;

  // --- patlama yardımcıları
  function sparks(sys, pr, n, x, y, z, bx, by, bz, spread, up, cols, alpha = 1, scale = 1, floor = -1e4) { for (let i = 0; i < n; i++) { const a = R() * 6.283, q = spread * (.35 + .65 * R()); sys.emit(pr, x, y, z, bx + Math.cos(a) * q, by + up * (.3 + .9 * R()), bz + Math.sin(a) * q, Array.isArray(cols[0]) ? cols[(R() * cols.length) | 0] : cols, alpha, scale, floor); } }
  function sphere(sys, pr, n, x, y, z, bx, by, bz, sp, cols, alpha = 1, scale = 1, floor = -1e4) { for (let i = 0; i < n; i++) { const u = r2(), a = R() * 6.283, c = Math.sqrt(1 - u * u), q = sp * (.55 + .45 * R()); sys.emit(pr, x, y, z, bx + Math.cos(a) * c * q, by + u * q + sp * .12, bz + Math.sin(a) * c * q, Array.isArray(cols[0]) ? cols[(R() * cols.length) | 0] : cols, alpha, scale, floor); } }
  const n = q => Math.max(1, Math.round(q * rate));
  /** Zikzak yıldırım + iki yan dal */
  function bolt(x0, y0, z0, x1, y1, z1, w, c, seg, amp, life, branch) { let ax = x0, ay = y0, az = z0; for (let i = 1; i <= seg; i++) { const u = i / seg, e = i === seg ? 0 : amp * (1 - u * .55), bx = x0 + (x1 - x0) * u + r2() * e, by = y0 + (y1 - y0) * u + r2() * e * .35, bz = z0 + (z1 - z0) * u + r2() * e; beam.seg(ax, ay, az, bx, by, bz, w * (1.15 - (i - 1) / seg * .4), w * (1.15 - u * .4), life, c, 1); if (branch && (i === 3 || i === 5)) { const qx = bx + r2() * amp * 3, qz = bz + r2() * amp * 3, qy = by - 2.5 - R() * 2; beam.seg(bx, by, bz, (bx + qx) / 2 + r2(), (by + qy) / 2, (bz + qz) / 2 + r2(), w * .5, w * .32, life * .7, c, .8); beam.seg((bx + qx) / 2, (by + qy) / 2, (bz + qz) / 2, qx, qy, qz, w * .32, .01, life * .7, c, .7); } ax = bx; ay = by; az = bz; } }
  const near = (x, z) => Math.hypot(x - cam.position.x, z - cam.position.z);
  const D = { add: GL, yaw: 0, aspect: 1 }, D0 = { add: 0, yaw: 0, aspect: 1 };

  // --- olaylar
  const on = [];
  const ev = (type, f) => on.push(bus.on(type, f)), kev = (type, f) => ev(type, e => { const s = e.kart && of(e.kart); if (s && s.seen) f(s, e, e.kart, e.kart.view.pos); });
  kev('drift:start', (s, e, k) => { if (s.lod <= 0) return; for (let j = 0; j < 2; j++) for (let i = 0; i < n(3); i++) norm.emit(P.smoke, s.p[j * 3], s.gy + .2, s.p[j * 3 + 2], k.vel.x * .5 + r2() * 1.6, .6 + R(), k.vel.z * .5 + r2() * 1.6, smokeCol, .3, 1, s.gy); });
  kev('drift:level', (s, e, k) => { const c = LV[e.level]; s.lvPop = 1; if (s.lod <= 0) return; for (let j = 0; j < 2; j++) { const x = s.p[j * 3], z = s.p[j * 3 + 2], y = s.gy + .15; sparks(add, P.spark, n(k.isPlayer ? 9 : 4), x, y, z, k.vel.x * .8, 1, k.vel.z * .8, 4.5, 4, c, 1, 1.5, s.gy + .03); add.emit(P.flare, x, y + .1, z, k.vel.x * .95, 0, k.vel.z * .95, c, .9, 1, s.gy); }
    dec.put(DK.ring, k.view.pos.x, s.gy, k.view.pos.z, k.up, .7, 2.3 + .35 * e.level, .34, c, .95, D, k.vel.x * .97, k.vel.z * .97); });
  kev('boost', (s, e, k) => { const src = e.source; s.bc = src === 'drift' ? LV[Math.max(1, k.driftLevel || 1)] : SRC[src] ?? SRC.pad; s.pop = 1; if (s.lod <= 0) return; const m = n(k.isPlayer ? 5 : 2); for (let j = 2; j < 4; j++) for (let i = 0; i < m; i++) add.emit(P.puffFire, s.p[j * 3], s.p[j * 3 + 1], s.p[j * 3 + 2], k.vel.x * .7 + s.dx * 5 + r2() * 2, r2() * 1.4 + .4, k.vel.z * .7 + s.dz * 5 + r2() * 2, mixc(s.bc, HOTW, R() * .3), .85, 1);
    if (src === 'pad' || src === 'item') dec.put(DK.ring, k.view.pos.x, s.gy, k.view.pos.z, k.up, .8, 3.2, .35, s.bc, .7, D, k.vel.x * .9, k.vel.z * .9); });
  kev('nitro:start', (s, e, k) => { s.pop = 1; if (s.lod <= 0) return; for (let j = 2; j < 4; j++) { add.emit(P.flare, s.p[j * 3], s.p[j * 3 + 1], s.p[j * 3 + 2], k.vel.x, 0, k.vel.z, NITRO, .9, .9); sparks(add, P.spark, n(6), s.p[j * 3], s.p[j * 3 + 1], s.p[j * 3 + 2], k.vel.x * .75, 1, k.vel.z * .75, 4, 2, HOTB, .9, 1.1); } });
  kev('wall', (s, e, k) => { if (s.lod <= 0) return; const L = k.loc, d = Math.sign(L.lat) || 1, x = k.view.pos.x + L.rx * d * .7, z = k.view.pos.z + L.rz * d * .7, m = clamp(e.impact / 10, .3, 1.4); for (let i = 0, c = n(16 * m); i < c; i++) add.emit(P.spark, x + L.tx * r2() * .6, s.gy + .3 + R() * .4, z + L.tz * r2() * .6, k.vel.x * .7 - L.rx * d * (1 + 5 * R()) + r2() * 2, 1 + 5 * R(), k.vel.z * .7 - L.rz * d * (1 + 5 * R()) + r2() * 2, i % 3 ? HOTW : SRC.pad, 1, 1.35, s.gy + .03); add.emit(P.crack, x, s.gy + .5, z, k.vel.x * .8, 0, k.vel.z * .8, mixc(WHITE, SRC.pad, .5), .8, .55 * m + .3); for (let i = 0; i < n(3); i++) norm.emit(P.smoke, x, s.gy + .3, z, k.vel.x * .5 + r2(), 1, k.vel.z * .5 + r2(), smokeCol, .25, 1, s.gy); });
  kev('bump', (s, e, k) => { const o = e.other; if (!o?.view || s.lod <= 0 || s.cf < .3) return; const hard = e.impact >= 8, a = k.view.pos, b = o.view.pos, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 + .65, z = (a.z + b.z) / 2, vx = (k.vel.x + o.vel.x) / 2, vz = (k.vel.z + o.vel.z) / 2, m = clamp(e.impact / 9, .45, 1.2); if (hard) { add.emit(P.crack, x, y + .15, z, vx, .5, vz, [1.25, 1.15, .85], 1, m * .6); add.emit(P.flare, x, y, z, vx, 0, vz, HOTW, .5, m * .6); } sparks(add, P.spark, hard ? n(9 * m) : 4, x, y, z, vx * .9, 1, vz * .9, 6, 4, HOTW, 1, 1.3, s.gy + .03); });
  kev('jump', s => { s.air = true; });
  kev('land', (s, e, k, p) => { s.air = false; if (s.lod <= 0) return; const m = clamp(.45 + e.air * .8 + e.impact * .03, .5, 1.5), c = k.offroad ? offCol : snow || soil ? dustCol : smokeCol; dec.put(DK.dust, p.x + k.vel.x * .06, s.gy, p.z + k.vel.z * .06, k.up, .7, 3 * m, .5, c, .55, D0, k.vel.x * .75, k.vel.z * .75); for (let i = 0, q = n(13 * m); i < q; i++) { const a = i / q * 6.283 + R() * .3, cs = Math.cos(a), sn = Math.sin(a); norm.emit(P.dust, p.x + cs * .8, s.gy + .15, p.z + sn * .8, k.vel.x * .72 + cs * 5.5 * m, .7 + R(), k.vel.z * .72 + sn * 5.5 * m, c, .3, .62 * m, s.gy + .1); } if (soil || snow) sparks(norm, snow ? P.spray : P.clod, n(8), p.x, s.gy + .1, p.z, k.vel.x * .8, 1, k.vel.z * .8, 4, 4, snow ? dustCol : mul(offCol, .8), 1, 1, s.gy + .04); });
  kev('hit', (s, e, k, p) => { const kind = '' + (e.kind ?? ''), x = p.x, y = p.y + .7, z = p.z, vx = k.vel.x, vz = k.vel.z; if (near(x, z) > 90) return;
    if (/sim|light|elek/.test(kind)) { s.zap = 1; sparks(add, P.spark, n(16), x, y, z, vx, 2, vz, 6, 5, ELEC, 1, 1.4, s.gy + .03); add.emit(P.flash, x, y, z, vx, 0, vz, ELEC, .6, .55); }
    else if (/yag|oil|cay/.test(kind)) { slick(s); for (let i = 0; i < n(6); i++) norm.emit(P.smoke, x + r2() * .6, s.gy + .25, z + r2() * .6, vx * .6 + r2() * 2, 1, vz * .6 + r2() * 2, smokeCol, .4, 1.1, s.gy); add.emit(P.crack, x, y, z, vx, .5, vz, [1.2, .9, .5], .8, .8); }
    else { const me = k.isPlayer; sphere(norm, P.smoke, me ? 4 : n(9), x, y, z, vx * .8, 1.5, vz * .8, 7.5, mul(smokeCol, .85), me ? .12 : .22, 1.1, s.gy); sphere(norm, P.paperPop, n(22), x, y + .3, z, vx * .85, 3.5, vz * .85, 7, PARTY, 1, 1, s.gy + .04); add.emit(P.crack, x, y + .2, z, vx, 1, vz, [1.3, 1.1, .7], me ? .8 : 1, me ? .6 : 1); add.emit(P.flash, x, y, z, vx, 0, vz, SRC.item, me ? .4 : .55, me ? .28 : .55); sparks(add, P.bigspark, n(12), x, y, z, vx * .8, 3, vz * .8, 8, 5, HOTW, .9, .7, s.gy); }
    dec.put(DK.ring, x, s.gy, z, k.up, .6, 4, .4, WHITE, .6, D, vx * .9, vz * .9); });
  kev('shield:block', (s, e, k, p) => { const x = p.x, y = p.y + .8, z = p.z, vx = k.vel.x, vz = k.vel.z, c = C('#7fe9ff', 1.3); add.emit(P.bubble, x, y, z, vx, 0, vz, c, 1, 1, s.gy); add.emit(P.ring, x, y, z, vx, 0, vz, c, .7, 1.25, s.gy); for (let i = 0; i < n(20); i++) { const u = R() * .9, a = R() * 6.283, q = Math.sqrt(1 - u * u), sp = 3 + 4 * R(); add.emit(P.bubblet, x + Math.cos(a) * q * 1.25, y + u * 1.2 - .2, z + Math.sin(a) * q * 1.25, vx + Math.cos(a) * q * sp, u * sp, vz + Math.sin(a) * q * sp, i % 3 ? c : [1.2, .9, 1.4], .9, 1, s.gy + .1); } dec.put(DK.ring, x, s.gy, z, k.up, 1, 3.6, .4, c, .6, D, vx * .95, vz * .95); });
  ev('item:box', e => { const p = e.pos ?? e.kart?.view?.pos; if (!p || near(p.x, p.z) > 90) return; const k = e.kart, vx = (k?.vel.x ?? 0) * .62, vz = (k?.vel.z ?? 0) * .62; sphere(norm, P.crystal, n(18), p.x, p.y, p.z, vx, 2.2, vz, 5.5, CRYS, 1, 1, p.y - 1.05); add.emit(P.hexring, p.x, p.y, p.z, vx * 1.55, 0, vz * 1.55, CRYS[0], .85, 1, p.y - 1.05); add.emit(P.flash, p.x, p.y, p.z, vx, 0, vz, CRYS[1], .5, .38); for (let i = 0; i < n(7); i++) add.emit(P.glint, p.x + r2() * .5, p.y + r2() * .5, p.z + r2() * .5, vx * 1.25 + r2() * 4, 1.5 + r2() * 3, vz * 1.25 + r2() * 4, CRYS[(R() * 4) | 0], .9, 1.2); });
  ev('orb', e => { const s = e.kart && of(e.kart), p = e.pos; if (!s || !p || near(p.x, p.z) > 60) return; const k = e.kart, w = k.view.pos; s.orb = 1; if (s.lod <= 0) return; for (let i = 0; i < n(k.isPlayer ? 7 : 3); i++) { const T = .2 + .12 * R(), x = p.x + r2() * .5, y = p.y + r2() * .5, z = p.z + r2() * .5; add.emit(P.glint, x, y, z, k.vel.x * 1.25 + (w.x - x) / T * .8, (w.y + .8 - y) / T, k.vel.z * 1.25 + (w.z - z) / T * .8, i & 1 ? C1 : HOTB, .9, 1); } add.emit(P.ring, p.x, p.y, p.z, k.vel.x * .9, 0, k.vel.z * .9, C1, .6, .45); });
  kev('item:get', (s, e, k, p) => { if (!k.isPlayer) return; for (let i = 0; i < n(10); i++) { const a = i / 10 * 6.283; add.emit(P.glint, p.x + Math.cos(a) * 1.1, p.y + .5, p.z + Math.sin(a) * 1.1, k.vel.x * 1.05 - Math.sin(a) * 2, 2.5, k.vel.z * 1.05 + Math.cos(a) * 2, CRYS[i % 3], .8, 1); } });
  ev('explode', e => { const p = e.pos; if (!p) return; const d = near(p.x, p.z); if (d > 160) return; const q = d < 60 ? 1 : .5, g0 = track.locate(p.x, p.z, -1, gl).ground, gy = Math.abs(g0 - p.y) < 3 ? g0 : p.y - .5, base = SPARKY[(R() * SPARKY.length) | 0], w = game.player.view.pos, me = Math.hypot(w.x - p.x, w.z - p.z) < 7; sphere(add, P.bigspark, n(34 * q), p.x, p.y + .6, p.z, 0, 4, 0, 24, base, 1, 1.5, gy); sphere(add, P.bigspark, n(18 * q), p.x, p.y + .6, p.z, 0, 3.5, 0, 14, SPARKY, 1, 1.4, gy); sphere(add, P.glint, n(14 * q), p.x, p.y + 1, p.z, 0, 1.5, 0, 9, HOTW, .9, 1.4, gy); sphere(norm, P.smoke, me ? 3 : n(9 * q), p.x, p.y + .4, p.z, 0, 1.5, 0, 8, mul(smokeCol, .8), me ? .12 : .45, me ? 1.4 : 2.3, gy); sphere(norm, P.paperPop, n(14 * q), p.x, p.y + .5, p.z, 0, 5, 0, 9, PARTY, 1, 1.1, gy + .05); add.emit(P.flash, p.x, p.y + .7, p.z, 0, 0, 0, mixc(base, HOTW, .5), me ? .4 : .95, me ? .45 : 1.5); add.emit(P.ring, p.x, p.y + .7, p.z, 0, 0, 0, base, .8, 2, gy); dec.put(DK.rays, p.x, gy, p.z, UP, 5, 9, .55, base, .9, D); dec.put(DK.ring, p.x, gy, p.z, UP, 1, 8, .5, mixc(base, WHITE, .4), .85, D); });
  const gl = {};
  ev('oil:place', e => { const p = e.pos; if (p && near(p.x, p.z) < 60) sparks(norm, P.drop, n(12), p.x, p.y + .15, p.z, 0, 1, 0, 3.5, 4, C('#6b3a12'), 1, 1, p.y + .03); });
  ev('lightning', e => { let vis = false; for (const q of e.targets ?? []) { const k = q?.kart ?? q, s = of(k); if (!s) continue; const p = k.view.pos, d = near(p.x, p.z); if (d > 170) continue; vis = true; const w = clamp(d * .036, .42, 1.9), x = p.x + k.vel.x * .05, z = p.z + k.vel.z * .05; for (let r = 0; r < (d < 22 ? 2 : 1); r++) bolt(x + r2() * 5, p.y + 27, z + r2() * 5, x, p.y + .5, z, w * (r ? .55 : 1), ELEC, 9, 1.5, .6, d < 70); s.zap = 1; s.cloud = 2.2; dec.put(DK.rays, x, s.gy, z, k.up, 3, 5.5, .45, ELEC, .9, D); add.emit(P.flash, x, p.y + .8, z, k.vel.x, 0, k.vel.z, ELEC, .6, .4); sparks(add, P.spark, n(12), x, p.y + .6, z, k.vel.x * .8, 2, k.vel.z * .8, 7, 5, ELEC, 1, 1.5, s.gy + .03); } if (vis) scr.flash(.25); });
  ev('countdown', e => { for (const s of S) { if (!s.seen || s.lod <= 0) continue; s.pop = e.n === 0 ? 1 : .55; s.bc = e.n === 0 ? SRC.item : SRC.pad; for (let j = 2; j < 4; j++) for (let i = 0; i < n(e.n === 0 ? 5 : 3); i++) norm.emit(P.exhaust, s.p[j * 3], s.p[j * 3 + 1], s.p[j * 3 + 2], s.dx * (2 + 2 * R()) + r2() * .5, .5 + R() * .6, s.dz * (2 + 2 * R()) + r2() * .5, exCol, .5, 1.5, s.gy); } });
  /** Çizgi geçildiğinde kapıda yükselen ışık + yanlardan parıltı */
  function gate(party) { for (let g = 0; g < 4; g++) { const S0 = 9 + g * 13, f = track.frameAt(S0, gf), a = f.w / 2 + .5, dl = g * .09, tx = f.tx, tz = f.tz, c = party ? SPARKY[(g * 2) % 6] : g & 1 ? NITRO : C1; // sırayla yanan ışık koridoru (kart önünde)
      for (let d = -1; d <= 1; d += 2) { track.pointAt(S0, a * d, .05, v); const x = v.x, y = v.y, z = v.z; for (let i = -1; i <= 1; i++) { const h = 5.4 - Math.abs(i) * 1.9; beam.seg(x + tx * i * .5, y, z + tz * i * .5, x + tx * i * .5, y + h, z + tz * i * .5, .5, .1, .75 + dl, i ? c : HOTB, .95, dl); } sparks(add, P.bigspark, n(6), x, y + .3, z, 0, 8, 0, 2.5, 5, c, 1, .8, y); if (party) sparks(norm, P.paperPop, n(12), x, y + .6, z, -tx * 2, 8, -tz * 2, 5, 6, PARTY, 1, 1.25, y + .04); }
      track.pointAt(S0, 0, 0, v); dec.put(DK.ring, v.x, v.y, v.z, UP, 1.5, a, .5 + dl * 2, c, .5, D); } }
  const gf = {};
  function slick(s) { if (t - s.oilAt < .4) return; s.oilAt = t; s.oil = .7; const k = s.k, p = k.view.pos; if (s.lod > 0) sparks(norm, P.drop, n(14), p.x, s.gy + .15, p.z, k.vel.x * .85, 2, k.vel.z * .85, 5, 4, TEA, 1, 1.1, s.gy + .03); }
  kev('oil:hit', s => slick(s));
  kev('item:use', (s, e, k, p) => { if (e.item !== 'yag') return; s.pour = .35; if (s.lod <= 0) return; for (let i = 0; i < 12; i++) { const d = i & 1 ? 1 : -1, q = 2 + 2.2 * R(); norm.emit(P.drop, p.x - s.dz * d * .6, p.y + .75, p.z + s.dx * d * .6, k.vel.x * .92 - s.dz * d * q, 2 + 2 * R(), k.vel.z * .92 + s.dx * d * q, i % 3 ? OIL : TEA, 1, 1.35, s.gy + .03); } });
  kev('trick', (s, e, k, p) => { if (s.lod > 0) { sparks(add, P.glint, n(7), p.x, p.y + .5, p.z, k.vel.x * .9, .5, k.vel.z * .9, 3, 2, SRC.trick, .9, 1); add.emit(P.flare, p.x, p.y + .5, p.z, k.vel.x, 0, k.vel.z, SRC.trick, .5, 1); } });
  kev('trick:land', (s, e, k, p) => { if (s.lod <= 0) return; dec.put(DK.ring, p.x, s.gy, p.z, k.up, .8, 3.4, .42, SRC.trick, .95, D, k.vel.x * .93, k.vel.z * .93); dec.put(DK.hex, p.x, s.gy, p.z, k.up, .5, 2.3, .3, HOTB, .8, D, k.vel.x * .95, k.vel.z * .95); sparks(add, P.spark, n(14), p.x, s.gy + .15, p.z, k.vel.x * .85, 1, k.vel.z * .85, 6, 4, SRC.trick, 1, 1.4, s.gy + .03); });
  kev('start:boost', (s, e, k) => { s.pop = 1.5; s.bc = SRC.start; if (s.lod <= 0) return; for (let j = 0; j < 2; j++) { const q = j * 3; for (let i = 0; i < n(6); i++) norm.emit(P.smoke, s.p[q], s.gy + .25, s.p[q + 2], s.dx * (2 + 4 * R()) + r2() * 1.8, .5 + R(), s.dz * (2 + 4 * R()) + r2() * 1.8, smokeCol, .27, 1.15, s.gy); sparks(add, P.spark, n(8), s.p[q], s.gy + .1, s.p[q + 2], s.dx * 6, 1, s.dz * 6, 2.5, 3.5, SRC.start, 1, 1.4, s.gy + .03); add.emit(P.flare, s.p[q + 6], s.p[q + 7], s.p[q + 8], k.vel.x, 0, k.vel.z, SRC.start, .8, .8); } dec.put(DK.dust, k.view.pos.x, s.gy, k.view.pos.z, k.up, .8, 3.4, .6, smokeCol, .5, D0); });
  kev('lap', (s, e, k) => { if (k.isPlayer) { gate(false); s.orb = 1; } });
  kev('finish', (s, e, k) => { if (k.isPlayer) { const top = (e.place ?? k.place) <= 3; gate(top); rain = top ? 6 : 0; } });

  // --- kare
  function kart(s, dt) {
    const k = s.k, w = k.view.pos, vx = k.vel.x, vz = k.vel.z, sp = Math.abs(k.speed), me = k.isPlayer; anchors(s); const p = s.p, o = s.o;
    const cx = w.x - cam.position.x, cz = w.z - cam.position.z, d = Math.hypot(cx, cz), e = cam.matrixWorld.elements, front = -(cx * e[8] + cz * e[10]) > -3;
    s.lod = (me ? 1 : !front ? 0 : d < 14 ? .5 : d < 40 ? .32 : d < 85 ? .15 : 0) * rate; const cf = s.cf = me || k.camDist == null ? 1 : clamp((k.camDist - 2.8) / 2.4, 0, 1); s.lod *= cf; const lod = s.lod, gu = k.up, G = k.grounded, off = k.offroad, dr = k.drifting, lv = k.driftLevel;
    // temas gölgesi: havadayken yerde kalır, büyür, solar
    const hgt = Math.max(0, w.y - s.gy), sh = game.quality === 'low' ? .62 : .42; dec.set(s.i, DK.shadow, w.x, s.gy, w.z, gu, 1.42 + hgt * .22, 1.42 + hgt * .22, 1e4, BLACK, (env.night ? sh * .8 : sh) / (1 + hgt * .9), 0, s.vh, .74);
    // itiş / nitro durumu
    const boosting = k.boostTime > 0, nit = k.nitroOn; s.pop = Math.max(0, s.pop - dt * 3.2); s.lvPop = Math.max(0, s.lvPop - dt * 3); s.orb = Math.max(0, s.orb - dt * 3.5);
    s.f = damp(s.f, nit ? 1 : boosting ? .85 : k.stun <= 0 && k.input?.throttle > 0 && sp < k.top * .6 && game.clock > 0 ? .2 : 0, nit || boosting ? 16 : 9, dt); const fc = nit ? NITRO : s.bc, hot = nit ? HOTB : HOTW, F = s.f + s.pop * .55 * (s.f > .3 || game.clock < .4 ? 1 : 0);
    for (let j = 0; j < 2; j++) { const q = 6 + j * 3, x = p[q], y = p[q + 1], z = p[q + 2]; fl.set(s.i * 2 + j, x, y, z, s.dx, s.dy, s.dz, d > 130 || F < .06 || cf < .05 ? 0 : (.2 + 1.25 * F) * (nit ? 1.55 : 1.15), (.1 + .13 * F) * (nit ? 1.1 : 1), fc, Math.min(1, F * 1.6) * .95 * cf, hot); const fk = .85 + .15 * Math.sin(t * 57 + s.i + j * 2); add.glow(s.i * 4 + 2 + j, x + s.dx * .15, y, z + s.dz * .15, (.35 + .5 * F) * fk, fc, F > .12 ? Math.min(.75, F * .7) * cf : 0); }
    // ışık izleri: nitro egzozdan uzun mavi, itişte kısa; teker çizgisi
    const lt = (nit || boosting) && sp > 8 && d < 110; for (let j = 0; j < 2; j++) { const T = s.tr[j], q = 6 + j * 3; if (lt && (me || Q > 0 || nit)) T.add(p[q] + s.dx * .1, p[q + 1], p[q + 2] + s.dz * .1, 0, 0, 0, nit ? .17 : .12, nit ? .62 : .34, fc, (nit ? .8 : .6) * cf, .55); else T.stop(); }
    const wl = !k.trickDir && (nit || k.airTime > .12 && !G || dr && lv > 1) && sp > 10 && d < 60 && (me || Q > 1); for (let j = 0; j < 2; j++) { const T = s.tr[2 + j], q = j * 3; if (k.trickDir && d < 70) { const a = k.trick * 9.4 * k.trickDir + j * 3.1416, q = 1.25; T.add(w.x + Math.cos(a) * q, w.y + .75 + Math.sin(a * .5) * .5, w.z + Math.sin(a) * q, 0, 0, 0, .13, .45, j ? SRC.trick : HOTB, .9 * cf, .3); } else if (wl) T.add(p[q], G ? s.gy + .1 : p[q + 1] - .1, p[q + 2], 0, 0, 0, nit ? .06 : .05, nit ? .4 : .28, nit ? C1 : dr ? LV[lv] : WHITE, (nit ? .55 : dr ? .6 : .3) * cf, .55); else T.stop(); }
    // kart altı ışığı
    const ug = Math.max(nit ? .75 : 0, boosting ? .55 * Math.min(1, k.boostTime * 3) : 0, dr && lv ? .4 + .5 * s.lvPop : 0, s.orb * .7, env.night ? .4 : 0), uc = nit ? NITRO : boosting ? s.bc : dr && lv ? LV[lv] : s.orb > 0 ? C1 : s.col; dec.set(N + s.i, DK.glow, w.x, s.gy, w.z, gu, 2.3, 2.3, 1e4, uc, d < 90 ? ug * .8 * cf / (1 + hgt) : 0, GL, s.vh, .85);
    // 3. kademe: tekerden küçük alev
    for (let j = 0; j < 2; j++) fl.set(N * 2 + s.i * 2 + j, p[j * 3], s.gy + .16, p[j * 3 + 2], s.dx, s.dy + .3, s.dz, dr && lv > 2 && G && d < 70 && cf > .05 ? .75 + .4 * s.lvPop : 0, .15, LV[3], .9 * cf, HOTW);
    // çarpılan kartın üstünde küçük bulut + ara ara minik çakım
    s.cloud = Math.max(0, s.cloud - dt); { const ca = d < 90 ? Math.min(1, s.cloud * 3, (2.2 - s.cloud) * 6) * .92 * cf : 0, cy = w.y + 2.35 + Math.sin(t * 3 + s.i) * .07; for (let j = 0; j < 3; j++) norm.glow(s.i * 3 + j, w.x + s.dz * CX[j], cy + CY[j], w.z - s.dx * CX[j], CR[j], CLOUD, ca, j ? TILE.puff2 : TILE.puff);
      if (ca > .5 && d < 60) for (let q = tick(s, 'aC', 5, dt); q-- > 0;) { const o = r2() * .5; bolt(w.x + s.dz * o, cy - .15, w.z - s.dx * o, w.x + vx * .05 + s.dz * r2() * .5, w.y + 1.2, w.z + vz * .05 - s.dx * r2() * .5, .11, ELEC, 3, .2, .16, false); } }
    // drift: teker parıltısı, kıvılcım, duman
    const slide = G && sp > 9 && (dr || Math.abs(k.side) > (me ? 4.5 : 7) || k.stun > 0); const lc = LV[lv], fk = .8 + .2 * Math.sin(t * 71 + s.i);
    for (let j = 0; j < 2; j++) add.glow(s.i * 4 + j, p[j * 3], s.gy + .16, p[j * 3 + 2], (lv ? .34 + .1 * lv + s.lvPop * .5 : .2) * fk, lc, dr && G && d < 90 ? (lv ? .8 : .3) * cf : 0);
    const bk = 1 / Math.max(dt, .001);
    if (lod > 0) {
      // çay dökme: 0,35 sn arkaya akan damlalar; kayarken tekerden sıçrama; havada numara pırıltısı
      if (s.pour > 0) { s.pour -= dt; for (let q = tick(s, 'aO', 70 * rate, dt); q-- > 0;) norm.emit(P.drop, w.x + s.dx * 1.1 + r2() * .35, w.y + .75, w.z + s.dz * 1.1 + r2() * .35, vx * .75 + s.dx * 4 + r2(), 1.6 + R(), vz * .75 + s.dz * 4 + r2(), R() < .5 ? OIL : TEA, 1, 1.2, s.gy + .03); }
      if (s.oil > 0) { s.oil -= dt; if (G) for (let q = tick(s, 'aO', 45 * rate, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3; norm.emit(P.drop, p[j], s.gy + .12, p[j + 2], vx * .55 + r2() * 3, 1.5 + 2.5 * R(), vz * .55 + r2() * 3, R() < .5 ? OIL : TEA, 1, .9, s.gy + .03); } }
      if (k.trickDir) for (let q = tick(s, 'aT', 40 * lod, dt); q-- > 0;) { const a = R() * 6.283; add.emit(P.glint, w.x + Math.cos(a) * 1.2, w.y + .3 + R() * 1.3, w.z + Math.sin(a) * 1.2, vx * .8 + r2(), r2(), vz * .8 + r2(), R() < .5 ? SRC.trick : HOTB, .9, .9); }
      const fx = -s.dx, fz = -s.dz, rx = -fz, rz = fx;
      if (slide) { const hard = clamp((dr ? .55 + .22 * lv + Math.min(.3, k.driftTime * .4) : .6), 0, 1.25); for (let q = tick(s, 'aS', (off || snow ? 34 : 66) * hard * lod, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3, u = R(), x = o[j] + (p[j] - o[j]) * u, z = o[j + 2] + (p[j + 2] - o[j + 2]) * u; norm.emit(me ? P.smoke : P.smokeR, x, s.gy + .2, z, vx * .6 - rx * dr * 1.6 + r2() * .9, .5 + .8 * R(), vz * .6 - rz * dr * 1.6 + r2() * .9, lv ? mixc2(smokeCol, lc, .16) : smokeCol, (.24 + .22 * hard) * (k.stun > 0 ? .5 : 1) * (me ? 1 : snow ? .4 : .5) * (env.night ? .9 : 1), .75 + .5 * hard, s.gy, (1 - u) / bk); } }
      if (dr && G && d < 45) for (let q = tick(s, 'aP', (lv ? 34 + 22 * lv : 10) * lod, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3, u = R(), side = j ? 1 : -1; add.emit(P.spark, o[j] + (p[j] - o[j]) * u, s.gy + .07, o[j + 2] + (p[j + 2] - o[j + 2]) * u, vx * .74 - rx * dr * 2.6 + rx * side * 1.4 + r2() * 1.7, 1.8 + 3.8 * R(), vz * .74 - rz * dr * 2.6 + rz * side * 1.4 + r2() * 1.7, R() < .25 ? HOTW : lc, 1, lv ? 1 + .18 * lv : .7, s.gy + .03, (1 - u) / bk); }
      // egzoz dumanı
      if (d < 40 && !boosting && !nit) { const idle = game.clock < 0; for (let q = tick(s, 'aE', (idle ? 9 : sp < 16 ? 12 : 4) * lod, dt); q-- > 0;) { const j = R() < .5 ? 6 : 9; norm.emit(P.exhaust, p[j], p[j + 1], p[j + 2], vx * .75 + s.dx * 1.4 + r2() * .25, .35 + .4 * R(), vz * .75 + s.dz * 1.4 + r2() * .25, exCol, idle ? .34 : .24, 1, s.gy); } }
      if (nit && d < 70) for (let q = tick(s, 'aE', 34 * lod, dt); q-- > 0;) { const j = R() < .5 ? 6 : 9; add.emit(P.ember, p[j], p[j + 1], p[j + 2], vx * .62 + r2() * 1.3, r2() * 1.1, vz * .62 + r2() * 1.3, R() < .5 ? C1 : NITRO, .9, .9); }
      // yüzey
      if (G && sp > 5) { const q0 = clamp(sp / 30, 0, 1.2), dusty = off ? 40 : soil ? 11 : snow ? 14 : 0; if (dusty) for (let q = tick(s, 'aD', dusty * q0 * lod, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3, u = R(); norm.emit(me ? P.dust : P.dustR, o[j] + (p[j] - o[j]) * u + r2() * .15, s.gy + .22, o[j + 2] + (p[j + 2] - o[j + 2]) * u + r2() * .15, vx * .28 + r2() * 1.1, .6 + 1.1 * R(), vz * .28 + r2() * 1.1, off ? offDust : dustCol, (off ? .62 : .22) * (me ? 1 : .6), off ? .95 : .6, s.gy + .1, (1 - u) / bk); }
        const throwN = off || snow && (dr || off) ? (snow ? 46 : 36) : 0; if (throwN && d < 45) for (let q = tick(s, 'aZ', throwN * q0 * lod, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3, pr = snow ? P.spray : soil || env.night || R() < .4 ? P.clod : P.blade; norm.emit(pr, p[j], s.gy + .1, p[j + 2], vx * .55 + r2() * 1.6, 2.5 + 3.5 * R(), vz * .55 + r2() * 1.6, snow ? SNOWC : pr === P.clod ? SOILC : GRASS[R() < .5 ? 0 : 1], 1, 1.05 + .7 * R(), s.gy + .04); } }
      // gece: tekerden sıçrayan neon parıltı
      if (env.night && G && sp > 16 && d < 30) for (let q = tick(s, 'aG', 9 * lod, dt); q-- > 0;) { const j = R() < .5 ? 0 : 3; add.emit(P.ember, p[j], s.gy + .08, p[j + 2], vx * .5 + r2(), .8 + R(), vz * .5 + r2(), R() < .5 ? s.col : C1, .7, .55, s.gy + .03); }
      // bariyere sürtünme
      const L = k.loc, lim = L.limit - .97; if (Math.abs(L.lat) > lim - .05 && sp > 7 && d < 60) for (let q = tick(s, 'aW', 60 * lod, dt); q-- > 0;) { const D = Math.sign(L.lat), u = r2(); add.emit(P.spark, w.x + L.rx * D * .8 + L.tx * u * .8, s.gy + .35 + R() * .25, w.z + L.rz * D * .8 + L.tz * u * .8, vx * .6 - L.rx * D * 2.5 * R() + r2(), 1 + 3 * R(), vz * .6 - L.rz * D * 2.5 * R() + r2(), HOTW, 1, 1.1, s.gy + .03); }
      // elektrik: çarpılınca ve yavaşlatılmışken kart çevresinde kısa arklar
      s.zap = Math.max(0, s.zap - dt * .9); if (k.slow > 0) s.zap = Math.max(s.zap, .35); if (s.zap > .02 && d < 60) for (let q = tick(s, 'aG', 13 * s.zap + 4, dt); q-- > 0;) { const a = R() * 6.283, b = a + 1 + R(), y = w.y + .3 + R(); bolt(w.x + Math.cos(a) * .95, y, w.z + Math.sin(a) * .95, w.x + Math.cos(b) * .9 + vx * .04, w.y + .3 + R() * 1.1, w.z + Math.sin(b) * .9 + vz * .04, .05, ELEC, 4, .28, .11, false); }
      if (k.stun > 0 && s.zap <= .02 && d < 50) for (let q = tick(s, 'aE', 12 * lod, dt); q-- > 0;) norm.emit(P.exhaust, w.x + r2() * .5, w.y + .9, w.z + r2() * .5, vx * .8 + r2() * .5, 1.4, vz * .8 + r2() * .5, exCol, .5, 1.7, s.gy);
    } else { s.aS = s.aP = 0; }
    // lastik izi
    const mark = G && !off && (dr || Math.abs(k.side) > 5 || k.stun > 0 && sp > 5 || k.input?.brake > 0 && sp > 12) && sp > 5 && d < (me ? 1e9 : 55); const rx = -Math.cos(s.vh), rz = Math.sin(s.vh);
    for (let j = 0; j < 2; j++) { if (!mark || !me && Q === 0) { s.sk[j].stop(); continue; } const q = j ? .62 : -.62, st = k.stun > 0, sn = Math.sin(k.heading), cs = Math.cos(k.heading), x = st ? w.x - cs * q - sn * .7 : p[j * 3], z = st ? w.z + sn * q - cs * .7 : p[j * 3 + 2], vl = Math.hypot(vx, vz) || 1, nx = -vz / vl, nz = vx / vl, y = ground(k, x, z), y2 = ground(k, x + nx * .2, z + nz * .2); s.sk[j].add(x, y + .03, z, nx, (y2 - y) / .2, nz, .13 + .04 * (dr ? 1 : 0), me ? 7 : 3.5, lv ? skidLv[lv] : skidCol, skidA * (dr ? Math.min(1, .35 + k.driftTime * 2) : .7), .6); }
  }
  const CX = [0, -.42, .42], CY = [.1, -.04, 0], CR = [.5, .4, .42], BLACK = [0, 0, 0], offDust = snow ? C('#c9dcf4', 1) : mixc(dustCol, offCol, .2), SOILC = soil ? mul(offCol, .55) : C('#6e4c2c'), GRASS = [mul(offCol, .55), mul(offCol, 1.35)], SNOWC = C('#dfeaf8', 1.05), skidLv = LV.map(c => mixc(skidCol, c, .015)), tmp = [0, 0, 0], mixc2 = (a, b, q) => { tmp[0] = a[0] + (b[0] * .5 - a[0]) * q; tmp[1] = a[1] + (b[1] * .5 - a[1]) * q; tmp[2] = a[2] + (b[2] * .5 - a[2]) * q; return tmp; };
  // Konfeti yağmuru + rüzgâr altı çizgileri (oyuncu çevresi)
  function player(dt) {
    const k = game.player, s = of(k), w = k.view.pos, h = k.view.heading, fx = Math.sin(h), fz = Math.cos(h), rx = -fz, rz = fx;
    if (rain > 0) { rain -= dt; rainA += dt * 95 * rate; while (rainA > 1) { rainA--; const f = 4 + R() * 30 + k.speed * .5, l = r2() * 11; norm.emit(P.paper, w.x + fx * f + rx * l, w.y + 4.5 + R() * 5, w.z + fz * f + rz * l, r2() * 1.5, -1 - R(), r2() * 1.5, PARTY[(R() * 6) | 0], 1, 1.35, w.y - 2); } }
    const sl = clamp(k.slip / .9, 0, 1); if (sl > .08 && k.speed > 14) { windA += dt * 60 * rate * sl; while (windA > 1) { windA--; const a = R() * Math.PI, q = 1 + R() * .5, f = 3 + R() * 2.5; add.emit(P.wind, w.x + fx * f + rx * Math.cos(a) * q, w.y + .3 + Math.sin(a) * q * 1.25, w.z + fz * f + rz * Math.cos(a) * q, k.vel.x * .62, 0, k.vel.z * .62, WHITE, .45 + .5 * sl, 1); } }
    // ortam zerreleri: yolun üstünde asılı toz/yaprak/kar/ışık; hızla yanından geçilir
    moteA += dt * (3 + clamp(k.speed / 33, 0, 1.4) * 26) * rate; while (moteA > 1) { moteA--; const f = 9 + R() * 20, l = (1.6 + R() * 8) * (R() < .5 ? -1 : 1), y = .4 + R() * R() * 5, c = MOTE.c[(R() * MOTE.c.length) | 0]; MOTE.sys.emit(MOTE.p, w.x + fx * f + rx * l, w.y + y, w.z + fz * f + rz * l, r2() * .9 + MOTE.w, MOTE.vy + r2() * .3, r2() * .9, c, MOTE.a, 1, w.y - 3); }
    const boost = k.nitroOn ? 1 : k.boostTime > 0 ? .8 : 0, base = clamp((k.speed - 29) / 14, 0, .28); speedAmt = damp(speedAmt, k.stun > 0 ? 0 : Math.max(boost, base), boost > speedAmt ? 9 : 4, dt); const u = scr.u.uCol.value, g = k.nitroOn ? 1 : 0; u.x = damp(u.x, 1 - .35 * g, 6, dt); u.y = damp(u.y, 1 - .08 * g, 6, dt); scr.update(dt, speedAmt < .012 ? 0 : speedAmt, cam.aspect, t);
  }
  return {
    update(dt) { t += dt; cam.updateMatrixWorld(); norm.begin(t); add.begin(t); dec.begin(t); skid.begin(t); beam.begin(t); fl.begin(t); for (const s of S) kart(s, dt); player(dt); norm.end(); add.end(); dec.end(); skid.end(); beam.end(); fl.end(); },
    dispose() { on.forEach(f => f()); game.scene.remove(root); root.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); },
    root,
  };
}
