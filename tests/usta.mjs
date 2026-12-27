// "Usta" hayaletlerini üretir: node tests/usta.mjs → data/usta-<pist>.json
import fs from 'node:fs'; const { simGame } = await import('./race.mjs'); const { GhostRecorder } = await import('../src/core/ghost.js'); const { createDriver } = await import('../src/ai/driver.js'); const { STEP } = await import('../src/core/config.js');
fs.mkdirSync('data', { recursive: true }); const who = { col: 'riza', dag: 'zipir', neon: 'mirnav', kar: 'marti' };
for (const t of Object.keys(who)) { let best = null; for (let s = 1; s <= 6; s++) { const g = simGame({ trackId: t, seed: s, mode: 'time', character: who[t] }); g.autoDriver = createDriver(g.player, g, { skill: 1, seed: s * 3 }); g.recorder = new GhostRecorder(g.player); while (!g.player.finished && g.time < 300) { g.player.input.nitroRaw = g.clock > -.3; g.step(STEP); } const p = g.player; if (p.finished && (!best || p.finishTime < best.time)) best = { name: 'Usta', characterId: who[t], time: Math.round(p.finishTime), laps: p.lapTimes.map(Math.round), data: g.recorder.encode() }; }
  fs.writeFileSync(`data/usta-${t}.json`, JSON.stringify(best)); console.log(t, best.time, best.laps, best.data.length); }
process.exit(0);
