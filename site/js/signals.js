// Traffic lights. Every arm of a junction gets the green to itself, the way it is done here, with the seconds counted down. They run by the clock everybody shares,
// so all phones see the same colour. A rider who comes up to a red one asks for the green, and that too is told to everybody (online.js).
import { T, U, V3, L_WORLD, L_BACK } from './gfx.js';
import { Batch, VA } from './kit.js';
import { lanesOf } from './lane.js';
import { clock, dice } from './clock.js';

const YEL = 1.8, RED = 1, REST = YEL + RED, SERVE = 10, LONG = [0, 5, 6, 7, 7]; // yellow, everything red, the green somebody gets who asked for it, and the usual one by lanes: nobody likes to stand at a light in a game
export class Signals {
  constructor(gfx, city) {
    this.c = city; this.nodes = []; this.by = new Map(); this.heads = []; const o = {}; this.ask = (n, i) => this.call(n, i, clock.now()); // online.js puts itself in between
    for (const id in city.N) { const n = city.N[id]; if (n.ends.length < 3 || n.ring) continue; const arms = n.ends.map(q => q.into).filter(Boolean), no = this.nodes.length, G = arms.map(l => LONG[lanesOf(l._look)] || 6), k = { n, no, arms, free: !!n.free, hold: 0, x: n.x, z: n.z, q: arms.map((_, i) => i), cur: 0, G, C: G.reduce((a, g) => a + g + REST, 0), off: 0, O: [], P: {}, nx: arms.map(() => 0), met: null, at: 0 }; k.off = dice(no, 61) * k.C; this.nodes.push(k); arms.forEach((l, i) => { this.by.set(l, { k, i }); l.stop = l.b - (n.free ? 1.2 : 6.9); if (n.free) return; const e = l.edge; for (const [s, d, m] of [[l.b - 1.2, -e.hw - .9, 0]]) { l.at(s, o); this.heads.push({ k, i, x: o.x + Math.cos(o.th) * d, z: o.z + Math.sin(o.th) * d, r: Math.PI / 2 - o.th, m }); } }); }
    this.m4 = new T.Matrix4(); this.q = new T.Quaternion(); this.p = V3(); this.s = V3(1, 1, 1); this.up = V3(0, 1, 0); this.acc = 9; this.word = city.word;
  }

  // ---- by the clock
  // which arm it is the turn of at time t: i, green from a to b, and at e the next one takes over. The plan goes round and round; where somebody asked for the green (k.O) it gives way
  phase(k, t, o = {}) {
    let L = null, N = null; for (const q of k.O) { if (q.a <= t && t < q.b + REST) { o.i = q.i; o.a = q.a; o.b = q.b; o.e = q.b + REST; return o; } if (q.a <= t) L = q; else if (!N) N = q; }
    let s = t - ((t + k.off) % k.C + k.C) % k.C, j = 0; while (j < k.G.length - 1 && t >= s + k.G[j] + REST) s += k.G[j++] + REST; o.i = j; o.a = s; o.b = s + k.G[j]; o.e = o.b + REST;
    if (L && L.b + REST > o.a) { o.a = L.b + REST; if (o.b - o.a < 2.5) { o.i = -1; o.b = o.a; } } if (N) { if (N.p < o.b) o.b = Math.max(o.a, N.p); if (N.a < o.e) o.e = N.a; } return o;
  }
  // somebody who is really riding comes up to arm i of junction n: he is served next, after whoever asked before him. The same everywhere, because it depends on nothing but t
  call(n, i, t) {
    const k = this.nodes[n]; if (!k || k.free || !k.arms[i]) return; const O = k.O, now = t + .7; while (O.length && O[0].b + 60 < t) O.shift(); const L = O[O.length - 1];
    if (L && L.b + REST > now) { if (O.some(q => q.i === i && q.a > now)) return; /* he is on the list already */ if (L.i === i && now < L.b) { L.b = Math.max(L.b, Math.min(now + 8, L.a + 18)); return; } if (now < L.b) L.b = Math.min(L.b, Math.max(now, L.a + 6.5)); O.push({ i, p: L.b, a: L.b + REST, b: L.b + REST + SERVE }); return; }
    const c = this.phase(k, now), on = c.i >= 0 && now < c.b; if (c.i === i && on) { if (c.b - now < 7) O.push({ i, p: c.a, a: c.a, b: now + 8 }); return; }
    const p = on ? Math.min(c.b, Math.max(now, c.a + 3.5)) : c.b, a = on ? p + REST : c.e; let q = c, w = 1e9; for (let j = 0; j < 9; j++) { q = this.phase(k, q.e + 1e-3); if (q.i === i) { w = q.a; break; } } if (w - a > 2.5) O.push({ i, p, a, b: a + SERVE });
  }
  // colour for traffic arriving on a line, and seconds until it changes
  state(line) { const a = this.by.get(line); if (!a) return null; const { k, i } = a; if (k.free) return { c: k.cur < 0 || k.cur === i && !k.shut ? 'g' : 'r', left: 9, free: 1 }; const P = k.P, t = k.at; if (P.i === i) { if (t < P.b) return { c: 'g', left: P.b - t }; if (t < P.b + YEL) return { c: 'y', left: P.b + YEL - t }; } return { c: 'r', left: Math.max(0, k.nx[i] - t) }; }
  tick(k, t) {
    k.at = t; const P = this.phase(k, t, k.P), n = k.arms.length; k.nx.fill(-1); k.q.length = 0; if (P.i >= 0 && t < P.b + YEL) k.q.push(P.i); let e = P.e, left = n; for (let j = 0; j < 14 && left; j++) { const q = this.phase(k, e + 1e-3, this.o_ ??= {}); if (q.i >= 0 && k.nx[q.i] < 0) { k.nx[q.i] = q.a; left--; if (!k.q.includes(q.i)) k.q.push(q.i); } e = q.e; } if (left) for (let i = 0; i < n; i++) if (k.nx[i] < 0) k.nx[i] = t + k.C;
  }
  step(dt, me) {
    const t = clock.now(), l = me.line;
    for (const k of this.nodes) {
      if (k.free) { this.manners(k, dt, me); continue; }
      this.tick(k, t);
      // asked for in time to see it turn, not so early that nobody ever has to brake
      const near = l && l.node === k.n && this.by.has(l) ? l : null; if (!near) { k.met = null; continue; } const d = l.b - me.ls; if (d > 170 || d > 40 && d / Math.max(3, me.v) > 7.5) continue; const i = this.by.get(l).i; if (k.met !== near || t - k.mt > 13 && this.state(l).c === 'r' && this.state(l).left > 5) { k.met = near; k.mt = t; this.ask(k.no, i); }
    }
  }
  // a crossroads without lights: one arm at a time, first come first served, nobody hogs it
  manners(k, dt, me) {
    const on = this.tr?.on; if (!on) return; const n = k.arms.length, inside = Array(n).fill(0), want = Array(n).fill(0); k.hold += dt; for (const [l, q] of on) if (l.arc && q.length) { const i = k.arms.indexOf(l.from); if (i >= 0 && l.at0 === l.from.b) inside[i] += q.length; } k.arms.forEach((l, i) => { for (const v of on.get(l) || []) if (l.b - v.s < 34) want[i]++; if (me.line === l && l.b - me.ls < 45) want[i] += 2; });
    if (!me.line && me.seg && Math.hypot(me.x - k.x, me.z - k.z) < 30) { const S = this.c.path.seg, i = k.arms.indexOf(S[S.indexOf(me.seg) - 1]?.line); if (i >= 0) inside[i]++; } const busy = inside.reduce((a, b) => a + b, 0), others = want.some((w, i) => w && i !== k.cur); if (k.cur >= 0 && k.hold > 4.5 && others) k.shut = 1;
    if (!busy && (k.cur < 0 || k.shut || !want[k.cur])) { let j = -1; for (let q = 1; q <= n; q++) { const i = ((k.cur < 0 ? 0 : k.cur) + q) % n; if (want[i]) { j = i; break; } } k.cur = j; k.shut = 0; k.hold = 0; }
  }
  draw(me, dt) {
    if ((this.acc += dt) < .1) return; this.acc = 0; const S = this.c.sets_.apill, A = [0, 0, 0, 0], B = [0, 0, 0, 0], C = [1, 0, 0, 0], D = [-1, -1, -1, -1], dg = this.c.atlas.digits, fx = Math.sin(me.hd), fz = -Math.cos(me.hd); S.near.begin(); S.back.begin(); const L = this.heads.map(h => [Math.hypot(h.x - me.x, h.z - me.z), h]).filter(q => q[0] < 420).sort((a, b) => a[0] - b[0]);
    for (const [d, h] of L) { const { k, i } = h, line = k.arms[i], s = this.state(line), n = Math.min(59, Math.max(0, Math.ceil(s.left - .02))); A[0] = s.c === 'r' ? 1.5 : .035; A[1] = s.c === 'r' ? .03 : .006; A[2] = s.c === 'r' ? .015 : .005; B[0] = s.c === 'g' ? .03 : .004; B[1] = s.c === 'g' ? 1.15 : .03; B[2] = s.c === 'g' ? .42 : .014; B[3] = .3; C[2] = s.c === 'y' ? 1 : 0; D[0] = s.c === 'y' ? -1 : s.c === 'r' ? dg.r[n] : dg.g[n]; D[1] = this.word['BELOK KIRI LANGSUNG']; const f = (h.x - me.x) * fx + (h.z - me.z) * fz; this.m4.compose(this.p.set(h.x, .12, h.z), this.q.setFromAxisAngle(this.up, h.r), this.s); if (f > -14) S.near.push(this.m4.elements, A, B, C, D); if (f < 12 && d < 160) S.back.push(this.m4.elements, A, B, C, D); }
    S.near.mark(); S.near.end(); S.back.end();
  }
}
void Batch; void VA; void L_WORLD; void L_BACK; void U;
