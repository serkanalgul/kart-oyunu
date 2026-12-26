// Pofuduk: koca panda, minicik hasır şapka; bambudan tamponlu, tombul küvet kart. Arkadaki bambu demeti egzozdur.
import * as P from '../parts.js';
const G = '#2fb457', G2 = '#1b8440', CR = '#fff3cf', BK = '#23222e', WH = '#fffdf8', PI = Math.PI;
export function build(b) {
  P.rig(b, { torso: [0, .5, -.22], neck: [0, 1.05, -.2], shoulder: [.27, .92, -.2], elbow: [.43, .78, -.02], wheel: [0, .86, .27], wr: .16 });
  P.wheel(b, 'wheelF', { x: .61, z: .66, r: .3, w: .28, rim: CR, rm: 'paint', style: 'dish', cap: G, capM: 'paint', blocks: 9 }); P.wheel(b, 'wheelR', { x: .62, z: -.64, r: .36, w: .34, rim: CR, rm: 'paint', style: 'dish', cap: G, capM: 'paint', blocks: 9 }); P.axles(b); P.floor(b, { w: .62, z0: -.85, z1: .85, y: .28 });
  const S = [[-1.0, .55, .33, .13, .15, 3.4], [-.86, .55, .4, .19, .21, 3.4], [-.3, .54, .45, .2, .23, 3.2], [.25, .53, .42, .19, .22, 3.2], [.72, .52, .37, .19, .21, 3.2], [.94, .5, .31, .15, .18, 3], [1.02, .49, .2, .09, .11, 2.6]];
  b.add(b.loft(S, { n: 26, sub: 3 }), { c: G, m: 'paint', g: .25 });
  b.add(b.loft(S, { arc: [-.42, -.02], nz: 2, t: [.03, .93], off: .007 }), { c: CR, m: 'paint', mir: true, occ: false, g: 0 }); b.add(b.loft(S, { arc: [PI * .36, PI * .64], nz: 4, t: [.62, .97], off: .007 }), { c: CR, m: 'paint', occ: false, g: 0 });
  b.add(b.patch(.2, .02, .2, 0, 1.2, .01, .01, 0, 2), { c: CR, occ: false }); b.add(b.quad(.25, .25), { cell: 'num_pofuduk', c: CR, m: 'decal', p: [0, .727, .66], r: [-PI / 2 + .04, 0, 0], occ: false, g: 0, ao: 0 });
  b.add(b.loft(S, { arc: [.12, .62], nz: 3, t: [.34, .5], off: .009, uvf: (a, z) => [1 - z, a] }), { cell: 'leaf', c: G, m: 'paint', mir: true, occ: false, g: .1 });
  // bambu tampon, yan korkuluk
  P.bamboo(b, [-.5, .42, 1.07], [.5, .42, 1.07], .062, { k: 5 }); P.bamboo(b, [-.4, .56, 1.03], [.4, .56, 1.03], .048, { k: 4 }); for (const s of [1, -1]) { b.add(b.torus(.075, .016, 10, 5), { c: '#c79a56', m: 'cloth', p: [s * .27, .49, 1.05], s: [.9, 1.6, 1], occ: false }); }
  P.lamp(b, [.3, .64, .92], .085, { rim: CR, rm: 'paint' });
  // arka bambu demeti (egzoz) + yapraklar
  P.exhaust(b, [[.2, .46, -.7, .05], [.24, .44, -.9, .05], [.26, .44, -1.0, .062]], { c: '#8fbf3a', m: 'satin', inner: '#20140c' });
  for (const [x, y, h, r, a] of [[.3, .6, .52, .058, .1], [.4, .58, .4, .05, .28], [.21, .6, .36, .048, -.02]]) for (const s of [1, -1]) { const q = s > 0 ? 1 : .9; P.bamboo(b, [x * s, y, -.8], [(x + Math.sin(a) * h) * s, y + h * q, -.88 - h * .12], r, { k: 3 }); } b.add(b.torus(.13, .02, 14, 5), { c: '#c79a56', m: 'cloth', p: [.32, .74, -.83], r: [PI / 2 - .1, 0, 0], s: [1.25, .8, 1.4], mir: true, occ: false });
  b.bone('lf', 'chassis', [.36, 1.1, -.94]); b.bone('lf2', 'chassis', [-.36, 1.05, -.94]); for (const [s, bn] of [[1, 'lf'], [-1, 'lf2']]) for (const [ry, rx, l] of [[.6, .8, .26], [-1.2, 1.0, .24], [2.4, .7, .22]]) P.leaf(b, [s * .355, 1.1, -.93], l, .045, [rx, ry * s, 0], '#4fc04a', bn);
  b.add(b.rbox(.3, .13, .05, .03), { c: CR, m: 'paint', p: [0, .56, -1.0], occ: false }); P.tail(b, [.105, .6, -1.02], .07, .06, '#ff3020', { rim: CR }); P.plate(b, 'pofuduk', .47, -1.035);
  // kokpit
  b.add(b.torus(.36, .06, 26, 8), { c: '#7a4a28', m: 'leather', p: [0, .72, -.18], r: [PI / 2, 0, 0], s: [1.02, 1.05, .9] }); P.steering(b, { c: '#c79a56', hub: CR });
  // panda gövde: beyaz göbek, siyah omuz kuşağı
  const F = { b: 'driver', m: 'fur' }; b.add(b.ell(.35, .33, .3, 22), { ...F, c: p => p.y > .86 ? BK : WH, p: [0, .8, -.19], g: .1, def: v => { if (v.y > .9) v.x *= .94; } }); P.arms(b, { c: BK, m: 'fur', r: .1, r1: .085, hand: BK, hm: 'fur', hr: .092 });
  const hy = 1.34, hz = -.17, H = { b: 'head', m: 'fur' }; b.add(b.ell(.42, .35, .36, 30), { ...H, c: WH, p: [0, hy, hz], g: .1, def: v => { if (v.y < hy) v.x *= 1.05; } });
  for (const s of ['L', 'R']) b.bone('ear' + s, 'head', [(s === 'L' ? 1 : -1) * .29, 1.59, -.2]); b.add(b.ell(.135, .135, .085, 20), { b: 'earL', m: 'fur', c: BK, p: [.31, 1.64, -.2], mir: true }); b.add(b.ell(.075, .078, .03, 10), { b: 'earL', m: 'fur', c: '#4a4658', p: [.312, 1.64, -.127], mir: true, occ: false });
  b.add(b.ell(.115, .15, .06, 14), { ...H, c: BK, p: [.165, 1.35, .125], r: [-.05, .38, .5], mir: true, occ: false, ao: .3 });
  P.eyes(b, { x: .155, y: 1.375, z: .137, r: .08, yaw: .3, cell: 'eyeDark', lid: BK, lm: 'fur', open: 2.3, sy: 1.1 });
  b.add(b.ell(.15, .105, .1, 16), { ...H, c: WH, p: [0, 1.235, .15], g: .05, occ: false, ao: .5 }); b.add(b.ell(.058, .042, .04, 12), { b: 'head', c: '#1a1218', m: 'glass', p: [0, 1.295, .232], occ: false, ao: 0 }); P.mouth(b, { rx: .15, ry: .105, rz: .1, c: [0, 1.235, .15], pitch: -.22, w: 1.1, h: .85, col: WH, m: 'fur', open: [0, 1.17, .225], or: .058 }); b.add(b.patch(.42, .35, .36, .85, -.28, .3, .3, .012, 4), { ...H, cell: 'blush', c: WH, p: [0, hy, hz], mir: true, occ: false, g: 0, ao: 0 });
  P.bamboo(b, [.07, 1.19, .235], [.32, 1.26, .33], .02, { k: 2, o: { b: 'head' } }); P.leaf(b, [.3, 1.26, .325], .13, .03, [.6, 1.3, 0], '#4fc04a', 'head');
  // minicik hasır şapka
  b.bone('hat', 'head', [.05, 1.68, -.15]); const h = { b: 'hat', p: [.05, 1.67, -.15], r: [-.08, 0, -.16], occ: false }; b.add(b.lathe([[0, 0], [.15, 0], [.165, .012], [.15, .024], [.095, .026], [.09, .1], [.07, .118], [0, .12]], 20, .4), { ...h, c: '#f0cf7a', m: 'cloth' }); b.add(b.lathe([[.098, .026], [.101, .03], [.098, .06], [.09, .062]], 18, .5), { ...h, c: '#e23a34', m: 'cloth', ao: 0 });
  b.add(b.ell(.09, .09, .08, 10), { ...F, c: WH, p: [0, .86, -.52], occ: false });
  return { chains: [{ bones: ['earL'], k: 220, c: 13, side: .2, fwd: .35 }, { bones: ['earR'], k: 210, c: 12, side: .2, fwd: .35 }, { bones: ['hat'], k: 150, c: 7, side: .3, fwd: .4 }, { bones: ['lf'], k: 60, c: 4, side: .7, fwd: .8, flap: .05 }, { bones: ['lf2'], k: 55, c: 4, side: .7, fwd: .8, flap: .05 }], top: 2.0, energy: .7, roll: 1.25, sleepy: .12 };
}
