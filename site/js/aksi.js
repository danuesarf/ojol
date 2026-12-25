// Whatever he does with his whole body for a moment, and how he gets into it and out of it again. Rolls so far.
//
//   berdiri / jalan / lari / sprint --(guling)--> tekan .02-.14 s   dives, one shoulder and a forearm on the ground
//                                                 gulung .14-.36 s  a ball, rolls the way the stick pointed, nothing can touch him
//                                                 bangkit .36-.62 s low, one foot planted, out into the run with the speed he has. Stick let go? The same run, two steps to a halt
//                                                                   (or .36-.96 s: up on one knee, if he rolled out of a standstill and nobody pushes the stick)
//
// Three things keep it from ever feeling stuck: a wish that comes too early is remembered (TUNDA), from a certain moment on the next move may take over (batal), and no two movements
// are ever mixed: the new one is there at once and only what is left of the old one dies away (luruh.js).
import { T, V3, clamp, damp, lerp, smooth } from './gfx.js';
import { wrap } from './net.js';
import { Luruh } from './luruh.js';
import { UP } from './sosok.js';
import { tenang } from './rantai.js';

const E1 = V3(), E2 = V3(), E3 = V3(), Q1 = new T.Quaternion(), JEJAK = [[2, 10, 11, 12], [3, 18, 19, 20]].map(([w, i, j, l]) => ({ w, i, j, l, p: V3(), q: new T.Quaternion() })); // both legs: limb, hip, knee, ankle, and where the walker has them

export const TUNDA = .24; // seconds a wish is kept
// All times in seconds from the moment he goes. bahu: the shoulder lands. kaki: the first foot is down. cabang: until here it can still end either way. kebal: nothing can hurt him.
// batal: from when on he may break it off into something else. The way he travels is in the clip (jurus.json): it is worked out from what touches the ground, so nothing slides
const BIASA = { bahu: .135, kaki: .37, cabang: .335, kebal: [.02, .44], batal: { guling: .42, lompat: .46, lari: .54 }, v: 5.0 };
export const RAGAM = {
  guling: { ...BIASA, T: .62 }, // out of a run, over the left shoulder. In a mirror: over the right one
  gulingB: { ...BIASA, T: .62 }, // straight over, both hands down
  gulingD: { ...BIASA, T: .64, bahu: .155, kaki: .39, cabang: .355, kebal: [.03, .46], batal: { guling: .44, lompat: .48, lari: .56 }, v: 1.2 }, // out of a standstill
  terjun: { ...BIASA, T: .70, bahu: .20, kaki: .44, cabang: .405, kebal: [.02, .51], batal: { guling: .49, lompat: .53, lari: .60 }, v: 7.0 }, // out of a sprint: a dive first
  gulingH: { ...BIASA, T: .96, batal: { guling: .42, lompat: .50, lari: .44 }, v: 5.0, diam: 1 }, // the same as the first one, but he stays where he comes up
};
const MASUK = .11, KELUAR = .20, RENDAH = .34; // how long the old movement lingers: into a roll, and out of it. His hips take longer to come up: the first steps are low

export class Aksi {
  constructor(kaki) { this.K = kaki; this.L = new Luruh(kaki.s.rest); this.o = { x: 0, z: 0 }; this.c = null; this.mau = null; this.sisi = 1; this.dulu = ''; this.baru = null; this.akhir = 9; this.condong = 0; this.lepasT = 0; this.tabel(); }
  get on() { return !!this.c; }
  get kebal() { return !!this.c && this.t > this.g.kebal[0] && this.t < this.g.kebal[1]; }
  stop() { this.condong = 0; this.lepasT = 0; this.c = null; this.mau = null; this.baru = null; this.L.n = 0; this.L.t = 1e9; }

  // ---- wishes. Too early? Then it waits its turn, for a quarter of a second
  minta(apa) { if (this.K.st !== 'jalan') return false; this.mau = { apa, t: TUNDA }; return this.coba(); }
  tunggu(dt) { const m = this.mau; if (!m) return; if ((m.t -= dt) < 0) this.mau = null; else this.coba(); }
  coba() {
    const K = this.K, m = this.mau; if (!m || K.st !== 'jalan' || K.tahan > 0) return false; if (this.c && this.t < (this.g.batal[m.apa] ?? 9)) return false; if (K.udaraT > 0 && (K.telapak ?? 0) > .16) return false; // in the air: as soon as he lands
    this.mau = null; if (m.apa === 'guling') return this.guling(); if (m.apa === 'lompat') { if (this.c) this.lepas(); return K.loncatlah(); } return false;
  }

  // ---- the roll
  guling() {
    const K = this.K; if (K.napas < .06) { K.sound.engah?.(); return false; } const th = K.arah(), beda = wrap(th - K.hd), v = K.v, awas = K.nyaris(), lagi = this.c && this.t < 1.2; K.napas = Math.max(0, K.napas - .2); K.nT = .5;
    // which of them: by how fast he goes. Over the shoulder on the side he turns to, otherwise one after the other, and never the same one twice
    let k = v > 5.7 ? 'terjun' : v < 1.7 && !lagi ? 'gulingD' : this.dulu === 'guling' ? 'gulingB' : 'guling'; const s = Math.abs(beda) > .5 && !lagi ? (beda > 0 ? -1 : 1) : -this.sisi; this.dulu = k; this.sisi = s;
    this.mulai(k, th, s < 0, lagi ? .055 : 0); /* one straight after another: he is low already, so the dive is cut short */ K.kam.hentak(0, 4.5, 0); K.sound.guling?.();
    if (awas && !(K.lagi > K.game.t)) { K.lagi = K.game.t + 1.6; K.lambat = 1.25; K.napas = Math.min(1, K.napas + .35); K.game.ev.push({ type: 'elak', v: awas }); } return true;
  }
  mulai(k, th, cermin, dari = 0) {
    const K = this.K, v = K.v; this.g = RAGAM[k]; this.k = k; this.c = K.J.k[k]; this.m = cermin; this.t = dari; this.th = th; this.v0 = v; this.th0 = v > .6 ? K.arahV ?? K.hd : th; this.lx = this.lz = 0; K.J.ke(this.c, dari, K.P, this.o, cermin); this.lx = this.o.x; this.lz = this.o.z; this.px = K.x; this.pz = K.z; this.tanda = 0; this.pilih = 0; this.baru = [MASUK, MASUK * 1.15]; K.hd = th; K.udaraT = 0; K.udara = false; K.T.atas = 0;
  }
  // one picture further. Moves him over the ground as the clip says, round whatever is in the way
  langkah(dt, i) {
    const K = this.K, T_ = K.T, m = Math.hypot(i.x, i.y); let c = this.c, g = this.g; const t0 = this.t; this.t = Math.min(c.T, this.t + dt);
    if (this.t < .11 && m > .3) { const d = wrap(K.arah() - this.th); if (Math.abs(d) < 1.2) this.th = wrap(this.th + clamp(d, -5 * dt, 5 * dt)); } // the first tenth of a second it still follows the stick
    if (!this.pilih && !g.diam && this.t >= g.cabang) { this.pilih = 1; if (m < .15 && this.v0 < 1.7) { const s = this.t - g.cabang, H = RAGAM.gulingH; this.g = g = H; this.k = 'gulingH'; this.c = c = K.J.k.gulingH; this.t = H.cabang + s; K.J.ke(c, this.t - dt, K.P, this.o, this.m); this.lx = this.o.x; this.lz = this.o.z; this.baru = [.12, .12]; this.tanda = 1; } } // stood still before and nobody pushes: he comes up and stays there. Otherwise his speed goes on into the run, stick or no stick
    K.J.ke(c, this.t, K.P, this.o, this.m); const dx = this.o.x - this.lx, dz = this.o.z - this.lz; this.lx = this.o.x; this.lz = this.o.z; const w = smooth(0, .11, this.t), th = this.th, sn = Math.sin(th), cs = Math.cos(th); let wx = cs * dx - sn * dz, wz = sn * dx + cs * dz;
    if (w < 1) { const a = this.th0, u = this.v0 * dt; wx = lerp(Math.sin(a) * u, wx, w); wz = lerp(-Math.cos(a) * u, wz, w); } // he keeps the speed he came with until the ground takes over
    const px = this.px, pz = this.pz, n = K.n; let x = px + wx, z = pz + wz; T_.atas = 0; for (let q = 0; q < 3; q++) { const d = T_.d(x, z); if (d >= .27) break; T_.out(x, z, n); if (!n.x && !n.z) { x = px; z = pz; break; } x += n.x * (.27 - d) * 1.02; z += n.z * (.27 - d) * 1.02; }
    K.taruh(x, z); K.y = damp(K.y, T_.soft(x, z), 18, dt); K.hd = th; K.block(px, pz, dt); this.px = K.x; this.pz = K.z; K.v = dt > 0 ? Math.min(9, Math.hypot(K.x - px, K.z - pz) / dt) : K.v; K.run = m > .15; K.sprint = false; K.wish = m > .15 ? [sn, -cs] : null;
    // what is seen, heard and felt of it
    if (this.tanda < 1 && this.t >= g.bahu) { this.tanda = 1; const s = this.m ? 1 : -1, k = this.k === 'terjun' ? 1.25 : 1; K.kam.hentak(-.15 * k, 1.5, .024 * s * k); K.guncang = Math.max(K.guncang || 0, .55 * k); K.sound.gedebuk?.(.5 * k); K.jejak(.30, 1.1 * k, th); }
    if (this.tanda < 2 && this.t >= g.kaki) { this.tanda = 2; K.kam.hentak(-.045, 0, 0); K.jejak(.15, .5, th); K.sound.tapak?.(this.m ? -.3 : .3, .9, K.game.rider.tepi ? 1 : 0, K.game.wet); }
    void t0; if (this.t >= c.T || !g.diam && this.t >= g.batal.lari || m > .15 && this.t >= g.batal.lari) this.lepas(i);
  }
  // back to walking on his own feet, in the middle of the step he is in
  lepas(i) {
    const K = this.K, a = K.a, v = K.v, lari = i && Math.hypot(i.x, i.y) > .15; this.c = null; this.akhir = 0; if (v > 2.6 && !this.g.diam) { const key = v > 6.2 ? 'Sprint' : 'Run'; const P = K.P; K.J.ke(K.J.k[this.k], this.t, P, null, this.m); P.carry(this.th, 0, 0, 0).run(); for (const q of P.P) q.y += .98 - P.P[0].y; a.join(-this.th, key, this.cocok(key, P, this.th)); } else a.reset(-this.th); K.x0 = K.x; K.z0 = K.z; a.position.x = a.position.z = 0; a.position.y = K.y; K.run = lari && v > 2.6; if (v > 2.6 && !this.g.diam) this.condong = Math.max(this.condong, .36); a.step(1 / 240, v > 2.6 && !this.g.diam ? { x: -Math.sin(this.th), z: Math.cos(this.th), run: true, effort: 1 } : {}); this.baru = [this.g.diam ? .34 : KELUAR, RENDAH];
  }

  // off at once: not first a step and then another, but straight into the middle of one, leaning into it. The ground lets go of him over a sixth of a second
  sambar(th, key) { const K = this.K, a = K.a, T = this.Tb[key].T; this.th = th; this.akhir = 0; a.join(-th, key, T * (.125 + (Math.random() < .5 ? .5 : 0))); K.x0 = K.x; K.z0 = K.z; a.position.x = a.position.z = 0; a.position.y = K.y; this.baru = [.19, .19]; this.lepasT = .17; this.condong = Math.max(this.condong, key === 'Sprint' ? .42 : .24); }

  // ---- which moment of the run looks most like the way he stands now
  tabel() { const K = this.K, a = K.a, S = K.s, R = new Float32Array(264); this.Tb = {}; const kaki = (R, j) => { const r = S.rest[j], o = j * 12; return [R[o] * r.x + R[o + 1] * r.y + R[o + 2] * r.z + R[o + 3], R[o + 4] * r.x + R[o + 5] * r.y + R[o + 6] * r.z + R[o + 7], R[o + 8] * r.x + R[o + 9] * r.y + R[o + 10] * r.z + R[o + 11]]; }; this.kaki_ = kaki; for (const key of ['Run', 'Sprint']) { const T = a.join(0, key, 0), L = []; for (let i = 0; i < 16; i++) { a.join(0, key, i / 16 * T); S.walk(R); const h = kaki(R, 0), l = kaki(R, 12), r = kaki(R, 20); L.push([l[2] - h[2], l[1], r[2] - h[2], r[1]]); } this.Tb[key] = { T, L }; } a.reset(0); }
  // P: how he stands now, looking the way th
  cocok(key, P, th) { const { T, L } = this.Tb[key], sn = Math.sin(th), cs = Math.cos(th), h = P.P[0], z = q => -((q.x - h.x) * sn - (q.z - h.z) * cs), y0 = h.y - .98, l = P.P[12], r = P.P[20], A = [z(l), l.y - y0, z(r), r.y - y0]; let b = 0, k = 1e9; L.forEach((q, i) => { let s = 0; for (let j = 0; j < 4; j++) s += (q[j] - A[j]) ** 2 * (j & 1 ? 1.6 : 1); if (s < k) { k = s; b = i; } }); return (b + .5) / 16 * T; }
  // from a run into a sprint without the steps in between: the same foot goes on, only faster
  ngebut() { const K = this.K, a = K.a, P = K.P; if (this.c) return; K.s.walk(); P.read(K.s.v.value).run(); P.P.forEach(q => { q.y -= K.y; }); const t = this.cocok('Sprint', P, K.hd); this.th = K.hd; a.join(-K.hd, 'Sprint', t); K.x0 = K.x; K.z0 = K.z; a.position.x = a.position.z = 0; a.position.y = K.y; this.akhir = 0; this.baru = [.17, .17]; this.condong = Math.max(this.condong, .30); }

  // his hips still come up from the crouch and his back still leans while his feet already run: they stand where the walker puts them, so nothing slides and no shoe goes into the ground
  tapak(P) { P.run(); for (const o of JEJAK) { o.p.copy(P.P[o.l]); o.q.copy(P.G[o.l]); } }
  pijak(P) {
    const w = smooth(0, .12, this.akhir); for (const o of JEJAK) { const h = P.P[o.i], a = P.P[o.l], t = E1.copy(a).lerp(o.p, w); Q1.copy(P.G[o.l]).slerp(o.q, w); const y0 = this.K.y; t.y += Math.max(0, y0 + .100 - t.y); t.y += Math.max(0, y0 + .040 - t.y - E2.subVectors(P.rest[o.l + 1], P.rest[o.l]).applyQuaternion(Q1).y); /* neither heel nor toe in the road */ const d = E2.subVectors(t, h).normalize(), k = E3.subVectors(P.P[o.j], h); k.addScaledVector(d, -k.dot(d)); if (k.lengthSq() < 4e-4) k.set(Math.sin(this.th), .1, -Math.cos(this.th)); P.reach(o.w, t.x, t.y, t.z, k.normalize()); P.G[o.l].copy(Q1); P.q[o.l].copy(P.G[UP[o.l]]).conjugate().multiply(Q1); P.run(o.l); }
  }

  // ---- once a picture, after he has been moved: what he looks like. S: the stance to fill, from the clip or from his walk
  sikap(P, dt) {
    const K = this.K, x = K.x - K.x0, z = K.z - K.z0, L = this.L; this.akhir += dt; if (this.c) { K.J.ke(this.c, this.t, P, this.o, this.m); P.carry(this.th, x, K.y, z); } else { K.s.walk(); P.read(K.s.v.value); tenang(P, x, z, K.hd, 1 - smooth(.1, 1.0, K.v), K.udara ? 1 : .5); } this.condong = damp(this.condong, 0, 5.5, dt); const hidup = this.c || L.on || this.baru || this.condong > .01, kunci = hidup && !this.c; if (kunci) this.tapak(P); if (this.condong > .01 && !this.c) for (const [j, k] of [[0, .30], [1, .35], [2, .35], [4, -.25], [5, -.25]]) { Q1.setFromAxisAngle(E1.set(1, 0, 0), -this.condong * k); if (j) P.q[j].multiply(Q1); else P.q[0].multiply(Q1); } if (this.baru) { L.mulai(P, x, K.y, z, this.baru[0], this.baru[1], 9); this.baru = null; } const siul = K.panggil?.siul > 0; if (hidup || siul) { L.pakai(P, dt); P.run(); if (kunci) this.pijak(P); } L.ingat(P, x, K.y, z, dt); if (siul && !this.c) this.bersiul(P, K.panggil.siul); if (hidup || siul || !this.c) P.write(K.s.v.value);
  }
  // the same for a stance somebody else worked out (the leap onto the bike)
  susul(P, dt) { const K = this.K, x = K.x - K.x0, z = K.z - K.z0, L = this.L; if (this.baru) { L.mulai(P, x, K.y, z, this.baru[0], this.baru[1], 9); this.baru = null; } L.pakai(P, dt); P.run().write(K.s.v.value); L.ingat(P, x, K.y, z, dt); }
  // two fingers in his mouth, whatever his legs are doing. t: seconds left of it
  bersiul(P, t) { const w = smooth(0, .16, t) * smooth(.72, .58, t); if (w < .01) return; const h = P.P[5], f = Q1.copy(P.G[5]), m = E1.set(.012, .045, -.135).applyQuaternion(f), x = h.x + m.x, y = h.y + m.y, z = h.z + m.z; const s = E2.set(.9, -.55, .15).applyQuaternion(P.G[3]); P.reach(1, x, y - .02, z, s, w); P.run(17); P.q[4].multiply(Q1.setFromAxisAngle(E1.set(1, 0, 0), .10 * w)); P.run(4); }
}

// ---- the eye answers to what his body does: a dip, a wider look, a tilt, each on a spring of its own that never swings past
export class Kam {
  constructor() { this.y = this.vy = this.f = this.vf = this.r = this.vr = 0; }
  hentak(y, f, r) { this.vy += y * 15 * Math.E; this.vf += f * 9 * Math.E; this.vr += r * 11 * Math.E; } // how far it goes at most: metres down, degrees wider, radians over
  step(dt) { const p = (x, v, w) => { const k = (this[v] + w * this[x]) * dt, e = Math.exp(-w * dt); this[v] = (this[v] - w * k) * e; this[x] = (this[x] + k) * e; }; p('y', 'vy', 15); p('f', 'vf', 9); p('r', 'vr', 11); }
}
