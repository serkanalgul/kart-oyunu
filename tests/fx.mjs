// Efekt testi: durumları zorla, kareleri tek tabakada (contact sheet) yaz. node tests/fx.mjs <senaryo,...|all> [track] [q]
import { open } from './shot.mjs'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [, , which = 'all', track = 'col', q = 'high'] = process.argv; fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
// [ön hazırlık(g,bus), her sim adımı(g,i), kare sayısı, kareler arası adım, kırpma]
const SC = {
  countdown: { t: 1.2, n: 6, st: 12 },
  drift: { t: 6, n: 8, st: 21, each: `p.input.steer=1;p.input.drift=true;p.input.throttle=1` , man: 1 },
  driftseq: { t: 6, warm: 60, n: 6, st: 2, each: `p.input.steer=1;p.input.drift=true;p.input.throttle=1`, man: 1 },
  release: { t: 6, warm: 110, n: 8, st: 4, each: `p.input.steer=1;p.input.drift=i<6;p.input.throttle=1`, man: 1 },
  nitro: { t: 8, n: 8, st: 4, each: `p.nitro=1;p.input.nitro=true` },
  boost: { t: 8, pre: `p.boost(1.2,1,'pad')`, n: 8, st: 4 },
  hit: { t: 9, pre: `p.inv=0;p.shield=0;p.hit('fuze')`, n: 8, st: 4 }, yag: { t: 9, pre: `p.inv=0;p.shield=0;p.hit('yag')`, n: 6, st: 4 }, simsek: { t: 9, pre: `bus.emit('lightning',{by:p,targets:g.karts});p.inv=0;p.shield=0;p.hit('simsek')`, n: 8, st: 3 },
  shield: { t: 9, pre: `p.inv=0;p.shield=3;p.hit('fuze')`, n: 6, st: 3 },
  explode: { t: 9, pre: `{const v=g.track.pointAt(p.loc.s+24,0,.6);bus.emit('explode',{pos:v})}`, n: 8, st: 4 },
  box: { t: 9, pre: `{const v=g.track.pointAt(p.loc.s+3,p.loc.lat,1.1);bus.emit('item:box',{kart:p,pos:v})}`, n: 8, st: 3 }, orb: { t: 9, pre: `{const v=g.track.pointAt(p.loc.s+2,p.loc.lat,.8);bus.emit('orb',{kart:p,pos:v})}`, n: 6, st: 2 },
  offroad: { t: 8, each: `{const L=p.loc,f=(L.half+3-L.lat)*.25;p.pos.x+=L.rx*f;p.pos.z+=L.rz*f}`, n: 6, st: 6 },
  wall: { t: 8, each: `{const L=p.loc,f=i<8?(L.limit-L.lat)*.3:.05;p.pos.x+=L.rx*f;p.pos.z+=L.rz*f;p.vel.x+=L.rx*(i==8?7:.6);p.vel.z+=L.rz*(i==8?7:.6)}`, n: 8, st: 4 }, bump: { t: 9, pre: `bus.emit('bump',{kart:p,other:{view:{pos:p.view.pos.clone().add(p.up.clone().set(1.5,0,.8))},vel:p.vel},impact:7})`, n: 6, st: 2 },
  jump: { t: 8, pre: `p.grounded=false;p.vy=9;p.airTime=0;p.pos.y+=.1;bus.emit('jump',{kart:p})`, n: 8, st: 7 },
  yagat: { t: 9, pre: `bus.emit('item:use',{kart:p,item:'yag'})`, n: 6, st: 4 }, oilhit: { t: 9, pre: `p.inv=0;p.shield=0;p.hit('yag');bus.emit('oil:hit',{kart:p})`, n: 4, st: 6 },
  trick: { t: 8, pre: `p.grounded=false;p.vy=10;p.airTime=.2;p.pos.y+=.6;p.input.drift=false;p._drift=false`, each: `if(!p.grounded)p.input.drift=i>3`, n: 8, st: 6 }, start: { t: 3.55, pre: `p._press=0`, n: 6, st: 5 }, finish8: { t: 9, pre: `bus.emit('finish',{kart:p,time:1,place:8})`, n: 2, st: 25 },
  slip: { t: 9, each: `p.slip=.8;p.boostTime=0`, n: 4, st: 5 }, lap: { t: 9, pre: `teleport`, n: 6, st: 8 }, finish: { t: 9, pre: `bus.emit('finish',{kart:p,time:1,place:1})`, n: 6, st: 25 },
};
const o = await open(`track=${track}&auto=1&seed=7&manual=1&q=${q}`, { w: 760, h: 351 });
for (const name of which === 'all' ? Object.keys(SC) : which.split(',')) { const c = SC[name]; try {
  const r = await o.p.evaluate(async ({ c, track }) => { const app = __app, bus = app.bus; const W0 = await import('/src/world/world.js'), df = W0.trackDef(track); if (!df.env && track === 'neon') { df.env = { surface: 'asfalt', dust: '#8a86b0', skid: '#0c0c14', offroad: '#4a4a66', night: true }; const bd = W0.TRACKS; window.__night = true; } if (!df.env && track === 'kar') df.env = { surface: 'kar', dust: '#f2f8ff', skid: '#8aa2bd', offroad: '#eaf4ff', night: false }; app.startRace({ trackId: track, mode: 'race', character: 'riza', autopilot: true, seed: 7, quality: app.quality }); const g = app.game, p = g.player; if (window.__night) { g.scene.background?.set?.('#0a0a22'); g.scene.fog?.color.set('#0a0a22'); g.scene.traverse(o => { if (o.isLight) o.intensity *= .15; }); } const S = 1 / 60; const cd = { step() {} };
    const lim = c.t; __adv(lim, false); if (c.pre === 'teleport') { const L = g.track.length; p.dist = L - 6; const a = g.track.pointAt(-6, 0); p.pos.copy(a); p.prev.copy(a); p.heading = g.track.frameAt(-6).heading; g.track.locate(a.x, a.z, -1, p.loc); p.vel.set(Math.sin(p.heading) * 30, 0, Math.cos(p.heading) * 30); p.loc.s = g.track.wrapS(p.loc.s); g.visual(S, 1); } else if (c.pre) new Function('g', 'p', 'bus', c.pre)(g, p, bus);
    const each = c.each && new Function('p', 'g', 'i', c.each), ad = g.autoDriver, L = p.loc; let i = -(c.warm ?? 0); g.autoDriver = { step(a, b) { if (!c.man) ad.step(a, b); each?.(p, g, i); } };
    const wr = a => Math.atan2(Math.sin(a), Math.cos(a)); const stp = r => { g.step(S); if (c.man) { p.pos.x -= L.rx * L.lat * .08; p.pos.z -= L.rz * L.lat * .08; const d = wr(L.heading - (p.drifting ? .2 : 0) - p.heading) * .5; p.heading += d; const s = Math.sin(d), q = Math.cos(d), x = p.vel.x; p.vel.x = x * q + p.vel.z * s; p.vel.z = p.vel.z * q - x * s; } g.visual(S, 1); if (r) g.render(); i++; };
    for (let k = 0; k < (c.warm ?? 0); k++) stp(k % 8 === 0);
    const cv = document.getElementById('c'), W = 760, H = 351, cols = c.n > 6 ? 2 : 2, sheet = document.createElement('canvas'), rows = Math.ceil(c.n / cols); sheet.width = W * cols; sheet.height = H * rows; const x = sheet.getContext('2d'); const info = [];
    for (let f = 0; f < c.n; f++) { if (f) for (let k = 0; k < c.st; k++) stp(k % 4 === 0); else stp(); g.render(); x.drawImage(cv, (f % cols) * W, Math.floor(f / cols) * H, W, H); x.fillStyle = '#fff'; x.fillText(String(f), (f % cols) * W + 6, Math.floor(f / cols) * H + 14); info.push(p.driftLevel + ':' + p.speed.toFixed(0)); }
    const all = app.renderer.info.render.calls; g.fx.root.visible = false; g.render(); const no = app.renderer.info.render.calls; g.fx.root.visible = true; let ms = performance.now(); for (let k = 0; k < 200; k++) g.fx.update(1e-4); ms = (performance.now() - ms) / 200;
    return { url: sheet.toDataURL('image/jpeg', .86), info, fxCalls: all - no, fxMs: +ms.toFixed(3) }; }, { c, track });
  fs.writeFileSync(path.join(root, `shots/fx-${track}-${name}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); console.log(name, 'fx çağrı', r.fxCalls, 'cpu ms', r.fxMs, r.info.join(' ')); } catch (e) { console.log(name, 'HATA', e.message.slice(0, 600)); } }
{ const m = await o.p.evaluate(({ track }) => { const a = __app, r = []; for (let i = 0; i < 4; i++) { a.startRace({ trackId: track, mode: i & 1 ? 'time' : 'race', character: 'riza', autopilot: true, seed: 7 }); __adv(5); r.push([a.renderer.info.memory.geometries, a.renderer.info.memory.textures, a.renderer.info.programs.length, a.game.fx.root.children.length]); } return r; }, { track }); console.log('sızıntı (geometri,doku,program,ağ):', JSON.stringify(m)); }
if (o.errors.length) console.log('KONSOL:', [...new Set(o.errors)].slice(0, 8).join('\n').slice(0, 3000)); await o.close();
