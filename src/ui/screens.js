// Bütün menü ekranları. Her işlev bir öğe döndürür; geçişleri ui.js (ctx.go) yapar.
import { el, dragScroll, swipe } from './dom.js'; import { ic, logo } from './icons.js'; import { mapSvg, sceneSvg, LOOK, def, lengthOf, nextTrack } from './maps.js';
import { CHARACTERS, TRACK_IDS, LAPS } from '../core/config.js'; import { fmtTime } from '../core/util.js'; import { cleanName, validName } from '../net/store.js';
import { itemIcon } from '../items/icons.js';
export const MODES = { race: 'Yarış', time: 'Zamana karşı' }, DIFF = ['Kolay', 'Orta', 'Zor'], GHOSTS = [['mine', 'Rekorum'], ['leader', 'Tablo lideri'], ['off', 'Kapalı']];
const charOf = id => CHARACTERS.find(c => c.id === id) ?? CHARACTERS[0], fmtDelta = ms => (ms < 0 ? '−' : '+') + (Math.abs(ms) / 1000).toFixed(2);
export { charOf, fmtDelta };
const LOGIN_ERR = { name: 'İsim 2-14 harf olmalı; harf, rakam, boşluk ve . _ - kullanabilirsin.', pin_format: 'PIN 4 rakam olmalı.', pin: 'Bu isim alınmış ya da PIN yanlış.', locked: 'Çok fazla yanlış deneme. Birkaç dakika sonra yeniden dene.', busy: 'Kayıt şu an yapılamadı. Biraz sonra yeniden dene.' };

export function makeScreens(ctx) {
  const { app, store, set, go, sfx, show } = ctx;
  const btn = (cls, icon, label, onclick, sound = 'tap') => el('button.btn' + cls, { onclick: e => { sfx(sound); onclick(e); } }, icon && el('i', { svg: ic(icon) }), label != null && el('span', { text: label }));
  const head = (title, back, ...right) => el('header.head', null, back && btn('.sq.back', 'back', null, back, 'back'), el('h1', { text: title }), el('div.kerb'), el('div.right', null, ...right));
  const seg = (items, value, onpick, cls = '') => { const w = el('div.seg' + cls, { role: 'radiogroup' }); const put = v => { for (const b of w.children) { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } }; for (const [v, label] of items) w.append(el('button', { role: 'radio', 'data-v': v, text: label, onclick: () => { sfx('tap'); put(v); onpick(v, put); } })); put(value); w.put = put; return w; };
  const face = (id, cls = '') => { const c = charOf(id), i = el('i.face' + cls, { style: `--c:${c.color}` }); ctx.portrait(id, url => { if (url) i.style.backgroundImage = `url(${url})`; }); return i; };
  const row = (r, i, extra) => el('div.row' + (r.me ? '.me' : '') + (i < 3 ? '.p' + (i + 1) : ''), null, el('b.n', { text: i + 1 }), face(r.characterId), el('span.nm', { text: r.name }), extra ?? el('small', { text: charOf(r.characterId).name }), el('b.tm', { text: fmtTime(r.time) }));

  return {
    splash() { const go1 = () => { ctx.unlock(); sfx('start'); store.player ? go('menu') : go('login'); }; show(.42, .98);
      return el('div.scr.splash', { onclick: go1 }, el('div.biglogo', { svg: logo() }), el('button.taphere', { text: 'Başlamak için dokun' })); },

    login() {
      let name = '', pin = '', step = 0; show(-.6, 1.25); const s = el('div.scr.login'), known = store.player;
      const draw = () => { s.replaceChildren(); step ? pinStep() : nameStep(); };
      const err = el('p.err', { role: 'alert' });
      const type = ch => { err.textContent = ''; sfx('key'); if (ch === 'del') name = name.slice(0, -1); else if (name.length < 14) name += !name || name.endsWith(' ') ? ch.toLocaleUpperCase('tr') : ch.toLocaleLowerCase('tr'); field.firstChild.textContent = name; ok.classList.toggle('off', !validName(cleanName(name))); };
      let field = null, ok = null;
      function nameStep() {
        field = el('div.field', { 'aria-label': 'İsim' }, el('span', { text: name }), el('u')); ok = btn('.pri', 'next', 'Devam', () => { if (!validName(cleanName(name))) { err.textContent = LOGIN_ERR.name; sfx('error'); return; } step = 1; pin = ''; draw(); }); ok.classList.toggle('off', !validName(cleanName(name)));
        const kb = el('div.kb', null, ['1234567890', 'QWERTYUIOPĞÜ', 'ASDFGHJKLŞİ', 'ZXCVBNMÖÇ'].map((r, i) => el('div', null, [...r].map(c => el('button', { text: c, 'data-k': c, onclick: () => type(c) })), i === 3 && el('button.wide', { svg: ic('del'), 'aria-label': 'Sil', onclick: () => type('del') }), i === 3 && el('button.wide.sp', { text: 'Boşluk', onclick: () => name && type(' ') }))));
        s.append(el('div.ask', null, known && btn('.sq', 'back', null, () => go('menu'), 'back'), el('h2', { text: 'Adın ne?' }), field, ok), err, kb);
      }
      function pinStep() {
        let busy = false; const dots = el('div.dots', null, [0, 1, 2, 3].map(() => el('i')));
        const put = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < pin.length));
        const press = async k => { if (busy) return; err.textContent = ''; if (k === 'del') { pin = pin.slice(0, -1); sfx('key'); return put(); } if (pin.length >= 4) return; pin += k; sfx('key'); put(); if (pin.length < 4) return;
          busy = true; s.classList.add('busy'); const r = await store.login(name, pin); busy = false; s.classList.remove('busy'); if (!r.ok) { sfx('error'); err.textContent = LOGIN_ERR[r.error] ?? LOGIN_ERR.busy; pin = ''; put(); dots.classList.remove('bad'); void dots.offsetWidth; dots.classList.add('bad'); return; }
          sfx('select'); ctx.toast(r.new ? `Hoş geldin ${r.name}!` : `Tekrar hoş geldin ${r.name}!`); go(set.char ? 'menu' : 'chars', { first: !set.char }); };
        ctx.onkey = k => { if (/^\d$/.test(k)) press(k); else if (k === 'Backspace') press('del'); };
        s.append(el('div.pin', null, el('div', null, el('div.ask', null, btn('.sq', 'back', null, () => { step = 0; ctx.onkey = onName; draw(); }, 'back'), el('h2', { text: cleanName(name) })), el('p.big', { text: '4 haneli PIN seç' }), dots, el('p', { text: 'PIN, adını ve rekorlarını başkası kullanamasın diye. Yeni telefonda aynı ad ve PIN ile girersin.' }), el('p.dim', { text: store.configured ? 'Daha önce girdiysen eski PIN\'ini yaz.' : 'Kayıtlar şimdilik bu telefonda saklanır.' }), err),
          el('div.pad', null, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k ? el('button', k === 'del' ? { svg: ic('del'), 'aria-label': 'Sil', 'data-k': k, onclick: () => press(k) } : { text: k, 'data-k': k, onclick: () => press(k) }) : el('span'))))); put();
      }
      const onName = k => { if (k === 'Backspace') type('del'); else if (k === 'Enter') ok.click(); else if (/^[\p{L}\d ._-]$/u.test(k) && (name || k !== ' ')) type(k); };
      ctx.onkey = onName; draw(); return s; },

    menu() { show(.36, 1); const c = charOf(set.char), p = store.player;
      const m = (cls, icon, label, sub, f) => el('button.btn.big' + cls, { onclick: () => { sfx('select'); f(); } }, el('i', { svg: ic(icon) }), el('span', null, label, sub && el('small', { text: sub })));
      const bestN = TRACK_IDS.filter(t => store.best(t, 'race') || store.best(t, 'time')).length;
      return el('div.scr.menu', null, el('div.lft', null, el('div.lg', { svg: logo() }), m('.pri', 'flag', 'Yarış', '7 rakip, sürpriz kapsüller', () => go('tracks', { mode: 'race' })), m('', 'clock', 'Zamana karşı', 'Tek başına, en iyi süre', () => go('tracks', { mode: 'time' })), m('', 'cup', 'Rekorlar', bestN ? `${bestN}/${TRACK_IDS.length} pistte süren var` : 'Tayfanın en iyi süreleri', () => go('board', {}))),
        el('div.top', null, btn('.chip', 'user', p?.name ?? 'Giriş', () => go('settings', { tab: 'hesap' })), btn('.sq', 'help', null, () => go('help')), btn('.sq', 'gear', null, () => go('settings', {}))),
        ctx.canInstall() && btn('.chip.inst', 'phone', 'Tam ekran oyna', () => go('install')),
        el('div.driver', null, el('div.plate', null, el('b', { text: c.name }), el('small', { text: c.kind })), btn('', 'user', 'Değiştir', () => go('chars', {})))); },

    chars({ first, back = 'menu', then }) {
      show(-.02, 1.02); let id = set.char ?? CHARACTERS[0].id; const nm = el('b'), kd = el('small'), bars = {}, S = [['speed', 'Hız'], ['accel', 'Hızlanma'], ['handling', 'Dönüş'], ['weight', 'Ağırlık']];
      const stats = el('div.stats.panel', null, el('div.plate', null, nm, kd), S.map(([k, l]) => el('div.stat', null, el('span', { text: l }), bars[k] = el('div.bar', null, [0, 1, 2, 3, 4].map(() => el('i'))))));
      const strip = el('div.strip', null, CHARACTERS.map(c => { const b = el('button', { 'data-c': c.id, 'aria-label': c.name, style: `--c:${c.color}`, onclick: () => { sfx('tap'); pick(c.id); } }, face(c.id)); return b; }));
      const pick = n => { id = n; const c = charOf(id); ctx.showChar(id); nm.textContent = c.name; kd.textContent = c.kind; for (const [k] of S) [...bars[k].children].forEach((b, i) => b.classList.toggle('on', i <= c.stats[k] + 2)); for (const b of strip.children) b.classList.toggle('on', b.dataset.c === id); };
      const step = d => { sfx('tap'); const i = CHARACTERS.findIndex(c => c.id === id); pick(CHARACTERS[(i + d + CHARACTERS.length) % CHARACTERS.length].id); };
      const save = () => { set.char = id; ctx.save({ char: id }); go(then ?? 'menu', {}); }; const stage = el('div.stage', null, btn('.sq', 'back', null, () => step(-1), 'none'), btn('.sq', 'next', null, () => step(1), 'none')); swipe(stage, app, step); pick(id);
      ctx.onkey = k => { if (k === 'ArrowLeft') step(-1); if (k === 'ArrowRight') step(1); if (k === 'Enter') save(); };
      return el('div.scr.chars', null, head(first ? 'Sürücünü seç' : 'Sürücüler', first ? null : () => { ctx.showChar(set.char); go(back, {}); }), stage, stats, strip, btn('.pri.go', 'check', 'Bunu seç', save, 'select')); },

    tracks({ mode = 'race' }) {
      show(1.6, 1.2); let id = set.track ?? 'col'; const cards = el('div.cards'); const info = {};
      for (const t of TRACK_IDS) { const d = def(t), mine = store.best(t, mode), lead = store.cachedLeader(t, mode); const ld = info[t] = el('span', { text: lead ? `${lead.name} ${fmtTime(lead.time)}` : 'Henüz yok' });
        cards.append(el('button.card', { 'data-t': t, style: `--a:${LOOK[t].a};--b:${LOOK[t].b}`, onclick: () => { if (id === t) { sfx('start'); start(); return; } sfx('tap'); pick(t); } }, el('div.pic', null, el('div.sc', { svg: sceneSvg(t) }), el('div.mp', { svg: mapSvg(t) })), el('h3', { text: d.name }), el('div.meta', null, el('span.pips', { 'aria-label': `Zorluk ${d.difficulty}/4` }, [1, 2, 3, 4].map(i => el('i' + (i <= d.difficulty ? '.on' : '')))), el('span', { text: `${(lengthOf(t) * LAPS / 1000).toFixed(1).replace('.', ',')} km` })),
          el('dl', null, el('dt', { text: 'Sen' }), el('dd', { text: mine ? fmtTime(mine.time) : 'Henüz yok' }), el('dt', { text: 'Lider' }), el('dd', null, ld)))); }
      const pick = t => { id = t; for (const c of cards.children) c.classList.toggle('on', c.dataset.t === t); }; pick(id);
      const start = () => { ctx.save({ track: id }); ctx.start({ trackId: id, mode, difficulty: set.diff, ghostPick: set['ghost_' + mode] }); };
      if (store.configured) for (const t of TRACK_IDS) store.leaderboard(t, mode).then(r => { if (r[0]) info[t].textContent = `${r[0].name} ${fmtTime(r[0].time)}`; }).catch(() => {});
      ctx.onkey = k => { const i = TRACK_IDS.indexOf(id); if (k === 'ArrowLeft') pick(TRACK_IDS[(i + 3) % 4]); if (k === 'ArrowRight') pick(TRACK_IDS[(i + 1) % 4]); if (k === 'Enter') start(); };
      return el('div.scr.tracks', null, head(MODES[mode], () => go('menu')), cards, el('footer', null, mode === 'race' && el('label', null, el('em', { text: 'Rakipler' }), seg(DIFF.map((d, i) => [i, d]), set.diff, v => ctx.save({ diff: +v }))), el('label', null, el('em', { text: 'Hayalet' }), seg(GHOSTS, set['ghost_' + mode], v => ctx.save({ ['ghost_' + mode]: v }))), btn('.pri.go', 'flag', 'Başla', start, 'start'))); },

    loading({ trackId, mode, text }) { const d = def(trackId); return el('div.scr.loading', { style: `--a:${LOOK[trackId].a};--b:${LOOK[trackId].b}` }, el('div.sc', { svg: sceneSvg(trackId) }), el('div.mp', { svg: mapSvg(trackId, 160, 110) }), el('div.nm', null, el('small', { text: MODES[mode] }), el('h1', { text: d.name }), el('p', { text: text ?? d.desc }), el('div.kerb.run'))); },

    board({ track = set.track ?? 'col', mode = set.boardMode ?? 'race', back }) {
      show(1.8, 1.2); const inner = el('div.rows'), box = el('div.list', null, inner), note = el('p.note'), scr = dragScroll(box, inner, app); let seq = 0;
      const fill = (rows, busy) => { inner.replaceChildren(...rows.map((r, i) => row(r, i))); if (!rows.length) inner.append(el('div.empty', null, el('i', { svg: ic('cup') }), el('p', { text: busy ? 'Tablo yükleniyor…' : 'Bu pistte henüz süre yok. İlk rekoru sen kır!' }), !busy && btn('.pri', 'flag', 'Yarışa git', () => { ctx.save({ track }); go('tracks', { mode }); }))); scr.reset(); scr.show(inner.querySelector('.me')); };
      const load = async () => { const my = ++seq; fill(store.configured ? [] : store.localBoard(track, mode), store.configured); if (!store.configured) { note.textContent = 'Yalnız bu telefondaki süreler'; return; } note.textContent = ''; const rows = await store.leaderboard(track, mode); if (my !== seq) return; fill(rows); note.textContent = store.online ? store.pending ? `${store.pending} süren gönderilmeyi bekliyor` : 'Tayfanın ortak tablosu' : 'Bağlantı yok: son görülen tablo'; };
      const side = el('div.side', null, TRACK_IDS.map(t => el('button', { 'data-t': t, onclick: () => { sfx('tap'); track = t; put(); load(); }, style: `--a:${LOOK[t].a}` }, el('i', { svg: mapSvg(t) }), el('span', { text: def(t).name })))); const put = () => { for (const b of side.children) b.classList.toggle('on', b.dataset.t === track); }; put(); load();
      return el('div.scr.board', null, head('Rekorlar', back ?? (() => go('menu')), seg(Object.entries(MODES), mode, v => { mode = v; ctx.save({ boardMode: v }); load(); })), side, el('div.panel.tbl', null, box, note)); },

    settings({ tab = 'kontrol', back }) {
      if (!app.game) show(1.8, 1.2); const body = el('div.panel.opts'), tabs = [['kontrol', 'buttons', 'Kontrol'], ['ses', 'sound', 'Ses'], ['goruntu', 'eye', 'Görüntü'], ...(app.game ? [] : [['hesap', 'user', 'Hesap']])];
      const opt = (label, node, hint) => el('div.opt', null, el('span', null, label, hint && el('small', { text: hint })), node);
      const slider = (key, min, max, unit = v => Math.round(v * 100) + '%') => { const out = el('b'), fillE = el('i'), t = el('div.sl', { role: 'slider', tabindex: 0 }, fillE, el('u')); const put = v => { const f = (v - min) / (max - min); t.style.setProperty('--f', f); out.textContent = unit(v); t.setAttribute('aria-valuenow', v.toFixed(2)); }; const at = e => { const r = t.getBoundingClientRect(), a = app.toLocal(r.left, r.top), b = app.toLocal(r.right, r.bottom), p = app.toLocal(e.clientX, e.clientY), x0 = Math.min(a.x, b.x), w = Math.abs(a.x - b.x), f = Math.min(1, Math.max(0, (p.x - x0 - 14) / (w - 28))); const v = Math.round((min + f * (max - min)) * 20) / 20; put(v); if (v !== set[key]) ctx.save({ [key]: v }); };
        t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); at(e); }); t.addEventListener('pointermove', e => { if (t.hasPointerCapture(e.pointerId)) at(e); }); t.addEventListener('pointerup', () => sfx('tap')); put(set[key]); return el('div.slw', null, t, out); };
      const toggle = (key, on = 'Açık', off = 'Kapalı') => seg([[1, on], [0, off]], set[key] ? 1 : 0, v => ctx.save({ [key]: v === 1 }), '.s2');
      const T = {
        kontrol() { const msg = el('p.note.err2', { role: 'status' }), extra = el('div.tiltx'); const live = el('div.lvl', null, el('i')); ctx.tick = () => { if (set.mode === 'tilt') live.firstChild.style.transform = `translateX(${Math.max(-1, Math.min(1, app.controls.tiltSteer?.() ?? 0)) * 100}%)`; };
          const redraw = () => { extra.replaceChildren(...(set.mode === 'tilt' ? [opt('Hassasiyet', slider('sens', .5, 2)), opt('Düz tutuş', el('div.two', null, live, btn('.sm', null, 'Ortala', () => { app.controls.calibrate?.(); ctx.toast('Bu tutuş düz gidiş sayıldı'); })), 'Rahat tuttuğun açıda dokun')] : [opt('Sürüş yardımı', slider('assist', 0, 1), 'Virajda hafifçe toparlar')])); };
          const s = seg([['buttons', 'Tuşlar'], ['tilt', 'Telefonu eğ']], set.mode, async (v, put) => { msg.textContent = ''; if (v === 'buttons') { ctx.setMode('buttons'); redraw(); return; } const p = ctx.askTilt(); msg.textContent = 'İzin bekleniyor…'; const e = await p; msg.textContent = e ?? ''; if (e) sfx('error'); put(set.mode); redraw(); }); redraw();
          return [opt('Direksiyon', s), msg, extra, opt('Tuş düzeni', seg([[0, 'Sağ el'], [1, 'Sol el']], set.lefty ? 1 : 0, v => ctx.save({ lefty: v === 1 })), 'Drift ve nitro hangi elde')]; },
        ses: () => [opt('Müzik', slider('music', 0, 1)), opt('Efektler', slider('sfx', 0, 1)), el('p.note', { text: 'Ses gelmiyorsa telefonun yanındaki sessiz düğmesine bak.' })],
        goruntu: () => [opt('Grafik', seg([['auto', 'Otomatik'], ['low', 'Düşük'], ['mid', 'Orta'], ['high', 'Yüksek']], set.quality, v => ctx.save({ quality: v })), app.game ? 'Ayrıntı bir sonraki yarışta değişir' : 'Takılırsa düşür; otomatik kendisi ayarlar'), opt('Hareketi azalt', toggle('calm'), 'Sarsıntı ve hızlı geçişleri kısar')],
        hesap: () => [opt('Oyuncu', el('b.who', { text: store.player?.name ?? '-' })), opt('Kayıtlar', el('span.val', { text: store.configured ? store.pending ? `${store.pending} süre bekliyor` : 'Ortak tabloda' : 'Yalnız bu telefonda' })), el('div.acts', null, btn('.sm', 'user', 'Oyuncu değiştir', () => go('login')), ctx.canInstall() && btn('.sm', 'phone', 'Ana ekrana ekle', () => go('install')))],
      };
      const side = el('div.side', null, tabs.map(([k, i, l]) => el('button', { 'data-t': k, onclick: () => { sfx('tap'); tab = k; put(); } }, el('i', { svg: ic(i) }), el('span', { text: l })))); const put = () => { ctx.tick = null; for (const b of side.children) b.classList.toggle('on', b.dataset.t === tab); body.replaceChildren(...T[tab]().filter(Boolean)); }; put();
      return el('div.scr.settings' + (app.game ? '.over' : ''), null, head('Ayarlar', back ?? (() => go('menu'))), side, body); },

    help({ back } = {}) { if (!app.game) show(1.8, 1.2); const tilt = set.mode === 'tilt';
      const p = (pic, t, d) => el('div.how.panel', null, el('div.ill', { svg: pic }), el('h3', { text: t }), el('p', { text: d }));
      const I = (n, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" ${ic(n).slice(4)}`, K = '#1b1236';
      const art = [`<svg viewBox="0 0 200 104"><path d="M0 104C40 70 60 30 150 0h50v20C120 40 90 70 84 104z" fill="#4a4270"/><path d="M42 104C70 66 96 34 176 8" stroke="#fff" stroke-width="4" stroke-dasharray="12 10" fill="none"/><g color="#ffcf1f"><path d="M22 52h56l-7 44H15z" fill="${K}" stroke="#fff" stroke-width="3"/>${I('left', 28, 56, 34)}</g><g color="#ffcf1f"><path d="M92 52h56l-7 44H85z" fill="#ffcf1f" stroke="#fff" stroke-width="3"/><g color="${K}">${I('right', 99, 56, 34)}</g></g></svg>`,
        `<svg viewBox="0 0 200 104"><path d="M8 100C14 40 60 14 128 18" stroke="${K}" stroke-width="9" fill="none"/><path d="M34 102C38 60 74 38 126 40" stroke="${K}" stroke-width="9" fill="none"/><path d="M8 100C14 40 60 14 128 18" stroke="#ff8a1f" stroke-width="4" fill="none" stroke-dasharray="3 6"/><path d="M34 102C38 60 74 38 126 40" stroke="#38c6ff" stroke-width="4" fill="none" stroke-dasharray="3 6"/><circle cx="154" cy="42" r="31" fill="#ff4a2a" stroke="#fff" stroke-width="3"/><g color="#fff">${I('drift', 135, 23, 38)}</g><g transform="translate(74 78)">${['#38c6ff', '#ffcf1f', '#ff3d7f'].map((c, i) => `<path d="M${i * 40} 0h34l-3 14H${i * 40 - 3}z" fill="${c}" stroke="${K}" stroke-width="3"/>`).join('')}</g></svg>`,
        `<svg viewBox="0 0 200 104"><path d="M52 8l38 21v44L52 95 14 73V29z" fill="#38c6ff" stroke="#fff" stroke-width="4"/><path d="M52 8l38 21-38 22-38-22z" fill="#b6f0ff"/><path d="M52 51v44M52 51l38-22M52 51 14 29" stroke="${K}" stroke-width="3"/><svg x="30" y="28" width="44" height="44" ${itemIcon('fuze').replace(/ width="100%" height="100%"/, '').slice(4)}<circle cx="146" cy="52" r="34" fill="${K}" stroke="#ffffff55" stroke-width="7"/><circle cx="146" cy="52" r="34" fill="none" stroke="#12d6a3" stroke-width="7" stroke-dasharray="150 300" transform="rotate(-90 146 52)"/><g color="#12d6a3">${I('nitro', 124, 28, 44)}</g></svg>`];
      return el('div.scr.help' + (app.game ? '.over' : ''), null, head('Nasıl oynanır', back ?? (() => go('menu'))), el('div.hows', null, p(art[0], tilt ? 'Eğ ve dön' : 'Yönünü ver', tilt ? 'Telefonu direksiyon gibi çevir. Gaz kendiliğinden basar, sen yolda kal.' : 'Sol ve sağ tuşlarla dön. Gaz kendiliğinden basar, sen yolda kal.'), p(art[1], 'Virajda drift', 'Dönerken drift tuşunu basılı tut. Renk üç kez değişir; ne kadar beklersen bırakınca o kadar hızlanırsın.'), p(art[2], 'Güç ve nitro', 'Kapsülden güç çıkar, tuşuna dokununca kullanırsın. Drift ve küreler nitroyu doldurur; basılı tut, uç!')), btn('.pri.go', 'check', 'Anladım', back ?? (() => go('menu')), 'select')); },

    install() { show(1.8, 1.2); const st = (n, i, t) => el('div.how.panel', null, el('div.ill.ic', { svg: ic(i) }), el('h3', { text: n }), el('p', { text: t })); return el('div.scr.help', null, head('Tam ekran oyna', () => go('menu')), el('div.hows', null, st('Paylaş', 'share', 'Safari\'de Paylaş düğmesine dokun.'), st('Ana Ekrana Ekle', 'plus', 'Listede aşağı kaydır, "Ana Ekrana Ekle"yi seç.'), st('Simgeden aç', 'phone', 'Oyun adres çubuğu olmadan, tam ekran açılır. İlk açışta aynı ad ve PIN ile gir.'))); },

    pause() { const g = app.game; return el('div.scr.over.pause', null, el('h1', { text: 'Duraklatıldı' }), el('p.sub', { text: `${def(g.track.id).name} · ${MODES[g.mode]} · Tur ${Math.min(g.laps, g.player.lap + 1)}/${g.laps}` }), el('div.grid', null, btn('.pri.big', 'play', 'Devam', ctx.resume, 'select'), btn('.big', 'retry', 'Baştan başla', ctx.retry), btn('.big', 'gear', 'Ayarlar', () => go('settings', { back: () => go('pause') })), btn('.big', 'home', 'Menüye dön', ctx.quit, 'back'))); },

    result({ res, game }) {
      const time = game.mode === 'time', t = res.trackId, prev = store.best(t, game.mode), rec = !!store.player && (!prev || res.time < prev.time), P = res.place;
      const badge = el('div.rec', { text: 'Yeni rekor!' }), stand = el('p.stand', { text: ' ' }), laps = el('div.laps', null, res.lapTimes.map((l, i) => el('span' + (l === res.bestLap ? '.best' : ''), null, el('em', { text: `Tur ${i + 1}` }), el('b', { text: fmtTime(l) })))); if (!rec) badge.hidden = true;
      const inner = el('div.rows'), box = el('div.list', null, inner), scr = dragScroll(box, inner, app), ttl = el('h3'); const lead = res.order[0]?.time;
      const board = rows => { ttl.textContent = 'Rekor tablosu'; inner.replaceChildren(...rows.slice(0, 50).map((r, i) => row(r, i, el('span')))); setTimeout(() => { scr.reset(); scr.show(inner.querySelector('.me')); }); };
      const order = () => { ttl.textContent = 'Yarış sonucu'; inner.replaceChildren(...res.order.map((r, i) => row({ ...r, me: r.isPlayer }, i, el('small', { text: i ? '+' + ((r.time - lead) / 1000).toFixed(1) : 'Birinci' })))); setTimeout(() => { scr.reset(); scr.show(inner.querySelector('.me')); }); };
      for (let i = 1; i < res.order.length; i++) res.order[i].time = Math.max(res.order[i].time, res.order[i - 1].time + 10); // bitirmeyenlerin tahmini süresi sırayla çelişmesin
      let rows = null, sekme = time ? 'b' : 'o'; if (time) { ttl.textContent = 'Rekor tablosu'; inner.append(el('div.empty', null, el('p', { text: 'Kaydediliyor…' }))); } else order();
      const tog = time ? null : seg([['o', 'Yarış'], ['b', 'Rekorlar']], 'o', v => { sekme = v; v === 'o' ? order() : board(rows ?? store.localBoard(t, game.mode)); }, '.s2');
      const gonder = store.submit(res); if (time) board(store.localBoard(t, game.mode)); // yerel kayıt eşzamanlı yazıldı, ağ beklenmez
      gonder.then(async s => { rows = s.local ? store.localBoard(t, game.mode) : await store.leaderboard(t, game.mode); if (sekme === 'b') board(rows); stand.textContent = !store.player ? 'Sürenin kaydedilmesi için giriş yap.' : (s.improved ? s.prev ? `Eski rekorundan ${((s.prev - res.time) / 1000).toFixed(2)} sn hızlı. ` : 'Bu pistte ilk süren. ' : `Rekorun ${fmtTime(s.prev)}. `) + (s.rank ? s.rank === 1 ? 'Tabloda lidersin!' : `Tabloda ${s.rank}. sıradasın.` : '') + (s.queued ? ' Bağlantı gelince gönderilecek.' : ''); }).catch(e => { console.error(e); stand.textContent = 'Süre kaydedilemedi.'; });
      const again = o => ctx.start({ ...ctx.lastOpts(game), ...o });
      return el('div.scr.over.result' + (rec ? '.isrec' : ''), null, el('div.sum', null, el('div.hd', null, !time && el('div.big' + (P <= 3 ? '.p' + P : ''), null, el('b', { text: P }), el('small', { text: '.' })), el('div', null, el('h1', { text: time ? def(t).name : P === 1 ? 'Kazandın!' : P <= 3 ? 'Kürsüdesin!' : P <= 5 ? 'İyi yarıştı' : 'Bir daha dene' }), el('div.tt', { text: fmtTime(res.time) }))), badge, laps, stand),
        el('div.panel.tbl', null, el('div.th', null, ttl, tog), box), el('footer', null, btn('', 'home', 'Menü', ctx.quit, 'back'), btn('', 'next', 'Sonraki pist', () => { const n = nextTrack(t); ctx.save({ track: n }); again({ trackId: n }); }), btn('.pri.go', 'retry', 'Tekrar', () => again({}), 'start'))); },
  };
}
