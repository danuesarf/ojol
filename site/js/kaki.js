// Off the bike: he gets down, walks wherever a pair of feet can go, and climbs on again. How he moves comes from Stride (sosok.js), where he may go from tapak.js,
// and the bike stands where he left it, in everybody's way if that is where he left it. What he gets down for is in antar.js.
import { T, V3, L_WORLD, U, clamp, damp, lerp, smooth } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { standar } from './bekal.js';
import { ambil, Sosok, JN as J } from './sosok.js';
import { Sikap, naik } from './sikap.js';
import { Tapak } from './tapak.js';
import { OWN, COAT } from './own.js';
import { KIND } from './mates.js';
import { foot, across } from './roam.js';
import { wrap } from './net.js';

const lin = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(x => x ** 2.2);
const OFF = .98, ON = .84, WIDE = .27, REACH = 2.5; // seconds to get down and to climb on, how much room he needs round him, and from how far he can go back to the bike
const N4 = [0, 0, 0, 0], NO = [-1, -1, -1, -1], _o = {}, _p = {}, ease = t => t * t * t * (t * (6 * t - 15) + 10);
export const OPEN = { arc: 0, edge: { tun: 0, off: 0, hw: 4, one: 0 }, a: 0, b: 1e9, len: 1e9, haz: [], turns: [], side: [], _look: { hw: 4, dual: 1, uni: 0 } }; // the bike left in the middle of a junction is on no road at all

export class Kaki {
  // o: game, sound, orders, folk, say(text, class, ms)
  constructor(o) {
    Object.assign(this, o); const g = this.g = o.game.g; this.c = o.game.city; this.st = ''; this.siap = 0; this.want = 0; this.x = this.z = this.y = 0; this.hd = this.yaw = 0; this.pitch = -.16; this.dist = 3.1; this.k = 0; this.t = 0; this.v = 0; this.inp = { x: 0, y: 0, run: 0, yaw: 0, pitch: 0 };
    this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.eye = { p: V3(), q: new T.Quaternion(), f: 60 }; this.q = new T.Quaternion(); this.v1 = V3(); this.v2 = V3(); this.at = V3(); this.n = { x: 0, z: 0 }; this.A = [0, 0, 0, 0]; this.B = [0, 0, 0, 0];
  }
  get on() { return this.st !== ''; }
  get walking() { return this.st === 'jalan'; }
  // the figure, his way of walking and the shaders, long before he needs them. Working them out takes a good part of a second, so it is done while the picture stands still
  async load() { if (this.ld) return; this.ld = 1; try { this.parts = await ambil(); } catch { this.ld = 0; } }
  build() { if (this.siap || !this.parts) return false; const g = this.g; this.s = new Sosok(g, this.parts); this.parts = null; this.s.hide(); this.S = this.s.S; this.a = this.S.actor; this.P = new Sikap(this.s.rest); this.W = new Sikap(this.s.rest); this.T = new Tapak(this.c); this.a.setGround((X, Z) => this.T.soft(this.x0 - X, this.z0 - Z)); this.x0 = this.z0 = 0; this.bay = new Batch(g, ...this.game.traffic.gelap, L_WORLD, ['iA'], 4); this.bay.mesh.renderOrder = 55; { const W = this.game.wreck; this.mb = {}; this.wb = new Batch(g, W.whl.g, W.tr.mat, L_WORLD, VA, 1, W.dep); this.stb = new Batch(g, standar(), W.tr.mat, L_WORLD, VA, 1, W.dep); this.punya(); } this.siap = 1; g.late([this.s.b.mesh, this.bay.mesh]); return true; }
  // the bike he owns, as it stands there: the same model as in an accident, but drawn for itself
  punya() { const W = this.game.wreck, my = OWN[this.game.bike], k = my ? my[0] : 'bebek'; return this.mb[k] ??= new Batch(this.g, W.wreckOf(k).g, W.tr.mat, L_WORLD, VA, 1, W.dep); }

  // ---- may he? Gives back why not
  why() {
    const G = this.game, R = G.rider, o = this.orders.o; if (G.mode !== 'ride' || R.crash || G.wreck?.on || G.cepat?.on || G.gerbang?.hand) return '-'; if (R.tun || R.y < -.4) return 'Jangan turun di terowongan.'; if (o?.type === 'orang' && this.orders.state === 'antar') return 'Penumpangnya masih duduk di belakang.'; if (Math.abs(R.v) > 6) return 'Berhenti dulu, baru turun.'; return '';
  }
  // the button: down, or back up
  tekan() {
    if (this.st === 'jalan') { if (this.dekat()) this.st = 'ke', this.wait = 0; else this.say?.(`Motornya ${Math.round(Math.hypot(this.park.x - this.x, this.park.z - this.z))} meter dari sini.`); return true; } if (this.on) return false; const w = this.why(); if (w) { if (w !== '-') this.say?.(w); return false; } if (!this.siap && !this.build()) { this.load(); this.say?.('Sebentar, standarnya macet.'); return false; } this.want = 1; return true;
  }
  dekat() { const P = this.park; return !!P && Math.hypot(P.x - this.x, P.z - this.z) < REACH; }

  // brakes first; the moment the bike stands he is off it
  ready(R) { if (this.why()) { this.want = 0; return; } if (!this.game.autopilot && this.game.inp.gas > .25 && this.want > .4) { this.want = 0; return; } this.want += .016; if (Math.abs(R.v) < .12) this.start(); }
  // where he puts his foot down. s: which side of the bike
  side(P, s, o) { const sn = Math.sin(P.hd), cs = Math.cos(P.hd); o.x = P.x + cs * .56 * s - sn * .08; o.z = P.z + sn * .56 * s + cs * .08; return o; }
  free(x, z) { if (this.T.d(x, z) < .24) return false; for (const v of this.game.traffic.list) if (v.far < 9 && v !== this.car && !v.off_) { const sn = Math.sin(v.th), cs = Math.cos(v.th), dx = x - v.x, dz = z - v.z; if (Math.abs(dx * sn - dz * cs) < v.len / 2 + .3 && Math.abs(dx * cs + dz * sn) < v.wid / 2 + .3) return false; } return true; }
  start() {
    const G = this.game, R = G.rider, T_ = this.T; this.want = 0; T_.sure(R.x, R.z); const P = { x: R.x, z: R.z, hd: R.hd, line: R.line, ls: R.ls, d: R.d, s: R.s, seg: R.seg, on: { ...R.on }, path: this.c.path }, a = this.side(P, -1, {}), b = this.side(P, 1, {}), s = this.free(a.x, a.z) ? -1 : this.free(b.x, b.z) ? 1 : 0; if (!s) { this.say?.('Sempit, nggak bisa turun di sini.'); return; }
    P.y = T_.h(R.x, R.z); this.park = P; this.sd = s; const L = s < 0 ? a : b; this.x = this.x0 = L.x; this.z = this.z0 = L.z; this.hd = this.yaw = R.hd; this.pitch = this.tilt(); this.a.reset(-R.hd); this.y = T_.soft(L.x, L.z); this.a.step(1 / 60, {}); this.run = false; this.v = 0; this.st = 'turun'; this.t = 0; this.k = 0; this.lt = 0; this.ps = 1; this.far = 0; this.wish = null; this.dress(); this.stand(P); this.g.cut = true; this.sound.standar?.(1); R.thr = R.brk = 0; this.see?.(true);
  }
  tilt() { return this.g.cam.aspect < 1 ? -.20 : -.17; }
  dress() { const c = COAT[this.game.job] ?? COAT.baru, L = lin(c); this.s.colour(L, !this.game.job || this.game.job === 'baru' ? [.022, .19, .055] : L.map(v => v * .75)); }
  // the bike as everybody else on the road meets it
  stand(P) { const tr = this.game.traffic, my = OWN[this.game.bike], v = this.car = tr.add(P.line || OPEN, P.line ? P.ls : 0, { kind: KIND[this.game.bike] || KIND.bebek, d: P.d, v: 0 }); v.ext = { n: '', step: q => { q.x = P.x; q.z = P.z; q.th = P.hd; q.y = P.y; q.v = q.dv = 0; q.jam = (q.jam || 0) + .016; q.ghost = this.st === 'turun' && this.t < .1 ? 1 : 0; } }; v.hide = v.mute = 1; v.who = ''; v.diam = 1; v.ext.step(v); v.ghost = 1; this.kind = my ? my[0] : 'bebek'; }

  // ---- one picture's worth
  tick(dt) {
    const G = this.game, R = G.rider, P = this.park, st = this.st; this.lt += dt; if (st === 'naik') this.inp.yaw = this.inp.pitch = 0; else this.look(dt, this.inp); this.T.follow(this.x, this.z); R.v = 0; R.ghost = Math.max(R.ghost, .5); R.time += dt; R.rpm = damp(R.rpm, 0, 6, dt);
    if (st === 'turun') { this.t = Math.min(1, this.t + dt / OFF); this.k = Math.min(1, this.k + dt / .92); this.a.step(dt, {}); this.sync(dt); const i = this.inp; if (this.t >= 1 || this.t > .9 && Math.hypot(i.x, i.y) > .3) { this.st = 'jalan'; this.t = 1; this.mixT = this.t; } }
    else if (st === 'jalan') { this.k = Math.min(1, this.k + dt / .9); this.walk(dt, this.inp); }
    else if (st === 'ke') { // on his own the last two steps to the bike
      const s = this.sd = this.pick(), L = this.side(P, s, _p), dx = L.x - this.x, dz = L.z - this.z, m = Math.hypot(dx, dz); this.wait += dt; if (m < .42 || this.wait > 1.1) { this.st = 'naik'; this.t = 1; this.lt = 0; this.W.read(this.s.walk(this.s.raw2 ??= new Float32Array(264))); this.from = V3(this.x0, 0, this.z0); this.sound.pop?.(); } else this.go(dt, dx / m, dz / m, m > 1.15, m > 1.15 ? .8 : 1.18); }
    else if (st === 'naik') { this.t = Math.max(0, this.t - dt / ON); this.k = Math.max(0, this.k - dt / .80); if (this.t <= .02 && this.k <= .02) { this.back(); return; } }
    // what the town goes by: where he is, and which way he looks
    const w = st === 'naik' || st === 'turun' ? smooth(.3, 1, this.t) : 1; R.x = lerp(P.x, this.x, w); R.z = lerp(P.z, this.z, w); R.hd = this.cy ?? this.yaw; R.y = 0; this.track(dt); this.pose(dt); this.tread(dt);
  }
  pick() { const P = this.park, dx = this.x - P.x, dz = this.z - P.z, r = dx * Math.cos(P.hd) + dz * Math.sin(P.hd), s = r > .05 ? 1 : -1; if (this.sd && this.st === 'ke' && this.wait > 0) return this.sd; const L = this.side(P, s, _o); return this.T.d(L.x, L.z) > .2 ? s : -s; }
  sync(dt) { const a = this.a.position, x = this.x0 - a.x, z = this.z0 - a.z; this.v = dt > 0 ? Math.hypot(x - this.x, z - this.z) / dt : 0; this.x = x; this.z = z; this.hd = -this.a.facing; this.y = a.y; }

  // the stick, seen from where the camera looks
  walk(dt, i) { if (this.tahan > 0) { this.tahan -= dt; this.run = false; this.go(dt, 0, 0); return; } const s = this.s.lib.stickMotion(i.x, i.y, this.run); if (!s.right && !s.forward) { this.run = false; this.go(dt, 0, 0); return; } const c = Math.cos(this.yaw), n = Math.sin(this.yaw); this.go(dt, s.right * c + s.forward * n, s.right * n - s.forward * c, s.run, s.effort); }
  // a wish, and what the walls leave of it. wx, wz: which way, in the world
  go(dt, wx, wz, run = false, effort = 1) {
    const T_ = this.T, n = this.n; let on = wx || wz; if (on) {
      const L = .32 + Math.min(this.v, 5) * .20; for (const f of [.5, 1]) { const px = this.x + wx * L * f, pz = this.z + wz * L * f, d = T_.d(px, pz); if (d > WIDE + .10) continue; T_.out(px, pz, n); if (!n.x && !n.z) T_.out(this.x, this.z, n); const into = wx * n.x + wz * n.z; if (into < 0) { const k = smooth(WIDE + .10, WIDE - .04, d); wx -= n.x * into * k; wz -= n.z * into * k; } }
      // against a bike or a car he does not push: round the nearer end of it
      const h = this.hal; if (h && (h.t -= dt) > 0) { const into = wx * h.x + wz * h.z; if (into < -.05) { wx -= h.x * into; wz -= h.z * into; if (Math.hypot(wx, wz) < .5) { wx = h.u; wz = h.w; } } }
      const m = Math.hypot(wx, wz); if (m < .34) on = 0; else { wx /= m; wz /= m; if (m < .8) effort *= lerp(.75, 1, (m - .34) / .46); } if (T_.semak(this.x, this.z)) { run = false; effort = Math.min(effort, .8); this.rustle(dt); }
    }
    this.run = !!(on && run); this.wish = on ? [wx, wz] : null; this.a.step(dt, on ? { x: -wx, z: -wz, run, effort } : {}); const x1 = this.x, z1 = this.z; this.sync(dt); this.block(x1, z1, dt);
  }
  // whatever the feet came up with, he does not end up inside anything
  block(x1, z1, dt) {
    const T_ = this.T, n = this.n; let x = this.x, z = this.z; for (let i = 0; i < 3; i++) { const d = T_.d(x, z); if (d >= WIDE) break; T_.out(x, z, n); if (!n.x && !n.z || d < .02) { x = x1; z = z1; break; } x += n.x * (WIDE - d) * 1.02; z += n.z * (WIDE - d) * 1.02; }
    const box = (bx, bz, th, l, w) => { const sn = Math.sin(th), cs = Math.cos(th), dx = x - bx, dz = z - bz, f = dx * sn - dz * cs, g = dx * cs + dz * sn, a = l + WIDE - Math.abs(f), b = w + WIDE - Math.abs(g); if (a <= 0 || b <= 0) return null; const H = this.hal ??= {}; H.t = .2; if (a < b) { const s = Math.sign(f) || 1, k = Math.sign(g) || 1; x += sn * s * a; z -= cs * s * a; H.x = sn * s; H.z = -cs * s; H.u = cs * k; H.w = sn * k; return [H.x, H.z, a]; } const s = Math.sign(g) || 1, k = Math.sign(f) || 1; x += cs * s * b; z += sn * s * b; H.x = cs * s; H.z = sn * s; H.u = sn * k; H.w = -cs * k; return [H.x, H.z, b]; };
    if (this.st !== 'ke') box(this.park.x, this.park.z, this.park.hd, .86, .20); // his own bike
    for (const v of this.game.traffic.list) { if (v === this.car || v.toll || v.off_ || !(v.far < 9) || v.ghost) continue; const q = box(v.x, v.z, v.th + (v.yaw || 0), v.len / 2, v.wid / 2); if (!q) continue; const u = (Math.sin(v.th) * q[0] - Math.cos(v.th) * q[1]) * v.v; this.kena(v, u, q); }
    for (const a of this.folk?.list || []) { const dx = x - a.x, dz = z - a.z, m = Math.hypot(dx, dz); if (m < .46 && m > .01) { x += dx / m * (.46 - m) * .6; z += dz / m * (.46 - m) * .6; } }
    if (x !== this.x || z !== this.z) { const p = this.a.position; p.x = this.x0 - x; p.z = this.z0 - z; this.x = x; this.z = z; } void dt;
  }
  // somebody's bumper. u: how fast it comes at him
  kena(v, u, q) {
    const G = this.game, t = G.t; if (u > 4.3 && this.st === 'jalan') { G.traffic.co?.take(v); G.ev.push({ type: 'crash', v, kaki: 1, front: false, end: true, side: Math.sign(q[0] * Math.cos(this.hd) + q[1] * Math.sin(this.hd)) || 1, ram: true, face: true, say: 'Ketabrak waktu jalan kaki.' }); return; }
    if (u > .3) { G.traffic.co?.take(v); v.v = Math.min(v.v, .4); v.daze = 1.4; } if (u > .9 && !(this.told > t)) { this.told = t + 2.5; G.ev.push({ type: 'bump', v }); }
  }

  // ---- where that is on the map of roads, without laying anything out anew
  track(dt) {
    const R = this.game.rider, l = R.line, g = R.seg; if (l && g?.edge) { foot(l, R.x, R.z, R.ls, _o, l.a, l.b); R.ls = _o.s; R.d = _o.d; R.rh = _o.th; R.psi = wrap(R.hd - _o.th); R.s = clamp(g.s0 + _o.s - g.e0, g.s0 + .02, g.s1 - .02); this.c.path.look(R.s, R.L); }
    R.jalan = this.v > .4 ? this.hd : R.rh ?? this.hd; const hw = R.L.hw || 4.25; R.tepi = !l ? this.y > .08 : R.d < -hw - .12 || R.d > hw + .12 && (l.edge.two || R.d < hw + 2 * l.edge.med - .1 || R.d > across(l.edge) + .1);
    // he has wandered over to another street altogether: from now on it is that one
    if ((this.far = (this.far || 0) + dt) < .8 || this.st !== 'jalan') return; this.far = 0; const off = l ? Math.max(0, -hw - R.d, R.d - across(l.edge)) : 0, end = l && (R.ls < l.a + .5 || R.ls > l.b - .5); if (off < 16 && !end) return; const k = this.c.kerb(this.x, this.z); if (!k || k.line === l || k.line === l?.back || k.d > 14 || k.d > off - 6 && !end) return; const y = R.hd; R.hd = k.line.at(k.s, _o).th; Object.assign(R.on, { l: k.line, s: k.s, z: null, from: null }); this.c.roam.follow(R); R.hd = y;
  }
  // how the traffic and the rest of the town see him
  get pace() { return this.st === 'jalan' ? this.v : 0; }
  they(blind) { const M = blind ? this.b_ ??= Object.create(this.game.rider) : this.n_ ??= Object.create(this.game.rider); M.crash = this.c_ ??= { t: 9, v0: 0 }; if (blind) M.line = null; return M; }

  // ---- what he looks like doing it
  pose(dt) {
    const S = this.s, P = this.park, gy = (r, b) => { const sn = Math.sin(P.hd), cs = Math.cos(P.hd); return clamp(this.T.h(P.x + cs * r - sn * b, P.z + sn * r + cs * b) - P.y, -.2, .3); }; if (this.st === 'turun') { naik(this.P, this.t, this.sd, gy).carry(P.hd, P.x - this.x0, P.y, P.z - this.z0); const w = smooth(.80, 1, this.t); if (w > 0) { S.walk(); this.P.mix(this.W.read(S.v.value), w); } this.P.run().write(S.v.value); }
    else if (this.st === 'naik') { naik(this.P, this.t, this.sd, gy).carry(P.hd, P.x - this.x0, P.y, P.z - this.z0); const w = 1 - smooth(0, .26, this.lt); if (w > 0) this.P.mix(this.W, w); this.P.run().write(S.v.value); }
    else { S.walk(); this.over?.(this.W, S.v.value, dt); }
  }
  // his soles on the ground: a step is heard as it lands
  tread(dt) { if (this.st === 'naik') return; const v = this.s.v.value, f = this.fy ??= [1, 1], R = this.s.rest; for (const [i, j] of [[0, J.footL], [1, J.footR]]) { const r = R[j], o = j * 12, y = v[o + 4] * r.x + v[o + 5] * r.y + v[o + 6] * r.z + v[o + 7] - this.y - r.y; if (f[i] > .055 && y <= .03 && this.v > .3) { this.sound.tapak?.(i ? .3 : -.3, clamp(this.v / 4.6, .25, 1), this.game.rider.tepi ? 1 : 0, this.game.wet); f[i] = 0; } else if (y > .055) f[i] = y; } void dt; }
  rustle(dt) { if ((this.rt = (this.rt || 0) - dt) < 0 && this.v > .3) { this.rt = .32; this.sound.semak?.(); } }

  // ---- the eye
  look(dt, i) {
    const S = this.sorot; if (S) { /* something changes hands: seen from beside, so that both are in the picture */ i.yaw = i.pitch = 0; const th = Math.atan2(S.x - this.x, -(S.z - this.z)); if (S.s === undefined) { const mx = (this.x + S.x) / 2, mz = (this.z + S.z) / 2, d = wrap(this.yaw - th) < 0 ? -1 : 1, a = this.ruang(mx, mz, th + .86 * d, 3), b = this.ruang(mx, mz, th - .86 * d, 3); S.s = a > 2.4 || a >= b ? d : -d; } const to = wrap(th + .86 * S.s - this.yaw); this.yaw = wrap(this.yaw + to * (1 - Math.exp(-4.2 * dt))); this.pitch = damp(this.pitch, -.13, 4, dt); this.lookT = .5; return; }
    if (i.yaw || i.pitch) { this.yaw = wrap(this.yaw + i.yaw); this.pitch = clamp(this.pitch + i.pitch, -1.0, .42); this.lookT = 1.15; i.yaw = i.pitch = 0; } else this.lookT = Math.max(0, (this.lookT || 0) - dt);
    if (!this.lookT && this.v > .5 && this.wish) { const d = wrap(this.hd - this.yaw), a = Math.abs(d), k = smooth(2.9, 2.2, a) * smooth(0, .35, a); /* the view comes round behind him, no faster than one turns one's head: stick to the side is a wide bend, not a spin */ this.yaw = wrap(this.yaw + clamp(d * (.35 + .20 * this.v), -1.25, 1.25) * k * dt); this.pitch = damp(this.pitch, this.tilt(), .9, dt); }
  }
  place(o, ck, view, dt) { if (this.k >= 1) return; const R = this.game.rider, P = this.park, x = R.x, z = R.z, h = R.hd, l = R.lean; R.x = P.x; R.z = P.z; R.hd = P.hd; R.lean = 0; R.place(o, ck, view, dt); R.x = x; R.z = z; R.hd = h; R.lean = l; }
  view(o, dt) {
    const C = o.cam, O = this.c.origin, E = this.eye, a = C.aspect, w = smooth(.62, 1.45, a), T_ = this.T; if (this.k < 1) { E.p.copy(C.position); E.q.copy(C.quaternion); E.f = C.fov; }
    // third person: behind him, and round whatever wall is there
    const run = smooth(2, 5, this.v), full = lerp(3.15, 3.7, w) + .35 * run - (this.sorot ? .35 : 0), fov = lerp(60, 46, w) + 4 * run, u = this.st === 'turun' ? smooth(.35, 1, this.t) : this.st === 'naik' ? smooth(.2, 1, this.t) : 1, X0 = lerp(this.park.x, this.x, u), Z0 = lerp(this.park.z, this.z, u), sr = this.sr = damp(this.sr || 0, this.sorot ? .5 : 0, 5, dt); if (this.sorot) this.so = this.sorot; const X = this.so ? lerp(X0, this.so.x, sr) : X0, Z = this.so ? lerp(Z0, this.so.z, sr) : Z0, at = this.at, k = 1 - Math.exp(-dt * 14); if (!this.fx || Math.hypot(at.x - X, at.z - Z) > 4) { at.set(X, this.y, Z); this.fx = 1; this.fy_ = this.y; } this.fy_ = damp(this.fy_, this.y, 7, dt); at.x += (X - at.x) * k; at.z += (Z - at.z) * k; at.y = this.fy_ + 1.85 - lerp(.31, .235, w) * 2 * Math.tan(fov * Math.PI / 360) * (this.dist || full); /* his helmet always at the same height in the picture */
    if (this.st === 'naik') this.yaw = wrap(this.yaw + wrap(this.park.hd - this.yaw) * (1 - Math.exp(-3.2 * dt))); const y = this.yaw, sn = Math.sin(y), cs = Math.cos(y), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); let D = full; { const st = .14; for (let q = .35; q < full + .2; q += st) { const px = at.x - sn * q * cp, pz = at.z + cs * q * cp; if (this.tutup(px, pz, sn, cs)) { D = Math.max(.75, q - .28); break; } } } this.dist = D < this.dist ? damp(this.dist, D, 16, dt) : damp(this.dist, D, 2.6, dt); const d = this.dist;
    let cx = at.x - sn * d * cp, cz = at.z + cs * d * cp, cy = at.y - d * sp; cy = Math.max(cy, T_.h(cx, cz) + .32); C.position.set(cx - O.x, cy - O.y, cz - O.z); C.rotation.set(Math.atan2(at.y - cy, Math.max(.05, d * cp)), -y, 0, 'YXZ'); C.fov = fov;
    if (this.k < 1) { const e = ease(this.k), p = this.v1.copy(C.position); C.position.lerpVectors(E.p, p, e); C.position.y += .22 * Math.sin(Math.PI * e); this.q.copy(C.quaternion); C.quaternion.slerpQuaternions(E.q, this.q, smooth(0, 1, this.k)); C.fov = lerp(E.f, fov, e); } C.updateProjectionMatrix(); C.updateMatrixWorld(); const f = this.v2.set(0, 0, -1).applyQuaternion(C.quaternion); this.cy = Math.atan2(f.x, -f.z); o.fwd.set(f.x, 0, f.z).normalize(); o.shutter = 1 / 500;
    // nobody's boot in the lens
    { const K = this.folk && (this.folk.lensa ??= [0, 0, 0, 0]); if (K) { K[0] = C.position.x + O.x; K[1] = C.position.z + O.z; K[2] = at.x; K[3] = at.z; } }
    for (const v of this.game.traffic.list) { if (v === this.car || v.toll) continue; if (v.hidK) { v.hide = 0; v.hidK = 0; } if (v.far > 12) continue; const s1 = Math.sin(v.th), c1 = Math.cos(v.th); for (const q of [1, .72, .45]) { const px = lerp(at.x, C.position.x + O.x, q) - v.x, pz = lerp(at.z, C.position.z + O.z, q) - v.z; if (Math.abs(px * s1 - pz * c1) < v.len / 2 + .28 && Math.abs(px * c1 + pz * s1) < v.wid / 2 + .28) { if (!v.hide) { v.hide = 1; v.hidK = 1; } break; } } }
    o.aimSun(this.v1.set(X - O.x, this.y - O.y, Z - O.z), this.w1 ??= V3()); this.w1.set(X - O.x + f.x * 16, 0, Z - O.z + f.z * 16); return this.luar = this.k > .035;
  }
  // how far back from there a camera gets, looking along y
  ruang(x, z, y, most) { const sn = Math.sin(y), cs = Math.cos(y); for (let q = .35; q < most; q += .14) if (this.tutup(x - sn * q, z + cs * q, sn, cs)) return q; return most; }
  // a wall there, or only a pole?
  tutup(x, z, sn, cs) { const T_ = this.T; if (!T_.tinggi(x, z)) return false; let n = 0; for (const r of [-.6, -.4, .4, .6]) if (T_.tinggi(x + cs * r, z + sn * r) || T_.tinggi(x + cs * r - sn * .2, z + sn * r + cs * .2) || T_.tinggi(x + cs * r + sn * .2, z + sn * r - cs * .2)) n++; return n > 1; }

  // ---- drawn along with everything else
  draw() {
    if (!this.siap) return; if (!this.on) { if (this.shown) { this.shown = 0; this.s.hide(); this.bay.begin(); this.bay.end(); this.motor(0); } return; } this.shown = 1; const O = this.c.origin, C = this.g.cam, S = this.s, G = this.game; if (G.wreck?.on || !this.luar) S.hide(); else {
      this.m.makeTranslation(this.x0 - O.x, -O.y, this.z0 - O.z); const H = this.v1, v = S.v.value, r = S.rest[J.head], o = J.head * 12; H.set(v[o] * r.x + v[o + 1] * r.y + v[o + 2] * r.z + v[o + 3], v[o + 4] * r.x + v[o + 5] * r.y + v[o + 6] * r.z + v[o + 7] + .1, v[o + 8] * r.x + v[o + 9] * r.y + v[o + 10] * r.z + v[o + 11]).applyMatrix4(this.m); S.A[3] = this.v * Math.cos(this.hd - (this.cy ?? this.yaw)); if (H.distanceTo(C.position) < .46) S.hide(); else S.draw(this.m); }
    this.motor(this.luar ? 1 : 0); this.shade();
  }
  // his motorbike on its stand
  motor(on) {
    const k = this.kind || 'bebek', b = this.punya(), w = this.wb, d = this.stb; if (this.lastB && this.lastB !== b) { this.lastB.begin(); this.lastB.end(); } this.lastB = b; b.begin(); w.begin(); d.begin(); if (on) { const P = this.park, O = this.c.origin, my = OWN[this.game.bike], M = this.m, fr = this.game.traffic.M[k]?.wheels?.[0], fz = fr?.z ?? -.62, fR = fr?.r ?? .285, l = .152 * (this.st === 'turun' ? smooth(.58, .86, this.t) : this.st === 'naik' ? smooth(.45, .75, this.t) : 1), A = this.A, B = this.B; M.makeRotationFromEuler(this.e.set(0, -P.hd, l)); M.setPosition(P.x - O.x, P.y - O.y - .004, P.z - O.z); A.splice(0, 4, ...lin(my ? my[2] : 0x2c2a28), 0); B.splice(0, 4, ...lin(my ? my[1] : 0x6e1512), .3); b.push(M.elements, A, B, N4, NO); if (l > .1) d.push(M.elements, A, B, N4, NO); M.multiply(this.m2.makeTranslation(0, fR, fz)).multiply(this.m2.makeScale(fR * (fr?.w || 1), fR, fR)); A.splice(0, 4, .55, .56, .58, 0); w.push(M.elements, A, B, N4, NO); } for (const q of [b, w, d]) { q.mark(); q.end(); }
  }
  // the dark patch under him and under the bike, where the chip draws no shadows of its own
  shade() {
    const b = this.bay, O = this.c.origin, S = U.uSunDir.value, a = this.sa ??= [0, 0, 0, 0], put = (x, y, z, th, w, l, soft, k) => { this.m.makeRotationY(-th); this.m.scale(this.v1.set(w, 1, l)); this.m.setPosition(x - O.x, y - O.y + .022, z - O.z); a[0] = w / 2; a[1] = l / 2; a[2] = soft; a[3] = k; b.push(this.m.elements, a); }; b.begin(); const P = this.park; put(P.x, P.y, P.z, P.hd, .95, 2.2, .42, .50); if (!this.game.wreck?.on && this.st !== 'naik') { put(this.x, this.y, this.z, this.hd, .80, .72, .36, .42); if (this.g.q.plain) { const h = Math.hypot(S.x, S.z), len = Math.min(2.6, 1.7 * h / Math.max(.12, S.y)), k = .34 * smooth(.04, .3, S.y) * (1 - U.uNight.value) * (1 - .8 * smooth(.1, .5, U.uWet.value)); if (k > .02 && h > .05) put(this.x - S.x / h * len * .46, this.y, this.z - S.z / h * len * .46, Math.atan2(-S.x, S.z), .74, len + .5, .34, k); } } b.end();
  }

  // ---- back in the saddle
  back() {
    const G = this.game, R = G.rider, P = this.park; this.off(); R.x = P.x; R.z = P.z; R.hd = P.hd; R.v = 0; R.lean = R.steer = R.st = R.yr = 0; R.ghost = 1.4; R.feet = 1; R.free = true; Object.assign(R.on, P.on); if (this.c.path === P.path) { R.seg = P.seg; R.line = P.line; R.ls = P.ls; R.s = P.s; R.d = P.d; } R.where(); G.g.cut = true; this.sound.standar?.(0); this.see?.(false); this.naik_?.();
  }
  off() { const G = this.game, R = G.rider, L = G.traffic.list, i = L.indexOf(this.car); if (i >= 0) L.splice(i, 1); for (const v of L) if (v.hidK) v.hide = v.hidK = 0; this.car = null; this.st = ''; this.tahan = 0; this.sorot = null; this.sr = 0; this.want = 0; this.k = 0; this.fx = 0; this.cy = undefined; if (this.folk) this.folk.lensa = null; R.jalan = undefined; R.tepi = false; R.rpm = 1450; }
  // wherever he was: put back on the bike without a word (after an accident, or when the ride ends)
  home() { if (!this.on) { this.want = 0; return; } this.back(); }
  reset() { this.want = 0; if (!this.on) return; this.off(); this.see?.(false); this.draw(); }
}
void DEV; void wrap;
