// Köşe renkli şablon üretici (Tpl) ve bölgelere ayrılmış birleştirici (Batch).
// color.a: prop malzemesinde rüzgâr ağırlığı (>.5 bayrak dalgası), zemin malzemesinde "zorla kaya" payı.
import * as THREE from 'three';
import { n3 } from './noise.js';
const lc = new Map();
/** '#hex' -> doğrusal [r,g,b] */
export const lin = h => { if (typeof h !== 'string') return h; let c = lc.get(h); if (!c) { const k = new THREE.Color(h); lc.set(h, c = [k.r, k.g, k.b]); } return c; };
export const mix3 = (a, b, t) => { a = lin(a); b = lin(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const mul3 = (a, k) => { a = lin(a); return [a[0] * k, a[1] * k, a[2] * k]; };
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const base = new Map(), once = (k, f) => { let g = base.get(k); if (!g) base.set(k, g = f()); return g; };
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), NM = new THREE.Matrix3(), UP = new THREE.Vector3(0, 1, 0);
export const WHITE = [0.0078, 0.0078, 0.0078, 0.0078]; // atlasın beyaz köşesi (tek nokta)

export class Tpl {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  /** geo: BufferGeometry, m: Matrix4, col: renk | (x,y,z,nx,ny,nz)=>renk, o:{ao:[y0,y1,min], sway: sayı|fn, uv:[u0,v0,u1,v1], center:[x,y,z] (yumuşak küresel normal), soft:0..1} */
  add(geo, m, col, o = {}) {
    const P = geo.attributes.position, NO = geo.attributes.normal, U = geo.attributes.uv, b = this.p.length / 3; NM.getNormalMatrix(m); const uv = o.uv, fn = typeof col === 'function', c0 = fn ? null : lin(col);
    for (let k = 0; k < P.count; k++) {
      V.fromBufferAttribute(P, k).applyMatrix4(m); N.fromBufferAttribute(NO, k).applyMatrix3(NM).normalize();
      if (o.center) { const t = o.soft ?? .75; S.set(V.x - o.center[0], V.y - o.center[1], V.z - o.center[2]).normalize(); N.lerp(S, t).normalize(); }
      let c = fn ? lin(col(V.x, V.y, V.z, N.x, N.y, N.z)) : c0; const a = o.ao ? o.ao[2] + (1 - o.ao[2]) * sm(o.ao[0], o.ao[1], V.y) : 1;
      this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.c.push(c[0] * a, c[1] * a, c[2] * a, o.sway == null ? 0 : typeof o.sway === 'function' ? o.sway(V.x, V.y, V.z) : o.sway);
      if (uv) this.u.push(uv[0] + (uv[2] - uv[0]) * U.getX(k), uv[1] + (uv[3] - uv[1]) * U.getY(k)); else this.u.push(WHITE[0], WHITE[1]);
    }
    const flip = m.determinant() < 0; if (geo.index) { const I = geo.index.array; for (let k = 0; k < I.length; k += 3) flip ? this.i.push(b + I[k], b + I[k + 2], b + I[k + 1]) : this.i.push(b + I[k], b + I[k + 1], b + I[k + 2]); } else for (let k = 0; k < P.count; k += 3) flip ? this.i.push(b + k, b + k + 2, b + k + 1) : this.i.push(b + k, b + k + 1, b + k + 2);
    return this;
  }
  mat(x, y, z, o = {}) { E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ'); Q.setFromEuler(E); S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q, S); }
  /** Kutu: taban ortası (x,y,z) */
  box(w, h, d, x, y, z, col, o = {}) { const g = once('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)); return this.add(g, this.mat(x, y, z, o).multiply(M.makeScale(w, h, d)), col, o); }
  cyl(rt, rb, h, x, y, z, col, o = {}) { const seg = o.seg ?? 8, k = `c${rt}|${rb}|${seg}|${o.hs ?? 1}|${o.open ? 1 : 0}`; const g = once(k, () => new THREE.CylinderGeometry(rt, rb, 1, seg, o.hs ?? 1, !!o.open).translate(0, .5, 0)); return this.add(g, this.mat(x, y, z, o).multiply(M.makeScale(1, h, 1)), col, o); }
  /** Bozulmuş küre. o.disp: gürültü payı, o.flat: köşeli yüzey */
  ball(r, det, x, y, z, col, o = {}) {
    const g = once(`b${det}|${o.disp ?? 0}|${o.seed ?? 0}|${o.flat ? 1 : 0}|${o.freq ?? 1.6}`, () => { let g = new THREE.IcosahedronGeometry(1, det); if (o.disp) { const p = g.attributes.position, f = o.freq ?? 1.6, s = o.seed ?? 0; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + (n3(V.x * f + 5, V.y * f + 5, V.z * f + 5, s) - .5) * 2 * o.disp; p.setXYZ(i, V.x * k, V.y * k, V.z * k); } } if (o.flat) g.computeVertexNormals(); else { g = weld(g); } return g; });
    return this.add(g, this.mat(x, y, z, o).multiply(M.makeScale(r, r, r)), col, o);
  }
  /** Düzlem tabela: ortası (x,y,z), önü +z (ry ile döner) */
  quad(w, h, x, y, z, col, o = {}) { const g = once('quad', () => new THREE.PlaneGeometry(1, 1)); return this.add(g, this.mat(x, y, z, o).multiply(M.makeScale(w, h, 1)), col, o); }
  /** İki nokta arası kiriş */
  beam(a, b, w, h, col, o = {}) { const g = once('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0)); const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); d.normalize(); const x = new THREE.Vector3().crossVectors(Math.abs(d.y) > .95 ? new THREE.Vector3(0, 0, 1) : UP, d).normalize(), z = new THREE.Vector3().crossVectors(x, d); const m = new THREE.Matrix4().makeBasis(x, d, z).setPosition(a[0], a[1], a[2]).multiply(M2.makeScale(w, L, h)); return this.add(g, m, col, o); }
  tube(pts, r, col, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, o.n ?? 10, 1, o.seg ?? 6); if (typeof r === 'function') { const p = g.attributes.position, seg = (o.seg ?? 6) + 1, n = (o.n ?? 10); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), k = r(i / n); for (let j = 0; j < seg; j++) { const a = i * seg + j; p.setXYZ(a, q.x + (p.getX(a) - q.x) * k, q.y + (p.getY(a) - q.y) * k, q.z + (p.getZ(a) - q.z) * k); } } } else { const p = g.attributes.position, seg = (o.seg ?? 6) + 1, n = (o.n ?? 10); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); for (let j = 0; j < seg; j++) { const a = i * seg + j; p.setXYZ(a, q.x + (p.getX(a) - q.x) * r, q.y + (p.getY(a) - q.y) * r, q.z + (p.getZ(a) - q.z) * r); } } } return this.add(g, new THREE.Matrix4(), col, o); }
  /** Ham üçgenler: pts [[x,y,z]...], tek renk ya da köşe başına renk; o.dbl iki yüzlü */
  tri(pts, cols, o = {}) { const b = this.p.length / 3; const [A, B, C] = pts; const ax = B[0] - A[0], ay = B[1] - A[1], az = B[2] - A[2], bx = C[0] - A[0], by = C[1] - A[1], bz = C[2] - A[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (o.n) [nx, ny, nz] = o.n;
    pts.forEach((p, k) => { const c = lin(Array.isArray(cols) && typeof cols[0] !== 'number' ? cols[k] : cols); this.p.push(...p); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2], o.sway ? o.sway[k] : 0); this.u.push(WHITE[0], WHITE[1]); }); this.i.push(b, b + 1, b + 2); return this; }
  poly(pts, col, o = {}) { for (let k = 1; k < pts.length - 1; k++) this.tri([pts[0], pts[k], pts[k + 1]], col, o); return this; }
  /** Başka şablonu ekle */
  put(t, m, tint) { const b = this.p.length / 3; NM.getNormalMatrix(m); for (let k = 0; k < t.p.length; k += 3) { V.set(t.p[k], t.p[k + 1], t.p[k + 2]).applyMatrix4(m); N.set(t.n[k], t.n[k + 1], t.n[k + 2]).applyMatrix3(NM).normalize(); this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); } if (tint) { const c = lin(tint); for (let k = 0; k < t.c.length; k += 4) this.c.push(t.c[k] * c[0], t.c[k + 1] * c[1], t.c[k + 2] * c[2], t.c[k + 3]); } else for (const v of t.c) this.c.push(v); for (const v of t.u) this.u.push(v); for (const v of t.i) this.i.push(v + b); return this; }
  get tris() { return this.i.length / 3; }
  bake() { this.p = Float32Array.from(this.p); this.n = Float32Array.from(this.n); this.c = Float32Array.from(this.c); this.u = Float32Array.from(this.u); this.i = Uint32Array.from(this.i); return this; }
  /** Tek başına kullanılacak BufferGeometry (hareketli nesneler) */
  geometry() { const g = new THREE.BufferGeometry(); const n = this.p.length / 3, c = new Uint8Array(n * 4); for (let k = 0; k < c.length; k++) c[k] = cl(this.c[k]) * 255 + .5; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(this.u), 2)); g.setIndex(Array.from(this.i)); return g; }
}
function weld(g) { const p = g.attributes.position, map = new Map(), idx = [], P = [], Nn = []; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; let v = map.get(k); if (v == null) { v = P.length / 3; map.set(k, v); P.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(v); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); o.setIndex(idx); o.computeVertexNormals(); return o; }

class Cell { constructor() { this.v = 0; this.cap = 0; this.ni = 0; this.idx = new Uint32Array(1024); this.grow(512); }
  grow(n) { const c = Math.max(n, this.cap * 2), f = (T, k, o) => { const a = new T(c * k); if (o) a.set(o); return a; }; this.p = f(Float32Array, 3, this.p); this.n = f(Int8Array, 4, this.n); this.c = f(Uint8Array, 4, this.c); this.u = f(Uint16Array, 2, this.u); this.cap = c; }
  need(v, i) { if (this.v + v > this.cap) this.grow(this.v + v); if (this.ni + i > this.idx.length) { const a = new Uint32Array(Math.max(this.ni + i, this.idx.length * 2)); a.set(this.idx); this.idx = a; } } }

export class Batch {
  constructor(cell, name) { this.size = cell; this.name = name; this.cells = new Map(); }
  cell(x, z) { const k = Math.floor(x / this.size) + ',' + Math.floor(z / this.size); let c = this.cells.get(k); if (!c) this.cells.set(k, c = new Cell()); return c; }
  /** Şablonu yerleştir. o:{ry, s, sy, tint:[r,g,b], at:[x,z] hücre} */
  add(t, x, y, z, ry = 0, s = 1, o = {}) {
    const c = this.cell(o.at ? o.at[0] : x, o.at ? o.at[1] : z), nv = t.p.length / 3; c.need(nv, t.i.length); const cs = Math.cos(ry), sn = Math.sin(ry), sy = s * (o.sy ?? 1), ti = o.tint, tr = ti ? ti[0] * 255 : 255, tg = ti ? ti[1] * 255 : 255, tb = ti ? ti[2] * 255 : 255, lx = o.lean ? o.lean[0] : 0, lz = o.lean ? o.lean[1] : 0; let a = c.v;
    const { p, n, c: col, u } = t, cp = c.p, cn = c.n, cc = c.c, cu = c.u;
    for (let k = 0; k < nv; k++, a++) { const px = p[k * 3] * s, py = p[k * 3 + 1] * sy, pz = p[k * 3 + 2] * s; cp[a * 3] = x + px * cs + pz * sn + lx * py; cp[a * 3 + 1] = y + py - (o.slope ? 0 : 0); cp[a * 3 + 2] = z - px * sn + pz * cs + lz * py; const nx = n[k * 3], nz = n[k * 3 + 2]; cn[a * 4] = (nx * cs + nz * sn) * 127; cn[a * 4 + 1] = n[k * 3 + 1] * 127; cn[a * 4 + 2] = (-nx * sn + nz * cs) * 127;
      cc[a * 4] = Math.min(255, col[k * 4] * tr + .5); cc[a * 4 + 1] = Math.min(255, col[k * 4 + 1] * tg + .5); cc[a * 4 + 2] = Math.min(255, col[k * 4 + 2] * tb + .5); cc[a * 4 + 3] = col[k * 4 + 3] * 255; cu[a * 2] = u[k * 2] * 65535; cu[a * 2 + 1] = u[k * 2 + 1] * 65535; }
    const I = t.i, ci = c.idx; let j = c.ni; for (let k = 0; k < I.length; k++) ci[j++] = I[k] + c.v; c.ni = j; c.v += nv;
  }
  /** Tam matrisle yerleştir */
  addM(t, m, at) { const T = new Tpl().put(t, m); this.add(T, 0, 0, 0, 0, 1, { at: at ?? [m.elements[12], m.elements[14]] }); }
  /** Izgara yama: P(i,j)->[x,y,z], C(i,j,x,y,z,nx,ny,nz)->[r,g,b,a]; U(i,j)->[u,v]; sıra boyunca chunk parçalara bölünür. flip: yüz yönü */
  grid(ni, nj, P, C, { flip = false, chunk = 14, U, N: NF, at: AT } = {}) {
    const W = nj + 1, pos = new Float32Array((ni + 1) * W * 3); for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const q = P(i, j), a = (i * W + j) * 3; pos[a] = q[0]; pos[a + 1] = q[1]; pos[a + 2] = q[2]; }
    const nor = new Float32Array(pos.length), sg = flip ? -1 : 1; const at = (i, j) => (i * W + j) * 3;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const a = at(Math.max(0, i - 1), j), b = at(Math.min(ni, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nj, j + 1)); const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[c], vy = pos[d + 1] - pos[c + 1], vz = pos[d + 2] - pos[c + 2]; let x = (vy * uz - vz * uy) * sg, y = (vz * ux - vx * uz) * sg, z = (vx * uy - vy * ux) * sg; const e = at(i, j), o = NF?.(i, j); if (o) { [x, y, z] = o; } const l = Math.hypot(x, y, z) || 1; nor[e] = x / l; nor[e + 1] = y / l; nor[e + 2] = z / l; }
    for (let s = 0; s < ni; s += chunk) { const e = Math.min(ni, s + chunk), m = at(Math.floor((s + e) / 2), nj >> 1), q0 = AT?.(s), c = this.cell(q0 ? q0[0] : pos[m], q0 ? q0[1] : pos[m + 2]), nv = (e - s + 1) * W; c.need(nv, (e - s) * nj * 6); const b = c.v;
      for (let i = s; i <= e; i++) for (let j = 0; j <= nj; j++) { const q = at(i, j), a = c.v++; c.p[a * 3] = pos[q]; c.p[a * 3 + 1] = pos[q + 1]; c.p[a * 3 + 2] = pos[q + 2]; for (let k = 0; k < 3; k++) c.n[a * 4 + k] = nor[q + k] * 127; const l = C(i, j, pos[q], pos[q + 1], pos[q + 2], nor[q], nor[q + 1], nor[q + 2]); for (let k = 0; k < 4; k++) c.c[a * 4 + k] = cl(l[k] ?? 0) * 255; const uv = U ? U(i, j) : WHITE; c.u[a * 2] = uv[0] * 65535; c.u[a * 2 + 1] = uv[1] * 65535; }
      let k = c.ni; const I = c.idx; for (let i = 0; i < e - s; i++) for (let j = 0; j < nj; j++) { const q = b + i * W + j; if (flip) { I[k++] = q; I[k++] = q + W; I[k++] = q + 1; I[k++] = q + 1; I[k++] = q + W; I[k++] = q + W + 1; } else { I[k++] = q; I[k++] = q + 1; I[k++] = q + W; I[k++] = q + 1; I[k++] = q + W + 1; I[k++] = q + W; } } c.ni = k; }
  }
  build(group, material, { cast = false, receive = true, order = 0 } = {}) {
    const out = []; for (const [k, c] of this.cells) { if (!c.ni) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.p.slice(0, c.v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.n.slice(0, c.v * 4), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(c.c.slice(0, c.v * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(c.u.slice(0, c.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(c.v < 65536 ? Uint16Array.from(c.idx.subarray(0, c.ni)) : c.idx.slice(0, c.ni), 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; m.name = this.name + k; m.renderOrder = order; group.add(m); out.push(m); } this.cells.clear(); return out;
  }
}
