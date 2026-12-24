// Fast forward. What he sees is his own ride at ten times the pace, street after street; what happens is that he is put down somewhere else, two to five times over,
// and at every cut a smeared picture of the street he leaves grows out of the point he rides towards until the next one is there. The clock everybody shares cannot be
// hurried for one man, so on a loan it is his own time that runs.
import { V3, clamp, damp, lerp, smooth } from './gfx.js';
import { DEV } from './device.js';
import { wrap } from './net.js';

const UP = 84, DOWN = 74, TOP = 98, END = 7, RUN = 64, BACK = 46; // m/s2 and m/s as they look on the screen: how he gets going and slows down, how fast at most, how fast he is handed back; metres of the last run in, and how far before the spot it ends
export const LEAST = 340; // nearer than this and riding is just as quick
const NIL = { steer: 0, gas: 0, brake: 0 }, _p = {}, _q = {}, $ = id => document.getElementById(id);
export { NIL };

export class Cepat {
  // o: game, orders, folk, sound, pay(share) a share of what it costs has gone by, done(plan)
  constructor(o) { Object.assign(this, o); this.on = false; this.hid = false; this.k = this.v = this.t = this.i = 0; this.legs = []; this.left = this.show = 0; this.p3 = V3(); }

  // ---- the way there, in stretches of road, each with the metres from here to its beginning
  way(goal) {
    const R = this.game.rider, G = this.orders.g, S = G.goal?.line === goal.line && G.goal.s === goal.s ? G.goal : G.sol(goal.line, goal.s), P = this.game.city.path.seg; let l = R.line, s = R.ls; if (!l) { const n = P[P.indexOf(R.seg) + 1]; if (!n?.line) return null; l = n.line; s = n.e0; }
    const W = []; let m = 0, ok = 0; G.walk(l, s, S, (l, a, b, k, w = 0) => { W.push({ l, a, b, m, w }); m += b - a + w; if (!k) ok = 1; }); return ok ? { W, m } : null;
  }
  // the spot so many metres down that way. In the middle of a turn: just before it
  at(W, D) { let q = W[0]; for (const w of W) if (w.m <= D) q = w; return { l: q.l, s: clamp(q.a + D - q.m, Math.min(q.l.a + 3, q.b), Math.max(q.a, q.b - 4)), w: q }; }
  // what it would take. goal: { line, s }
  plan(goal) {
    const q = this.way(goal); if (!q) return null; const W = q.W, Z = W[W.length - 1], end = q.m - Z.m; let gate = 0; for (const w of W) for (const d of this.game.gerbang?.D || []) { const l = d.dir > 0 ? d.e.fwd : d.e.rev, at = d.dir > 0 ? d.s : d.e.fwd.len - d.s; if (l === w.l && at > w.a && at < w.b) gate = /masuk|karcis/.test(d.kind) ? w.m + at - w.a : 0; }
    // he comes out a little before the spot: past the last turn if there is room for that, otherwise ahead of it. And always before a guard or a ticket machine
    let stop = end > BACK + 24 ? q.m - BACK : end > 42 ? q.m - 19 : Z.m - (W[W.length - 2]?.w || 0) - 14; if (gate) stop = Math.min(stop, gate - 27); { const w = this.at(W, stop).w; stop = Math.min(stop, w.m + w.b - w.a - 7); } return Object.assign(q, { goal, stop, gate, near: stop < LEAST });
  }
  // streets to show on the way: straight, wide, nobody digging, and spread out evenly
  cuts(q) {
    const n = q.stop < 900 ? 0 : DEV.safe || q.stop < 2600 ? 1 : q.stop < 6500 ? 2 : 3, L = [], a = 70, b = q.stop - RUN; for (let i = 1; i <= n; i++) {
      const D = lerp(a, b, i / (n + 1)), r = (b - a) / (n + 1) * .42; let best = null; for (let k = -8; k <= 8; k++) { const d = D + r * k / 8, u = this.at(q.W, d), l = u.l, go = u.w.b - u.s, L_ = l._look || {}; const c = Math.abs(k) * 9 + Math.max(0, 78 - go) * 6 + (l.edge.priv ? 900 : 0) + (l.edge.tun ? 260 : 0) + (L_.dual < .5 && !L_.uni ? 70 : 0) + (l.haz.some(h => h.works && h.s1 > u.s - 12 && h.s0 < u.s + 90) ? 500 : 0); if (!best || c < best.c) best = { c, u, d }; }
      if (best.c < 500 && !L.some(o => Math.abs(o.d - best.d) < 120)) L.push(best);
    } return L;
  }

  // ---- off he goes. cost: what the caller makes him pay for it, counted down on the way
  start(q, cost = 0) {
    const g = this.game, R = g.rider; if (this.on || !q || R.crash || g.wreck?.on) return false; if (!this.box) this.layer(); const L = this.legs = []; this.q = q; this.cost = cost; this.paid = 0; this.on = true; this.i = this.t = this.T = 0; this.snap = this.jump = this.fresh = 0; this.hid = false; this.left = this.show = q.m; this.v = Math.abs(R.v); this.d = R.d; this.from = R.s; this.kend = g.ck.trip || 0;
    const w = this.at(q.W, q.stop).w, back = q.stop - w.m >= 26 ? Math.max(q.stop - RUN, w.m + 1.5) : q.stop - RUN, last = { k: 'in', at: this.at(q.W, back), D: back, len: q.stop - back };
    if (g.calm) L.push({ k: 'gelap', T: .42 }, { ...last, k: 'pas' }); else { const room = this.room(R); L.push({ k: 'out', T: room > 40 ? 1.16 : .46, room, still: room <= 40 }); for (const c of this.cuts(q)) L.push({ k: 'clip', at: c.u, D: c.d, T: .56 }); L.push(last); this.sound.laju?.('naik'); this.box.classList.add('on'); this.aim(); }
    this.span = L.reduce((a, l) => a + (l.T || 1.2), 0); this.lane(R, 90, true); document.body.classList.add('laju'); return true;
  }
  // metres he can really ride from here before something is in the way: a gate, a hole in the road, the mouth of a side street, the end of it
  room(R) {
    const P = this.game.city.path, l = R.line; if (!l || l.edge.priv || R.wrong || Math.abs(R.psi) > .5 || Math.abs(R.d) > (R.L.hw || 4.2) + .5) return 0; let m = Math.min(130, P.s - R.s - 24); for (const g of P.seg) { if (g.s1 < R.s || g.s0 > R.s + 140) continue; if (g.u) { m = Math.min(m, g.s0 - R.s - 4); break; } if (!g.edge) continue; if (g.edge.priv) { m = Math.min(m, g.s0 - R.s - 18); break; } for (const h of g.line.haz) { if (!h.works && !(h.halt && g.edge.priv)) continue; const at = g.s0 + (h.works ? h.s0 - 30 : h.s) - g.e0 - R.s; if (at > -40 && at < m) m = at - 6; } } return m;
  }
  // a tap: enough seen, straight to the end
  skip() { const L = this.legs, l = L[this.i]; if (!this.on || !l || l.k === 'in' || l.k === 'pas') return; L.splice(this.i + 1, L.length - this.i - 2); this.t = Math.max(this.t, (l.T || 0) - .1); }

  // ---- every picture, in place of the rider's own legs and hands
  step(dt) {
    const g = this.game, R = g.rider; if (this.jump) { this.jump = 0; this.i++; this.t = 0; this.land(this.legs[this.i]); } const L = this.legs[this.i]; this.t += dt; this.T += dt; R.time += dt; R.ghost = 1; R.crash = null; let k = 0;
    if (L.k === 'gelap') { g.fadeT = 1; R.v = this.v = damp(this.v, 0, 5, dt); if (this.t > L.T) this.jump = 1; }
    else if (L.k === 'pas') { this.finish(); return; }
    else if (L.k === 'out') { if (L.still) { R.v = this.v = damp(this.v, 0, 6, dt); k = smooth(0, L.T, this.t) * .8; } else { this.v = Math.min(TOP, this.v + UP * dt); this.ride(dt); k = smooth(6, TOP * .8, this.v); } this.left = this.q.m - (R.s - this.from); if (this.t >= L.T || !L.still && R.s - this.from > L.room) this.leave(); }
    else if (L.k === 'clip') { this.v = TOP; this.ride(dt); k = 1; this.left = this.q.m - L.D - (R.s - this.from); if (this.t >= L.T) this.leave(); }
    else { const rem = this.end - R.s; this.v = Math.min(TOP, Math.sqrt(END * END + 2 * DOWN * Math.max(0, rem))); this.ride(dt); k = smooth(5, TOP * .8, this.v); this.left = this.q.m - this.q.stop + Math.max(0, this.end - R.s); if (R.s > this.end - .4 || this.t > 2.6) { this.finish(); return; } }
    this.k = damp(this.k, k, 9, dt); this.hid = this.i > 0 && !(L.k === 'in' && this.v < 26) || L.k === 'out' && this.v > 34; this.show = damp(this.show, this.left, 7, dt); this.spend(clamp(this.T / this.span, 0, .98)); R.laju = this.k * .12; this.dress(dt, R);
  }
  // his time and his odometer run along
  spend(f) { const d = f - this.paid; if (d <= 0) return; this.paid = f; this.pay?.(d, this.q); const c = this.game.ck; if (c.trip !== undefined) c.trip += d * this.q.m / 1000; }
  // along the way that is laid out, a bend no faster than ten times what he would dare
  ride(dt) {
    const R = this.game.rider, P = this.game.city.path, n = Math.max(1, Math.ceil(this.v * dt / 1.5)), h = dt / n; let th = R.hd, d0 = this.d, s0 = R.s, yr = 0, kc = 0; const v0 = this.v;
    for (let i = 0; i < n; i++) { let v = v0; for (const e of [0, 5, 11, 19, 30]) { const k = Math.abs(P.at(Math.min(R.s + e, P.s - 1), _p).k); if (k > .004) v = Math.min(v, Math.sqrt(170 / k + 330 * e)); } this.v = v; R.s = Math.min(R.s + v * h, P.s - 3); const L = P.look(R.s, _q), H = L.hw || 4.2, two = L.dual < .5 && !L.uni; this.d = damp(this.d, clamp(this.dT, -H + .9, two ? -.8 : H - .9), 5.5, h); }
    const p = P.at(R.s, _p), m = Math.max(.01, R.s - s0), to = p.th + clamp((this.d - d0) / m, -.35, .35); kc = p.k; yr = wrap(to - th) * (1 - Math.exp(-16 * dt)); R.x = p.x + Math.cos(p.th) * this.d; R.z = p.z + Math.sin(p.th) * this.d; R.hd = th + yr; R.d = this.d; R.psi = wrap(R.hd - p.th); R.yr = R.yawRate = clamp(yr / Math.max(dt, 1e-3), -2, 2); R.v = this.v; const vn = this.v / 10; R.lean = damp(R.lean, clamp(Math.atan(vn * vn * kc / 9.81) + (this.d - d0) / Math.max(dt, 1e-3) * .035, -.5, .5), 9, dt);
  }
  // hands, engine and springs, as they would look in a hurry
  dress(dt, R) { const up = this.legs[this.i].k !== 'in', k = this.k; R.thr = damp(R.thr, up ? 1 : 0, 8, dt); R.brk = up ? 0 : damp(R.brk, k > .2 ? .7 : .2, 8, dt); R.gear = 4; R.rpm = damp(R.rpm, 2600 + 6400 * k, 9, dt); R.acc = damp(R.acc || 0, up ? 2 * k : -3.4 * k, 6, dt); R.dive = damp(R.dive, up ? -2.2 * k : 4.5 * k, 6, dt); R.buzz = damp(R.buzz, .3 + .5 * k, 6, dt); R.shake = .16 * k; R.osc = R.shim = R.jy = R.jv = R.wob = R.push = R.dv = 0; R.feet = damp(R.feet, 0, 8, dt); R.tip = damp(R.tip || 0, 0, 8, dt); R.steer = damp(R.steer, clamp(R.yr * .05, -.1, .1), 9, dt); R.back = 0; R.blow = 0; R.heat = damp(R.heat, 0, 3, dt); R.need = 0; R.st = R.hand = 0; R.free = false; }
  // what the engine sounds like, played too fast
  ear(R) { return Object.assign(this.r_ ??= Object.create(R), { v: Math.min(R.v, 21), rpm: 2400 + 12600 * this.k, thr: .35 + .5 * this.k, limp: 0, osc: 0 }); }

  // ---- who else is on that bit of road
  // where across the road there is least in the way, up to `far` metres on
  lane(R, far, stay) {
    const g = this.game, L = g.city.path.look(R.s, _q), H = L.hw || 4.2, two = L.dual < .5 && !L.uni, lo = -H + 1, hi = two ? -.9 : H - 1.1, home = stay ? R.d : L.uni ? -4.9 : two ? -1.95 : H > 5 ? -.6 : -1.7, n = Math.max(2, Math.round((hi - lo) / .55)); let b = null; for (let i = 0; i <= n; i++) { const d = lerp(lo, hi, i / n); let c = Math.abs(d - home) * (stay ? 9 : 4); for (const v of g.traffic.list) if (v.rdir === 1 && !v.off_ && v.rs > -2 && v.rs < far && Math.abs(v.rd - d) < v.wid / 2 + .75) c += 8 + (far - v.rs) * (v.ext ? 1.2 : .5); if (!b || c < b.c) b = { c, d }; } this.dT = b.d; return b;
  }
  block(v, far, wide = .66) { return !v.toll && !v.off_ && (v.rdir === 1 ? v.rs > -2 && v.rs < far && Math.abs(v.rd - this.dT) < v.wid / 2 + wide : v.rdir === 0 && v.f > -1 && v.f < Math.min(far, 46) && Math.abs(v.g) < v.len / 2 + .4); }
  // after the traffic has moved: whoever is in his lane hurries on ahead of him, as everything does on a tape that is wound forward, and goes out of the picture where his road ends
  hurry(dt) {
    const L = this.legs[this.i], T_ = this.game.traffic; if (L.k === 'gelap' || L.still) return; for (const v of T_.list) { if (v.ext || !this.block(v, 70)) continue; if (v.rdir !== 1 || v.line.arc) { if (v.f < 3 + this.v * .10) v.hide = 1; continue; } if (!v.rem && v.v < this.v) { v.s = Math.min(v.s + (this.v * 1.02 - v.v) * dt * smooth(70, 34, v.rs), v.line.b - 1); T_.pose(v); } if (v.rs < 2.6 + v.len / 2 + this.v * .035 || v.s > v.line.b - 2) v.hide = 1; }
  }
  // the bit of road he comes out on is his. far: how much of it
  clear(R, far, behind) { const T_ = this.game.traffic, out = v => !v.toll && !v.ext && !v.off_ && (v.rdir === 1 && v.rs > -behind && v.rs < far && Math.abs(v.rd - this.dT) < v.wid / 2 + .95 || v.rdir === 0 && Math.hypot(v.x - R.x, v.z - R.z) < 14); for (const v of T_.list) if (v.rem && out(v)) T_.co?.take(v); T_.list = T_.list.filter(v => !out(v)); }

  // ---- the cut
  leave() { if (!this.snap) { this.snap = 1; this.sound.laju?.('potong'); } }
  land(L) {
    const g = this.game, R = g.rider, F = this.folk, seat = F.pillion, o = this.orders.o, st = this.orders.state; g.go({ at: [L.at.l.edge.id, L.at.l.dir, L.at.s], keep: 1, v: 0, guide: 1 }); if (L.k !== 'pas') g.fade = 0; g.fadeT = 0; F.pillion = seat; R.nyelonong = null; this.from = R.s; this.d = R.d; R.ghost = 1; this.fresh = DEV.safe ? 3 : 2;
    if (L.k === 'in' || L.k === 'pas') { this.end = Math.min(R.s + (L.k === 'pas' ? 0 : L.len), g.city.path.s - 6); if (o && st === 'jemput') F.wait(o.from, o); else if (o && st === 'antar' && o.type !== 'orang') F.wait(o.to, o); if (L.k === 'in') this.sound.laju?.('turun'); }
    const far = (L.len || TOP * (L.T || 0)) + 26; this.lane(R, far); if (L.k !== 'clip') { const q = g.city.path.look(this.end, _q), H = q.hw || 4.2; this.dT = q.uni ? -4.9 : q.dual < .5 ? -1.95 : H > 5 ? -3.3 : -1.95; } /* he comes out on the left, where he has to stop */ this.clear(R, far, 16); this.d = R.d = L.k === 'pas' ? R.d : this.dT; this.v = L.k === 'clip' ? TOP : L.k === 'in' ? Math.sqrt(END * END + 2 * DOWN * L.len) : 0; if (L.k !== 'pas') { this.ride(1e-3); this.aim(); } g.traffic.sense(R); g.fps.hold = Math.max(g.fps.hold, 2.5);
  }
  finish() {
    const g = this.game, R = g.rider, q = this.q, v = this.legs[this.i].k === 'pas' ? 0 : END; this.spend(1); R.zero(v); R.ghost = 2.4; R.laju = 0; R.odo += q.m; this.on = false; this.hid = false; this.k = 0; this.fresh = 0; R.where(); this.clear(R, 15, 12); g.traffic.list = g.traffic.list.filter(v => !v.hide); document.body.classList.remove('laju'); this.wash(.2); clearTimeout(this.ct); this.ct = setTimeout(() => { if (!this.on) this.box?.classList.remove('on'); }, 420); this.done?.(q);
  }
  // the ride is over before he got there
  stop() { if (!this.on) return; this.on = this.hid = false; this.k = 0; this.game.rider.laju = 0; this.game.fadeT = 0; document.body.classList.remove('laju'); if (this.box) { this.box.classList.remove('on'); for (const c of [this.tepi, ...this.pic]) c.style.opacity = 0; } }

  // ---- what lies over the picture
  layer() {
    const B = this.box = $('laju'), mk = (p, w) => { const c = document.createElement('canvas'); c.width = c.height = w; p.append(c); return c; }, [foto, garis] = B.children, ctx = c => c.getContext('2d', { willReadFrequently: !!DEV.android }); this.garis = garis; this.tepi = mk(foto, 8); this.pic = [mk(foto, 8), mk(foto, 8)]; this.n = 0; this.cx = ctx;
    // three sheets of streaks. Each starts small in the distance and is past him half a second later
    for (let j = 0; j < 3; j++) { const c = mk(garis, 512), x = ctx(c); c.style.animationDelay = `${(-.16 * j).toFixed(2)}s`; x.translate(256, 256); for (let i = 0; i < 64; i++) { const a = Math.random() * 6.283, r = 46 + 150 * Math.random(), m = (26 + 90 * Math.random()) * (r / 190 + .4), w = .0035 + .0075 * Math.random() ** 2, u = x.createLinearGradient(r, 0, r + m, 0), hue = Math.random() < .3 ? '255,226,176' : '255,255,255'; u.addColorStop(0, `rgba(${hue},0)`); u.addColorStop(.7, `rgba(${hue},${(.35 + .5 * Math.random()).toFixed(2)})`); u.addColorStop(1, `rgba(${hue},0)`); x.save(); x.rotate(a); x.fillStyle = u; x.beginPath(); x.moveTo(r, 0); x.lineTo(r + m, -(r + m) * w); x.lineTo(r + m, (r + m) * w); x.closePath(); x.fill(); x.restore(); } }
  }
  // the point everything streams out of: where the road goes, on the glass
  aim() { const g = this.game, R = g.rider, O = g.city.origin, C = g.g.cam, p = this.p3.set(R.x - O.x + Math.sin(R.hd) * 300, (R.y || 0) + 1.3, R.z - O.z - Math.cos(R.hd) * 300).project(C); const w = g.canvas.clientWidth, h = g.canvas.clientHeight, tall = h > w; this.vx = clamp(p.x * .5 + .5, .3, .7) || .5; this.vy = clamp(.5 - p.y * .5, .25, .6) || .42; const S = this.box.style, far = Math.hypot(Math.max(this.vx, 1 - this.vx) * w, Math.max(this.vy, 1 - this.vy) * h); S.setProperty('--x', `${(this.vx * 100).toFixed(1)}%`); S.setProperty('--y', `${(this.vy * 100).toFixed(1)}%`); S.setProperty('--s', `${Math.round(far * 1.9)}px`); S.setProperty('--a', `${((this.vy + (tall ? .045 : .10)) * 100).toFixed(1)}%`); S.setProperty('--z', `${((this.vy + (tall ? .125 : .24)) * 100).toFixed(1)}%`); }
  // the last look at a street, small and smeared outwards: every round doubles the length of the smear
  shot() {
    const v = this.game.canvas, a = v.height / v.width, w = Math.round(Math.sqrt(62000 / a)), h = Math.round(w * a), c = this.pic[this.n ^= 1], x = this.cx(c); this.aim(); c.width = w; c.height = h; if (DEV.copy) { x.translate(0, h); x.scale(1, -1); } x.drawImage(v, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0); const X = this.vx * w, Y = this.vy * h; x.globalAlpha = .5; for (let i = 0, k = .012; i < 5; i++, k *= 1.95) x.drawImage(c, -X * k, -Y * k, w * (1 + k), h * (1 + k)); x.globalAlpha = 1;
    this.az?.cancel?.(); c.style.zIndex = ++this.z || (this.z = 1); c.style.opacity = 1; this.now = c; this.az = c.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.9)', offset: .5 }, { transform: 'scale(3.4)' }], { duration: 1100, fill: 'forwards' });
  }
  // the plain picture has no blur of its own. So its rim is smeared here, by hand and small, and laid over it: the further out, the more of it
  rim() {
    const v = this.game.canvas, a = v.height / v.width, w = Math.round(Math.sqrt(46000 / a)), h = Math.round(w * a), c = this.tepi, x = this.tx ??= this.cx(c), X = this.vx * w, Y = this.vy * h, s = this.k; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.ring = null; } const g = this.ring ??= (() => { const r = Math.hypot(Math.max(X, w - X), Math.max(Y, h - Y)), g = x.createRadialGradient(X, Y, r * .10, X, Y, r * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, '#000'); return g; })();
    x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; if (DEV.copy) { x.translate(0, h); x.scale(1, -1); } x.drawImage(v, 0, 0, w, h); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .5; for (let i = 0, k = .012 * s; i < 4; i++, k *= 1.95) x.drawImage(c, -X * k, -Y * k, w * (1 + k), h * (1 + k)); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  wash(sec) { const c = this.now; if (!c) return; this.now = null; c.style.opacity = 0; c.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: sec * 1000, easing: 'ease-out' }); }
  // after a picture has been drawn
  after() { if (!this.box) return; if (this.game.g.q.plain) { const o = this.on && !this.game.calm ? smooth(.10, .55, this.k) : 0; if (o > .01) this.rim(); if (o || this.rimmed) this.tepi.style.opacity = o.toFixed(2); this.rimmed = o; } this.garis.style.opacity = this.on ? (this.k ** 1.5 * (DEV.safe || this.game.g.q.plain ? .85 : .55)).toFixed(2) : 0; if (this.snap && !this.jump) { this.snap = 0; this.shot(); this.jump = 1; } else if (this.fresh && !--this.fresh) this.wash(.24); }
}
