// Pistin altına oturan arazi yardımcıları (manzara ajanları kullanır).
import * as THREE from 'three';
import { smooth, lerp } from './util.js';

/** (x,z)->{d: yol merkezine uzaklık - koridor yarıçapı, y: yakındaki en alçak yol yüksekliği} */
export function roadField(track, reach = 60) {
  const cell = 16, map = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663;
  for (let i = 0; i < track.n; i += 2) { const k = key(Math.floor(track.px[i] / cell), Math.floor(track.pz[i] / cell)); (map.get(k) ?? map.set(k, []).get(k)).push(i); }
  const R = Math.ceil(reach / cell);
  return (x, z) => { let d = 1e9, y = 0, low = 1e9; const ci = Math.floor(x / cell), cj = Math.floor(z / cell);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const l = map.get(key(ci + a, cj + b)); if (!l) continue;
      for (const i of l) { const dx = x - track.px[i], dz = z - track.pz[i], lat = dx * -track.tz[i] + dz * track.tx[i], e = Math.hypot(dx, dz) - track.w[i] / 2 - (lat > 0 ? track.shR[i] : track.shL[i]);
        const yy = track.py[i] - Math.abs(track.bank[i]) * (track.w[i] / 2 + 4);
        if (e < d) { d = e; y = yy; } if (e < 5 && yy < low) low = yy; } }
    return { d, y: d < 5 ? Math.min(low, y) : y }; };
}
/** Araziyi yolla kaynaştıran yükseklik fonksiyonu. natural(x,z) = doğal arazi. */
export function terrainHeight(track, natural, { blend = 34, drop = 0.7 } = {}) {
  const field = roadField(track, blend + 22);
  const f = (x, z) => { const r = field(x, z), h = natural(x, z); if (r.d > blend) return h; const t = smooth(3, blend, r.d); return lerp(r.y - drop, h, t); };
  f.field = field; return f;
}
/** Tek parça arazi ağı. color(x,z,h,slope)->THREE.Color */
export function terrainMesh(track, height, { pad = 160, cell = 7, material, color } = {}) {
  const b = track.bounds, w = b.maxX - b.minX + pad * 2, h = b.maxZ - b.minZ + pad * 2, nx = Math.ceil(w / cell), nz = Math.ceil(h / cell);
  const g = new THREE.PlaneGeometry(w, h, nx, nz); g.rotateX(-Math.PI / 2); g.translate((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  if (color) { const N = g.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = color(p.getX(i), p.getZ(i), p.getY(i), 1 - N.getY(i)); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = 'terrain'; return m;
}
