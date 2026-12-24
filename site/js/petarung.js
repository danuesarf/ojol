// Somebody who fights. What he does comes out of recordings (tools/orang/laga.py), but where his shoes stand does not: each of them stays where it was put down until it is needed elsewhere, and
// then takes a step. So he can be pushed, pulled, turned or drawn towards his man any way at all and nothing slides. No two movements are ever mixed: the next one is there at once and what is
// left of the old one dies away (luruh.js), which is why he may break off anything at any moment.
//
// Everything about his body is measured from the spot he stands on, turned with the world: right +x, north -z. sc: how much bigger he is than the skeleton all of them share.
import { T, V3, clamp, damp, lerp, smooth } from './gfx.js';
import { wrap } from './net.js';
import { JN as J, UP } from './sosok.js';
import { Sikap } from './sikap.js';
import { Luruh } from './luruh.js';

const E1 = V3(), E2 = V3(), E3 = V3(), E4 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), O = { x: 0, z: 0 }, BALIK = { 7: 15, 15: 7, 9: 17, 17: 9, 13: 21, 21: 13 }, GAGANG = { 9: 0, 17: 1, 13: 2, 21: 3 };
const kaki = (w, i, j, l, t) => ({ w, i, j, l, t, x: 0, y: 0, z: 0, x0: 0, z0: 0, st: 1, u: 0, lama: .16, tinggi: .06, D: V3(), A: V3() }); // st 1: it stands, 0: it is taking a step, 2: the recording has it in the air
// a spring that is knocked and comes to rest again
class Pegas { constructor(w, z) { this.x = V3(); this.v = V3(); this.w = w; this.z = z; } step(dt) { const { x, v, w, z } = this; let n = Math.ceil(dt / .008); for (const h = dt / (n || 1); n > 0; n--) { v.addScaledVector(x, -w * w * h).multiplyScalar(1 / (1 + 2 * z * w * h)); x.addScaledVector(v, h); } } }

export class Petarung {
  // o: sc, L (what remembers how he looked), lantai (Tapak), tapak(foot, how hard)
  constructor(jurus, rest, o = {}) {
    this.J = jurus; this.k = jurus.k; this.rest = rest; this.P = new Sikap(rest); this.L = o.L || new Luruh(rest); this.sc = o.sc || 1; this.lantai = o.lantai; this.bunyi = o.tapak; this.F = [kaki(2, J.upL, J.legL, J.footL, J.toeL), kaki(3, J.upR, J.legR, J.footR, J.toeR)];
    this.dada = new Pegas(15, .50); this.kepala = new Pegas(19, .42); this.di(0, 0, 0);
  }
  di(x, z, hd) { this.x = x; this.z = z; this.y = 0; this.hd = this.mau = hd; this.vx = this.vz = this.wx = this.wz = this.px = this.pz = 0; this.kd = 1; this.c = null; this.nama = ''; this.t = this.tk = 0; this.m = false; this.laju = 1; this.beku = 0; this.getar = 0; this.jaga = this.jagaM = 0; this.runduk = this.rundukM = 0; this.tekuk = V3(); this.incar = null; this.tahan = null; this.tarik = null; this.baru = null; this.lihat = null; this.belok = 9; this.diam = 0; this.dada.x.set(0, 0, 0); this.dada.v.set(0, 0, 0); this.kepala.x.set(0, 0, 0); this.kepala.v.set(0, 0, 0); this.pasang = 1; this.loko = null; this.rebah = 0; this.L.n = 0; this.L.t = 1e9; return this; }
  get maju() { return this.c ? this.t / this.c.T : 1; }

  // ---- a move out of the recordings. o: laju (how fast), masuk [arms and legs, hips] seconds the old one lingers, dari (starts there), tarik { x, z, t } metres he is drawn along until then (p: fast at first), cermin
  main(nama, o = {}) {
    const c = this.k[nama]; if (!c) return false; const ks = c.ev?.ks ?? 1; this.m = o.cermin ?? (ks !== 0 && ks !== this.kd); this.c = c; this.nama = nama; this.t = o.dari || 0; this.laju = o.laju || 1; this.lajuA = o.aba || null; this.J.ke(c, this.t, this.P, O, this.m); this.ox = O.x; this.oz = O.z; this.tarik = o.tarik ? { ...o.tarik, t0: this.t, u: 0 } : null; this.akar = o.akar ?? 1; this.baru = o.masuk || [.09, .13]; this.incar = null; this.berputar = c.ev?.putaran && !o.sekali; this.belok = o.belok ?? 9; this.kd0 = this.kd; return true;
  }
  // back to his stance. T: how long what he did lingers
  siaga(T = .20, pinggul = T * 1.15) { if (this.c) { const kd = this.c.ev?.kd ?? 0; if (kd) this.kd = this.m ? -kd : kd; } this.c = null; this.nama = ''; this.tarik = null; this.incar = null; this.baru = [T, pinggul]; this.belok = 9; }
  // which limb strikes, and where that joint is in the world
  sendi(j) { return this.m ? BALIK[j] ?? j : j; }
  titik(j, o) { const p = this.P.P[j]; return o.set(this.x + p.x * this.sc, this.y + p.y * this.sc, this.z + p.z * this.sc); }
  // the body takes a blow. x, z: which way it goes, k: how hard, atas: 0 in the stomach .. 1 in the face, samping: how far it turns him, -1 to his left .. 1 to his right
  kejut(x, z, k, atas, samping = 0) { const c = Math.cos(this.hd), s = Math.sin(this.hd), f = x * s - z * c, r = x * c + z * s; /* where he looks, and to his right */ this.dada.v.x += -f * k * (atas > .5 ? 5 : -7); this.dada.v.z += -r * k * 6; this.dada.v.y += samping * k * 9 * (.4 + .6 * atas); this.kepala.v.x += -f * k * (3 + 13 * atas); this.kepala.v.z += -r * k * (3 + 9 * atas); this.kepala.v.y += samping * k * 17 * atas; }
  dorong(x, z, v) { this.px += x * v; this.pz += z * v; }

  // ---- moves him over the ground
  langkah(dt) {
    if (this.beku > 0) { this.beku -= dt * (this.kt || 1); /* a stop is felt in real time, however slow the world runs */ this.getar = this.beku > 0 ? this.getar : 0; return; } const c = this.c, x1 = this.x, z1 = this.z; let dx = 0, dz = 0; this.tk += dt;
    if (c) {
      const A = this.lajuA, k = A && this.t < A.t ? A.k : this.laju, t0 = this.t; this.t += dt * k; if (this.berputar && this.t >= c.T) { this.t -= c.T; this.ox = this.oz = 0; } const t = Math.min(c.T, this.t); this.J.ke(c, t, this.P, O, this.m); const u = (O.x - this.ox) * this.akar * this.sc, w = (O.z - this.oz) * this.akar * this.sc; this.ox = O.x; this.oz = O.z; const cs = Math.cos(this.hd), sn = Math.sin(this.hd); dx = cs * u - sn * w; dz = sn * u + cs * w;
      const q = this.tarik; if (q) { const a = clamp((t - q.t0) / Math.max(.01, q.t - q.t0), 0, 1), s = q.p ? 1 - (1 - a) ** q.p : smooth(0, 1, a); dx += q.x * (s - q.u); dz += q.z * (s - q.u); q.u = s; if (s >= 1) this.tarik = null; } void t0;
    }
    // his own steps, and what somebody else gives him
    const jl = c && !c.ev?.putaran ? 0 : 1; this.vx = damp(this.vx, this.wx * jl, jl ? 13 : 16, dt); this.vz = damp(this.vz, this.wz * jl, jl ? 13 : 16, dt); dx += (this.vx + this.px) * dt; dz += (this.vz + this.pz) * dt; { const e = Math.exp(-6.5 * dt); this.px *= e; this.pz *= e; }
    this.pindah(dx, dz); const d = wrap(this.mau - this.hd), b = this.belok * dt; this.hd = wrap(this.hd + clamp(d * (1 - Math.exp(-16 * dt)), -b, b)); const L = this.lantai; if (L) this.y = damp(this.y, L.soft(this.x, this.z), 18, dt); if (dt > 0) { this.lx = (this.x - x1) / dt; this.lz = (this.z - z1) / dt; }
    this.dada.step(dt); this.kepala.step(dt); this.jaga = damp(this.jaga, this.jagaM, 26, dt); this.runduk = damp(this.runduk, this.rundukM, 14, dt); if (this.tahan) { this.tahan.t += dt; if (this.tahan.t > this.tahan.T) this.tahan = null; }
  }
  pindah(dx, dz) { let x = this.x + dx, z = this.z + dz; const L = this.lantai; if (L) { const n = this.n ??= { x: 0, z: 0 }; for (let q = 0; q < 3; q++) { const d = L.d(x, z); if (d >= .30) break; L.out(x, z, n); if (!n.x && !n.z) { x = this.x; z = this.z; break; } x += n.x * (.30 - d) * 1.02; z += n.z * (.30 - d) * 1.02; } } this.x = x; this.z = z; }

  // ---- what he looks like now
  sikap(dt) {
    const P = this.P, c = this.c, fr = this.beku > 0 ? 0 : dt; if (c) this.J.ke(c, Math.min(c.T, this.t), P, null, this.m); else if (this.loko) { const l = this.loko; this.lu = (this.lu || 0) + (l.len ? Math.hypot(this.lx || 0, this.lz || 0) / (l.len * this.sc) : 1 / l.t) * fr; l.ke(this.R ??= new Float32Array(264), this.lu, 1, true); P.read(this.R); } else this.J.ke(this.k.kuda, this.tk % this.k.kuda.T, P, null, this.kd < 0);
    P.carry(this.hd, 0, 0, 0); if (this.baru) { this.L.mulai(P, 0, 0, 0, ...this.baru); this.baru = null; } this.L.pakai(P, fr); if (fr > 0 || this.L.n < 2) this.L.ingat(P, 0, 0, 0, dt); this.lapis(fr); this.pijak(fr); return P;
  }
  // everything that is laid on top of the recording: he leans into his steps, shakes from a blow, keeps his hands up, looks at his man
  lapis(dt) {
    const P = this.P, cs = Math.cos(this.hd), sn = Math.sin(this.hd), vf = this.vx * sn - this.vz * cs, vr = this.vx * cs + this.vz * sn, K = this.tekuk; K.x = damp(K.x, clamp(-vf * .055, -.16, .12) - this.runduk * .22, 10, dt); K.z = damp(K.z, clamp(-vr * .05, -.14, .14), 10, dt); K.y = damp(K.y, clamp(vr * .04, -.1, .1), 10, dt);
    const D = this.dada.x, H = this.kepala.x, mx = clamp(K.x + D.x, -.9, .7), my = clamp(K.y + D.y, -.9, .9), mz = clamp(K.z + D.z, -.7, .7), put = (j, x, y, z) => { /* round axes that go with the way he faces, whatever that joint is doing */ if (Math.abs(x) + Math.abs(y) + Math.abs(z) < .002) return; Q1.setFromAxisAngle(E1.set(cs, 0, sn), x); Q2.setFromAxisAngle(E1.set(0, 1, 0), -y); Q1.premultiply(Q2); Q2.setFromAxisAngle(E1.set(-sn, 0, cs), z); Q1.premultiply(Q2); const g = P.G[UP[j]]; Q2.copy(g).conjugate().multiply(Q1).multiply(g); P.q[j].premultiply(Q2); };
    P.p.y -= .085 * this.runduk; P.run(); if (Math.abs(mx) + Math.abs(my) + Math.abs(mz) > .003) for (const j of [J.sp0, J.sp1, J.sp2]) { put(j, mx / 3, my / 3, mz / 3); P.run(j); } if (Math.abs(H.x) + Math.abs(H.y) + Math.abs(H.z) > .003) for (const j of [J.neck, J.head]) { put(j, clamp(H.x, -1, .8) / 2, clamp(H.y, -1.1, 1.1) / 2, clamp(H.z, -.7, .7) / 2); P.run(j); }
    // his eyes
    if (this.lihat && this.lihatK !== 0) { const h = P.P[J.head], a = Math.atan2(this.lihat.x - this.x - h.x * this.sc, -(this.lihat.z - this.z - h.z * this.sc)), f = E2.set(0, 0, -1).applyQuaternion(P.G[J.head]), b = Math.atan2(f.x, -f.z), d = clamp(wrap(a - b), -.8, .8) * (this.lihatK ?? .8) * (1 - smooth(1.5, 2.2, Math.abs(wrap(a - this.hd)))); this.lm = damp(this.lm || 0, d, 14, dt); if (Math.abs(this.lm) > .01) { for (const j of [J.neck, J.head]) { put(j, 0, this.lm / 2, 0); P.run(j); } } }
    // hands up in front of his face
    const g = this.jaga; if (g > .02) { const h = P.P[J.head], to = (w, r, y, f, k) => { const s = w ? 1 : -1; E1.set(h.x + cs * r * s + sn * f, h.y + y, h.z + sn * r * s - cs * f); E2.set(cs * s * .55 - sn * .2, -.9, sn * s * .55 + cs * .2).normalize(); P.reach(w, E1.x, E1.y, E1.z, E2, k); P.run(w ? J.handR : J.handL); }, d = this.kd > 0 ? 0 : 1; to(d, .075, -.035, .265, g); to(1 - d, .085, -.075, .195, g); }
    // one hand goes to meet what comes (a parry), or a fist or a foot finds the very spot it is meant for
    const q = this.tahan; if (q) { const e = smooth(0, q.naik, q.t) * smooth(q.T, q.T - q.turun, q.t); if (e > .01) for (const a of q.L) { const s = a.w ? 1 : -1; E1.set((a.x - this.x) / this.sc, (a.y - this.y) / this.sc, (a.z - this.z) / this.sc); const b = P.P[a.w ? J.armR : J.armL]; E3.subVectors(E1, b); const l = E3.length(); if (l > .56) E3.multiplyScalar(.56 / l); E1.addVectors(b, E3); E2.set(cs * s * .8 + sn * .1, a.siku ?? -.7, sn * s * .8 - cs * .1).normalize(); P.reach(a.w, E1.x, E1.y, E1.z, E2, e); P.run(a.w ? J.foreR : J.foreL); } }
    const I = this.incar; if (I && this.c && GAGANG[I.j] !== undefined) { const w = Math.exp(-(((this.t - I.t) / (this.t < I.t ? .055 : .075)) ** 2)) * I.k; if (w > .03) { const j = I.j, g_ = GAGANG[j], p = P.P[P.L[g_].l]; E1.set((I.x - this.x) / this.sc, (I.y - this.y) / this.sc, (I.z - this.z) / this.sc); const f = E3.subVectors(E1, P.P[P.L[g_].i]).normalize(); E1.addScaledVector(f, g_ > 1 ? -.24 : -.165); E3.subVectors(E1, p); const l = E3.length(), most = g_ > 1 ? .34 : .40; if (l > most) E3.multiplyScalar(most / l); E1.copy(p).addScaledVector(E3, w); const a = P.P[P.L[g_].i], k = E4.subVectors(P.P[P.L[g_].j], a), n = E3.subVectors(E1, a).normalize(); k.addScaledVector(n, -k.dot(n)); if (k.lengthSq() < 1e-4) k.set(0, -1, 0); Q1.copy(P.G[P.L[g_].l]); P.reach(g_, E1.x, E1.y, E1.z, k.normalize()); P.G[P.L[g_].l].copy(Q1); P.q[P.L[g_].l].copy(P.G[P.L[g_].j]).conjugate().multiply(Q1); P.run(P.L[g_].l); } }
  }

  // ---- his shoes. The ball of the foot is what stands; heel and knee do as the recording says
  pijak(dt) {
    const P = this.P, R = this.rest, sc = this.sc, vx = this.lx || 0, vz = this.lz || 0, v = Math.hypot(vx, vz), c = this.c, gerak = c ? !c.ev?.putaran : !!this.loko, rebah = this.rebah; let turun = 0;
    for (const f of this.F) {
      const d = f.D.copy(P.P[f.t]), a = f.A.subVectors(P.P[f.l], d), y0 = R[f.t].y, X = this.x + d.x * sc, Z = this.z + d.z * sc, napak = d.y - y0 < (gerak ? .050 : .075), lain = this.F[f === this.F[0] ? 1 : 0]; if (rebah) { f.st = 2; f.x = X; f.z = Z; f.y = Math.max(0, d.y - y0); continue; } if (this.pasang) { f.x = X; f.z = Z; f.y = napak ? 0 : d.y - y0; f.st = napak ? 1 : 2; f.u = 1; }
      if (f.st === 1) { if (!napak) { f.st = 2; f.u = 0; } else { const e = Math.hypot(X - f.x, Z - f.z), most = gerak ? .26 : clamp(.085 + .055 * v, .10, .23); if (e > most && (lain.st !== 0 || lain.u > .55) || e > .44) { f.st = 0; f.u = 0; f.x0 = f.x; f.z0 = f.z; f.lama = gerak ? .13 : clamp(.185 - .020 * v, .115, .17); f.tinggi = clamp(.030 + .11 * e, .04, .10); f.most = most; } } }
      if (f.st === 0) { f.u = Math.min(1, f.u + dt / f.lama); const s = f.u * f.u * (3 - 2 * f.u), sisa = (1 - f.u) * f.lama, k = v > .15 ? Math.min(.8 * f.most / v, .10) : 0, tx = X + vx * (sisa + k), tz = Z + vz * (sisa + k); f.x = lerp(f.x0, tx, s); f.z = lerp(f.z0, tz, s); f.y = f.tinggi * Math.sin(Math.PI * Math.min(1, f.u * 1.04)) ** .9 || 0; if (!napak && gerak) f.st = 2; else if (f.u >= 1) { f.st = 1; f.y = 0; this.bunyi?.(f === this.F[0] ? 0 : 1, clamp(.25 + v * .12, .2, .8)); } }
      if (f.st === 2) { f.u += dt / .06; const s = 1 - Math.exp(-dt * 34); f.x += (X - f.x) * s; f.z += (Z - f.z) * s; if (f.u > 1.6) { f.x = X; f.z = Z; } const y = Math.max(0, d.y - y0); f.y = damp(f.y, y, 40, dt); if (napak && f.y < .06) { f.st = 1; f.y = 0; this.bunyi?.(f === this.F[0] ? 0 : 1, gerak ? .6 : .3); } }
      // may the hips stay up there? The leg is only so long
      const L = P.L[f.w], h = P.P[f.i], ax = (f.x - this.x) / sc + a.x, ay = y0 + f.y + a.y, az = (f.z - this.z) / sc + a.z, g = Math.hypot(ax - h.x, az - h.z), l = (L.lu + L.lv) * .992, up = Math.sqrt(Math.max(.05, l * l - Math.min(g, l * .9) ** 2)); turun = Math.max(turun, h.y - (ay + up)); f.ax = ax; f.ay = ay; f.az = az;
    }
    this.pasang = 0; if (rebah) { P.run(); return; } this.turun = Math.max(clamp(turun, 0, .13), damp(this.turun || 0, 0, 12, dt)); if (this.turun > .001) { P.p.y -= this.turun; P.run(); }
    for (const f of this.F) { const h = P.P[f.i], k = E1.subVectors(P.P[f.j], h), n = E2.set(f.ax - h.x, f.ay - h.y, f.az - h.z).normalize(); k.addScaledVector(n, -k.dot(n)); if (k.lengthSq() < 9e-4) k.set(Math.sin(this.hd), .1, -Math.cos(this.hd)); Q1.copy(P.G[f.l]); P.reach(f.w, f.ax, f.ay, f.az, k.normalize()); P.G[f.l].copy(Q1); P.q[f.l].copy(P.G[UP[f.l]]).conjugate().multiply(Q1); P.run(f.l); }
    if (this.getar > 0) { const g = this.getar * .02; P.p.x += (Math.random() - .5) * g; P.p.z += (Math.random() - .5) * g; P.run(); }
  }
}
