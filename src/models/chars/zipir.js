// Zıpır: hiperaktif tilki, oyuncak çift kuyruklu uçak kart. Pervane döner, kuyruk savrulur.
import * as P from '../parts.js';
const O = '#ff6a08', O2 = '#e2540a', CR = '#fff0d6', BR = '#5a2c16', DK = '#33180f', TL = '#1fb5b0';
export function build(b) {
  const PI = Math.PI; P.rig(b, { neck: [0, 1.0, -.2] });
  P.wheel(b, 'wheelF', { x: .57, z: .68, r: .27, w: .2, rim: CR, rm: 'paint', style: 'dish', cap: O, capM: 'paint' }); P.wheel(b, 'wheelR', { x: .57, z: -.62, r: .33, w: .27, rim: CR, rm: 'paint', style: 'dish', cap: O, capM: 'paint' }); P.axles(b); P.floor(b, { w: .5, z0: -.75, z1: .8 });
  // gövde
  const S = [[-1.02, .56, .09, .08, .07, 2.1], [-.72, .5, .25, .2, .17, 2.3], [-.25, .46, .38, .22, .2, 2.5], [.25, .45, .37, .21, .2, 2.5], [.66, .46, .3, .2, .19, 2.3], [.94, .47, .25, .18, .19, 2.1]];
  b.add(b.loft(S, { n: 24, sub: 3 }), { c: O, m: 'paint', g: .3 });
  for (const a of [[1.18, 1.38], [1.76, 1.96]]) b.add(b.loft(S, { arc: a, nz: 2, t: [.02, .98], off: .006, sub: 3 }), { c: CR, m: 'paint', occ: false, g: 0 });
  b.add(b.loft([[.86, .47, .27, .2, .21, 2.1], [.93, .47, .285, .215, .225, 2.1], [1.02, .47, .26, .2, .21, 2.1], [1.05, .47, .2, .16, .16, 2]], { n: 24, sub: 3 }), { c: CR, m: 'paint', g: .2 });
  b.add(P.rotX(b.lathe([[0, .19], [.05, .165], [.095, .08], [.11, 0], [0, 0]], 18, .4)), { b: b.bone('prop', 'chassis', [0, .47, 1.05]), c: '#ffc83a', m: 'paint', p: [0, .47, 1.05], occ: false });
  for (let i = 0; i < 3; i++) b.add(b.extr([[0, 0], [.055, .1], [.06, .25], [0, .32], [-.045, .24], [-.03, .1]], .022, .008), { b: 'prop', c: (p) => Math.hypot(p.x, p.y - .47) > .27 ? '#ffc83a' : '#8a4a24', m: 'plastic', p: [0, .47, 1.09], r: [0, .35, i * PI * 2 / 3], order: 'ZXY', occ: false, ao: 0 });
  // kanatlar + uç
  b.add(b.extr([[0, .3], [.3, .24], [.42, .08], [.4, -.14], [.28, -.24], [0, -.28]], .075, .03), { c: (p) => p.x > .6 ? TL : O, m: 'paint', p: [.33, .47, .02], r: [-PI / 2, 0, 0], mir: true, g: .1 });
  b.add(b.quad(.2, .2), { cell: 'num_zipir', c: O, m: 'decal', p: [.49, .512, .02], r: [-PI / 2, 0, 0], mir: true, keepUv: false, occ: false, g: 0, ao: 0 });
  // yatay kuyruk kanadı + uç plakaları (arkadan okunur)
  b.add(b.extr([[0, .14], [.26, .12], [.4, .03], [.4, -.17], [.2, -.2], [0, -.17]], .07, .03), { c: (p) => p.x > .4 ? CR : O, m: 'paint', p: [.06, .64, -.86], r: [-PI / 2 - .12, .3, 0], order: 'ZYX', def: v => { v.y += v.x * .42; }, mir: true, g: .1 });
  b.add(b.extr([[-.19, -.06], [.12, -.08], [.12, .1], [0, .2], [-.17, .22], [-.22, .1]], .06, .024), { c: TL, m: 'paint', p: [.475, .85, -.88], r: [0, -PI / 2, 0], mir: true, g: .15 });
  P.tail(b, [.475, .89, -1.07], .035, .13, '#ff3020', { rr: .015 }); P.exhaust(b, [[.3, .42, .5, .045], [.42, .36, .2, .05], [.4, .34, -.3, .05], [.33, .36, -.82, .056]]); P.plate(b, 'zipir', .36, -.98);
  // kokpit
  b.add(b.torus(.3, .05, 26, 8), { c: BR, m: 'leather', p: [0, .655, -.16], r: [PI / 2 - .05, 0, 0], s: [.98, 1.15, .8] }); b.add(b.cap(.3, PI * .32, 16), { c: '#bfe9f5', m: 'glass', p: [0, .56, .14], r: [-.75, 0, 0], s: [.85, .9, .9], occ: false });
  P.steering(b);
  // tilki
  b.add(b.ell(.235, .27, .2, 18), { b: 'driver', c: '#8a4a26', m: 'leather', p: [0, .76, -.22] }); b.add(b.torus(.15, .07, 18, 8), { b: 'driver', c: CR, m: 'fur', p: [0, .96, -.2], r: [PI / 2 + .1, 0, 0], s: [1.15, 1, .9] }); P.arms(b, { c: '#8a4a26', m: 'leather', hand: DK, hm: 'fur', cuff: CR });
  const hy = 1.27, hz = -.17, H = { b: 'head', m: 'fur' }; b.add(b.ell(.35, .32, .32, 24), { ...H, c: (p) => p.z > .02 && p.y < 1.2 - (Math.abs(p.x) < .1 ? .04 : 0) ? '#fffaf0' : O, p: [0, hy, hz], g: .12, def: v => { const t = (v.y - hy) / .32; v.x *= 1 - .16 * Math.max(0, t) + .1 * Math.max(0, -t) * (t > -.8); } });
  for (const [y, z, l, a] of [[1.2, -.05, .17, -.3], [1.11, -.03, .15, -.55]]) b.add(b.tube([[.26, y, z, .07], [.36, y - .02, z - .02, .055], [.36 + l * .55, y + Math.sin(a) * l * .8, z - .06, .008]], { n: 8, sub: 3, sq: 1.2 }), { ...H, c: '#fffaf0', mir: true, occ: false });
  b.add(b.tube([[0, 1.18, .02, .15], [0, 1.165, .16, .115], [0, 1.175, .3, .05]], { n: 16, sub: 4 }), { ...H, c: (p, n) => p.y > 1.2 + (.3 - p.z) * .1 ? O : '#fffaf0', g: .1, s: [1.12, 1, 1] }); b.add(b.ell(.052, .042, .04, 12), { b: 'head', c: '#1c1014', m: 'glass', p: [0, 1.205, .325], occ: false, ao: 0 });
  P.eyes(b, { x: .135, y: 1.32, z: .055, r: .098, yaw: .22, cell: 'eyeFox', lid: O, lm: 'fur', brow: { y: .15, w: .06, r: .022, c: BR, z: .06 } }); P.mouth(b, { rx: .118, ry: .108, rz: .155, c: [0, 1.165, .16], pitch: -.62, w: 1, h: .7, col: '#fffaf0', m: 'fur', open: [0, 1.085, .22], or: .062 });
  for (const s of ['L', 'R']) b.bone('ear' + s, 'head', [(s === 'L' ? 1 : -1) * .2, 1.5, -.2]); const ear = (k) => [[-.13 * k, 0], [-.1 * k, .2 * k], [.02 * k, .4 * k], [.09 * k, .22 * k], [.12 * k, 0]];
  b.add(b.extr(ear(1), .1, .045), { b: 'earL', m: 'fur', c: (p) => p.y > 1.71 ? DK : O, p: [.2, 1.46, -.2], r: [-.08, .25, -.3], mir: true, g: .1 }); b.add(b.extr(ear(.62), .03, .012), { b: 'earL', m: 'fur', c: '#ffd9c0', p: [.222, 1.505, -.153], r: [-.08, .25, -.3], mir: true, occ: false });
  for (let i = 0; i < 3; i++) b.add(b.tube([[(i - 1) * .04, 1.55, -.1, .045], [(i - 1) * .1, 1.66 + (i === 1) * .03, -.14, .008]], { n: 7, sub: 3 }), { ...H, c: O2, occ: false });
  for (const [x, y, l] of [[0, 1.16, .13], [.1, 1.13, .1], [-.1, 1.13, .1], [.05, 1.05, .1], [-.05, 1.05, .1]]) b.add(b.tube([[x, y + .05, -.42, .06], [x * 1.25, y - l * .6, -.5, .006]], { n: 6, sub: 3 }), { ...H, c: O2, occ: false });
  // havacı gözlüğü
  b.add(b.torus(.337, .034, 28, 6), { b: 'head', c: BR, m: 'leather', p: [0, 1.41, -.17], r: [PI / 2 - .18, 0, 0], s: [.94, .94, 1.5], occ: false }); for (const s of [1, -1]) { b.add(P.rotX(b.lathe([[.1, -.05], [.108, .02], [.095, .045], [.078, .03]], 18, .6)), { b: 'head', c: '#e8a83a', m: 'gold', p: [s * .108, 1.475, .115], r: [-.45, s * .3, 0], order: 'YXZ', occ: false, ao: .4 }); b.add(b.cap(.14, PI * .2, 12), { b: 'head', c: '#7fe6f0', m: 'glass', p: [s * .085, 1.43, .035], r: [-.45, s * .3, 0], order: 'YXZ', occ: false, ao: 0, g: .3 }); } b.add(b.rbox(.09, .075, .03, .012, 1), { b: 'head', c: '#e8a83a', m: 'gold', p: [0, 1.345, -.5], r: [-.2, 0, 0], occ: false });
  // kuyruk
  const T = [[0, .68, -.42], [0, .8, -.68], [0, 1.0, -.88], [0, 1.27, -.95]], tb = T.map((p, i) => b.bone('tail' + i, i ? 'tail' + (i - 1) : 'chassis', p)); b.add(b.tube([[...T[0], .06], [...T[1], .13], [...T[2], .175], [...T[3], .13], [0, 1.44, -.9, .012]], { n: 14, sub: 4 }), { b: 'tail0', chain: [...tb, 'tail3'], c: (p, n, t) => t > .66 + .04 * Math.sin(Math.atan2(p.x, p.z + .93) * 5) ? '#fffaf0' : O, m: 'fur', g: .1 });
  return { chains: [{ bones: tb, k: 70, c: 6, side: 1.4, fwd: .5, wag: .22, wind: .1 }, { bones: ['earL'], k: 160, c: 11, side: .25, fwd: .6 }, { bones: ['earR'], k: 150, c: 10, side: .25, fwd: .6 }], spin: [{ bone: 'prop', axis: 'z', idle: 14, rate: 1.1 }], top: 1.95, energy: 1.5 };
}
