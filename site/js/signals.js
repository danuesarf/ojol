// Traffic lights. Every arm of a junction gets the green to itself, the way it is done here, with the seconds counted down.
import { T, U, V3, L_WORLD, L_BACK } from './gfx.js';
import { Batch, VA } from './kit.js';
import { lanesOf } from './lane.js';

const YEL = 1.8, RED = 1, LONG = 10; // yellow, everything red, and the longest green anybody gets: nobody likes to stand at a light in a game
export class Signals {
  constructor(gfx, city) {
    this.c = city; this.nodes = []; this.by = new Map(); const g = city.sets_.apill; void g; this.heads = []; const o = {};
    for (const id in city.N) { const n = city.N[id]; if (n.ends.length < 3 || n.ring) continue; const arms = n.ends.map(q => q.into).filter(Boolean), k = { n, arms, free: !!n.free, hold: 0, x: n.x, z: n.z, q: arms.map((_, i) => i), cur: 0, t: 2 + Math.random() * 5, ph: 'g', G: arms.map(() => 6), met: null }; this.nodes.push(k); arms.forEach((l, i) => { this.by.set(l, { k, i }); l.stop = l.b - (n.free ? 1.2 : 6.9); if (n.free) return; const e = l.edge; for (const [s, d, m] of [[l.b - 1.2, -e.hw - .9, 0]]) { l.at(s, o); this.heads.push({ k, i, x: o.x + Math.cos(o.th) * d, z: o.z + Math.sin(o.th) * d, r: Math.PI / 2 - o.th, m }); } }); }
    // lights halfway along a road, only for people on foot
    this.mid = []; this.m4 = new T.Matrix4(); this.q = new T.Quaternion(); this.p = V3(); this.s = V3(1, 1, 1); this.up = V3(0, 1, 0); this.acc = 9; this.word = city.word;
  }
  // colour for traffic arriving on a line, and seconds until it changes
  state(line) { const a = this.by.get(line); if (!a) return null; const { k, i } = a; if (k.free) return { c: k.cur < 0 || k.cur === i && !k.shut ? 'g' : 'r', left: 9, free: 1 }; const at = k.q.indexOf(i); if (at === 0) return k.ph === 'g' ? { c: 'g', left: k.t } : k.ph === 'y' ? { c: 'y', left: k.t } : { c: 'r', left: this.wait(k, k.q.length) }; return { c: 'r', left: this.wait(k, at) }; }
  // from now until the arm at place n in the queue gets its green
  wait(k, n) { let rest = k.ph === 'g' ? k.t + YEL + RED : k.ph === 'y' ? k.t + RED : k.t; for (let j = 1; j < n; j++) rest += k.G[k.q[j % k.q.length]] + YEL + RED; return rest; }
  step(dt, me) {
    for (const k of this.nodes) {
      if (k.free) { this.manners(k, dt, me); continue; }
      k.t -= dt; if (k.t <= 0) { if (k.ph === 'g') { k.ph = 'y'; k.t += YEL; } else if (k.ph === 'y') { k.ph = 'r'; k.t += RED; } else { k.q.push(k.q.shift()); k.ph = 'g'; k.t += k.G[k.q[0]]; k.G[k.q[1]] = k.met && k.arms[k.q[1]] === k.met ? 12 : Math.min(k.met ? 5 : LONG, this.green(k.arms[k.q[1]], me)); } }
      // whoever is riding up to it gets served second in line at worst, decided while the digits are still too far to read
      const near = me.line && me.line.node === k.n && me.line.b - me.ls < 170 && this.by.has(me.line) ? me.line : null; if (near && k.met !== near) { k.met = near; const i = this.by.get(near).i, at = k.q.indexOf(i), to = 1; if (at > to) { k.q.splice(at, 1); k.q.splice(to, 0, i); } if (at) { if (k.ph === 'g') k.t = Math.min(k.t, 5); for (const j of k.q) if (j !== i) k.G[j] = Math.min(k.G[j], 5); } else if (k.ph === 'g') k.t = Math.max(k.t, 7); k.G[i] = 12; } else if (!near) k.met = null;
    }
  }
  // seconds of green the next arm needs, by how many are waiting there
  green(l, me) { let n = me.line === l && l.b - me.ls < 120 ? 1 : 0; for (const v of this.tr?.on.get(l) || []) if (l.b - v.s < 130) n += v.c === 'moto' ? .45 : v.c === 'bike' ? .5 : v.len > 6 ? 1.8 : 1; return Math.min(LONG, Math.max(5, 4 + n * 1.9 / lanesOf(l._look))); }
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
