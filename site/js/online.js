// The line to everybody else who is really riding. Without it the town is just as full (mates.js), so nothing here is ever waited for: a phone that cannot get
// through, or a page that is not on our own site, plays on alone and nobody notices.
import { clock, CROWD } from './clock.js';
import { VERSI, SIZE, F, pack, unpack, ahead } from './wire.js';
import { KIND } from './mates.js';
import { Bareng } from './bareng.js';
import { clamp, damp } from './gfx.js';
import { foot, across } from './roam.js';

const TURN = Math.PI * 2, wrap = a => a - TURN * Math.round(a / TURN), AGAIN = [1.5, 4, 10, 30, 60, 120], _a = {}, _o = {};
const OPEN = { arc: 0, edge: { tun: 0, off: 0, hw: 4, one: 0 }, a: 0, b: 1e9, len: 1e9, haz: [], turns: [], side: [], _look: { hw: 4, dual: 1, uni: 0 } }; // the middle of a junction, for whoever is on no road at all
// the road under a spot, for somebody who has only just come into sight
function locate(c, x, z, th, tun) { let b = null, k = 1e9; for (const l of c.lines) { if (!!l.edge.tun !== !!tun) continue; l.near(x, z, _o); const s = _o.s, d = _o.d, w = Math.max(0, Math.abs(d) - l.edge.hw) + (Math.cos(l.at(s, _o).th - th) < 0 ? 5 : 0); if (w < k) { k = w; b = { l, s }; } } return b; }

// one of them. What the last message said, and how he is shown: carried on from there, with the last wrong guess fading out
class Peer {
  constructor(net, i) { this.net = net; this.i = i; this.id = 'h' + i; this.on = 0; this.S = null; this.e = null; this.car = null; this.R = { on: { l: null, s: 0, z: null, from: null, d: 0, y: 0, g: 0 }, x: 0, z: 0, hd: 0 }; this.p = {}; this.x = this.z = this.th = this.v = 0; this.d = 1e9; this.wait = 0; }
  at(now) { const p = ahead(this.S, now, this.p), e = this.e; if (e) { const k = Math.exp((e.t - now) * 5); if (k < .004) this.e = null; else { p.x += e.x * k; p.z += e.z * k; p.th += e.th * k; } } return p; }
  hear(s, now) {
    const was = this.S && this.on ? { ...this.at(now) } : null, f0 = this.S?.f; this.S = s; this.e = null; const on = s.f & F.pergi ? 0 : 1; if (on && !this.on) { this.t0 = this.old ? 0 : now; this.met = 0; } this.old = 0; this.on = on; this.got = now; /* t0: since when he has been riding, as far as anybody here knows */ const q = ahead(s, now, _a); if (was) { const x = was.x - q.x, z = was.z - q.z; if (x * x + z * z < 300) this.e = { x, z, th: wrap(was.th - q.th), t: now }; else this.R.on.l = this.R.on.z = null; }
    this.x = q.x; this.z = q.z; const b = s.f & F.orang ? 'orang' : s.f & F.barang ? 'barang' : ''; if (b !== this.back) { this.back = b; if (this.car) this.net.mates.dress(this); } if (f0 !== undefined && (f0 ^ s.f) & F.tun) this.R.on.l = this.R.on.z = null;
  }
  // called by the traffic, every picture, in place of a driver
  step(v, dt) {
    const s = this.S, w = this.at(clock.now()), R = this.R, A = R.on, down = !!(s.f & F.jatuh), jalan = !!(s.f & F.kaki) && !down, was = v.v; if (!jalan) { const m = this.motor ??= {}; m.x = w.x; m.z = w.z; m.th = w.th; m.t = clock.now(); } const p = jalan ? this.di ??= this.motor && w.x !== undefined && Math.hypot(this.motor.x - w.x, this.motor.z - w.z) < 60 ? { ...this.motor, v: 0 } : { x: w.x + Math.cos(w.th) * .6, z: w.z + Math.sin(w.th) * .6, th: w.th, v: 0 } : w; /* on foot: the bike stays where he left it */ R.x = v.x = p.x; R.z = v.z = p.z; R.hd = v.th = p.th; if (!A.l && !A.z) { const q = locate(this.net.game.city, p.x, p.z, p.th, s.f & F.tun); if (q) { A.l = q.l; A.s = q.s; A.from = null; } } if (A.l || A.z) this.net.game.city.roam.find(R); const l = A.l;
    if (l) { v.line = l; v.s = clamp(A.s, 0, l.len); v.d = A.d; v.y = l.edge.tun ? A.y : 0; v.g_ = l.edge.tun ? A.g : 0; } else { v.line = OPEN; v.s = v.d = v.y = v.g_ = 0; }
    v.v = down ? 0 : Math.max(0, p.v); v.spin += (down ? 0 : p.v) * dt; v.dv = 0; v.acc = damp(v.acc, dt > 0 ? clamp((v.v - was) / dt, -7, 4) : 0, 6, dt); v.lean = damp(v.lean, down ? s.f & F.kiri ? -1.4 : 1.4 : jalan ? -.15 : clamp(s.lean, -.75, .75), down ? 7 : 8, dt); v.brake = s.f & F.rem && !down ? 1 : 0; v.next = null; v.stay = 0; v.mute = down || jalan ? 1 : 0; v.hide = jalan && s.f & F.rem ? 1 : 0; v.who = down || jalan ? '' : this.who; this.still = v.v < .3 ? (this.still || 0) + dt : 0; v.jam = this.still; if (this.soft > 0 && (this.soft -= dt) <= 0) v.ghost = 0;
    this.x = v.x; this.z = v.z; this.th = v.th; this.v = v.v; if (jalan) { let y = -.02; if (l) { const q = foot(l, w.x, w.z, v.s, _o); if (q.d < -l.edge.hw - .1 || q.d > across(l.edge) + .1 || !l.edge.two && q.d > l.edge.hw + .1 && q.d < l.edge.hw + 2 * l.edge.med - .1) y = .13; } this.net.mates.kakikan(this, w.x, y, w.z, w.th, Math.max(0, w.v), dt); this.x = w.x; this.z = w.z; this.v = w.v; } else if (this.di) { this.di = null; this.net.mates.lepaskan(this); }
  }
  enter(tr) {
    const p = this.at(clock.now()), q = locate(this.net.game.city, p.x, p.z, p.th, this.S.f & F.tun); if (!q) return; Object.assign(this.R.on, { l: q.l, s: q.s, z: null, from: null }); const v = tr.add(q.l, q.s, { kind: KIND[this.ride] || KIND.bebek, d: 0, v: Math.max(0, p.v) }); v.ext = this; v.ghost = 1; this.soft = 2.5; this.still = 0; this.car = v; this.net.mates.dress(this); this.who = v.who; this.step(v, 0); v.lean = this.S.lean;
  }
  leave(tr) { this.net.mates.lepaskan(this); this.di = null; const i = tr.list.indexOf(this.car); if (i >= 0) tr.list.splice(i, 1); this.car = null; }
}

export class Online {
  // o: game, orders, mates, store, me() -> { n, j, b, c, o }, run() -> the loan under way, hear(what, who, data)
  constructor(o) { Object.assign(this, o); this.H = this.mates.H; this.tr = this.game.traffic; this.on = false; this.ws = null; this.want = false; this.fails = 0; this.asks = new Map(); this.mine = null; this.k = 1; this.pend = []; this.close = 1e9; this.rtt = 1e9; this.kota = ''; this.can = !!document.querySelector('meta[name="ojol-online"]') && 'WebSocket' in window; this.mates.net = this; this.graves = []; this.co = new Bareng(this, this.game); this.game.sig.ask = (n, a) => { if (!(this.on && this.H.size && this.tell({ k: 'lampu', n, a }))) this.game.sig.call(n, a, clock.now()); }; }
  get tok() { let t = this.store.get('tok', ''); if (!/^[0-9a-f]{32}$/.test(t)) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); this.store.set('tok', t); } return t; }

  // ---- on and off
  open() {
    this.want = true; clearTimeout(this.bye); if (this.ws || !this.can) return; clearTimeout(this.tm); let ws; try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); } catch { return; } this.ws = ws; ws.binaryType = 'arraybuffer'; this.tm = setTimeout(() => { if (!this.on) this.lost(0); }, 9000);
    ws.onopen = () => { if (this.ws === ws) this.tell({ k: 'halo', v: VERSI, tok: this.tok, ...this.me() }); }; ws.onmessage = e => { if (this.ws !== ws) return; try { if (typeof e.data === 'string') { if (e.data === 'pong') this.due = 0; else this.text(JSON.parse(e.data)); } else this.where(new Uint8Array(e.data)); } catch (x) { console.warn(x); } }; ws.onclose = e => { if (this.ws === ws) this.lost(e.code); };
  }
  // done riding. He may well be back in a moment, so the line stays open a little
  shut(sec = 20) { this.want = false; clearTimeout(this.tm); clearTimeout(this.bye); this.bye = setTimeout(() => { if (!this.want) this.lost(-1); }, sec * 1000); }
  lost(code) {
    const ws = this.ws; this.ws = null; this.on = false; clearTimeout(this.tm); if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; try { ws.close(1000); } catch { } } for (const h of this.H.values()) h.leave(this.tr); this.H.clear(); this.co.lone(); this.mine = null; this.due = 0; this.count(); this.orders.claim = null; for (const a of [...this.asks.values()]) a(null); this.asks.clear();
    if (!this.want || code === 4001 || code === 4002) { if (code === 4002) this.hear('versi'); this.want = false; return; } const s = AGAIN[Math.min(this.fails++, AGAIN.length - 1)]; this.tm = setTimeout(() => this.open(), s * (800 + Math.random() * 500));
  }
  count() { const n = this.on ? Math.max(0, CROWD - 1 - this.H.size) : CROWD - 1; this.mates.room = n; this.orders.bots = n; }
  send(d) { const w = this.ws; if (w?.readyState === 1 && w.bufferedAmount < 60000) try { w.send(d); return true; } catch { } return false; }
  tell(o) { return this.send(JSON.stringify(o)); }

  // ---- what comes in
  text(m) {
    const now = clock.now();
    if (m.k === 'halo') {
      this.on = true; this.fails = 0; clearTimeout(this.tm); this.i = m.i; this.kota = m.kota || ''; this.rtt = 1e9; this.pt = this.jt = 0; this.js = 0; for (const h of this.H.values()) h.leave(this.tr); this.H.clear(); this.co.lone(); for (const p of m.P || []) this.put(p, 1); for (const [n, a, t] of m.L || []) this.game.sig.call(n, a, t / 1000); for (const [id] of m.T || []) this.orders.gone.set(id, now); this.orders.claim = (id, cb) => this.claim(id, cb); this.count(); this.sync(); const L = this.store.get('lapor', null); if (L && L.r !== this.run()?.s.id) this.tell({ k: 'maju', ...L }); this.store.set('lapor', null); if (this.run()) setTimeout(() => this.along(), 900);
    } else if (m.k === 'masuk' || m.k === 'ganti') { this.put(m.p); this.count(); if (m.k === 'masuk') this.mine = null; }
    else if (m.k === 'pergi') { const h = this.H.get(m.i); if (h) { h.leave(this.tr); this.H.delete(m.i); this.count(); } }
    else if (m.k === 'diambil') this.orders.taken(m.o, m.n);
    else if (m.k === 'hasil') this.asks.get(m.o)?.(m.n || null);
    else if (m.k === 'jam') this.tock(m);
    else if (m.k === 'lampu') this.game.sig.call(m.n, m.a, m.t / 1000);
    else if (m.k === 'klakson' || m.k === 'teriak') { const h = this.H.get(m.i); if (h) this.pend.push([m.k, h, m.q]); }
    else if (m.k === 'kabar') this.hear('kabar', this.H.get(m.i), m);
  }
  put([i, n, j, b, c, o], old) { if (i === this.i) return; let h = this.H.get(i); if (!h) { this.H.set(i, h = new Peer(this, i)); h.old = old; } const new_ = h.car && (h.ride !== b || h.job !== j); h.n = String(n); h.job = j; h.ride = b; h.st = { n: c }; h.om = o; if (new_) { h.leave(this.tr); h.wait = 9; } }
  where(b) { if (b[0] === 4) { this.co.hear(b); return; } if (b[0] !== 2) return; const now = clock.now(); for (let a = 1; a + SIZE <= b.length; a += SIZE) { const h = this.H.get(b[a]); if (h) h.hear(unpack(b, a, now), now); } }
  // the same minute on every phone: three questions, and the quickest answer counts
  sync() { this.tell({ k: 'jam', c: performance.now() }); }
  tock(m) { const r = performance.now() - m.c; if (r < this.rtt) { this.rtt = r; this.off = m.t / 1000 + r / 2000 - Date.now() / 1000; } if (++this.js < 3) setTimeout(() => this.on && this.sync(), 350); else if (Math.abs(this.off - clock.off) > .08) { const d = this.off - clock.off; clock.off = this.off; this.mine = null; if (this.due) this.due += d; for (const h of this.H.values()) { h.t0 = h.t0 ? h.t0 + d : 0; if (h.e) h.e.t += d; } this.co.shift(d); } }

  // ---- what goes out. away: at the table, in the menu, or the page is out of sight
  tick(dt, away, gone) {
    if (!this.on) return; const now = clock.now(); if ((this.pt += dt) > 35) { this.pt = 0; this.send('ping'); this.due = now + 14; } if (this.due && now > this.due) { this.lost(0); return; } this.idle = away ? gone ? 99 : (this.idle || 0) + dt : 0; if (!this.H.size) { this.mine = null; if (this.co.R.size) this.co.tick(dt, away); return; } this.co.tick(dt, away);
    const K = this.game.kaki, R0 = this.game.rider, R = K?.on ? Object.assign(this.jl ??= { yr: 0, acc: 0, lean: 0, brk: 0, tun: false, jalan: 1 }, { x: K.x, z: K.z, hd: K.hd, v: K.pace, crash: R0.crash }) : R0, V = Math.abs(R.v); if (V > 1 && dt > .004 && this.x0 !== undefined) this.k = damp(this.k, clamp(Math.hypot(R.x - this.x0, R.z - this.z0) / (V * dt), .1, 1.05), 5, dt); this.x0 = R.x; this.z0 = R.z; /* on a phone that cannot keep up, or while the coffee works, time runs slower here than for everybody else */
    const k = this.k, o = this.orders, c = R.crash, busy = o.state === 'antar' && o.o, f = (busy ? o.o.type === 'orang' ? F.orang : F.barang : 0) | (R.brk > .25 && R.v > .3 ? F.rem : 0) | (c || this.game.wreck?.on ? F.jatuh | (c?.side < 0 ? F.kiri : 0) : 0) | (this.idle > 4 || this.game.cepat?.hid ? F.pergi : 0) | (R.tun ? F.tun : 0) | (R.jalan === 1 ? F.kaki | (this.game.kaki?.park?.kosong ? F.rem : 0) /* walking and braking at once: he owns no bike */ : 0), m = this.mine, D = this.close, age = m ? now - m.t : 99; if (m && f & m.f & F.pergi) return; let go = !m || f !== m.f;
    if (!go && age > (D < 90 ? .1 : D < 300 ? .2 : D < 750 ? .5 : 2.4)) { const p = ahead(m, now, _a), tol = clamp(D * .006, .3, 5); go = age > (Math.abs(R.v) < .1 && Math.abs(m.v) < .1 ? 9 : 2.4) || Math.hypot(p.x - R.x, p.z - R.z) > tol || Math.abs(wrap(p.th - R.hd)) > .06 + tol * .07 && Math.abs(R.v) > .1; }
    const cars = this.co.off ? null : this.co.load(now, D); if (!go && !cars) return; const still = away || c, q = pack({ t: now, x: R.x, z: R.z, th: R.hd, v: still ? 0 : R.v * k, w: still ? 0 : (R.yr || 0) * k, a: still ? 0 : clamp(R.acc || 0, -6, 3) * k * k, lean: R.lean || 0, f }); this.move(cars, false, q, now);
  }
  // where he is, and with it whatever there is to say about the cars around him. last: it is the last anybody hears of him for a while
  move(cars, last, q, now = clock.now()) { if (!q) { const R = this.game.rider; q = pack({ t: now, x: R.x, z: R.z, th: R.hd, v: 0, w: 0, a: 0, lean: 0, f: last ? F.pergi | (R.tun ? F.tun : 0) : 0 }); } let b = q; if (cars) { b = new Uint8Array(1 + SIZE + cars.length); b[0] = 3; b.set(q, 1); b.set(cars, 1 + SIZE); } if (!this.send(b)) return; this.mine = unpack(q, 0, now); this.sent = (this.sent || 0) + 1; this.bytes = (this.bytes || 0) + b.length; }
  hide() { this.idle = 99; if (this.on && !this.co.off) this.co.leave(true); this.tick(0, true, true); }
  // may he have this order? Whoever asked first has it. No answer in time means yes
  claim(id, cb) { if (!this.on || !this.H.size) { cb(null); return; } let t = 0; const end = who => { if (this.asks.get(id) !== end) return; this.asks.delete(id); clearTimeout(t); cb(who); }; this.asks.set(id, end); t = setTimeout(() => end(null), 1300); if (!this.tell({ k: 'ambil', o: id })) end(null); }
  // how the loan is doing. w: how it ended, if it did. Kept for later if the line is down
  along(w = '') { const r = this.run(); if (!r) { this.tell({ k: 'maju', c: 0, o: 0, b: 'bebek', j: 'baru' }); return; } const s = r.s, m = { r: s.id, c: s.n, o: Math.round(s.d.today), b: s.bike, j: s.job, w, x: Math.round(this.game.rider.x), z: Math.round(this.game.rider.z) }; if (!(this.on && this.tell({ k: 'maju', ...m })) && w && s.n) this.store.set('lapor', m); }
  horn() { if (this.on && this.H.size && this.close < 170 && !(this.hT > clock.now())) { this.hT = clock.now() + .35; this.tell({ k: 'klakson' }); } }
  greet(q) { if (this.on && this.H.size && this.close < 170) this.tell({ k: 'teriak', q }); }

  // ---- on the road, together with the town's own riders. Four times a second
  see(R, cx, cz, fx, fz, menu, first) {
    const now = clock.now(), tr = this.tr, live = first ? null : new Set(tr.list); let near = 1e9; for (const h of this.H.values()) {
      if (!h.S) continue; if (h.car && live && !live.has(h.car)) h.car = null; if (now - h.S.t > 14) h.on = 0; if (!h.car) { const p = h.at(now); h.x = p.x; h.z = p.z; h.th = p.th; h.v = Math.max(0, p.v); } const d = Math.hypot(h.x - R.x, h.z - R.z); if (h.on) near = Math.min(near, d); const c = Math.hypot(h.x - cx, h.z - cz), f = (h.x - R.x) * fx + (h.z - R.z) * fz;
      if (h.car) { if (!h.on || c > 262 || menu) h.leave(tr); continue; } if (!h.on || c > 212 || menu) { h.wait = 0; continue; } if (first || d > 88 || f < -6 && d > 12 || (h.wait += .24) > 1.6) { h.wait = 0; h.enter(tr); }
    } this.close = near;
  }
  step(dt, R, game) { void R; void dt; this.co.step(); if (!this.pend.length) return; for (const [k, h, q] of this.pend.splice(0)) { if (k === 'klakson') { if (h.car) game.traffic.events.push({ type: 'honk', v: h.car, k: 1, me: 0 }); } else this.hear('sapa', h, q); } }

  // ---- the board and the last resting places, over the ordinary web
  async board(now) {
    if (!this.can || this.bT && !now && performance.now() - this.bT < 20000) return; this.bT = performance.now(); try { const r = await fetch('/papan', { signal: AbortSignal.timeout?.(6000) }); if (!r.ok) return; const d = await r.json(); this.id8 ??= await this.short(); const rows = L => (L || []).filter(q => q[0] !== this.id8).map(q => ({ n: String(q[1]), c: +q[2] || 0, o: +q[3] || 0 })); this.mates.extra = { hari: rows(d.hari), semua: rows(d.semua) }; this.graves = (d.nisan || []).map(q => ({ n: String(q[0]), c: +q[1] || 0, b: q[2], w: q[3], x: +q[4], z: +q[5], t: q[6] / 1000 })); this.hear('papan', null, d); } catch { }
  }
  async short() { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.tok)); return [...new Uint8Array(h)].slice(0, 4).map(b => b.toString(16).padStart(2, '0')).join(''); }
}
