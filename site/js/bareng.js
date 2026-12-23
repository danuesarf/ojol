// One traffic for everybody who rides close together. Every car is driven by one phone, that of the rider nearest to it, and shown by the others: they are told what it
// is up to and carry it on along its road from there. It changes hands as people pass each other, and nobody sees that. With nobody near nothing is sent at all.
import { clock } from './clock.js';
import { CAR, G, packCar, unpackCar } from './wire.js';
import { KINDS } from './traffic.js';
import { clamp, damp } from './gfx.js';

const NAMES = Object.keys(KINDS), NO = new Map(NAMES.map((k, i) => [k, i])), BOT = 0x8000, GONE = 63, ASK = 62, STEP = 61; // numbers from BOT up are the town's own riders (mates.js), the others say whose phone thought of them first
const MEET = 640, SHOW = 300, HIDE = 340, MOST = 140, HP = Math.PI / 2; // metres: so near and two riders share the traffic, so far round somebody else he is told of it / most of them in one message
const _p = {}, _o = {}, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Where it has got to since that was said: pull and brake last a second, then it keeps its speed. Through the junction, too, if it said which way
function carry(S, now, o) {
  const T = clamp(now - S.t, 0, 3.5); let l = S.l, D, v; o.y = S.y;
  if (S.f & G.lepas) { const go = (x, a) => { const t = Math.min(T, Math.abs(x) / a); return x * t - Math.sign(x) * a * t * t / 2; }; D = go(S.back ? -S.v : S.v, 6.2); o.d = S.d + go(S.D, 5.4); o.y = S.y + go(S.a, 1.9); v = Math.max(0, S.v - 6.2 * T); }
  else {
    const T1 = Math.min(T, 1.1), top = Math.max(S.v, S.v || S.f & G.diam ? S.c : 8); v = S.v + S.a * T1; if (S.a < 0 && v <= 0) { D = S.v * S.v / (-2 * S.a); v = 0; } else if (v > top) { const t = Math.max(0, (top - S.v) / S.a); v = top; D = S.v * t + .5 * S.a * t * t + top * (T1 - t); } else D = S.v * T1 + .5 * S.a * T1 * T1; D += v * (T - T1); if (S.back) D = -D; const g = S.D - S.d; o.d = S.d + Math.sign(g) * Math.min(Math.abs(g) * (1 - Math.exp(-Math.min(1.1, S.v * .35) * T)), 1.1 * T);
  }
  let s = S.s + D; if (!l.arc && S.nx && s > S.nx.at) { s -= S.nx.at; l = S.nx.arc; } if (l.arc && s > l.len) { s = l.next + s - l.len; l = l.to; } o.l = l; o.s = clamp(s, 0, l.len); o.v = v; return o;
}

// somebody else's car, as it is shown here
class Tamu {
  constructor(co, id) { this.co = co; this.id = id; this.S = null; this.v = null; this.e = null; this.o = -1; this.got = 0; this.t0 = 0; }
  spot(now, o = _p) { const p = carry(this.S, now, o), q = p.l.at(p.s, _o); p.x = q.x + Math.cos(q.th) * p.d; p.z = q.z + Math.sin(q.th) * p.d; p.y0 = q.y; return p; }
  hear(S, who, now) { this.S = S; if (this.o !== who) { this.o = who; this.got = now; } const v = this.v; if (!v) return; const p = this.spot(now), x = v.x - p.x, z = v.z - p.z; this.e = x * x + z * z < 600 ? { x, z, t: now } : null; }
  // called by the traffic, every picture, in place of a driver
  step(v, dt) {
    const S = this.S, now = clock.now(), p = carry(S, now, _p), tr = this.co.tr, off = S.f & G.lepas; v.line = p.l; v.s = p.s; v.d = p.d; v.dir = S.back && !off ? -1 : 1; v.wrong = v.dir < 0 ? 1 : 0; tr.pose(v); const e = this.e; if (e) { const k = Math.exp((e.t - now) * 3.5); if (k < .01) this.e = null; else { v.x += e.x * k; v.z += e.z * k; } }
    v.v = p.v; v.spin += p.v * dt; v.dv = off ? 0 : clamp((S.D - p.d) * 1.1, -1.5, 1.5) * Math.min(1, p.v / 3); v.dT = S.D; v.acc = damp(v.acc, now - S.t < 1.2 && p.v > .1 ? off ? -3 : S.a : 0, 6, dt); v.yaw = off ? p.y : damp(v.yaw, S.y, 5, dt); v.brake = S.f & G.rem ? 1 : 0; v.sig = S.f & G.kiri ? -1 : S.f & G.kanan ? 1 : 0; v.hz = S.f & G.hazard ? 1 : 0; v.lane = S.ln; v.lag = 0;
    v.next = p.l === S.l && !p.l.arc ? S.nx : null; v.stay = S.f & G.diam ? Math.max(1, S.c) : 0; v.jam = !S.v && !(S.f & G.diam) ? S.c : 0; v.loose = off ? v.loose || { s: 0, d: 0, w: 0, t: 9 } : null; v.lean = v.c === 'moto' || v.c === 'bike' ? damp(v.lean, Math.atan(p.v * p.v * (v.k || 0) / 9.8) + v.dv * .13, 5, dt) : 0; if (v.c === 'moto' && S.f & G.kosong && v.who) v.who = '';
  }
}

export class Bareng {
  constructor(net, game) { this.net = net; this.g = game; this.tr = game.traffic; this.c = game.city; this.tr.co = this; this.R = new Map(); this.own = new Map(); this.P = []; this.A = 0; this.hold = 0; this.tt = 0; this.last = 0; this.n = Math.floor(Math.random() * 512); this.no = new Map(this.c.lines.map((l, i) => [l, i])); this.pend = []; this.kerb = []; this.off = true; }

  // ---- roads and the ways out of them, by number: 1 and up at the end, 40 and up through the median, 80 and up into a side street, 99 back where it came from
  ways(l) {
    if (l.wy) return l.wy; const W = this.c, T = l.wy = [], x = W.exits(l); (x || []).forEach((e, i) => { T[1 + i] = { arc: W.arc(l, e.line, e.at !== undefined ? { at: e.at } : undefined), at: l.b, turn: e.turn }; }); l.turns.forEach((u, i) => { if (l.back) T[40 + i] = { arc: W.arc(l, l.back, u), at: u.at, u }; }); l.side.forEach((t, i) => { T[80 + i] = { arc: W.arc(l, t.into, t), at: t.at, turn: t.turn, sd: 1 }; }); if (!x && l.back) T[99] = { arc: W.arc(l, l.back), at: l.b };
    T.forEach((n, w) => { n.arc.w_ ??= w; }); return T;
  }
  read(b, at, t) { const S = unpackCar(b, at), l = this.c.lines[S.l]; if (S.k >= STEP) return S; if (!l || !NAMES[S.k]) return null; const n = S.w ? this.ways(l)[S.w] : null; if (S.arc && !n) return null; S.t = t; S.l = S.arc ? n.arc : l; S.nx = S.arc ? null : n; return S; }
  // what is said about one of mine
  tell(v, now) {
    const l = v.line, a = l.arc ? l.from : l, q = v.loose, T = l.arc ? (this.ways(a), l.w_) : v.next ? (this.ways(a), v.next.arc.w_) : 0, k = this.net.k, still = v.stay > 0, vv = q ? Math.abs(q.s) : v.wrong ? v.v : Math.max(0, v.v);
    const f = (v.brake ? G.rem : 0) | (v.sig < 0 ? G.kiri : v.sig > 0 ? G.kanan : 0) | (v.hz ? G.hazard : 0) | (still && !q ? G.diam : 0) | (q ? G.lepas : 0) | (v.c === 'moto' && !v.who ? G.kosong : 0) | (v.free_ ? G.bebas : 0);
    return { i: v.nid, k: NO.get(v.kind), u: v.dna, f, e: v.ep || 0, ln: v.lane || 0, arc: l.arc ? 1 : 0, back: q ? (q.s < 0 ? 1 : 0) : v.wrong ? 1 : 0, l: this.no.get(a) ?? 0, toot: v.toot ? 1 : 0, w: T || 0, s: v.s, d: v.d, D: q ? q.d : v.dT ?? v.d, v: vv * k, a: q ? q.w : clamp(v.acc, -8, 4) * k * k, y: v.yaw || 0, c: still ? Math.min(31, v.stay) : vv ? Math.max(vv, v.v0 || 0) : Math.min(31, v.jam || 0) };
  }

  // ---- who is about
  tick(dt, away) {
    if ((this.tt += dt) < .2) return; this.tt = 0; const now = clock.now(), R = this.g.rider, H = this.net.H, P = this.P; P.length = 0; if (away) { if (!this.off) this.leave(); return; } if (this.off) { this.off = false; this.A = now; this.beg = true; for (const h of H.values()) h.met = 0; }
    for (const h of H.values()) { if (!h.on || !h.S) { h.met = 0; continue; } const d = h.dd = far(h, R); if (d > (h.met ? MEET + 60 : MEET)) { h.met = 0; continue; } P.push(h); if (!h.met) { h.met = 1; this.meet(h, d, now); } }
    if (!this.R.size) return; const cx = R.x + Math.sin(R.hd) * 110, cz = R.z - Math.cos(R.hd) * 110, live = new Set(this.tr.list);
    for (const [id, q] of this.R) {
      if (q.v && !live.has(q.v)) q.v = null; const p = q.v || q.spot(now), h = H.get(q.o), age = now - q.S.t, dm = Math.hypot(p.x - R.x, p.z - R.z), dc = Math.hypot(p.x - cx, p.z - cz), lost = !h || !h.on || !!(q.S.f & G.bebas) || age > 4, near = Math.min(dc, dm + 15); if (age > 9 || lost && near > 300) { this.drop(q); continue; }
      if (q.v) { if (near > 300) this.hide(q); } else if (near < 282) this.show(q, now); const v = q.v; if (!v) continue; if (now - q.t0 < 3) this.clash(q, h, dm); const dO = lost ? 1e9 : far(p, h); // the nearest has it, give or take, so that nobody's own surroundings hang on somebody else's line
      if ((lost || now - q.got > 1 && (dm < 30 ? dm + 5 < dO : dm + 35 < dO)) && !P.some(o => o !== h && far(o, p) < dm)) this.take(v);
    }
  }
  // Somebody comes into range. If he was here before me, his traffic counts and mine makes way; if we ride up to each other, each clears the other's end
  meet(h, d, now) { this.full = true; const R = this.g.rider, late = d < 520 && (h.t0 || 0) <= this.A; if (late) this.hold = now + 1.6; else if (d < 520) return; this.tr.list = this.tr.list.filter(v => { if (this.not(v) || v.rem || v.loose) return true; const a = far(v, h), b = far(v, R); return late ? a > HIDE : !(a < b - 20 && b > 150); }); }
  not(v) { return v.toll || v.ext || v.fix; }
  // two in the same spot, mine and his: the one further from its own rider goes
  clash(q, h, dm) { const v = q.v, R = this.g.rider, L = this.tr.list; if (!h) return; for (let i = L.length - 1; i >= 0; i--) { const u = L[i]; if (u === v || u.rem || this.not(u) || u.loose || u.line !== v.line || Math.abs(u.s - v.s) > (u.len + v.len) / 2 - .2 || Math.abs(u.d - v.d) > (u.wid + v.wid) / 2 - .1) continue; const a = far(u, R), b = far(v, h); if (a > b + .5 || Math.abs(a - b) <= .5 && this.net.i > q.o) L.splice(i, 1); } void dm; }

  // ---- shown here, taken over, given away
  show(q, now) {
    const S = q.S, p = q.spot(now, {}), b = q.id >= BOT ? this.net.mates.B[q.id - BOT] : null, v = this.tr.add(p.l, p.s, { kind: NAMES[S.k], look: S.u, d: p.d, v: p.v, dir: S.back && !(S.f & G.lepas) ? -1 : 1 }); v.rem = q; v.nid = q.id; q.v = v; q.e = null; q.t0 = now; if (b) { if (b.car && b.car !== v) { const i = this.tr.list.indexOf(b.car); if (i >= 0) this.tr.list.splice(i, 1); } v.mate = b; b.car = v; this.net.mates.dress(b); } q.step(v, 0); v.yaw = S.y;
  }
  hide(q) { const v = q.v; q.v = null; if (!v) return; const i = this.tr.list.indexOf(v); if (i >= 0) this.tr.list.splice(i, 1); if (v.mate?.car === v) v.mate.car = null; }
  drop(q) { this.hide(q); this.R.delete(q.id); }
  // from now on it is driven here, starting from what is seen of it here
  take(v) {
    const q = v.rem, S = q?.S, now = clock.now(); if (!q) return v; const o = v.line.at(v.s, _o), sn = Math.sin(o.th), cs = Math.cos(o.th), ex = v.x - o.x - cs * v.d, ez = v.z - o.z - sn * v.d; v.s = clamp(v.s + ex * sn - ez * cs, 0, v.line.len); v.d += ex * cs + ez * sn; v.rem = null; v.ep = S.e + 1 & 15; v.out_ = null; v.free_ = 0; this.R.delete(q.id); this.own.set(v.nid, v);
    v.lane = Math.min(S.ln, this.tr.lanes(v.line.arc ? v.line.to : v.line) - 1); v.mt = this.tr.t + 4; v.out = 0; v.rv = 0; v.by = null; v.wait = 0; v.lag = 0; v.ev = 0; v.jam = 0; v.so ??= -1; if (S.f & G.lepas) { const t = now - S.t, k = x => Math.sign(x) * Math.max(0, Math.abs(x) - 6 * t); v.loose = { s: k(S.back ? -S.v : S.v), d: k(S.D), w: k(S.a), t: 2 }; v.stay = 1e9; } else { v.loose = null; if (v.mate) { v.mate.there = v.stay > 0 ? 1 : 0; if (v.stay > 0) v.stay = this.net.mates.rest(v); else v.next = null; } } return v;
  }
  cede(v, S, who, now) { const q = new Tamu(this, v.nid); this.own.delete(v.nid); v.rem = q; q.v = v; this.R.set(q.id, q); q.hear(S, who, now); }

  // ---- what the others say
  hear(b) {
    const who = b[1], now = clock.now(), h = this.net.H.get(who); if (!h || this.off) return; const ms = Math.round(now * 1000), d = ((b[2] | b[3] << 8) - ms % 65536 + 98304) % 65536 - 32768, t = (ms + d) / 1000; if (h.met) this.hold = 0;
    for (let a = 4; a + CAR <= b.length; a += CAR) {
      const S = this.read(b, a, t); if (!S) continue; let q = this.R.get(S.i); if (S.k === GONE) { if (q && q.o === who) this.drop(q); continue; } if (S.k === ASK) { this.full = true; continue; } if (S.k === STEP) { this.g.folk?.heard(S.i, S.u, S.e, S.s - 100, t); continue; } const mine = this.own.get(S.i), newer = e => { const k = S.e - e & 15; return k ? k < 8 : 0; };
      if (mine && this.tr.list.includes(mine)) { if (newer(mine.ep || 0) || S.e === (mine.ep || 0) && who < this.net.i) this.cede(mine, S, who, now); continue; }
      if (q && q.o !== who && !newer(q.S.e) && !(S.e === q.S.e && who < q.o) && now - q.S.t < 4 && this.net.H.get(q.o)?.on) continue; if (!q) this.R.set(S.i, q = new Tamu(this, S.i)); q.hear(S, who, now); if (S.toot && q.v) this.pend.push(q.v);
    }
  }
  // horns that were sounded on another phone
  step() { if (this.P.length) for (const q of this.g.folk?.news || []) this.kerb.push(q); for (const v of this.pend.splice(0)) if (v.rem) this.tr.events.push({ type: 'honk', v, k: 1, me: 0 }); if (this.P.length) for (const e of this.tr.events) if (e.type === 'honk' && !e.v.rem && !e.v.ext) e.v.toot = 1; }

  // ---- what goes out: only cars somebody else can see, and of those only the ones that did something nobody would have guessed. D: metres to the nearest of them
  load(now, D, all) {
    if ((this.full || this.beg) && this.P.length) { all = true; this.full = false; } const P = this.P, beg = this.beg ? 1 : 0; if (this.kerb.length > 12) this.kerb.length = 0; if (!P.length || !all && now - this.last < (D < 120 ? .24 : D < 300 ? .36 : .6)) return null; const L = [], live = new Set(), own = this.own; let q;
    for (const v of this.tr.list) {
      if (this.not(v) || v.rem) continue; let dm = 1e9; for (const h of P) dm = Math.min(dm, far(h, v)); const had = v.nid !== undefined && own.get(v.nid) === v; if (dm > (had ? HIDE : SHOW)) continue; if (!had) { if (v.nid === undefined || own.has(v.nid) || this.R.has(v.nid)) v.nid = v.mate ? BOT + v.mate.i : this.fresh(); if (own.has(v.nid)) continue; own.set(v.nid, v); v.ep ??= 0; v.out_ = null; } live.add(v); if (this.no.get(v.line.arc ? v.line.from : v.line) === undefined) continue;
      q = this.tell(v, now); const m = v.out_; if (!all && m && !q.toot && m.f === q.f && now - m.t < 1.7) { const p = carry(m, now, _p), o = p.l.at(p.s, _o); if (Math.hypot(o.x + Math.cos(o.th) * p.d - v.x, o.z + Math.sin(o.th) * p.d - v.z) < clamp(dm * .005, .14, 1.4) && Math.abs(p.y - (v.yaw || 0)) < .12) continue; } L.push([dm, q, v]);
    }
    const gone = []; for (const [id, v] of own) if (!live.has(v)) { own.delete(id); gone.push(id); } const kerb = this.kerb.splice(0); if (!L.length && !gone.length && !beg && !kerb.length) return null; this.beg = false; if (L.length > MOST) L.sort((a, b) => a[0] - b[0]).length = MOST; this.last = now;
    const b = new Uint8Array((L.length + gone.length + beg + kerb.length) * CAR); let at = 0; if (beg) { b[2] = ASK; at = CAR; } /* new here: whoever drives something may tell him all of it */ for (const [, q, v] of L) { packCar(q, b, at); v.toot = 0; const S = this.read(b, at, now); if (S) v.out_ = S; at += CAR; } for (const id of gone) { b[at] = id & 255; b[at + 1] = id >> 8; b[at + 2] = GONE; at += CAR; } for (const q of kerb) { packCar({ i: q.c, k: STEP, u: q.k & 0x3fff, f: 0, e: q.i, ln: 0, l: 0, w: 0, s: q.u + 100, d: 0, D: 0, v: 0, a: 0, y: 0, c: 0 }, b, at); at += CAR; } /* somebody steps off the kerb */ this.cars = (this.cars || 0) + L.length; return b;
  }
  fresh() { for (let k = 0; k < 512; k++) { this.n = this.n + 1 & 511; const id = (this.net.i & 63) << 9 | this.n; if (!this.own.has(id) && !this.R.has(id)) return id; } return (this.net.i & 63) << 9; }
  // he stops for a while, or starts somewhere else: whoever is near may have what he drove
  leave(last) { this.off = true; if (this.P.length === 0) for (const h of this.net.H.values()) if (h.met) this.P.push(h); if (this.P.length && this.net.on) { for (const v of this.tr.list) v.free_ = 1; const b = this.load(clock.now(), 0, true); if (b) this.net.move(b, last); for (const v of this.tr.list) v.free_ = 0; } this.P.length = 0; this.own.clear(); this.R.clear(); for (const v of this.tr.list) if (v.rem) v.rem = null; }
  // the clock was put right by so many seconds: what was noted down by the old one moves along
  shift(d) { this.A += d; this.hold += d; this.last += d; for (const q of this.R.values()) { q.got += d; q.t0 += d; if (q.e) q.e.t += d; } for (const v of this.tr.list) { if (v.out_) v.out_.t += d; if (v.fT) v.fT += d; } }
  // the line is gone, or new: what others drove is driven here from now on
  lone() { this.P.length = 0; this.own.clear(); this.hold = 0; for (const v of this.tr.list) if (v.rem) this.take(v); this.own.clear(); this.R.clear(); this.A = clock.now(); this.beg = true; for (const v of this.tr.list) { v.nid = undefined; v.out_ = null; v.free_ = 0; } }
  // put down somewhere else in town (traffic.js), with a clean sheet
  reset() { if (!this.off) this.leave(this.g.mode === 'menu'); this.pend.length = 0; for (const v of this.tr.list) if (v.mate) v.mate.car = null; this.tt = 9; if (this.net.on && this.g.mode !== 'menu') this.tick(0, false); }

  // ---- questions the traffic asks
  // may another car appear there? Not where one of the others would see it happen, nor where it is up to him to fill the road
  may(x, z) { const P = this.P; if (!P.length) return true; const R = this.g.rider, now = clock.now(), dm = Math.hypot(x - R.x, z - R.z); for (const h of P) { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), fx = Math.sin(h.th), fz = -Math.cos(h.th); if (d < HIDE && this.hold > now || (dx * fx + dz * fz < 4 ? d < 95 : d < 175) || d < dm && Math.hypot(dx - fx * 110, dz - fz * 110) < 225) return false; } return true; }
  // out of my sight, but somebody else may still be looking at it: he can have it
  keep(v) { if (!this.P.some(h => far(h, v) < 320)) return false; const now = clock.now(); if (!v.free_) { v.free_ = 1; v.fT = now; } return now - v.fT < 8; }
  // is number i of the town's own riders already driven by somebody else?
  has(i) { const q = this.R.get(BOT + i); return !!q && clock.now() - q.S.t < 5 || this.hold > clock.now(); }
  // whoever is this close is mine now: he is about to run into it, or needs the room
  near(x, z, r) { for (const v of this.tr.list) if (v.rem && Math.hypot(v.x - x, v.z - z) < r) this.take(v); }
}
void HP;
