// Pist yerleşimi doğrulaması (yalnız geliştirme): node src/world/kitB/check.mjs neon|kar
import { Track } from '../../core/track.js';
for (const id of process.argv.slice(2).filter(a => a[0] !== '-')) {
  const { def } = await import(`../tracks/${id}.def.js`); const t = new Track(def), n = t.n;
  let minR = 1e9, at = 0, maxSl = 0, sa = 0; const corners = []; let cur = null;
  for (let i = 0; i < n; i++) { const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < minR) { minR = r; at = i; } if (Math.abs(t.slope[i]) > maxSl) { maxSl = Math.abs(t.slope[i]); sa = i; }
    if (r < 75) { const d = Math.sign(t.curv[i]); if (!cur || cur.d !== d) { cur = { d, from: i, r }; corners.push(cur); } cur.to = i; cur.r = Math.min(cur.r, r); } else cur = null; }
  let cl = 1e9, ca = '', gap = 1e9, ga = '';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const ds = Math.min(j - i, n - j + i) * t.step; if (ds < 70) continue; const d = Math.hypot(t.px[i] - t.px[j], t.pz[i] - t.pz[j]), dy = Math.abs(t.py[i] - t.py[j]);
    const need = t.w[i] / 2 + t.w[j] / 2 + Math.max(t.shL[i], t.shR[i]) + Math.max(t.shL[j], t.shR[j]); const g = d - need;
    if (d < t.w[i] + 6 && dy < cl) { cl = dy; ca = `${i * t.step | 0}/${j * t.step | 0}`; } if (dy < 7 && g < gap) { gap = g; ga = `${i * t.step | 0}/${j * t.step | 0}`; } }
  let st = 0; for (let s = -50; s < 40; s += 2) st = Math.max(st, Math.abs(t.frameAt(s, {}).curv));
  console.log(id, 'L', t.length.toFixed(0), 'minR', minR.toFixed(1), '@', (at / n).toFixed(3), 'maxSlope', maxSl.toFixed(3), '@', (sa / n).toFixed(3), 'crossClear', cl.toFixed(1), ca, 'gap(>=8)', gap.toFixed(1), ga, 'gridR', (1 / st).toFixed(0));
  console.log(corners.map(c => `${c.d > 0 ? 'SAG' : 'SOL'} ${(c.from / n).toFixed(3)}-${(c.to / n).toFixed(3)} R${c.r.toFixed(0)}`).join(' | '));
}
