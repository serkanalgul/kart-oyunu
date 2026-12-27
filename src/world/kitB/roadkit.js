// Yol, kerb, bariyer, rampa, hızlanma şeridi, viraj panosu, tak, seyirci: iki pistin ortak parçaları.
import * as THREE from 'three'; import { Geo, lin, mul } from './geo.js'; import { shFrag, FOG_GLSL, patch } from './mats.js'; import { rng } from '../../core/util.js';
export const EDGE = { sh: [.01, .30], kerb: [.34, .46], wall: [.50, .72], skirt: [.76, .99] }; // kenar atlasında u aralıkları
/** Yol çevresi sorguları: koridora uzaklık (tüm parçalar), en yakın örnek */
export function corridor(track, skip = null) {
  const cell = 20, map = new Map(), key = (i, j) => (i + 500) * 1000 + j + 500; for (let i = 0; i < track.n; i++) { if (skip?.(i / track.n)) continue; const k = key(Math.floor(track.px[i] / cell), Math.floor(track.pz[i] / cell)); (map.get(k) ?? map.set(k, []).get(k)).push(i); }
  /** {d: koridor kenarına uzaklık (içeride <0), i, y} ; reach m ötesi 1e3 */
  return (x, z, reach = 40, out = {}) => { let d = 1e3, bi = -1; const R = Math.ceil(reach / cell), ci = Math.floor(x / cell), cj = Math.floor(z / cell); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const l = map.get(key(ci + a, cj + b)); if (l) for (const i of l) { const dx = x - track.px[i], dz = z - track.pz[i], h = track.w[i] / 2 + (dz * track.tx[i] - dx * track.tz[i] > 0 ? track.shR[i] : track.shL[i]); const e = Math.hypot(dx, dz) - h; if (e < d) { d = e; bi = i; } } } out.d = d; out.i = bi; out.y = bi < 0 ? 0 : track.py[bi]; return out; };
}
/** Lambalar -> köşe ışığı. lamps: {x,y,z,r,c:[r,g,b]} */
export function lightField(lamps, base = [0, 0, 0]) {
  const cell = 16, map = new Map(), key = (i, j) => (i + 500) * 1000 + j + 500; for (const l of lamps) for (let a = Math.floor((l.x - l.r) / cell); a <= Math.floor((l.x + l.r) / cell); a++) for (let b = Math.floor((l.z - l.r) / cell); b <= Math.floor((l.z + l.r) / cell); b++) { const k = key(a, b); (map.get(k) ?? map.set(k, []).get(k)).push(l); }
  return (x, y, z, out = [0, 0, 0]) => { out[0] = base[0]; out[1] = base[1]; out[2] = base[2]; const L = map.get(key(Math.floor(x / cell), Math.floor(z / cell))); if (L) for (const l of L) { const q = 1 - ((x - l.x) ** 2 + (z - l.z) ** 2 + (Math.max(0, Math.abs(y - l.y) - 6)) ** 2) / (l.r * l.r); if (q > 0) { const k = q * q; out[0] += l.c[0] * k; out[1] += l.c[1] * k; out[2] += l.c[2] * k; } } return out; };
}
/** opts: {road, edge (malzemeler), segs, light, bridge:[{from,to,depth}], skirtY(i,side)->taban kotu, wallH, strip(i,side)->[r,g,b]|null, noWall(i,side)} */
export function buildTrack(track, group, o) {
  const n = track.n, S = o.segs ?? 8, W = o.wallH ?? .95, vR = Math.round(track.length / 16) / n, vE = Math.round(track.length / 8) / n, meshes = [];
  const h = i => track.w[i] / 2, inB = i => o.bridge?.find(b => track.inRange(i / n, b.from, b.to));
  for (let q = 0; q < S; q++) { const i0 = Math.round(q * n / S), i1 = Math.round((q + 1) * n / S);
    const R = new Geo(), K = 12, cols = []; for (let k = 0; k <= K; k++) cols.push({ lat: i => (k / K - .5) * track.w[i], u: k / K }); R.ribbon(track, i0, i1, cols, vR, { light: o.light });
    const E = new Geo(), L = { light: o.light };
    for (const d of [-1, 1]) { const e = i => h(i) + (d < 0 ? track.shL[i] : track.shR[i]), rib = c => E.ribbon(track, i0, i1, d < 0 ? c.reverse() : c, vE, L), [s0, s1] = EDGE.sh, [k0, k1] = EDGE.kerb, [w0, w1] = EDGE.wall, [q0, q1] = EDGE.skirt;
      rib([{ lat: i => d * h(i), y: () => -.02, u: s1 }, { lat: i => d * (h(i) + e(i)) / 2, y: () => -.02, u: (s0 + s1) / 2 }, { lat: i => d * e(i), y: () => -.02, u: s0 }]);
      rib([{ lat: i => d * (h(i) - .12), y: () => .02, u: k0 }, { lat: i => d * (h(i) + .42), y: () => .13, u: (k0 + k1) / 2 }, { lat: i => d * (h(i) + .95), y: () => .02, u: k1 }]);
      const t = o.wallT ?? .45, wh = i => W * (o.wallK?.(i, d) ?? 1), fl = i => d * e(i);
      rib([{ lat: i => d * (e(i) - .12), flat: fl, y: () => -.05, u: w0 }, { lat: i => d * (e(i) - .02), flat: fl, y: i => wh(i) * .35, u: w0 + (w1 - w0) * .3 }, { lat: i => d * (e(i) + .1), flat: fl, y: wh, u: w0 + (w1 - w0) * .8 }]);
      rib([{ lat: i => d * (e(i) + .1), flat: fl, y: wh, u: w0 + (w1 - w0) * .8 }, { lat: i => d * (e(i) + .1 + t), flat: fl, y: wh, u: w1 }]);
      if (o.strip) { const c = i => o.strip(i, d); rib([{ lat: i => d * (e(i) + .02), flat: fl, y: i => wh(i) - .16, u: .6, col: c, a: 1 }, { lat: i => d * (e(i) + .06), flat: fl, y: i => wh(i) + .05, u: .6, col: c, a: 1 }]); }
      const base = i => inB(i) ? -(inB(i).depth ?? 1.6) : Math.min(-.3, o.skirtY(i, d) - track.py[i]); // dış etek
      rib([{ lat: i => d * (e(i) + .1 + t), flat: fl, y: wh, u: q0 }, { lat: i => d * (e(i) + .1 + t + (inB(i) ? 0 : o.skirtOut ?? 0)), flat: fl, y: base, u: q1 }]); }
    for (const b of o.bridge ?? []) { const a0 = Math.max(i0, Math.round(b.from * n)), a1 = Math.min(i1, Math.round(b.to * n)); if (a1 > a0) { const dp = b.depth ?? 1.6, ed = (i, d) => d * (h(i) + (d < 0 ? track.shL[i] : track.shR[i]) + .55); E.ribbon(track, a0, a1, [{ lat: i => ed(i, 1), y: () => -dp, u: EDGE.skirt[0], flat: i => ed(i, 1) }, { lat: i => ed(i, -1), y: () => -dp, u: EDGE.skirt[1], flat: i => ed(i, -1) }], vE, { light: () => b.under ?? [.4, .3, .7] }); } }
    for (const [g, m, nm] of [[R, o.road, 'yol'], [E, o.edge, 'kenar']]) { const b = g.build(), x = new THREE.Mesh(b, m); x.receiveShadow = true; x.name = nm; x.renderOrder = nm === 'yol' ? -3 : 0; x.matrixAutoUpdate = false; group.add(x); meshes.push(x); } }
  return meshes;
}
/** Uzaktaki ağları gizler: [ağ, mesafe] */
export function cullFar(list, cp) { for (const [m, D] of list) { const s = m.boundingSphere ?? m.geometry.boundingSphere, dx = s.center.x - cp.x, dz = s.center.z - cp.z, R = D + s.radius; m.visible = dx * dx + dz * dz < R * R; } }
/** Yol yüzeyine oturan ızgara (dekal/rampa). f(u,v)->{y} ; g'ye ekler */
export function surfacePatch(g, track, s0, len, lat, w, uv, col, { nu = 4, nv = 6, lift = .05, h = null, glow = 0 } = {}) {
  const p = new THREE.Vector3(), b = g.count, c = lin(col); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, la = lat + (u - .5) * w, f = track.frameAt(s0 + v * len, {}); p.set(f.x + f.rx * la, f.y + f.bank * la + lift + (h ? h(v) : 0), f.z + f.rz * la); const sl = h ? (h(Math.min(1, v + .05)) - h(Math.max(0, v - .05))) / (.1 * len) : 0; g.v(p.x, p.y, p.z, -f.tx * sl, 1, -f.tz * sl, uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * v, c, glow); }
  const K = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * K + i; g.i.push(q, q + 1, q + K, q + 1, q + K + 1, q + K); }
}
/** Rampalar: tabela atlasındaki uv ile üst yüz, yan ve arka dolgular solid katmana */
export function buildRamps(track, sign, solid, { uv, col = '#ffffff', side = '#ffb020', glow = 0, edge = null }) {
  for (const r of track.ramps) { const w = Math.min(r.w, track.w[0]), H = u => r.h * u * u * (1.6 - .6 * u); sign.at(0, 0, 0); solid.at(0, 0, 0); surfacePatch(sign, track, r.s, r.len, r.lat, w, uv, col, { nu: 4, nv: 10, h: H, lift: .06 });
    const P = (u, la, up) => { const f = track.frameAt(r.s + u * r.len, {}); return [f.x + f.rx * la, f.y + f.bank * la + up, f.z + f.rz * la]; }, a = r.lat - w / 2, b = r.lat + w / 2, N = 8;
    for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N; solid.quad(P(u1, a - 1.2, 0), P(u0, a - 1.2, 0), P(u0, a, H(u0) + .06), P(u1, a, H(u1) + .06), side, { glow, two: true }); solid.quad(P(u0, b + 1.2, 0), P(u1, b + 1.2, 0), P(u1, b, H(u1) + .06), P(u0, b, H(u0) + .06), side, { glow, two: true });
      if (edge) for (const la of [a, b]) solid.beam(P(u0, la, H(u0) + .1), P(u1, la, H(u1) + .1), .09, edge, { glow: 1.3 }); }
    solid.quad(P(1, b, 0), P(1, a, 0), P(1, a, H(1) + .06), P(1, b, H(1) + .06), mul(side, .5), { two: true }); }
}
/** Hızlanma şeritleri: akan oklar (tek çağrı) */
export function buildPads(track, U, [c1, c2] = ['#19e8ff', '#ffffff']) {
  if (!track.pads.length) return null; const g = new Geo(); for (const p of track.pads) surfacePatch(g, track, p.s, p.len, p.lat, p.w, [0, 0, 1, 1], '#ffffff', { nu: 4, nv: 6, lift: .07 });
  const col = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
  const m = new THREE.ShaderMaterial({ uniforms: { ...shFrag(U), a: { value: col(c1) }, b: { value: col(c2) } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 vUv; varying vec3 vWP; void main(){ vUv=uv; vWP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; varying vec3 vWP; uniform vec3 a,b; ${FOG_GLSL}\n void main(){ vec2 p=vUv; float x=abs(p.x-.5)*2.; float t=fract(p.y*2.+x*.42-uT*2.6); float w=fwidth(p.y*2.+x*.42)*1.2+.02; float ch=smoothstep(.08,.08+w,t)*smoothstep(.58+w,.58,t); float ed=smoothstep(.86,.93,x); float base=.55+.2*p.y; vec3 c=mix(a*base*.55,mix(a,b,smoothstep(.2,.5,t)),ch*(1.-ed)); c=mix(c,b,ed); float al=max(.85,ed); al*=smoothstep(0.,.02,p.y)*smoothstep(1.,.98,p.y); gl_FragColor=vec4(applyFog(c*1.05,vWP,.6),al); }` });
  const o = new THREE.Mesh(g.build(), m); o.name = 'hizSeridi'; o.renderOrder = 3; o.matrixAutoUpdate = false; return o;
}
/** Sert virajların dışına ok panosu konumları: {i, side(dış), dir(+1 sağa viraj), p, h(yola bakış açısı)} */
export function cornerBoards(track, { rMax = 62, every = 9, out = 1.5 } = {}) {
  const L = [], n = track.n, st = Math.round(every / track.step); for (let i = 0; i < n; i += st) { const c = track.curv[i]; if (Math.abs(c) < 1 / rMax) continue; const dir = Math.sign(c), side = -dir, e = track.w[i] / 2 + (side < 0 ? track.shL[i] : track.shR[i]) + out, x = track.px[i] - track.tz[i] * side * e, z = track.pz[i] + track.tx[i] * side * e;
    const j = (i - Math.round(16 / track.step) + n) % n; L.push({ i, side, dir, x, y: track.py[i] + track.bank[i] * side * e, z, h: Math.atan2(track.px[j] - x, track.pz[j] - z), r: 1 / Math.abs(c) }); } return L;
}
/** Seyirciler: tek instanced ağ, sallanan/zıplayan. spots: [{x,y,z,h}] */
export function buildCrowd(spots, U, { seed = 5, glow = 0, coats = ['#ff4d6d', '#ffd23f', '#3ddc97', '#4d9dff', '#b56bff', '#ff8c42', '#f7f7ff', '#22d3ee'], hat = true, geo: ge = null, max = .22 } = {}) {
  if (!spots.length) return null; const g = ge ?? new Geo(), W = '#ffffff';
  if (!ge) {
  g.box(0, .0, 0, .34, .45, .24, '#2b2f55', { skip: 't' }); g.cyl(0, .42, 0, .3, .2, .62, 6, W, { cap: false }); g.sphere(0, 1.24, 0, .22, '#e8b08a', { ws: 6, hs: 3 }); if (hat) g.sphere(0, 1.3, -.01, .235, W, { ws: 6, hs: 2, half: true });
  g.beam([.24, .92, 0], [.42, 1.42, .05], .07, W); g.beam([-.24, .92, 0], [-.42, 1.42, .05], .07, W); }
  const geo = g.build(), r = rng(seed);
  const mat = patch(new THREE.MeshLambertMaterial(), U, 'solid', { vertex: `if(color.r<.99) vColor.rgb=color.rgb; float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3; float jp=max(0.,sin(uT*(5.+fract(ph)*3.)+ph)); transformed.y+=jp*${max.toFixed(2)}; transformed.x+=sin(uT*3.+ph)*.10*position.y; if(position.y>1.0&&abs(position.x)>.24) transformed.x+=sin(uT*9.+ph)*.12;`, emissive: glow ? `totalEmissiveRadiance+=diffuseColor.rgb*${glow.toFixed(2)};` : '' }, 'crowd' + glow + max);
  const grp = new THREE.Group(); for (let q0 = 0; q0 < spots.length; q0 += 44) { const part = spots.slice(q0, q0 + 44), m = new THREE.InstancedMesh(geo, mat, part.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Sc = new THREE.Vector3(), c = new THREE.Color(); part.forEach((s, i) => { const k = .9 + r() * .3; M.compose(P.set(s.x, s.y, s.z), q.setFromAxisAngle(Y, s.h + (r() - .5) * .6), Sc.set(k, k * (.92 + r() * .16), k)); m.setMatrixAt(i, M); m.setColorAt(i, c.set(coats[r() * coats.length | 0])); }); m.name = 'seyirci'; m.computeBoundingSphere(); grp.add(m); } return grp;
}
