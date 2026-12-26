// Şerit ağları: lastik izi (yere yatık) ve ışık izi/yıldırım (kameraya dönük). Ortak halka tampon, tür başına tek çağrı.
import * as THREE from 'three';
import { DynBuf, fxMaterial, FOG_V, FOG_F, mesh } from './gpu.js';
const ST = 16; // köşe başına: konum3 doğum | teğet3 ömür | renk3 alfa | kenar yarıGenişlik tür v
const VS = /* glsl */`
attribute vec4 aP, aT, aC, aE; uniform float uTime; varying vec4 vC; varying vec4 vE;
${FOG_V}
void main() { float u = (uTime - aP.w) / aT.w; vC = vec4(0.); vE = aE; vFogD = 0.; if (aT.w <= 0. || u >= 1.) u = 1.;
  vec3 p = aP.xyz;
  #ifdef FACING
    vec3 side = cross(aT.xyz, cameraPosition - p); side = side / max(length(side), .0001); float w = aE.y * (aE.z > .5 ? 1. - u * .6 : 1. - u * .75);
    p += side * aE.x * w; float cd = distance(cameraPosition, p); vC = vec4(aC.rgb, aC.a * (aE.z > .5 ? (1. - u) * (.75 + .25 * sin(uTime * 90. + aE.w)) : (1. - u) * (1. - u)) * smoothstep(1.6, 4.5, cd));
  #else
    vC = vec4(aC.rgb, aC.a * (1. - smoothstep(.45, 1., u)));
  #endif
  vec4 mv = viewMatrix * vec4(p, 1.);
  #ifndef FACING
    mv.xyz *= .998;
  #endif
  gl_Position = projectionMatrix * mv; vFogD = -mv.z; }`;
const FS = /* glsl */`
varying vec4 vC; varying vec4 vE;
${FOG_F}
void main() { float e = abs(vE.x), a; vec3 c = vC.rgb;
  #ifdef FACING
    float core = smoothstep(.55, .0, e); a = pow(max(0., 1. - e), 1.6) + core * .5; c /= max(1., max(c.r, max(c.g, c.b))); c = mix(c, vec3(1.), core * core * (vE.z > .5 ? .95 : .3)); a = min(1., a * vC.a); if (a < .004) discard; emitFx(c, a, GLOW);
  #else
    float tr = .88 + .12 * smoothstep(.15, .35, abs(fract(vE.w * 2.2) - .5)) ; float gr = .72 + .28 * cos(vE.x * 9.4); a = smoothstep(1., .72, e) * vC.a * tr * gr; if (a < .01) discard; emitFx(c, a, 0.);
  #endif
}`;
export class Strips {
  constructor(cap, facing, order, glow = 1) { this.cap = cap; this.head = 0; const b = this.b = new DynBuf(cap, ST * 4, ST, false), g = new THREE.BufferGeometry(); ['aP', 'aT', 'aC', 'aE'].forEach((n, i) => b.attr(g, n, 4, i * 4)); b.attr(g, 'position', 3, 0);
    const ix = cap * 4 > 65535 ? new Uint32Array(cap * 6) : new Uint16Array(cap * 6); for (let i = 0; i < cap; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1));
    this.uTime = { value: 0 }; this.t = 0; this.mesh = mesh(g, fxMaterial({ uTime: this.uTime }, VS, FS, { side: THREE.DoubleSide, defines: facing ? { FACING: '', GLOW: glow.toFixed(2) } : {}, polygonOffset: !facing, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), order, facing ? 'fx-isikizi' : 'fx-lastikizi'); }
  alloc() { const i = this.head; this.head = (this.head + 1) % this.cap; return i; }
  vert(o, x, y, z, birth, tx, ty, tz, life, c, al, e, w, kind, v) { const a = this.b.a; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = birth; a[o + 4] = tx; a[o + 5] = ty; a[o + 6] = tz; a[o + 7] = life; a[o + 8] = c[0]; a[o + 9] = c[1]; a[o + 10] = c[2]; a[o + 11] = al; a[o + 12] = e; a[o + 13] = w; a[o + 14] = kind; a[o + 15] = v; }
  /** Kameraya dönük tek parça (yıldırım vb.) */
  seg(x0, y0, z0, x1, y1, z1, w0, w1, life, c, al, delay = 0) { const i = this.alloc(), o = i * ST * 4, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1, b = this.t + delay, k = i * 1.7; for (let e = 0; e < 2; e++) { this.vert(o + e * ST, x0, y0, z0, b, dx / l, dy / l, dz / l, life, c, al, e * 2 - 1, w0, 1, k); this.vert(o + (2 + e) * ST, x1, y1, z1, b, dx / l, dy / l, dz / l, life, c, al, e * 2 - 1, w1, 1, k); } this.b.mark(i); }
  begin(t) { this.t = this.uTime.value = t; }
  end() { this.b.flush(); }
}
/** Bir noktayı izleyen şerit. flat: yere yatık (yan vektör verilir) */
export class Trail {
  constructor(strips, flat) { this.s = strips; this.flat = flat; this.on = false; this.q = -1; this.A = new Float64Array(12); this.v = 0; }
  stop() { this.on = false; }
  /** sx,sz: yatık izde yan birim vektör (sy: yükseklik farkı). minLen: parça boyu */
  add(x, y, z, sx, sy, sz, w, life, c, al, minLen = .5) {
    const A = this.A, S = this.s, t = S.t; if (this.on && Math.hypot(x - A[0], z - A[2]) > 7) this.on = false;
    if (!this.on) { this.on = true; A[0] = x; A[1] = y; A[2] = z; A[3] = sx; A[4] = sy; A[5] = sz; A[6] = t; A[7] = 0; A[8] = w; A[9] = 0; this.q = S.alloc(); return; }
    let dx = x - A[0], dy = y - A[1], dz = z - A[2]; const l = Math.hypot(dx, dy, dz); if (l < .02) return; const v1 = this.v + l;
    if (!this.flat) { dx /= l; dy /= l; dz /= l; if (A[9] === 0) { A[3] = dx; A[4] = dy; A[5] = dz; A[9] = 1; } }
    const o = this.q * ST * 4; for (let e = 0; e < 2; e++) { const k = e * 2 - 1;
      if (this.flat) { S.vert(o + e * ST, A[0] + A[3] * k * A[8], A[1] + A[4] * k * A[8], A[2] + A[5] * k * A[8], A[6], 0, 1, 0, life, c, A[7], k, A[8], 0, this.v); S.vert(o + (2 + e) * ST, x + sx * k * w, y + sy * k * w, z + sz * k * w, t, 0, 1, 0, life, c, al, k, w, 0, v1); }
      else { S.vert(o + e * ST, A[0], A[1], A[2], A[6], A[3], A[4], A[5], life, c, A[7], k, A[8], 0, this.v); S.vert(o + (2 + e) * ST, x, y, z, t, dx, dy, dz, life, c, al, k, w, 0, v1); } }
    S.b.mark(this.q); if (l >= minLen) { A[0] = x; A[1] = y; A[2] = z; if (this.flat) { A[3] = sx; A[4] = sy; A[5] = sz; } else { A[3] = dx; A[4] = dy; A[5] = dz; } A[6] = t; A[7] = al; A[8] = w; this.v = v1 % 1000; this.q = S.alloc(); }
  }
}
