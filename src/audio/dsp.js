// Çevrimdışı ses hesaplama çekirdeği. ÖNEMLİ: fabrika işlevleri (dspFactory, instFactory, songFactory, sfxFactory) Worker'a
// metin olarak (toString) taşınır; bu yüzden gövdeleri modül kapsamındaki HİÇBİR şeye başvurmaz.
export function dspFactory() {
  const SR = 32000, TAU = Math.PI * 2;
  let seed = 1; const srand = s => { seed = s >>> 0; };
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nz = () => rnd() * 2 - 1, hz = m => 440 * Math.pow(2, (m - 69) / 12), buf = s => new Float32Array(Math.max(1, Math.ceil(s * SR)));
  const NOISE = new Float32Array(1 << 16); srand(99); for (let i = 0; i < NOISE.length; i++) NOISE[i] = nz();
  let np = 0; const seekNoise = () => { np = (rnd() * 65535) | 0; };

  /** Çıkarmalı sentez: bas, lead, pad, yaylı, bakır... (polyBLEP osilatör + SVF süzgeç + iki zarf) */
  function sub(o) {
    const { f, dur, a = .005, d = .2, s = .7, r = .08, voices = 1, det = 0, wave = 'saw', pw = .5, pwm = 0, subl = 0, fc = 4000, fe = 0, fd = .2, fa = 0, q = .7, vib = 0, vr = 5.6, vdl = .18, gl = 0, glt = .05, noise = 0, nfc = 0, drive = 0, trem = 0, tr = 6, mode = 'lp', p4 = false } = o;
    const n = Math.ceil((dur + r * 1.6) * SR), out = new Float32Array(n), ph = [], rat = [], W = wave === 'saw' ? 0 : wave === 'sq' ? 1 : wave === 'tri' ? 2 : 3; seekNoise();
    for (let v = 0; v < voices; v++) { ph[v] = rnd(); rat[v] = Math.pow(2, (voices > 1 ? (v / (voices - 1) * 2 - 1) : 0) * det / 1200); }
    let sp = rnd(), i1 = 0, i2 = 0, j1 = 0, j2 = 0, g = 0, k = 1 / q, a1 = 0, a2 = 0, a3 = 0, dt0 = f / SR, env = 0, nl = 0, trm = 1, pwv = pw; const lv = 1 / Math.sqrt(voices), aN = a * SR, dK = Math.exp(-1 / (d * SR)), rK = Math.exp(-1 / (r * .36 * SR)), off = dur * SR; let dv = 1;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if ((i & 15) === 0) {
        let ff = f; if (gl) ff = f * Math.pow(gl / f, Math.exp(-t / glt)); if (vib && t > vdl) ff *= Math.pow(2, vib / 12 * Math.sin(TAU * vr * (t - vdl)) * Math.min(1, (t - vdl) / .2)); dt0 = ff / SR;
        const e = fa && t < fa ? t / fa : Math.exp(-(t - fa) / fd); const c = Math.min(fc * Math.pow(2, fe * e), 14500); g = Math.tan(Math.PI * c / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; if (trem) trm = 1 - trem * (.5 + .5 * Math.sin(TAU * tr * t)); if (pwm) pwv = pw + pwm * Math.sin(TAU * .9 * t);
      }
      let x = 0; for (let v = 0; v < voices; v++) {
        const dt = dt0 * rat[v]; let p = ph[v] + dt; if (p >= 1) p -= 1; ph[v] = p;
        if (W === 0) { let y = 2 * p - 1; if (p < dt) { const u = p / dt; y -= u + u - u * u - 1; } else if (p > 1 - dt) { const u = (p - 1) / dt; y -= u * u + u + u + 1; } x += y; }
        else if (W === 1) { let y = p < pwv ? 1 : -1; if (p < dt) { const u = p / dt; y += u + u - u * u - 1; } else if (p > 1 - dt) { const u = (p - 1) / dt; y += u * u + u + u + 1; } let p2 = p - pwv; if (p2 < 0) p2 += 1; if (p2 < dt) { const u = p2 / dt; y -= u + u - u * u - 1; } else if (p2 > 1 - dt) { const u = (p2 - 1) / dt; y -= u * u + u + u + 1; } x += y - (2 * pwv - 1); }
        else if (W === 2) x += 4 * Math.abs(p - .5) - 1; else x += Math.sin(TAU * p);
      }
      x *= lv; if (subl) { sp += dt0 * .5; if (sp >= 1) sp -= 1; x += subl * Math.sin(TAU * sp); }
      if (noise) { const w = NOISE[np = (np + 1) & 65535]; nl += (w - nl) * (nfc || .5); x += noise * nl; }
      // TPT durum değişkenli süzgeç
      let v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; let y = mode === 'lp' ? v2 : mode === 'bp' ? v1 * k : x - k * v1 - v2;
      if (p4) { v3 = y - j2; v1 = a1 * j1 + a2 * v3; v2 = j2 + a2 * j1 + a3 * v3; j1 = 2 * v1 - j1; j2 = 2 * v2 - j2; y = v2; }
      if (i < off) { if (i < aN) env = i / aN; else { dv *= dK; env = s + (1 - s) * dv; } } else env *= rK;
      y *= env * trm; if (drive) y = Math.tanh(y * (1 + drive)) / Math.tanh(1 + drive * .6); out[i] = y;
    }
    return tail(out);
  }
  /** Karplus-Strong tel: bağlama, gitar, pizzicato, arp */
  function pluck(o) {
    const { f, dur, t60 = 1.6, bright = .8, pick = .18, damp = .5, strings = 1, det = 5, rel = .05, attack = 0 } = o; const n = Math.ceil((dur + rel * 3) * SR), out = new Float32Array(n);
    for (let s = 0; s < strings; s++) {
      const ff = f * Math.pow(2, (strings > 1 ? (s / (strings - 1) - .5) * det : 0) / 1200), per = SR / ff, b = damp * .5, L = Math.max(2, Math.floor(per - b - .15)), fr = per - b - L, ap = (1 - fr) / (1 + fr), dl = new Float32Array(L), ex = new Float32Array(L), rho = Math.pow(10, -3 / (ff * t60)); seekNoise();
      let lp = 0; const kk = .12 + .88 * bright; for (let i = 0; i < L; i++) { lp += (NOISE[(np + i) & 65535] - lp) * kk; ex[i] = lp; } let m = 0; for (const v of ex) m += v; m /= L; const pk = Math.max(1, Math.round(L * pick)); let mx = 1e-6; for (let i = 0; i < L; i++) { dl[i] = ex[i] - m - (ex[(i - pk + L) % L] - m) * .9; mx = Math.max(mx, Math.abs(dl[i])); } for (let i = 0; i < L; i++) dl[i] /= mx;
      let p = 0, x1 = 0, ax = 0, ay = 0; const st = Math.round(s * .0035 * SR); for (let i = st; i < n; i++) { const x = dl[p]; const y = ((1 - b) * x + b * x1) * rho; x1 = x; const z = ap * y + ax - ap * ay; ax = y; ay = z; dl[p] = z; if (++p === L) p = 0; out[i] += x; }
    }
    const off = dur * SR, rk = Math.exp(-1 / (rel * SR)); let e = 1; const g = 1 / Math.sqrt(strings), at = attack * SR; for (let i = 0; i < n; i++) { if (i > off) e *= rk; out[i] *= e * g * (i < at ? i / at : 1); } return tail(out);
  }
  /** Kipli (modal) tınlama: çan, marimba, metal. parts: [oran, seviye, sönüm sn] */
  function modal(f, parts, dur, { click = 0, at = .001 } = {}) {
    const n = Math.ceil(dur * SR), out = new Float32Array(n); for (const [r, g, d] of parts) { const w = TAU * f * r / SR; if (w > 3) continue; const c = 2 * Math.cos(w) * Math.exp(-1 / (d * SR)), e2 = Math.exp(-2 / (d * SR)); let y1 = 0, y2 = -Math.sin(w) * Math.exp(1 / (d * SR)) * g; y1 = 0; for (let i = 0; i < n; i++) { const y = c * y1 - e2 * y2; y2 = y1; y1 = y; out[i] += y; } }
    if (click) { seekNoise(); const m = Math.min(n, SR * .012 | 0); let l = 0; for (let i = 0; i < m; i++) { l += (NOISE[(np + i) & 65535] - l) * .5; out[i] += l * click * (1 - i / m) ** 2; } }
    const k = at * SR; for (let i = 0; i < k && i < n; i++) out[i] *= i / k; return tail(out);
  }
  /** FM çifti: ops [{r, g, d, mr, i, id}] */
  function fm(f, ops, dur, rel = .1) { const n = Math.ceil((dur + rel * 3) * SR), out = new Float32Array(n); for (const o of ops) { const w = TAU * f * o.r / SR, wm = TAU * f * o.mr / SR; let e = o.g, m = o.i; const ek = Math.exp(-1 / (o.d * SR)), mk = Math.exp(-1 / (o.id * SR)); for (let i = 0; i < n; i++) { out[i] += Math.sin(w * i + m * Math.sin(wm * i)) * e; e *= ek; m *= mk; } } const off = dur * SR, k = Math.exp(-1 / (rel * SR)); let e = 1; for (let i = 0; i < n; i++) { if (i > off) e *= k; out[i] *= e * Math.min(1, i / 40); } return tail(out); }
  /** Süzülmüş gürültü; f: [başlangıç, bitiş] Hz üstel kayar */
  function noise(o) { const { f = [3000, 3000], q = .8, mode = 'bp', a = .002, d = .1, dur = .3, hold = 0, sweep = dur, curve = 1 } = o; const n = Math.ceil(dur * SR), out = new Float32Array(n); seekNoise(); let i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q, r = Math.log(f[1] / f[0]); for (let i = 0; i < n; i++) { const t = i / SR; if ((i & 15) === 0) { const c = Math.min(f[0] * Math.exp(r * Math.min(1, t / sweep) ** curve), 15000), g = Math.tan(Math.PI * c / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const x = NOISE[np = (np + 1) & 65535], v3 = x - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; out[i] = (mode === 'lp' ? v2 : mode === 'bp' ? v1 * k : x - k * v1 - v2) * (t < a ? t / a : t < a + hold ? 1 : Math.exp(-(t - a - hold) / d)); } return tail(out); }
  /** Perdesi kayan ton (vuruş, "pıv", lazer) */
  function sweep(o) { const { f = [400, 100], ft = .05, dur = .3, a = .001, d = .12, wave = 'sin', hold = 0, vib = 0, vr = 20, drive = 0 } = o; const n = Math.ceil(dur * SR), out = new Float32Array(n); let p = 0; const l = f[0] / f[1]; for (let i = 0; i < n; i++) { const t = i / SR; let ff = f[1] * Math.pow(l, Math.exp(-t / ft)); if (vib) ff *= 1 + vib * Math.sin(TAU * vr * t); p += ff / SR; const u = p - Math.floor(p); let y = wave === 'sin' ? Math.sin(TAU * u) : wave === 'tri' ? 4 * Math.abs(u - .5) - 1 : wave === 'sq' ? Math.tanh(4 * Math.sin(TAU * u)) : Math.tanh(1.6 * (Math.sin(TAU * u) + .5 * Math.sin(2 * TAU * u) + .33 * Math.sin(3 * TAU * u))); y *= t < a ? t / a : t < a + hold ? 1 : Math.exp(-(t - a - hold) / d); out[i] = drive ? Math.tanh(y * (1 + drive)) : y; } return tail(out); }
  /** Paralel rezonatör gövde: [frekans, Q, kazanç] listesi + kuru */
  function body(x, res, dry = 1) { const n = x.length, out = new Float32Array(n); for (const [f, q, gn] of res) { const w = TAU * Math.min(f, 15000) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w), b0 = al / (1 + al), A1 = -2 * c / (1 + al), A2 = (1 - al) / (1 + al); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = x[i], y = b0 * (v - x2) - A1 * y1 - A2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; out[i] += y * gn; } } if (dry) for (let i = 0; i < n; i++) out[i] += x[i] * dry; return out; }
  const tail = b => { const n = b.length, m = Math.min(160, n >> 1); for (let i = 0; i < m; i++) b[n - 1 - i] *= i / m; return b; };
  const add = (dst, src, at = 0, g = 1) => { const s = Math.round(at * SR), n = Math.min(src.length, dst.length - s); for (let i = 0; i < n; i++) dst[s + i] += src[i] * g; return dst; };
  const norm = (b, pk = 1) => { let m = 1e-9; for (let i = 0; i < b.length; i++) { const v = Math.abs(b[i]); if (v > m) m = v; } const g = pk / m; for (let i = 0; i < b.length; i++) b[i] *= g; return b; };
  const rms = b => { let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; return Math.sqrt(s / b.length); };
  const sat = (b, k) => { const g = 1 / Math.tanh(k); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) * g; return b; };
  return { SR, TAU, srand, rnd, nz, hz, buf, NOISE, sub, pluck, modal, fm, noise, sweep, body, tail, add, norm, rms, sat };
}
