// The bike under you: a tired four-speed bebek. Also the autopilot that rides it when you'd rather look around.
import { clamp, lerp, damp, smooth, V3 } from './gfx.js';
import { hwOf, thread, other } from './lane.js';
import { wrap } from './net.js';
import { foot, across } from './roam.js';

const G = 9.81, RED = [0, 27, 45, 67, 97].map(k => k / 3.6); // speed at the red line in each gear: short gearing, so 60 already sounds busy
const F = (a, b) => a + Math.random() * (b - a);

export class Rider {
  constructor(world, traffic) { this.w = world; this.t = traffic; this.o = {}; this.L = {}; this.on = {}; this.time = 0; this.odo = 0; this.load = 0; this.rough = 0; this.aid = 1; this.top = this.heatK = this.steerK = this.soft = this.joltK = 1; this.slim = this.wetK = this.kerbK = this.cvt = 0; this.free = false; this.x = this.z = this.hd = this.rh = this.s = this.y = this.ls = 0; this.d = -1.9; this.zero(0); }
  // stands him on the way ahead, s metres along it and d to the right of its middle. Never in the middle of a junction: then just beyond it
  reset(s, d, v) {
    const P = this.w.path; let g = P.segAt(s); if (!g.edge) { const n = P.seg[P.seg.indexOf(g) + 1]; if (n?.edge) { g = n; s = n.s0 + 5; } } this.w.roam.put(this, g.line, g.e0 + s - g.s0, d);
    this.s = s; this.d = d; this.seg = g; this.zero(v);
  }
  zero(v) {
    Object.assign(this, { v, yr: 0, psi: 0, lean: 0, steer: 0, st: 0, thr: 0, brk: 0, gear: v > 14 ? 4 : v > 8 ? 3 : 1, rpm: 1500, cut: 0, off: 0, shake: 0, wob: 0, dv: 0, crash: null, dive: 0, yawRate: 0, ghost: 1.2, aiD: undefined, aiT: 0, stopD: undefined, cap: 99, need: 0, hand: 0, cough: 0, coughT: 0, lift: 0, heat: 0, limp: 0, osc: 0, oph: 0, shim: 0, told: 0, gT: F(4, 9), gust: null, blow: 0, nb: 25, jy: 0, jv: 0, buzz: 0, ph: 0, feet: v < 1 ? 1 : 0, back: 0, sd: 1, solid: 0, scr: 0, redo: 0, wrong: false, into: null, kx: 0, kz: 0 });
  }
  // the road under him: which one, how far along (s on the way ahead, ls on the road itself), how far right of its middle (d), and how he is turned to it (psi). hd is where the bike points
  where() {
    const R = this.w.roam, P = this.w.path; if (this.free) R.follow(this);
    else { const S = P.seg, q = foot(P, this.x, this.z, this.s, this.o, .02, P.s - .02), g = P.segAt(q.s); this.s = q.s; this.d = q.d; this.rh = q.th; this.psi = wrap(this.hd - q.th); this.y = q.y; this.seg = g; this.line = g.edge ? g.line : null; this.ls = g.edge ? g.e0 + q.s - g.s0 : 0; this.tun = !!(g.edge || S[S.indexOf(g) + 1]?.edge)?.tun && q.y < -.05; this.wrong = false; const A = this.on; if (g.edge) { A.l = g.line; A.s = this.ls; A.z = null; } else if (A.z || !A.l) { A.l = null; } }
    if (this.redo && this.seg.edge) R.again(this); const H = this.L.hw || 4.25; this.into = null; if (this.free && this.line?.back && this.d > H + .4 && this.psi > .45) { const b = this.line.back; this.into = { line: b, e0: foot(b, this.x, this.z, b.len - this.ls, this.o2 ??= {}).s }; } return this;
  }
  // let go of the rails: finds out from scratch where he is, then steers for himself
  loose() { if (this.free) return; this.free = true; const A = this.on, S = this.w.path.seg, i = S.indexOf(this.seg); if (!this.seg.edge) { const a = S[i - 1], b = S[i + 1]; A.z = null; A.l = null; for (const l of [b?.line, a?.line]) { if (!l) continue; const q = foot(l, this.x, this.z, l === a?.line ? a.e0 + a.s1 - a.s0 : b.e0, this.o2 ??= {}); if (q.s > l.a - .3 && q.s < l.b + .3 && q.d > -l.edge.hw - .4 && q.d < across(l.edge) + .4) { A.l = l; A.s = q.s; break; } } if (!A.l) { A.z = this.w.roam.edge(a ? a.line : b.line, a ? 1 : 0); A.from = a?.line || null; } } }
  // a push from outside: metres along the way he faces, and to his right
  // a knock from metal carries him a little way and dies down
  knock(nx, nz, u) { this.kx = nx * u; this.kz = nz * u; }
  shove(f, r) { const sn = Math.sin(this.hd), cs = Math.cos(this.hd); this.x += sn * f + cs * r; this.z += -cs * f + sn * r; }

  // what the tired engine can give at full throttle, in m/s2
  pull(v) { return Math.min(this.free ? 3.3 : 2.5, (this.free ? 34 : 31) / (v + 1.4)) * (this.tune || 1) * (1 - .18 * this.load) * (this.limp ? .5 : 1); }

  // inp: { steer -1..1, gas 0..1, brake 0..1, back 0..1 }. Returns things worth telling the player about
  step(dt, inp, wet, out) {
    this.time += dt; if (this.crash) return this.fall(dt); if (this.kx || this.kz) { const k = Math.exp(-7 * dt); this.x += this.kx * dt; this.z += this.kz * dt; this.kx *= k; this.kz *= k; if (Math.abs(this.kx) + Math.abs(this.kz) < .06) this.kx = this.kz = 0; } const W = this.w, P = W.path.at(this.s, this.o), L = W.path.look(this.s, this.L); this.ghost = Math.max(0, this.ghost - dt); if (this.v < 0 || (inp.back || 0) > .02 && this.v < .15) return this.paddle(dt, inp, P, L, out);
    const v = this.v, t = this.time, mine = this.free, grip = 1 - wet * .18 * (1 - this.wetK), V = Math.max(v, 2.4); this.back = 0;
    // ---- throttle hand and brakes. Yanked open all at once the old engine chokes and the front goes light
    this.hand = damp(this.hand, inp.gas, inp.gas > this.hand ? 5 : 12, dt); this.coughT = Math.max(0, this.coughT - dt); this.cough = Math.max(0, this.cough - dt); this.lift = damp(this.lift, 0, 3.2, dt); const snatch = inp.gas - this.hand;
    if (mine && snatch > .70 && this.coughT <= 0) { this.cough = .22 + .2 * snatch; this.coughT = 3; if (v < 6) this.lift = 1; this.wob = 1; out?.push({ type: 'snatch', k: snatch }); }
    const choke = this.cough > 0 ? Math.sin(t * 64) + Math.sin(t * 41) > .15 ? .8 : .2 : 1; this.thr = damp(this.thr, inp.gas, inp.gas > this.thr ? 6 : 12, dt); this.brk = damp(this.brk, inp.brake, 15, dt); this.cut = Math.max(0, this.cut - dt);
    // held wide open it overheats, and then has to be nursed
    const hot = smooth(.86, 1, this.thr); this.heat = clamp(this.heat + (mine ? hot * .045 * this.heatK : 0) * dt - (1 - hot) * (.036 + .0024 * v) * dt, 0, 1); if (this.heat >= 1 && !this.limp) { this.limp = 1; out?.push({ type: 'hot' }); } else if (this.limp && this.heat < .5) { this.limp = 0; out?.push({ type: 'cool' }); }
    let pull = this.pull(v) * this.thr * (1.25 - .25 * this.thr) * choke * (this.cut > 0 ? .3 : 1) * (.72 + .28 * smooth(1800, 4200, this.rpm)) * (mine ? 1.15 : 1); if (v > RED[4] * this.top) pull = 0;
    const tow = this.tow || 0, drag = .00172 * v * v * (1 - .32 * tow) + .10 + (1 - this.thr) ** 2 * (.28 + .05 * (5 - this.gear) + (mine ? .8 * smooth(1, 5, v) : 0)) + (mine ? Math.abs(Math.tan(this.lean)) * 1.1 : 0); let a = pull - (v > .05 ? drag : 0) - this.brk * (mine ? 9.8 : 6.4) * grip * (this.pads || 1) - G * P.g * .92 * Math.cos(this.psi), need = 0;
    if (mine) { // is he about to run into something solid?
      if ((this.nT = (this.nT || 0) - dt) < 0) { this.nT = .1; const o = this.o3 ??= {}; this.wall = v > 3.5 ? W.roam.ahead(this, Math.min(40, v * 2.4), o) : 99; this.square = o.sq; } need = v > 3.5 && v * this.square > 3.4 && this.wall - v * v / 11 < 2 ? 1 : 0;
    } else { let vm = this.cap ?? 99; for (const q of [2, 9, 20]) { const e = q + v * .3, k = Math.abs(W.path.at(this.s + e, this.o1 ??= {}).k); if (k > .012) vm = Math.min(vm, Math.sqrt(3.8 / k + 6 * Math.max(0, e - 3))); } if (v > vm) a = Math.min(a, -Math.min(6, (v - vm) * 2.6)); } this.need = damp(this.need, need, 12, dt); this.acc = a;
    this.v = Math.max(0, v + a * dt); if (this.v < .02 && inp.gas < .05) this.v = 0;
    // gearbox: up on a rising engine note, down when it labours
    const wheel = r => Math.max(1450, this.v / (RED[r] * this.top) * 9000); if (this.cvt) { this.gear = 4; this.cut = 0; } this.rpm = damp(this.rpm, this.cvt ? 1450 + smooth(.02, .3, this.thr) * 2300 + 2900 * this.thr * smooth(0, 9, this.v) + this.v / this.top * 105 : this.cut > 0 ? Math.max(1450, wheel(this.gear) * .9) : Math.max(wheel(this.gear), 1450 + this.thr * 2600 * (this.v < 5 ? 1 : 0)) * (this.cough > 0 ? .8 : 1), 14, dt);
    if (this.cut <= 0 && !this.cvt) { const g = this.gear, w = wheel(g); if (g < 4 && w > 5300 + 2700 * this.thr) { this.gear++; this.cut = .20; out?.push({ type: 'shift' }); } else if (g > 1 && w < 3300 - 300 * (1 - this.thr)) { this.gear--; this.cut = .12; out?.push({ type: 'shift' }); } }
    // ---- balance: the road and the wind never quite leave a tall old bike alone
    const calm = (mine ? .8 : .5) * (1 + .25 * this.load) * Math.max(.4, 1 - .11 * Math.min(3, this.firm || 0) - .02 * (this.firm || 0)) * (this.bent ? 1.45 : 1) * (this.one && mine ? 1.4 : 1), weave = Math.sin(t * 1.31 + 1) * .50 + Math.sin(t * 2.17 + .4) * .34 + Math.sin(t * .73 + 2) * .55; let blow = 0;
    if ((this.gT -= dt) < 0 && v > 7.5) { this.gust = { t: 0, d: F(.9, 1.5), a: (Math.random() < .5 ? -1 : 1) * F(.5, 1) }; this.gT = F(6, 14) * (wet > .4 ? .65 : 1); out?.push({ type: 'gust', side: -Math.sign(this.gust.a), k: Math.abs(this.gust.a) * smooth(6, 19, v) }); } if (this.gust) { const g = this.gust; g.t += dt; blow = Math.sin(Math.PI * clamp(g.t / g.d, 0, 1)) ** 2 * g.a; if (g.t > g.d) this.gust = null; } this.blow = damp(this.blow, blow, 9, dt);
    const sway = calm * (1 + .8 * smooth(.6, 1, this.thr)) * ((.0040 + .016 * smooth(5, 16.7, v) + .024 * smooth(16.7, 24, v)) * weave + .060 * this.blow * smooth(6, 19, v)) + (this.bent ? .020 * smooth(2, 8, v) : 0);
    // past what frame and tyres can take it starts to weave by itself, worse the harder it is driven. Closing the throttle settles it
    const vw = 19 + (this.firm || 0) - 1.3 * this.load - 1.4 * wet - (this.one ? 4 : 0), up = smooth(vw, vw + 5.5, v) * (.30 + .70 * this.thr) + .20 * Math.abs(inp.steer) * smooth(vw - 2, vw + 3, v);
    this.osc = clamp(this.osc + (up * .24 - (1 - smooth(vw - 2.5, vw + 1, v)) * .6 - (1 - this.thr) * .30 - .045) * dt, 0, mine ? 1.02 : .2); this.oph += dt * (14.5 + 3 * this.osc); this.shim = this.osc ** 1.25 * Math.sin(this.oph); if (this.osc > .32 && !this.told) { this.told = 1; out?.push({ type: 'oleng' }); } else if (this.osc < .14) this.told = 0;
    if (this.osc >= 1) { this.osc = 0; this.tumble(null, Math.random() < .5 ? -1 : 1); out?.push({ type: 'crash', v: null, say: 'Motornya oleng, kamu jatuh. Motor tua jangan digeber terus.' }); return null; }
    // seams, patches and little holes: harder the faster you hit them
    this.nb -= v * dt; if (this.nb < 0) { const k = (.3 + .7 * Math.random() ** 2) * smooth(3, 17, v) * (.15 + .85 * this.joltK); this.nb = F(9, 40); this.jv -= k * .42; this.push = (this.push || 0) + F(-.2, .2) * k; if (v > vw) this.osc = Math.min(.95, this.osc + .05 * k); if (k > .1) out?.push({ type: 'jolt', k }); } this.jv += (-this.jy * 260 - this.jv * 14) * dt; this.jy += this.jv * dt;
    // ---- steering
    const kc = clamp(P.k, -.14, .14), max = .74 * lerp(.55, 1, smooth(2, 9, v)) * grip, old = this.lean; let yT;
    if (mine) {
      // the stick says how tightly he turns: as tight as the bars go at walking pace, at speed as far as the bike leans over
      this.st = damp(this.st, inp.steer, 20, dt); const q = Math.abs(this.st), k = Math.min(.44 * this.steerK, 8.6 * grip * (.5 + .5 * this.steerK) / Math.max(1, v * v)); yT = Math.sign(this.st) * q ** (1 + .35 * smooth(6, 17, v)) * k * v;
      // hands off the stick it rolls on along the road by itself. The moment he steers, or points across the road, that help is gone
      const A = this.aid * (1 - smooth(.02, .20, q)) * (this.line ? 1 - smooth(.20, .38, Math.abs(this.psi)) : 0) * smooth(1, 4, v); yT += A * (kc * v + 1.9 * (sway - this.psi)) + (1 - A) * 1.5 * sway;
    } else { const want = clamp(inp.steer * (1.05 + .185 * V) / V + sway, -.42, .42); yT = (want - this.psi) * (V > 6 ? 3.3 : 2.2) + kc * V; if (v < 1) this.hd -= this.psi * 2 * dt; }
    this.lean = damp(this.lean, clamp(Math.atan(V * yT / G), -max, max) * (this.scr > .05 && yT * this.scs < 0 ? .3 : 1), mine ? 14 : 6.2, dt); this.yr = damp(this.yr, lerp(clamp(yT, -1.5, 1.5), G * Math.tan(this.lean) / V, smooth(2, 5, v)), mine ? 26 : 40, dt); const w = this.yawRate = this.yr; this.hd += w * dt; this.psi += (w - kc * v) * dt;
    this.wob = damp(this.wob, 0, 2.4, dt); this.push = damp(this.push || 0, 0, 2.2, dt); const slide = this.push * smooth(2, 10, this.v) + this.shim * .5, dv = this.v * Math.sin(this.psi) + slide; this.dv = dv; this.d += dv * dt; this.s += this.v * Math.cos(this.psi) / clamp(1 - P.k * this.d, .5, 1.5) * dt; this.odo += this.v * dt;
    { const sn = Math.sin(this.hd), cs = Math.cos(this.hd); this.x += (sn * this.v + cs * slide) * dt; this.z += (-cs * this.v + sn * slide) * dt; } if (this.touch(dt, inp, out)) return null;
    // ---- what the hands and eyes feel
    const slow = smooth(.2, 1, this.v) * (1 - smooth(1.6, 5, this.v)); this.feet = damp(this.feet, this.v < .9 && inp.gas < .1 ? 1 : 0, this.v < .9 ? 6 : 3.4, dt); this.tip = damp(this.tip || 0, slow * .040 * Math.sin(t * 3.3) - (this.v < .3 ? .045 * this.feet : 0), 5, dt); // a foot down, leaning on it
    const sv = clamp(w * 1.25 / V * 2.4 - (this.lean - old) / Math.max(dt, 1e-3) * (mine ? .012 : .045) + (mine && v < 3 ? this.st * .34 * (1 - v / 3) : 0) + this.wob * Math.sin(t * 31) * .10 + this.shim * .20 + slow * Math.sin(t * 4.1) * .05, -.46, .46); this.steer = damp(this.steer, sv, 16 + 20 * this.osc, dt); this.shake = damp(this.shake, this.rough * smooth(1, 9, this.v) * .9, 5, dt); this.dive = damp(this.dive, clamp(-a, -3, 8), 6, dt); this.buzz = damp(this.buzz, .10 + .34 * this.thr * smooth(2500, 8200, this.rpm) + .16 * smooth(2500, 8200, this.rpm) + .44 * smooth(5, 21, this.v) + .5 * this.osc + (this.limp ? .15 : 0), 6, dt);
    return null;
  }
  // kerbs, medians, walls: he slides along them. Only a full charge straight into one throws him off
  touch(dt, inp, out) {
    const hit = this.w.roam.bump(this, dt); this.scr = Math.max(0, (this.scr || 0) - dt); if (!this.solid) return false;
    if (hit > (this.kerbK ? 24 : 13) && this.free && this.ghost <= 0) { this.v = hit; this.tumble(null, -this.solid); out?.push({ type: 'crash', v: null, wall: 1, say: this.wtag === 'wall' ? 'Nabrak dinding terowongan.' : 'Nabrak trotoar.' }); return true; }
    if (!this.scr) out?.push({ type: 'scrape', k: clamp(hit / 5, .15, 1) }); if (hit > 2 && this.scr < .1) { this.shake = Math.max(this.shake, clamp(hit * .14, .3, 1.1)); this.wob = Math.max(this.wob, clamp(hit * .15, .3, 1)); this.jv -= .5; } this.scr = .25; this.scs = this.solid; this.v *= Math.exp(-dt * (this.kerbK ? .2 : .7)); this.lean *= Math.exp(-dt * 5); this.yr *= Math.exp(-dt * 8);
    if (Math.abs(this.v) < 1.6 && (inp.gas > .05 || inp.back > .05)) this.hd += (Math.abs(this.st) > .12 && this.free ? Math.sign(this.st) * Math.sign(this.v || 1) : this.solid) * 1.7 * dt; // nose against it: he pulls the front round
    return false;
  }
  // no reverse gear on a bebek: he walks it back, one foot after the other, with the bike rocking under him
  paddle(dt, inp, P, L, out) {
    const b = inp.gas > .05 ? 0 : inp.back || 0, load = 1 - .3 * this.load, k = Math.abs(Math.sin(this.ph)), was = Math.floor(this.ph / Math.PI), t = this.time; this.back = damp(this.back, b, 8, dt); this.feet = damp(this.feet, 1, 9, dt); this.thr = damp(this.thr, 0, 9, dt); this.hand = this.brk = this.cough = this.lift = this.osc = this.shim = this.cut = 0; this.gear = 1; this.heat = Math.max(0, this.heat - .035 * dt); if (this.limp && this.heat < .5) this.limp = 0; this.st = damp(this.st, inp.steer, 14, dt);
    let room = 9; for (const v of this.t.list) if (!v.off_ && v.f < 0 && v.f > -9 && Math.abs(v.g) < (v.wid + v.len * Math.abs(Math.sin(v.th - this.hd))) / 2 + .35) room = Math.min(room, -v.f - (v.len * Math.abs(Math.cos(v.th - this.hd)) + v.wid * Math.abs(Math.sin(v.th - this.hd))) / 2 - 1.05); // somebody right behind
    const go = b * load * (.32 + 1.20 * k * k) * smooth(0, .5, room - .05) * clamp(1 + P.g * Math.cos(this.psi) * 6, .3, 1.4); this.v += clamp(-go - this.v, -3 * dt, 3 * dt); if (b < .02 && this.v > -.04) this.v = 0; const v = this.v; if (room < .12 && b > .1 && !this.nudge) { this.nudge = 1; out?.push({ type: 'say', t: 'Mentok, ada kendaraan di belakang.' }); } else if (room > 1) this.nudge = 0;
    this.ph += (-v * Math.PI / .40 + b * .5) * dt; if (Math.floor(this.ph / Math.PI) !== was) { this.sd = -this.sd; out?.push({ type: 'step', side: this.sd, k: b }); }
    // turned bars swing the tail, the wrong way round as always when backing up
    const sway = Math.sin(this.ph) * (.25 + .75 * this.back), side = sway * .035, w = v / 1.15 * Math.tan((this.free ? this.st : inp.steer) * .72); this.hd += w * dt; this.psi += w * dt; { const sn = Math.sin(this.hd), cs = Math.cos(this.hd); this.x += (sn * v + cs * side) * dt; this.z += (-cs * v + sn * side) * dt; } this.dv = v * Math.sin(this.psi) + side; this.d += this.dv * dt; this.s = Math.max(.02, this.s + v * Math.cos(this.psi) * dt); this.touch(dt, inp, null);
    this.lean = damp(this.lean, 0, 5, dt); this.tip = damp(this.tip || 0, sway * .085 + Math.sin(t * 2.3) * .012, 7, dt); this.steer = damp(this.steer, inp.steer * .44 + Math.sin(this.ph + .7) * .13 * this.back + Math.sin(t * 5.3) * .02, 9, dt); this.yr = this.yawRate = 0; this.acc = 0; this.need = 0; this.rpm = damp(this.rpm, 1450, 5, dt); this.buzz = damp(this.buzz, .12, 5, dt); this.shake = damp(this.shake, 0, 5, dt); this.dive = damp(this.dive, 0, 5, dt); this.wob = damp(this.wob, 0, 3, dt); this.push = 0; this.jv += (-this.jy * 260 - this.jv * 14) * dt; this.jy += this.jv * dt; return null;
  }

  tumble(why, side) { this.crash = { t: 0, v0: this.v, side: side || (Math.random() < .5 ? -1 : 1), why }; this.thr = 0; }
  fall(dt) { const c = this.crash; c.t += dt; this.v = Math.max(0, this.v - 8.5 * dt); this.shove(this.v * dt, c.side * this.v * .10 * dt); this.w.roam.bump(this, dt); const k = smooth(0, .42, c.t); this.lean = lerp(this.lean, c.side * 1.38, 1 - Math.exp(-dt * 9)); this.steer = damp(this.steer, c.side * .5, 6, dt); this.shake = (1 - smooth(.2, 1.2, c.t)) * 1.6 * k; this.rpm = damp(this.rpm, 1450, 3, dt); this.thr = 0; this.brk = 1; this.yawRate = c.side * .5 * (this.v / 12); this.dive = 0; this.acc = 0; return null; }

  // ---- rides sensibly on its own: keeps left, follows, finds a way past on whichever side has room, stops where one has to
  auto(dt) {
    const L = this.w.path.look(this.s, this.L), H = hwOf(L), uni = L.uni, two = L.dual < .5 && !uni, wide = H > 5, l = this.t.list, cl = Math.cos, B = v => v.wrong ? -v.v : v.v; let vT = 12.5, lead = null, gap = 1e9;
    const inLane = d => { let g = 1e9, u = null; for (const v of l) { if (v.off_) continue; if (v.rdir !== 1) { if (!this.line || v.rdir || v.f < 0 || v.f > 26 || Math.abs(v.g) > (this.jam > 3 && v.v < .3 ? Math.abs(cl(v.th - this.hd)) * v.wid / 2 + Math.abs(Math.sin(v.th - this.hd)) * v.len / 2 + .4 : v.len / 2 + 1.2)) continue; const ds = v.f - v.wid / 2 - 1.2; if (ds < g) { g = Math.max(0, ds); u = { v: 0 }; } continue; } const ds = v.rs - v.len / 2 - 1; if (ds > -1 && ds < g && Math.abs(v.rd - d) < v.wid / 2 + .52) { g = ds; u = v; } } return [g, u]; };
    this.jam = this.v < .3 && !this.line ? (this.jam || 0) + dt : Math.max(0, (this.jam || 0) - dt * .5); // two who wait for each other in the middle of a junction: go round
    const g = this.seg, tn = this.nextTurn ? this.nextTurn.u ? 2 : this.nextTurn.turn || 0 : 0, togo = g ? g.s1 - this.s : 99; if (g && !g.edge && g.tu === undefined) g.tu = this.w.path.at(g.s1).th - this.w.path.at(g.s0).th; // keeps to the inside of a bend, and gets over in good time for a right turn
    const slow = L.free ? !g || g.tu === undefined ? 0 : g.u ? .4 : g.tu < -.5 ? -1.7 : g.tu > .5 ? .9 : 0 : two ? -H * .48 : uni ? -4.9 : wide ? -3.3 : -1.95, right = this.line && !two && tn > .6 && togo < 120, home = this.want ?? (right ? uni ? 4.7 : wide ? 3.2 : 1.7 : slow);
    let lo = -H + .55, hi = two ? -.5 : H - .6, wh = .10; if (this.dodge !== undefined) lo = this.dodge - .8; else if (L.free) lo = slow - .8, hi = slow + .8; else if (this.line && togo < 90 && Math.abs(tn) > .5) { const f = clamp((togo - 24) / 60, 0, 1); if (tn > 0) lo = lerp(Math.max(lo, home - .9), lo, f); else hi = lerp(Math.min(hi, home + 1.2), hi, f); wh = .2; } if (this.want !== undefined) { wh = 1.1; lo = Math.min(lo, this.want); }
    if (this.aiD === undefined || (this.aiT = (this.aiT || 0) - dt) < 0) {
      this.aiT = .16; let n = 0; for (const v of l) if (v.rdir === 1 && !v.off_ && v.rs > -16 && v.rs < 58) n = other(n, v.rs, v.rd, v.len / 2, v.wid / 2, B(v)); const q = this.me ??= { hl: .95, hw: .35 }, o = this.ow ??= {}; q.d = this.d; q.v = this.v; q.v0 = 12; const st = this.stopD ?? 99; thread(n, q, lo, hi, clamp(home, lo, hi), .34, Math.min(52, Math.max(3, st + 1)), .24, wh, o); this.aiD = o.cost > 55 ? this.d : o.d;
      this.sq = 99; for (const v of l) if (v.rdir === 1 && !v.off_ && v.rs > -v.len / 2 - 1 && v.rs < v.len / 2 + 7) { const sd = Math.abs(v.rd - this.d) - v.wid / 2 - .35; if (sd < .7 && sd > -.4) this.sq = Math.min(this.sq, Math.max(0, B(v)) + 3 + Math.max(0, sd) * 9); }
    }
    const dT = this.aiD; [gap, lead] = inLane(this.d);
    // in the middle of a turn: is anybody's bodywork where he is about to be?
    if (!this.line) { const M = this.jam > 3 ? .42 : .60, o = this.o2 ??= {}; for (const k of [8.4, 6.4, 4.6, 3, 1.6]) { this.w.path.at(this.s + k, o); const px = o.x + cl(o.th) * this.d, pz = o.z + Math.sin(o.th) * this.d; for (const v of l) { if (v.far > 16 || v.off_ || v.toll) continue; const sn = Math.sin(v.th), cs = cl(v.th), dx = px - v.x, dz = pz - v.z; if (Math.abs(dx * sn - dz * cs) < v.len / 2 + .8 && Math.abs(dx * cs + dz * sn) < v.wid / 2 + M) { const u = Math.max(0, v.v * cl(v.th - o.th)); if (k - 1.2 < gap) { gap = Math.max(0, k - 1.3); lead = { v: u }; } } } } }
    // stopped too close behind something that will not move, though there is room beside it: back off a step on foot, then round it
    if (this.line && this.v < .3 && lead && Math.abs(B(lead)) < .2 && gap < 1.5 && lead.rd !== undefined && Math.abs(lead.rd - dT) > lead.wid / 2 + .5) this.pin = (this.pin || 0) + dt; else if (!(this.bk > 0)) this.pin = 0; if (this.pin > 1.2) { this.pin = 0; this.bk = 1.8; } if ((this.bk = (this.bk || 0) - dt) > 0) return { steer: 0, gas: 0, brake: 0, back: .8 }; if (this.line && lead && lead.rd !== undefined && B(lead) < .5 && gap > .5 && gap < 4 && Math.abs(lead.rd - dT) > lead.wid / 2 + .5) return { steer: clamp((dT - this.d) * 1.6 - this.dv * .4, -1, 1), gas: this.v < 1.5 ? .34 : 0, brake: this.v > 2.2 ? .4 : 0 }; vT = Math.min(vT, this.sq ?? 99);
    if (this.jam > 7) { gap = 1e9; lead = null; this.ghost = Math.max(this.ghost, .6); } let lv = lead ? B(lead) : 0; this.mw = this.v < 1 && this.line && this.line.b - this.ls < 9 ? (this.mw || 0) + dt : 0; const stop = this.line ? this.t.stopAt({ v: this.v, d: this.d, wid: .7, len: 1.9, next: this.nextTurn, lane: undefined, me: 1, wt: this.mw }, this.line, this.ls, this.line.b - this.ls) - 1.2 : this.beyond(); this.stopD = stop; if (stop < gap) { gap = Math.max(0, stop); lv = 0; } if (this.halt !== undefined && this.halt < gap) { gap = Math.max(0, this.halt); lv = 0; } for (const p of this.w.foot || []) { const dx = p.x - this.x, dz = p.z - this.z, f = dx * Math.sin(this.hd) - dz * Math.cos(this.hd); if (f > 0 && f - 2 < gap && f < 26 && Math.abs(dx * Math.cos(this.hd) + dz * Math.sin(this.hd)) < 1.3 && !this.line) { gap = Math.max(0, f - 2); lv = 0; } } vT = Math.min(vT, this.limit ?? 99);
    const room = 1.2 + this.v * .8; let a = 1.7 * (1 - this.v / vT); if (gap < 90) a = Math.min(a, (gap - room) * .32 + (lv - this.v) * .85); if (gap < .5 && lv < .1) a = -3; const need = a + .00172 * this.v ** 2 + .12, gas = clamp((need + .12) / this.pull(this.v) * .88, 0, .84), brake = a < -.5 ? clamp(-a / 6, 0, 1) : 0; return { steer: clamp((dT - this.d) * .95 - this.dv * .50, -1, 1), gas: brake > 0 ? 0 : gas, brake };
  }
  // coming round a corner: anybody on the zebra where the next road begins?
  beyond() { const S = this.w.path.seg, n = S[S.indexOf(this.seg) + 1]; let g = 1e9; if (n?.edge) for (const c of n.line.haz) if (c.cross && c.s > n.e0 - 1 && c.s < n.e0 + 26) { const at = this.seg.s1 - this.s + c.s - n.e0 - 3; if (at > -.5 && c.cross.busy(c, { v: this.v, d: this.d, wid: .7, len: 1.9 })) g = Math.min(g, Math.max(0, at)); } return g; }

  // hands, bars and eyes: places the bike and the two cameras
  place(gfx, ck, view, dt) {
    const p = this.w.path.at(this.s, this.o), O = this.w.origin, r = ck.root, t = this.time, V = Math.abs(this.v), sp = smooth(1, 24, V), c = this.crash, th = this.hd, sh = this.shake, q = view.calm ?? 1, z = this.buzz * q, J = k => (Math.random() - .5) * k * z, jy = this.jy * q; const bump = (Math.sin(t * 47) * .5 + Math.sin(t * 31.7 + 1) * .5) * (.0022 * sp * q + .012 * sh) + Math.sin(t * 5.3) * .004 * sp * q, fall = c ? smooth(0, .5, c.t) : 0, roll = this.lean * (this.free ? .72 : 1) + (this.tip || 0) + this.shim * .055, lift = smooth(0, 1, this.lift);
    // the road is a little higher in the middle than along its kerbs
    const H = hwOf(this.L), e = this.line?.edge, far = Math.abs(this.d), D = !e ? H : e.two || far <= H ? far : this.d > H + e.med ? Math.abs(this.d - 2 * e.off) : H; this.cam_ = damp(this.cam_ ?? -.03, -.03 * Math.min(1.15, D / H), 10, dt); const hgt = (this.y || 0) + this.cam_, slope = p.g * Math.cos(this.psi); r.position.set(this.x - O.x, hgt - O.y + bump * .6 + jy * .9 + J(.0040) + lift * .055 + fall * .10, this.z - O.z); const pitch = Math.atan(slope) - this.dive * (this.dive < 0 ? .0105 : .0055) + lift * .085; r.rotation.set(pitch + J(.0016), -th, -roll - bump * .4 + J(.0024), 'YXZ'); r.updateMatrixWorld(true);
    const eye = (this.ey ??= V3()).set(Math.sin(t * 2.1) * .005 * sp - roll * .06, 1.41 - fall * .55 + bump + jy * .8 - .075 * smooth(14, 24, V), .19 - clamp(this.acc || 0, -5, 3) * .013 - .05 * smooth(14, 24, V)).applyMatrix4(r.matrixWorld), C = gfx.cam; if (c) eye.y = Math.max(eye.y, hgt - O.y + .30); C.position.copy(eye); this.nod = damp(this.nod || 0, this.v < -.02 || this.back > .1 ? .30 : 0, 4, dt); // looks down at his feet when walking it back
    // he looks where the bend goes, and his eyes stay calmer than the bars when it only weaves a little
    this.hy = damp(this.hy || 0, clamp(this.yawRate * .26, -.24, .24), 6, dt); this.ease = damp(this.ease || 0, this.psi * .22 * (1 - smooth(.08, .26, Math.abs(this.psi))), 7, dt);
    C.rotation.set(view.pitch + pitch * .85 + bump * .9 + jy * 1.3 - this.dive * .004 - this.nod + J(.0046) + (view.look?.y || 0), -th + this.ease - this.hy + J(.0036) + Math.sin(t * 1.7) * .004 * sp + (view.look?.x || 0), -roll * (c ? .8 : .55) - this.shim * .022 + J(.0048) + Math.sin(t * 53) * .004 * sh, 'YXZ');
    if (gfx.fov0) { this.wide = damp(this.wide || 0, smooth(4, 23, V) * .115 + clamp(this.acc || 0, -4, 2.3) * .006, 3, dt); C.fov = gfx.fov0 * (1 + this.wide * q); C.updateProjectionMatrix(); } C.updateMatrixWorld();
    const m = gfx.mirCam; m.position.copy((this.mp ??= V3()).set(0, 1.28, -.3).applyMatrix4(r.matrixWorld)); m.rotation.set(-pitch * .6 - .015, -th + Math.PI, roll * .8, 'YXZ'); m.updateMatrixWorld(); gfx.bike.copy(r.matrixWorld); gfx.fwd.set(Math.sin(th), 0, -Math.cos(th));
  }
}
