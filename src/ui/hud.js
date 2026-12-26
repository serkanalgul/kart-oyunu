// Yarış göstergeleri. DOM yalnız değer değişince yazılır; her kare yapılan iş birkaç karşılaştırmadır.
import { el } from './dom.js'; import { ic } from './icons.js'; import { shape } from './maps.js'; import { itemIcon, ITEM_INFO } from '../items/icons.js';
import { bus } from '../core/bus.js'; import { ITEMS } from '../core/config.js'; import { wrapAngle, fmtTime } from '../core/util.js';
const KMH = 4.6, ARC = 100; // hız göstergesi oyuncak ölçeğinde: his için büyütülmüş
export function createHud(app, ctx) {
  const plateN = el('b', { text: '1' }), plateT = el('small', { text: '/8' }), plate = el('div.place', null, plateN, plateT), clock = el('div.clock'), cells = [...'0:00.0'].map(c => { const s = el('i' + (/\d/.test(c) ? '' : '.p'), { text: c }); clock.append(s); return s; });
  const lapT = el('span.lap'), segs = el('div.segs'), delta = el('div.delta'), mid = el('div.mid', null, el('div.row1', null, lapT, clock), segs, delta), map = el('canvas.map'), mapDots = el('canvas.map'), mapBox = el('div.mapbox', null, map, mapDots);
  const speed = el('b', { text: '0' }), bar = el('i'), spd = el('div.speed', null, speed, el('small', { text: 'km/sa' }), el('div.tick', null, bar)), warn = el('div.warn', null, el('i', { svg: itemIcon('fuze') }), el('span', { text: 'Fişek geliyor!' })), wrong = el('div.wrong', null, el('i', { svg: ic('uturn') }), el('span', { text: 'Ters yön' })), msg = el('div.msg'), count = el('div.count'), got = el('div.got');
  const arrow = (d) => el('div.arrow.' + d, { svg: ic(d) }), aL = arrow('left'), aR = arrow('right'), steer = el('div.steer', null, aL, aR);
  const ring = (cls, n) => `<svg class="ring ${cls}" viewBox="0 0 100 100" aria-hidden="true">${n}</svg>`, circ = (c, extra = '') => `<circle cx="50" cy="50" r="45" pathLength="${ARC}" class="${c}" ${extra}/>`;
  const drift = el('div.tb.drift', { svg: ring('', [0, 1, 2].map(i => circ('lv lv' + (i + 1), `transform="rotate(${-150 + i * 101} 50 50)"`)).join('')) + ic('drift') + '<em>Drift</em>' }), nitro = el('div.tb.nitro', { svg: ring('', circ('bg') + circ('fg', 'transform="rotate(-90 50 50)"')) + ic('nitro') + '<em>Nitro</em>' }), item = el('div.tb.item', { svg: '<svg class="hex" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4l41 23v46L50 96 9 73V27z"/></svg>' }, el('div.ico')), brake = el('div.tb.brake', { svg: ic('brake') + '<em>Fren</em>' });
  const icoBox = item.lastChild, fg = nitro.querySelector('.fg'), pause = el('button.btn.sq.pausebtn', { 'aria-label': 'Duraklat', onclick: () => ctx.pause() }, el('i', { svg: ic('pause') })), touch = el('div.touch'), root = el('div.hud', { hidden: true }, touch, plate, warn, mid, mapBox, spd, wrong, got, msg, count, steer, el('div.acts2', null, drift, nitro, item, brake), pause);
  const icons = Object.fromEntries(ITEMS.map(i => [i, itemIcon(i)]));

  // ---- değer yazıcıları
  let c = {}; const text = (n, k, v) => { if (c[k] !== v) { c[k] = v; n.textContent = v; } }, cls = (n, name, on) => { const s = n._s ??= {}; if (s[name] !== on) { s[name] = on; n.classList.toggle(name, on); } }, again = (n, name) => { n.classList.remove(name); void n.offsetWidth; n.classList.add(name); };
  let game = null, sh = null, fills = [], dotT = 0, wrongT = 0, rollT = 0, rollI = 0, hadRoll = false, offs = [], ref = null, cum = 0, msgT = 0, deltaT = 0, colors = [], dpr = 1, mw = 1, mh = 1, ctxD = null;
  const say = (t, kind = '', sec = 1.5) => { msg.textContent = t; msg.className = 'msg ' + kind; again(msg, 'in'); msgT = sec; };

  // ---- dokunma: tuşlar ekranın iki yanında; her parmak ayrı izlenir
  const zones = [], P = new Map(), T = () => app.controls.touch; let steerZ = null, W = 1, H = 1;
  function measure() { if (root.hidden) return; W = app.size.w; H = app.size.h; zones.length = 0; steerZ = null; const o = root.getBoundingClientRect(), loc = n => { const r = n.getBoundingClientRect(), a = app.toLocal(r.left, r.top), b = app.toLocal(r.right, r.bottom); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }; };
    for (const [k, n] of [['drift', drift], ['nitro', nitro], ['item', item], ['brake', brake]]) { const r = loc(n); if (r.w) zones.push({ k, x: r.x, y: r.y, r: r.w / 2, slack: k === 'brake' ? 6 : 22 }); } const s = loc(steer); if (s.w) steerZ = { x: s.x, y: s.y, left: s.x < W / 2 }; }
  const hit = (x, y, only) => { let best = null, bd = 1e9; for (const z of zones) { if (only && !only.includes(z.k)) continue; const d = Math.hypot(x - z.x, y - z.y) - z.r; if (d < z.slack && d < bd) { bd = d; best = z.k; } } return best; };
  function apply() { const t = T(); let st = 0; const n = { drift: false, nitro: false, item: false, brake: false }; for (const p of P.values()) { if (p.k === 'steer') st = p.v; else n[p.k] = true; } t.steer = st; Object.assign(t, n); cls(aL, 'on', st < 0); cls(aR, 'on', st > 0); cls(drift, 'on', n.drift); cls(nitro, 'on', n.nitro); cls(item, 'on', n.item); cls(brake, 'on', n.brake); }
  const isSteer = (x, y) => steerZ && (steerZ.left ? x < W * .46 : x > W * .54) && y > H * .3;
  touch.addEventListener('pointerdown', e => { const { x, y } = app.toLocal(e.clientX, e.clientY), k = hit(x, y); if (k) P.set(e.pointerId, { k }); else if (isSteer(x, y)) P.set(e.pointerId, { k: 'steer', v: x < steerZ.x ? -1 : 1 }); else return; try { touch.setPointerCapture(e.pointerId); } catch {} apply(); });
  touch.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const { x, y } = app.toLocal(e.clientX, e.clientY); if (p.k === 'steer') { const v = x < steerZ.x - (p.v > 0 ? 8 : -8) ? -1 : 1; if (v !== p.v) { p.v = v; apply(); } } else if (p.k === 'drift' || p.k === 'nitro') { const k = hit(x, y, ['drift', 'nitro']); if (k && k !== p.k) { p.k = k; apply(); } } }); // kaydırarak drift ↔ nitro
  const up = e => { if (P.delete(e.pointerId)) apply(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(t, up);
  const release = () => { P.clear(); app.controls.release?.(); apply(); }; for (const t of ['touchstart', 'touchmove', 'touchend']) touch.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('blur', release); document.addEventListener('visibilitychange', () => document.hidden && release());

  function drawMap() { const r = mapBox.getBoundingClientRect(), w = app.rot ? r.height : r.width, h = app.rot ? r.width : r.height; if (!w || !game) return; dpr = Math.min(2, devicePixelRatio || 1); mw = w; mh = h; for (const m of [map, mapDots]) { m.width = Math.round(w * dpr); m.height = Math.round(h * dpr); } sh = shape(game.track, w, h, 9); const g = map.getContext('2d'); g.scale(dpr, dpr); g.lineJoin = 'round'; const p = new Path2D(sh.d); g.strokeStyle = '#1b1236'; g.lineWidth = 8; g.stroke(p); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(p); g.translate(sh.start[0], sh.start[1]); g.rotate(sh.start[2] * Math.PI / 180); g.fillStyle = '#ff4a2a'; g.fillRect(-1.5, -6, 3.5, 12); ctxD = mapDots.getContext('2d'); }
  function dots() { const g = ctxD; if (!g) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, mw, mh); const gh = game.ghost; if (gh && !gh.done && gh.model) { const p = gh.model.root.position; dot(g, p.x, p.z, '#ffffff', 3.4, .75); } const ks = game.karts; for (let i = 0; i < ks.length; i++) if (!ks[i].isPlayer) dot(g, ks[i].pos.x, ks[i].pos.z, colors[i], 3.2, 1); const m = game.player; dot(g, m.pos.x, m.pos.z, '#ffcf1f', 5.4, 1); }
  function dot(g, x, z, col, r, a) { const p = sh.project(x, z); g.globalAlpha = a; g.beginPath(); g.arc(p[0], p[1], r + 1.6, 0, 6.29); g.fillStyle = '#1b1236'; g.fill(); g.beginPath(); g.arc(p[0], p[1], r, 0, 6.29); g.fillStyle = col; g.fill(); g.globalAlpha = 1; }

  const H1 = { root, /** Duraklatmadan dönüş sayımı */ count(n) { count.classList.remove('in'); if (n) { count.textContent = n; count.className = 'count fast n' + n; again(count, 'in'); } }, measure() { measure(); drawMap(); }, release,
    start(g) {
      this.stop(); game = g; c = {}; root.hidden = false; cum = 0; wrongT = 0; msgT = deltaT = 0; hadRoll = false; root.className = 'hud' + (ctx.set.mode === 'tilt' ? ' tilt' : '') + (ctx.set.lefty ? ' lefty' : '') + (g.mode === 'time' ? ' solo' : '') + (g.opts.autopilot ? ' auto' : ''); plateT.textContent = '/' + g.karts.length; for (const n of [msg, delta, got, count, warn, wrong, drift, nitro, item, aL, aR, brake]) n.classList.remove('in', 'on', 'down', 'full', 'use', 'l1', 'l2', 'l3', 'ready', 'roll', 'hot', 'near'), n._s = {}; spd._s = {}; spd.classList.remove('hot');
      segs.replaceChildren(...Array.from({ length: g.laps }, () => el('div', null, el('i')))); fills = [...segs.children].map(s => s.firstChild); colors = g.karts.map(k => k.character?.color ?? '#fff'); icoBox.replaceChildren(); ref = g.opts.ghost?.laps?.length ? g.opts.ghost : ctx.best(g.track.id, g.mode); measure(); drawMap();
      const me = e => e.kart === g.player;
      offs = [bus.on('countdown', e => { count.textContent = e.n || 'Bas gaza!'; count.className = 'count' + (e.n ? ' n' + e.n : ' go'); again(count, 'in'); }),
        bus.on('position', e => { if (!me(e)) return; plate.classList.remove('up', 'down'); again(plate, e.to < e.from ? 'up' : 'down'); }),
        bus.on('lap', e => { if (!me(e)) return; const n = e.lap + 1; cum += e.time; if (n === g.laps) say('Son tur!', 'last', 2); else say(`Tur ${n}`, '', 1.5); lapDelta(e.time, e.lap); }),
        bus.on('finish', e => { if (!me(e)) return; say(g.mode === 'time' ? 'Bitti!' : e.place === 1 ? 'Birinci!' : `${e.place}. oldun`, 'last', 5); root.classList.add('done'); release(); }),
        bus.on('item:get', e => { if (!me(e)) return; const i = ITEM_INFO[e.item]; got.textContent = i?.name ?? ''; again(got, 'in'); }), bus.on('item:use', e => { if (me(e)) again(item, 'use'); }), bus.on('shield:block', e => { if (me(e)) say('Balon korudu!', 'good', 1.2); }), bus.on('hit', e => { if (me(e)) again(root, 'hurt'); })];
    },
    stop() { for (const f of offs) f(); offs = []; game = null; root.hidden = true; release(); },
    update(dt, g) {
      if (g !== game) this.start(g); const p = g.player, t = p.finished ? p.finishTime / 1000 : g.time;
      text(plateN, 'pl', p.place); const lap = Math.min(g.laps, Math.max(0, p.lap) + 1); text(lapT, 'lap', `Tur ${lap}/${g.laps}`);
      const ds = Math.floor(t * 10); if (c.ds !== ds) { c.ds = ds; const m = Math.floor(ds / 600), s = Math.floor(ds / 10) % 60; const v = [m, ':', Math.floor(s / 10), s % 10, '.', ds % 10]; for (let i = 0; i < 6; i++) if (i !== 1 && i !== 4 && c['t' + i] !== v[i]) { c['t' + i] = v[i]; cells[i].textContent = v[i]; } }
      const prog = Math.max(0, p.dist / g.track.length); for (let i = 0; i < fills.length; i++) { const f = Math.round(Math.min(1, Math.max(0, prog - i)) * 80); if (c['f' + i] !== f) { c['f' + i] = f; fills[i].style.transform = `scaleX(${f / 80})`; } }
      const v = Math.round(Math.max(0, p.speed) * KMH); if (Math.abs(v - (c.v ?? -9)) > 1 && (c.vT = (c.vT ?? 1) + dt) > .06) { c.v = v; c.vT = 0; speed.textContent = v; const f = Math.round(Math.min(1, v / 215) * 24); if (c.vb !== f) { c.vb = f; bar.style.transform = `scaleX(${f / 24})`; } }
      cls(spd, 'hot', p.boostTime > 0 || !!p.nitroOn);
      const n = Math.round(p.nitro * 50); if (c.n !== n) { c.n = n; fg.style.strokeDashoffset = ARC - n * 2; } cls(nitro, 'ready', p.nitro > .12); cls(nitro, 'full', p.nitro > .98); cls(nitro, 'use', !!p.nitroOn);
      const L = p.drifting ? p.driftLevel | 0 : 0; if (c.dl !== L) { c.dl = L; for (let i = 1; i < 4; i++) drift.classList.toggle('l' + i, L >= i); }
      if (g.mode === 'race') { if (p.itemRoll > 0) { hadRoll = true; if ((rollT -= dt) <= 0) { rollT = .085; rollI = (rollI + 1) % ITEMS.length; icoBox.innerHTML = icons[ITEMS[rollI]]; c.it = '~'; } } else if (c.it !== (p.item ?? '')) { c.it = p.item ?? ''; icoBox.innerHTML = p.item ? icons[p.item] ?? '' : ''; if (p.item) again(icoBox, 'pop'); hadRoll = false; } cls(item, 'full', !!p.item && !(p.itemRoll > 0)); cls(item, 'roll', p.itemRoll > 0); cls(warn, 'on', (p.warn ?? 0) > .05); cls(warn, 'near', (p.warn ?? 0) > .6); }
      const back = p.speed > 4 && !p.finished && p.loc?.heading != null && Math.abs(wrapAngle(p.heading - p.loc.heading)) > 2; wrongT = back ? wrongT + dt : 0; cls(wrong, 'on', wrongT > .7);
      if (msgT > 0 && (msgT -= dt) <= 0) msg.classList.remove('in'); if (deltaT > 0 && (deltaT -= dt) <= 0) delta.classList.remove('in');
      if ((dotT -= dt) <= 0) { dotT = .06; dots(); }
    } };
  function lapDelta(ms, lap) { let d = null; if (ref?.laps?.length > lap - 1) { let s = 0; for (let i = 0; i < lap; i++) s += ref.laps[i]; d = cum - s; } delta.textContent = d == null ? fmtTime(ms) : `${fmtTime(ms)}  ${ctx.fmtDelta(d)}`; delta.className = 'delta' + (d == null ? '' : d < 0 ? ' good' : ' bad'); again(delta, 'in'); deltaT = 3.2; }
  return H1;
}
