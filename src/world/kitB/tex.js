// Canvas dokuları ve gürültü.
import * as THREE from 'three'; import { rng } from '../../core/util.js';
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, { repeat = false, srgb = true, aniso = 8, renderer, mirrorX = false } = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = repeat || repeat === 0 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(aniso, renderer?.capabilities.getMaxAnisotropy() ?? 1); t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
/** Döşenebilir fbm: R kaba, G orta, B ince, A=255 */
export function noiseTexture(size = 256, seed = 3) {
  const out = new Uint8Array(size * size * 4), layer = (cells, r) => { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r(); const o = new Float32Array(size * size), k = cells / size; for (let y = 0; y < size; y++) { const fy = y * k, j = Math.floor(fy), v = fy - j, sv = v * v * (3 - 2 * v), a = j % cells * cells, b = (j + 1) % cells * cells; for (let x = 0; x < size; x++) { const fx = x * k, i = Math.floor(fx), u = fx - i, su = u * u * (3 - 2 * u), i1 = (i + 1) % cells; const p = g[a + i] + (g[a + i1] - g[a + i]) * su, q = g[b + i] + (g[b + i1] - g[b + i]) * su; o[y * size + x] = p + (q - p) * sv; } } return o; };
  const r = rng(seed), L = [4, 8, 16, 32, 64, 128].map(c => layer(c, r)); for (let i = 0; i < size * size; i++) { out[i * 4] = 255 * (L[0][i] * .5 + L[1][i] * .3 + L[2][i] * .2); out[i * 4 + 1] = 255 * (L[2][i] * .5 + L[3][i] * .3 + L[4][i] * .2); out[i * 4 + 2] = 255 * (L[4][i] * .55 + L[5][i] * .45); out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Zemine benek/kir serper (dikeyde döşenir) */
export function speckle(x, w, h, n, r, cols, s0 = 1, s1 = 3, a0 = .05, a1 = .25) { for (let i = 0; i < n; i++) { x.globalAlpha = a0 + r() * (a1 - a0); x.fillStyle = cols[r() * cols.length | 0]; const s = s0 + r() * (s1 - s0); x.fillRect(r() * w, r() * h, s, s * (.5 + r())); } x.globalAlpha = 1; }
/** Sarmalı yumuşak leke */
export function blob(x, w, h, cx, cy, rx, ry, col, a) { for (const oy of [-h, 0, h]) { if (cy + oy + ry < 0 || cy + oy - ry > h) continue; x.save(); x.translate(cx, cy + oy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); } }
export const FONT = '"Arial Black","Avenir Next Heavy","Helvetica Neue",Arial,sans-serif';
export function fitText(x, s, w, size, { weight = 900, font = FONT, sx = 1 } = {}) { x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `${weight} ${size}px ${font}`; size -= 2; } while (size > 8 && x.measureText(s).width > w); return size; }
/** Neon tüp yazı: hale + renkli kontur + beyaz öz */
export function neonText(x, s, cx, cy, w, size, col, core = '#ffffff') { fitText(x, s, w, size); x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = size * .35; x.strokeStyle = col; x.lineWidth = size * .16; x.strokeText(s, cx, cy); x.shadowBlur = size * .12; x.fillStyle = core; x.fillText(s, cx, cy); x.shadowBlur = 0; }
export function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
/** px dikdörtgen -> [u0,v0,u1,v1] (v yukarı) */
export const uvr = (a, b, w, h, W, H = W, pad = 1) => [(a + pad) / W, 1 - (b + h - pad) / H, (a + w - pad) / W, 1 - (b + pad) / H];
