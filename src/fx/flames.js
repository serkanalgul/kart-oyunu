// Egzoz alevi: arkadan bakınca da dolgun görünen iki katmanlı döner yüzey, tek instanced çağrı.
import * as THREE from 'three';
import { DynBuf, fxMaterial, FOG_V, FOG_F, mesh } from './gpu.js';
const VS = /* glsl */`
attribute vec4 aP, aD, aC, aH; attribute vec3 aL; uniform float uTime; varying vec4 vC; varying vec3 vH, vN, vV; varying vec4 vU; varying float vAx;
${FOG_V}
void main() { vC = aC; vH = aH.rgb; vN = vV = vec3(0.); vU = vec4(0.); vFogD = 0.; vAx = 0.; if (aD.w <= .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float u = aL.x, an = aL.y, lay = aL.z, sd = aH.w; vec3 d = normalize(aD.xyz), r = normalize(cross(d, vec3(0., 1., .01))), up = cross(r, d);
  float fl = .86 + .14 * sin(uTime * 61. + sd * 7.) * sin(uTime * 37. + sd * 3.), L = aD.w * (lay > .5 ? .58 : 1.) * fl, R = aP.w * (lay > .5 ? .56 : 1.);
  float prof = mix(.62, 1., smoothstep(0., .2, u)) * pow(max(0., 1. - u), .62) * (1. + .16 * sin(u * 15. - uTime * 46. + sd) * u);
  vec3 rd = r * cos(an) + up * sin(an); vec2 sway = vec2(sin(uTime * 23. + u * 5. + sd * 5.), sin(uTime * 29. + u * 6. + sd * 2.)) * u * u * .16 * R * 4.;
  vec3 p = aP.xyz + d * u * L + rd * prof * R + r * sway.x + up * sway.y; vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vFogD = -mv.z;
  vN = (viewMatrix * vec4(normalize(rd + d * .35), 0.)).xyz; vV = -mv.xyz; vAx = abs(dot(normalize((viewMatrix * vec4(d, 0.)).xyz), normalize(vV))); vU = vec4(u, an, lay, uTime * 5.5 + sd * 4.); }`;
const FS = /* glsl */`
varying vec4 vC; varying vec3 vH, vN, vV; varying vec4 vU; varying float vAx;
${FOG_F}
void main() { float f = abs(dot(normalize(vN), normalize(vV))), u = vU.x; float n = .5 + .5 * sin(vU.y * 3. + u * 7. - vU.w * 2.3) * sin(vU.y * 2. - u * 11. + vU.w * 3.1);
  f = min(1., f + vAx * vAx * .75); float a = pow(f, 1.4) * (1. - smoothstep((vU.z > .5 ? .5 : .25) + .3 * n, 1., u)); vec3 c = mix(vH, vC.rgb, smoothstep(0., vU.z > .5 ? .95 : .45, u + (1. - f) * .35));
  if (vU.z > .5) a *= .75 + .45 * smoothstep(.2, .9, sin(u * 21. - vU.w * 1.5)); a *= vC.a; if (a < .004) discard; emitFx(c, min(a, 1.), GLOW); }`;
export class Flames {
  constructor(n, order, glow = 1) { this.n = n; const g = new THREE.InstancedBufferGeometry(), v = [], ix = [], SU = 7, SA = 9; for (let l = 0; l < 2; l++) { const o = v.length / 3; for (let i = 0; i <= SU; i++) for (let j = 0; j <= SA; j++) v.push(i / SU, j / SA * Math.PI * 2, l); for (let i = 0; i < SU; i++) for (let j = 0; j < SA; j++) { const a = o + i * (SA + 1) + j; ix.push(a, a + 1, a + SA + 1, a + 1, a + SA + 2, a + SA + 1); } }
    const L = new THREE.BufferAttribute(new Float32Array(v), 3); g.setAttribute('aL', L); g.setAttribute('position', L); g.setIndex(ix); g.instanceCount = n; const b = this.b = new DynBuf(n, 16); ['aP', 'aD', 'aC', 'aH'].forEach((k, i) => b.attr(g, k, 4, i * 4)); this.uTime = { value: 0 }; this.mesh = mesh(g, fxMaterial({ uTime: this.uTime }, VS, FS, { side: THREE.DoubleSide, defines: { GLOW: glow.toFixed(2) } }), order, 'fx-alev'); }
  set(i, x, y, z, dx, dy, dz, len, rad, c, alpha, hot) { const a = this.b.a, o = i * 16; if (len <= .02) { if (a[o + 7] !== 0) { a[o + 7] = 0; this.b.mark(i); } return; } a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = rad; a[o + 4] = dx; a[o + 5] = dy; a[o + 6] = dz; a[o + 7] = len; a[o + 8] = c[0]; a[o + 9] = c[1]; a[o + 10] = c[2]; a[o + 11] = alpha; a[o + 12] = hot[0]; a[o + 13] = hot[1]; a[o + 14] = hot[2]; a[o + 15] = i * 1.37; this.b.mark(i); }
  begin(t) { this.uTime.value = t; }
  end() { this.b.flush(); }
}
