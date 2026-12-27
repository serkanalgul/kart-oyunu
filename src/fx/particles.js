// GPU parçacık havuzu: işlemci yalnız doğumu yazar; hareket, boy, sönme köşe gölgelendiricisinde.
import { DynBuf, fxMaterial, FOG_V, FOG_F, mesh, quadGeo } from './gpu.js';
import { TILE, atlas } from './atlas.js';
const VS = /* glsl */`
attribute vec4 aP, aV, aC, aS, aM, aX; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying vec4 vK; varying float vS;
${FOG_V}
void main() {
  float age = uTime - aP.w, u = age / aV.w; vUv = vec2(0.); vC = vec4(0.); vK = vec4(0.); vFogD = 0.; vS = 1.;
  if (age < 0. || u >= 1. || aC.a <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float k = max(aM.x, .001), e = exp(-k * age); vec3 vel = aV.xyz * e, p = aP.xyz + aV.xyz * (1. - e) / k; float f = 1. / (1. + k * .5 * age); // sürtünmeli yerçekimi (yaklaşık)
  p.y += .5 * aM.y * age * age * f; vel.y += aM.y * age * f; bool rest = p.y < aX.x; if (rest) { p.y = aX.x; vel.y = 0.; }
  float mode = floor(aM.w + .5), grow = 1. - (1. - u) * (1. - u), size = mix(aS.x, aS.y, grow);
  if (aX.w > .5) p.y = max(p.y, aX.x + size * .7); // duman yere gömülüp düz kesilmesin
  if (mode > 1.5) p.xz += sin(vec2(1.7, 2.3) * age * 1.6 + aS.z * 3.) * .35 * min(1., age);
  vec4 mv = viewMatrix * vec4(p, 1.); vec2 q = position.xy; float rot = aS.z + aS.w * age, shade = 1.;
  if (mode > .5 && mode < 1.5) { // hıza hizalı çizgi
    vec3 vv = (viewMatrix * vec4(vel, 0.)).xyz; vec2 d = vv.xy - mv.xy / mv.z * vv.z; float l = length(d); l = min(l, 34.); d = l > .001 ? d / l : vec2(1., 0.);
    q = d * q.x * (size + l * aX.z * min(1., age * 14.)) + vec2(-d.y, d.x) * q.y * size; }
  else { if (mode > 1.5) { float t = cos(rot * 2.3 + aS.z * 9.); q.x *= abs(t) * .92 + .08; shade = .72 + .5 * t * t; if (rest) shade = 1.; }
    float c = cos(rot), s = sin(rot); q = mat2(c, s, -s, c) * q * size; }
  if ((mode < .5 || aX.w > .01) && aX.x > -9e3) vS = (p.y + dot(viewMatrix[1].xy, q) - aX.x) / (size * .6 + .05); // zemine yumuşak geçiş
  mv.xy += q; gl_Position = projectionMatrix * mv; vFogD = -mv.z;
  float near = smoothstep(.9, 3.2 + (aX.w > .01 ? aX.z * .3 : 0.), -mv.z - (aX.w > .01 ? aX.z : 0.)); // kameraya yapışan dev kareler yok: dolgu ucuz
  if (near <= 0.) gl_Position = vec4(2., 2., 2., 1.);
  float tile = floor(aM.z + .5), er = aX.w, fade = er > .01 ? smoothstep(0., .1, u) * (1. - smoothstep(.45, 1., u) * .85) : 1. - u * u * u;
  vUv = (vec2(mod(tile, 4.), floor(tile / 4.)) + (position.xy / 1.06) * .5 + .5) / 4.;
  vC = vec4(aC.rgb * shade, aC.a * fade * near); vK = vec4(aX.y, er * smoothstep(.15, 1., u) * .8, q.y / max(size, .001), er);
}`;
const FS = /* glsl */`
uniform sampler2D uTex; varying vec2 vUv; varying vec4 vC; varying vec4 vK; varying float vS;
${FOG_F}
void main() {
  vec4 t = texture2D(uTex, vUv); float a = t.r; vec3 c = vC.rgb;
  if (vK.w > .01) { a = smoothstep(vK.y, vK.y + .55, a) * 1.12; c *= .62 + .3 * t.g + .22 * vK.z; } else c *= mix(t.g, 1., vK.x);
  a *= vC.a * clamp(vS, 0., 1.); if (a < .004) discard;
  c = mix(c, vec3(1.) * max(1., max(c.r, max(c.g, c.b))), t.b * .34);
  emitFx(c, a, vK.x);
}`;
/** Hazır ayar. add: 0 örter .. 1 ışık; erode>0: duman gibi eriyerek kaybolur; mode 0 düz, 1 hız çizgisi, 2 taklalı kâğıt */
export const preset = o => ({ tile: TILE.puff, life: .6, lifeR: .3, s0: .2, s1: .6, drag: 2, grav: 0, mode: 0, add: 0, stretch: 0, erode: 0, spin: 1, rot: 6.283, ...o });
export class Particles {
  constructor(cap, live, order, name, rand) {
    this.cap = cap; this.live = live; this.head = live; this.rand = rand; this.alive = true; const b = this.b = new DynBuf(cap, 24), g = quadGeo(cap);
    ['aP', 'aV', 'aC', 'aS', 'aM', 'aX'].forEach((n, i) => b.attr(g, n, 4, i * 4)); this.uTime = { value: 0 }; this.t = 0; this.glowAdd = 1;
    this.mesh = mesh(g, fxMaterial({ uTime: this.uTime, uTex: { value: null } }, VS, FS), order, name); this.mesh.material.uniforms.uTex.value = atlas();
  }
  /** c: [r,g,b] doğrusal. back: kare içi geçmişte doğum (sn) -> akış eşit dağılır */
  emit(P, x, y, z, vx, vy, vz, c, alpha = 1, scale = 1, floor = -1e4, back = 0, slot = -1) {
    const R = this.rand; let i = slot; if (i < 0) { i = this.head; if (++this.head >= this.cap) this.head = this.live; }
    const a = this.b.a, o = i * 24; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = this.t - back; a[o + 4] = vx; a[o + 5] = vy; a[o + 6] = vz; a[o + 7] = P.life * (1 + (R() - .5) * 2 * P.lifeR);
    a[o + 8] = c[0]; a[o + 9] = c[1]; a[o + 10] = c[2]; a[o + 11] = alpha; const k = scale * (.8 + .4 * R()); a[o + 12] = P.s0 * k; a[o + 13] = P.s1 * k; a[o + 14] = P.rot * (R() - .5); a[o + 15] = P.spin * (R() * 2 - 1);
    a[o + 16] = P.drag; a[o + 17] = P.grav; a[o + 18] = P.tile; a[o + 19] = P.mode; a[o + 20] = floor; a[o + 21] = P.add; a[o + 22] = P.stretch; a[o + 23] = P.erode; this.b.mark(i);
  }
  /** Sürekli parıltı yuvası (0..live-1): her kare yeniden yazılır; alpha 0 kapatır */
  glow(slot, x, y, z, size, c, alpha, tile = TILE.glow) { const a = this.b.a, o = slot * 24; if (alpha <= .004) { if (a[o + 11] !== 0) { a[o + 11] = 0; this.b.mark(slot); } return; }
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = this.t; a[o + 4] = a[o + 5] = a[o + 6] = 0; a[o + 7] = 1e3; a[o + 8] = c[0]; a[o + 9] = c[1]; a[o + 10] = c[2]; a[o + 11] = alpha; a[o + 12] = a[o + 13] = size; a[o + 14] = a[o + 15] = 0; a[o + 16] = 1; a[o + 17] = 0; a[o + 18] = tile; a[o + 19] = 0; a[o + 20] = -1e4; a[o + 21] = this.glowAdd; a[o + 22] = a[o + 23] = 0; this.b.mark(slot); }
  begin(t) { this.t = this.uTime.value = t; }
  end() { this.b.flush(); }
}
