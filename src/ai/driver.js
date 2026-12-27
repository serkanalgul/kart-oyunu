// Bilgisayar yarışçısı: yarış çizgisi + gerçek drift + sollama + güç kullanımı. Yalnız kart.input yazar (rakiplerde ayrıca kart.top'u hafifçe dengeler).
import { clamp, lerp, damp, wrapAngle, rng } from '../core/util.js';
import { T } from '../drive/tuning.js';
import { racingLine } from './line.js';

// Kişilik: aggr (sollama/temas cesareti), drift (drift isteği), greed (kapsül peşine düşme), calm (güç saklama)
const PERSONA = { zipir: [.8, .95, .7, .2], pofuduk: [.9, .45, .5, .6], nine: [1, .7, .4, .1], marti: [.6, .7, .9, .4], riza: [.5, .7, .6, .8], mirnav: [.4, 1, .6, .5], ferit: [.3, .8, .5, .9], golyat: [1, .5, .8, .2] };
/** Zorluk: s = beceri kayması, v = temel hız çarpanı, up/down = görünmez bant sınırları, use = güç saldırganlığı,
 *  lead = 7 rakibin (güçlüden zayıfa) oyuncuya göre tutmak istediği mesafe (m, + önde): grup oyuncunun çevresinde yayılır */
export const DIFF = { kolay: { s: -.38, v: .895, up: .028, down: .13, use: .35, lead: [25, -6, -30, -50, -70, -90, -112] }, normal: { s: -.28, v: .905, up: .035, down: .13, use: .5, lead: [38, 14, -8, -28, -50, -72, -95] }, zor: { s: -.06, v: .938, up: .05, down: .09, use: .9, lead: [70, 48, 26, 5, -15, -35, -58] } };

export function createDriver(kart, game, { skill = .8, seed = 1 } = {}) {
  const t = game.track, line = racingLine(t), level = ['kolay', 'normal', 'zor'][game.opts?.difficulty] ?? game.opts?.difficulty, D = DIFF[level] ?? DIFF.normal /* arayüz 0|1|2 verir */, rival = !kart.isPlayer, sk = clamp(rival ? skill + D.s : skill, .1, 1), r = rng((seed * 7919 + (game.opts?.seed ?? 0) * 104729 + 13) >>> 0);
  const [aggr, driftLove, greed, calm] = PERSONA[kart.character?.id] ?? [.6, .7, .6, .5], baseTop = kart._baseTop ??= kart.top, form = rival ? (r() - .5) * .024 : 0; // günün formu
  const lead = rival ? D.lead[clamp(Math.round((1 - skill) / .45 * 7), 0, 6)] + (r() - .5) * 24 : 0;
  const shift = rival ? (r() - .5) * 1.7 : 0, inp = kart.input, seen = new Map();
  let lat = kart.loc.lat, corner = 0, cornerOk = true, target = 1, driftDir = 0, slipUp = 0, slipNext = 5 + r() * 8, wob = r() * 9, side = 0, sideT = 0, holdT = 0, useAt = 0, lastItem = null, box = null, boxRow = -1, balT = 0, dodge = 0, dodgeT = 0, still = 0, mv = 1, wasNitro = false, air = false, tricky = false, trickT = 0, back = 0;
  const ramps = t.ramps.map(p => ({ s: p.s, len: p.len, turn: line.turn(p.s + p.len, 34) })).filter(p => Math.abs(p.turn) > .38);
  // Kişisel kaydırma: çizginin üstüne üst üste binmesinler
  const edge = f => f.w / 2 - 1.15;
  const F = {}, F2 = {};

  function balance(dt) { if (!rival || (balT -= dt) > 0) return; balT = .25; const P = game.player; if (!P) return; const gap = P.dist - kart.dist + lead; // + : hedef mesafesinin gerisinde
    let m = gap > 0 ? D.up * clamp(gap / 55, 0, 1) : D.down * clamp(gap / 70, -1, 0); if (P.finished || game.mode === 'time') m = 0; mv = lerp(mv, D.v * (1 + form + (skill - .77) * .05) * (1 + m), .3); kart.top = baseTop * mv; }

  /** Kapsül/şerit çekimi: hedef yanal konumu döndürür ya da null */
  function lure(s, v) { const it = game.items; let best = null, bw = 0; const want = !kart.item && !(kart.itemRoll > 0);
    for (const p of t.pads) { const d = t.deltaS(s, p.s); if (d > 3 && d < 55 && Math.abs(p.lat - lat) < 1.5 + d * .13) { best = p.lat; bw = .95; } }
    if (want && it?.boxes?.length) { let bc = 1e9, bb = null; for (const b of it.boxes) { const d = t.deltaS(s, b.s); if (d < 2 || d > 62 || b.off > d / v) continue; let c = Math.abs(b.lat - lat) + (b === box ? -1.3 : 0); for (const o of game.karts) if (o !== kart) { const e = t.deltaS(s, o.loc.s); if (e > 0 && e < d && Math.abs(o.loc.lat - b.lat) < 1.3) c += 2.2; } if (c < bc) { bc = c; bb = b; } } box = bb; if (bb && bc < 1.5 + t.deltaS(s, bb.s) * .16) { best = bb.lat; bw = 1; } }
    return best === null ? null : { lat: best, w: bw }; }
  const L0 = { lat: 0, w: 0 };

  function traffic(s, v, f, want, dt) { let out = want, near = null, nd = 1e9;
    for (const o of game.karts) { if (o === kart) continue; const d = t.deltaS(s, o.loc.s), dl = o.loc.lat - kart.loc.lat; if (Math.abs(o.pos.y - kart.pos.y) > 3) continue;
      if (Math.abs(d) < 2.6 && Math.abs(dl) < 2.4) out -= Math.sign(dl || 1) * (2.4 - Math.abs(dl)) * (1.1 - aggr * .6); // yan yana: yer bırak
      else if (d > 0 && d < 24 && d < nd && Math.abs(o.loc.lat - lerp(kart.loc.lat, want, .5)) < 2.1) { nd = d; near = o; } }
    sideT -= dt; if (near) { const closing = v - near.speed, reach = 5 + Math.max(0, closing) * 1.1 + aggr * 2;
      if (nd > 6.5 && nd < 15 && closing < 3 && kart.slip < .9 && kart.boostTime <= 0 && line.maxK(s, 30) < .012 && sk > .35) { side = 0; return near.loc.lat; } // rüzgâr altına gir
      if (nd < reach || side) { if (!side || sideT <= 0) { const e = edge(f), l = near.loc.lat, R = e - l, Lf = l + e; let q = (want > l ? .8 : -.8) + (R - Lf) * .12 + (kart.loc.lat > l ? .7 : -.7); for (const o of game.karts) if (o !== kart && o !== near) { const d = t.deltaS(s, o.loc.s); if (d > -3 && d < 16) q += o.loc.lat > l ? -.7 : .7; } if (R < 2.2) q = -9; if (Lf < 2.2) q = 9; side = q > 0 ? 1 : -1; sideT = 1.1; } out = near.loc.lat + side * (2.25 + (1 - aggr) * .4); } } else if (sideT <= 0) side = 0;
    return out; }
  function pools(s, f, want) { const P = game.items?.pools; if (!P) return want; for (const q of P) { if (!q.live) { continue; } const d = t.deltaS(s, q.s); if (d < 1 || d > 34) continue; let e = seen.get(q.id); if (!e || e.a > q.age) { e = { a: q.age, ok: r() < .72 + sk * .26 }; seen.set(q.id, e); } e.a = q.age; if (!e.ok || kart.shield > 0) continue; const c = q.r + 1.25, dl = want - q.lat; if (Math.abs(dl) < c) { let g = Math.abs(dl) > .3 ? Math.sign(dl) : Math.sign(kart.loc.lat - q.lat) || 1; if (Math.abs(q.lat + g * c) > edge(f) + .6) g = -g; want = q.lat + g * c; } } return want; }

  function items(dt, s, v, straight) { if (kart.item !== lastItem) { lastItem = kart.item; holdT = 0; useAt = .5 + r() * (1.2 + calm * 1.6) + (1 - sk); } inp.item = false; if (!kart.item || kart.itemRoll > 0 || kart.finished || kart.stun > 0) return; holdT += dt; if (holdT < useAt) return;
    let front = 1e9, back = 1e9, fk = null, bl = 9; for (const o of game.karts) { if (o === kart || o.finished) continue; const d = o.dist - kart.dist; if (d > 0 && d < front) { front = d; fk = o; } if (d < 0 && -d < back) { back = -d; bl = Math.abs(o.loc.lat - kart.loc.lat); } }
    const use = rival ? D.use : 1, soft = rival && fk?.isPlayer && level === 'kolay' ? .35 : 1; let p = 0; // saniyedeki olasılık
    switch (kart.item) {
      case 'turbo': p = straight && kart.boostTime < .1 && !kart.offroad ? 4 : holdT > 9 ? 1 : 0; break;
      case 'fuze': p = fk && front > 7 && front < 75 && fk.inv <= 0 && !(fk.mercy > 0) ? 1.3 * use * soft : kart.place === 1 ? .25 : .05; if (fk?.shield > 0) p *= .15; break;
      case 'kalkan': p = kart.shield > 0 ? 0 : (kart.warn ?? 0) > .08 ? 7 * sk + 1 : holdT > 9 + calm * 6 ? .8 : 0; break;
      case 'yag': p = back > 3 && back < 20 && bl < 3 ? 1.7 * use : holdT > 10 ? .5 : 0; if (!kart.grounded) p = 0; break;
      case 'simsek': p = kart.place > 2 || holdT > 8 ? .8 * use : 0; break;
      case 'miknatis': p = fk && front > 9 && front < 60 && straight ? 2 : kart.place === 1 && holdT > 6 ? .6 : 0; break;
      case 'yay': p = !kart.grounded || kart.drifting ? 0 : (kart.warn ?? 0) > .7 ? 5 * sk + 1 : straight && holdT > 1.5 ? .8 : 0; break;
      case 'davul': { let n = 0; for (const o of game.karts) if (o !== kart && !o.finished && !(o.mercy > 0) && Math.abs(o.dist - kart.dist) < 9) n++; p = (kart.warn ?? 0) > .75 ? 5 * sk : n ? 1.1 * n * use : holdT > 12 ? .4 : 0; break; }
      case 'nazar': p = (kart.warn ?? 0) > .08 ? 6 * sk + 1 : holdT > 7 + calm * 5 ? .8 : 0; break;
      case 'parasut': p = fk && front > 4 && front < 120 && !(fk.mercy > 0) ? 1.1 * use * soft : kart.place === 1 && holdT > 8 ? .4 : .05; break; }
    if (r() < p * dt) inp.item = true; }

  function step(dt) {
    balance(dt); wob += dt; const L = kart.loc, s = L.s, v = Math.max(kart.speed, 1), hand = kart.hand ?? 1; inp.assist = .45;
    // dikkat hataları
    if (slipUp > 0) slipUp -= dt; else if ((slipNext -= dt) < 0) { slipNext = 6 + r() * 12; if (r() > sk * .92) slipUp = .5 + r() * .7; }
    // --- nereye
    const look = 6.5 + v * (kart.drifting ? .42 : .3), ts = s + look; t.frameAt(ts, F); let want = line.latAt(ts) + shift * (1 - Math.min(1, Math.abs(F.curv) * 40)) + (1 - sk) * 1.5 * Math.sin(wob * .7) - kart.drifting * 1.1; // driftte biraz dıştan al
    const lr = kart.finished ? null : lure(s, v); if (lr) want = lerp(want, lr.lat, lr.w); if (slipUp > 0) want += (seed & 1 ? 1.8 : -1.8);
    for (const p of ramps) { const d = t.deltaS(s, p.s + p.len); if (d > -4 && d < 45) want = Math.sign(p.turn) * (F.w / 2 - 2.4); }
    want = traffic(s, v, F, want, dt); want = pools(s, F, want);
    // füzeden son anda sıyrılma
    dodgeT -= dt; const warn = kart.warn ?? 0; if (warn > .8 && dodgeT <= 0) { dodgeT = 2.5; dodge = r() < sk * .5 ? (L.lat > 0 ? -1 : 1) * 4.2 : 0; } if (dodgeT > 1.6 && dodge) want = L.lat + dodge;
    const e = edge(F); want = clamp(want, -e, e); lat = lat + clamp(want - lat, -9.500 * dt, 9.500 * dt);
    // --- takip: hedef noktaya giden yay
    const tx = F.x + F.rx * lat - kart.pos.x, tz = F.z + F.rz * lat - kart.pos.z, dist = Math.hypot(tx, tz) || 1, dir = Math.atan2(tx, tz), course = v > 6 ? Math.atan2(kart.vel.x, kart.vel.z) : kart.heading, herr = wrapAngle(dir - kart.heading), cerr = wrapAngle(dir - course);
    const drifting = kart.drifting; let err = lerp(herr, cerr, .35); if (drifting) err += ((kart.yawRate || 0) - line.kAt(s + v * .2) * v) * .15; // savrulma gecikmesini öngör
    let need = -2 * v * Math.sin(clamp(err, -1.5, 1.5)) / dist * 1.12; // rad/sn, + sağa
    // --- viraj planı
    const kNear = line.kAt(s + v * .25), ahead = line.turn(s + 3, 12 + v * .75), kMax = line.maxK(s, 10 + v * .8), straight = line.maxK(s, 12 + v * .95) * v < .42 && Math.abs(herr) < .22;
    const cd = Math.abs(ahead) > .22 ? Math.sign(ahead) : 0; if (cd !== corner) { corner = cd; if (cd) { const q = r(); cornerOk = q < .15 + sk * (.55 + driftLove * .45); target = r() < sk * .8 ? 3 : r() < sk ? 2 : 1; } }
    let drift = !!inp.drift && !!drifting; if (!kart.grounded && drifting) drift = true;
    if (drifting) { const left = line.turn(s, 6 + v * .55) * drifting, off = (L.lat * drifting); driftDir = drifting; // içe fazla girdiyse ya da viraj bitti ise bırak
      if (left < .07 && (kart.driftLevel > 0 || left < -.02)) drift = false; if (kart.driftLevel >= target && left < .2) drift = false; if (need * drifting < -1.1 && kart._age > .3) drift = false; if (off > L.half + .1 && need * drifting < .2) drift = false; if (Math.abs(wrapAngle(kart.heading - L.heading)) > 1.15) drift = false; if (slipUp > 0 && sk < .6) drift = false; if (kart.finished) drift = false;
      // kademe hemen dolacaksa biraz bekle
      if (!drift && kart.driftLevel < 3 && left > -.12 && T.driftLevels[kart.driftLevel] - kart.driftTime < .16 && need * drifting > -.3) drift = true; }
    else { drift = false; if (cd && cornerOk && kart.grounded && !kart.finished && v > T.driftMinSpeed + 3 && Math.abs(ahead) > .3 && kNear * cd * v > .3 && need * cd > .28 && Math.abs(L.lat) < L.half + .5 && kart.stun <= 0 && kart.boostTime < .5) drift = true; }
    // --- direksiyon
    let steer; if (drifting && drift) steer = drifting * clamp((need * drifting / hand - T.driftBase) / T.driftSteer, -1, 1); else { const rate = lerp(T.turnLow, T.turnHigh, clamp(v / T.maxSpeed, 0, 1)) * hand; steer = clamp(need / rate, -1, 1); if (drift) steer = cd * Math.max(.45, Math.abs(steer)); }
    if (kart.speed < 6) steer = clamp(-herr * 2.4, -1, 1); inp.steer = steer; inp.drift = drift;
    // --- havada numara: her uçuşta bir kez karar, kısa bir drift basışı
    if (kart.grounded) { air = false; trickT = 0; } else { if (!air) { air = true; tricky = !inp.drift && !kart.finished && r() < (rival ? .15 + .45 * driftLove * (.5 + sk * .5) : .95); trickT = .16 + r() * .1; }
      if (tricky && !drifting) { trickT -= dt; inp.drift = trickT < 0 && trickT > -.1; } }
    // --- hız: çizginin istediği dönüş yapılamayacaksa gazı kes
    const cap = (drifting ? (T.driftBase + T.driftSteer * .8) : T.turnHigh * 1.02) * hand, vmax = cap / Math.max(kMax, .002) * (.95 + sk * .08); inp.throttle = kart.finished ? .62 : Math.abs(herr) > 1 && v > 12 ? .4 : 1; inp.brake = 0;
    if (v > vmax * 1.12) { inp.throttle = 0; if (v > vmax * 1.3) inp.brake = .55; } else if (v > vmax * 1.04) inp.throttle = .35;
    // rampadan sonra viraj varsa: içten ve ölçülü uç (havada dönülmez)
    let fly = 0; for (const p of ramps) { const d = t.deltaS(s, p.s + p.len); if (d > -2 && d < 48) fly = p.turn; } if (fly) { if (drifting ? drifting !== Math.sign(fly) : false) inp.drift = false; if (v > 31 && !kart.finished) { inp.throttle = 0; if (v > 35) inp.brake = .5; } }
    // ters yön: önce yavaşla, sonra dön; 2,5 sn'de toparlanamazsa yola geri koy (duvar boyunca geri gitmesin)
    if (Math.abs(wrapAngle(kart.heading - L.heading)) > 1.75 && !kart.finished) { back += dt; if (Math.abs(herr) > 1.6) { inp.drift = false; inp.steer = herr > 0 ? -1 : 1; if (v > 8 && kart.speed > 0) { inp.throttle = 0; inp.brake = 1; } } if (back > 2.5) { back = 0; kart.respawn?.(); lat = kart.loc.lat; } } else back = 0;
    // --- nitro
    const last = t.length * (game.laps ?? 3) - kart.dist < 260; if (kart.finished) wasNitro = false; else if (fly) wasNitro = false; else if (wasNitro) wasNitro = kart.nitro > .02 && kMax * v < 1.25 && Math.abs(herr) < .5 && !kart.offroad; else wasNitro = kart.boostTime < .15 && !drifting && (straight || kart.nitro > .6 && kMax * v < .5 + kart.nitro * .4 && Math.abs(herr) < .25) && !kart.offroad && (kart.nitro > lerp(.85, .34, sk) || last && kart.nitro > .1) && !(kart.slip > .5);
    inp.nitro = wasNitro; items(dt, s, v, straight);
    // --- sıkışma: 2 sn ilerleyemezse yola geri koy
    if (game.phase !== 'countdown' && kart.stun <= 0 && Math.abs(kart.speed) < 3) { still += dt; if (still > 1) { inp.throttle = 1; inp.brake = 0; inp.drift = false; } if (still > 2) { still = 0; kart.respawn?.(); lat = kart.loc.lat; } } else still = Math.max(0, still - dt * 3);
  }
  return { step, get debug() { return { lat, corner, side, mv, sk }; } };
}
