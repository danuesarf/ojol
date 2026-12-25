// Off the bike: he gets down, walks wherever a pair of feet can go, and climbs on again. How he moves comes from Stride (sosok.js), where he may go from tapak.js,
// and the bike stands where he left it, in everybody's way if that is where he left it. What he gets down for is in antar.js.
import { T, V3, L_WORLD, U, clamp, damp, lerp, smooth } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { standar } from './bekal.js';
import { ambil, Sosok, JN as J } from './sosok.js';
import { Diri } from './diriku.js';
import { Sikap, naik } from './sikap.js';
import { Tapak } from './tapak.js';
import { OWN, COAT } from './own.js';
import { KIND } from './mates.js';
import { foot, across } from './roam.js';
import { wrap } from './net.js';
import { ambilJurus } from './jurus.js';
import { Aksi, Kam } from './aksi.js';
import { Percik, Hembus } from './percik.js';
import { Panggil } from './panggil.js';
import { Laga } from './laga.js';

const lin = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(x => x ** 2.2);
const OFF = .98, ON = .84, WIDE = .27, REACH = 2.5; // seconds to get down and to climb on, how much room he needs round him, and from how far he can go back to the bike
const E3 = V3(), N4 = [0, 0, 0, 0], NO = [-1, -1, -1, -1], _o = {}, _p = {}, ease = t => t * t * t * (t * (6 * t - 15) + 10);
export const OPEN = { arc: 0, edge: { tun: 0, off: 0, hw: 4, one: 0 }, a: 0, b: 1e9, len: 1e9, haz: [], turns: [], side: [], _look: { hw: 4, dual: 1, uni: 0 } }; // the bike left in the middle of a junction is on no road at all

export class Kaki {
  // o: game, sound, orders, folk, say(text, class, ms)
  constructor(o) {
    Object.assign(this, o); const g = this.g = o.game.g; this.c = o.game.city; this.st = ''; this.siap = 0; this.want = 0; this.x = this.z = this.y = 0; this.hd = this.yaw = 0; this.pitch = -.16; this.dist = 3.1; this.k = 0; this.t = 0; this.v = 0; this.inp = { x: 0, y: 0, run: 0, yaw: 0, pitch: 0, lari: 0 }; this.napas = 1; this.nT = 0; this.lambat = 0; this.lj = 0; this.kam = new Kam(); this.sus = new Kam(); this.dorong = 0; this.nk = null;
    this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.eye = { p: V3(), q: new T.Quaternion(), f: 60 }; this.q = new T.Quaternion(); this.v1 = V3(); this.v2 = V3(); this.at = V3(); this.n = { x: 0, z: 0 }; this.A = [0, 0, 0, 0]; this.B = [0, 0, 0, 0];
  }
  get on() { return this.st !== ''; }
  get walking() { return this.st === 'jalan'; }
  // the figure, his way of walking and the shaders, long before he needs them. Working them out takes a good part of a second, so it is done while the picture stands still
  async load() { if (this.ld) return; this.ld = 1; try { [this.parts, this.J] = await Promise.all([ambil(), ambilJurus()]); } catch { this.ld = 0; } }
  build() { if (this.siap || !this.parts) return false; const g = this.g; this.s = new Sosok(g, this.parts); this.parts = null; this.s.hide(); this.S = this.s.S; this.a = this.S.actor; this.P = new Sikap(this.s.rest); this.W = new Sikap(this.s.rest); this.T = new Tapak(this.c); this.a.setGround((X, Z) => this.T.soft(this.x0 - X, this.z0 - Z)); this.x0 = this.z0 = 0; this.gerak = new Aksi(this); this.panggil = new Panggil(this); this.laga = new Laga(this); this.perc = new Percik(g); this.hemb = new Hembus(g); this.bay = new Batch(g, ...this.game.traffic.gelap, L_WORLD, ['iA'], 4); this.bay.mesh.renderOrder = 55; { const W = this.game.wreck; this.mb = {}; this.wb = new Batch(g, W.whl.g, W.tr.mat, L_WORLD, VA, 1, W.dep); this.stb = new Batch(g, standar(), W.tr.mat, L_WORLD, VA, 1, W.dep); this.punya(); } this.siap = 1; { const ck = this.game.ck, d = this.diri = new Diri(g, this.s, ck); g.late([d.mesh, ...this.s.meshes, this.bay.mesh, ...this.perc.meshes, this.hemb.m]).then(() => ck.pakai(d)); } return true; }
  // the bike he owns, as it stands there: the same model as in an accident, but drawn for itself
  punya() { const W = this.game.wreck, my = OWN[this.game.bike], k = my ? my[0] : 'bebek'; return this.mb[k] ??= new Batch(this.g, W.wreckOf(k).g, W.tr.mat, L_WORLD, VA, 1, W.dep); }

  // ---- may he? Gives back why not
  why() {
    const G = this.game, R = G.rider, o = this.orders.o; if (G.mode !== 'ride' || R.crash || G.wreck?.on || G.cepat?.on || G.gerbang?.hand) return '-'; if (R.tun || R.y < -.4) return 'Jangan turun di terowongan.'; if (o?.type === 'orang' && this.orders.state === 'antar') return 'Penumpangnya masih duduk di belakang.'; if (Math.abs(R.v) > 6) return 'Berhenti dulu, baru turun.'; return '';
  }
  // the button: down, or back up
  tekan() {
    if (this.laga?.sibuk) { this.say?.('Kelarin dulu urusannya.'); return false; } if (this.st === 'jalan') { if (this.tahan > 0) return false; if (!this.dekat()) return this.panggil.mulai(); this.anc = this.ancang(); if (this.gerak.on) this.gerak.lepas(this.inp); this.st = 'ke'; this.wait = 0; return true; } if (this.on) return false; const w = this.why(); if (w) { if (w !== '-') this.say?.(w); return false; } if (!this.siap && !this.build()) { this.load(); this.say?.('Sebentar, standarnya macet.'); return false; } this.want = 1; return true;
  }
  dekat() { const P = this.park; if (!P || P.kosong || this.panggil?.on) return false; const d = Math.hypot(P.x - this.x, P.z - this.z); return d < REACH || d < 7.5 && !!this.ancang(); }
  // onto it in one leap, from wherever he stands: straight at it, and off the ground some two and a half metres before. Is there a clear run?
  ancang() {
    const P = this.park, T_ = this.T; if (!this.J?.k.naikS) return null; const dx = P.x - this.x, dz = P.z - this.z, d = Math.hypot(dx, dz); if (d > 7.5) return null; const at = T_.atas; let ok = true; for (let q = .25; q < d - .5 && ok; q += .25) { T_.atas = d - q < 2.7 ? 1 : 0; /* a hedge or a rail in the last bit is simply jumped */ if (T_.d(this.x + dx / d * q, this.z + dz / d * q) < .18) ok = false; } T_.atas = at; return ok ? { d } : null;
  }
  // off the ground: over the tail if he comes from behind, otherwise one leg over the saddle, turning in the air as far as it takes
  terbang() {
    const P = this.park, sn = Math.sin(P.hd), cs = Math.cos(P.hd), wx = this.x - P.x, wz = this.z - P.z, rx = wx * cs + wz * sn, rz = wz * cs - wx * sn, S = this.P, k = this.J.k, belakang = rz > 1.1 && Math.abs(rx) < .8 * rz, c = belakang ? k.naikB : k.naikS, m = !belakang && rx > 0; let b = 1e9, n = null; for (let t = 0; t <= .13; t += .02) { this.J.ke(c, t, S, null, m); const d = Math.hypot(S.p.x - rx, S.p.z - rz); if (d < b) { b = d; const f = E3.set(0, 0, -1).applyQuaternion(S.q[0]); n = { c, m, t, t0: t, ex: rx - S.p.x, ez: rz - S.p.z, ey: wrap(this.hd - P.hd - Math.atan2(f.x, -f.z)) }; } }
    n.lama = lerp(.24, .36, smooth(.3, 1.4, b + Math.abs(n.ey) * .5)); this.nk = n; this.st = 'naik'; this.t = 1; this.lt = 0; this.gerak.baru = [.10, .12]; this.sound.lompat?.(); this.sound.desir?.(.6); this.kam.hentak(-.07, 5, 0); this.jejak(-.1, .8); this.hemb0 = 1.1;
  }
  basah() { return U.uWet.value > .22; }
  // the bike goes for a ride of its own (panggil.js): nobody bumps into it while it does
  lepasMotor() { const L = this.game.traffic.list, i = L.indexOf(this.car); if (i >= 0) L.splice(i, 1); this.car = null; }
  parkirBaru(l, s, d, hd) { const o = l.at(s, {}), P = this.park; Object.assign(P, { line: l, ls: s, d, s: 0, seg: null, path: null, baru: 1, on: { l, s, z: null, from: null } }); P.x = o.x + Math.cos(o.th) * d; P.z = o.z + Math.sin(o.th) * d; P.hd = hd; P.y = this.T.h(P.x, P.z); this.stand(P); this.car.ghost = 0; this.stdT = 0; }

  // brakes first; the moment the bike stands he is off it
  ready(R) { if (this.why()) { this.want = 0; return; } if (!this.game.autopilot && this.game.inp.gas > .25 && this.want > .4) { this.want = 0; return; } this.want += .016; if (Math.abs(R.v) < .12) this.start(); }
  // on his own two feet and nothing else: there is no bike of his any more. He stands on the verge next to where he was
  tanpa() {
    if (!this.siap && !this.build()) return false; if (!this.on) { this.start(1); if (!this.on) return false; } this.st = 'jalan'; this.t = this.k = this.lt = 1; this.lepasMotor(); const P = this.park, l = P.line, T_ = this.T; let b = null; if (l && !l.arc && !l.edge.tun) for (let q = 0; q < 26; q++) { const s = clamp(P.ls + (q & 1 ? 1 : -1) * (q >> 1) * .8, l.a + 2, l.b - 2), o = l.at(s, _o); for (const a of [1.2, 1.9, 2.7]) { const d = -l.edge.hw - a, x = o.x + Math.cos(o.th) * d, z = o.z + Math.sin(o.th) * d, k = Math.min(.9, T_.d(x, z)) - q * .02 - a * .03; if (!b || k > b.k) b = { k, x, z, th: o.th }; } }
    const hd = b ? b.th : P.hd; if (b && b.k > .1) this.taruh(b.x, b.z); T_.sure(this.x, this.z); this.hd = this.yaw = hd; this.a.reset(-hd); this.x0 = this.x; this.z0 = this.z; this.a.position.x = this.a.position.z = 0; this.y = this.a.position.y = T_.soft(this.x, this.z); this.v = 0; this.ys = undefined; this.fx = 0; P.kosong = 1; this.g.cut = true; return true;
  }
  // a new one is brought to him, along the nearest street
  motorBaru() { const P = this.park; if (!this.walking || !P?.kosong || !this.panggil.tempat()) return false; P.kosong = 0; P.x += 900; this.panggil.lagi = 0; if (this.panggil.mulai(1)) return true; P.kosong = 1; return false; }
  // where he puts his foot down. s: which side of the bike
  side(P, s, o) { const sn = Math.sin(P.hd), cs = Math.cos(P.hd); o.x = P.x + cs * .56 * s - sn * .08; o.z = P.z + sn * .56 * s + cs * .08; return o; }
  free(x, z) { if (this.T.d(x, z) < .24) return false; for (const v of this.game.traffic.list) if (v.far < 9 && v !== this.car && !v.off_) { const sn = Math.sin(v.th), cs = Math.cos(v.th), dx = x - v.x, dz = z - v.z; if (Math.abs(dx * sn - dz * cs) < v.len / 2 + .3 && Math.abs(dx * cs + dz * sn) < v.wid / 2 + .3) return false; } return true; }
  start(paksa) {
    const G = this.game, R = G.rider, T_ = this.T; this.want = 0; T_.sure(R.x, R.z); const P = { x: R.x, z: R.z, hd: R.hd, line: R.line, ls: R.ls, d: R.d, s: R.s, seg: R.seg, on: { ...R.on }, path: this.c.path }, a = this.side(P, -1, {}), b = this.side(P, 1, {}), s = this.free(a.x, a.z) || paksa ? -1 : this.free(b.x, b.z) ? 1 : 0; if (!s) { this.say?.('Sempit, nggak bisa turun di sini.'); return; }
    P.y = T_.h(R.x, R.z); this.park = P; this.sd = s; const L = s < 0 ? a : b; this.x = this.x0 = L.x; this.z = this.z0 = L.z; this.hd = this.yaw = R.hd; this.pitch = this.tilt(); this.a.reset(-R.hd); this.y = T_.soft(L.x, L.z); this.a.step(1 / 60, {}); this.run = false; this.v = 0; this.st = 'turun'; this.t = 0; this.k = 0; this.lt = 0; this.ps = 1; this.far = 0; this.wish = null; this.gerak.stop(); this.dorong = 0; this.napas = 1; this.lambat = 0; this.ys = this.ps = undefined; this.dress(); this.stand(P); this.g.cut = true; this.sound.standar?.(1); R.thr = R.brk = 0; this.see?.(true);
  }
  tilt() { return (this.g.cam.aspect < 1 ? -.36 : -.28) + .10 * this.lj; }
  dress() { const c = COAT[this.game.job] ?? COAT.baru, L = lin(c); this.s.colour(L, !this.game.job || this.game.job === 'baru' ? [.022, .19, .055] : L.map(v => v * .75)); }
  // the bike as everybody else on the road meets it
  stand(P) { const tr = this.game.traffic, my = OWN[this.game.bike], v = this.car = tr.add(P.line || OPEN, P.line ? P.ls : 0, { kind: KIND[this.game.bike] || KIND.bebek, d: P.d, v: 0 }); v.ext = { n: '', step: q => { q.x = P.x; q.z = P.z; q.th = P.hd; q.y = P.y; q.v = q.dv = 0; q.jam = (q.jam || 0) + .016; q.ghost = this.st === 'turun' && this.t < .1 ? 1 : 0; } }; v.hide = v.mute = 1; v.who = ''; v.diam = 1; v.ext.step(v); v.ghost = 1; this.kind = my ? my[0] : 'bebek'; }

  // ---- one picture's worth
  tick(dt) {
    const G = this.game, R = G.rider, P = this.park, st = this.st; this.lt += dt; if (P?.kosong) { P.x = this.x; P.z = this.z; P.y = this.y; P.hd = this.hd; } if (st === 'naik') this.inp.yaw = this.inp.pitch = 0; else this.look(dt, this.inp); this.T.follow(this.x, this.z); R.v = 0; R.ghost = Math.max(R.ghost, .5); R.time += dt; R.rpm = damp(R.rpm, 0, 6, dt);
    if (st === 'turun') { this.t = Math.min(1, this.t + dt / OFF); this.k = Math.min(1, this.k + dt / .92); this.a.step(dt, {}); this.sync(dt); const i = this.inp; if (this.t >= 1 || this.t > .9 && Math.hypot(i.x, i.y) > .3) { this.st = 'jalan'; this.t = 1; this.mixT = this.t; } }
    else if (st === 'jalan') { this.k = Math.min(1, this.k + dt / 1.05); this.bernapas(dt); this.gerak.tunggu(dt); this.walk(dt, this.inp); }
    else if (st === 'ke' && this.anc) { // a run at it, and up
      const dx = P.x - this.x, dz = P.z - this.z, m = Math.hypot(dx, dz); this.wait += dt; this.bernapas(dt); if (m < 2.35 + .08 * this.v && (this.wait > .10 || m < 1.6) || this.wait > .35 && this.v < .6 && m < 3.4) this.terbang(); else if (this.wait > 1.8 || this.wait > .5 && this.v < .4) { this.anc = null; this.st = 'jalan'; } else this.go(dt, dx / m, dz / m, true, 1.1, m > 3); }
    else if (st === 'ke') { // on his own the last two steps to the bike
      const s = this.sd = this.pick(), L = this.side(P, s, _p), dx = L.x - this.x, dz = L.z - this.z, m = Math.hypot(dx, dz); this.wait += dt; if (m < .42 || this.wait > 1.1) { this.st = 'naik'; this.t = 1; this.lt = 0; this.W.read(this.s.walk(this.s.raw2 ??= new Float32Array(264))); this.from = V3(this.x0, 0, this.z0); this.sound.pop?.(); } else this.go(dt, dx / m, dz / m, m > 1.15, m > 1.15 ? .8 : 1.18); }
    else if (st === 'naik' && this.nk) { const q = this.nk, T_ = q.c.T; q.t = Math.min(T_, q.t + dt); const u = q.t / T_; this.t = 1 - smooth(.30, .92, u); if (u > .50) this.k = Math.max(0, this.k - dt / .60); if (!q.duduk && u > .72) { q.duduk = 1; this.sound.gedebuk?.(.6); this.sound.standar?.(0); this.sus.hentak(-.055, 0, 0); this.kam.hentak(-.09, 0, 0); } if (u >= 1 && this.k <= .02) { this.back(); return; } }
    else if (st === 'naik') { this.t = Math.max(0, this.t - dt / ON); this.k = Math.max(0, this.k - dt / .80); if (this.t <= .02 && this.k <= .02) { this.back(); return; } }
    // what the town goes by: where he is, and which way he looks
    const w = st === 'naik' || st === 'turun' ? smooth(.3, 1, this.t) : 1; R.x = lerp(P.x, this.x, w); R.z = lerp(P.z, this.z, w); R.hd = this.cy ?? this.yaw; R.y = 0; this.panggil.step(dt); this.sus.step(dt); this.track(dt); this.pose(dt); this.tread(dt); this.angin(dt);
  }
  pick() { const P = this.park, dx = this.x - P.x, dz = this.z - P.z, r = dx * Math.cos(P.hd) + dz * Math.sin(P.hd), s = r > .05 ? 1 : -1; if (this.sd && this.st === 'ke' && this.wait > 0) return this.sd; const L = this.side(P, s, _o); return this.T.d(L.x, L.z) > .2 ? s : -s; }
  sync(dt) { const a = this.a.position, x = this.x0 - a.x, z = this.z0 - a.z; this.v = dt > 0 ? Math.hypot(x - this.x, z - this.z) / dt : 0; this.x = x; this.z = z; this.hd = -this.a.facing; this.y = a.y; }

  // the stick, seen from where the camera looks
  walk(dt, i) { if (this.tahan > 0) { this.tahan -= dt; this.run = false; this.go(dt, 0, 0); return; } if (this.laga?.on && this.laga.langkah(dt, i)) return; if (this.gerak.on) { this.gerak.langkah(dt, i); return; } const s = this.s.lib.stickMotion(i.x, i.y, this.run); if (!s.right && !s.forward) { this.run = false; this.go(dt, 0, 0); return; } const c = Math.cos(this.yaw), n = Math.sin(this.yaw); this.go(dt, s.right * c + s.forward * n, s.right * n - s.forward * c, s.run, s.effort, !!i.lari && this.napas > 0 && !this.habis); }
  // ---- quick on his feet. Breath goes with running flat out, jumping and rolling, and comes back by itself
  bernapas(dt) { const cepat = this.sprint && this.v > 5; if (cepat) { this.napas = Math.max(0, this.napas - dt / 7.5); this.nT = .45; } else if ((this.nT -= dt) < 0) this.napas = Math.min(1, this.napas + dt * .42); if (this.napas <= 0 && !this.habis) { this.habis = 1; this.sound.engah?.(); } else if (this.napas > .3) this.habis = 0; this.lj = damp(this.lj, cepat ? 1 : 0, cepat ? 3.2 : 4.5, dt); this.guncang = Math.max(0, (this.guncang || 0) - dt * 3.2); this.loncat = Math.max(0, (this.loncat || 0) - dt); }
  // which way the stick asks for, in the world, or straight ahead
  arah() { const i = this.inp, m = Math.hypot(i.x, i.y); if (m < .15) return this.hd; return Math.atan2(i.x, i.y) + this.yaw; }
  // both are wishes: they wait for the first moment they can be had (aksi.js)
  lompat() { return !this.laga?.siaga && !!this.gerak?.minta('lompat'); }
  guling() { return this.laga?.siaga ? this.laga.tekan('hindar') : !!this.gerak?.minta('guling'); }
  loncatlah() { if (this.napas < .05 || this.udaraT > 0) return false; this.loncat = .12; this.udaraT = 1.5; this.napas = Math.max(0, this.napas - .08); this.nT = .4; this.sound.lompat?.(); this.kam.hentak(-.05, 0, 0); return true; }
  // he stands there now, and whatever he is made of comes along
  taruh(x, z) { this.x0 += x - this.x; this.z0 += z - this.z; this.x = x; this.z = z; }
  // what the ground throws up. maju: metres ahead of him, k: how hard
  jejak(maju, k, th = this.hd) { const x = this.x + Math.sin(th) * maju, z = this.z - Math.cos(th) * maju, l = this.c.land(x, z), tepi = this.game.rider.tepi, basah = U.uWet.value > .22, j = tepi && !(l & 5) ? 2 : basah ? 0 : 1; this.perc?.mulai(j, x - this.c.origin.x, this.T.soft(x, z) + .015, z - this.c.origin.z, th, k); if (j === 0) this.sound.ciprat?.(k); }
  // the kick with which he sets off at full speed: a push, a puff behind the shoe, the air gives way
  hentak() { this.dorong = .30; this.kam.hentak(-.05, 5.5, 0); this.jejak(-.25, .75); this.sound.desir?.(1); this.hemb0 = 1.25; }
  angin(dt) { const lari = this.sprint && this.v > 5 ? 1 : 0; this.hemb0 = Math.max(0, (this.hemb0 || 0) - dt * 2.2); this.hemb?.step(dt, this.x - this.c.origin.x, this.y, this.z - this.c.origin.z, this.hd, Math.max(this.hemb0, lari * .62, this.gerak?.on && this.gerak.t < .4 ? .45 : 0), this.v); this.perc?.step(dt); this.flap = damp(this.flap || 0, Math.max(lari * smooth(5, 8, this.v), .34 * smooth(2.5, 5.5, this.v), this.gerak?.on ? .6 : 0) + .5 * Math.min(1, this.hemb0), 9, dt); /* how hard the wind pulls at his jacket */ }
  // is something about to run him down? Then dodging it is worth something
  nyaris() { let b = null, k = .62; for (const v of this.game.traffic.list) { if (v === this.car || v.toll || v.off_ || !(v.v > 3.5) || !(v.far < 18)) continue; const sn = Math.sin(v.th), cs = Math.cos(v.th), dx = this.x - v.x, dz = this.z - v.z, f = dx * sn - dz * cs - v.len / 2, g = Math.abs(dx * cs + dz * sn), t = f / v.v; if (f < -.7 || t > k || g > v.wid / 2 + .7) continue; k = t; b = v; } return b; }
  // time runs slower for everybody but him
  waktu(dt) { if (this.laga?.on) return this.laga.waktu(dt); this.ldt = dt; if (this.lambat > 0 && this.st === 'jalan') { this.lambat -= dt; const k = lerp(1, .22, smooth(0, .28, this.lambat) * smooth(1.25, 1.18, this.lambat)); this.lk = k; this.ldt = dt * lerp(1, .78, (1 - k) / .78); return dt * k; } this.lk = 1; return dt; }
  // a wish, and what the walls leave of it. wx, wz: which way, in the world
  go(dt, wx, wz, run = false, effort = 1, cepat = false) {
    const T_ = this.T, n = this.n; let on = wx || wz; if (on) {
      const L = .32 + Math.min(this.v, 5) * .20; for (const f of [.5, 1]) { const px = this.x + wx * L * f, pz = this.z + wz * L * f, d = T_.d(px, pz); if (d > WIDE + .10) continue; T_.out(px, pz, n); if (!n.x && !n.z) T_.out(this.x, this.z, n); const into = wx * n.x + wz * n.z; if (into < 0) { const k = smooth(WIDE + .10, WIDE - .04, d); wx -= n.x * into * k; wz -= n.z * into * k; } }
      // against a bike or a car he does not push: round the nearer end of it
      const h = this.hal; if (h && (h.t -= dt) > 0) { const into = wx * h.x + wz * h.z; if (into < -.05) { wx -= h.x * into; wz -= h.z * into; if (Math.hypot(wx, wz) < .5) { wx = h.u; wz = h.w; } } }
      const m = Math.hypot(wx, wz); if (m < .34) on = 0; else { wx /= m; wz /= m; if (m < .8) effort *= lerp(.75, 1, (m - .34) / .46); } if (T_.semak(this.x, this.z)) { if (this.st !== 'ke') { run = false; effort = Math.min(effort, .8); } this.rustle(dt); }
    }
    const dulu = this.sprint, baru = on && run && (this.niat || 0) < .14 && this.v < 2.3 && !this.udara && !(this.udaraT > 0) && this.st !== 'turun'; this.niat = on ? baru ? 9 : (this.niat || 0) + dt : 0; this.run = !!(on && run); this.sprint = !!(on && run && cepat); this.wish = on ? [wx, wz] : null; if (this.sprint && !dulu && this.v < 6.2 && !(this.lagiH > this.game.t)) { this.lagiH = this.game.t + .8; this.hentak(); } if (baru) this.gerak.sambar(Math.atan2(wx, -wz), this.sprint ? 'Sprint' : 'Run'); else if (this.sprint && !dulu && this.v > 3 && this.v < 6.2 && !this.udara && !(this.udaraT > 0) && Math.abs(wrap(Math.atan2(wx, -wz) - this.hd)) < .7) this.gerak.ngebut(); if (this.dorong > 0) { this.dorong -= dt; if (on && !this.udara) { const k = 3.4 * Math.max(0, this.dorong / .30) ** 1.4 * dt; this.x0 += wx * k; this.z0 += wz * k; } } const up = this.loncat > 0; this.a.step(dt, on ? { x: -wx, z: -wz, run, effort, sprint: this.sprint, jump: up } : { jump: up }); if (this.udaraT > 0) { this.udaraT -= dt; const h = this.telapak ?? 0; if (!this.udara && h > .12) this.udara = true; else if (this.udara && h < .055) { this.udara = false; this.udaraT = 0; this.sound.gedebuk?.(.35); this.guncang = Math.max(this.guncang || 0, .45); } } else this.udara = false; T_.atas = this.udaraT > .15 ? 1 : 0; const x1 = this.x, z1 = this.z; if (this.gerak.lepasT > 0) { /* the first steps out of a standstill: his feet are quicker than he is */ const p = this.a.position, k = this.gerak.lepasT / .17; this.gerak.lepasT -= dt; const ex = this.x0 - p.x - this.x, ez = this.z0 - p.z - this.z; this.x0 -= ex * k; this.z0 -= ez * k; } this.sync(dt); this.block(x1, z1, dt);
  }
  // whatever the feet came up with, he does not end up inside anything
  block(x1, z1, dt) {
    const T_ = this.T, n = this.n; let x = this.x, z = this.z; const dalam = !T_.atas && T_.d(x, z) < .06 && this.keluar(x, z); if (dalam) { /* came down on top of something low: on over it, the way he was going */ const m = Math.hypot(dalam[0] - x, dalam[1] - z) || 1, s = Math.min(1, 5.5 * dt / m); x += (dalam[0] - x) * s; z += (dalam[1] - z) * s; } else for (let i = 0; i < 3; i++) { const d = T_.d(x, z); if (d >= WIDE) break; T_.out(x, z, n); if (!n.x && !n.z || d < .02) { x = x1; z = z1; break; } x += n.x * (WIDE - d) * 1.02; z += n.z * (WIDE - d) * 1.02; }
    const box = (bx, bz, th, l, w) => { const sn = Math.sin(th), cs = Math.cos(th), dx = x - bx, dz = z - bz, f = dx * sn - dz * cs, g = dx * cs + dz * sn, a = l + WIDE - Math.abs(f), b = w + WIDE - Math.abs(g); if (a <= 0 || b <= 0) return null; const H = this.hal ??= {}; H.t = .2; if (a < b) { const s = Math.sign(f) || 1, k = Math.sign(g) || 1; x += sn * s * a; z -= cs * s * a; H.x = sn * s; H.z = -cs * s; H.u = cs * k; H.w = sn * k; return [H.x, H.z, a]; } const s = Math.sign(g) || 1, k = Math.sign(f) || 1; x += cs * s * b; z += sn * s * b; H.x = cs * s; H.z = sn * s; H.u = sn * k; H.w = -cs * k; return [H.x, H.z, b]; };
    if (this.st !== 'ke' && !this.park.kosong) box(this.park.x, this.park.z, this.park.hd, .86, .20); // his own bike
    for (const v of this.game.traffic.list) { if (v === this.car || v.toll || v.off_ || !(v.far < 9) || v.ghost) continue; if (this.gerak.kebal && v.v > 1) continue; const q = box(v.x, v.z, v.th + (v.yaw || 0), v.len / 2, v.wid / 2); if (!q) continue; const u = (Math.sin(v.th) * q[0] - Math.cos(v.th) * q[1]) * v.v; this.kena(v, u, q); }
    for (const a of this.folk?.list || []) { const dx = x - a.x, dz = z - a.z, m = Math.hypot(dx, dz); if (m < .46 && m > .01) { x += dx / m * (.46 - m) * .6; z += dz / m * (.46 - m) * .6; } }
    if (x !== this.x || z !== this.z) { const p = this.a.position; p.x = this.x0 - x; p.z = this.z0 - z; this.x = x; this.z = z; } void dt;
  }
  // the nearest free ground, first of all straight on
  keluar(x, z) { const T_ = this.T; for (let q = .2; q < 2.4; q += .2) { const X = x + Math.sin(this.hd) * q, Z = z - Math.cos(this.hd) * q; if (T_.d(X, Z) >= WIDE + .04) return [X, Z]; } for (let q = .3; q < 2.6; q += .3) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (T_.d(X, Z) >= WIDE + .04) return [X, Z]; } return null; }
  // somebody's bumper. u: how fast it comes at him
  kena(v, u, q) {
    const G = this.game, t = G.t; if (this.laga?.sibuk) { v.v = Math.min(v.v, .3); v.daze = 1.6; return; } /* nobody drives into a brawl */ if (this.lambat > 0) { v.v = Math.min(v.v, .5); v.daze = 1.2; return; } /* as long as time stands nearly still for him nothing gets him */ if (u > 4.3 && this.st === 'jalan') { G.traffic.co?.take(v); G.ev.push({ type: 'crash', v, kaki: 1, front: false, end: true, side: Math.sign(q[0] * Math.cos(this.hd) + q[1] * Math.sin(this.hd)) || 1, ram: true, face: true, say: 'Ketabrak waktu jalan kaki.' }); return; }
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
    else if (this.nk) { const q = this.nk, S_ = this.P, w = 1 - smooth(0, q.lama, q.t - q.t0); this.J.ke(q.c, q.t, S_, null, q.m); if (w > 0) S_.q[0].premultiply(this.q.setFromAxisAngle(E3.set(0, 1, 0), -q.ey * w)); S_.p.x += q.ex * w; S_.p.z += q.ez * w; S_.p.y += this.sus.y; S_.carry(P.hd, P.x - this.x0, P.y, P.z - this.z0); this.x = S_.p.x + this.x0; this.z = S_.p.z + this.z0; this.y = P.y; this.hd = P.hd; this.v = 3; this.gerak.susul(S_, dt); }
    else if (this.st === 'naik') { naik(this.P, this.t, this.sd, gy).carry(P.hd, P.x - this.x0, P.y, P.z - this.z0); const w = 1 - smooth(0, .26, this.lt); if (w > 0) this.P.mix(this.W, w); this.P.run().write(S.v.value); }
    else if (this.laga?.siaga) this.laga.sikap(this.P, dt); else { this.gerak.sikap(this.P, dt); this.over?.(this.W, S.v.value, dt, this.gerak.on); }
  }
  // his soles on the ground: a step is heard as it lands
  tread(dt) { if (this.st === 'naik' || this.gerak.on || this.nk || this.laga?.siaga) return; const v = this.s.v.value, f = this.fy ??= [1, 1], R = this.s.rest; let low = 9; for (const [i, j] of [[0, J.footL], [1, J.footR]]) { const r = R[j], o = j * 12, y = v[o + 4] * r.x + v[o + 5] * r.y + v[o + 6] * r.z + v[o + 7] - this.y - r.y; low = Math.min(low, y); if (f[i] > .055 && y <= .03 && this.v > .3) { this.sound.tapak?.(i ? .3 : -.3, clamp(this.v / 4.6, .25, 1), this.game.rider.tepi ? 1 : 0, this.game.wet); f[i] = 0; if (this.v > 4) this.jejak(-.05, this.sprint ? .34 : U.uWet.value > .22 ? .16 : .07); if (this.sprint) this.kam.hentak(-.012, 0, 0); } else if (y > .055) f[i] = y; } this.telapak = low; void dt; }
  rustle(dt) { if ((this.rt = (this.rt || 0) - dt) < 0 && this.v > .3) { this.rt = .32; this.sound.semak?.(); } }

  // ---- the eye: behind him and well above, and it goes where one turns it, from the ground almost to straight overhead
  look(dt, i) {
    const S = this.sorot; if (S?.laga) { /* a fight: over his shoulder, and it stays on the other one. A finger may push it aside for a moment */ const th = Math.atan2(S.x - this.x, -(S.z - this.z)); S.s ??= wrap(this.yaw - th) < 0 ? -1 : 1; if (i.yaw || i.pitch) { S.g = clamp((S.g || 0) + i.yaw, -1.5, 1.5); S.gp = clamp((S.gp || 0) + i.pitch, -.6, .35); S.gt = .8; i.yaw = i.pitch = 0; } else if ((S.gt = (S.gt || 0) - dt) < 0) { S.g = damp(S.g || 0, 0, 2.4, dt); S.gp = damp(S.gp || 0, 0, 2.4, dt); } const to = wrap(th + S.sud * S.s + (S.geser || 0) + (S.g || 0) - this.yaw); this.yaw = wrap(this.yaw + clamp(to * (1 - Math.exp(-5.5 * dt)), -3.8 * dt, 3.8 * dt)); this.pitch = damp(this.pitch, S.pit + (S.gp || 0), 4, dt); this.lookT = .5; this.halus(dt); return; } if (S) { /* something changes hands: seen from beside, so that both are in the picture */ i.yaw = i.pitch = 0; const th = Math.atan2(S.x - this.x, -(S.z - this.z)); if (S.s === undefined) { const mx = (this.x + S.x) / 2, mz = (this.z + S.z) / 2, d = wrap(this.yaw - th) < 0 ? -1 : 1, a = this.ruang(mx, mz, th + .86 * d, 3), b = this.ruang(mx, mz, th - .86 * d, 3); S.s = a > 2.4 || a >= b ? d : -d; } const to = wrap(th + .86 * S.s - this.yaw); this.yaw = wrap(this.yaw + to * (1 - Math.exp(-4.2 * dt))); this.pitch = damp(this.pitch, -.16, 4, dt); this.lookT = .5; this.halus(dt); return; }
    if (i.yaw || i.pitch) { this.yaw = wrap(this.yaw + i.yaw); this.pitch = clamp(this.pitch + i.pitch, -1.38, .52); this.lookT = 1.6; i.yaw = i.pitch = 0; } else this.lookT = Math.max(0, (this.lookT || 0) - dt);
    if (!this.lookT && this.v > .5 && this.wish) { const d = wrap(this.hd - this.yaw), a = Math.abs(d), k = smooth(2.9, 2.2, a) * smooth(0, .35, a), most = 1.25 + .5 * this.lj; /* the view comes round behind him, no faster than one turns one's head: stick to the side is a wide bend, not a spin */ this.yaw = wrap(this.yaw + clamp(d * (.35 + .20 * this.v), -most, most) * k * dt); this.pitch = damp(this.pitch, this.tilt(), .8, dt); } this.halus(dt);
  }
  // a finger comes in jerks, the picture does not
  halus(dt) { const k = 1 - Math.exp(-24 * dt); if (this.ys === undefined) { this.ys = this.yaw; this.ps = this.pitch; } this.ys = wrap(this.ys + wrap(this.yaw - this.ys) * k); this.ps += (this.pitch - this.ps) * k; }
  place(o, ck, view, dt) { if (this.k >= 1) return; const R = this.game.rider, P = this.park, x = R.x, z = R.z, h = R.hd, l = R.lean; R.x = P.x; R.z = P.z; R.hd = P.hd; R.lean = 0; R.place(o, ck, view, dt); R.x = x; R.z = z; R.hd = h; R.lean = l; }
  view(o, dt) {
    const C = o.cam, O = this.c.origin, E = this.eye, a = C.aspect, w = smooth(.62, 1.45, a), T_ = this.T; if (this.k < 1) { E.p.copy(C.position); E.q.copy(C.quaternion); E.f = C.fov; }
    // third person: behind him, and round whatever wall is there. Running flat out it falls back and opens up, and when time slows it leans in
    const run = smooth(2, 5, this.v), L_ = this.lj, sl = this.sl = damp(this.sl || 0, this.lambat > .15 ? 1 : 0, this.lambat > .15 ? 14 : 5, dt), up = smooth(.5, 1.3, -this.ps), full = lerp(4.35, 4.8, w) + .30 * run + 1.0 * L_ + 1.5 * up - .55 * sl - (this.sorot ? this.sorot.laga ? -this.sorot.dk : 1.25 : 0), bk = this.bk_ = this.sorot?.bk || this.bk_, tgk = this.tgk = damp(this.tgk || 0, this.sorot?.laga && this.sorot.bk && !this.laga.damai ? 1 : 0, 4, dt), fov = lerp(61, 50, w) + 2.5 * run + 7 * L_ - 6 * sl + this.kam.f, u = this.st === 'turun' ? smooth(.35, 1, this.t) : this.st === 'naik' ? smooth(.2, 1, this.t) : 1, X0 = lerp(this.park.x, this.x, u), Z0 = lerp(this.park.z, this.z, u), sr = this.sr = damp(this.sr || 0, this.sorot ? this.sorot.bob ?? .5 : 0, 5, dt); if (this.sorot) this.so = this.sorot; const X_ = this.so ? lerp(X0, this.so.x, sr) : X0, Z_ = this.so ? lerp(Z0, this.so.z, sr) : Z0, X = bk ? lerp(X_, bk.x, tgk) : X_, Z = bk ? lerp(Z_, bk.z, tgk) : Z_, at = this.at, k = 1 - Math.exp(-dt * lerp(13, 7.5, L_)); if (!this.fx || Math.hypot(at.x - X, at.z - Z) > 6) { at.set(X, this.y, Z); this.fx = 1; this.fy_ = this.y; } const S_ = this.s.v.value, r0 = this.s.rest[0], hip = S_[4] * r0.x + S_[5] * r0.y + S_[6] * r0.z + S_[7] - this.y - r0.y; this.fy_ = damp(this.fy_, this.y - (this.laga?.siaga ? this.laga.aku.ap : 0) + (this.udara ? clamp(hip, 0, .5) * .5 : 0) + (this.sorot?.laga ? (this.sorot.naik || 0) * .58 : 0), this.sorot?.naik > .05 ? 9 : 6, dt); at.x += (X - at.x) * k; at.z += (Z - at.z) * k; at.y = this.fy_ + 1.85 - (this.so?.rb || 0) * sr - (lerp(.215, .185, w) * 2 * Math.tan(fov * Math.PI / 360) * (this.dist || full) * (1 - .55 * up) + .25 * up); if (bk) at.y = lerp(at.y, bk.y, tgk); /* his helmet always at the same height in the picture */
    this.kam.step(Math.min(dt, .05)); if (this.st === 'naik') { this.yaw = wrap(this.yaw + wrap(this.park.hd - this.yaw) * (1 - Math.exp(-3.2 * dt))); this.ys = this.yaw; } const y = this.ys ?? this.yaw, sn = Math.sin(y), cs = Math.cos(y), ps = this.ps ?? this.pitch, cp = Math.cos(ps), sp = Math.sin(ps); const jauh_ = bk ? lerp(full, bk.D, tgk) : full; let D = jauh_; { const st = .16; for (let q = .35; q < jauh_ + .2; q += st) { const px = at.x - sn * q * cp, pz = at.z + cs * q * cp; if (this.tutup(px, pz, sn, cs, at.y - q * sp - this.y > 2.35 ? 1 : 0)) { D = Math.max(.75, q - .28); break; } } } if (sp > .02) { const g = T_.h(at.x - sn * D * cp, at.z + cs * D * cp) + .34; D = Math.min(D, Math.max(.9, (at.y - g) / sp)); } this.dist = D < this.dist ? damp(this.dist, D, 16, dt) : damp(this.dist, D, 2.4, dt); const d = this.dist;
    let cx = at.x - sn * d * cp, cz = at.z + cs * d * cp, cy = at.y - d * sp; cy = Math.max(cy, T_.h(cx, cz) + .32); { const g = (this.guncang || 0) ** 2 * .05, t = this.game.t * 41; cx += g * Math.sin(t); cy += g * Math.sin(t * 1.3 + 1); cz += g * Math.cos(t * .9); } this.gl = damp(this.gl || 0, this.run && this.wish ? clamp(wrap(this.hd - y), -1, 1) * (.018 + .022 * L_) : 0, 4, dt); cy = Math.max(cy + this.kam.y, T_.h(cx, cz) + .22); C.position.set(cx - O.x, cy - O.y, cz - O.z); C.rotation.set(Math.atan2(at.y - cy, Math.max(.05, Math.hypot(at.x - cx, at.z - cz))), -Math.atan2(at.x - cx, -(at.z - cz)), -this.gl + this.kam.r, 'YXZ'); if (up > .9) C.rotation.y = -y; C.fov = fov; if (this.laga?.film?.on) this.laga.film.mata(C, O); else if (this.laga?.bidik) this.laga.bidik.mata(C, O);
    if (this.k < 1) { const e = ease(this.k), p = this.v1.copy(C.position); C.position.lerpVectors(E.p, p, e); C.position.y += .95 * Math.sin(Math.PI * e); this.q.copy(C.quaternion); C.quaternion.slerpQuaternions(E.q, this.q, smooth(0, 1, this.k)); C.fov = lerp(E.f, fov, e); } U.uLihat.value.set(at.x - O.x, this.fy_ + 1.25, at.z - O.z, smooth(.5, 1, this.k)); C.updateProjectionMatrix(); C.updateMatrixWorld(); const f = this.v2.set(0, 0, -1).applyQuaternion(C.quaternion); this.cy = Math.atan2(f.x, -f.z); o.fwd.set(f.x, 0, f.z).normalize(); o.shutter = 1 / 500;
    // nobody's boot in the lens
    { const K = this.folk && (this.folk.lensa ??= [0, 0, 0, 0]); if (K) { K[0] = C.position.x + O.x; K[1] = C.position.z + O.z; K[2] = at.x; K[3] = at.z; } }
    for (const v of this.game.traffic.list) { if (v === this.car || v.toll) continue; if (v.hidK) { v.hide = 0; v.hidK = 0; } if (v.far > 12) continue; if (this.laga?.sibuk && v.c === 'moto' && Math.hypot(v.x - C.position.x - O.x, v.z - C.position.z - O.z) < 2.3) { v.hide = 1; v.hidK = 1; continue; } const s1 = Math.sin(v.th), c1 = Math.cos(v.th); for (const q of [1, .72, .45]) { if (lerp(at.y, C.position.y + O.y, q) - this.y > (v.hgt || 1.6) + .2) continue; const px = lerp(at.x, C.position.x + O.x, q) - v.x, pz = lerp(at.z, C.position.z + O.z, q) - v.z; if (Math.abs(px * s1 - pz * c1) < v.len / 2 + .28 && Math.abs(px * c1 + pz * s1) < v.wid / 2 + .28) { if (!v.hide) { v.hide = 1; v.hidK = 1; } break; } } }
    o.aimSun(this.v1.set(X - O.x, this.y - O.y, Z - O.z), this.w1 ??= V3()); this.w1.set(X - O.x + f.x * 16, 0, Z - O.z + f.z * 16); return this.luar = this.k > .035;
  }
  // how far back from there a camera gets, looking along y
  ruang(x, z, y, most) { const sn = Math.sin(y), cs = Math.cos(y); for (let q = .35; q < most; q += .14) if (this.tutup(x - sn * q, z + cs * q, sn, cs)) return q; return most; }
  // a wall there, or only a pole?
tutup(x, z, sn, cs, up = 0) { const T_ = this.T; if (!T_.tinggi(x, z, up)) return false; let n = 0; for (const r of [-.6, -.4, .4, .6]) if (T_.tinggi(x + cs * r, z + sn * r, up) || T_.tinggi(x + cs * r - sn * .2, z + sn * r + cs * .2, up) || T_.tinggi(x + cs * r + sn * .2, z + sn * r - cs * .2, up)) n++; return n > 1; }

  // ---- drawn along with everything else
  draw(R_, dt = 1 / 60) {
    if (!this.siap) return; this.laga.draw(this.ldt ?? dt); if (!this.on) { if (this.shown) { this.shown = 0; this.s.hide(); this.bay.begin(); this.bay.end(); this.motor(0); } return; } this.shown = 1; const O = this.c.origin, C = this.g.cam, S = this.s, G = this.game; if (G.wreck?.on || !this.luar) { if (!G.wreck?.on || !G.wreck.men[0].rb) S.hide(); } else {
      this.m.makeTranslation(this.x0 - O.x, -O.y, this.z0 - O.z); const H = this.v1, v = S.v.value, r = S.rest[J.head], o = J.head * 12; H.set(v[o] * r.x + v[o + 1] * r.y + v[o + 2] * r.z + v[o + 3], v[o + 4] * r.x + v[o + 5] * r.y + v[o + 6] * r.z + v[o + 7] + .1, v[o + 8] * r.x + v[o + 9] * r.y + v[o + 10] * r.z + v[o + 11]).applyMatrix4(this.m); S.A[3] = this.v * Math.cos(this.hd - (this.cy ?? this.yaw)); if (H.distanceTo(C.position) < (this.laga?.film?.on === 1 ? .12 : .46) || this.gaib) S.hide(); else S.draw(this.m); }
    this.motor(this.luar && !this.park?.kosong && !(this.laga?.sibuk && Math.hypot(this.park.x - C.position.x - O.x, this.park.z - C.position.z - O.z) < 2.0) ? 1 : 0); this.shade();
  }
  // his motorbike on its stand
  motor(on) {
    const k = this.kind || 'bebek', b = this.punya(), w = this.wb, d = this.stb; if (this.lastB && this.lastB !== b) { this.lastB.begin(); this.lastB.end(); } this.lastB = b; b.begin(); w.begin(); d.begin(); if (on) { const P = this.park, O = this.c.origin, my = OWN[this.game.bike], M = this.m, fr = this.game.traffic.M[k]?.wheels?.[0], fz = fr?.z ?? -.62, fR = fr?.r ?? .285, G_ = this.panggil, l = .152 * (this.st === 'turun' ? smooth(.58, .86, this.t) : this.st === 'naik' ? smooth(.45, .75, this.t) : G_.on ? 0 : smooth(0, .3, this.stdT = Math.min(1, (this.stdT ?? 1) + .016))) + (G_.on ? G_.miring : 0), dip = this.sus.y - .30 * G_.angguk, A = this.A, B = this.B; M.makeRotationFromEuler(this.e.set(-G_.angguk, -P.hd, l)); M.setPosition(P.x - O.x, P.y - O.y - .004 + dip * .5, P.z - O.z); A.splice(0, 4, ...lin(my ? my[2] : 0x2c2a28), 0); B.splice(0, 4, ...lin(my ? my[1] : 0x6e1512), .3); b.push(M.elements, A, B, N4, NO); if (l > .1) d.push(M.elements, A, B, N4, NO); M.multiply(this.m2.makeTranslation(0, fR, fz)); if (G_.on) M.multiply(this.m2.makeRotationX(-G_.putar)); M.multiply(this.m2.makeScale(fR * (fr?.w || 1), fR, fR)); A.splice(0, 4, .55, .56, .58, 0); w.push(M.elements, A, B, N4, NO); } for (const q of [b, w, d]) { q.mark(); q.end(); }
  }
  // the dark patch under him and under the bike, where the chip draws no shadows of its own
  shade() {
    const b = this.bay, O = this.c.origin, S = U.uSunDir.value, a = this.sa ??= [0, 0, 0, 0], put = (x, y, z, th, w, l, soft, k) => { this.m.makeRotationY(-th); this.m.scale(this.v1.set(w, 1, l)); this.m.setPosition(x - O.x, y - O.y + .022, z - O.z); a[0] = w / 2; a[1] = l / 2; a[2] = soft; a[3] = k; b.push(this.m.elements, a); }; b.begin(); const P = this.park; if (!P.kosong) put(P.x, P.y, P.z, P.hd, .95, 2.2, .42, .50); if (!this.game.wreck?.on && this.st !== 'naik') { put(this.x, this.y, this.z, this.hd, .80, .72, .36, .42); if (this.g.q.plain) { const h = Math.hypot(S.x, S.z), len = Math.min(2.6, 1.7 * h / Math.max(.12, S.y)), k = .34 * smooth(.04, .3, S.y) * (1 - U.uNight.value) * (1 - .8 * smooth(.1, .5, U.uWet.value)); if (k > .02 && h > .05) put(this.x - S.x / h * len * .46, this.y, this.z - S.z / h * len * .46, Math.atan2(-S.x, S.z), .74, len + .5, .34, k); } } b.end();
  }

  // ---- back in the saddle
  back() {
    const G = this.game, R = G.rider, P = this.park; this.off(); R.x = P.x; R.z = P.z; R.hd = P.hd; R.v = 0; R.lean = R.steer = R.st = R.yr = 0; R.ghost = 1.4; R.feet = 1; R.free = true; Object.assign(R.on, P.on); if (P.baru) { const h = P.hd, x = P.x, z = P.z; this.c.roam.put(R, P.line, P.ls, P.d); R.x = x; R.z = z; R.hd = h; this.c.roam.follow(R); } else if (this.c.path === P.path) { R.seg = P.seg; R.line = P.line; R.ls = P.ls; R.s = P.s; R.d = P.d; } R.where(); G.g.cut = true; this.sound.standar?.(0); this.see?.(false); this.naik_?.();
  }
  off() { this.laga?.berhenti(); U.uLihat.value.w = 0; const G = this.game, R = G.rider, L = G.traffic.list, i = L.indexOf(this.car); if (i >= 0) L.splice(i, 1); for (const v of L) if (v.hidK) v.hide = v.hidK = 0; this.car = null; this.st = ''; this.nk = this.anc = null; this.panggil?.reset(); this.gerak?.stop(); this.perc?.hide(); if (this.hemb) { this.hemb.k = 0; this.hemb.m.visible = false; } this.dorong = 0; this.lambat = 0; this.udaraT = 0; this.udara = false; this.sprint = false; this.lj = 0; this.T.atas = 0; this.tahan = 0; this.sorot = null; this.sr = 0; this.want = 0; this.k = 0; this.fx = 0; this.cy = undefined; if (this.folk) this.folk.lensa = null; R.jalan = undefined; R.tepi = false; R.rpm = 1450; }
  // wherever he was: put back on the bike without a word (after an accident, or when the ride ends)
  home() { if (!this.on) { this.want = 0; return; } this.back(); }
  reset() { this.want = 0; if (!this.on) return; this.off(); this.see?.(false); this.draw(); }
}
void DEV; void wrap;
