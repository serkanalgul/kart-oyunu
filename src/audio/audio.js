// Ses motoru: bütün sesler kodla üretilir (dış dosya yok). Bankayı bank.js hesaplar, burası canlı karışımı kurar.
// Kanal yolu: müzik -> duck -> duraklat süzgeci -> ana | motor+ortam -> sürüş -> ana | efekt -> ana (+yankı) | menü -> ana ; ana -> sıkıştırıcı -> sınırlayıcı -> çıkış
import { bus } from '../core/bus.js'; import { clamp, lerp, damp } from '../core/util.js'; import { TRACK_IDS } from '../core/config.js'; import { createBank, SR } from './bank.js';

const UI = ['move', 'select', 'back', 'error', 'type'], LOOPS = ['wind', 'skid', 'toprak', 'kum', 'nitro', 'crowd'];
const FX = ['count', 'go', 'boost', 'nitroOn', 'nitroOff', 'pop', 'drift1', 'drift2', 'drift3', 'jump', 'land', 'wall', 'bump', 'orb', 'capsule', 'tick', 'itemGet', 'turbo', 'fuze', 'patla', 'kalkan', 'blok', 'yag', 'kay', 'simsek', 'carp', 'miknatis', 'darbe', 'fisek', 'posup', 'posdown', 'lap', 'lastlap', 'fanfare', 'finish', 'cheer', 'wall2', 'wall3', 'bump2', 'bump3', 'takla', 'taklaIn', 'kalkis', 'bip', 'medal', 'record', 'podium'];
const ALIAS = { fanfare: 'record', zafer: 'result', sonuc: 'result', results: 'result', win: 'result', main: 'menu', click: 'select', ok: 'select', hover: 'move', cancel: 'back', key: 'type' };
const TOP = 33, MAXV = 18, now = () => ctx.currentTime;
let ctx = null, bank = null, B = null, vol = { music: .8, sfx: .9 }, paused = false, game = null, race = null, music = null, want = null, resultTimer = 0, menuTimer = 0, fanfareEnd = 0, failed = false;
const buffers = new Map(), live = new Set(), last = new Map(); // hazır tamponlar, çalan tek atımlar, ad -> son çalma zamanı

const now0 = () => performance.now();
const theBank = () => bank ??= createBank();
/** Bankadan iste; hazır olunca tamponu sakla. */
function need(key, kind, a, pri = 0) { const h = buffers.get(key); if (h) return h.p; const e = { raw: null, buf: null, p: null }; buffers.set(key, e); e.p = theBank().get(key, kind, a, pri).then(r => { if (r) { e.raw = r; if (ctx && buffers.get(key) === e) kind === 'song' ? prep(key) : buffer(key); } else buffers.delete(key); return e; }); return e.p; }
function buffer(key) { const e = buffers.get(key); if (!e || !ctx) return null; if (!e.buf && e.raw) { const c = e.raw.ch; e.buf = ctx.createBuffer(c.length, c[0].length, SR); c.forEach((d, i) => e.buf.copyToChannel ? e.buf.copyToChannel(d, i) : e.buf.getChannelData(i).set(d)); e.f = e.raw.f; e.lo = e.raw.lo; e.hi = e.raw.hi; e.raw = null; bank.drop(key); } return e.buf; }
/** Uzun müzik tamponu: ~8 sn'lik parçalar hâlinde, kareler arasında kopyalanır (takılma olmaz) */
function prep(key) { const e = buffers.get(key); if (!e || e.buf || !e.raw || !ctx) return Promise.resolve(e); return e.fill ??= new Promise(res => { const c = e.raw.ch, n = c[0].length, b = ctx.createBuffer(c.length, n, SR), Q = 1 << 18; let k = 0, i = 0; if (!b.copyToChannel) { buffer(key); return res(e); } const step = () => { b.copyToChannel(c[k].subarray(i, i + Q), k, i); if ((i += Q) >= n) { i = 0; k++; } if (k < c.length) return setTimeout(step, 6); e.buf = b; e.raw = null; bank.drop(key); res(e); }; setTimeout(step, 0); }); }
const forget = key => { buffers.delete(key); bank?.drop(key); };
const songKey = (n, x) => 'song:' + n + (x ? '+' : '');
const needSong = (n, pri = 5) => { if (TRACK_IDS.includes(n)) for (const o of TRACK_IDS) if (o !== n && music?.name !== o && game?.track.id !== o) { forget(songKey(o)); forget(songKey(o, 1)); } const p = need(songKey(n), 'song', { name: n }, pri); if (TRACK_IDS.includes(n)) need(songKey(n, 1), 'song', { name: n, extra: 1 }, pri - 1); return p; };

/** Yumuşak parametre: değişim küçükse otomasyon olayı üretmez */
function glide(p, v, tc = .035) { if (p._v != null && Math.abs(p._v - v) <= Math.abs(v) * .004 + 1e-5) return; p._v = v; p.setTargetAtTime(v, now(), tc); }
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
const panner = to => { if (!ctx.createStereoPanner) { const g = gain(1, to); return { node: g, pan: null }; } const p = ctx.createStereoPanner(); p.connect(to); return { node: p, pan: p.pan }; };

function build() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C || failed) return false;
  try { ctx = new C({ latencyHint: 'interactive' }); } catch { try { ctx = new C(); } catch { failed = true; return false; } }
  try {
    const comp = (t, k, r, a, rl, to) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = t; c.knee.value = k; c.ratio.value = r; c.attack.value = a; c.release.value = rl; c.connect(to); return c; };
    const out = gain(.82, ctx.destination), limit = comp(-4, 2, 20, .002, .09, out), glue = comp(-13, 10, 2.2, .015, .2, limit); B = { out, glue, master: gain(1, glue) };
    B.music = gain(0, B.master); B.lp = ctx.createBiquadFilter(); B.lp.type = 'lowpass'; B.lp.frequency.value = 15000; B.lp.connect(B.music); B.duck = gain(1, B.lp);
    B.sfxVol = gain(1, B.master); B.fx = gain(1, B.sfxVol); B.ui = gain(.8, B.sfxVol); B.drive = gain(0, B.sfxVol);
    // yankı: üretilmiş 1 sn'lik kısa kuyruk; yalnız reverb>0 pistlerde bağlanır
    B.conv = ctx.createConvolver(); setTimeout(() => {
      const n = Math.round(ctx.sampleRate * 1.05), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.65 - .5 * t); d[i] = l * Math.exp(-6.2 * t) * (i < 200 ? i / 200 : 1); } } B.conv.buffer = ir;
    }, 180); B.wet = gain(0, B.master); B.conv.connect(B.wet); B.send = gain(1); B.fx.connect(B.send); const dr = gain(.5, B.send); B.drive.connect(dr); B.sendOn = false;
  } catch (e) { console.warn('[ses]', e); failed = true; ctx = null; B = null; return false; }
  ctx.onstatechange = () => { if (ctx?.state === 'running') started(); }; applyVol(0); return true;
}
function applyVol(tc = .05) { if (!B) return; const m = clamp(vol.music, 0, 1) ** 1.4 * .88 * (paused ? .4 : 1), s = clamp(vol.sfx, 0, 1) ** 1.4 * 1.05; if (tc) { glide(B.music.gain, m, tc); glide(B.sfxVol.gain, s, tc); } else { B.music.gain.value = B.music.gain._v = m; B.sfxVol.gain.value = B.sfxVol.gain._v = s; } }
const running = () => !!ctx && ctx.state === 'running';
function started() { if (want) startMusic(want); if (race) race.start(); }

// ---------------------------------------------------------------- tek atımlar
const PRIO = { patla: 3, simsek: 3, darbe: 3, go: 3, count: 3, fanfare: 4, medal: 4, record: 4, podium: 4, bip: 3, kalkis: 3, finish: 4, lastlap: 4, lap: 3, tick: 0, pop: 0, cheer: 2 };
/** Efekt çal. g: seviye, rate: perde, pan: -1..1, gap: aynı ad için en kısa aralık */
function play(name, { g = 1, rate = 1, pan = 0, when = 0, gap = .04, to = null, key = 'fx:' + name, pri = PRIO[name] ?? 1 } = {}) {
  if (!running() || g < .02) return null; const t = now(), l = last.get(name); if (l != null && t + when - l < gap) return null; const buf = buffer(key); if (!buf) return null;
  if (live.size >= MAXV) { let w = null; for (const v of live) if (v.pri <= pri && (!w || v.pri < w.pri || v.pri === w.pri && v.t < w.t)) w = v; if (!w) return null; w.kill(); }
  last.set(name, t + when); const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; const a = ctx.createGain(); a.gain.value = g; s.connect(a); let e = a; if (pan && ctx.createStereoPanner) { e = ctx.createStereoPanner(); e.pan.value = clamp(pan, -1, 1); a.connect(e); } e.connect(to ?? B.fx);
  const v = { pri, t, end() { live.delete(v); s.onended = null; s.disconnect(); a.disconnect(); if (e !== a) e.disconnect(); }, kill() { live.delete(v); a.gain.setTargetAtTime(0, now(), .012); try { s.stop(now() + .07); } catch { v.end(); } } }; s.onended = v.end; s.start(t + when); live.add(v); return v;
}
/** Kartın konumuna göre seviye/yön (dinleyici: oyuncu). Uzaksa 0. */
const sp = { g: 1, pan: 0, d: 0 };
function where(p, isMe = false, ref = 13) { if (isMe || !game?.player || !p) { sp.g = 1; sp.pan = 0; sp.d = 0; return sp; } const me = game.player, dx = p.x - me.pos.x, dz = p.z - me.pos.z, h = me.heading, d = Math.hypot(dx, dz); sp.d = d; sp.g = d > 95 ? 0 : 1 / (1 + (d / ref) ** 2); sp.pan = clamp((dx * -Math.cos(h) + dz * Math.sin(h)) / (d + 4), -1, 1) * .8; return sp; }
/** Sık tekrarlanan sesler: üç çeşit arasında dolaşır, art arda geldikçe kısılır (en az %40) */
const tire = new Map(); let vary = 0;
const fatigue = (name, rec = 1.6, step = .82) => { const t = now(), f = tire.get(name) ?? { n: 0, t: -9 }; f.n = Math.max(0, f.n - (t - f.t) / rec * 2) + 1; f.t = t; tire.set(name, f); return Math.max(.4, Math.pow(step, f.n - 1)); };
const variant = n => n + ['', 2, 3][vary = (vary + 1 + (Math.random() * 2 | 0)) % 3];
const at = (kart, name, o = {}) => { const w = where(kart?.pos, kart?.isPlayer); return play(name, { gap: .06, ...o, g: (o.g ?? 1) * w.g * (kart?.isPlayer ? 1 : .8), pan: w.pan }); };
function say(kart, kind, g = .5, gap = 1.1) { const id = kart?.character?.id; if (!id) return; const w = where(kart.pos, kart.isPlayer, 9); play('ses' + kart.id, { key: `voice:${id}:${kind}`, g: g * w.g, pan: w.pan, gap, rate: .97 + Math.random() * .07, pri: 2 }); }
function duck(v = .5, hold = .35, back = .3) { if (!running()) return; const p = B.duck.gain, t = now(); p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .025); p.setTargetAtTime(1, t + hold, back); }

// ---------------------------------------------------------------- müzik
function startMusic(name) {
  want = name; needSong(name); if (!running()) return; if (music?.name === name && !music.off) return; const e0 = buffers.get(songKey(name)), buf = e0?.buf; if (!buf) { e0?.p.then(() => prep(songKey(name))).then(() => { if (want === name && e0.buf && running()) startMusic(name); }); return; }
  endMusic(.35); const t = now() + .02, g = gain(name === 'menu' ? 0 : 1, B.duck), s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g); s.start(t); if (name === 'menu') g.gain.setTargetAtTime(1, t, .25); music = { name, g, s, x: null, xg: null, off: false }; extra(music, t);
}
/** Son tur katmanı: baştan eşzamanlı ama sessiz çalar, böylece vuruş hizası hep doğrudur */
function extra(m, t0) { const b = buffer(songKey(m.name, 1)); if (!b) { const e = buffers.get(songKey(m.name, 1)); e?.p.then(() => { if (music === m && !m.x && !m.off && running() && (e.raw || e.buf)) { extraLate(m, t0); } }); return; } m.xg = gain(0, m.g); m.x = ctx.createBufferSource(); m.x.buffer = b; m.x.loop = true; m.x.connect(m.xg); m.x.start(t0); }
function extraLate(m, t0) { if (m.fast) return; const b = buffer(songKey(m.name, 1)); m.xg = gain(0, m.g); m.x = ctx.createBufferSource(); m.x.buffer = b; m.x.loop = true; m.x.connect(m.xg); const t = now() + .03; m.x.start(t, (t - t0) % b.duration); }
function endMusic(fade = .3) { const m = music; if (!m) return; music = null; m.off = true; const t = now(); m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, fade / 3); const end = t + fade * 1.6 + .05; m.s.onended = () => { m.s.disconnect(); m.x?.disconnect(); m.xg?.disconnect(); m.g.disconnect(); }; m.s.stop(end); m.x?.stop(end); }
function finalLap() { const m = music; if (!m || m.fast || m.name === 'menu') return; m.fast = true; const t = now() + 1.15; for (const s of [m.s, m.x]) if (s) { s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(1.06, t + .5); } m.xg?.gain.setTargetAtTime(.85, t + .2, .25); }

// ---------------------------------------------------------------- motor
const GEAR = [0, .26, .5, .76, 1.02];
const engState = () => ({ rpm: .08, gear: 1, cut: 0, blip: 0, load: 0, wob: Math.random() * 9 });
/** Sahte 4 vites: hızdan devir, yük ve vites kesintisi üretir */
function engine(st, k, dt, count) {
  const r = Math.abs(k.speed) / TOP; let shift = 0; if (r > GEAR[st.gear] && st.gear < 4) { st.gear++; shift = 1; } else if (st.gear > 1 && r < GEAR[st.gear - 1] - .07) { st.gear--; shift = -1; }
  if (shift > 0) st.cut = .1; st.cut = Math.max(0, st.cut - dt); st.blip = Math.max(0, st.blip - dt * 2.4); st.wob += dt; const lo = GEAR[st.gear - 1], hi = GEAR[st.gear], u = (r - lo) / (hi - lo); let rpm = st.gear === 1 ? lerp(.1, .86, clamp(u, 0, 1)) : lerp(.5, .9, clamp(u, 0, 1)); if (r > 1) rpm = .9 + (r - 1) * .32;
  if (count) rpm = .1 + .62 * Math.sin(Math.min(1, st.blip) * Math.PI * .5) * st.blip; if (!k.grounded) rpm += .14; if (k.drifting) rpm += .05 + .02 * Math.sin(st.wob * 23); if (k.stun > 0) rpm *= .55; if (k.boostTime > 0 || k.nitroOn) rpm += .05; rpm += Math.sin(st.wob * 7.3) * .004 + Math.sin(st.wob * 1.9) * .009;
  st.rpm = damp(st.rpm, clamp(rpm, .05, 1.22), shift < 0 ? 10 : st.cut > 0 ? 26 : 15, dt); const gas = count ? st.blip : k.stun > 0 ? 0 : k.input?.brake > 0 ? .05 : k.input?.throttle > 0 || k.boostTime > 0 ? 1 : .15; st.load = damp(st.load, st.cut > 0 ? .1 : gas, 12, dt); return shift;
}
function loopSrc(key, to, rate = 1) { const b = buffer(key); if (!b) return null; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(now(), Math.random() * b.duration); return s; }
let shaperCurve = null;
function createRace(g) {
  const ids = [...new Set(g.karts.map(k => k.character.id))], me = g.player, env = g.track.def?.env ?? {}, id = me.character.id, nodes = [], srcs = []; let on = false, dead = false, eng = null, amb = null, rivals = [], pick = 0, rollT = 0, warnT = 0; const st = engState(), trim = { golyat: .72, nine: .78, zipir: .86, ferit: .84, marti: .92 }[id] ?? 1; st.rest = 0;
  for (const L of [0, 1, 2]) need(`eng:${id}:${L}`, 'eng', { id, L }, 9); for (const s of ['joy', 'hurt', 'pass']) need(`voice:${id}:${s}`, 'voice', { id, say: s }, 7); for (const n of LOOPS) need('loop:' + n, 'loop', { name: n }, 7); FX.forEach(n => need('fx:' + n, 'fx', { name: n }, 8));
  for (const c of ids) if (c !== id) { need(`eng:${c}:1`, 'eng', { id: c, L: 1 }, 6); for (const s of ['hurt', 'joy']) need(`voice:${c}:${s}`, 'voice', { id: c, say: s }, 3); }
  const keep = n => { nodes.push(n); return n; };
  function start() { if (dead || !running()) return; if (!on) { on = true; B.drive.gain.cancelScheduledValues(now()); B.drive.gain._v = null; glide(B.drive.gain, paused ? 0 : 1, .1); const w = clamp(env.reverb ?? .1, 0, 1); if (w > .02 !== B.sendOn) { B.sendOn = !B.sendOn; B.sendOn ? B.send.connect(B.conv) : B.send.disconnect(); } glide(B.wet.gain, w * .75, .1); } }
  /** Kaynaklar hazır oldukça kurulur (hazır değilse sonraki karede yeniden denenir) */
  function ensure() {
    if (!eng && [0, 1, 2].every(L => buffers.get(`eng:${id}:${L}`) && buffer(`eng:${id}:${L}`))) {
      const lp = keep(ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.Q.value = .6; const g = keep(gain(0, B.drive)); lp.connect(g); const sh = keep(ctx.createWaveShaper()); if (!shaperCurve) { shaperCurve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; shaperCurve[i] = Math.tanh(x * 2.4 + .12) - Math.tanh(.12); } } sh.curve = shaperCurve; sh.connect(lp); const pre = keep(gain(.5, sh));
      eng = { lp, g, pre, L: [0, 1, 2].map(L => { const a = keep(gain(0, pre)), e = buffers.get(`eng:${id}:${L}`), s = loopSrc(`eng:${id}:${L}`, a); srcs.push(s); return { a, s, f: e.f }; }), lo: buffers.get(`eng:${id}:0`).lo, hi: buffers.get(`eng:${id}:0`).hi };
    }
    if (!amb && LOOPS.every(n => buffer('loop:' + n))) { amb = {}; for (const n of LOOPS) { const a = keep(gain(0, B.drive)); const s = loopSrc('loop:' + n, a); srcs.push(s); amb[n] = { a, s }; } }
  }
  function slot(k) { const c = k.character.id, key = `eng:${c}:1`, b = buffers.get(key) && buffer(key); if (!b) return null; const p = panner(B.drive), a = gain(0, p.node), s = loopSrc(key, a), e = buffers.get(key); return { k, p, a, s, e, st: engState(), d: 40, free() { glide(a.gain, 0, .05); s.onended = () => { s.disconnect(); a.disconnect(); p.node.disconnect(); }; s.stop(now() + .3); } }; }
  return {
    start, st, get eng() { return eng; },
    update(dt) {
      if (!running()) return; if (!on) start(); ensure(); const count = g.phase === 'countdown', fin = g.phase === 'finished', v = Math.max(0, me.speed), r = v / TOP;
      if (eng) {
        const shift = engine(st, me, dt, count); if (shift > 0 && r < 1.03 && !count) play('pop', { g: .2 + .12 * Math.random(), rate: .9 + Math.random() * .3, gap: .3 }); const f = eng.lo * Math.pow(eng.hi / eng.lo, st.rpm), pos = clamp((st.rpm - .12) / .4, 0, 2); for (let i = 0; i < 3; i++) { const L = eng.L[i], w = Math.max(0, 1 - Math.abs(pos - i)); glide(L.a.gain, Math.sin(w * Math.PI / 2), .03); glide(L.s.playbackRate, f / L.f, .025); }
        glide(eng.pre.gain, .32 + .62 * st.load, .04); glide(eng.lp.frequency, 700 + 1500 * st.rpm + 2900 * st.load, .05); st.rest = shift || st.load < .6 || me.boostTime > 0 || me.nitroOn || me.drifting ? damp(st.rest, 0, 5, dt) : damp(st.rest, 1, .7, dt); // sabit hızda motor geri çekilir, müzik öne çıkar
        glide(eng.g.gain, (.085 + .06 * st.load) * (1 - .38 * st.rest) * trim * (fin ? .5 : 1), .05);
      }
      if (amb) {
        const A = amb, air = !me.grounded, dr = me.drifting && !air ? 1 : 0, surf = env.surface ?? 'asfalt', off = me.offroad && v > 2, w = clamp((r - .35) / 1.1, 0, 1); glide(A.wind.a.gain, w * w * .32 + (air ? .05 : 0) + .012 * Math.min(1, r), .1); glide(A.wind.s.playbackRate, .7 + .75 * r, .1);
        const lev = me.driftLevel ?? 0, hard = surf === 'asfalt' ? 1 : surf === 'toprak' ? .55 : .35, stunSkid = me.stun > 0 && v > 5 ? .6 : 0; glide(A.skid.a.gain, (dr * (.085 + .012 * lev) + stunSkid * .09) * hard, .05); glide(A.skid.s.playbackRate, .84 + lev * .125 + Math.abs(me.slipAngle ?? 0) * .22 + .1 * Math.min(r, 1.3), .07);
        glide(A.toprak.a.gain, off ? .26 * Math.min(1, .3 + r) : surf === 'toprak' && !air ? .035 * r : 0, .05); glide(A.toprak.s.playbackRate, .7 + .55 * r, .06); glide(A.kum.a.gain, air ? 0 : (surf === 'kar' ? .05 * r : surf === 'toprak' ? .022 * r : 0) + dr * (surf === 'asfalt' ? .025 : .1) + (off ? .06 * r : 0), .05); glide(A.kum.s.playbackRate, surf === 'kar' ? .72 + .2 * r : .8 + .4 * r, .08);
        glide(A.nitro.a.gain, me.nitroOn ? .16 : me.boostTime > 0 ? .05 : 0, me.nitroOn ? .03 : .09); glide(A.nitro.s.playbackRate, me.nitroOn ? 1.05 + .12 * Math.min(r, 1.6) : .9, .1);
        const L = g.track.length, s = me.loc?.s ?? 0, d = Math.min(s, L - s); glide(A.crowd.a.gain, (fin ? .3 : count ? .2 : .2 * Math.max(0, 1 - d / 110) ** 2), .25);
      }
      // rakipler: en yakın 3, seçim 0,35 sn'de bir
      if ((pick -= dt) <= 0) { pick = .35; const near = g.karts.filter(k => k !== me).map(k => ({ k, d: where(k.pos).d - (rivals.some(x => x.k === k) ? 5 : 0) })).filter(x => x.d < 60).sort((a, b) => a.d - b.d).slice(0, 3).map(x => x.k); rivals = rivals.filter(x => near.includes(x.k) || (x.free(), false)); for (const k of near) if (!rivals.some(x => x.k === k)) { const x = slot(k); if (x) { x.d = where(k.pos).d; rivals.push(x); } } }
      for (const x of rivals) { const k = x.k; engine(x.st, k, dt, count); const w = where(k.pos, false, 9), vr = clamp((w.d - x.d) / Math.max(dt, .008), -45, 45); x.vr = damp(x.vr ?? 0, vr, 8, dt); x.d = w.d; const dop = 1 / (1 + x.vr / 190), f = x.e.lo * Math.pow(x.e.hi / x.e.lo, x.st.rpm); glide(x.s.playbackRate, clamp(f / x.e.f * dop, .3, 3), .04); glide(x.a.gain, w.g * .13 * (count ? .5 : 1) * (.55 + .45 * x.st.load), .06); if (x.p.pan) glide(x.p.pan, w.pan, .06); }
      // yaklaşan fişek uyarısı: yaklaştıkça sıklaşır ve incelir, geldiği yandan duyulur
      const wn = fin ? 0 : me.warn ?? 0; if (wn > .05) { if ((warnT -= dt) <= 0) { warnT = lerp(.46, .1, wn); let x = 0; const rs = g.items?.rockets; if (rs) for (let i = 0; i < rs.length; i++) if (rs[i].live && rs[i].target === me) { x = rs[i].lat - me.loc.lat; break; } play('bip', { g: .4 + .35 * wn, rate: 1 + .3 * wn, pan: clamp(x / 4, -1, 1) * .8, gap: .05 }); } } else warnT = 0;
      // güç kurası tıkırtısı: sona doğru yavaşlar ve incelir
      if (me.itemRoll > 0) { if ((rollT -= dt) <= 0) { rollT = lerp(.17, .06, clamp(me.itemRoll / 1.1, 0, 1)); play('tick', { g: .55, rate: 1.35 - .4 * clamp(me.itemRoll / 1.5, 0, 1) + (Math.random() - .5) * .08, gap: .03 }); } } else rollT = 0;
    },
    stop() { dead = true; if (!ctx) return; for (const x of rivals) x.free(); rivals = []; glide(B.drive.gain, 0, .06); const t = now() + .35, n = nodes; if (!srcs.length) n.forEach(x => x.disconnect()); srcs.forEach((s, i) => { s.onended = () => { s.disconnect(); if (i === srcs.length - 1) n.forEach(x => x.disconnect()); }; s.stop(t); }); },
  };
}

// ---------------------------------------------------------------- oyun olayları
const mine = k => !!k?.isPlayer; let orbN = 0, orbT = -9, posT = -9, cheerT = -9, nitroT = -9;
const E = {
  countdown({ n }) { if (n > 0) { play('count', { g: .6, gap: .3 }); if (race) race.st.blip = 1; } else { play('go', { g: .72, gap: .3 }); play('cheer', { g: .45, gap: 1 }); } },
  go() { if (game) { startMusic(game.track.id); if (race) race.st.blip = 0; } },
  lap({ kart, lap }) { if (!mine(kart)) return; if (lap >= (game?.laps ?? 3) - 1) { duck(.3, 1.2, .3); play('lastlap', { g: .9, gap: 1 }); finalLap(); } else { duck(.6, .5); play('lap', { g: .75, gap: 1 }); } },
  finish({ kart, place }) { if (!mine(kart)) { at(kart, 'cheer', { g: .3, gap: 2 }); return; } want = null; endMusic(.5); const win = place <= 3 || game?.mode === 'time'; play(win ? 'fanfare' : 'finish', { g: .72, gap: 1 }); play('cheer', { g: win ? .8 : .4, when: .15, gap: 1 }); if (win) say(kart, 'joy', .75, 0); needSong('result', 9); fanfareEnd = now0() + (win ? 3200 : 1900); clearTimeout(resultTimer); resultTimer = setTimeout(() => { if (game && !music) startMusic('result'); }, win ? 3300 : 2000); },
  position({ from, to }) { if (!running() || !game || game.time < 4) return; const t = now(); if (t - posT < .7) return; posT = t; if (to < from) { play('posup', { g: .5 }); if (t - cheerT > 5) { cheerT = t; say(game.player, to === 1 ? 'joy' : 'pass', .5); } } else play('posdown', { g: .4 }); },
  'drift:level'({ kart, level }) { if (mine(kart)) play('drift' + clamp(level, 1, 3), { g: .7 }); },
  boost({ kart, source }) { if (source === 'item' || source === 'start') return; at(kart, 'boost', { g: { pad: .62, drift: .6, slip: .5, land: .3, trick: .35 }[source] ?? .6, rate: { pad: 1, drift: 1.06, slip: 1.18, land: 1.3 }[source] ?? 1, gap: .15 }); },
  'nitro:start'({ kart }) { if (mine(kart)) { const t = running() ? now() : 0; if (t - nitroT > .4) duck(.7, .25, .25); nitroT = t; } at(kart, 'nitroOn', { g: mine(kart) ? .8 : .5, gap: .25 }); },
  'nitro:stop'({ kart }) { if (mine(kart)) play('nitroOff', { g: .5, gap: .2 }); },
  wall({ kart, impact = 5 }) { if (!running()) return; const me = mine(kart), g = clamp(impact / 15, .2, .85) * (me ? fatigue('wall') : .7); if (where(kart.pos, me).g < .1) return; at(kart, variant('wall'), { g, rate: 1.12 - g * .2 + Math.random() * .12, gap: .12 }); if (me && impact > 11) say(kart, 'hurt', .4, 4); },
  bump({ kart, other, impact = 4 }) { if (!running()) return; const me = mine(kart) || mine(other); if (!me && where(kart.pos).g < .15) return; at(me ? game?.player : kart, variant('bump'), { g: clamp(impact / 11, .18, .75) * (me ? fatigue('bump') : .6), rate: .9 + Math.random() * .24, gap: .12 }); if (me && impact > 6) say(mine(kart) ? other : kart, 'hurt', .3, 4); },
  jump({ kart }) { at(kart, 'jump', { g: .6, gap: .3 }); if (mine(kart)) say(kart, 'joy', .4, 3); },
  land({ kart, impact = 5, air = 0 }) { if (air > .12) at(kart, 'land', { g: clamp(impact / 13, .2, .95), rate: .95 + Math.random() * .12, gap: .15 }); },
  hit({ kart, kind }) { if (mine(kart)) duck(.4, .4, .3); if (kind === 'yag') return say(kart, 'hurt', mine(kart) ? .6 : .4, .6); at(kart, { simsek: 'carp' }[kind] ?? 'darbe', { g: .9, gap: .1 }); say(kart, 'hurt', mine(kart) ? .7 : .5, .6); },
  'shield:block'({ kart }) { at(kart, 'blok', { g: .9 }); },
  'item:box'({ kart }) { at(kart, 'capsule', { g: mine(kart) ? .8 : .45 }); },
  'item:get'({ kart }) { if (mine(kart)) play('itemGet', { g: .75 }); },
  'item:use'({ kart, item }) { const n = { turbo: 'turbo', fuze: 'fuze', kalkan: 'kalkan', yag: 'yag', miknatis: 'miknatis', simsek: 'fisek' }[item]; if (n) at(kart, n, { g: mine(kart) ? .85 : .6 }); if (mine(kart) && item !== 'kalkan') say(kart, 'pass', .4, 1.5); },
  orb({ kart }) { if (!mine(kart) || !running()) return; const t = now(); orbN = t - orbT < 1.1 ? orbN < 11 ? orbN + 1 : 10 : 0; orbT = t; const S = [0, 2, 4, 7, 9], k = orbN > 9 ? 9 - (orbN & 1) : orbN, n = S[k % 5] + 12 * Math.floor(k / 5); play('orb', { g: .42 * fatigue('orb', 2.2, .93), rate: Math.pow(2, (n - 5 + (Math.random() - .5) * .12) / 12), pan: (orbN & 1 ? .18 : -.18), gap: .035 }); },
  explode({ pos }) { const w = where(pos, false, 18); if (w.g > .3) duck(.45, .4, .3); play('patla', { g: Math.min(1, w.g * 1.2), pan: w.pan, gap: .08 }); },
  'oil:place'({ pos }) { const w = where(pos); play('yag', { g: .3 * w.g, pan: w.pan, gap: .3 }); },
  lightning() { duck(.3, 1, .45); play('simsek', { g: 1, gap: .3 }); },
  'oil:hit'({ kart }) { at(kart, 'kay', { g: .85, rate: .96 + Math.random() * .08, gap: .15 }); },
  trick({ kart }) { at(kart, 'takla', { g: mine(kart) ? .8 : .35, rate: .95 + Math.random() * .1, gap: .2 }); },
  'trick:land'({ kart }) { at(kart, 'taklaIn', { g: mine(kart) ? .8 : .35, gap: .2 }); if (mine(kart)) say(kart, 'joy', .45, 5); },
  'start:boost'({ kart }) { at(kart, 'kalkis', { g: mine(kart) ? .65 : .35, gap: .2 }); if (mine(kart)) say(kart, 'joy', .5, 2); },
};
for (const k in E) bus.on(k, d => { if (game && ctx && B) E[k](d); });

// ---------------------------------------------------------------- dışa açık arayüz (imzalar sabit)
export const audio = {
  /** İlk dokunuşta çağrılır (kendi dinleyicileri de var); tekrar çağırmak zararsız */
  unlock() { try { if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* eski Safari */ } if (!build()) return; const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } if (ctx.state !== 'running' && !document.hidden) ctx.resume?.()?.catch?.(() => {}); else started(); } catch (e) { console.warn('[ses]', e); } },
  setVolumes({ music: m, sfx: s } = {}) { if (m != null) vol.music = +m; if (s != null) vol.sfx = +s; applyVol(); },
  /** 'menu' | pist kimliği | 'result'. Kilit açılmadıysa istek saklanır. */
  playMusic(name) { name = ALIAS[name] ?? name; if (name !== 'menu' && name !== 'result' && !TRACK_IDS.includes(name)) return; clearTimeout(menuTimer); if (TRACK_IDS.includes(name) && (!game || game.phase === 'countdown')) { needSong(name); if (!game) startMusic(name); return; } if (name === 'result' && now0() < fanfareEnd) return; clearTimeout(resultTimer); startMusic(name); }, // bitiş fanfarı sürerken sonuç müziği üstüne binmez, zamanlayıcı başlatır
  stopMusic() { want = null; clearTimeout(resultTimer); if (ctx) endMusic(.4); },
  /** move | select | back | error | type (ya da bankadaki herhangi bir efekt adı) */
  ui(name) { name = ALIAS[name] ?? name; if (!UI.includes(name) && !FX.includes(name)) return; const big = { medal: 1, record: 1.9, podium: 3 }[name], wait = fanfareEnd - now0(); if (big && wait > 0) { const g = game; setTimeout(() => game === g && audio.ui(name), wait + 60); return; } const t = performance.now(), go = () => { if (!B || !running() || performance.now() - t > (big ? 1500 : 250)) return; if (big) duck(.35, big, .5); play(name, { to: B.ui, g: big ? .9 : 1, gap: name === 'type' ? .025 : .05, rate: name === 'type' ? .94 + Math.random() * .12 : 1, pri: 3 }); if (name === 'podium' || name === 'record') play('cheer', { to: B.ui, g: .45, when: .3, gap: 1 }); }; const p = need('fx:' + name, 'fx', { name }, 10); if (buffers.get('fx:' + name)?.buf) go(); else p.then(go); },
  /** İsteğe bağlı: pist seçilince çağrılırsa müzik geri sayım bitmeden kesin hazır olur */
  preload(trackId) { if (TRACK_IDS.includes(trackId)) needSong(trackId, 6); },
  raceStart(g) { if (race) this.raceStop(); forget(songKey('result')); clearTimeout(menuTimer); clearTimeout(resultTimer); game = g; paused = false; want = null; orbT = posT = cheerT = nitroT = -9; if (ctx) { endMusic(.5); glide(B.fx.gain, 1, .03); glide(B.lp.frequency, 15000, .05); applyVol(); } race = createRace(g); needSong(g.track.id, 8); need('fx:count', 'fx', { name: 'count' }, 10); need('fx:go', 'fx', { name: 'go' }, 10); if (ctx) race.start(); },
  update(dt, g) { if (!ctx || !race || g !== game) return; if (dt > .1) dt = .1; race.update(dt); },
  raceStop() { if (!race) return; race.stop(); fanfareEnd = 0; race = null; game = null; clearTimeout(resultTimer); want = null; paused = false; if (ctx) { endMusic(.4); for (const v of [...live]) v.kill(); applyVol(); glide(B.fx.gain, 1, .05); glide(B.lp.frequency, 15000, .05); } for (const k of [...buffers.keys()]) if (/^(eng|voice):/.test(k)) forget(k); clearTimeout(menuTimer); menuTimer = setTimeout(() => { if (!game && !want) { startMusic('menu'); } }, 350); },
  setPaused(p) { p = !!p; if (paused === p) return; paused = p; if (!ctx) return; applyVol(.08); glide(B.lp.frequency, p ? 650 : 15000, .07); if (race) { glide(B.drive.gain, p ? 0 : 1, .05); glide(B.fx.gain, p ? 0 : 1, .03); } else glide(B.fx.gain, 1, .03); },
  /** Tanı: test ve hata ayıklama için */
  debug() { return { state: ctx?.state ?? 'yok', rate: ctx?.sampleRate, music: music?.name ?? null, want, live: live.size, buffers: buffers.size, bank: bank?.stats, gain: B && { music: B.music.gain.value, drive: B.drive.gain.value }, reduction: B?.glue.reduction, node: B?.out, ctx, race }; },
};

// Kendi kendine kilit açma + kesintiden dönüş (iPhone 'interrupted', arka plan)
if (typeof window !== 'undefined') {
  const kick = () => { if (!ctx || ctx.state !== 'running') audio.unlock(); }; for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, kick, { capture: true, passive: true });
  const hide = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, show = () => { if (ctx && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => document.hidden ? hide() : show()); addEventListener('pagehide', hide); addEventListener('pageshow', show); addEventListener('focus', show);
  // menü sesleri ve menü müziği açılıştan hemen sonra, arka planda hazırlanır
  setTimeout(() => { UI.forEach(n => need('fx:' + n, 'fx', { name: n }, 10)); if (!game) { needSong('menu', 1); if (!want) want = 'menu'; } }, 400);
}
