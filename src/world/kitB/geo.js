// Köşe renkli, birleştirilmiş geometri üreticisi. Renk alfa kanalı = kendinden ışık (glow). >=4 ise yanıp söner / akar.
import * as THREE from 'three';
const cache = new Map(), C = new THREE.Color();
/** '#rrggbb' -> doğrusal [r,g,b] (önbellekli) */
export const lin = h => { if (typeof h !== 'string') return h; let v = cache.get(h); if (!v) { C.set(h); cache.set(h, v = [C.r, C.g, C.b]); } return v; };
export const mul = (h, k) => { const c = lin(h); return [c[0] * k, c[1] * k, c[2] * k]; };
export const mix = (a, b, t) => { a = lin(a); b = lin(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const WHITE_UV = [0.998, 0.998];

export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.g = []; this.i = []; this.gy = 0; this.at(0, 0, 0, 0); this.wu = WHITE_UV[0]; this.wv = WHITE_UV[1]; }
  get count() { return this.p.length / 3; }
  /** yerel çerçeve: +z = (sin h, cos h), +x = (cos h, -sin h) */
  at(x, y, z, h = 0, s = 1) { this.x = x; this.y = y; this.z = z; this.ch = Math.cos(h); this.sh = Math.sin(h); this.s = s; return this; }
  v(x, y, z, nx, ny, nz, u, w, c, a = 0) { const { ch, sh, s } = this; this.p.push(this.x + (x * ch + z * sh) * s, this.y + y * s, this.z + (z * ch - x * sh) * s); this.n.push(nx * ch + nz * sh, ny, nz * ch - nx * sh); this.u.push(u, w); this.c.push(c[0], c[1], c[2], a); this.g.push(this.gy); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** p: 4 köşe (dıştan saat yönünün tersi), uv: [u0,v0,u1,v1] ya da null, col: tek renk ya da alt/üst */
  quad(a, b, c, d, col, { uv = null, glow = 0, top = null, two = false, glowTop = null } = {}) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const c0 = lin(col), c1 = top ? lin(top) : c0, g1 = glowTop ?? glow, U = uv ?? [this.wu, this.wv, this.wu, this.wv];
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, U[0], U[1], c0, glow); this.v(b[0], b[1], b[2], nx, ny, nz, U[2], U[1], c0, glow); this.v(c[0], c[1], c[2], nx, ny, nz, U[2], U[3], c1, g1); this.v(d[0], d[1], d[2], nx, ny, nz, U[0], U[3], c1, g1);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); if (two) this.i.push(i, i + 2, i + 1, i, i + 3, i + 2); return this;
  }
  /** Merkez (x,z), taban y. col gövde, top üst yüz rengi, ao alt köşe karartması, tx/tz üst daralma, skip yüzler 'f b l r t d' */
  box(x, y, z, w, h, d, col, { top, ao = .62, glow = 0, taper = 1, skip = '', uv = null, yaw = 0 } = {}) {
    if (yaw) { const { x: X, y: Y, z: Z, ch, sh, s } = this, h0 = Math.atan2(sh, ch); this.at(X + (x * ch + z * sh) * s, Y + y * s, Z + (z * ch - x * sh) * s, h0 + yaw, s); this.box(0, 0, 0, w, h, d, col, { top, ao, glow, taper, skip, uv }); this.at(X, Y, Z, h0, s); return this; }
    const a = w / 2, b = d / 2, A = a * taper, B = b * taper, y1 = y + h, c1 = lin(col), c0 = glow ? c1 : mul(c1, ao), o = { glow, uv, top: c1 };
    if (!skip.includes('f')) this.quad([x - a, y, z + b], [x + a, y, z + b], [x + A, y1, z + B], [x - A, y1, z + B], c0, o);
    if (!skip.includes('b')) this.quad([x + a, y, z - b], [x - a, y, z - b], [x - A, y1, z - B], [x + A, y1, z - B], c0, o);
    if (!skip.includes('r')) this.quad([x + a, y, z + b], [x + a, y, z - b], [x + A, y1, z - B], [x + A, y1, z + B], c0, o);
    if (!skip.includes('l')) this.quad([x - a, y, z - b], [x - a, y, z + b], [x - A, y1, z + B], [x - A, y1, z - B], c0, o);
    if (!skip.includes('t')) this.quad([x - A, y1, z + B], [x + A, y1, z + B], [x + A, y1, z - B], [x - A, y1, z - B], top ?? c1, { glow, uv });
    if (skip.includes('D')) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], c0, { glow, uv });
    return this;
  }
  /** Dikey (kesik) koni / silindir */
  cyl(x, y, z, r0, r1, h, seg, col, { top = null, ao = .7, glow = 0, cap = true, capCol = null, wob = 0, phase = 0 } = {}) {
    const c1 = lin(top ?? col), c0 = glow || top ? lin(col) : mul(col, ao), sl = (r0 - r1) / h, nl = Math.hypot(1, sl), b = this.count;
    for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2 + phase, sx = Math.sin(a), cz = Math.cos(a), w = 1 + (wob ? (k % seg % 2 ? wob : -wob) : 0); this.v(x + sx * r0 * w, y + (wob ? (k % 2 ? wob : 0) * r0 : 0), z + cz * r0 * w, sx / nl, sl / nl, cz / nl, this.wu, this.wv, c0, glow); this.v(x + sx * r1, y + h, z + cz * r1, sx / nl, sl / nl, cz / nl, this.wu, this.wv, c1, glow); }
    for (let k = 0; k < seg; k++) { const q = b + k * 2; this.i.push(q, q + 2, q + 1); if (r1 > 0) this.i.push(q + 1, q + 2, q + 3); }
    if (cap && r1 > 0) { const m = this.v(x, y + h, z, 0, 1, 0, this.wu, this.wv, lin(capCol ?? c1), glow), q = this.count; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2 + phase; this.v(x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1, 0, 1, 0, this.wu, this.wv, lin(capCol ?? c1), glow); } for (let k = 0; k < seg; k++) this.i.push(m, q + k, q + k + 1); }
    return this;
  }
  sphere(x, y, z, r, col, { ws = 8, hs = 5, sy = 1, top = null, glow = 0, half = false, sx = 1, jit = null } = {}) {
    const b = this.count, c0 = lin(col), c1 = lin(top ?? col); for (let j = 0; j <= hs; j++) { const t = j / hs * (half ? .5 : 1) * Math.PI, ny = Math.cos(t), q = Math.sin(t), cc = mix(c1, c0, j / hs); for (let k = 0; k <= ws; k++) { const a = k / ws * Math.PI * 2, nx = q * Math.sin(a), nz = q * Math.cos(a), e = r * (jit ? jit(k % ws, j) : 1); this.v(x + nx * e * sx, y + ny * e * sy, z + nz * e, nx, ny, nz, this.wu, this.wv, cc, glow); } }
    const K = ws + 1; for (let j = 0; j < hs; j++) for (let k = 0; k < ws; k++) { const q = b + j * K + k; if (j) this.i.push(q, q + K, q + 1); if (j < hs - 1 || half) this.i.push(q + 1, q + K, q + K + 1); }
    return this;
  }
  /** İki nokta arası kare kesitli çubuk */
  beam(a, b, r, col, { glow = 0, r2 = r } = {}) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let ux = Math.abs(dy) > .9 ? 1 : 0, uy = Math.abs(dy) > .9 ? 0 : 1, uz = 0;
    let sx = dy * uz - dz * uy, sy = dz * ux - dx * uz, sz = dx * uy - dy * ux; const m = Math.hypot(sx, sy, sz); sx /= m; sy /= m; sz /= m; ux = sy * dz - sz * dy; uy = sz * dx - sx * dz; uz = sx * dy - sy * dx;
    const P = (q, s, t, R) => [q[0] + (sx * s + ux * t) * R, q[1] + (sy * s + uy * t) * R, q[2] + (sz * s + uz * t) * R], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; this.quad(P(a, ...k[f], r), P(a, ...k[e], r), P(b, ...k[e], r2), P(b, ...k[f], r2), col, { glow }); } return this;
  }
  /** Pist boyunca şerit. cols: [{lat(i,s), y(i), u, col(i)?, a?}] soldan sağa. i0..i1 örnek aralığı */
  ribbon(track, i0, i1, cols, vPer, { ramp = false, step = 1, light = null } = {}) {
    const K = cols.length, b = this.count, n = track.n, rows = []; for (let i = i0; i < i1; i += step) rows.push(i); rows.push(i1); const Vn = [], w = [0, 0, 0];
    for (const q of rows) { const i = (q % n + n) % n; for (const c of cols) { const lat = c.lat(i), px = track.px[i] - track.tz[i] * lat, py = track.py[i] + track.bank[i] * (c.flat ? c.flat(i) : lat) + (ramp ? track.rampHeight(i * track.step, lat) : 0) + (c.y ? c.y(i) : 0), pz = track.pz[i] + track.tx[i] * lat;
        const co = c.col ? lin(typeof c.col === 'function' ? c.col(i) : c.col) : light ? light(px, py, pz, w) : [1, 1, 1]; this.p.push(px, py, pz); this.u.push(c.u, q * vPer); this.c.push(co[0], co[1], co[2], c.a ?? 0); this.g.push(track.py[i]); this.n.push(0, 0, 0); Vn.push(px, py, pz); } }
    const N = this.n, at = (r, k) => (r * K + k) * 3; for (let r = 0; r < rows.length; r++) for (let k = 0; k < K; k++) { const r0 = Math.max(0, r - 1), r1 = Math.min(rows.length - 1, r + 1), k0 = Math.max(0, k - 1), k1 = Math.min(K - 1, k + 1), A = at(r0, k), B = at(r1, k), L = at(r, k0), R = at(r, k1); const ax = Vn[B] - Vn[A], ay = Vn[B + 1] - Vn[A + 1], az = Vn[B + 2] - Vn[A + 2], bx = Vn[R] - Vn[L], by = Vn[R + 1] - Vn[L + 1], bz = Vn[R + 2] - Vn[L + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = Math.hypot(nx, ny, nz) || 1, q = (b + r * K + k) * 3; N[q] = nx / l; N[q + 1] = ny / l; N[q + 2] = nz / l; }
    for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < K - 1; k++) { const q = b + r * K + k; this.i.push(q, q + 1, q + K, q + 1, q + K + 1, q + K); } return this;
  }
  build() {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(), n = this.count; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); const N = new Int8Array(n * 4); for (let k = 0; k < n; k++) { N[k * 4] = this.n[k * 3] * 127; N[k * 4 + 1] = this.n[k * 3 + 1] * 127; N[k * 4 + 2] = this.n[k * 3 + 2] * 127; } g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 4));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
  /** Kendinden ışıklı üçgenleri yerel zemine göre aynala (ıslak yansıma) */
  mirror(test = null, stretch = 1.12) {
    const I = this.i, map = new Map(), P = [], U = [], Cc = [], Y = [], X = []; for (let t = 0; t < I.length; t += 3) { if (!(this.c[I[t] * 4 + 3] > 0 || test && test(this, I[t]))) continue; for (let k = 0; k < 3; k++) { const q = I[t + k]; let m = map.get(q); if (m === undefined) { m = P.length / 3; map.set(q, m); P.push(this.p[q * 3], this.g[q] - (this.p[q * 3 + 1] - this.g[q]) * stretch, this.p[q * 3 + 2]); U.push(this.u[q * 2], this.u[q * 2 + 1]); Cc.push(this.c[q * 4], this.c[q * 4 + 1], this.c[q * 4 + 2], this.c[q * 4 + 3]); Y.push(this.g[q]); } X.push(m); } }
    if (!X.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Cc), 4)); g.setAttribute('gy', new THREE.BufferAttribute(new Float32Array(Y), 1)); g.setIndex(P.length / 3 > 65535 ? X : new THREE.BufferAttribute(new Uint16Array(X), 1)); g.computeBoundingSphere(); return g;
  }
}
/** Bölgelere ayrılmış katmanlar: layer adı -> malzeme; her hücre tek çağrı */
export class Regions {
  constructor(cell, cx = 0, cz = 0) { this.cell = cell; this.cx = cx; this.cz = cz; this.map = new Map(); }
  get(layer, x, z) { const k = layer + ':' + Math.round((x - this.cx) / this.cell) + ':' + Math.round((z - this.cz) / this.cell); let g = this.map.get(k); if (!g) { g = new Geo(); g.layer = layer; this.map.set(k, g); } return g; }
  finish(group, mats, setup) { for (const g of this.map.values()) { const b = g.build(); if (!b) continue; const m = new THREE.Mesh(b, mats[g.layer]); m.name = g.layer; m.matrixAutoUpdate = false; m.receiveShadow = true; setup?.(m, g, g.layer); group.add(m); } }
}
