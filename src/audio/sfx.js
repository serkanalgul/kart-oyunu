// Efekt bankası, motor döngüleri, ortam döngüleri ve formantlı karakter mırıltıları. Kendine yeten fabrika (bkz. dsp.js başlığı).
export function sfxFactory(D, K) {
  const { SR, TAU, srand, rnd, nz, hz, sub, pluck, modal, fm, noise, sweep, body, tail, add, norm, sat, rms } = D, I = K.I;
  const mk = (dur, ...ls) => { const b = D.buf(dur); for (const [x, g = 1, at = 0] of ls) add(b, x, at, g); return tail(b); };
  const arp = (inst, notes, gap, len, g = 1) => notes.map((m, i) => [inst(m, len), g, i * gap]);
  const ns = (f0, f1, dur, d, o = {}) => noise({ f: [f0, f1], dur, d, ...o }), sw = (f0, f1, ft, dur, d, o = {}) => sweep({ f: [f0, f1], ft, dur, d, ...o });
  // [üretici, tepe seviye, (varsa) döngü]
  const FX = {
    // menü
    move: () => mk(.09, [modal(880, [[1, 1, .02], [2.7, .3, .01]], .09, { click: .2 })]),
    select: () => mk(.42, [I.marimba(72, .2), .8], [I.marimba(79, .2), .9, .06], [I.glock(91, .3), .35, .06]),
    back: () => mk(.3, [I.marimba(74, .2), .8], [I.marimba(67, .2), .8, .065]),
    error: () => mk(.34, [sub({ f: 175, dur: .1, wave: 'sq', fc: 1300, r: .03 }), .6], [sub({ f: 147, dur: .14, wave: 'sq', fc: 1100, r: .04 }), .6, .13]),
    type: () => mk(.05, [modal(1500, [[1, 1, .008], [1.9, .4, .006]], .05, { click: .7 })]),
    // yarış akışı
    count: () => mk(.42, [I.marimba(69, .3), .8], [sub({ f: hz(69), dur: .13, wave: 'sq', pw: .3, fc: 1900, fe: .8, fd: .1, r: .12 }), .4], [D.sweep({ f: [160, 70], ft: .03, dur: .2, d: .08 }), .5]),
    go: () => mk(1.25, ...[69, 73, 76, 81].map(m => [I.bakir(m, .55), .32]), [I.glock(93, .5), .3], [I.glock(97, .5), .22, .05], [K.P.crash(), .35], [sw(190, 50, .04, .4, .16), .7], [ns(800, 6000, .5, .16, { a: .05 }), .25]),
    lap: () => mk(.95, ...arp(I.glock, [81, 85, 88], .075, .4, .5), ...arp(I.marimba, [69, 73, 76], .075, .3, .7)),
    lastlap: () => mk(1.7, ...[0, .15, .3].flatMap(t => [[I.bakir(74, .1), .5, t], [I.bakir(69, .1), .35, t]]), [I.bakir(78, .75), .5, .45], [I.bakir(74, .75), .42, .45], [I.bakir(81, .75), .4, .45], [I.glock(98, .6), .3, .45], [K.P.crash(), .32, .45], [K.P.tom(), .5, 0], [K.P.tom(), .5, .15], [K.P.tom(), .5, .3], [K.P.kick(), .8, .45]),
    posup: () => mk(.36, [I.marimba(76, .2), .7], [I.marimba(83, .2), .8, .055], [sw(500, 1100, .05, .16, .05, { wave: 'tri' }), .16]),
    posdown: () => mk(.36, [I.marimba(71, .2), .7], [I.marimba(66, .2), .75, .07]),
    fanfare: () => mk(3.4, ...[[0, .12, [67, 72, 76]], [.17, .12, [67, 72, 76]], [.34, .12, [67, 72, 76]], [.51, .42, [69, 72, 77]], [1.02, .28, [71, 74, 79]], [1.36, 1.35, [72, 76, 79, 84]]].flatMap(([t, d, n]) => n.map(m => [I.bakir(m, d), .3, t])), ...[0, .17, .34, .51, 1.02, 1.19, 1.36].map(t => [K.P.snare(), .28, t]), [K.P.kick(), .7, .51], [K.P.kick(), .8, 1.36], [K.P.crash(), .4, 1.36], ...arp(I.glock, [84, 88, 91, 96, 100, 103], .07, .5, .22).map(([x, g, t]) => [x, g, t + 1.4]), [I.basTok(48, 1.2), .5, 1.36], [I.basTok(41, .4), .5, .51], [I.basTok(43, .28), .5, 1.02]),
    finish: () => mk(2.1, ...[[0, .16, [64, 67, 72]], [.2, .16, [65, 69, 74]], [.4, 1, [67, 72, 76]]].flatMap(([t, d, n]) => n.map(m => [I.bakir(m, d), .3, t])), ...arp(I.marimba, [72, 76, 79, 84], .08, .3, .4).map(([x, g, t]) => [x, g, t + .42]), [K.P.kick(), .7, .4], [K.P.crash(), .25, .4]),
    cheer: () => crowd(2.6, true),
    // sürüş
    jump: () => mk(.32, [sw(260, 720, .11, .3, .1, { wave: 'tri', a: .01 }), .55], [ns(700, 2600, .3, .08, { a: .03 }), .4]),
    land: () => mk(.36, [sw(170, 58, .03, .34, .1, { drive: .6 }), 1], [ns(900, 320, .2, .05, { q: .6 }), .7], [modal(310, [[1, .3, .05], [2.3, .2, .03]], .2), .4]),
    ...Object.fromEntries([0, 1, 2].flatMap(v => [
      ['wall' + (v ? v + 1 : ''), () => mk(.4, [sw(240 - v * 24, 80 + v * 9, .02, .3, .08 - v * .012, { drive: .8 }), .9], [ns(1500 + v * 330, 480, .3, .05 + v * .012, { q: .5 }), .7], [modal([430, 361, 505][v], [[1, .5, .07], [[1.71, 1.58, 1.83][v], .4, .05], [2.9, .22, .03]], .35), .5])],
      ['bump' + (v ? v + 1 : ''), () => mk(.28, [sw([330, 280, 385][v], 130, .025, .22, .05, { drive: .4 }), .9], [modal([270, 322, 236][v], [[1, .7, .055], [[2.2, 1.9, 2.5][v], .35, .035]], .22), .6], [ns(1300 + v * 260, 800, .1, .018), .35])]])),
    boost: () => mk(.85, [ns(500, 3800, .8, .24, { a: .035, q: .9, sweep: .25 }), .8], [sw(150, 420, .13, .7, .22, { wave: 'saw', a: .02, drive: .5 }), .42], [sw(120, 50, .05, .3, .12), .6], [ns(6000, 3000, .4, .1, { mode: 'hp', q: .5 }), .16]),
    nitroOn: () => mk(.75, [sw(700, 90, .035, .3, .08, { drive: 1 }), .7], [ns(2500, 700, .7, .2, { q: .5, a: .004 }), .9], [ns(9000, 5200, .6, .16, { mode: 'hp', q: .6 }), .3]),
    nitroOff: () => mk(.35, [ns(4200, 700, .33, .09, { q: .8 }), .7], [modal(190, [[1, .5, .05]], .15), .4]),
    pop: () => mk(.16, [ns(900, 350, .14, .03, { q: .7 }), 1], [sw(260, 95, .015, .12, .035, { drive: 1 }), .9]),
    drift1: () => mk(.34, [sw(620, 990, .05, .3, .09, { wave: 'tri', a: .006 }), .6], [I.glock(83, .2), .4, .02]),
    drift2: () => mk(.38, [sw(780, 1240, .05, .34, .1, { wave: 'tri', a: .006 }), .6], [I.glock(87, .2), .45, .02], [ns(5000, 8000, .2, .05), .2]),
    drift3: () => mk(.5, [sw(980, 1660, .05, .4, .13, { wave: 'saw', a: .006 }), .4], [I.glock(90, .3), .5, .02], [I.glock(95, .3), .4, .07], [ns(5000, 9000, .3, .08), .3]),
    // toplama
    capsule: () => mk(.6, ...[0, .012, .03, .055, .09, .13].map((t, i) => [modal(1900 + ((i * 677) % 1900), [[1, .7, .05], [1.37, .5, .035], [2.21, .3, .02]], .25), .5 - i * .05, t]), [ns(5200, 7800, .3, .06, { mode: 'hp', q: .6 }), .55], [sw(330, 760, .06, .26, .08, { wave: 'tri', a: .01 }), .42]),
    tick: () => mk(.06, [modal(1180, [[1, 1, .012], [2.4, .5, .008]], .06, { click: .3 })]),
    itemGet: () => mk(.6, ...arp(I.marimba, [76, 81], .07, .25, .8), [I.glock(93, .4), .5, .14], [I.glock(88, .4), .3, .14]),
    // güçler
    turbo: () => mk(1, [ns(350, 5200, .95, .28, { a: .06, q: .8, sweep: .3 }), .9], [sw(110, 520, .2, .85, .28, { wave: 'saw', a: .03, drive: .8 }), .5], ...arp(I.pluckSyn, [69, 73, 76, 81], .045, .12, .26)),
    fuze: () => mk(1.1, [sw(480, 2100, .32, .75, .3, { wave: 'sin', a: .02, vib: .03, vr: 32 }), .42], [ns(1500, 5200, .9, .3, { a: .015, q: 1, sweep: .6 }), .7], [sw(230, 70, .03, .25, .07, { drive: .8 }), .8], ...[.62, .68, .73, .79, .84, .92].map(t => [ns(3800, 3000, .05, .008, { q: 1.5 }), .5, t])),
    patla: () => mk(1.35, [sw(180, 38, .07, 1, .3, { drive: 1 }), 1], [ns(2600, 220, 1.3, .3, { mode: 'lp', q: .6, sweep: .5 }), 1], [ns(7000, 3000, .3, .05, { mode: 'hp', q: .5 }), .45], ...Array.from({ length: 11 }, (_, i) => [ns(3000 + i * 320, 2500 + i * 200, .05, .01, { q: 2 }), .3 - i * .02, .24 + i * .068 + (i % 3) * .014]), ...[79, 86, 91].map((m, i) => [I.glock(m, .4), .1, .2 + i * .06])),
    kalkan: () => mk(.8, [sw(260, 620, .14, .7, .22, { wave: 'sin', a: .05, vib: .05, vr: 13 }), .7], [sw(392, 930, .14, .7, .2, { a: .06, vib: .05, vr: 13 }), .3], [ns(900, 2800, .5, .12, { a: .12, q: 2 }), .25], [I.glock(88, .4), .2, .22]),
    blok: () => mk(.55, [sw(900, 240, .05, .4, .1, { vib: .12, vr: 24 }), .8], [modal(620, [[1, .6, .12], [1.5, .4, .1], [2.02, .3, .08]], .5), .5], [ns(3500, 1500, .15, .03), .4]),
    yag: () => mk(.75, [sw(520, 170, .07, .3, .1, { a: .008 }), .7], [sw(300, 640, .05, .12, .04), .4, .2], [sw(260, 560, .05, .12, .04), .4, .31], [sw(330, 720, .05, .12, .04), .3, .42], [ns(1500, 420, .6, .16, { a: .02, q: 1.1 }), .6]),
    kay: () => mk(1.05, [sw(1500, 330, .34, .95, .4, { wave: 'tri', a: .015, vib: .07, vr: 9 }), .6], [ns(2100, 900, .7, .22, { q: 2.4, a: .03 }), .3], ...[.5, .64, .76].map((t, i) => [sw(210 + i * 60, 520 + i * 110, .035, .16, .05, { a: .006, vib: .1, vr: 28 }), .5 - i * .1, t]), [sw(150, 330, .03, .2, .06, { drive: .5 }), .45, .02]),
    takla: () => mk(.75, [ns(700, 4200, .55, .16, { a: .13, q: 1.1, sweep: .32 }), .85], [ns(3800, 900, .35, .1, { a: .05, q: 1.2 }), .45, .24], ...[0, .045, .1, .15, .21, .28].map((t, i) => [I.glock([88, 91, 95, 93, 98, 100][i], .2), .26 - i * .02, .06 + t]), [K.P.zil(), .3, .08], [K.P.zil(), .22, .24]),
    taklaIn: () => mk(.6, [sw(180, 66, .03, .3, .09, { drive: .5 }), .8], [ns(1000, 400, .15, .035, { q: .6 }), .4], ...arp(I.glock, [88, 93, 100], .045, .3, .3), ...arp(I.marimba, [76, 81], .045, .2, .5), [ns(4500, 8000, .3, .08, { a: .02 }), .18]),
    kalkis: () => mk(1.1, [sw(95, 430, .16, .95, .3, { wave: 'saw', a: .012, drive: 1 }), .55], [ns(450, 5200, 1, .3, { a: .03, q: .8, sweep: .3 }), .8], [sw(210, 50, .035, .35, .12, { drive: .8 }), .8], ...arp(I.pluckSyn, [74, 78, 81, 86], .04, .12, .3), [I.glock(98, .4), .25, .16]),
    bip: () => mk(.1, [sub({ f: 1175, dur: .045, wave: 'sq', pw: .4, fc: 3200, a: .003, r: .025 }), .7], [modal(2350, [[1, .3, .02]], .08), .4]),
    medal: () => mk(1.5, ...arp(I.glock, [81, 85, 88, 93], .085, .5, .5), ...arp(I.marimba, [69, 73, 76, 81], .085, .3, .6), [I.can(93, .6), .22, .26], [I.can(100, .6), .14, .34], [K.P.zil(), .25, .26], [sw(170, 70, .03, .25, .08), .5, .255]),
    record: () => mk(2.6, ...[[0, .1, [69, 74]], [.13, .1, [69, 74]], [.26, .1, [73, 76]], [.39, 1.1, [74, 78, 81]]].flatMap(([t, d, n]) => n.map(m => [I.bakir(m, d), .32, t])), ...arp(I.glock, [86, 90, 93, 98, 102, 98, 102, 105], .065, .4, .3).map(([x, g, t]) => [x, g, t + .42]), [K.P.kick(), .8, .39], [K.P.crash(), .4, .39], [K.P.snare(), .3, 0], [K.P.snare(), .3, .13], [K.P.snare(), .35, .26], [I.basTok(38, 1), .5, .39], [ns(1500, 9000, .4, .02, { a: .37 }), .25]),
    podium: () => mk(4.2, ...[[0, .3, [60, 64, 67]], [.4, .1, [60, 64, 67]], [.53, .1, [62, 65, 69]], [.66, .5, [64, 67, 72]], [1.2, .3, [65, 69, 74]], [1.6, .1, [67, 71, 74]], [1.73, .1, [69, 72, 76]], [1.86, 1.7, [67, 72, 76, 79]]].flatMap(([t, d, n]) => n.map(m => [I.bakir(m + 5, d), .28, t])), ...[0, .4, .53, .66, 1.2, 1.6, 1.73, 1.86].map(t => [K.P.snare(), .24, t]), ...[0, .66, 1.2, 1.86].map((t, i) => [I.basTok([41, 41, 46, 41][i], [.35, .45, .3, 1.5][i]), .5, t]), ...[0, .66, 1.86].map(t => [K.P.davul(), .55, t]), [K.P.crash(), .4, 1.86], ...arp(I.glock, [89, 93, 96, 101, 96, 101, 105], .08, .4, .22).map(([x, g, t]) => [x, g, t + 1.95])),
    simsek: () => { const b = mk(2.3, [ns(9500, 900, .5, .08, { mode: 'lp', q: .5, sweep: .22 }), 1.1], ...Array.from({ length: 12 }, (_, i) => [ns(4600 - i * 260, 1300, .07, .016, { q: .8 }), .9 - i * .06, .015 + i * .026 + (i % 3) * .011]), [sw(2100, 80, .05, .45, .12, { wave: 'saw', vib: .3, vr: 57, drive: 1 }), .5], [sw(150, 40, .09, 1.6, .5, { drive: 1 }), 1.1, .03], [ns(700, 130, 2.2, .6, { mode: 'lp', q: .8, a: .03 }), 2.2, .04], ...[.32, .58, .93].map((t, i) => [ns(620 - i * 110, 150, 1, .2, { mode: 'lp', q: .8, a: .07 }), 1.5 - i * .35, t]), [modal(98, [[1, .5, .5], [2.02, .4, .4], [3.1, .3, .28], [4.2, .2, .2]], 1.6), .7, .05]); return sat(norm(b), 2.2); },
    carp: () => mk(.5, [sw(1400, 220, .05, .4, .11, { wave: 'saw', vib: .35, vr: 48, drive: 1 }), .6], [ns(5000, 1800, .3, .06), .5]),
    miknatis: () => mk(1, ...[0, .13, .26, .39].map((t, i) => [sw(180 + i * 60, 420 + i * 120, .06, .2, .07, { wave: 'tri', a: .02 }), .5, t]), [sub({ f: 110, dur: .8, voices: 3, det: 20, fc: 500, fe: 1.6, fa: .7, fd: .2, a: .08, trem: .6, tr: 15, r: .1 }), .45]),
    darbe: () => mk(.75, [sw(420, 95, .06, .4, .12, { drive: 1 }), 1], [ns(2400, 500, .35, .08, { q: .6 }), .8], ...[0, .1, .2, .3].map((t, i) => [modal(1300 - i * 150, [[1, .5, .05], [2.7, .2, .03]], .2), .28, .12 + t])),
    zipla: () => mk(.8, [sw(150, 880, .09, .55, .2, { wave: 'tri', a: .006, vib: .14, vr: 21 }), .8], [sw(300, 1500, .1, .4, .12, { a: .01, vib: .1, vr: 21 }), .3], [ns(900, 4200, .35, .1, { a: .03, q: 1 }), .35, .04]),
    davul: () => mk(1.2, ...[[0, 1], [.2, .75], [.29, .9]].flatMap(([t, g]) => [[sw(150, 52, .05, .7, .2, { drive: 1 }), g, t], [ns(1300, 300, .12, .03, { q: .7 }), g * .6, t]]), [modal(390, [[1, .5, .07], [1.6, .35, .05], [2.3, .2, .03]], .3), .4, .29]),
    nazar: () => mk(1, ...arp(I.glock, [81, 86, 88, 93], .05, .4, .5), [sw(700, 1150, .2, .7, .25, { a: .08, vib: .04, vr: 9 }), .35], [ns(5200, 7800, .5, .14, { a: .06, q: .8 }), .2]),
    parasut: () => mk(.9, [ns(500, 2600, .5, .14, { a: .05, q: .9, sweep: .18 }), .9], [sw(160, 70, .04, .3, .09, { drive: .7 }), .9, .2], [ns(3200, 1200, .25, .05, { q: .7 }), .6, .2]),
    fisek: () => mk(.9, [sw(500, 1700, .2, .4, .12, { a: .01 }), .2], [ns(2600, 500, .5, .1, { mode: 'lp', q: .6 }), .7, .4], ...Array.from({ length: 6 }, (_, i) => [ns(4500, 4000, .04, .008, { q: 2 }), .28, .5 + i * .05])),
  };
  const PEAK = { move: .35, type: .3, tick: .4, select: .6, back: .5, error: .45, count: .75, go: .9, lap: .7, lastlap: .85, posup: .5, posdown: .45, fanfare: .9, finish: .8, cheer: .6, jump: .5, land: .8, wall: .85, bump: .75, boost: .75, nitroOn: .8, nitroOff: .4, pop: .6, drift1: .42, drift2: .46, drift3: .52, capsule: .7, itemGet: .65, turbo: .8, fuze: .75, patla: .95, kalkan: .6, blok: .75, yag: .7, kay: .6, simsek: .95, takla: .55, taklaIn: .65, kalkis: .85, bip: .4, medal: .7, record: .85, podium: .85, wall2: .85, wall3: .85, bump2: .75, bump3: .75, carp: .65, miknatis: .65, zipla: .7, davul: .95, nazar: .6, parasut: .7, darbe: .9, fisek: .55 };

  // ---- döngüler: kısa çapraz geçişle dikişsiz
  const loopify = (x, xf = .12) => { const m = Math.round(xf * SR), n = x.length - m, o = x.slice(0, n); for (let i = 0; i < m; i++) { const t = i / m; o[i] = x[i] * Math.sqrt(t) + x[n + i] * Math.sqrt(1 - t); } return o; };
  const nbuf = (d, col = 0) => { const b = D.buf(d); let l = 0; for (let i = 0; i < b.length; i++) { const w = nz(); l += (w - l) * (col || 1); b[i] = l; } return b; };
  function crowd(d, burst) { // uğultu: çok sayıda formantlı ses + alkış + ıslık
    const o = D.buf(d); add(o, body(nbuf(d, .5), [[480, 1.4, 1], [900, 1.8, .8], [1500, 2, .35]], 0), 0, .32);
    for (let i = 0; i < 26; i++) { const f = 150 + rnd() * 260, t = rnd() * (d - .7), len = .35 + rnd() * .6; add(o, body(sub({ f, gl: f * (.75 + rnd() * .2), glt: .12, dur: len, a: .08, r: .15, voices: 2, det: 35, fc: 3000, vib: .4, vr: 4 + rnd() * 3 }), [[650 + rnd() * 250, 4, 1], [1150 + rnd() * 500, 5, .6], [2600, 4, .2]], 0), t, .05 + rnd() * .05); }
    for (let i = 0; i < d * (burst ? 70 : 38); i++) add(o, noise({ f: [1100 + rnd() * 900, 1200], q: 1.3, d: .008, dur: .035 }), rnd() * (d - .05), .05 + rnd() * .1);
    if (burst) { for (let i = 0; i < 3; i++) add(o, sweep({ f: [1700, 2500 + i * 200], ft: .07, dur: .4, d: .12, a: .03, hold: .12 }), .15 + i * .55, .06); const n = o.length; for (let i = 0; i < n; i++) o[i] *= Math.min(1, i / (.12 * SR)) * Math.min(1, (n - i) / (1.3 * SR)); } return o; }
  const LOOP = {
    wind: () => loopify(body(nbuf(2.6, .35), [[420, .9, 1], [900, 1.2, .5]], 0)),
    skid: () => { const n = Math.round(1.5 * SR), o = new Float32Array(n), p = [0, 0, 0]; let w = 0; for (let i = 0; i < n; i++) { w += (nz() - w) * .004; const f = 640 * (1 + w * 1.2); let y = 0; for (let k = 0; k < 3; k++) { p[k] += f * [1, 1.503, 2.02][k] / SR; y += Math.tanh(1.8 * Math.sin(TAU * p[k])) * [.6, .35, .22][k]; } o[i] = y * (1 + w * 4) + nz() * .1; } return loopify(add(body(o, [[1250, 2, .6]], .5), body(nbuf(1.5), [[2100, 1.2, .5]], 0), 0, .5)); },
    toprak: () => { const o = body(nbuf(2, .4), [[260, 1, 1], [700, 1.2, .5]], 0); for (let i = 0; i < 90; i++) add(o, noise({ f: [900 + rnd() * 2600, 900], q: 2, d: .006 + rnd() * .012, dur: .06 }), rnd() * 1.93, .2 + rnd() * .5); return loopify(o); },
    kum: () => loopify(body(nbuf(2, .9), [[1500, .8, 1], [3800, 1, .4]], 0)),
    nitro: () => loopify(add(body(nbuf(1.8), [[1900, .8, .8], [5200, 1.1, .7]], 0), body(nbuf(1.8, .15), [[170, 1.2, 1]], 0), 0, 1.6)),
    crowd: () => loopify(crowd(4.2, false), .5),
  };

  // ---- motorlar. pat: vuruş genlik deseni (düzensiz rölanti), res: gövde formantları, b: patlama keskinliği, n: gürültü, ek: karaktere özgü katman
  const ENG = {
    zipir: { lo: 62, hi: 250, pat: [1, .82], b: .24, n: .3, k: 1.5, res: [[320, 2, .9], [780, 2.5, .8], [1700, 2.2, .45]] },
    pofuduk: { lo: 34, hi: 138, pat: [1, .55, .85, .6], b: .2, n: .35, k: 1.9, res: [[140, 1.6, 1.2], [330, 2, .9], [760, 2, .45]] },
    nine: { lo: 58, hi: 225, pat: [1, .35, .7, .35], b: .1, n: .16, k: 1.2, res: [[420, 2.2, .7], [1150, 3, .7], [2600, 3, .5]], ek: 'dikis' },
    marti: { lo: 30, hi: 128, pat: [1, .4, .9, .5, .75, .4], b: .15, n: .5, k: 1.7, res: [[180, 2.4, 1.3], [420, 2.6, .9], [980, 2, .4]], ek: 'kopuk' },
    riza: { lo: 44, hi: 178, pat: [1, .72, .9, .68], b: .2, n: .3, k: 1.7, res: [[210, 1.8, 1.1], [520, 2.2, .85], [1300, 2, .4]] },
    mirnav: { lo: 50, hi: 205, pat: [1, .9, .95, .3], b: .28, n: .45, k: 1.4, res: [[260, 2, 1], [640, 2, .7], [1500, 2, .4]], ek: 'mir' },
    ferit: { lo: 55, hi: 220, pat: [1, 1], b: .34, n: .06, k: 1.2, res: [[440, 3, .7], [880, 4, .7], [2200, 4, .35]], ek: 'robot' },
    golyat: { lo: 80, hi: 305, pat: [1, .7, .85], b: .22, n: .22, k: 1.3, res: [[520, 2.2, .9], [1250, 2.6, .7], [2600, 2.6, .35]] },
  };
  /** Motor döngüsü. L: 0,1,2 (düşük/orta/yüksek devir). Dönüş {data, f} f = gerçek vuruş frekansı */
  function engine(id, L) {
    const e = ENG[id] ?? ENG.riza; srand(id.length * 31 + L * 7 + id.charCodeAt(0)); const f0 = e.lo * Math.pow(e.hi / e.lo, [.12, .52, .92][L]), P = e.pat.length, cyc = Math.max(P, Math.round(.95 * f0 / P) * P), n = Math.round(cyc * SR / f0), f = cyc * SR / n, per = n / cyc, x = new Float32Array(n), amp = Array.from({ length: cyc }, (_, i) => e.pat[i % P] * (1 + nz() * (.1 - L * .025))), jit = Array.from({ length: cyc }, () => nz() * .012 * per);
    let nl = 0; for (let i = 0; i < n; i++) { const c = Math.min(cyc - 1, Math.floor(i / per)), ph = (i - c * per) / per, a = amp[c]; const u = ph / e.b; const pulse = u < 1 ? Math.sin(Math.PI * u) * (1 - u * .4) : -.35 * Math.exp(-(u - 1) * 2.2); nl += (nz() - nl) * .55; x[i] = a * (pulse + .4 * Math.sin(TAU * ph) + .22 * Math.sin(2 * TAU * ph + .7)) + nl * e.n * a * Math.exp(-ph * 4); }
    if (e.ek === 'robot') for (let i = 0; i < n; i++) { const t = i * f / SR; x[i] += .5 * Math.sin(TAU * 2 * t + 1.4 * Math.sin(TAU * 3 * t)) + .22 * Math.sin(TAU * 7 * t); }
    if (e.ek === 'mir') { const m = Math.max(1, Math.round(26 * n / SR)); for (let i = 0; i < n; i++) x[i] *= .62 + .38 * Math.sin(TAU * m * i / n); }
    if (e.ek === 'kopuk') for (let i = 0; i < cyc; i += 2) wrap(x, sweep({ f: [240 + rnd() * 120, 520 + rnd() * 200], ft: .02, dur: .06, d: .018, a: .004 }), i * per + jit[i], .55);
    if (e.ek === 'dikis') for (let i = 0; i < cyc; i++) { if (L === 2 && i % 2) continue; wrap(x, modal(2350 + (i % 2) * 520, [[1, .6, .007], [1.63, .4, .005], [2.31, .25, .004]], .03, { click: .5 }), i * per + jit[i] * 3, (i % 2 ? .5 : .85) * [1, .75, .5][L]); }
    // gövdeyi dairesel çalıştır (iki tur): dikişsiz
    const two = new Float32Array(n * 2); two.set(x); two.set(x, n); const y = body(two, e.res, .45); let o = y.slice(n); let dc = 0; for (const v of o) dc += v; dc /= n; for (let i = 0; i < n; i++) o[i] -= dc; norm(o); o = sat(o, e.k); const r = rms(o); for (let i = 0; i < n; i++) o[i] *= .22 / r; let pk = 0; for (const v of o) pk = Math.max(pk, Math.abs(v)); if (pk > .95) for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i]); return { data: o, f };
  }
  const wrap = (dst, s, at, g) => { let i = Math.round(at) % dst.length; if (i < 0) i += dst.length; for (let k = 0; k < s.length; k++) { dst[i] += s[k] * g; if (++i === dst.length) i = 0; } };

  // ---- karakter mırıltıları: gırtlak darbesi -> dört hareketli formant
  const VOW = { a: [800, 1250, 2600], e: [530, 1850, 2600], i: [310, 2350, 3100], o: [490, 880, 2500], u: [340, 760, 2400], y: [320, 1750, 2300], w: [310, 620, 2300], m: [260, 1050, 2200] };
  // f: temel perde, s: formant ölçeği, vib/vr titreme, nf: nefes, rg: hırıltı
  const VOICE = { zipir: { f: 330, s: 1.22, nf: .08 }, pofuduk: { f: 118, s: .82, nf: .12, rg: .1 }, nine: { f: 285, s: 1.12, vib: .9, vr: 8, nf: .16 }, marti: { f: 410, s: 1.3, rg: .55, nf: .2 }, riza: { f: 150, s: .95, nf: .08, rg: .06 }, mirnav: { f: 440, s: 1.35, nf: .06, vib: .25, vr: 6 }, ferit: { f: 165, s: 1, robot: 1, nf: 0 }, golyat: { f: 620, s: 1.55, nf: .05 } };
  // hece: [ünlü başlangıç, ünlü bitiş, süre, perde başlangıç, perde bitiş, (boşluk), (h: nefesli başlangıç)]
  const SAY = {
    zipir: { joy: [['i', 'i', .1, 1, 1.15], ['i', 'a', .28, 1.3, 1.7, .03]], hurt: [['a', 'o', .24, 1.5, .8], ['u', 'u', .14, .8, .7, .02]], pass: [['e', 'e', .09, 1.1, 1.3], ['o', 'i', .2, 1.3, 1.6, .03]] },
    pofuduk: { joy: [['w', 'o', .2, 1, 1.25, 0, 1], ['o', 'a', .16, 1.3, 1.4, .05, 1], ['o', 'a', .24, 1.45, 1.1, .05, 1]], hurt: [['u', 'o', .4, 1.4, .75]], pass: [['m', 'o', .2, 1, 1.4], ['o', 'o', .2, 1.3, 1, .03]] },
    nine: { joy: [['i', 'i', .1, 1, 1.2, 0, 1], ['i', 'i', .1, 1.25, 1.35, .04, 1], ['i', 'e', .26, 1.5, 1.1, .04, 1]], hurt: [['a', 'y', .28, 1.4, 1], ['a', 'a', .18, 1.1, .85, .04]], pass: [['y', 'u', .22, 1, 1.5], ['u', 'u', .12, 1.5, 1.3, .02]] },
    marti: { joy: [['a', 'e', .13, 1.1, 1], ['a', 'e', .13, 1.2, 1.05, .04], ['a', 'a', .26, 1.35, .95, .04]], hurt: [['e', 'a', .34, 1.5, .8]], pass: [['a', 'e', .12, 1, 1.2], ['a', 'e', .18, 1.2, .95, .04]] },
    riza: { joy: [['a', 'i', .15, 1, 1.25, 0, 1], ['y', 'e', .3, 1.45, 1.2, .02]], hurt: [['o', 'o', .2, 1.4, 1.1], ['a', 'i', .22, 1.1, .8, .02]], pass: [['o', 'o', .1, 1.1, 1.2, 0, 1], ['a', 'a', .22, 1.4, 1.1, .05]] },
    mirnav: { joy: [['m', 'i', .1, .9, 1.1], ['i', 'a', .2, 1.15, 1.35], ['a', 'u', .2, 1.35, .95]], hurt: [['i', 'a', .16, 1.7, 1.5], ['a', 'o', .24, 1.5, .8]], pass: [['m', 'i', .12, .9, 1.3], ['i', 'u', .16, 1.3, 1.1]] },
    ferit: { joy: [['i', 'i', .09, 1, 1], ['u', 'u', .09, 1.5, 1.5, .02], ['i', 'a', .2, 2, 2, .02]], hurt: [['o', 'o', .12, 1.33, 1.33], ['u', 'o', .28, 1, .5, .02]], pass: [['e', 'e', .08, 1.5, 1.5], ['o', 'i', .16, 2, 2, .02]] },
    golyat: { joy: [['i', 'i', .08, 1, 1.15], ['i', 'i', .08, 1.1, 1.25, .03], ['i', 'a', .2, 1.3, 1.6, .03]], hurt: [['i', 'u', .26, 1.6, .85]], pass: [['i', 'i', .08, 1, 1.2], ['u', 'i', .14, 1.1, 1.5, .02]] },
  };
  function voice(id, kind) {
    const V = VOICE[id] ?? VOICE.riza, syl = (SAY[id] ?? SAY.riza)[kind]; srand(id.charCodeAt(1) * 13 + kind.length); const T = syl.reduce((s, y) => s + y[2] + (y[5] ?? 0), 0) + .06, n = Math.ceil(T * SR), o = new Float32Array(n), st = [0, 0, 0, 0].map(() => [0, 0]); let p = 0, t0 = 0, lp = 0, nl = 0, cr = 1;
    for (const y of syl) { t0 += y[5] ?? 0; const s0 = Math.round(t0 * SR), m = Math.round(y[2] * SR), A = VOW[y[0]], B = VOW[y[1]]; const c = [];
      for (let i = 0; i < m + 900 && s0 + i < n; i++) {
        const u = Math.min(1, i / m), t = (s0 + i) / SR; if ((i & 15) === 0) { const e = u * u * (3 - 2 * u); for (let k = 0; k < 4; k++) { const F = (k < 3 ? A[k] + (B[k] - A[k]) * e : 3600) * V.s, g = Math.tan(Math.PI * Math.min(F, 13000) / SR), R = [.11, .085, .075, .08][k]; c[k] = [g, 2 * R, 1 / (1 + g * (g + 2 * R))]; } if (V.rg) cr = 1 + V.rg * nz() * .5; }
        let f = V.f * (y[3] + (y[4] - y[3]) * u); if (V.vib) f *= Math.pow(2, V.vib / 12 * Math.sin(TAU * V.vr * t)); if (V.rg) f *= 1 + (cr - 1) * .12; const dt = f / SR; p += dt; if (p >= 1) p -= 1; let g = V.robot ? (p < .3 ? 1 : -.43) : (p < .6 ? Math.sin(Math.PI * p / .6) ** 2 * (p < .42 ? 1 : 1 - (p - .42) / .18) : 0) - .24; const d = g - lp; lp = g; g = (V.robot ? g * .16 : 0) + d * (V.robot ? .35 : 90 / f * 4); nl += (nz() - nl) * .7; const hh = y[6] && i < .045 * SR ? 1 - i / (.045 * SR) : 0; const x = (g * (1 - hh * .8) + nl * (V.nf * .3 + hh * .22)) * (V.rg ? cr : 1);
        let z = 0; for (let k = 0; k < 4; k++) { const [gg, r2, a1] = c[k], s = st[k], v3 = x - s[1], v1 = a1 * s[0] + gg * a1 * v3, v2 = s[1] + gg * v1; s[0] = 2 * v1 - s[0]; s[1] = 2 * v2 - s[1]; z += v1 * r2 * [1, .75, .4, .2][k] * 3; } if (V.robot) z *= .7 + .3 * Math.sign(Math.sin(TAU * 62 * t));
        const at = y[6] ? .02 : .008, env = Math.min(1, i / (at * SR)) * (i < m ? 1 - .25 * u : .75 * Math.exp(-(i - m) / 220)); o[s0 + i] += z * env; } t0 += y[2]; }
    norm(o); return norm(tail(sat(o, 1.4)), .8);
  }
  const fx = name => { srand(name.length * 131 + name.charCodeAt(0) * 7 + name.charCodeAt(name.length - 1)); return norm(FX[name](), PEAK[name] ?? .7); };
  const loop = name => { srand(name.charCodeAt(0) * 17); const b = LOOP[name](); const r = rms(b); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * .16 / r); return b; };
  return { FX: Object.keys(FX), LOOPS: Object.keys(LOOP), fx, loop, engine, voice, ENG, VOICE };
}
