// Çalgılar: her işlev (midi, süre) -> Float32Array (tek kanal). Kendine yeten fabrika (bkz. dsp.js başlığı).
export function instFactory(D) {
  const { hz, sub, pluck, modal, fm, noise, sweep, body, add, norm, sat, buf, rnd } = D;
  const N = (b, p = 1) => norm(b, p);
  // --- perdeli
  const I = {
    baglama: (m, d) => N(body(pluck({ f: hz(m), dur: Math.max(d, .16), t60: 1.5, bright: .95, pick: .12, damp: .34, strings: 2, det: 7, rel: .07 }), [[310, 3, .9], [hz(m), 5, .9], [620, 4, .5], [2300, 1.6, .7]], .75)),
    baglamaMute: (m, d) => N(body(pluck({ f: hz(m), dur: Math.min(d, .09), t60: .35, bright: .8, pick: .12, damp: .55, strings: 2, det: 7, rel: .03 }), [[310, 3, 1], [1900, 2, .5]], .8)),
    gitar: (m, d) => N(body(pluck({ f: hz(m), dur: d, t60: 1.3, bright: .7, pick: .2, damp: .5, rel: .05 }), [[110, 3, .6], [220, 3, .5]], .9)),
    pizz: (m, d) => N(body(pluck({ f: hz(m), dur: .22, t60: .5, bright: .42, pick: .3, damp: .9, rel: .09 }), [[280, 2, .9], [460, 3, .7], [1100, 2, .4]], .8)),
    arp: (m, d) => N(pluck({ f: hz(m), dur: d, t60: 2.2, bright: .55, pick: .42, damp: .7, rel: .15 })),
    kemence: (m, d) => N(body(sub({ f: hz(m), dur: d, voices: 2, det: 7, a: .022, d: .1, s: .86, r: .05, fc: 5200, fe: .35, fd: .12, vib: .2, vr: 6.4, vdl: .11, noise: .16, nfc: .8, gl: hz(m - 1), glt: .012 }), [[480, 3, 1.1], [980, 4, .9], [1650, 4, .8], [3100, 3, .9]], .25)),
    tulum: (m, d) => N(body(sub({ f: hz(m), dur: d, wave: 'sq', pw: .24, voices: 2, det: 14, a: .008, d: .05, s: .95, r: .03, fc: 6000, vib: .08, vr: 7, vdl: .05, gl: hz(m + 1), glt: .008 }), [[900, 3, 1], [1500, 4, 1], [2700, 3, .7]], .3)),
    akordeon: (m, d) => N(body(sub({ f: hz(m), dur: d, wave: 'sq', pw: .34, voices: 3, det: 13, a: .02, d: .1, s: .9, r: .05, fc: 3600 }), [[700, 2, .6], [1800, 2, .5]], .6)),
    flut: (m, d) => N(sub({ f: hz(m), dur: d, wave: 'tri', a: .035, d: .2, s: .85, r: .08, fc: 3200, vib: .17, vr: 5.2, vdl: .16, noise: .1, nfc: .9, gl: hz(m - 1), glt: .015 })),
    islik: (m, d) => N(sub({ f: hz(m), dur: d, wave: 'sin', a: .03, d: .2, s: .9, r: .08, fc: 9000, vib: .22, vr: 5.6, vdl: .12, noise: .05, nfc: .9, gl: hz(m - 2), glt: .022 })),
    yayli: (m, d) => N(sub({ f: hz(m), dur: d, voices: 4, det: 17, a: .07, d: .4, s: .85, r: .2, fc: 3400, fe: .3, fd: .5, vib: .1, vr: 5.3, vdl: .2 })),
    yayliKisa: (m, d) => N(sub({ f: hz(m), dur: Math.min(d, .13), voices: 3, det: 14, a: .012, d: .08, s: .5, r: .09, fc: 3000, fe: .6, fd: .08, noise: .08 })),
    pad: (m, d) => N(sub({ f: hz(m), dur: d, voices: 4, det: 22, a: .16, d: .5, s: .85, r: .4, fc: 1500, fe: .5, fd: .7, q: .8 })),
    koro: (m, d) => N(body(sub({ f: hz(m), dur: d, voices: 3, det: 18, a: .14, d: .3, s: .9, r: .35, fc: 4200, vib: .13, vr: 5, vdl: .1, noise: .06 }), [[720, 5, 1.2], [1150, 6, .9], [2700, 5, .4]], .06)),
    super: (m, d) => N(sub({ f: hz(m), dur: d, voices: 5, det: 26, a: .008, d: .25, s: .78, r: .12, fc: 5200, fe: .8, fd: .25, vib: .12, vr: 5.5, vdl: .22 })),
    lead: (m, d) => N(sub({ f: hz(m), dur: d, wave: 'sq', pw: .38, pwm: .1, voices: 2, det: 9, a: .006, d: .3, s: .75, r: .1, fc: 2600, fe: 1.1, fd: .22, q: 1.1, vib: .2, vr: 5.8, vdl: .16, gl: hz(m - 2), glt: .014 })),
    pluckSyn: (m, d) => N(sub({ f: hz(m), dur: Math.min(d, .14), voices: 2, det: 10, a: .002, d: .09, s: .2, r: .09, fc: 900, fe: 2.6, fd: .07, q: 1.6 })),
    bakir: (m, d) => N(sub({ f: hz(m), dur: d, voices: 3, det: 13, a: .018, d: .15, s: .75, r: .06, fc: 900, fe: 1.9, fa: .035, fd: .2, q: .9, drive: .5, gl: hz(m - 1), glt: .02 })),
    basFunk: (m, d) => N(sat(body(add(pluck({ f: hz(m), dur: d, t60: 1.2, bright: .75, pick: .1, damp: .75, rel: .025 }), sub({ f: hz(m), dur: d, a: .003, d: .16, s: .5, r: .025, fc: 260, fe: 1.7, fd: .06, q: 1.4, subl: 0 }), 0, .75), [[90, 1.5, .5], [900, 2, .5]], .9), 1.6)),
    basSyn: (m, d) => N(sub({ f: hz(m), dur: d, voices: 2, det: 9, a: .003, d: .12, s: .55, r: .03, fc: 380, fe: 1.9, fd: .09, q: 1.3, subl: .35, drive: .8 })),
    basTok: (m, d) => N(sat(add(sub({ f: hz(m), dur: d, wave: 'tri', a: .004, d: .25, s: .55, r: .04, fc: 1300, fe: 1, fd: .08 }), pluck({ f: hz(m), dur: d, t60: .8, bright: .7, pick: .2, damp: .7, rel: .03 }), 0, 1.1), 2.6)),
    ep: (m, d) => N(fm(hz(m), [{ r: 1, g: 1, d: 1.1, mr: 1, i: 1.1, id: .25 }, { r: 1.002, g: .5, d: .8, mr: 1, i: .5, id: .4 }, { r: 1, g: .16, d: .16, mr: 14, i: .9, id: .05 }], d, .07)),
    marimba: (m, d) => N(modal(hz(m), [[1, 1, .3], [3.93, .35, .09], [9.6, .12, .03]], .55, { click: .25 })),
    glock: (m, d) => N(modal(hz(m), [[1, 1, .55], [2.76, .4, .22], [5.4, .2, .09], [8.9, .08, .04]], .9, { click: .1 })),
    can: (m, d) => N(fm(hz(m), [{ r: 1, g: 1, d: .7, mr: 3.5, i: 1.5, id: .35 }, { r: 2.001, g: .35, d: .35, mr: 1.4, i: .8, id: .2 }], .7, .3)),
    kutu: (m, d) => N(add(modal(hz(m), [[1, 1, .5], [2, .22, .3], [6.2, .16, .06]], 1, { click: .18 }), modal(hz(m) * 1.003, [[1, .4, .6]], 1))),
  };
  // --- vurmalı (önceden üretilir)
  const metal = (f, dur, d, hp) => { const b = buf(dur), rs = [1, 1.342, 1.232, 1.553, 1.77, 2.02, 2.51]; for (const r of rs) { const w = f * r / D.SR; let p = rnd(); for (let i = 0; i < b.length; i++) { p += w; if (p >= 1) p -= 1; b[i] += (p < .5 ? .15 : -.15) * Math.exp(-i / (d * D.SR)); } } let l = 0; const k = 1 - Math.exp(-D.TAU * hp / D.SR); for (let i = 0; i < b.length; i++) { l += (b[i] - l) * k; b[i] -= l; } let l2 = 0; for (let i = 0; i < b.length; i++) { l2 += (b[i] - l2) * k; b[i] -= l2; } return b; };
  const mk = (dur, ...ls) => { const b = buf(dur); for (const [x, g = 1, at = 0] of ls) add(b, x, at, g); return N(D.tail(b)); };
  const P = {
    kick: () => mk(.32, [sweep({ f: [210, 49], ft: .028, d: .13, dur: .32, drive: .8 })], [noise({ f: [3500, 900], q: .7, d: .006, dur: .03 }), .35], [sweep({ f: [900, 160], ft: .006, d: .012, dur: .05 }), .4]),
    kickYumusak: () => mk(.26, [sweep({ f: [150, 52], ft: .03, d: .1, dur: .26 })], [noise({ f: [1800, 700], d: .006, dur: .03 }), .2]),
    snare: () => mk(.28, [modal(188, [[1, 1, .07], [1.51, .7, .05], [2.3, .3, .03]], .25), .9], [noise({ f: [2600, 1900], q: .5, d: .085, dur: .28 }), 1.1], [noise({ f: [7000, 7000], q: .5, mode: 'hp', d: .05, dur: .2 }), .35]),
    snareGate: () => mk(.36, [modal(176, [[1, 1, .09], [1.6, .6, .06]], .3), 1], [noise({ f: [1900, 1500], q: .4, hold: .15, d: .035, dur: .36 }), 1.2], [noise({ f: [6500, 5000], q: .5, mode: 'hp', hold: .1, d: .04, dur: .34 }), .3]),
    clap: () => mk(.26, ...[0, .011, .023].map(t => [noise({ f: [1500, 1300], q: 1.1, d: .007, dur: .05 }), .8, t]), [noise({ f: [1450, 1200], q: .9, d: .07, dur: .22 }), .9, .031]),
    hat: () => mk(.07, [metal(420, .07, .014, 7000), 1], [noise({ f: [9000, 9000], mode: 'hp', q: .7, d: .014, dur: .07 }), .5]),
    hatAcik: () => mk(.28, [metal(420, .28, .09, 6500), 1], [noise({ f: [8500, 8500], mode: 'hp', q: .7, d: .08, dur: .28 }), .5]),
    shaker: () => mk(.09, [noise({ f: [6200, 7000], q: 1, a: .018, d: .022, dur: .09 })]),
    tef: () => mk(.2, [metal(1150, .2, .06, 6000), 1], [noise({ f: [7600, 7600], q: 2, d: .035, dur: .15 }), .7], [modal(420, [[1, .5, .02]], .06), .4]),
    zil: () => mk(.22, ...[0, .018, .03].map((t, i) => [modal(3600 + i * 610, [[1, .5, .07], [1.47, .4, .05], [2.1, .3, .04], [2.63, .2, .03]], .19), .8, t]), [noise({ f: [8800, 8800], q: 1.4, a: .006, d: .03, dur: .2 }), .35]),
    crash: () => mk(1.7, [metal(330, 1.7, .5, 3800), 1], [noise({ f: [6500, 4200], mode: 'hp', q: .5, d: .42, dur: 1.7 }), .7]),
    rim: () => mk(.08, [modal(1650, [[1, 1, .012], [1.45, .6, .01], [.5, .5, .015]], .08, { click: .4 })]),
    tom: () => mk(.36, [sweep({ f: [240, 105], ft: .05, d: .13, dur: .36 })], [noise({ f: [1600, 700], d: .02, dur: .1 }), .3]),
    dum: () => mk(.36, [sweep({ f: [172, 88], ft: .025, d: .12, dur: .36 })], [modal(196, [[1, .5, .08], [1.62, .22, .05]], .3), .6], [noise({ f: [1300, 500], d: .01, dur: .05 }), .35]),
    tek: () => mk(.18, [modal(770, [[1, .8, .035], [1.72, .7, .028], [2.48, .5, .02], [3.4, .35, .014]], .18, { click: .7 })], [noise({ f: [4200, 3800], q: .8, d: .013, dur: .07 }), .7]),
    ka: () => mk(.14, [modal(640, [[1, .7, .02], [1.8, .6, .016], [2.7, .4, .012]], .12, { click: .5 })], [noise({ f: [3000, 2600], q: .8, d: .011, dur: .06 }), .5]),
    davul: () => mk(.5, [sweep({ f: [130, 62], ft: .03, d: .19, dur: .5, drive: .5 })], [modal(105, [[1, .5, .14], [1.6, .3, .09], [2.2, .2, .06]], .4), .7], [noise({ f: [900, 300], d: .018, dur: .1 }), .5]),
    cubuk: () => mk(.1, [modal(470, [[1, .5, .025], [2.1, .4, .015], [3.7, .3, .01]], .1, { click: .6 })], [noise({ f: [2900, 2400], q: .9, d: .016, dur: .08 }), .8]),
    kizak: () => mk(.18, ...[0, .009, .021, .034].map((t, i) => [modal(4300 + [0, 730, 310, 1150][i], [[1, .5, .045], [1.31, .4, .035], [1.77, .25, .025]], .14), .7, t])),
    parmak: () => mk(.1, [noise({ f: [2100, 2300], q: 3, d: .012, dur: .08 })], [modal(1250, [[1, .4, .012]], .05), .5]),
    yuksel: () => mk(1.7, [noise({ f: [500, 9000], q: 1.6, a: 1.5, d: .03, dur: 1.7, sweep: 1.5, curve: 1.3 })]),
    gong: () => mk(1.6, [modal(92, [[1, 1, .7], [1.48, .6, .5], [2.02, .6, .4], [2.74, .4, .3], [3.9, .3, .2]], 1.6), 1]),
  };
  return { I, P };
}
