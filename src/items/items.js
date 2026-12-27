// Güçler: kapsüller ve on güç. Mantık sabit adımda ve seed'li; görseller visuals.js.
import * as THREE from 'three';
import { bus } from '../core/bus.js'; import { clamp, lerp, damp, rng } from '../core/util.js'; import { ITEMS, STEP } from '../core/config.js';
import { createItemVisuals } from './visuals.js';

export const I = { // ayarlar (sn, m)
  roll: 1.1, boxBack: 4, boxGrow: .45,
  turbo: 1.6, stun: 1.1, shield: 7, slow: 2.2, magnet: 4, poolLife: 12, poolR: 2.1, oilStun: .6,
  rocketMin: 50, rocketOver: 21, rocketLife: 5.5, warnDist: 48, flashEvery: 14,
  leap: 10, leapBoost: .8, drumR: 13, drumStun: .45, drumPush: 8, nazar: 6, chute: 2.6, chuteMax: 140,
};
// Konuma göre ağırlık: [lider, orta, son]
const W = { turbo: [9, 25, 38], fuze: [0, 28, 22], kalkan: [38, 15, 5], yag: [32, 11, 2], simsek: [0, 6, 17], miknatis: [12, 15, 14], yay: [16, 14, 11], davul: [20, 15, 6], nazar: [20, 9, 3], parasut: [0, 13, 14] };

export function createItems(game, { solo = false } = {}) {
  const t = game.track, karts = game.karts, rand = rng(((game.opts?.seed ?? Math.floor(game.rand() * 1e9)) * 2654435761 + 97) >>> 0), P = new THREE.Vector3(), fr = {};
  // --- yerleşim
  const boxes = [], pools = [], rockets = [];
  if (!solo) t.boxes.forEach((s, row) => { const w = t.frameAt(s, fr).w, n = w >= 15 ? 5 : 4; for (let i = 0; i < n; i++) { const lat = (i / (n - 1) - .5) * (w - 4.6); boxes.push({ s: t.wrapS(s), lat, row, off: 0, ph: i * .9 + row, pos: t.pointAt(s, lat, 1.25) }); } });
  for (let i = 0; i < 16; i++) pools.push({ id: i, live: false, s: 0, lat: 0, age: 0, life: 0, r: I.poolR, by: null, m: new THREE.Matrix4(), base: new THREE.Matrix4() });
  for (let i = 0; i < 12; i++) rockets.push({ live: false, s: 0, lat: 0, latV: 0, y: 0, yaw: 0, by: null, target: null, age: 0, v: 0, miss: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), spark: 0 });
  for (const k of karts) { k.warn = 0; k.mercy = 0; k._itemPrev = false; k._lastItem = null; k.drumT = k.springT = 0; }
  // Oyuncu üst üste ceza yemesin: iki vuruş arası en az bu kadar sn (Kolay 10, diğer 6). mercy > 0 iken göl, fişek ve şimşek etkilemez.
  const easy = game.opts?.difficulty === 0 || game.opts?.difficulty === 'kolay', MERCY = easy ? 10 : game.opts?.difficulty === 2 || game.opts?.difficulty === 'zor' ? 6 : 9, spare = k => { if (k.isPlayer) k.mercy = MERCY; };
  let time = 0, flashAt = -99; const stats = { get: {}, use: {}, hit: {}, block: 0, dodge: 0, nazar: 0, box: 0 }, inc = (o, k) => { o[k] = (o[k] ?? 0) + 1; };

  // --- dağıtım
  function choose(k) { const n = karts.length, r = n > 1 ? (k.place - 1) / (n - 1) : 0, w = {}; let sum = 0;
    for (const id of ITEMS) { const [a, b, c] = W[id]; let x = r < .5 ? lerp(a, b, r * 2) : lerp(b, c, r * 2 - 1); if (k.place === 1 && (id === 'fuze' || id === 'simsek' || id === 'parasut')) x = 0; if (id === k._lastItem) x *= .3; if (id === 'simsek' && time - flashAt < I.flashEvery) x = 0; w[id] = x; sum += x; }
    let q = rand() * sum; for (const id of ITEMS) { q -= w[id]; if (q <= 0 && w[id] > 0) return id; } return 'turbo'; }
  /** Fişek hedefi olabilir mi: korumadaki oyuncuya kilitlenmez, oyuncuya aynı anda tek fişek gelir */
  const free = o => !(o.mercy > 0) && !(o.isPlayer && rockets.some(r => r.live && !r.miss && r.target === o));
  /** Önündeki en yakın yarışçı (yol boyunca) */
  function ahead(k, max = 1e9, aim = false) { let best = null, bd = max; for (const o of karts) { if (o === k || o.finished || aim && !free(o)) continue; const d = o.dist - k.dist; if (d > 1 && d < bd) { bd = d; best = o; } } return best; }

  /** Darbe: Nazar taşıyan etkilenmez, darbe sahibine döner. true: hedef etkilendi */
  function strike(k, by, kind, stun) { if (!(k.nazar > 0)) return k.hit(kind, stun); if (k.inv > 0 || k.finished) return false; ward(k, by, kind); if (by && by !== k && !(by.mercy > 0) && !(by.nazar > 0) && by.hit(kind, stun)) { inc(stats.hit, kind); spare(by); } return false; }
  function ward(k, by, kind) { k.nazar = 0; k.inv = .8; stats.nazar++; bus.emit('shield:block', { kart: k, kind, nazar: true, by }); }
  /** Yavaşlatan güçler (şimşek, paraşüt) için koruma: true = engellendi */
  function guard(o, by, kind, back) { if (o.nazar > 0) { ward(o, by, kind); if (!(by.mercy > 0) && !(by.shield > 0)) { back(by); spare(by); } return true; } if (o.shield > 0) { o.shield = 0; o.inv = .6; stats.block++; bus.emit('shield:block', { kart: o, kind }); return true; } return false; }

  // --- kullanma
  function use(k) { const id = k.item; k.item = null; inc(stats.use, id); bus.emit('item:use', { kart: k, item: id });
    if (id === 'turbo') k.boost(I.turbo, 1.1, 'item');
    else if (id === 'kalkan') k.shield = I.shield;
    else if (id === 'miknatis') k.magnet = I.magnet;
    else if (id === 'yag') { const q = pools.find(x => !x.live) ?? pools.reduce((a, b) => a.age > b.age ? a : b); const s = t.wrapS(k.loc.s - 3.4), f = t.frameAt(s, fr); q.live = true; q.age = 0; q.life = I.poolLife; q.s = s; q.by = k; q.lat = clamp(k.loc.lat, -f.w / 2 - f.shL + 1.2, f.w / 2 + f.shR - 1.2);
      t.pointAt(s, q.lat, .05, P); const e = .8, ys = t.pointAt(s + e, q.lat, 0, new THREE.Vector3()).y - t.pointAt(s - e, q.lat, 0, new THREE.Vector3()).y, z = new THREE.Vector3(f.tx, clamp(ys / (2 * e), -.5, .5), f.tz).normalize(), x = new THREE.Vector3(-f.rx, -f.bank, -f.rz).normalize(), y = new THREE.Vector3().crossVectors(z, x).normalize(); q.base.makeBasis(x, y, z).setPosition(P); bus.emit('oil:place', { pos: P.clone(), kart: k }); }
    else if (id === 'fuze') { const r = rockets.find(x => !x.live) ?? rockets[0]; Object.assign(r, { live: true, s: t.wrapS(k.loc.s + 1.6), lat: k.loc.lat, latV: 0, by: k, target: ahead(k, 130, true), age: 0, v: Math.max(I.rocketMin, k.speed + I.rocketOver), miss: false, spark: 0 }); t.pointAt(r.s, r.lat, .95, r.pos); r.y = r.pos.y; r.prev.copy(r.pos); }
    else if (id === 'simsek') { flashAt = time; const targets = []; for (const o of karts) { if (o === k || o.finished || o.place >= k.place || o.inv > 0 || o.slow > 0 || o.mercy > 0) continue; if (guard(o, k, id, b => { b.slow = I.slow; targets.push(b); })) continue; o.slow = I.slow; o.inv = Math.max(o.inv, I.slow + .5); o.endDrift?.(false); targets.push(o); spare(o); inc(stats.hit, id); }
      if (!targets.length) k.boost(.7, .8, 'item'); bus.emit('lightning', { by: k, targets }); }
    else if (id === 'yay') { k.leap(I.leap); k.boost(I.leapBoost, .9, 'item'); k.inv = Math.max(k.inv, .7); k.springT = .45; } // havadayken göl ve fişek işlemez
    else if (id === 'nazar') k.nazar = I.nazar;
    else if (id === 'davul') { k.drumT = .8; const targets = []; for (const r of rockets) if (r.live && r.by !== k && Math.abs(t.deltaS(k.loc.s, r.s)) < I.drumR) boom(r); // gelen fişeği de patlatır
      for (const o of karts) { if (o === k || o.finished || o.inv > 0 || o.mercy > 0) continue; const d = t.deltaS(k.loc.s, o.loc.s), dl = o.loc.lat - k.loc.lat; if (d * d + dl * dl > I.drumR * I.drumR || Math.abs(o.pos.y - k.pos.y) > 3) continue; const vx = o.vel.x, vz = o.vel.z;
        if (strike(o, k, id, I.drumStun)) { const p = (dl < 0 ? -1 : 1) * I.drumPush; o.vel.x = vx * .72 + o.loc.rx * p; o.vel.z = vz * .72 + o.loc.rz * p; o.lastHitBy = k; inc(stats.hit, id); spare(o); targets.push(o); } }
      bus.emit('drum', { by: k, targets }); }
    else if (id === 'parasut') { let T = null, bd = I.chuteMax; for (const o of karts) { const d = o.dist - k.dist; if (o === k || o.finished || o.inv > 0 || o.mercy > 0 || o.chute > 0 || d < 1 || d > bd) continue; bd = d; T = o; }
      const open = (o, by) => { o.chute = I.chute; o.inv = Math.max(o.inv, .5); inc(stats.hit, id); bus.emit('chute', { kart: o, by }); };
      if (!T) k.boost(.7, .8, 'item'); else if (!guard(T, k, id, b => open(b, T))) { open(T, k); spare(T); } } }
  function boom(r) { r.live = false; bus.emit('explode', { pos: r.pos.clone(), by: r.by }); }

  function stepRocket(r, dt) { r.prev.copy(r.pos); r.age += dt; const f = t.frameAt(r.s, fr); let want = r.lat, rate = 5;
    if (r.target?.mercy > 0) r.target = null; if (!r.miss && (!r.target || r.target.finished)) r.target = nearest(r, 90);
    const T = r.target; let d = 1e9;
    if (T && !r.miss) { d = t.deltaS(r.s, T.loc.s); want = T.loc.lat; rate = d < 9 ? 5.5 : 11; // son metrelerde dönüşü ağır: ani manevra yapan kaçabilir
      if (d > 0) T.warn = Math.max(T.warn, clamp(1 - d / I.warnDist, .02, 1)); if (d < -2) { r.miss = true; r.age = Math.max(r.age, I.rocketLife - .55); stats.dodge++; } }
    else { const h = f.w / 2 - 1.5; want = clamp(r.lat, -h, h); }
    const lv = clamp((want - r.lat) * 5, -rate, rate); r.latV = damp(r.latV, lv, 10, dt); r.lat = clamp(r.lat + r.latV * dt, -f.w / 2 - f.shL + .8, f.w / 2 + f.shR - .8);
    r.s = t.wrapS(r.s + r.v * dt / clamp(1 - f.curv * r.lat, .6, 1.5)); t.pointAt(r.s, r.lat, .95, r.pos); r.y = r.y < r.pos.y ? damp(r.y, r.pos.y, 25, dt) : Math.max(r.pos.y, r.y - 9 * dt); r.pos.y = r.y;
    for (const k of karts) { if (k === r.by && r.age < 1.2 || k.finished || k.mercy > 0) continue; if (Math.abs(t.deltaS(r.s, k.loc.s)) > 1.7 || Math.abs(k.loc.lat - r.lat) > 1.45 || Math.abs(k.pos.y - r.pos.y) > 2.6) continue;
      if (k.inv > 0 && k !== T) continue; const sh = k.shield > 0; if (strike(k, r.by, 'fuze', I.stun)) { inc(stats.hit, 'fuze'); spare(k); k.lastHitBy = r.by; } else if (sh) stats.block++; boom(r); return; }
    if (r.age > I.rocketLife) boom(r); }
  function nearest(r, max) { let b = null, bd = max; for (const k of karts) { if (k === r.by || k.finished || !free(k)) continue; const d = t.deltaS(r.s, k.loc.s); if (d > 2 && d < bd) { bd = d; b = k; } } return b; }

  function step(dt) { time += dt; for (const k of karts) { k.warn = 0; if (k.mercy > 0) k.mercy -= dt; if (k.drumT > 0) k.drumT -= dt; if (k.springT > 0) k.springT -= dt; }
    for (const b of boxes) if (b.off > 0) b.off = Math.max(0, b.off - dt);
    for (const k of karts) { const L = k.loc, press = !!k.input.item && !k._itemPrev; k._itemPrev = !!k.input.item;
      if (k.itemRoll > 0) { k.itemRoll -= dt; if (k.itemRoll <= 0) { k.itemRoll = 0; k.item = k._lastItem = choose(k); inc(stats.get, k.item); bus.emit('item:get', { kart: k, item: k.item }); } }
      else if (press && k.item && k.stun <= 0 && !k.finished) use(k);
      for (const b of boxes) { if (b.off > I.boxGrow * .5 || Math.abs(t.deltaS(b.s, L.s)) > 1.5 || Math.abs(b.lat - L.lat) > 1.45 || k.pos.y - b.pos.y > 1.6) continue; b.off = I.boxBack; stats.box++; bus.emit('item:box', { kart: k, pos: b.pos }); if (!k.item && k.itemRoll <= 0 && !k.finished ) k.itemRoll = I.roll; }
      if (k.magnet > 0) { const T = ahead(k, 75); k.magnetTarget = T; if (T && T.dist - k.dist > 4.5 && k.stun <= 0 && k.speed < k.top + 9) { const a = 27 * dt; k.vel.x += Math.sin(k.heading) * a; k.vel.z += Math.cos(k.heading) * a; } } else k.magnetTarget = null;
    }
    for (const q of pools) { if (!q.live) continue; q.age += dt; if (q.age > q.life) { q.live = false; continue; } if (q.age < .15) continue;
      for (const k of karts) { if (!k.grounded || k.inv > 0 || k.mercy > 0 || k.finished || k === q.by && q.age < 1.2) continue; if (Math.abs(t.deltaS(q.s, k.loc.s)) > q.r * .85 || Math.abs(k.loc.lat - q.lat) > q.r * .85 + .3) continue;
        const vx = k.vel.x, vz = k.vel.z, sh = k.shield > 0; if (strike(k, q.by, 'yag', I.oilStun)) { k.vel.x = vx * .66; k.vel.z = vz * .66; k.lastHitBy = q.by; inc(stats.hit, 'yag'); spare(k); bus.emit('oil:hit', { kart: k, by: q.by }); } else if (sh) stats.block++; q.life -= 5; } }
    for (const r of rockets) if (r.live) stepRocket(r, dt); }

  // --- görsel
  const vis = createItemVisuals(game.scene, game.world?.sunDir ?? new THREE.Vector3(.4, .8, .4).normalize(), { capsules: boxes.length, karts: karts.length });
  const sp = Array.from({ length: 110 }, () => ({ l: 0, m: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, r: 1, g: 1, b: 1, k: 0 })); let si = 0, vr = rng(3), vt = 0; const HUES = [[1, .3, .55], [1, .8, .2], [.25, 1, .7], [.35, .8, 1]];
  function spark(x, y, z, vx, vy, vz, l, s, c, k = 2) { const p = sp[si = (si + 1) % sp.length]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.m = l; p.s = s; p.r = c[0]; p.g = c[1]; p.b = c[2]; p.k = k; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), V = new THREE.Vector3(), F = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), MIN = new THREE.Vector3(.001, .001, .001);
  /** Kameranın dibindeki rakip görseli yolu kapatmasın: 7 m'de tam, 4 m'de yok */
  const clearOf = p => clamp((p.distanceTo(game.camera.position) - 4) / 3, 0, 1);
  function near(p, max, min = 0) { V.subVectors(p, game.camera.position); const l = V.lengthSq(); return V.dot(F) > -2 && l < max * max && l > min * min; }
  /** Nazar boncukları, davul + ses dalgası, yay, paraşüt */
  function extras(dt) { let b = 0, d = 0, y = 0, c = 0;
    for (const k of karts) { const p = k.view?.pos ?? k.pos, h = k.view?.heading ?? k.heading, sx = Math.sin(h), cz = Math.cos(h), see = k.isPlayer ? 1 : clearOf(p);
      if (k.nazar > 0 && see > .02) { const g = Math.min(1, (I.nazar - k.nazar) * 5, k.nazar < 1.2 ? .55 + .45 * Math.sin(vt * 20) : 1) * see; for (let i = 0; i < 3; i++) { const a = vt * 2.6 + i * 2.0944, x = p.x + Math.cos(a) * 1.45, z = p.z + Math.sin(a) * 1.45, q = p.y + 1 + .12 * Math.sin(vt * 4 + i * 2); E.set(0, Math.PI / 2 - a, 0); M.compose(S.set(x, q, z), Q.setFromEuler(E), V.setScalar(Math.max(.01, g))); vis.bead.setMatrixAt(b++, M); vis.glow(x, q, z, 1.1 * g, .15, .5, 1, .35); } }
      if (k.drumT > 0) { const u = 1 - k.drumT / .8, bounce = 1 + .16 * Math.sin(u * 34) * (1 - u), g = Math.min(1, u * 9, (1 - u) * 6) * see; E.set(-.35, h, 0, 'YXZ'); M.compose(S.set(p.x, p.y + 2.25, p.z), Q.setFromEuler(E), V.set(g * bounce, g / bounce, g * bounce).max(MIN)); vis.drum.setMatrixAt(d++, M);
        for (let i = 0; i < 3; i++) { const w = u * 1.25 - i * .2; if (w > 0 && w < 1) vis.glow(p.x, p.y + .25, p.z, 2 * I.drumR * (.12 + .88 * w) / .74, 1, .62 - i * .12, .15, (1 - w) * .9, 4); } }
      if (k.springT > 0) { const u = 1 - k.springT / .45, l = .5 + 1.5 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2), g = Math.min(1, (1 - u) * 4) * see; M.compose(S.set(p.x, p.y - l * .55, p.z), Q.setFromAxisAngle(UP, h), V.set(g, l, g).max(MIN)); vis.spring.setMatrixAt(y++, M); }
      k._ch = damp(k._ch ?? 0, k.chute > 0 ? 1 : 0, k.chute > 0 ? 9 : 14, dt); if (k._ch > .03) { const me = k.isPlayer, sc = (me ? .62 : 1) * see * k._ch, sw = Math.sin(vt * 5 + k.id) * .12; E.set(-.62 + .05 * Math.sin(vt * 7), h + sw, 0, 'YXZ'); M.compose(S.set(p.x - sx * .7, p.y + .9, p.z - cz * .7), Q.setFromEuler(E), V.set(sc * (.6 + .4 * k._ch), sc, sc).max(MIN)); vis.chute.setMatrixAt(c++, M); } }
    vis.commit(vis.bead, b); vis.commit(vis.drum, d); vis.commit(vis.spring, y); vis.commit(vis.chute, c); }
  function update(dt) { vt += dt; vis.uT.value = vt % 1000; game.camera.getWorldDirection(F); vis.glowStart(); let n = 0; const alpha = clamp((game.acc ?? 0) / STEP, 0, 1);
    // kapsüller: kırılınca yok, geri gelirken yaylanarak büyür
    for (const b of boxes) { if (b.off > I.boxGrow || !near(b.pos, 190, 2.6)) continue; const g = 1 - b.off / I.boxGrow, e = g >= 1 ? 1 : 1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2), y = Math.sin(vt * 2.1 + b.ph) * .13; E.set(.16 * Math.sin(vt * 1.3 + b.ph), vt * 1.25 + b.ph, .14); M.compose(S.copy(b.pos).setY(b.pos.y + y), Q.setFromEuler(E), V.setScalar(Math.max(.01, e) * 1.04)); vis.core.setMatrixAt(n, M); vis.shell.setMatrixAt(n++, M);
      vis.glow(b.pos.x, b.pos.y - 1.17, b.pos.z, 2.6 * e, .15, .6, 1, .85, 3); vis.glow(b.pos.x, b.pos.y + y, b.pos.z, (1.25 + .35 * Math.sin(vt * 4 + b.ph * 3)) * e, 1, .85, .35, .85, 2); }
    vis.commit(vis.core, n); vis.commit(vis.shell, n); n = 0;
    for (const q of pools) { if (!q.live) continue; const g = clamp(q.age / .35, 0, 1), left = q.life - q.age, e = (1 - Math.pow(1 - g, 3)) * (left < .6 ? .6 + left / 1.5 : 1); M.copy(q.base).scale(V.set(q.r * 1.22 * e, 1, q.r * 1.22 * e)); vis.pool.setMatrixAt(n, M); vis.life.array[n++] = clamp(left / .6, 0, 1); } vis.life.needsUpdate = true; vis.commit(vis.pool, n); n = 0;
    for (const r of rockets) { if (!r.live) continue; S.lerpVectors(r.prev, r.pos, alpha); V.subVectors(r.pos, r.prev); if (V.lengthSq() > 1e-6) r.yaw = Math.atan2(V.x, V.z); const pt = V.lengthSq() > 1e-6 ? -Math.atan2(V.y, Math.hypot(V.x, V.z)) : 0; E.set(pt, r.yaw, vt * 9, 'YXZ'); M.compose(S, Q.setFromEuler(E), V.setScalar(1.25)); vis.rocket.setMatrixAt(n++, M);
      const sx = Math.sin(r.yaw), cz = Math.cos(r.yaw); vis.glow(S.x - sx, S.y, S.z - cz, 1.7 + vr() * .4, 1, .5, .1, .8); vis.glow(S.x - sx * .9, S.y, S.z - cz * .9, .9, 1, .9, .45, 1); r.spark += dt; while (r.spark > .016) { r.spark -= .016; const u = vr() * .9; spark(S.x - sx * (1.2 + u), S.y, S.z - cz * (1.2 + u), (vr() - .5) * 5 + sx * 6, (vr() - .3) * 4, (vr() - .5) * 5 + cz * 6, .35 + vr() * .35, .5 + vr() * .5, HUES[(si + (vr() * 2 | 0)) & 3]); } }
    vis.commit(vis.rocket, n); n = 0; let m = 0;
    for (const k of karts) { const p = k.view?.pos ?? k.pos, h = k.view?.heading ?? k.heading, sx = Math.sin(h), cz = Math.cos(h);
      k._bub = damp(k._bub ?? 0, k.shield > 0 ? 1 : 0, k.shield > 0 ? 11 : 26, dt); if (k._bub > .03) { const w = 1 + .025 * Math.sin(vt * 7), bl = k.shield < 1.5 && k.shield > 0 ? .5 + .5 * Math.sin(vt * 22) : 1; E.set(0, h, 0); M.compose(S.set(p.x, p.y + .88, p.z).addScaledVector(k.up, .02), Q.setFromEuler(E), V.set(1.42 * w, 1.36 / w, 1.62 * w).multiplyScalar(k._bub * (.94 + .06 * bl))); vis.bubble.setMatrixAt(n, M); vis.fade.array[n++] = k.isPlayer ? 1 : clearOf(S); }
      if (k.magnet > 0) { const my = k.isPlayer ? 2.25 : 2.05, g = Math.min(1, (I.magnet - k.magnet) * 5, k.magnet * 4) * (k.isPlayer ? 1 : clearOf(p)); E.set(-1.05, h + Math.sin(vt * 9) * .12, 0, 'YXZ'); M.compose(S.set(p.x + sx * .7, p.y + my + .06 * Math.sin(vt * 11), p.z + cz * .7), Q.setFromEuler(E), V.setScalar(Math.max(.001, (k.isPlayer ? .78 : .8) * g))); vis.magnet.setMatrixAt(m++, M); const T = k.magnetTarget; for (let i = 0; i < 4; i++) { const u = (vt * 1.6 + i * .25) % 1, d = Math.min(6, T ? T.dist - k.dist : 6) * (1 - u); let ax = sx, ay = 0, az = cz; if (T) { ax = T.pos.x - p.x; ay = T.pos.y - p.y; az = T.pos.z - p.z; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; } vis.glow(p.x + sx * 1.1 + ax * d, p.y + lerp(my, 1, d / 6) + ay * d, p.z + cz * 1.1 + az * d, .45 + (1 - u) * .9, .1, .95, .6, Math.min(1, (1 - u) * 5) * .85 * g, 1); } }
      if (k.slow > 0) { const a = vt * 7 + k.id; for (let i = 0; i < 2; i++) vis.glow(p.x + Math.cos(a + i * 3.1) * .9, p.y + .8 + Math.sin(a * 2.3 + i) * .6, p.z + Math.sin(a + i * 3.1) * .9, 1.1, .7, .65, 1, .9, 2); } }
    vis.fade.needsUpdate = true; vis.commit(vis.bubble, n); vis.commit(vis.magnet, m); extras(dt);
    for (const s of sp) { if (s.l <= 0) continue; s.l -= dt; const u = Math.max(0, s.l / s.m), d = Math.exp(-3.2 * dt); s.vx *= d; s.vy = s.vy * d - 5 * dt; s.vz *= d; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; vis.glow(s.x, s.y, s.z, s.s * (.35 + .65 * u), s.r, s.g, s.b, Math.min(1, u * 1.8), s.k); }
    vis.glowEnd(); }

  /** Arayüz/yapay zekâ okur: boxes[{s,lat,row,off}], pools[{live,s,lat,r}], rockets, stats */
  return { step, update, boxes, pools, rockets, stats, give(k, id) { k.itemRoll = 0; k.item = id; }, dispose() { vis.dispose(); } };
}
