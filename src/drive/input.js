// Girdi katmanı: klavye (geliştirme) + dokunmatik tuşlar + telefonu eğme + oyun kolu. kart.input nesnesini doldurur.
// read() her fizik adımında bir kez çağrılır; yumuşatmalar STEP'e göredir.
import { clamp } from '../core/util.js';
import { STEP } from '../core/config.js';
import { bus } from '../core/bus.js';
const G = globalThis, DEG = 180 / Math.PI, now = () => performance.now();
const keys = new Set(), key = c => keys.has(c);
if (typeof G.addEventListener === 'function') {
  G.addEventListener('keydown', e => { keys.add(e.code); if (/Arrow|Space/.test(e.code) && e.target === document.body) e.preventDefault(); }); G.addEventListener('keyup', e => keys.delete(e.code)); G.addEventListener('blur', () => { keys.clear(); controls.release(); });
  G.document?.addEventListener?.('visibilitychange', () => { if (G.document.hidden) { keys.clear(); controls.release(); } });
  G.addEventListener('gamepadconnected', () => { pad.on = true; }); G.addEventListener('gamepaddisconnected', () => { pad.on = false; });
}

// ---------- Oyun kolu (standart düzen)
const pad = { on: false, steer: 0, drift: false, nitro: false, brake: false, item: false, start: false };
function readPad() {
  pad.steer = 0; pad.drift = pad.nitro = pad.brake = pad.item = false; if (!pad.on) return;
  for (const g of G.navigator?.getGamepads?.() ?? []) { if (!g?.connected) continue; const b = i => (g.buttons[i]?.value ?? 0) > 0.3, x = g.axes[0] ?? 0, a = Math.abs(x);
    pad.steer = b(14) ? -1 : b(15) ? 1 : a < 0.14 ? 0 : Math.sign(x) * Math.pow((a - 0.14) / 0.86, 1.25); pad.drift = b(5) || b(0); pad.nitro = b(7) || b(1); pad.brake = b(6); pad.item = b(2) || b(3) || b(4); return; }
}

// ---------- Eğme
// Yerçekiminin tersini (cihaz ekseninde "yukarı") bulup ekranın sağ eksenine izdüşürüyoruz: açı = -asin(yukarı·sağ).
// Bu değer telefonun ne kadar yatık/dik tutulduğundan etkilenmez, yalnız direksiyon gibi çevirmeyi ölçer.
/** Tek avro süzgeci: dururken titremez, hızlı harekette gecikmesi azalır */
class Euro { constructor(min, beta) { this.min = min; this.beta = beta; this.x = null; this.dx = 0; }
  push(x, dt) { if (this.x === null || dt > 0.5) { this.x = x; this.dx = 0; return x; } const a = f => 1 - Math.exp(-2 * Math.PI * f * dt); this.dx += ((x - this.x) / dt - this.dx) * a(1.5); this.x += (x - this.x) * a(this.min + this.beta * Math.abs(this.dx)); return this.x; } }
const tilt = { on: false, status: 'idle', angle: 0, raw: 0, neutral: 0, last: -1e9, motionAt: -1e9, sign: 0, ref: null, f: new Euro(2.6, 0.09), waiters: [] };

/** Ekran içeriğinin cihaza göre saat yönünün tersine açısı (0/90/180/270). Dik kilitli ekranda #app CSS ile 90° döner. */
function screenAngle() { const w = G.orientation, s = G.screen?.orientation?.angle; let a = typeof w === 'number' ? w : typeof s === 'number' ? s : 0; if (G.innerHeight > G.innerWidth) a += 90; return ((a % 360) + 360) % 360; }
function feed(ux, uy, uz) { // cihaz ekseninde yukarı yönü (birim olması gerekmez)
  const l = Math.hypot(ux, uy, uz); if (!(l > 1e-6)) return; const a = screenAngle() / DEG, right = (ux * Math.cos(a) - uy * Math.sin(a)) / l, t = now(), dt = (t - tilt.last) / 1000;
  tilt.raw = -Math.asin(clamp(right, -1, 1)) * DEG; if (dt > 0.001) { tilt.angle = tilt.f.push(tilt.raw, dt); tilt.last = t; } if (tilt.pendingCal) { tilt.pendingCal = false; tilt.neutral = clamp(tilt.angle, -40, 40); }
  if (tilt.waiters.length) { for (const w of tilt.waiters) w(); tilt.waiters.length = 0; }
}
const isApple = () => /iP(hone|ad|od)/.test(G.navigator?.userAgent ?? '') || (/Mac/.test(G.navigator?.platform ?? '') && (G.navigator?.maxTouchPoints ?? 0) > 1);
function onOrient(e) { if (e.beta == null || e.gamma == null) return; const b = e.beta / DEG, g = e.gamma / DEG; const r = tilt.ref ??= { x: 0, y: 0, z: 0 }; r.x = -Math.cos(b) * Math.sin(g); r.y = Math.sin(b); r.z = Math.cos(b) * Math.cos(g); r.t = now(); if (now() - tilt.motionAt > 300) feed(r.x, r.y, r.z); }
function onMotion(e) { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; let { x, y, z } = a; const l = e.acceleration; if (l && l.x != null) { x -= l.x; y -= l.y; z -= l.z; } // sarsıntıyı ayıkla
  // iOS ile Android'in işareti terstir: varsa yönelim verisiyle ölçerek, yoksa cihaza bakarak bul
  if (tilt.ref && now() - tilt.ref.t < 100) { const d = x * tilt.ref.x + y * tilt.ref.y + z * tilt.ref.z; if (Math.abs(d) > 4) tilt.sign = Math.sign(d); } const s = tilt.sign || (isApple() ? -1 : 1);
  tilt.motionAt = now(); feed(x * s, y * s, z * s); }
function listen() { if (tilt.on) return; tilt.on = true; G.addEventListener('deviceorientation', onOrient); G.addEventListener('devicemotion', onMotion); }
function unlisten() { if (!tilt.on) return; tilt.on = false; tilt.ref = null; tilt.sign = 0; tilt.last = tilt.motionAt = -1e9; G.removeEventListener('deviceorientation', onOrient); G.removeEventListener('devicemotion', onMotion); }

let ramp = 0; // tuşla direksiyonun yumuşatılmış hali
/** Aç/kapa tuşu -> yumuşak direksiyon: dokununca hemen hissedilir, ~0,14 sn'de tam kırar, bırakınca ~0,1 sn'de toplar */
function rampTo(target) { const a = Math.abs(target);
  if (a > 0.02 && a < 0.98) ramp += (target - ramp) * (1 - Math.exp(-22 * STEP)); // analog değer: doğrudan izle
  else if (a < 0.02) ramp -= clamp(ramp, -10 * STEP, 10 * STEP);
  else { if (ramp * target < 0) ramp *= 0.55; if (ramp * target < 0.24) ramp = 0.24 * target; ramp += clamp(target - ramp, -5.5 * STEP, 5.5 * STEP); }
  return ramp; }

export const controls = {
  mode: 'buttons', // 'buttons' | 'tilt'
  touch: { steer: 0, drift: false, nitro: false, brake: false, item: false }, // arayüz doldurur
  sensitivity: 1, // eğme hassasiyeti 0.5..2 (1: 25° = tam direksiyon)
  invert: false, // eğme yönünü ters çevir
  assist: 0.6, // 0..1 görünmez sürüş yardımı
  deadZone: 1.5, // derece
  autoCalibrate: true, // her yarışta geri sayım "1"de o anki tutuş düz sayılır
  reducedMotion: !!G.matchMedia?.('(prefers-reduced-motion: reduce)').matches, // kamera sarsıntısı/sinematik azaltma
  /** 'idle'|'asking'|'ok'|'denied' (izin yok)|'gesture' (dokunuşla çağrılmalı)|'insecure' (HTTPS yok)|'unsupported'|'silent' (izin var, veri gelmiyor) */
  get tiltStatus() { return tilt.status; },
  /** Nitro tuşunun ham hali (geri sayımda oyun input.nitro'yu kapatır, input.nitroRaw kapanmaz) */
  nitroRaw: false,
  /** Nötrden sapma, derece (+ sağ). Ayar ekranında gösterge için */
  get tiltAngle() { return (this.invert ? -1 : 1) * (tilt.angle - tilt.neutral); },
  /** Eğme verisi şu an canlı mı */
  get tiltLive() { return now() - tilt.last < 600; },
  /** MUTLAKA kullanıcı dokunuşu (click/touchend) içinde, başka await'ten önce çağır. true: veri geliyor. Neden olmadıysa tiltStatus'ta. */
  async requestTilt() {
    const O = G.DeviceOrientationEvent, M = G.DeviceMotionEvent; if (G.isSecureContext === false) { tilt.status = 'insecure'; return false; } if (!O && !M) { tilt.status = 'unsupported'; return false; }
    if (tilt.on && this.tiltLive) { tilt.status = 'ok'; return true; } tilt.status = 'asking';
    try { // iki istek de aynı dokunuşta, beklemeden başlatılmalı
      const asks = [O, M].filter(c => typeof c?.requestPermission === 'function').map(c => c.requestPermission()); if (asks.length) { const r = await Promise.allSettled(asks); if (!r.some(x => x.value === 'granted')) { const threw = r.some(x => x.status === 'rejected'), refused = r.some(x => x.value === 'denied'); tilt.status = threw && !refused ? 'gesture' : 'denied'; return false; } }
    } catch { tilt.status = 'gesture'; return false; }
    tilt.last = -1e9; tilt.f.x = null; tilt.pendingCal = true; listen();
    const ok = await new Promise(r => { const t = setTimeout(() => r(false), 1500); tilt.waiters.push(() => { clearTimeout(t); r(true); }); }); tilt.status = ok ? 'ok' : 'silent'; if (!ok) { tilt.waiters.length = 0; unlisten(); } return ok; },
  /** Şu anki tutuşu düz gidiş say */
  calibrate() { if (this.tiltLive) { tilt.neutral = clamp(tilt.angle, -40, 40); return true; } tilt.pendingCal = true; return false; },
  stopTilt() { unlisten(); if (tilt.status === 'ok') tilt.status = 'idle'; },
  /** Bütün dokunuşları bırak (duraklatma, sekme değişimi) */
  release() { const t = this.touch; t.steer = 0; t.drift = t.nitro = t.brake = t.item = false; ramp = 0; },
  /** Eğmeden direksiyon -1..1 */
  tiltSteer() { if (!this.tiltLive) return 0; const a = this.tiltAngle, m = Math.max(0, Math.abs(a) - this.deadZone) / (25 / clamp(this.sensitivity || 1, 0.4, 2.5) - this.deadZone); return Math.sign(a) * Math.pow(Math.min(1, m), 1.15); },
  read(out) {
    readPad(); const t = this.touch, kb = (key('ArrowRight') || key('KeyD') ? 1 : 0) - (key('ArrowLeft') || key('KeyA') ? 1 : 0), btn = kb || clamp(+t.steer || 0, -1, 1);
    let st = rampTo(btn); if (!btn && pad.steer) st = ramp = pad.steer; else if (this.mode === 'tilt' && !btn && Math.abs(ramp) < 0.02) st = this.tiltSteer();
    out.steer = clamp(st, -1, 1); out.brake = key('ArrowDown') || key('KeyS') || t.brake || pad.brake ? 1 : 0; out.throttle = out.brake ? 0 : 1; out.drift = key('Space') || t.drift || pad.drift; out.nitro = key('ShiftLeft') || key('KeyN') || t.nitro || pad.nitro; out.nitroRaw = this.nitroRaw = !!out.nitro; out.item = key('KeyE') || key('Enter') || t.item || pad.item; out.assist = this.assist; return out; },
};
bus.on('countdown', e => { if (e.n === 1 && controls.mode === 'tilt' && controls.autoCalibrate) controls.calibrate(); });
