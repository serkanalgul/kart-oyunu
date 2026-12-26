// Gökyüzü kubbesi, uzak dağ halkaları, balonlar.
import * as THREE from 'three';
import { HAZE, disp } from './mat.js'; import { Tpl, lin, mix3 } from './geo.js'; import { ridge, fbm, vnoise } from './noise.js'; import { clamp, smooth, lerp } from '../../core/util.js';
/** c:{top, mid, sun}. Ufuk = sis rengi (ekran uzayı), kusursuz birleşir. */
export function skyDome(U, clouds, { top, mid, sun = '#fff6d8', cloudAmt = 1 }) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, uniforms: { ...U, uTop: { value: disp(top) }, uMid: { value: disp(mid) }, uSun: { value: disp(sun) }, uCl: { value: clouds }, uCA: { value: cloudAmt } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*vec4(mat3(modelViewMatrix)*position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uTop, uMid, uSun; uniform sampler2D uCl; uniform float uTime, uCA; ${HAZE}
 void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 hz = hazeCol(d); vec3 c = mix(hz, uMid, smoothstep(0., .22, y)); c = mix(c, uTop, smoothstep(.12, .75, y));
  float s = max(dot(d, uSunDir), 0.); c += uSun*(pow(s, 9.)*.13 + pow(s, 60.)*.25); c = mix(c, vec3(1.,.99,.93), smoothstep(.9975, .9986, s));
  float az = atan(d.z, d.x)*.15915; float el = d.y/.62; if (el > 0. && el < 1.) { vec2 uv = vec2(az*2. + uTime*.0009, el); vec4 k = texture2DGradEXT(uCl, uv, vec2(dFdx(d.x)+dFdx(d.z), 0.)*.3, vec2(0., dFdy(d.y))*1.6); k.rgb /= max(k.a, .001); k.rgb += uSun*pow(s, 6.)*.22; float a = k.a*uCA*smoothstep(1., .8, el)*smoothstep(.0, .06, el); c = mix(c, mix(k.rgb, hz, .55*(1.-smoothstep(0., .3, y))), a); }
  gl_FragColor = vec4(c, 1.); }`.replace('texture2DGradEXT', 'textureGrad') });
  clouds.premultiplyAlpha = true; const g = new THREE.SphereGeometry(10, 24, 16); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 10; o.name = 'gok'; o.matrixAutoUpdate = false; return o;
}
/** Uzak halka: layers [{r, h, base, top, snow?, mesa?, seed, freq, haze}] tek ağ, ışığı pişmiş köşe renkleri (ekran uzayı) */
export function farRing(center, layers, sunDir, fogHex, seg = 160) {
  const pos = [], col = [], idx = [], fog = disp(fogHex).toArray(), hx = h => disp(h).toArray(), mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (const L of layers) { const rows = L.rows ?? 6, b = pos.length / 3, S = L.seg ?? seg, H = (a, u) => { const x = Math.cos(a) * L.freq + 40, z = Math.sin(a) * L.freq + 40; if (L.mesa) { const v = fbm(x, z, 3, L.seed), st = smooth(.44, .5, v) * .62 + smooth(.56, .6, v) * .38; const pf = u < .3 ? u / .3 * .34 : u < .45 ? lerp(.34, .62, (u - .3) / .15) : u < .6 ? .64 : u < .75 ? lerp(.64, .98, (u - .6) / .15) : 1; return st * L.h * pf * (.92 + .16 * vnoise(x * 2.6, z * 2.6, 5)) + 3 * u; } const R = ridge(x, z, L.oct ?? 5, L.seed); return L.h * (Math.pow(R, 1.35) * 1.05 + .1) * Math.pow(u, .85) * (.8 + .4 * vnoise(a * 9 + 50, u * 5, L.seed + 3)); };
    const base = hx(L.base), top = hx(L.top), snow = L.snow ? hx(L.snow) : null, sh = L.shade ? hx(L.shade) : null;
    const P = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= rows; j++) { const a = i % S / S * Math.PI * 2, u = j / rows, rr = L.r + u * (L.d ?? 90) + (L.mesa ? 0 : 26 * (vnoise(a * 14 + 60, u * 4, 2) - .5)); P.push([center[0] + Math.cos(a) * rr, (L.y ?? -8) + H(a, u), center[1] + Math.sin(a) * rr]); }
    const at = (i, j) => P[i * (rows + 1) + j];
    for (let i = 0; i <= S; i++) for (let j = 0; j <= rows; j++) { const p = at(i, j), a = at((i - 1 + S) % S, j), c = at((i + 1) % S, j), d = at(i, Math.max(0, j - 1)), e = at(i, Math.min(rows, j + 1)); const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - d[0], vy = e[1] - d[1], vz = e[2] - d[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; let s = 1; if (ny < 0) s = -1; const li = clamp((nx * sunDir.x + ny * sunDir.y + nz * sunDir.z) / l * s * 1.1 + .12, 0, 1), hh = p[1] - (L.y ?? -8); let k = mx(base, top, clamp(hh / L.h, 0, 1)); 
      if (snow) { const t = smooth(L.snowAt - .08, L.snowAt + .1, hh / L.h + (vnoise(i * .9, j * 1.7, 9) - .5) * .3); k = mx(k, snow, t); } k = mx(sh ? mx(k, sh, .62) : k.map(v => v * .62), k, li); k = mx(k, fog, clamp(L.haze + (1 - j / rows) * (L.lowHaze ?? .25), 0, 1)); pos.push(...p); col.push(...k); }
    for (let i = 0; i < S; i++) for (let j = 0; j < rows; j++) { const q = b + i * (rows + 1) + j; idx.push(q, q + 1, q + rows + 1, q + 1, q + rows + 2, q + rows + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const mesaB = layers.some(l => l.mesa); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; varying vec3 vC, vP; void main(){ vC = color; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vC, vP; void main(){ ${mesaB ? 'float y = vP.y + sin(vP.x*.021)*4. + sin(vP.z*.027)*4.; float b = smoothstep(.3,.5,abs(fract(y*.055)-.5)*1.9)*.6 + smoothstep(.7,.9,abs(fract(y*.021+.3)-.5)*2.)*.7; gl_FragColor = vec4(vC*(1.05-.13*b),1.);' : 'gl_FragColor = vec4(vC,1.);'} }` })); m.name = 'uzak'; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 5; return m;
}
/** Sıcak hava balonları: tek InstancedMesh, yavaş süzülür */
export function balloons(mat, list) {
  const t = new Tpl(), pal = ['#ffffff', '#ffffff', '#ffe08a'], R = 7; const g = new THREE.LatheGeometry([[0, 15.4], [2.4, 15], [4.9, 13.3], [6.6, 10.6], [7, 8], [6.4, 5.2], [4.8, 2.4], [3, .2], [1.7, -1.6]].map(p => new THREE.Vector2(...p)), 16);
  t.add(g, new THREE.Matrix4(), (x, y, z) => { const k = Math.floor((Math.atan2(z, x) / 6.2832 + .5) * 16 + .02) % 2; const a = .62 + .38 * smooth(-2, 13, y); return y > 11.2 || (y > 5.6 && y < 7.4) ? [a, a * .93, a * .75] : k ? [.9 * a, .9 * a, .9 * a] : [a * .42, a * .42, a * .46]; });
  t.box(2.2, 1.6, 2.2, 0, -6, 0, '#a8672f', {}); t.box(2.5, .3, 2.5, 0, -4.5, 0, '#6b3a17'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) t.beam([a, -4.4, b], [a * 1.5, -1.2, b * 1.5], .1, .1, '#5a4028');
  const geo = t.geometry(), m = new THREE.InstancedMesh(geo, mat, list.length), q = new THREE.Matrix4(); list.forEach((b, i) => { m.setColorAt(i, new THREE.Color(b.c)); }); m.frustumCulled = false; m.name = 'balon';
  m.userData.tick = time => { list.forEach((b, i) => { q.makeRotationY(b.p + time * .05).scale(S1.setScalar(b.s ?? 1)).setPosition(b.x + Math.sin(time * .03 + b.p) * 14, b.y + Math.sin(time * .22 + b.p * 3) * 2.5, b.z + Math.cos(time * .027 + b.p) * 14); m.setMatrixAt(i, q); }); m.instanceMatrix.needsUpdate = true; }; m.userData.tick(0); return m;
}
const S1 = new THREE.Vector3();
