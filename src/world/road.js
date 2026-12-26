// Yol yüzeyi, kerb, banket, bariyer şeritleri. Bütün pistler ortak kullanır.
import * as THREE from 'three';

/** cols: [{lat:(i)=>metre, y:(i)=>yüzeye göre yükseklik, u}] boyunca şerit ağı üretir. vScale: metre başına v */
export function ribbon(track, cols, material, { from = 0, to = 1, vScale = 0.1, name = 'ribbon', cast = false } = {}) {
  const n = track.n, i0 = Math.round(from * n), cnt = Math.round((to - from) * n), K = cols.length;
  const pos = new Float32Array((cnt + 1) * K * 3), uv = new Float32Array((cnt + 1) * K * 2), idx = [];
  for (let a = 0; a <= cnt; a++) { const i = (i0 + a + n) % n, s = i * track.step;
    for (let c = 0; c < K; c++) { const lat = cols[c].lat(i), q = (a * K + c);
      pos[q * 3] = track.px[i] - track.tz[i] * lat; pos[q * 3 + 1] = track.py[i] + track.bank[i] * lat + (cols[c].noRamp ? 0 : track.rampHeight(s, lat)) + (cols[c].y?.(i) ?? 0); pos[q * 3 + 2] = track.pz[i] + track.tx[i] * lat;
      uv[q * 2] = cols[c].u; uv[q * 2 + 1] = a * track.step * vScale; }
    if (a < cnt) for (let c = 0; c < K - 1; c++) { const q = a * K + c; idx.push(q, q + 1, q + K, q + 1, q + K + 1, q + K); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = cast; m.name = name; return m;
}
/** mats: {road, curb, shoulder, wall, skirt} (THREE malzemeleri; wall yoksa çizilmez) */
export function buildRoad(track, mats, { curbW = 1.0, wallH = 0.9 } = {}) {
  const g = new THREE.Group(); g.name = 'road'; const h = i => track.w[i] / 2, L = i => -h(i) - track.shL[i], R = i => h(i) + track.shR[i];
  const roadCols = []; for (let k = 0; k <= 8; k++) roadCols.push({ lat: i => (k / 8 - .5) * track.w[i], u: k / 8 });
  g.add(ribbon(track, roadCols, mats.road, { vScale: 1 / 16, name: 'yol' }));
  if (mats.curb) for (const d of [-1, 1]) { const c = [{ lat: i => d * (h(i) - .15), y: () => .03, u: 0 }, { lat: i => d * (h(i) + curbW * .5), y: () => .13, u: .5 }, { lat: i => d * (h(i) + curbW), y: () => .02, u: 1 }]; g.add(ribbon(track, d < 0 ? c.reverse() : c, mats.curb, { vScale: 1 / 4, name: 'kerb' })); }
  g.add(ribbon(track, [{ lat: L, y: () => -.02, u: 0 }, { lat: i => -h(i), y: () => -.02, u: 1 }], mats.shoulder, { vScale: 1 / 8, name: 'banketSol' }));
  g.add(ribbon(track, [{ lat: i => h(i), y: () => -.02, u: 0 }, { lat: R, y: () => -.02, u: 1 }], mats.shoulder, { vScale: 1 / 8, name: 'banketSag' }));
  if (mats.skirt) { g.add(ribbon(track, [{ lat: i => L(i) - 2.5, y: () => -5, u: 0, noRamp: true }, { lat: L, y: () => -.02, u: 1 }], mats.skirt, { vScale: 1 / 8, name: 'etekSol' })); g.add(ribbon(track, [{ lat: R, y: () => -.02, u: 0 }, { lat: i => R(i) + 2.5, y: () => -5, u: 1, noRamp: true }], mats.skirt, { vScale: 1 / 8, name: 'etekSag' })); }
  if (mats.wall) for (const [e, d] of [[L, -1], [R, 1]]) { const c = [{ lat: i => e(i), y: () => 0, u: 0 }, { lat: i => e(i), y: () => wallH, u: .8 }, { lat: i => e(i) + d * .3, y: () => wallH, u: 1 }]; const m = ribbon(track, c, mats.wall, { vScale: 1 / 6, name: 'bariyer', cast: true }); g.add(m); }
  return g;
}
