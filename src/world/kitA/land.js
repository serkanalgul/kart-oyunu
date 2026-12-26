// Arazi: yola uyumlu yükseklik ızgarası, boyalı zemin haritası, pişmiş gölge haritası, uzaklığa göre seyrelen karolar.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../core/util.js'; import { canvas, tex } from './tex.js'; import { lin } from './geo.js'; import { fbm } from './noise.js';
const C = 4; // ızgara aralığı (m)
/** o:{natural(x,z,d), pad, blend, bridge(i)->bool, drop} */
export class Land {
  constructor(track, o) {
    this.track = track; this.natural = o.natural; const pad = o.pad ?? 130, b = track.bounds, sz = Math.ceil((Math.max(b.maxX - b.minX, b.maxZ - b.minZ) + pad * 2) / 96) * 96; this.size = sz; this.x0 = Math.round((b.minX + b.maxX) / 2 - sz / 2); this.z0 = Math.round((b.minZ + b.maxZ) / 2 - sz / 2); const n = this.n = sz / C + 1;
    const D = this.D = new Float32Array(n * n).fill(1e3), T = new Float32Array(n * n).fill(1e3), W = new Float32Array(n * n), Y = new Float32Array(n * n), LD = new Float32Array(n * n).fill(1e3), LY = new Float32Array(n * n), R = 64;
    const st = Math.max(1, Math.round(3 / track.step)); this.bridge = o.bridge ?? (() => false);
    for (let i = 0; i < track.n; i += st) { const x = track.px[i], z = track.pz[i], y = track.py[i], hw = track.w[i] / 2, bk = track.bank[i], br = this.bridge(i), i0 = Math.max(0, Math.ceil((x - R - this.x0) / C)), i1 = Math.min(n - 1, Math.floor((x + R - this.x0) / C)), j0 = Math.max(0, Math.ceil((z - R - this.z0) / C)), j1 = Math.min(n - 1, Math.floor((z + R - this.z0) / C)), tx = track.tx[i], tz = track.tz[i];
      for (let j = j0; j <= j1; j++) for (let a = i0; a <= i1; a++) { const dx = this.x0 + a * C - x, dz = this.z0 + j * C - z, r2 = dx * dx + dz * dz; if (r2 > R * R) continue; const lat = dz * tx - dx * tz, e = Math.sqrt(r2) - hw - (lat > 0 ? track.shR[i] : track.shL[i]), k = j * n + a; if (e < D[k]) D[k] = e; if (br) continue; if (e < T[k]) T[k] = e; const q = Math.max(0, e) + 2, w = 1 / (q * q * q), yy = y + bk * clamp(lat, -hw - 6, hw + 6); W[k] += w; Y[k] += w * yy; if (e < 9 && (LD[k] > 9 || yy < LY[k] - 3 || (yy < LY[k] + 3 && e < LD[k]))) { LD[k] = e; LY[k] = yy; } } }
    // damga dışını uzaklık dönüşümüyle doldur (sürekli arazi için)
    for (let j = 1; j < n; j++) for (let a = 1; a < n - 1; a++) { const k = j * n + a; D[k] = Math.min(D[k], D[k - 1] + C, D[k - n] + C, D[k - n - 1] + C * 1.414, D[k - n + 1] + C * 1.414); } for (let j = n - 2; j >= 0; j--) for (let a = n - 2; a > 0; a--) { const k = j * n + a; D[k] = Math.min(D[k], D[k + 1] + C, D[k + n] + C, D[k + n + 1] + C * 1.414, D[k + n - 1] + C * 1.414); } for (let j = 0; j < n; j++) { D[j * n] = Math.min(D[j * n], D[j * n + 1] + C); D[j * n + n - 1] = Math.min(D[j * n + n - 1], D[j * n + n - 2] + C); } for (let a = 0; a < n; a++) D[a] = Math.min(D[a], D[a + n] + C);
    const Hh = this.H = new Float32Array(n * n), blf = typeof o.blend === "function" ? o.blend : null, bl0 = blf ? 0 : o.blend ?? 34;
    for (let j = 0; j < n; j++) for (let a = 0; a < n; a++) { const k = j * n + a, x = this.x0 + a * C, z = this.z0 + j * C, h = o.natural(x, z, D[k]); const bl = blf ? blf(x, z) : bl0; let d = T[k]; if (d > bl) { Hh[k] = h; continue; } let y = Y[k] / W[k]; if (LD[k] < 9) y = lerp(LY[k], y, smooth(3, 9, LD[k])); const drop = lerp(1.5, .45, smooth(-1, 4, d)); Hh[k] = lerp(y - drop, h, smooth(o.keep ?? 4, bl, d)); }
    // yapı düzlükleri: [x,z,yarıçap,y]
    for (const [fx, fz, fr, fy] of o.flats ?? []) { const m = fr + 14; for (let j = Math.max(0, Math.floor((fz - m - this.z0) / C)); j <= Math.min(n - 1, (fz + m - this.z0) / C); j++) for (let a = Math.max(0, Math.floor((fx - m - this.x0) / C)); a <= Math.min(n - 1, (fx + m - this.x0) / C); a++) { const k = j * n + a, q = Math.hypot(this.x0 + a * C - fx, this.z0 + j * C - fz); if (D[k] > -1) Hh[k] = lerp(fy, Hh[k], smooth(fr, m, q)); } }
    o.carve?.(this);
  }
  idx(x, z) { return [(x - this.x0) / C, (z - this.z0) / C]; }
  smp(A, x, z, out) { const u = (x - this.x0) / C, v = (z - this.z0) / C, n = this.n; if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) return out; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + n] * (1 - a) + A[k + n + 1] * a) * b; }
  h(x, z) { const v = this.smp(this.H, x, z, NaN); return v === v ? v : this.natural(x, z, 999); }
  /** koridor kenarına uzaklık (m) */
  d(x, z) { return this.smp(this.D, x, z, 999); }
  slope(x, z) { return Math.hypot(this.h(x + 3, z) - this.h(x - 3, z), this.h(x, z + 3) - this.h(x, z - 3)) / 6; }
  normal(x, z, e = 4) { const a = this.h(x - e, z) - this.h(x + e, z), b = this.h(x, z - e) - this.h(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; }
  /** Karo ağları batch'e. far: dış halka yarıçapı */
  mesh(batch, { far = 620, tint, q = 1, outer = batch } = {}) {
    const S = 48, m = this.size / S, H = this.H, n = this.n, near = q < 1 ? [8, 45] : [11, 55];
    const lift = (x, z, h, e) => { const c = (this.h(x - e, z) + this.h(x + e, z) + this.h(x, z - e) + this.h(x, z + e)) / 4 - h; return clamp(1.02 - c * .075, .58, 1.12); };
    for (let ty = 0; ty < m; ty++) for (let tx = 0; tx < m; tx++) { const x0 = this.x0 + tx * S, z0 = this.z0 + ty * S; let dm = 1e3; for (let a = 0; a <= 12; a += 3) for (let b = 0; b <= 12; b += 3) dm = Math.min(dm, this.D[(ty * 12 + b) * n + tx * 12 + a]); const st = dm < near[0] ? 4 : dm < near[1] ? 8 : dm < 110 ? 16 : 24, N = S / st; const e = Math.max(4, st * .7);
      // -1 ve N+1 satırları etek (çatlak kapatır)
      const P = (i, j) => { const a = clamp(i - 1, 0, N), b = clamp(j - 1, 0, N), x = x0 + b * st, z = z0 + a * st, sk = i === 0 || j === 0 || i === N + 2 || j === N + 2; return [x, this.h(x, z) - (sk ? 2.5 : 0), z]; };
      this.tile(batch, N, P, (x, y, z) => { const a = lift(x, z, y, 8); const t = tint?.(x, z, y); return t ? [a * t[0], a * t[1], a * t[2], 0] : [a, a, a, 0]; }, e, [x0 + S / 2, z0 + S / 2]); }
    // dış halka
    const O = 48, k = Math.ceil(far / O); for (let j = -k; j < m + k; j += 4) for (let i = -k; i < m + k; i += 4) { const x0 = this.x0 + i * O, z0 = this.z0 + j * O; if (i >= 0 && j >= 0 && i + 4 <= m && j + 4 <= m) continue; this.ring(outer, x0, z0, O, i, j, m); }
  }
  tile(batch, N, P, col, e, at) { const c = batch.cell(at[0], at[1]), W = N + 3; c.need(W * W, (N + 2) * (N + 2) * 6); const b = c.v; for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) { const [x, y, z] = P(i, j), a = c.v++, nn = this.normal(x, z, e); c.p[a * 3] = x; c.p[a * 3 + 1] = y; c.p[a * 3 + 2] = z; for (let k = 0; k < 3; k++) c.n[a * 4 + k] = nn[k] * 127; const l = col(x, y, z); for (let k = 0; k < 4; k++) c.c[a * 4 + k] = clamp(l[k], 0, 1) * 255; c.u[a * 2] = c.u[a * 2 + 1] = 511; } let k = c.ni; for (let i = 0; i < W - 1; i++) for (let j = 0; j < W - 1; j++) { const q = b + i * W + j; c.idx[k++] = q; c.idx[k++] = q + W; c.idx[k++] = q + 1; c.idx[k++] = q + 1; c.idx[k++] = q + W; c.idx[k++] = q + W + 1; } c.ni = k; }
  ring(batch, x0, z0, O, i0, j0, m) { const N = 4, c = batch.cell(x0 + 2 * O, z0 + 2 * O); c.need(25, 96); const b = c.v; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = x0 + j * O, z = z0 + i * O, a = c.v++, nn = this.normal(x, z, 20); c.p[a * 3] = x; c.p[a * 3 + 1] = this.h(x, z) - .5; c.p[a * 3 + 2] = z; for (let k = 0; k < 3; k++) c.n[a * 4 + k] = nn[k] * 127; c.c.fill(255, a * 4, a * 4 + 3); c.c[a * 4 + 3] = 0; } let k = c.ni; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const gx = i0 + j, gz = j0 + i; if (gx >= 0 && gz >= 0 && gx < m && gz < m) continue; const q = b + i * 5 + j; c.idx[k++] = q; c.idx[k++] = q + 5; c.idx[k++] = q + 1; c.idx[k++] = q + 1; c.idx[k++] = q + 5; c.idx[k++] = q + 6; } c.ni = k; }
  /** Zemin haritası: color(x,z,h,d,slope)->doğrusal rgb; paint(g, X, k) serbest çizim */
  paint({ color, res = 1024, base = 192, paint, band }) {
    const S = res, k = S / this.size, X = (x, z) => [(x - this.x0) * k, (z - this.z0) * k], c = canvas(S, S), g = c.getContext('2d'), s = canvas(base, base), q = s.getContext('2d'), I = q.createImageData(base, base), D = I.data, G = v => (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055) * 255;
    for (let j = 0; j < base; j++) for (let i = 0; i < base; i++) { const x = this.x0 + (i + .5) / base * this.size, z = this.z0 + (j + .5) / base * this.size, r = color(x, z, this.h(x, z), this.d(x, z), 0), a = (j * base + i) * 4; D[a] = G(r[0]); D[a + 1] = G(r[1]); D[a + 2] = G(r[2]); D[a + 3] = 255; }
    q.putImageData(I, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, S, S);
    const path = (off = 0, a = 0, b = 1) => { const t = this.track; g.beginPath(); for (let f = Math.floor(a * t.n); f <= Math.ceil(b * t.n); f++) { const i = ((f % t.n) + t.n) % t.n, o = typeof off === 'function' ? off(i) : off; const p = X(t.px[i] - t.tz[i] * o, t.pz[i] + t.tx[i] * o); f === Math.floor(a * t.n) ? g.moveTo(...p) : g.lineTo(...p); } };
    g.lineCap = g.lineJoin = 'round'; paint?.(g, X, k, path); return tex(c, { aniso: 4, flip: false });
  }
  /** Pişmiş gölge: list [x,z,yarıçap,yükseklik,koyuluk?] */
  shade(list, sunDir, { res = 1024, tint = 118 } = {}) {
    const S = res, k = S / this.size, c = canvas(S, S), g = c.getContext('2d'), sp = canvas(64, 64), q = sp.getContext('2d'), v = tint; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); const e = q.createRadialGradient(32, 32, 6, 32, 32, 32); e.addColorStop(0, `rgb(${v},${v},${v})`); e.addColorStop(.55, `rgb(${v + 22},${v + 22},${v + 22})`); e.addColorStop(1, '#fff'); q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); q.fillStyle = e; q.fillRect(0, 0, 64, 64);
    const L = Math.hypot(sunDir.x, sunDir.z), dx = -sunDir.x / L, dz = -sunDir.z / L, ct = L / sunDir.y, an = Math.atan2(dz, dx); g.globalCompositeOperation = 'darken';
    for (const [x, z, r, h] of list) { const l = Math.min(h * ct, 60), cx = x + dx * l * .5, cz = z + dz * l * .5; g.save(); g.translate((cx - this.x0) * k, (cz - this.z0) * k); g.rotate(an); g.drawImage(sp, -(l * .5 + r * 1.2) * k, -r * 1.25 * k, (l + r * 2.4) * k, r * 2.5 * k); g.restore(); }
    return tex(c, { srgb: false, aniso: 2, flip: false });
  }
}
/** Yol yanındaki yapı düzlükleri: [[s,lat,yarıçap,dy?]...] -> flats */
export const flatsOf = (t, list) => list.map(([s, lat, r, dy = 0]) => { const f = t.frameAt(s, {}); return [f.x + f.rx * lat, f.z + f.rz * lat, r, f.y - .15 + dy]; });
/** Rastgele-ızgara serpme: f(x,z,d)->bool/yerleştirme */
export function scatter(land, rand, step, f, { x0, z0, x1, z1 } = {}) { x0 ??= land.x0 + 4; z0 ??= land.z0 + 4; x1 ??= land.x0 + land.size - 4; z1 ??= land.z0 + land.size - 4; for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const a = x + rand() * step, b = z + rand() * step; f(a, b, land.d(a, b)); } }
