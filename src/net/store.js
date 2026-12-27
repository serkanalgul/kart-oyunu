// Kayıtlar: önce telefonda (localStorage), ayarlıysa ortak tabloda (Supabase RPC, düz fetch). Bağlantı yoksa koşular kuyrukta bekler.
import { config } from './config.js';
const K = { players: 'nt.players', me: 'nt.me', settings: 'nt.settings', runs: 'nt.runs', ghosts: 'nt.ghosts.', queue: 'nt.queue', board: 'nt.board', cup: 'nt.cup' }, TIMEOUT = 4000, GHOST_MAX = 61440;
const mem = new Map(); // gizli sekmede localStorage yazılamazsa oturum boyunca bellekte
function read(k, d) { try { const s = mem.has(k) ? mem.get(k) : localStorage.getItem(k); return s == null ? d : JSON.parse(s) ?? d; } catch { return d; } }
function write(k, v) { const s = JSON.stringify(v); try { localStorage.setItem(k, s); mem.delete(k); return true; } catch { mem.set(k, s); return false; } }
function drop(k) { mem.delete(k); try { localStorage.removeItem(k); } catch {} }
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const cleanName = n => String(n ?? '').trim().replace(/\s+/g, ' ');
export const reserved = n => normName(n) === 'usta'; // hazır hayaletin adı
export const validName = n => !reserved(n) && n.length >= 2 && n.length <= 14 && /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü ._-]+$/.test(n);
/** Aynı kural docs/supabase.sql içinde: İ/I/ı ve büyük harf farkı yok sayılır */
export const normName = n => cleanName(n).replace(/[A-ZÇĞİÖŞÜı]/g, c => c === 'İ' || c === 'I' || c === 'ı' ? 'i' : c.toLowerCase());
const validGhost = s => { if (typeof s !== 'string' || !s || s.length > GHOST_MAX) return null; try { const n = atob(s).length; return n >= 100 && n % 10 === 0 ? s : null; } catch { return null; } };

async function rpc(fn, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), TIMEOUT);
  try {
    const headers = { 'content-type': 'application/json', apikey: config.key }; if (config.key.startsWith('eyJ')) headers.authorization = 'Bearer ' + config.key;
    const r = await fetch(config.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body), signal: c.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); store.online = true; return j;
  } catch (e) { store.online = false; throw e; } finally { clearTimeout(t); }
}
/** Bozuk kayıtları eler */
const kosular = () => Object.fromEntries(Object.entries(obj(read(K.runs, {}))).filter(([, r]) => r && Number.isFinite(r.time) && r.time > 0));
const runKey = (norm, track, mode) => `${norm}|${track}|${mode}`;
let flushing = Promise.resolve();

export const store = {
  player: null, online: false, get configured() { return !!(config.url && config.key); },
  get pending() { return Object.keys(obj(read(K.queue, {}))).length; },
  settings: obj(read(K.settings, {})),
  saveSettings(patch) { Object.assign(this.settings, patch); write(K.settings, this.settings); },

  /** {ok, name, new} | {ok:false, error:'name'|'pin_format'|'pin'|'locked'|'busy'}; bağlantı yoksa telefonda kaydeder (offline:true) */
  async login(name, pin) {
    name = cleanName(name); pin = String(pin ?? ''); if (!validName(name)) return { ok: false, error: reserved(name) ? 'reserved' : 'name' }; if (!/^\d{4}$/.test(pin)) return { ok: false, error: 'pin_format' };
    const norm = normName(name), all = obj(read(K.players, {})), old = all[norm]; let r = null;
    if (this.configured) { try { r = await rpc('login_or_register', { p_name: name, p_pin: pin }); } catch { r = null; } if (r && !r.ok) return { ok: false, error: r.error ?? 'busy' }; }
    if (!r && old && old.pin !== pin) return { ok: false, error: 'pin' };
    if (r?.name) name = r.name; else if (old) name = old.name;
    all[norm] = { name, pin, synced: !!r || !!old?.synced }; write(K.players, all); write(K.me, norm); this.player = { name, pin };
    if (r?.bests) { const runs = kosular(); for (const b of r.bests) { const k = runKey(norm, b.track, b.mode); if (!(runs[k]?.time <= b.time)) runs[k] = { time: b.time, laps: b.laps, characterId: b.character }; } write(K.runs, runs); this.requeue(norm, r.bests); this.flush(); }
    return { ok: true, name, new: r ? !!r.new : !old, offline: !r };
  },
  /** Sunucu kayıtlı PIN'i reddetti: yeniden girilene dek süreler gönderilmez */
  get needsLogin() { return this.configured && !!this.player && !!obj(read(K.players, {}))[normName(this.player.name)]?.pinHatali; },
  /** Kupa: 4 pistin toplam süresi ve puanı (yalnız telefonda). → {improved, prev} */
  cup() { const c = this.player && obj(read(K.cup, {}))[normName(this.player.name)]; return c && Number.isFinite(c.time) && c.time > 0 ? c : null; },
  saveCup(time, pts, place) { const old = this.cup(), improved = !(old?.time <= time); if (this.player) { const all = obj(read(K.cup, {})); all[normName(this.player.name)] = { time: improved ? time : old.time, pts: Math.max(pts, old?.pts ?? 0), place: Math.min(place, old?.place ?? 9) }; write(K.cup, all); } return { improved, prev: old?.time ?? null }; },
  logout() { this.player = null; drop(K.me); },
  /** Çevrimdışı yapılmış ya da ortak tablo sonradan açılmışsa eksik rekorları kuyruğa koyar */
  requeue(norm, bests) { const runs = kosular(), q = obj(read(K.queue, {})); for (const k in runs) { const [n, track, mode] = k.split('|'); if (n !== norm) continue; const s = bests.find(b => b.track === track && b.mode === mode); if (!s || runs[k].time < s.time) q[k] = 1; } write(K.queue, q); },

  /** Kişisel en iyi: {time, laps, characterId} | null */
  best(trackId, mode = 'race') { return this.player ? kosular()[runKey(normName(this.player.name), trackId, mode)] ?? null : null; },
  /** Bu telefondaki tablo */
  localBoard(trackId, mode) { const runs = kosular(), pl = obj(read(K.players, {})), out = []; for (const k in runs) { const [n, t, m] = k.split('|'); if (t === trackId && m === mode) out.push({ name: pl[n]?.name ?? n, time: runs[k].time, characterId: runs[k].characterId, laps: runs[k].laps, me: this.isMe(n) }); } return out.sort((a, b) => a.time - b.time); },
  isMe(name) { return !!this.player && normName(name) === normName(this.player.name); },

  /** result: Game.result(). → {ok, local, improved, prev, rank, total, leader, queued} */
  async submit(res) {
    const out = { ok: true, local: true, improved: false, prev: null, rank: null, total: null, leader: null, queued: false };
    if (!this.player || !(res?.time > 0)) return { ...out, ok: false };
    const mode = res.mode === 'time' ? 'time' : 'race', k = runKey(normName(this.player.name), res.trackId, mode), runs = kosular(), prev = runs[k];
    out.prev = prev?.time ?? null; out.improved = !prev || res.time < prev.time;
    if (out.improved) { runs[k] = { time: res.time, laps: res.lapTimes, characterId: res.characterId, at: Date.now() }; write(K.runs, runs); this.saveGhost(k, validGhost(res.ghost)); }
    const rank = b => { const i = b.findIndex(r => r.me); out.rank = i + 1 || null; out.total = b.length; out.leader = b[0]?.time ?? null; };
    rank(this.localBoard(res.trackId, mode));
    if (this.configured) {
      if (out.improved) { const q = obj(read(K.queue, {})); q[k] = 1; write(K.queue, q); }
      await this.flush(); out.queued = !!obj(read(K.queue, {}))[k];
      try { rank(await this.leaderboard(res.trackId, mode)); out.local = !this.online; } catch {}
    }
    return out;
  },
  saveGhost(k, data) { const key = K.ghosts + k; if (!data) return drop(key); try { localStorage.setItem(key, JSON.stringify(data)); mem.delete(key); return; } catch {}
    try { const mine = k.split('|')[0], olds = Object.keys(localStorage).filter(x => x.startsWith(K.ghosts) && !x.startsWith(K.ghosts + mine + '|')); olds.forEach(drop); } catch {} write(key, data); },

  /** Bekleyen koşuları gönderir. Kalıcı hata alan (doğrulanamayan) kayıt kuyruktan düşer, bağlantı hatasında durur. */
  flush() { if (!this.configured) return Promise.resolve(); return flushing = flushing.then(() => this._flush()).catch(() => {}); }, // sıraya girer: sürerken eklenen koşu atlanmaz
  async _flush() {
    const players = obj(read(K.players, {}));
    for (const k of Object.keys(obj(read(K.queue, {})))) {
      const [n, track, mode] = k.split('|'), run = kosular()[k], pl = players[n]; let done = !run || !pl; if (pl?.pinHatali) continue;
      if (!done) {
        const body = { p_name: pl.name, p_pin: pl.pin, p_track: track, p_mode: mode, p_time: run.time, p_laps: run.laps, p_character: run.characterId, p_ghost: read(K.ghosts + k, null) };
        let r = await rpc('submit_run', body);
        if (r.error === 'player') { const l = await rpc('login_or_register', { p_name: pl.name, p_pin: pl.pin }); if (l.ok) r = await rpc('submit_run', body); else r = l; }
        if (r.ok && !pl.synced) { pl.synced = true; const all = obj(read(K.players, {})); if (all[n]) { all[n].synced = true; write(K.players, all); } }
        done = r.ok || ['track', 'mode', 'character', 'time', 'laps'].includes(r.error); // pin/locked/busy: kalsın, sonra yeniden denenir
        if (r.error === 'pin') { pl.pinHatali = true; const all = obj(read(K.players, {})); if (all[n]) { all[n].pinHatali = true; write(K.players, all); } } // yeniden girişe dek deneme: yanlış PIN sayacı gerçek sahibi kilitliyor
        this.problem = r.ok ? null : r.error;
      }
      if (done && kosular()[k]?.time === run?.time) { const q = obj(read(K.queue, {})); delete q[k]; write(K.queue, q); }
    }
  },

  /** [{name, time, characterId, laps, me}] — çevrimdışıyken son görülen tablo + telefondakiler */
  async leaderboard(trackId, mode = 'race') {
    const key = trackId + '|' + mode, local = this.localBoard(trackId, mode); if (!this.configured) return local;
    let rows; try { const j = await rpc('get_leaderboard', { p_track: trackId, p_mode: mode }); rows = (Array.isArray(j) ? j : []).map(r => ({ name: String(r.name), time: r.time, characterId: r.character, laps: r.laps })); const c = obj(read(K.board, {})); c[key] = rows; write(K.board, c); }
    catch { rows = obj(read(K.board, {}))[key] ?? []; }
    // Henüz gönderilememiş kendi süren de görünsün
    const by = new Map(rows.map(r => [normName(r.name), r])); for (const l of local) { const n = normName(l.name), o = by.get(n); if (!o && (!this.online || l.me) || o && l.time < o.time) by.set(n, l); }
    return [...by.values()].sort((a, b) => a.time - b.time).map(r => ({ ...r, me: this.isMe(r.name) }));
  },
  cachedLeader(trackId, mode) { const rows = [...(obj(read(K.board, {}))[trackId + '|' + mode] ?? []), ...this.localBoard(trackId, mode)]; return rows.sort((a, b) => a.time - b.time)[0] ?? null; },

  /** Tablo liderinin hayaleti: {name, characterId, time, laps, data} | null */
  async ghost(trackId, mode = 'time') {
    if (this.configured) try { const g = this.toGhost(await rpc('get_ghost', { p_track: trackId, p_mode: mode })); if (g) return g; } catch {}
    const runs = kosular(), pl = obj(read(K.players, {})); let best = null;
    for (const k in runs) { const [n, t, m] = k.split('|'); if (t !== trackId || m !== mode || best && runs[k].time >= best.time) continue; const data = validGhost(read(K.ghosts + k, null)); if (data) best = { name: pl[n]?.name ?? n, characterId: runs[k].characterId, time: runs[k].time, laps: runs[k].laps, data }; }
    return best;
  },
  /** Kendi en iyi koşunun hayaleti; telefonda yoksa tablodan */
  async myGhost(trackId, mode = 'time') {
    if (!this.player) return null; const k = runKey(normName(this.player.name), trackId, mode), run = kosular()[k], data = validGhost(read(K.ghosts + k, null));
    if (run && data) return { name: this.player.name, characterId: run.characterId, time: run.time, laps: run.laps, data };
    if (this.configured) try { return this.toGhost(await rpc('get_ghost', { p_track: trackId, p_mode: mode, p_name: this.player.name })); } catch {}
    return null;
  },
  /** Hazır "Usta" hayaleti; dosya yoksa null */
  async usta(trackId) { try { const r = await fetch(`data/usta-${trackId}.json`); if (!r.ok) return null; const g = await r.json(), data = validGhost(g?.data); return data ? { name: 'Usta', characterId: g.characterId, time: g.time, laps: g.laps, data } : null; } catch { return null; } },
  toGhost(j) { const data = validGhost(j?.ghost); return data ? { name: String(j.name), characterId: j.character, time: j.time, laps: j.laps, data } : null; },
};
{ const n = read(K.me, null), p = obj(read(K.players, {}))[n]; if (p?.name) store.player = { name: p.name, pin: p.pin }; }
if (typeof addEventListener === 'function') { addEventListener('online', () => store.flush()); setTimeout(() => store.flush(), 3000); }
