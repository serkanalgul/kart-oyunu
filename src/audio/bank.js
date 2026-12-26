// Ses bankası: hesaplar Worker'da yapılır (ana akış hiç takılmaz). Worker açılamazsa ana akışta ~5 ms'lik dilimlerle işler.
import { dspFactory } from './dsp.js'; import { instFactory } from './instruments.js'; import { songFactory } from './songs.js'; import { sfxFactory } from './sfx.js';
// İş çalıştırıcısı: Worker'a metin olarak da gider, modül kapsamına başvurmaz.
function runnerFactory(D, S, X) {
  return function* (kind, a) {
    if (kind === 'song') { const r = yield* S.render(a.name, { extra: !!a.extra }); return { ch: [r.L, r.R] }; }
    yield 0; if (kind === 'fx') return { ch: [X.fx(a.name)] }; if (kind === 'loop') return { ch: [X.loop(a.name)] }; if (kind === 'voice') return { ch: [X.voice(a.id, a.say)] };
    if (kind === 'eng') { const e = X.engine(a.id, a.L), p = X.ENG[a.id] ?? X.ENG.riza; return { ch: [e.data], f: e.f, lo: p.lo, hi: p.hi }; } throw new Error('iş? ' + kind);
  };
}
export const SR = 32000;
export function createBank() {
  const queue = [], jobs = new Map(); let busy = null, worker = null, local = null, dead = false; const stats = { mode: '', done: 0, songMs: {} };
  try {
    const src = `"use strict";const D=(${dspFactory})(),K=(${instFactory})(D),S=(${songFactory})(D,K),X=(${sfxFactory})(D,K),run=(${runnerFactory})(D,S,X);onmessage=e=>{const{key,kind,a}=e.data;try{const g=run(kind,a);let r;do r=g.next();while(!r.done);postMessage({key,r:r.value},r.value.ch.map(c=>c.buffer));}catch(x){postMessage({key,err:String(x&&x.stack||x)});}};`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); worker = new Worker(url); stats.mode = 'worker';
    worker.onmessage = e => done(e.data.key, e.data.r, e.data.err); worker.onerror = e => { e.preventDefault?.(); fallback(); };
  } catch { fallback(); }
  function fallback() { if (local) return; worker?.terminate(); worker = null; stats.mode = 'main'; const D = dspFactory(), K = instFactory(D); local = runnerFactory(D, songFactory(D, K), sfxFactory(D, K)); const b = busy; busy = null; if (b) queue.unshift(b); next(); }
  function done(key, r, err) { const j = busy; busy = null; if (j?.key === key) { if (j.forgot) jobs.delete(key); if (j.kind === 'song') stats.songMs[key] = Math.round(performance.now() - j.t); stats.done++; if (err) { console.warn('[ses]', key, err); jobs.delete(key); j.res(null); } else j.res(r); } next(); }
  function next() {
    if (busy || !queue.length || dead) return; if (!worker && !local) return; let k = 0; for (let i = 1; i < queue.length; i++) if (queue[i].pri > queue[k].pri) k = i; const j = busy = queue.splice(k, 1)[0]; j.t = performance.now();
    if (worker) { worker.postMessage({ key: j.key, kind: j.kind, a: j.a }); return; }
    const g = local(j.kind, j.a); const slice = () => { if (busy !== j) return; const t = performance.now(); try { let r; do r = g.next(); while (!r.done && performance.now() - t < 5); if (r.done) return done(j.key, r.value); } catch (e) { return done(j.key, null, String(e)); } setTimeout(slice, 8); }; setTimeout(slice, 0);
  }
  return {
    stats,
    /** Söz verir: {ch:[Float32Array...], f?, lo?, hi?} ya da null. Aynı anahtar yeniden hesaplanmaz. */
    get(key, kind, a, pri = 0) { let j = jobs.get(key); if (!j) { let res; const p = new Promise(r => { res = r; }); j = { key, kind, a, pri, p, res }; jobs.set(key, j); queue.push(j); next(); } else { j.forgot = false; if (pri > j.pri) j.pri = pri; } return j.p; },
    /** Kuyruktaki ya da bitmiş işi unut (bellek) */
    drop(key) { const j = jobs.get(key); if (!j) return; if (busy === j) { j.forgot = true; return; } jobs.delete(key); const i = queue.indexOf(j); if (i >= 0) { queue.splice(i, 1); j.res(null); } },
  };
}
