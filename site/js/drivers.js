// What the others make of the rider when he is in their way: standing in the middle of the road, walking backwards, coming at them on the wrong side, or running the red.
import { clamp, damp } from './gfx.js';

const _o = {}, _p = {};
const DASH = ['mpvKeluarga', 'mpvBesar', 'suvBesar', 'suvKota', 'hatch', 'sedan', 'doubleCabin', 'maticSport', 'sport', 'maxi', 'engkel', 'boxTruck'];

const arah = me => me.jalan ?? me.hd; // which way he goes: on foot that is not where he looks
export const Drivers = {
  // who is near him, and how long he has been standing, or walking back, where he could have ridden on
  watch(dt, me) {
    const N = this.close ??= [], C = this.g.cam; N.length = 0; this.sight = Math.atan(Math.tan(C.fov * Math.PI / 360) * C.aspect) + .14; for (const v of this.list) if (v.far < 75 && !v.toll && !v.off_) N.push(v);
    let room = 99; if (me.line) { const q = this.mq ??= { len: 1.9, wid: .7, me: 1, next: null }; q.v = Math.max(0, me.v); q.d = me.d; room = this.stopAt(q, me.line, me.ls, me.line.b - me.ls); for (const u of N) if (u.f > 0 && u.f < 12 && u.v < 1.5 && Math.abs(u.g) < u.wid / 2 + .5 && Math.cos(u.th - me.hd) > .3 && !(u.stay > 0)) room = Math.min(room, u.f - u.len / 2 - 1); }
    const back = me.v < -.05, held = !back && room < 11 || me.crash || this.crash?.on; this.idle = held ? 0 : back ? (this.idle || 0) + dt * 3 : me.v < 1 ? (this.idle || 0) + dt : me.v > 3 ? 0 : Math.max(0, (this.idle || 0) - dt * 2);
    this.crawl = !held && !back && me.v < 5 && room > 22 ? (this.crawl || 0) + dt : Math.max(0, (this.crawl || 0) - dt * 3); // or how long he has been dawdling along with a free road ahead of him
    this.curb = me.line && me.d < -me.line._look.hw + (me.halt !== undefined ? 3.2 : 1.9); // at the kerb he bothers nobody much
    // anybody out over the middle line of a two-way road is in the way of those coming towards him
    const Q = this.over ??= []; Q.length = 0; for (const v of N) { const l = v.line; if (l.arc || !l.back || l._look.dual > .5 || l._look.uni || v.d + v.wid / 2 < .15) continue; Q.push({ v, line: l.back, s: l.back.len - v.s, d: 2 * l.edge.off - v.d }); }
  },

  // is there something here that is not going to move, and that he would rather go round? The rider, or somebody who is stuck behind him
  stuck(v, lead, gap, me) { if (!lead) return false; if (lead === me) return this.idle > .5 || this.crawl > 3 && gap < 16 || me.jalan === undefined && me.v > .5 && Math.cos(me.hd - v.th) < -.35; return lead.jam > 2 && gap < 10; },

  // round it: on the right if there is room, that is the side one overtakes on here, else on the left. Too close to swing out? Then he backs up a little first
  round(v, o, me, dt) {
    let q = v.by; if (!q) q = v.by = { o, t: 0, n: 0, sg: 0, d: v.d, cap: 0, y: 0 }; else if (o && o !== q.o && (!q.sg || q.y < .06)) { q.o = o; q.sg = q.n = q.t = q.said = 0; } o = q.o; const his = o === me, sn = Math.sin(v.th), cs = Math.cos(v.th), dx = o.x - v.x, dz = o.z - v.z, f = dx * sn - dz * cs, g = dx * cs + dz * sn, dh = (his ? arah(me) : o.th + o.yaw) - v.th, c = Math.cos(dh), z = Math.abs(Math.sin(dh)), ol = his ? .95 : (Math.abs(c) * o.len + z * o.wid) / 2, ow = his ? .40 + .60 * z : (Math.abs(c) * o.wid + z * o.len) / 2, vo = o.v * c, hw = v.wid / 2, head = c < -.35 && o.v > .5;
    q.t += dt; if (f < -(v.len / 2 + ol + .5) || f > 45 || q.t > 30 || (his ? this.idle <= 0 && !(this.crawl > 1) && !head && me.v > 1.6 : !(o.jam > 0) && o.v > 1.6) || Math.abs(g) > 9) { v.by = null; return null; }
    const ln = v.line, L = (ln.arc ? ln.to : ln)._look, ex = ln.arc ? 2 : 0, two = L.dual < .5 && !L.uni, need = hw + ow + (v.c === 'moto' ? .16 : v.c === 'car' ? .32 : .40), dm = v.d + g, hi = L.hw - hw - .16 + ex, lo = -L.hw + hw + .16 - ex;
    if ((q.n -= dt) < 0) { q.n = .3; let bk = 1e9, sg = 0; for (const s of [1, -1]) { const d = dm + s * need; if (d > hi || d < lo || !this.open(v, o, me, d - v.d, f + 2, Math.min(1, q.t / (v.c === 'moto' ? 3 : 6)))) continue; const k = Math.abs(d - v.d) + (s > 0 || head ? 0 : 1.7) + (two && s > 0 ? .4 : 0) - (s === q.sg ? .9 : 0); if (k < bk) { bk = k; sg = s; } } q.sg = sg; }
    if (!q.sg) return q; q.d = dm + q.sg * need; const y = q.y = need + q.sg * g, cl = f - v.len / 2 - ol - .3; // y: how far over he still has to get, cl: metres left to do it in
    q.cap = y > .05 ? clamp(cl * .95 / y + vo, 0, 3.2 + Math.max(0, vo) + Math.max(0, cl) * .32) : Math.max(3.4 + 2.4 * v.seed, vo + 2.6); if (y > .4 && cl < y * .75 && v.v < .5 && !head && !(v.rv > 0) && !(v.rvT > this.t) && !ln.arc) { v.rv = clamp(y * .85 - cl + .5, .6, 2.4); v.rvT = this.t + 3.5; v.ask = this.t + 3; } return q;
  },
  // nobody in the strip beside him that he is about to take, nor coming up in it: gt metres to the right of where he is, up to so far ahead. bold: 0 patient, 1 pushes in
  open(v, o, me, gt, far, bold) {
    const sn = Math.sin(v.th), cs = Math.cos(v.th), hw = v.wid / 2, a = Math.min(0, gt) - hw - .2, b = Math.max(0, gt) + hw + .2;
    const free = (x, z, th, len, wid, sp) => { const dx = x - v.x, dz = z - v.z, f = dx * sn - dz * cs, g = dx * cs + dz * sn; if (f < -45 || f > 65) return true; const c = Math.cos(th - v.th), k = Math.abs(Math.sin(th - v.th)), w = (wid * Math.abs(c) + len * k) / 2, l = (len * Math.abs(c) + wid * k) / 2 + v.len / 2; if (g + w < a || g - w > b) return true; const u = sp * c; if (f >= 0) return u < -.3 ? f - l > far * (1 - .5 * bold) + 1.5 - u * (2.6 - 1.7 * bold) : f - l > (u > 1.5 ? .8 : far + 1); if (Math.abs(g) < hw + w - .25) return true; return -f - l > .7 + Math.max(0, u - v.v) * (1.7 - 1.2 * bold); };
    for (const u of this.close) if (u !== v && u !== o && !free(u.x, u.z, u.th, u.len, u.wid, u.v)) { if (this.why) v.blk = u; return false; } return o === me || me.tepi || free(me.x, me.z, arah(me), 1.9, .8, me.v);
  },
  // a step back to get room, as long as nobody is right behind
  reverse(v, b, dt, dt0) { v.rv -= dt; const u = v.ix ? b[v.ix - 1] : null, room = u && Math.abs(u.d - v.d) < (u.wid + v.wid) / 2 + .1 ? v.s - u.s - (u.len + v.len) / 2 : 9; v.bv = damp(v.bv || 0, room > .5 && v.rv > .2 && v.s > v.line.a + 8 ? -1.15 : 0, 5, dt); if (room < .5) v.rv = 0; v.s += v.bv * dt0; v.spin += v.bv * dt0; v.v = 0; v.dv = 0; v.acc = damp(v.acc, 0, 6, dt); v.brake = 0; v.hz = 0; v.sig = v.by?.sg || 0; v.yaw = damp(v.yaw, 0, 3, dt); if (v.rv <= 0) v.bv = 0; this.pose(v); },

  // horn and voice. Somebody who is kept waiting leans on the horn; whoever squeezes past says what he thinks
  scold(v, q, me) {
    const his = q.o === me, T = this.t; if (!his && this.r() > .02) return; const soft = this.curb && me.v > -.05; if (!(v.hT > T) && !(this.hornT > T) && (!q.sg || !q.hk) && !soft) { q.hk = 1; this.hornT = T + this.F(.7, 2.4); v.hT = T + this.F(2.2, 5.5); this.events.push({ type: 'honk', v, k: q.sg && this.r() < .5 ? 1 : 2, me: 1 }); }
    if (!his || soft || q.said || this.yT > T || v.far > 9 || v.c === 'bike') return; const head = me.jalan === undefined && Math.cos(me.hd - v.th) < -.35 && me.v > .5; if (!head && this.idle < 1.6 && !(this.crawl > 3)) return; q.said = 1; this.yT = T + this.F(3.5, 7); this.events.push({ type: 'yell', v, why: me.jalan !== undefined ? 'diam' : Math.cos(me.hd - v.th) < -.35 ? 'lawan' : me.v < -.05 ? 'mundur' : me.v > 1.2 ? 'pelan' : 'diam' });
  },

  // ---- running the red. Whoever has the green does not lift for him, and one of them comes through flat out
  dash(dt, me) {
    this.ranT = Math.max(0, (this.ranT || 0) - dt); if (this.rush_ && !this.rush_.rush) this.rush_ = null; const l = me.line || me.ran?.l, S = this.w.sig; if (me.crash || this.crash?.on || this.rush_ || !l || me.wrong || me.v < 3.5 || !me.free) return;
    const a = S.by.get(l); if (!a || a.k.free) return; const D = me.line ? l.stop - me.ls : -8; if (D > 26) return; const st = S.state(l); if (st.c === 'g' || st.c === 'y' && D < me.v * st.left || st.c === 'r' && st.left < 1.2 + Math.max(0, D) / me.v) return;
    if (D > .5 && (me.v * me.v / (2 * D) < 3 || me.brk > .5 && me.v * me.v / (2 * D) < 8.5)) return; if (this.w.guide && me.nextTurn?.turn < -.5 || me.psi < -.30 || (me.yr || 0) < -.5 || me.line && me.d < -l._look.hw + 2.6 && me.v < 7) return; // he can still stop, or is only turning left, which is allowed
    if (D < 1) { this.ranT = 3.6; this.ranL = l; } if (this.dashT > this.t) return; this.dashT = this.t + (D < 1 ? 5 : .25); if (this.launch(me, a.k, l)) { this.dashT = this.t + 7; this.ranT = 5; this.ranL = l; }
  },
  // where he will be over the next forty metres if he carries on like this
  foresee(me) { const P = this.fore ??= []; P.length = 0; let x = me.x, z = me.z, h = me.hd, k = clamp((me.yr || 0) / Math.max(3, me.v), -.12, .12); for (let r = 0; r <= 46; r += 2) { P.push([x, z, r]); x += Math.sin(h) * 2; z -= Math.cos(h) * 2; h += k * 2; k *= .86; } return P; },
  // the first place where a way through the junction, d to the right of its middle, crosses his: [metres along it, metres he has to go, x, z]
  meet(P, arc, d) {
    let a = null; for (let s = 0; s <= arc.len; s += 1.5) { arc.at(s, _o); const x = _o.x + Math.cos(_o.th) * d, z = _o.z + Math.sin(_o.th) * d; if (a) { const ex = x - a[0], ez = z - a[1]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], fx = q[0] - p[0], fz = q[1] - p[1], den = fx * ez - fz * ex; if (Math.abs(den) < 1e-6) continue; const u = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, w = ((a[0] - p[0]) * fz - (a[1] - p[1]) * fx) / den; if (u >= 0 && u <= 1 && w >= 0 && w <= 1) return [s - 1.5 + w * 1.5, p[2] + u * 2, p[0] + fx * u, p[1] + fz * u]; } } a = [x, z]; } return null;
  },
  launch(me, k, l) {
    const P = this.foresee(me), W = this.w, arms = k.q.filter(i => k.arms[i] !== l); let best = null;
    arms.forEach((i, rank) => { const A = k.arms[i], nl = this.lanes(A), q = this.on.get(A) || []; for (const e of W.exits(A) || []) { const arc = W.arc(A, e.line, e.at !== undefined ? { at: e.at } : undefined); for (let lane = 0; lane < nl; lane++) { const d = this.laneD({ c: 'car', lane, keep: 0, slide: 0, wid: 1.75 }, A), X = this.meet(P, arc, d); if (!X || X[1] < 9) continue; const T = X[1] / Math.max(5, me.v + .8);
        // somebody already on his way in with nothing in front of him, who only has to keep his foot down
        for (const v of q) { if (v.ext || v.rem || v.c === 'bike' || v.stay || v.out || v.wrong || v.by || v.pull !== undefined || Math.abs(v.d - d) > 1.3) continue; const need = (X[0] + A.b - v.s) / T; if (need < 8.5 || need > (Math.abs(e.turn) > .6 ? 11 : 19) || v.v < need * .35) continue; if (q.some(u => u.s > v.s && Math.abs(u.d - v.d) < (u.wid + v.wid) / 2 + .2)) continue; const c = rank * 2 + Math.abs(e.turn) * .8 + Math.abs(need - 14) * .15; if (!best || c < best.c) best = { c, v, A, e, arc, X, d, V: need }; }
        for (const V of Math.abs(e.turn) > .6 ? [10.5, 9] : [15, 17.5, 13]) { const s = A.b + X[0] - V * T; if (s > A.b - 8 || s < A.a + 6) continue; A.at(s, _p); const dx = _p.x + Math.cos(_p.th) * d - me.x, dz = _p.z + Math.sin(_p.th) * d - me.z, off = Math.abs(Math.atan2(dx * Math.cos(me.hd) + dz * Math.sin(me.hd), dx * Math.sin(me.hd) - dz * Math.cos(me.hd))), m = Math.hypot(dx, dz); if (off < (this.sight || .62) && m < 95) continue; if (q.some(u => Math.abs(u.d - d) < u.wid / 2 + 1.15 && u.s > s - 9)) continue; const c = .6 + rank * 2 + Math.abs(e.turn) * .8 + Math.abs(V - 15) * .1; if (!best || c < best.c) best = { c, s, lane, A, e, arc, X, d, V }; } } } });
    if (!best) return false; let v = best.v; if (!v) { v = this.add(best.A, best.s, { lane: best.lane, kind: this.pick(DASH), d: best.d, v: best.V }); v.slide = 0; } v.next = { arc: best.arc, at: best.A.b, turn: best.e.turn }; v.noU = 1; v.stay = 0; v.pull = undefined; v.dT = v.d; v.rush = { X: best.X, V: best.V, t: 0, d: v.d, top: Math.abs(best.e.turn) > .6 ? 11 : 19 }; this.rush_ = v; return true;
  },
  // comes through on the green with his foot down. Until the last second he and the rider are bound for the same spot; after that it is up to the rider
  rushing(v, me, dt) {
    const q = v.rush, l = v.line, u = l.arc ? v.s : v.s - (v.next?.at ?? l.b); q.t += dt; const arc = l.arc ? l : v.next?.arc; if (!q.said && q.hk && u > q.X[0] + 1.5 && !me.crash) { q.said = 1; this.events.push({ type: 'yell', v, why: 'merah' }); } if (!arc || q.t > 9 || u > q.X[0] + 7) { v.rush = null; return; }
    if (!q.lock) { if ((q.n = (q.n || 0) - dt) < 0) { q.n = .12; const X = this.meet(this.foresee(me), arc, q.d); if (X) { q.X = X; q.lost = 0; } else if ((q.lost = (q.lost || 0) + 1) > 4) { v.rush = null; return; } } const T = q.X[1] / Math.max(2.5, me.v), left = q.X[0] - u; q.V = clamp(left / Math.max(.3, T), 7.5, q.top); if (T < 1.05 || left < 13) q.lock = 1; q.X[1] = Math.max(0, q.X[1] - me.v * dt); }
    if (!q.hk && (q.X[0] - u) / Math.max(6, v.v) < 2.3) { q.hk = 1; this.events.push({ type: 'honk', v, k: 3, me: 1 }); }
    // he does not run into the back of his own kind
    let lim = 99; for (const o of this.close) { if (o === v) continue; const sn = Math.sin(v.th), cs = Math.cos(v.th), dx = o.x - v.x, dz = o.z - v.z, f = dx * sn - dz * cs, g = dx * cs + dz * sn, c = Math.cos(o.th - v.th), w = (o.wid * Math.abs(c) + o.len * Math.abs(Math.sin(o.th - v.th))) / 2; if (f > 0 && f < 30 && Math.abs(g) < w + v.wid / 2 + .1) lim = Math.min(lim, Math.max(0, o.v * c) + Math.sqrt(Math.max(0, 2 * 7 * (f - (o.len * Math.abs(c) + o.wid * Math.abs(Math.sin(o.th - v.th))) / 2 - v.len / 2 - 1)))); } if (lim < q.V - 5) { v.rush = null; return; }
    const w = Math.min(q.V, lim), a = clamp((w - v.v) * 3, -8, 5.5); v.v = Math.max(0, v.v + a * dt); v.acc = damp(v.acc, a, 8, dt); v.brake = 0; v.hz = 0; v.sig = 0; v.stay = 0; v.dv = 0; v.yaw = damp(v.yaw, 0, 6, dt); v.s += v.v * dt; v.spin += v.v * dt; v.lean = v.c === 'moto' ? damp(v.lean, Math.atan(v.v * v.v * (v.k || 0) / 9.8), 5, dt) : 0; v.lag = 0;
    if (!l.arc && v.s >= v.next.at) { v.s -= v.next.at; v.line = v.next.arc; v.next = null; v.ev = 0; } else if (l.arc && v.s >= l.len) { v.s = l.next + v.s - l.len; v.line = l.to; v.next = null; v.noU = 0; v.lane = Math.min(v.lane, this.lanes(l.to) - 1); v.fav = undefined; v.rush = null; } this.pose(v);
  },
};
