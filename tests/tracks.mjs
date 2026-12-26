// Pist denetleyicisi: node tests/tracks.mjs [id...] [--plot]. Uzunluk, viraj yarıçapı, eğim, ızgara düzlüğü, üst geçit açıklığı, koridor çakışması, nesne yerleşimi.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { Track } from '../src/core/track.js';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/world/tracks'), args = process.argv.slice(2), ids = args.filter(a => !a.startsWith('--'));
const LIM = { min: 1150, max: 1450, radius: 22, slope: .16, clear: 7, margin: 4, cliff: 12 }; let bad = 0;
/** Track'i denetler: {errs, info, near} */
export function check(t) {
  const errs = [], n = t.n, st = t.step, S = i => Math.round(((i % n) + n) % n * st); let kmax = 0, ki = 0, sl = 0, si = 0;
  for (let i = 0; i < n; i++) { const k = Math.abs(t.curv[i]); if (k > kmax) { kmax = k; ki = i; } if (Math.abs(t.slope[i]) > sl) { sl = Math.abs(t.slope[i]); si = i; } }
  const y = [...t.py], L = t.length; if (L < LIM.min || L > LIM.max) errs.push(`uzunluk ${L.toFixed(0)} m (${LIM.min}-${LIM.max})`);
  if (1 / kmax < LIM.radius) { const l = []; for (let i = 0; i < n; i++) if (1 / Math.abs(t.curv[i]) < LIM.radius) l.push(S(i)); errs.push(`en küçük yarıçap ${(1 / kmax).toFixed(1)} m, s=${S(ki)} (x=${t.px[ki].toFixed(0)}, z=${t.pz[ki].toFixed(0)}); dar aralık s=${l[0]}..${l.at(-1)}`); }
  if (sl > LIM.slope) errs.push(`eğim %${(sl * 100).toFixed(0)}, s=${S(si)}`);
  const turn = (a, b) => { let m = 0; for (let s = a; s <= b; s += 2) m = Math.max(m, Math.abs(t.frameAt(s).curv)); return m; }; if (turn(-48, 4) > .004) errs.push(`ızgara düz değil (eğrilik ${turn(-48, 4).toFixed(4)})`);
  // Yan yana / üst üste parçalar: yol kenarı + banket + pay
  let gap = 1e9, clear = 1e9; const cross = []; const half = (i, lat) => t.w[i] / 2 + (lat > 0 ? t.shR[i] : t.shL[i]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const ds = Math.min(j - i, n - j + i) * st; const dx = t.px[j] - t.px[i], dz = t.pz[j] - t.pz[i], d = Math.hypot(dx, dz); if (ds < 40 || d > 60 || ds < d * 1.35) continue;
    const li = dx * -t.tz[i] + dz * t.tx[i], lj = -dx * -t.tz[j] - dz * t.tx[j], g = d - half(i, li) - half(j, lj), dy = Math.abs(t.py[i] - t.py[j]);
    if (g < 2 * LIM.margin) { if (dy < LIM.clear) { if (g < gap) { gap = g; gap.i = i; } cross.push([S(i), S(j), g, dy]); } else clear = Math.min(clear, dy); } else gap = Math.min(gap, g); }
  if (cross.length) { cross.sort((a, b) => a[2] - b[2]); const c = cross[0]; errs.push(`koridor çakışması ${cross.length} çift, en kötü s=${c[0]} ile s=${c[1]}: açıklık ${c[2].toFixed(1)} m, yükseklik farkı ${c[3].toFixed(1)} m`); }
  // Nesneler: rampa iniş yeri ve kutular düz sayılır mı, şeritler yola sığıyor mu
  for (const r of t.ramps) { const m = turn(r.s - 25, r.s + r.len + 45); if (m > .016) errs.push(`rampa s=${r.s.toFixed(0)} virajda (eğrilik ${m.toFixed(3)})`); }
  for (const p of t.pads) { const f = t.frameAt(p.s); if (Math.abs(p.lat) + p.w / 2 > f.w / 2) errs.push(`hızlanma şeridi s=${p.s.toFixed(0)} yola sığmıyor`); }
  for (const o of t.orbs) for (const l of [o.lat, o.latEnd ?? o.lat]) if (Math.abs(l) > t.frameAt(o.s).w / 2 - .8) errs.push(`küre çizgisi s=${o.s.toFixed(0)} yol dışında`);
  for (const b of t.boxes) for (const r of t.ramps) { const d = t.deltaS(r.s, b); if (d > -6 && d < r.len + 30) errs.push(`kutu s=${b.toFixed(0)} rampa üstünde`); }
  const info = `${L.toFixed(0)} m, en dar ${(1 / kmax).toFixed(0)} m (s=${S(ki)}), y ${Math.min(...y).toFixed(0)}..${Math.max(...y).toFixed(0)}, eğim %${(sl * 100).toFixed(0)}, komşu açıklık ${gap > 1e8 ? '-' : gap.toFixed(1)}, üst geçit ${clear > 1e8 ? '-' : clear.toFixed(1)}, rampa ${t.ramps.length} şerit ${t.pads.length} kutu ${t.boxes.length} küre ${t.orbs.length}`;
  return { errs, info };
}
export function plot(t, file) { const b = t.bounds, W = 900, k = W / Math.max(b.maxX - b.minX + 60, b.maxZ - b.minZ + 60), X = x => (b.maxX + 30 - x) * k, Z = z => (b.maxZ + 30 - z) * k; let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" style="background:#fff">`; // sürücü gözüyle: sağ = -x
  for (let i = 0; i < t.n; i++) { const j = (i + 1) % t.n; s += `<line x1="${X(t.px[i])}" y1="${Z(t.pz[i])}" x2="${X(t.px[j])}" y2="${Z(t.pz[j])}" stroke="hsl(${240 - 9 * t.py[i]},80%,45%)" stroke-width="${(t.w[i] + t.shL[i] + t.shR[i]) * k}" stroke-opacity=".35"/>`; if (i % 25 === 0) s += `<text x="${X(t.px[i])}" y="${Z(t.pz[i])}" font-size="15">${Math.round(i * t.step)}·y${t.py[i].toFixed(0)}</text>`; }
  for (const [l, c] of [[t.ramps, 'red'], [t.pads, 'blue'], [t.boxes.map(s => ({ s })), 'orange']]) for (const o of l) { const f = t.frameAt(o.s); s += `<circle cx="${X(f.x)}" cy="${Z(f.z)}" r="7" fill="${c}"/>`; } fs.writeFileSync(file, s + '</svg>'); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const id of ids.length ? ids : ['col', 'dag', 'neon', 'kar']) { let m; try { m = await import(pathToFileURL(path.join(dir, id + '.js'))); } catch (e) { console.log(`✗ ${id}: yüklenemedi: ${e.message}`); bad++; continue; } const t = new Track(m.def), r = check(t); console.log(`${r.errs.length ? '✗' : '✓'} ${id}: ${r.info}`); r.errs.forEach(e => console.log('   -', e)); bad += r.errs.length; if (args.includes('--plot')) plot(t, `/tmp/${id}.svg`); }
  process.exit(bad ? 1 : 0);
}
