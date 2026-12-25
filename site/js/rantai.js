// The chain a blow runs through: hips, then back, then shoulder, and the wrist hardly at all. And how he stands and steps while nobody hits anybody: one foot ahead of the other, knees soft, his weight going forwards and back.
// All of it is laid on top of whatever clip plays, so a recording and a pose made by hand get the same. What belongs to one picture is worked out in this order and in no other (petarung.js, sikap):
//   A  the clip, in steps of no more than DT    B  this file, and the springs    C  eyes, hands, feet, and what he holds    D  out to the figure
import { T, V3, clamp, damp, lerp, smooth } from './gfx.js';
import { JN as J, UP } from './sosok.js';
import { Sikap } from './sikap.js';
import { wrap } from './net.js';

export const DT = .05;
const RAD = Math.PI / 180, ATAS = V3(0, 1, 0), KAKI = [[2, J.upL, J.legL, J.footL, J.toeL], [3, J.upR, J.legR, J.footR, J.toeR]], PG = [J.sp0, J.sp1, J.sp2];
const MULUS = .025, PINGGUL = .060, DADA = .010, BAHU = -.035, TAHAN = .07; // seconds each of them is ahead of the blow (what is smoothed comes MULUS later), and how long he stays in it once it has landed
// how he stands. lebar: the balls of his feet from the middle, jarak: ahead of it and behind it, lutut: how far the front and the back knee are bent, jari: how far those toes point outwards; degrees
const KUDA = { lebar: .138, jarak: .165, lutut: [29, 33], jari: [3, 24] }, JAGA = { lebar: .148, jarak: .185, lutut: [37, 42], jari: [4, 27] };
// how far his hips and his chest lean forward, standing and with his guard up, radians; and how much of the bend between them each part of his back has
const PUNGGUNG = [.07, .45, .12, .54], RUAS = [.26, .36, .38];
const E1 = V3(), E2 = V3(), E3 = V3(), F1 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), Q3 = new T.Quaternion(), Q4 = new T.Quaternion(), QY = new T.Quaternion(), QF = new T.Quaternion(), M4 = new T.Matrix4(), AK = [V3(), V3()], LU = [V3(), V3()], HX = [V3(), V3()], GK = [new T.Quaternion(), new T.Quaternion()], AR = new Float32Array(264);
const arahQ = q => Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), putarY = (q, a) => q.premultiply(Q4.setFromAxisAngle(ATAS, -a)); // which way it faces, to his right; and turned to his right by a

const batas = (y, a, m) => { const q = clamp(y + a, -m, m) - y; return a > 0 ? clamp(q, 0, a) : clamp(q, a, 0); };
// ---- where in a blow he is: 0 not in it, -1 wound up, 1 all the way through. Slowly into the wind-up, all at once out of it, held for a moment, slowly back
export function fase(n, t) {
  const a = Math.max(n.mulai, n.hit - .46), c = n.hit - .13, b = clamp(n.ancang ?? n.tarik, a + .05, Math.max(a + .06, c)); if (t <= a) return 0; if (t < b) return -(1 - (1 - (t - a) / (b - a)) ** 2); if (t < c) return -1;
  if (t < n.hit) { const u = (t - c) / .13; return -1 + 2 * u * u * (3 - 2 * u); } if (t < n.hit + TAHAN) return 1; const u = (t - n.hit - TAHAN) / .28; return u >= 1 ? 0 : 1 - u * u * (3 - 2 * u);
}
// how much of a turn the clip has in it by itself, in his hips and in his back, and which way it goes. What is missing is made up for
const ukur = (J_, n) => n.rt ??= (() => {
  const c = J_.k[n.c]; let p0 = 0, d0 = 0, p = 0, d = 0, p1 = 9, p2 = -9, d1 = 9, d2 = -9, pa = 0; for (let i = 0; i <= 14; i++) { const t = clamp(n.hit - .36 + .03 * i, 0, c.T); J_.sendi(c, t, 0, Q1); Q2.copy(Q1); for (const j of PG) Q2.multiply(J_.sendi(c, t, j, Q3)); const y = arahQ(Q1), k = wrap(arahQ(Q2) - y); if (i) { p += wrap(y - p0); d += wrap(k - d0); } p0 = y; d0 = k; p1 = Math.min(p1, p); p2 = Math.max(p2, p); d1 = Math.min(d1, d); d2 = Math.max(d2, d); if (i === 5) pa = p + d; }
  const a = p + d - pa; return { pin: (p2 - p1) / RAD, dada: (d2 - d1) / RAD, arah: Math.abs(a) > .12 ? Math.sign(a) : -Math.sign(n.sisi || .01) };
})();

// both feet as they are now; and back to there, whatever has become of the hips. A: the ankle, G: how the shoe is turned, k: where the knee points (it is carried along with the leg)
const catat = P => { for (let i = 0; i < 2; i++) { const [w, a, , l] = KAKI[i]; AK[i].copy(P.P[l]); GK[i].copy(P.G[l]); HX[i].subVectors(P.P[l], P.P[a]).normalize(); P.poros(w, LU[i]); } };
const kaki = (P, i, A, G, k) => { const [w, a, , l] = KAKI[i], h = E1.subVectors(A, P.P[a]).normalize(); E2.copy(k).applyQuaternion(Q3.setFromUnitVectors(HX[i], h)); E2.addScaledVector(h, -E2.dot(h)); if (E2.lengthSq() < 4e-4) E2.set(0, .1, -1).applyQuaternion(P.G[0]); P.reach(w, A.x, A.y, A.z, E2.normalize()); P.G[l].copy(G); P.q[l].copy(P.G[UP[l]]).conjugate().multiply(G); P.run(l); };
const kembali = P => { for (let i = 0; i < 2; i++) kaki(P, i, AK[i], GK[i], LU[i]); };
// walking about: his hips go only part (goyang) of the way from side to side that the recording has them, and his feet do not notice; standing there (diam: 0..1) his feet are under him. x, z, hd: where he is, and which way he looks
export function tenang(P, x, z, hd, diam = 0, goyang = .5) {
  const sn = Math.sin(hd), cs = Math.cos(hd); P.run(); catat(P); const o = ((P.p.x - x) * cs + (P.p.z - z) * sn) * (1 - goyang) * (1 - diam); P.p.x -= cs * o; P.p.z -= sn * o; if (diam > .01) for (let i = 0; i < 2; i++) { const A = AK[i], l = ((A.x - x) * cs + (A.z - z) * sn) * .26 * diam; A.x -= cs * l; A.z -= sn * l; /* and his knees look where his shoes look */ LU[i].normalize().lerp(E1.set(0, 0, -1).applyQuaternion(GK[i]), .85 * diam); } P.run(); kembali(P); return P;
}

export class Rantai {
  constructor() { this.w = 1; this.wp = 0; this.jl = 0; this.u = Math.random(); this.pu = 0; this.maju = 1; this.e = 0; this.pin = this.dada = this.angguk = this.bahu = this.dorong = this.turun = this.ld = this.na = this.nb = this.nd = 0; this.nf = Math.random() * 6; this.nl = .9 + .2 * Math.random(); this.S = null; this.wq = [new T.Quaternion(), new T.Quaternion()]; this.wn = [0, 0]; this.wt = [0, 0]; this.sb = [1, 1]; this.D = V3(); this.Dv = V3(); this.Dn = 0; }

  // ---- B. p: he, in the pose of his clip, turned with the world. fr: how much time went by for him
  badan(p, fr) {
    const P = p.P, c = p.c, n = p.nd, bebas = !p.rebah && !p.loko, pukul = bebas && c && n && p.t < n.hit + .40; let a = 0, b = 0, x = 0, s = 0, m = 0, y = 0, e = 0;
    if (pukul) { const r = ukur(p.J, n), k = (n.kaki ? .62 : 1) * (n.b ? 1.15 : .92), d = r.arah * (p.m ? -1 : 1), t = p.t + MULUS, f = q => p.anc ? 0 : fase(n, t + q), h = f(PINGGUL), g = f(DADA), l = f(BAHU); a = d * clamp(42 - r.pin, 0, 20) * k * RAD * h * (h > 0 ? .6 : 1); b = d * clamp(48 - r.dada, 0, 24) * k * RAD * g * (g > 0 ? .6 : 1); s = d * (n.s ? 13 : 7) * k * RAD * l * (l > 0 ? .5 : 1); x = n.naik < -.5 ? -.17 * k * g : n.naik > .6 ? .12 * k * g : -.05 * k * g; m = (h > 0 ? .055 : .035) * h * k; y = h < 0 ? .030 * h * k : 0; e = p.anc ? 0 : smooth(n.mulai, n.mulai + .10, p.t) * (1 - smooth(n.hit - .11, n.hit - .004, p.t));
      /* never further round than a man gets */ Q1.copy(P.q[0]); const y0 = wrap(arahQ(Q1) - p.hd); for (const j of PG) Q1.multiply(P.q[j]); const y1 = wrap(arahQ(Q1) - p.hd); a = batas(y0, a, .85); b = batas(y1 + a, b, 1.10); }
    const q = 1 / MULUS; this.pin = damp(this.pin, a, q, fr); this.dada = damp(this.dada, b, q, fr); this.bahu = damp(this.bahu, s, q, fr); this.angguk = damp(this.angguk, x, q, fr); this.dorong = damp(this.dorong, m, q, fr); this.turun = damp(this.turun, y, q, fr); this.e = damp(this.e, e, 34, fr);
    this.w = damp(this.w, bebas && !c ? 1 : 0, bebas && !c ? 10 : 17, fr); this.wp = damp(this.wp, bebas && (!c || n && !p.ap) ? n && c ? n.kaki ? .30 : .85 : 1 : 0, 13, fr); this.nf += fr * 3.6 * this.nl; if (p.rebah || p.loko) return;
    if (this.wp > .01) this.punggung(p);
    // the hips are ahead of the clip on the way in and have come to rest when it lands. His feet know nothing about that
    const putar = Math.abs(this.pin) > .002 || Math.abs(this.dorong) + Math.abs(this.turun) > .001 || c && this.e > .02; if (putar) {
      P.run(); catat(P); if (c && this.e > .02) { p.J.sendi(c, Math.min(c.T, p.t + PINGGUL * this.e), 0, Q1, p.m); p.J.sendi(c, Math.min(c.T, p.t), 0, Q2, p.m); let y_ = wrap(arahQ(Q1) - arahQ(Q2)); y_ = clamp(y_, -.55, .55); this.ld = y_; } else this.ld = 0;
      putarY(P.q[0], this.pin + this.ld); const sn = Math.sin(p.hd), cs = Math.cos(p.hd); P.p.x += sn * this.dorong; P.p.z -= cs * this.dorong; P.p.y += this.turun; P.run(); kembali(P);
    }
    if (this.w > .01) this.tegap(p, fr); else this.jl = this.na = this.nb = this.nd = 0;
  }
  // ---- his back, as somebody carries it who is about to hit or to be hit: bent forward a little from the hips, a little round, belly in, eyes level. Never his hips out in front with his chest behind them, whatever the clip says.
  // Standing there he is brought to that; in a blow only what goes too far the other way is taken back
  punggung(p) {
    const P = p.P, sn = Math.sin(p.hd), cs = Math.cos(p.hd), w = this.w, k = Math.max(0, this.wp - w), jg = this.jg || 0; P.run(); const condong = j => { E1.set(0, 1, 0).applyQuaternion(P.G[j]); return Math.atan2(E1.x * sn - E1.z * cs, E1.y); }, pas = (a, b, m) => b + m * Math.tanh((a - b) / m) - a, lebih = x => x > 0 ? x * x / (x + .07) : 0;
    const a = condong(0), b = condong(J.sp2), f = b - a, d0 = w * pas(a, lerp(PUNGGUNG[0], PUNGGUNG[2], jg), .07) + k * lebih(-.07 - a), d1 = w * pas(b, lerp(PUNGGUNG[1], PUNGGUNG[3], jg), .09) + k * (lebih(-.07 - a) + lebih(.20 - f) - .6 * lebih(f - .62)); if (Math.abs(d0) + Math.abs(d1) < .004) return;
    const g = Math.abs(p.c ? this.wp : 1) * clamp((d1 + d0) * .5, -.05, .30); catat(P); P.q[0].premultiply(Q4.setFromAxisAngle(E1.set(cs, 0, sn), -d0)); P.p.x -= sn * .16 * g * (1 - w); P.p.z += cs * .16 * g * (1 - w); P.run(); PG.forEach((j, i) => { p.putar(j, -(d1 - d0) * RUAS[i], 0, 0); P.run(j); }); p.putar(J.neck, d1 * .5, 0, 0); P.run(J.neck); p.putar(J.head, d1 * .5, 0, 0); for (const j of [J.armL, J.armR]) p.putar(j, d1 * .55, 0, 0); P.run(); kembali(P);
  }
  // ---- how he stands: his feet as far apart as his hips are wide, one ahead of the other, his legs nearly straight; and if he goes anywhere he takes steps for it, whichever way he looks
  tegap(p, fr) {
    const P = p.P, w = this.w, sn = Math.sin(p.hd), cs = Math.cos(p.hd), jg = p.jaga > .5 || p.jagaM ? 1 : 0; this.jg = damp(this.jg || 0, jg, 14, fr); const K = q => lerp(KUDA[q], JAGA[q], this.jg), KL = (q, i) => lerp(KUDA[q][i], JAGA[q][i], this.jg);
    P.run(); const o = P.P[0]; for (let i = 0; i < 2; i++) { const B = P.P[KAKI[i][4]]; F1.setComponent(i, (B.x - o.x) * sn - (B.z - o.z) * cs); } catat(P); const dp = clamp((F1.x - F1.y) / .16, -1, 1); // which foot he has in front
    // where his feet belong
    const px = P.p.x, pz = P.p.z, G0 = arahQ(P.q[0]); let naik = 9; const f_ = Math.sin(this.nf), maju_ = .020 * f_ * (1 - this.jl), bob = .007 * Math.sin(this.nf * 2 - .7) * (1 - this.jl);
    { const x = -(px * cs + pz * sn) * .8, f = maju_ - .060 - (px * sn - pz * cs) * .8; P.p.x += (cs * x + sn * f) * w; P.p.z += (sn * x - cs * f) * w; } const pin = wrap(G0 - p.hd); if (Math.abs(pin) > .34) putarY(P.q[0], (Math.sign(pin) * .34 - pin) * w); P.run();
    for (let i = 0; i < 2; i++) {
      const [, a, , l, t] = KAKI[i], sd = i ? 1 : -1, d = i ? -dp : dp, ke = d > 0 ? 0 : 1, B = P.P[t], A = AK[i]; E3.subVectors(P.rest[t], P.rest[l]).applyQuaternion(GK[i]); /* from his ankle to the ball of that foot, as it was */ const jr = wrap(Math.atan2(E3.x, -E3.z) - p.hd), mau = sd * RAD * lerp(KL('jari', 1), KL('jari', 0), d * .5 + .5), dy = (mau - jr) * w; putarY(GK[i], dy); Q4.setFromAxisAngle(ATAS, -dy); const bx = A.x + E3.x, bz = A.z + E3.z, by = A.y; E3.applyQuaternion(Q4); const x = sd * K('lebar'), f = d * K('jarak'), tx = cs * x + sn * f, tz = sn * x - cs * f; A.set(lerp(bx, tx, w) - E3.x, by, lerp(bz, tz, w) - E3.z);
      // and how high his hips are over that with his knees soft
      const L = P.L[KAKI[i][0]], bk = lerp(KL('lutut', 1), KL('lutut', 0), d * .5 + .5) * RAD, r = Math.sqrt(L.lu * L.lu + L.lv * L.lv + 2 * L.lu * L.lv * Math.cos(bk)), h = P.P[a], g = Math.hypot(h.x - A.x, h.z - A.z); naik = Math.min(naik, A.y + Math.sqrt(Math.max(.05, r * r - g * g)) - h.y); E1.set(Math.sin(p.hd + mau * .55), .05, -Math.cos(p.hd + mau * .55)); LU[i].normalize().lerp(E1, w); void B; void ke;
    }
    P.p.y += (naik + bob) * w; P.run(); this.langkah(p, fr, w, sn, cs); kembali(P);
    // and he is alive up there: it goes through him from below, every part of him a little later
    const v = w * (1 - .6 * this.jl); this.nd = v * .035 * Math.sin(this.nf - .9); this.na = v * (-.012 + .024 * Math.sin(this.nf - .6)); this.nb = v * .050 * Math.sin(this.nf - 1.5);
  }
  // the way he steps: his legs run or walk along the way he goes, his hips turn part of the way there, and above them he stays with his man
  langkah(p, fr, w, sn, cs) {
    const vx = p.vx, vz = p.vz, v = Math.hypot(vx, vz) / p.sc, W = p.jalanL, R_ = p.lariL; this.jl = damp(this.jl, W && !p.c ? smooth(.40, 1.05, v) : 0, 11, fr); if (this.jl < .01 || !W) { this.pu = 0; return; } const P = p.P, S = this.S ??= new Sikap(P.rest);
    if (v > .15) { const th = wrap(Math.atan2(vx, -vz) - p.hd), a = Math.abs(th); if (this.jl < .15) { this.maju = a > 1.75 ? -1 : 1; this.pu = this.maju > 0 ? th : wrap(th - Math.PI); } else if (this.maju > 0 ? a > 2.0 : a < 1.45) this.maju = -this.maju; const ke = this.maju > 0 ? th : wrap(th - Math.PI); this.pu = clamp(this.pu + clamp(wrap(ke - this.pu), -9 * fr, 9 * fr), -2.1, 2.1); }
    /* short quick steps, shorter still when he goes sideways */ const lr = smooth(1.7, 2.5, v) * (this.maju > 0 ? 1 - .55 * Math.abs(Math.sin(this.pu)) : .15), amp = clamp(.34 + v / 5.2, .55, 1), pd = lerp(.80, .60, Math.abs(Math.sin(this.pu))), pj = lerp(W.len, R_.len * amp, lr) * pd; this.u += this.maju * v * fr / pj; if (lr < 1) W.ke(AR, this.u, 1 - lr, true); if (lr > 0) { R_.ke(AR, this.u, lr * amp, lr >= 1); R_.kecil(AR, lr, amp); } S.read(AR); S.run();
    const l = this.jl * w, pu = this.pu, hp = p.hd + pu * .55, Y = QY.setFromAxisAngle(ATAS, -(p.hd + pu)); for (let i = 0; i < 2; i++) { const [, , , q] = KAKI[i]; E1.copy(S.P[q]); E1.z *= pd; E1.applyQuaternion(Y); AK[i].lerp(E1, l); Q1.copy(S.G[q]); putarY(Q1, p.hd + pu * .80); GK[i].slerp(Q1, l); E2.set(Math.sin(p.hd + pu * .75), .12, -Math.cos(p.hd + pu * .75)); LU[i].normalize().lerp(E2, l); }
    // his hips: half as much from side to side as in the recording, and up and down with every step
    E1.set(S.p.x * .5, 0, S.p.z).applyQuaternion(Y); P.p.x = lerp(P.p.x, E1.x + sn * .02, l); P.p.z = lerp(P.p.z, E1.z - cs * .02, l); P.p.y = lerp(P.p.y, S.p.y - .035 - .03 * this.jg, l); const a0 = arahQ(P.q[0]), a1 = arahQ(S.q[0]) * .8; putarY(P.q[0], wrap(hp + a1 - a0) * l); this.lawan = wrap(hp + a1 - a0) * l; P.run(); { const d = -this.lawan / 3; for (const j of PG) { Q1.setFromAxisAngle(ATAS, -d); const g = P.G[UP[j]]; Q2.copy(g).conjugate().multiply(Q1).multiply(g); P.q[j].premultiply(Q2); P.run(j); } }
  }

  // ---- C. his hands on what he holds. A wrist gives a little and no more: what it cannot do the forearm does by turning, and what that cannot do comes out of the shoulder
  // k: 0 left, 1 right. D: which way the thing ought to point out of that fist. dua: both hands are on it, so either end of it will do for his thumb. depan, belakang: how far it may lean away from square to his forearm
  pergelangan(p, k, D, fr, dua = 0, depan = .85, belakang = .50) {
    const P = p.P, h = k ? J.handR : J.handL, f = k ? J.foreR : J.foreL, a = k ? J.armR : J.armL, W = this.wq[k], fd = E1.subVectors(P.P[h], P.P[f]).normalize(), g = E2.copy(D).multiplyScalar(dua ? this.sb[k] : 1), c = fd.dot(g), al = Math.asin(clamp(c, -1, 1)), most = al > 0 ? depan : belakang;
    if (Math.abs(al) > most) { F1.copy(g).addScaledVector(fd, -c); if (F1.lengthSq() < 1e-4) F1.set(0, 1, 0).addScaledVector(fd, -fd.y); F1.normalize(); g.copy(F1).multiplyScalar(Math.cos(most)).addScaledVector(fd, Math.sin(most) * Math.sign(c)); }
    // his forearm as it hangs on the upper arm, bent and not twisted: turning is counted from there. The grip along g, the long side of the hand as near to the forearm as that allows
    SX.subVectors(P.rest[h], P.rest[f]).normalize().applyQuaternion(P.G[a]); QF.setFromUnitVectors(SX, fd).multiply(P.G[a]); const H = E3.copy(fd).addScaledVector(g, -fd.dot(g)).normalize();
    M4.makeBasis(PEGANG[k], LURUS[k], SILANG[k]); Q1.setFromRotationMatrix(M4).conjugate(); M4.makeBasis(g, H, SX.crossVectors(g, H)); Q2.setFromRotationMatrix(M4).multiply(Q1); Q1.copy(QF).conjugate().multiply(Q2).normalize();
    // he gets there quickly but not at once; the grip itself never leaves the thing, unless he is just changing it
    if (!this.wn[k] || fr <= 0) { W.copy(Q1); this.wn[k] = 1; } else { if (W.dot(Q1) < 0) Q1.set(-Q1.x, -Q1.y, -Q1.z, -Q1.w); W.slerp(Q1, 1 - Math.exp(-28 * fr)); if (this.wt[k] > 0) this.wt[k] -= fr; else { Q2.copy(QF).multiply(W); F1.copy(PEGANG[k]).applyQuaternion(Q2); Q1.setFromUnitVectors(F1, g); W.copy(QF).conjugate().multiply(Q2.premultiply(Q1)).normalize(); } }
    // half of the turning about its own length is the forearm's, and less and less of it once the hand is further round than any forearm goes
    F1.subVectors(P.rest[h], P.rest[f]).normalize(); const u = W.x * F1.x + W.y * F1.y + W.z * F1.z; let tw = 2 * Math.atan2(u, W.w); if (tw > Math.PI) tw -= 2 * Math.PI; else if (tw < -Math.PI) tw += 2 * Math.PI; const m = Math.abs(tw); if (dua && m > 1.95 && this.wt[k] <= 0) { /* that far round he takes it the other way about */ this.sb[k] = -this.sb[k]; this.wt[k] = .15; }
    F1.subVectors(P.rest[h], P.rest[f]).normalize(); Q3.setFromAxisAngle(F1, Math.sign(tw) * (m < 2 ? m * .5 : (Math.PI - m) / (Math.PI - 2))); P.G[f].copy(QF).multiply(Q3); P.q[f].copy(P.G[a]).conjugate().multiply(P.G[f]); P.q[h].copy(Q3).conjugate().multiply(W); P.G[h].copy(P.G[f]).multiply(P.q[h]);
  }
  lupa() { this.wn[0] = this.wn[1] = 0; this.sb[0] = this.sb[1] = 1; this.Dn = 0; this.tahu = 0; }
  // what is stiff and heavy in one hand comes a little after it, and goes a little past it. D: which way his fist points; it is changed to where the thing really is
  ayun(D, fr, w = 52, z = .70) { const X = this.D, V = this.Dv; if (!this.Dn || X.dot(D) < -.2) { X.copy(D); V.set(0, 0, 0); this.Dn = 1; return D; } let n = Math.max(1, Math.ceil(fr / .006)); for (const h = fr / n; n > 0; n--) { V.addScaledVector(E1.subVectors(D, X), w * w * h).multiplyScalar(1 / (1 + 2 * z * w * h)); X.addScaledVector(V, h); } X.normalize(); V.addScaledVector(X, -V.dot(X)); return D.copy(X); }
}
const PEGANG = [], LURUS = [], SILANG = [], SX = V3(); for (const k of [0, 1]) { const s = k ? 1 : -1, g = V3(-.28 * s, .08, -.955).normalize(), h = V3(0, -1, 0); h.addScaledVector(g, -h.dot(g)).normalize(); PEGANG.push(g); LURUS.push(h); SILANG.push(V3().crossVectors(g, h)); }

// a place on him where something hangs that is not nailed there: it comes after him a little, swings past, and is soon still again. most: how far it may ever be from where it belongs, metres; miring: and how far askew
export class Soket {
  constructor(w = 26, z = .6, most = .05, miring = .25) { this.w = w; this.z = z; this.m = most; this.q = miring; this.x = V3(); this.v = V3(); this.d = V3(); this.e = V3(); this.ada = 0; }
  // P, D: where it belongs and which way it lies; both are changed to where it is
  ikut(P, D, dt) {
    if (!this.ada || dt <= 0 || this.x.distanceToSquared(P) > .5) { this.x.copy(P); this.d.copy(D); this.v.set(0, 0, 0); this.e.set(0, 0, 0); this.ada = 1; return; } const n = Math.max(1, Math.ceil(dt / .008)), h = Math.min(dt, DT) / n, w = this.w, k = 1 / (1 + 2 * this.z * w * h);
    for (let i = 0; i < n; i++) { this.v.addScaledVector(E1.subVectors(P, this.x), w * w * h).multiplyScalar(k); this.x.addScaledVector(this.v, h); this.e.addScaledVector(E1.subVectors(D, this.d), w * w * h).multiplyScalar(k); this.d.addScaledVector(this.e, h); }
    E1.subVectors(this.x, P); const l = E1.length(); if (l > this.m) { this.x.copy(P).addScaledVector(E1, this.m / l); this.v.multiplyScalar(.8); } E1.subVectors(this.d, D); const s = E1.length(); if (s > this.q) { this.d.copy(D).addScaledVector(E1, this.q / s); this.e.multiplyScalar(.8); } P.copy(this.x); D.copy(this.d).normalize();
  }
}
