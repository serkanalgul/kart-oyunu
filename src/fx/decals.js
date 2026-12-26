// Yere yatan lekeler: temas gölgesi, kart altı ışığı, halkalar, patlama ışığı. Tek çağrı.
import { DynBuf, fxMaterial, FOG_V, FOG_F, mesh, quadGeo } from './gpu.js';
export const DK = { shadow: 0, ring: 1, glow: 2, dust: 3, hex: 4, rays: 5 };
const VS = /* glsl */`
attribute vec4 aP, aN, aC, aS, aX; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying vec3 vK;
${FOG_V}
void main() { float age = uTime - aP.w, u = age / aN.w; vQ = position.xy; vC = vec4(0.); vK = vec3(0.); vFogD = 0.;
  if (age < 0. || u >= 1. || aC.a <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float g = 1. - pow(1. - u, 3.), s = mix(aS.x, aS.y, g); vec3 n = normalize(aN.xyz), f = vec3(sin(aS.w), 0., cos(aS.w)), r = normalize(cross(n, f)); f = cross(r, n);
  vec3 mvd = vec3(aX.z, 0., aX.w) * age; mvd.y = -(n.x * mvd.x + n.z * mvd.z) / max(n.y, .3);
  vec3 p = aP.xyz + mvd + r * position.x * s * aX.x + f * position.y * s + n * .05; vec4 mv = viewMatrix * vec4(p, 1.); mv.xyz *= .997; gl_Position = projectionMatrix * mv; vFogD = -mv.z;
  vC = vec4(aC.rgb, aC.a * (1. - u) * (1. - u * .3)); vK = vec3(aS.z, aX.y, u); }`;
const FS = /* glsl */`
varying vec2 vQ; varying vec4 vC; varying vec3 vK;
${FOG_F}
float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(vec2(mod(i, 14.), 1.)), h(vec2(mod(i + 1., 14.), 1.)), f); }
void main() { float d = length(vQ), a = 0., k = vK.x, w; vec3 c = vC.rgb;
  if (k < .5) { vec2 q = max(abs(vQ) - vec2(.42, .5), 0.) / vec2(.58, .5); a = 1. - smoothstep(0., 1., length(q)); a *= a * (3. - 2. * a) * .4 + .6; }
  else if (k < 1.5) { w = mix(.16, .05, vK.z); a = smoothstep(.95 - 2.4 * w, .95 - w, d) * smoothstep(1., .95 - w * .4, d) + .18 * smoothstep(.2, .9, d) * step(d, .92); }
  else if (k < 2.5) { a = max(0., 1. - d); a *= a; }
  else if (k < 3.5) { float an = atan(vQ.y, vQ.x) / 6.2832 * 14., r = .8 + .16 * n1(an + 14.); w = mix(.3, .2, vK.z); a = smoothstep(r - w, r - w * .4, d) * smoothstep(r + .04, r - w * .3, d); }
  else if (k < 4.5) { vec2 q = abs(vQ); d = max(q.x * .866 + q.y * .5, q.y); w = mix(.14, .05, vK.z); a = smoothstep(.84 - 2.2 * w, .84 - w, d) * smoothstep(.86, .84 - w * .4, d) + .2 * smoothstep(.1, .84, d) * step(d, .84); }
  else { float an = atan(vQ.y, vQ.x) / 6.2832 * 14.; a = max(0., 1. - d); a *= a * (.5 + 1.1 * n1(an + 14.)); }
  a *= vC.a; if (a < .004) discard; emitFx(c, min(a, 1.), vK.y); }`;
export class Decals {
  constructor(cap, live, order) { this.cap = cap; this.live = live; this.head = live; const b = this.b = new DynBuf(cap, 20), g = quadGeo(cap); ['aP', 'aN', 'aC', 'aS', 'aX'].forEach((n, i) => b.attr(g, n, 4, i * 4)); this.uTime = { value: 0 }; this.t = 0;
    this.mesh = mesh(g, fxMaterial({ uTime: this.uTime }, VS, FS, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), order, 'fx-leke'); }
  put(kind, x, y, z, up, s0, s1, life, c, alpha, { add = 1, yaw = 0, aspect = 1 } = NONE, vx = 0, vz = 0) { const i = this.head; if (++this.head >= this.cap) this.head = this.live; this.set(i, kind, x, y, z, up, s0, s1, life, c, alpha, add, yaw, aspect, vx, vz); }
  set(i, kind, x, y, z, up, s0, s1, life, c, alpha, add, yaw, aspect, vx = 0, vz = 0) { const a = this.b.a, o = i * 20; if (alpha <= .004) { if (a[o + 11] !== 0) { a[o + 11] = 0; this.b.mark(i); } return; }
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = this.t; a[o + 4] = up.x; a[o + 5] = up.y; a[o + 6] = up.z; a[o + 7] = life; a[o + 8] = c[0]; a[o + 9] = c[1]; a[o + 10] = c[2]; a[o + 11] = alpha; a[o + 12] = s0; a[o + 13] = s1; a[o + 14] = kind; a[o + 15] = yaw; a[o + 16] = aspect; a[o + 17] = add; a[o + 18] = vx; a[o + 19] = vz; this.b.mark(i); }
  begin(t) { this.t = this.uTime.value = t; }
  end() { this.b.flush(); }
}
const NONE = {};
