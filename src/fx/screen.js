// Ekran uzayı: hız çizgileri + gökyüzü kararması (şimşek). Tek instanced çağrı; etkisizken çizilmez.
import * as THREE from 'three';
import { mesh, quadGeo, fxMaterial } from './gpu.js';
const VS = /* glsl */`
attribute float aId; uniform float uPhase, uAmt, uAspect, uFlash; uniform vec2 uC; varying vec2 vQ; varying float vA, vF;
float h(float x) { return fract(sin(x * 127.1 + 3.7) * 43758.5453); }
void main() { vQ = position.xy; vF = 0.; if (aId < .5) { vF = 1.; vA = uFlash; gl_Position = uFlash > .002 ? vec4(position.xy, 0., 1.) : vec4(2., 2., 2., 1.); return; }
  float s = h(aId), ph = uPhase * (.75 + .5 * h(aId + 9.)) + s * 7., cy = floor(ph), u = ph - cy, r1 = h(aId * 3.1 + cy * 1.7), a = r1 * 6.2832, on = step(h(aId + cy * 2.3 + 40.), .35 + uAmt * .6);
  vec2 d = vec2(cos(a), sin(a)); float edge = 1. / max(abs(d.x) / uAspect, abs(d.y)); // merkezden kenara uzaklık
  float r = edge * mix(.62, 1.35, u * u * .55 + u * .45), len = edge * (.07 + .2 * u) * (.6 + .8 * h(aId + cy)), w = (.0016 + .0042 * h(aId + 5.) ) * (.5 + u);
  vec2 q = d * (r + position.x * len) + vec2(-d.y, d.x) * position.y * w; q.x /= uAspect; gl_Position = vec4(q + uC, 0., 1.);
  vA = on * uAmt * smoothstep(0., .25, u) * (.35 + .65 * h(aId + cy + 77.)); }`;
const FS = /* glsl */`
uniform vec3 uCol, uFlashCol; varying vec2 vQ; varying float vA, vF;
void main() { float a = vA; vec3 c = uCol; if (vF > .5) { c = uFlashCol; a *= smoothstep(-.35, .7, vQ.y) * .85 + .15; } else a *= (1. - vQ.y * vQ.y) * smoothstep(-1., .3, vQ.x) * smoothstep(1., .75, vQ.x) * .5; if (a < .004) discard; gl_FragColor = vec4(c * a, vF > .5 ? a : a * .7); }`;
export class Screen {
  constructor(lines) { const g = quadGeo(lines + 1), id = new Float32Array(lines + 1); for (let i = 0; i <= lines; i++) id[i] = i; g.setAttribute('aId', new THREE.InstancedBufferAttribute(id, 1)); const U = this.u = { uPhase: { value: 0 }, uAmt: { value: 0 }, uAspect: { value: 2 }, uFlash: { value: 0 }, uC: { value: new THREE.Vector2(0, .06) }, uCol: { value: new THREE.Vector3(1, 1, 1) }, uFlashCol: { value: new THREE.Vector3(.03, .02, .1) } };
    this.mesh = mesh(g, fxMaterial(U, VS, FS, { depthTest: false, fog: false }), 1000, 'fx-ekran'); this.flashT = 9; this.peak = 0; }
  flash(p) { if (this.flashT < 2.5) return; this.flashT = 0; this.peak = p; } // art arda çakma yok (ışığa duyarlılık)
  update(dt, amt, aspect, t) { const U = this.u; this.flashT += dt; const f = this.flashT; U.uFlash.value = this.peak * (f < .06 ? f / .06 : f < .27 ? 1 : Math.max(0, 1 - (f - .27) / .22)); U.uAmt.value = amt; U.uPhase.value += dt * (1.6 + amt * 2.2); if (U.uPhase.value > 500) U.uPhase.value -= 500; U.uAspect.value = aspect; this.mesh.visible = amt > .01 || U.uFlash.value > .002 || t < .5; }
}
