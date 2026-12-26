// Yarış çizgisi: yol sınırları içinde bükülmeyi en aza indiren yol (dış-iç-dış kendiliğinden çıkar). Pist başına bir kez hesaplanır.
import { clamp, lerp } from '../core/util.js';
const cache = new WeakMap();
/** → {lat[], curv[] (çizginin eğriliği, + sağa), at(s) , latAt(s), maxK(s,d), sumK(s,d)} (örnekler track.n ile aynı aralıkta) */
export function racingLine(track) { let L = cache.get(track); if (!L) cache.set(track, L = build(track)); return L; }
const roadTurn = (t, s, d) => { let m = 0; for (let i = Math.floor(t.wrapS(s) / t.step), c = Math.round(d / t.step); c > 0; c--, i++) m += t.curv[i % t.n] * t.step; return m; };
function build(t) {
  const n = t.n, N = Math.max(24, Math.round(n / 3)), I = new Int32Array(N), a = new Float64Array(N), lim = new Float64Array(N), cx = new Float64Array(N), cz = new Float64Array(N), rx = new Float64Array(N), rz = new Float64Array(N);
  for (let k = 0; k < N; k++) { const i = I[k] = Math.round(k * n / N) % n; cx[k] = t.px[i]; cz[k] = t.pz[i]; rx[k] = -t.tz[i]; rz[k] = t.tx[i]; lim[k] = Math.max(1, t.w[i] / 2 - 2.1); }
  // rampaya düz ve ortasından gir
  for (const r of t.ramps) if (r.w < 50 || Math.abs(roadTurn(t, r.s, r.len + 34)) < .35) for (let k = 0; k < N; k++) { const d = t.deltaS(r.s, I[k] * t.step); if (d > -14 && d < r.len + 22) lim[k] = Math.min(lim[k], r.w < 50 ? 1.2 : 3); }
  const X = k => cx[k] + rx[k] * a[k], Z = k => cz[k] + rz[k] * a[k], w = k => (k + N) % N;
  for (let it = 0; it < 900; it++) for (let q = 0; q < N; q++) { const k = it & 1 ? N - 1 - q : q, m2 = w(k - 2), m1 = w(k - 1), p1 = w(k + 1), p2 = w(k + 2);
    const gx = X(m2) - 4 * X(m1) + 6 * X(k) - 4 * X(p1) + X(p2), gz = Z(m2) - 4 * Z(m1) + 6 * Z(k) - 4 * Z(p1) + Z(p2);
    const sx = 2 * X(k) - X(m1) - X(p1), sz = 2 * Z(k) - Z(m1) - Z(p1); // biraz da kısalık
    a[k] = clamp(a[k] - ((gx + .12 * sx) * rx[k] + (gz + .12 * sz) * rz[k]) / 6.3, -lim[k], lim[k]); }
  const lat = new Float32Array(n), curv = new Float32Array(n); for (let i = 0; i < n; i++) { const f = i * N / n, k = Math.floor(f) % N; lat[i] = lerp(a[k], a[(k + 1) % N], f - Math.floor(f)); } t.smoothArr(lat, 6);
  const px = i => t.px[i] - t.tz[i] * lat[i], pz = i => t.pz[i] + t.tx[i] * lat[i];
  for (let i = 0; i < n; i++) { const A = (i + n - 3) % n, B = (i + 3) % n, ux = px(i) - px(A), uz = pz(i) - pz(A), vx = px(B) - px(i), vz = pz(B) - pz(i); curv[i] = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz) / ((Math.hypot(ux, uz) + Math.hypot(vx, vz)) / 2); }
  t.smoothArr(curv, 4);
  const idx = s => Math.floor(t.wrapS(s) / t.step) % n;
  return { lat, curv, latAt(s) { const f = t.wrapS(s) / t.step, i = Math.floor(f) % n; return lerp(lat[i], lat[(i + 1) % n], f - Math.floor(f)); }, kAt: s => curv[idx(s)],
    /** [s, s+d] içinde en büyük |eğrilik| */
    maxK(s, d) { let m = 0; for (let i = idx(s), c = Math.ceil(d / t.step); c >= 0; c--, i = (i + 1) % n) m = Math.max(m, Math.abs(curv[i])); return m; },
    /** [s, s+d] içinde toplam dönüş (rad, + sağa) */
    turn(s, d) { let m = 0; for (let i = idx(s), c = Math.round(d / t.step); c > 0; c--, i = (i + 1) % n) m += curv[i] * t.step; return m; } };
}
