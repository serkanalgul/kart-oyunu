// Tek atlas doku (512², 4x4): R = biçim, G = gölgelendirme, B = sıcak çekirdek. Kodla üretilir, oyunlar arası paylaşılır.
import * as THREE from 'three';
import { clamp, smooth as ss } from '../core/util.js';
export const TILE = { puff: 0, puff2: 1, glow: 2, streak: 3, clod: 4, blade: 5, crystal: 6, paper: 7, ring: 8, flakes: 9, bubble: 10, crack: 11, hexring: 12, drop: 13, glint: 14, puff3: 15 };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const fbm = (x, y) => .55 * noise(x, y) + .28 * noise(x * 2.1 + 7, y * 2.1) + .17 * noise(x * 4.3, y * 4.3 + 3);
const hexD = (x, y) => { x = Math.abs(x); y = Math.abs(y); return Math.max(x * .866 + y * .5, y); };
// Karikatür duman: üst üste kürecikler + ince gürültü
function puff(seed) { const b = [[0, 0, .5]]; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + hash(seed, k) * .6, d = .32 + .16 * hash(seed + 3, k); b.push([Math.cos(a) * d, Math.sin(a) * d, .26 + .14 * hash(seed + 9, k)]); }
  return (x, y) => { let f = 0, h = 0; for (const [cx, cy, r] of b) { const q = 1 - ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (q > 0) { const z = Math.sqrt(q) * r; f = 1 - (1 - f) * (1 - Math.min(1, q * 1.3)); if (z > h) h = z; } } const n = fbm(x * 3.2 + seed, y * 3.2); return [clamp(f * (.62 + .6 * n), 0, 1) * ss(1, .72, Math.hypot(x, y)), clamp(.5 + h * .7 + (n - .5) * .35, 0, 1), 0]; }; }
const F = {
  puff: puff(1), puff2: puff(5), puff3: puff(11),
  glow: (x, y) => { const d = Math.hypot(x, y), g = Math.max(0, 1 - d); return [g * g * g * .75 + Math.exp(-d * d * 26) * .4 * (d < 1 ? 1 : 0), 1, Math.exp(-d * d * 22)]; },
  streak: (x, y) => { const u = (x + 1) / 2, w = .1 + .62 * u ** 1.6, t = Math.abs(y) / w, a = Math.max(0, 1 - t * t) * ss(0, .5, u) * ss(1, .84, u); return [a, 1, a * ss(.45, .8, u) * Math.max(0, 1 - t * 1.5)]; }, // baş +x
  clod: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), e = .62 + .2 * noise(a * 1.4 + 8, 2) + .12 * noise(a * 4 + 30, 5); return [ss(e + .05, e - .05, r), clamp(.55 + .45 * (y - x * .4) + (noise(x * 5, y * 5) - .5) * .5, .1, 1), 0]; },
  blade: (x, y) => { let a = 0, g = 0; for (const [o, c, w] of [[-.35, .25, .16], [.1, -.2, .2], [.42, .3, .13]]) { const v = (y + .85) / 1.6, cx = o + c * v * v, ww = w * Math.max(0, 1 - v) ** .6 * ss(-.02, .1, v), k = ss(ww + .04, ww - .02, Math.abs(x - cx)) * (v > 0 && v < 1 ? 1 : 0); if (k > a) { a = k; g = .45 + .55 * v; } } return [a, g, 0]; },
  crystal: (x, y) => { const X = x * 1.15, Y = y * .92, d = hexD(Y, X), a = ss(.86, .8, d), an = Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 3)), f = [.55, .85, 1, .7, .45, .62][((an % 6) + 6) % 6], inner = hexD(Y, X) < .42; return [a, inner ? .95 : f, d > .74 ? .75 : inner ? .25 : 0]; },
  paper: (x, y) => { const b = Math.max(Math.abs(x) / .62, Math.abs(y + .12 * Math.sin(x * 4)) / .8); return [ss(1.03, .95, b), .82 + .18 * Math.sin(y * 5 + x * 2), 0]; },
  ring: (x, y) => { const d = Math.hypot(x, y); return [Math.exp(-(((d - .8) / .07) ** 2)) + .25 * ss(.3, .8, d) * ss(.86, .8, d), 1, Math.exp(-(((d - .8) / .03) ** 2))]; },
  flakes: (x, y) => { let a = 0; for (let k = 0; k < 9; k++) { const cx = hash(k, 1) * 1.4 - .7, cy = hash(k, 2) * 1.4 - .7, r = .08 + .13 * hash(k, 3); a = Math.max(a, ss(r, r * .45, Math.hypot(x - cx, y - cy))); } return [a, 1, 0]; },
  bubble: (x, y) => { const d = Math.hypot(x, y), rim = ss(.55, .86, d) * ss(.92, .87, d), hl = Math.exp(-(((x + .38) / .2) ** 2 + ((y - .42) / .11) ** 2)); return [clamp(rim * .9 + (d < .88 ? .1 : 0) + hl, 0, 1), 1, clamp(hl + ss(.8, .87, d) * ss(.92, .87, d) * .5, 0, 1)]; },
  // "çat": kırık cam gibi asimetrik çatlak kolları (yıldız değil)
  crack: (x, y) => { let a = 0; const d = Math.hypot(x, y); for (const [an, l, b] of [[.35, .95, .22], [1.55, .6, -.3], [2.5, .9, .25], [3.75, .72, -.2], [4.6, .95, .3], [5.6, .5, -.25]]) { const c = Math.cos(an), s = Math.sin(an), u = x * c + y * s, v = -x * s + y * c; if (u < 0 || u > l) continue; const zig = b * (Math.abs(((u * 3.2) % 1) - .5) - .25) * u * 1.3, w = .1 * (1 - u / l) + .012; a = Math.max(a, ss(w + .03, w - .015, Math.abs(v - zig))); } a = Math.max(a, ss(.24, .1, d)); return [a, 1, clamp(a * ss(.75, .1, d) * 1.2, 0, 1)]; },
  hexring: (x, y) => { const d = hexD(x, y); return [Math.exp(-(((d - .74) / .05) ** 2)) + .35 * Math.exp(-(((d - .55) / .025) ** 2)), 1, Math.exp(-(((d - .74) / .025) ** 2))]; },
  drop: (x, y) => { const d = Math.hypot(x, y); return [ss(.8, .7, d), clamp(.45 + .5 * y - .2 * x, 0, 1), Math.exp(-(((x + .25) / .15) ** 2 + ((y - .35) / .12) ** 2))]; },
  // iğne parıltı: tek uzun, eğik ışık çizgisi + çekirdek (dört kollu yıldız değil)
  glint: (x, y) => { const d = Math.hypot(x, y), c = Math.exp(-d * d * 30), l = Math.exp(-((y / .05) ** 2)) * Math.max(0, 1 - Math.abs(x)) ** 2; return [clamp(c + l * .8 + Math.max(0, 1 - d) ** 3 * .25, 0, 1), 1, clamp(c * 1.2 + l * .5, 0, 1)]; },
};
let tex = null;
export function atlas() {
  if (tex) return tex; const T = 128, N = 512, d = new Uint8Array(N * N * 4);
  for (const [name, i] of Object.entries(TILE)) { const f = F[name], ox = (i % 4) * T, oy = (i >> 2) * T; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const e = Math.min(x, y, T - 1 - x, T - 1 - y), r = f((x + .5) / T * 2.12 - 1.06, (y + .5) / T * 2.12 - 1.06), q = ((oy + y) * N + ox + x) * 4, m = e < 3 ? 0 : 1; d[q] = clamp(r[0], 0, 1) * 255 * m; d[q + 1] = clamp(r[1], 0, 1) * 255; d[q + 2] = clamp(r[2], 0, 1) * 255 * m; d[q + 3] = 255; } }
  tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 1; tex.userData.shared = true; tex.needsUpdate = true; return tex;
}
