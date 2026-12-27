// Pist geometrisi: eğri örnekleri, konum bulma, yükseklik. Görsel içermez.
// Yön kuralı: ileri = (sin h, cos h) (x,z). Sağ = (-tz, tx). steer>0 = sağa. lat>0 = yolun sağı.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

export const RAMP_SIDE = 1.2; // dar rampaların yan eğimi (m)
export class Track {
  /** def: {id,name,points:[[x,z,y,width?],...], width, shoulder, autobank, ramps, pads, boxes, orbs, ...} */
  constructor(def) {
    this.def = def; this.id = def.id;
    const P = def.points, W0 = def.width ?? 15;
    const curve = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[2] ?? 0, p[1])), true, 'centripetal');
    curve.arcLengthDivisions = P.length * 80;
    this.length = curve.getLength();
    const n = this.n = Math.round(this.length / 2);
    this.step = this.length / n;
    const A = () => new Float32Array(n);
    Object.assign(this, { px: A(), py: A(), pz: A(), tx: A(), tz: A(), w: A(), curv: A(), bank: A(), slope: A(), shL: A(), shR: A() });
    const v = new THREE.Vector3(), widthOf = i => P[((i % P.length) + P.length) % P.length][3] ?? W0;
    for (let i = 0; i < n; i++) {
      const t = curve.getUtoTmapping(i / n); curve.getPoint(t, v);
      this.px[i] = v.x; this.py[i] = v.y; this.pz[i] = v.z;
      const f = t * P.length, k = Math.floor(f), u = f - k;
      this.w[i] = lerp(widthOf(k), widthOf(k + 1), u * u * (3 - 2 * u));
      this.shL[i] = this.shR[i] = def.shoulder ?? 6;
    }
    for (const s of def.shoulders ?? []) for (let i = 0; i < n; i++) if (this.inRange(i / n, s.from, s.to)) { if (s.left != null) this.shL[i] = s.left; if (s.right != null) this.shR[i] = s.right; }
    this.smoothArr(this.shL, 5); this.smoothArr(this.shR, 5); this.smoothArr(this.py, 4);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, b = (i + 1) % n; let x = this.px[b] - this.px[a], z = this.pz[b] - this.pz[a]; const l = Math.hypot(x, z) || 1;
      this.tx[i] = x / l; this.tz[i] = z / l; this.slope[i] = (this.py[b] - this.py[a]) / l;
    }
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; // + = sağa viraj
      const cross = this.tx[a] * this.tz[b] - this.tz[a] * this.tx[b]; this.curv[i] = Math.asin(clamp(cross, -1, 1)) / (2 * this.step); }
    this.smoothArr(this.curv, 4);
    const ab = def.autobank ?? 5;
    for (let i = 0; i < n; i++) this.bank[i] = clamp(-this.curv[i] * ab, -0.22, 0.22);
    this.smoothArr(this.bank, 8);
    // Rampalar: yol yükseltisi, sonunda ani biter -> kart uçar
    this.ramps = (def.ramps ?? []).map(r => ({ s: r.at * this.length, len: r.len ?? 12, h: r.h ?? 1.8, lat: r.lat ?? 0, w: r.w ?? 999 }));
    this.pads = (def.pads ?? []).map(p => ({ s: p.at * this.length, lat: p.lat ?? 0, w: p.w ?? 4, len: p.len ?? 6 }));
    this.boxes = (def.boxes ?? []).map(a => a * this.length);
    this.orbs = (def.orbs ?? []).map(o => ({ s: o.at * this.length, lat: o.lat ?? 0, n: o.n ?? 5, gap: o.gap ?? 5, latEnd: o.latEnd }));
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < n; i++) { a = Math.min(a, this.px[i]); b = Math.max(b, this.px[i]); c = Math.min(c, this.pz[i]); d = Math.max(d, this.pz[i]); }
    this.bounds = { minX: a, maxX: b, minZ: c, maxZ: d };
  }
  inRange(f, a, b) { return a <= b ? f >= a && f <= b : f >= a || f <= b; }
  smoothArr(arr, times) { const n = arr.length; let src = Float32Array.from(arr); for (let k = 0; k < times; k++) { for (let i = 0; i < n; i++) arr[i] = (src[(i + n - 1) % n] + 2 * src[i] + src[(i + 1) % n]) / 4; src = Float32Array.from(arr); } }
  wrapS(s) { const L = this.length; return ((s % L) + L) % L; }
  deltaS(a, b) { const L = this.length; let d = (b - a) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; } // a'dan b'ye işaretli mesafe
  rampHeight(s, lat) { let h = 0; for (const r of this.ramps) { const d = this.deltaS(r.s, s); const e = Math.abs(lat - r.lat) - r.w / 2; if (d >= 0 && d <= r.len && e < RAMP_SIDE) { const u = d / r.len; h = Math.max(h, r.h * u * u * (1.6 - 0.6 * u) * (e > 0 ? 1 - e / RAMP_SIDE : 1)); } } return h; }
  /** s mesafesindeki enterpolasyonlu çerçeve */
  frameAt(s, out = {}) {
    const f = this.wrapS(s) / this.step, i = Math.floor(f) % this.n, j = (i + 1) % this.n, u = f - Math.floor(f);
    out.i = i; out.x = lerp(this.px[i], this.px[j], u); out.y = lerp(this.py[i], this.py[j], u); out.z = lerp(this.pz[i], this.pz[j], u);
    let tx = lerp(this.tx[i], this.tx[j], u), tz = lerp(this.tz[i], this.tz[j], u); const l = Math.hypot(tx, tz) || 1; out.tx = tx / l; out.tz = tz / l;
    out.rx = -out.tz; out.rz = out.tx;
    out.w = lerp(this.w[i], this.w[j], u); out.curv = lerp(this.curv[i], this.curv[j], u); out.bank = lerp(this.bank[i], this.bank[j], u); out.slope = lerp(this.slope[i], this.slope[j], u);
    out.shL = lerp(this.shL[i], this.shL[j], u); out.shR = lerp(this.shR[i], this.shR[j], u); out.heading = Math.atan2(out.tx, out.tz); return out;
  }
  /** (s, lat) -> dünya konumu, yol yüzeyinde */
  pointAt(s, lat = 0, up = 0, out = new THREE.Vector3()) { const f = this.frameAt(s, this._f ??= {}); return out.set(f.x + f.rx * lat, f.y + f.bank * lat + this.rampHeight(this.wrapS(s), lat) + up, f.z + f.rz * lat); }
  /** Dünya konumunu yola izdüşür. hint: önceki örnek indeksi (üst geçitlerde şart). */
  locate(x, z, hint = -1, out = {}) {
    const n = this.n; let best = 1e18, bi = 0;
    if (hint < 0) { for (let i = 0; i < n; i++) { const d = (this.px[i] - x) ** 2 + (this.pz[i] - z) ** 2; if (d < best) { best = d; bi = i; } } }
    else for (let k = -10; k <= 14; k++) { const i = (hint + k + n) % n, d = (this.px[i] - x) ** 2 + (this.pz[i] - z) ** 2; if (d < best) { best = d; bi = i; } }
    const along = (x - this.px[bi]) * this.tx[bi] + (z - this.pz[bi]) * this.tz[bi];
    // Viraj eğriliğini hesaba kat: içte adım kısalır
    const lat0 = (x - this.px[bi]) * -this.tz[bi] + (z - this.pz[bi]) * this.tx[bi];
    const k = clamp(1 - this.curv[bi] * lat0, 0.4, 2);
    const s = this.wrapS(bi * this.step + clamp(along / k, -this.step, this.step));
    this.frameAt(s, out); out.s = s; out.hint = bi;
    out.lat = (x - out.x) * out.rx + (z - out.z) * out.rz;
    out.half = out.w / 2; out.onRoad = Math.abs(out.lat) <= out.half + 0.4;
    out.limit = out.half + (out.lat > 0 ? out.shR : out.shL);
    out.ground = out.y + out.bank * out.lat + this.rampHeight(s, out.lat);
    return out;
  }
  padAt(s, lat) { for (const p of this.pads) { const d = this.deltaS(p.s, s); if (d >= 0 && d <= p.len && Math.abs(lat - p.lat) < p.w / 2) return p; } return null; }
  /** Başlangıç ızgarası: 0 = en ön */
  gridSlot(k) { const s = -8 - k * 4.2, lat = (k % 2 ? 1 : -1) * Math.min(3.4, this.w[0] * 0.22); return { s, lat }; }
}
