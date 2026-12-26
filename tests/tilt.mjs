// Eğme testi (tarayıcısız, sentetik sensör): node tests/tilt.mjs
const L = {}; let T0 = 0; const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
set('performance', { now: () => T0 }); set('addEventListener', (t, f) => (L[t] ??= new Set()).add(f)); set('removeEventListener', (t, f) => L[t]?.delete(f)); const fire = (t, e) => { for (const f of L[t] ?? []) f(e); };
set('innerWidth', 844); set('innerHeight', 390); set('orientation', undefined); set('isSecureContext', true); set('screen', { orientation: { angle: 90 } }); const ua = s => set('navigator', { userAgent: s, platform: '', maxTouchPoints: 5 });
ua('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'); let ans = 'granted', order = []; class DO { static requestPermission() { order.push('O'); return ans === 'throw' ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(ans); } } class DM { static requestPermission() { order.push('M'); return ans === 'throw' ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(ans); } } set('DeviceOrientationEvent', DO); set('DeviceMotionEvent', DM);
const { controls: c } = await import('../src/drive/input.js'); let n = 0, bad = 0; const ok = (name, v, info = '') => { n++; if (!v) bad++; console.log(v ? '  ok   ' : '  HATA ', name, info); };
const D = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Fiziksel duruş -> cihaz ekseninde yukarı. wheel: direksiyon açısı (sağ +), back: ekranın geriye yatışı (0 dik, 90 yatay masada), scr: içerik açısı */
function up(wheel, back, scr) { // içerik ekseninde: sağ, yukarı, ekrandan dışarı
  const w = wheel * D, b = back * D, r = -Math.sin(w), rest = Math.cos(w), u = rest * Math.cos(b), z = rest * Math.sin(b), a = scr * D; // içerik sağ=(cos a,-sin a), yukarı=(sin a, cos a)
  return [r * Math.cos(a) + u * Math.sin(a), -r * Math.sin(a) + u * Math.cos(a), z]; }
const noise = (() => { let s = 7; return () => ((s = s * 16807 % 2147483647) / 2147483647 - .5) * 2; })();
let ios = true, src = 'both', fused = true; const G = 9.81;
function send(u, acc = [0, 0, 0], jitter = 0) { u = u.map(x => x + noise() * jitter);
  if (src !== 'motion') { const beta = Math.asin(Math.max(-1, Math.min(1, u[1]))), gamma = Math.atan2(-u[0], u[2]); let b = beta / D, g = gamma / D; if (Math.abs(g) > 90) { g -= Math.sign(g) * 180; b = Math.sign(b || 1) * 180 - b; } fire('deviceorientation', { alpha: 10, beta: b, gamma: g }); }
  if (src !== 'orient') { const s = ios ? -1 : 1, m = i => s * G * u[i] + s * acc[i]; fire('devicemotion', { accelerationIncludingGravity: { x: m(0), y: m(1), z: m(2) }, acceleration: fused ? { x: s * acc[0], y: s * acc[1], z: s * acc[2] } : { x: null, y: null, z: null } }); } }
const run = (sec, f, hz = 60) => { for (let i = 0; i < sec * hz; i++) { T0 += 1000 / hz; send(...f(i / hz)); } };
const out = {}, steer = () => c.read(out).steer; c.mode = 'tilt';
// --- izin akışı
ans = 'denied'; ok('izin reddi', !(await c.requestTilt()) && c.tiltStatus === 'denied'); ans = 'throw'; ok('dokunuşsuz çağrı', !(await c.requestTilt()) && c.tiltStatus === 'gesture');
set('isSecureContext', false); ok('HTTPS yok', !(await c.requestTilt()) && c.tiltStatus === 'insecure'); set('isSecureContext', true); ans = 'granted';
order = []; { const p = c.requestTilt(); ok('iki izin de dokunuş anında (senkron) istendi', order.join() === 'O,M'); ok('olay gelmiyor -> silent', !(await p) && c.tiltStatus === 'silent'); }
{ const p = c.requestTilt(); await new Promise(r => setTimeout(r, 5)); send(up(0, 40, 90)); ok('izin + veri -> ok', (await p) && c.tiltStatus === 'ok'); }
{ set('DeviceOrientationEvent', undefined); set('DeviceMotionEvent', undefined); c.stopTilt(); T0 += 2000; ok('sensör yok', !(await c.requestTilt()) && c.tiltStatus === 'unsupported'); set('DeviceOrientationEvent', class {}); set('DeviceMotionEvent', class {}); const p = c.requestTilt(); await new Promise(r => setTimeout(r, 5)); send(up(0, 40, 90)); ok('izin sormayan tarayıcı', await p); }
// --- yön, işaret, tutuş açısı
for (const [name, W, H, wo, so, scr] of [['yatay, üst solda (90)', 844, 390, 90, 90, 90], ['yatay, üst sağda (-90)', 844, 390, -90, 270, 270], ['dik kilit + CSS dönüş', 390, 844, 0, 0, 90], ['window.orientation yok', 844, 390, undefined, 90, 90]])
  for (const [pl, i] of [['iOS', true], ['Android', false]]) for (const s of ['both', 'motion', 'orient']) { ios = i; src = s; ua(i ? 'iPhone' : 'Android'); set('innerWidth', W); set('innerHeight', H); set('orientation', wo); set('screen', { orientation: { angle: so } }); c.stopTilt(); { const p = c.requestTilt(); await new Promise(r => setTimeout(r, 2)); send(up(0, 40, scr)); if (!(await p)) ok('veri', false); } let worst = 0, sign = true;
    for (const back of [5, 40, 75, 100]) { run(.6, () => [up(0, back, scr)]); c.calibrate(); for (const w of [-20, 20, 10]) { run(.6, () => [up(w, back, scr)]); worst = Math.max(worst, Math.abs(c.tiltAngle - w)); if (Math.sign(steer()) !== Math.sign(w)) sign = false; } } ok(`${name} ${pl} ${s}`, sign && worst < 1, `en büyük hata ${worst.toFixed(2)}°`); }
// --- nötr açı, ölü bölge, tam direksiyon, hassasiyet, ters
src = 'both'; ios = true; ua('iPhone'); set('innerWidth', 844); set('innerHeight', 390); set('orientation', 90);
run(.6, () => [up(8, 35, 90)]); c.calibrate(); ok('nötr 8° tutuşta direksiyon 0', steer() === 0); run(.6, () => [up(9, 35, 90)]); ok('ölü bölge 1°', steer() === 0); run(.6, () => [up(34, 35, 90)]); ok('nötr+26° = tam sağ', steer() > .99); run(.6, () => [up(18, 35, 90)]); const s1 = steer(); c.sensitivity = 2; const s2 = steer(); c.sensitivity = 1; ok('hassasiyet', s2 > s1 * 1.6, `${s1.toFixed(2)} -> ${s2.toFixed(2)}`); c.invert = true; ok('ters çevirme', Math.abs(steer() + s1) < 1e-6); c.invert = false;
run(.6, () => [up(0, 35, 90)]); c.calibrate(); run(.8, () => [up(0, 60, 90)]); ok('tutuş 25° değişince kaymıyor', Math.abs(c.tiltAngle) < .5, c.tiltAngle.toFixed(2) + '°');
// --- gecikme: 0 -> 20° adım ve 0,15 sn'lik gerçekçi el hareketi
run(.6, () => [up(0, 40, 90)]); c.calibrate(); let t63 = 0; for (let i = 1; i < 60 && !t63; i++) { run(1 / 60, () => [up(20, 40, 90)]); if (c.tiltAngle > 12.6) t63 = i / 60 * 1000; } ok('adım tepkisi %63 < 80 ms', t63 < 80, t63.toFixed(0) + ' ms');
{ run(.8, () => [up(0, 40, 90)]); let lag = 0; const A = t => 20 * Math.min(1, t / .15); let ti = 0, to = 0; for (let i = 1; i < 40; i++) { const t = i / 60; run(1 / 60, () => [up(A(t), 40, 90)]); if (!ti && A(t) >= 10) ti = t; if (!to && c.tiltAngle >= 10) to = t; } lag = (to - ti) * 1000; ok('el hareketinde gecikme < 80 ms', lag < 80, lag.toFixed(0) + ' ms'); }
// --- titreme ve sarsıntı
{ run(.8, () => [up(10, 40, 90)]); let a = 9, b = -9; for (let i = 0; i < 120; i++) { run(1 / 60, () => [up(10, 40, 90), [0, 0, 0], .012]); a = Math.min(a, steer()); b = Math.max(b, steer()); } ok('el titremesinde direksiyon oynaması', b - a < .06, (b - a).toFixed(3)); let m = 0; run(1, t => { m = Math.max(m, Math.abs(c.tiltAngle - 10)); return [up(10, 40, 90), [4 * Math.sin(t * 40), 3, 0]]; }); ok('sallama (0,4 g) ayıklanıyor', m < 1, m.toFixed(2) + '°'); }
// --- veri kesilirse düz, gaz otomatik, tuş üstün
run(.6, () => [up(20, 40, 90)]); ok('gaz otomatik', (c.read(out), out.throttle === 1 && out.steer > .5)); c.touch.steer = -1; for (let i = 0; i < 20; i++) steer(); ok('ekran tuşu eğmeyi ezer', out.steer === -1); c.touch.steer = 0; for (let i = 0; i < 20; i++) steer(); T0 += 1000; ok('veri kesilince direksiyon 0', steer() === 0);
// --- tuş rampası
c.mode = 'buttons'; c.release(); c.touch.steer = 1; const r1 = steer(); let k = 1; while (steer() < 1) k++; c.touch.steer = 0; let q = 0; while (steer() > 0) q++; ok('tuş: ilk adımda tepki, <0,2 sn tam, <0,15 sn bırakma', r1 > .2 && k / 60 < .2 && q / 60 < .15, `${r1.toFixed(2)}, ${(k / 60).toFixed(2)} sn, ${(q / 60).toFixed(2)} sn`);
console.log(bad ? `${bad}/${n} HATA` : `TAMAM ${n}/${n}`); process.exit(bad ? 1 : 0);
