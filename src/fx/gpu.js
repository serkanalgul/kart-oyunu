// Efektlerin ortak GPU parçaları: kısmi yüklenen halka tampon, sis/ton eşleme uyumlu çıktı.
import * as THREE from 'three';

/** Sabit kapasiteli iç içe tampon. unit = birim başına float. Yazılan aralık(lar) kısmi yüklenir, kare başına nesne üretmez. */
export class DynBuf {
  constructor(cap, unit, stride = unit, instanced = true) {
    this.cap = cap; this.unit = unit; this.a = new Float32Array(cap * unit);
    this.buf = instanced ? new THREE.InstancedInterleavedBuffer(this.a, stride, 1) : new THREE.InterleavedBuffer(this.a, stride); this.buf.setUsage(THREE.DynamicDrawUsage);
    this.r = [{ start: 0, count: 0 }, { start: 0, count: 0 }]; this.lo = [0, 0]; this.hi = [-1, -1];
  }
  attr(g, name, size, off) { g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buf, size, off)); return this; }
  /** i. birim yazıldı */
  mark(i) {
    if (this.buf.updateRanges.length === 0 && this.sent) { this.hi[0] = this.hi[1] = -1; this.sent = false; } // önceki aralıklar GPU'ya gitti
    const { lo, hi } = this;
    if (hi[0] < 0) { lo[0] = hi[0] = i; } else if (i >= lo[0] - 1 && i <= hi[0] + 1) { if (i < lo[0]) lo[0] = i; if (i > hi[0]) hi[0] = i; }
    else if (hi[1] < 0) { lo[1] = hi[1] = i; } else { if (i < lo[1]) lo[1] = i; if (i > hi[1]) hi[1] = i; }
    this.dirty = true;
  }
  /** Kare sonunda bir kez */
  flush() { if (!this.dirty) return; this.dirty = false; this.sent = true; const u = this.buf.updateRanges; u.length = 0; for (let k = 0; k < 2; k++) if (this.hi[k] >= 0) { this.r[k].start = this.lo[k] * this.unit; this.r[k].count = (this.hi[k] - this.lo[k] + 1) * this.unit; u.push(this.r[k]); } this.buf.needsUpdate = true; }
}

export const FOG_V = `varying float vFogD;\n`;
export const FOG_F = /* glsl */`
varying float vFogD;
#ifdef USE_FOG
uniform vec3 fogColor;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif
// col: doğrusal renk, a: örtme, add: 0 normal .. 1 toplamalı (önceden çarpılmış çıktı)
void emitFx(vec3 col, float a, float add) {
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  if (add > .01) gl_FragColor.rgb = col / max(1., max(col.r, max(col.g, col.b))); // ışıklar ton eşlemede solmasın: doygun kalır
  #include <colorspace_fragment>
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float ff = 1. - exp(-fogDensity * fogDensity * vFogD * vFogD);
    #else
      float ff = smoothstep(fogNear, fogFar, vFogD);
    #endif
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ff * (1. - add)); a *= 1. - ff * add;
  #endif
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add));
}
`;
/** Önceden çarpılmış harman: tek çağrıda hem normal hem toplamalı */
export function fxMaterial(uniforms, vertexShader, fragmentShader, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms }, vertexShader, fragmentShader, fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...o });
}
export function mesh(geo, mat, order, name) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; m.name = name; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; return m; }
export function quadGeo(instances) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = instances; return g; }
