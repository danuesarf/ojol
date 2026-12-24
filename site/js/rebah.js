// The rider when he no longer stands by himself: his own figure (sosok.js), hung on the thirteen points of a body that has let go (limp.js)
import { T, V3, clamp, smooth } from './gfx.js';
import { JN as J } from './sosok.js';
import { Sikap } from './sikap.js';
import { body, luruskan, DUDUK, TEGAK, LS, RS, LH, RH, LE, RE, LA, RA, LK, RK, LF, RF, HD } from './limp.js';

const SENDI = [J.armL, J.armR, J.upL, J.upR, J.foreL, J.foreR, J.handL, J.handR, J.legL, J.legR, J.footL, J.footR, J.head]; // which joint each point is
const a = V3(), b = V3(), c = V3(), up = V3(), r1 = V3(), r2 = V3(), k = V3(), t = V3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), LID = V3(0, .085, -.012); // the middle of the helmet, seen from the joint of his head
export class Rebah {
  constructor(s) { this.s = s; const R = this.R = s.rest; this.S = new Sikap(R); this.sudut = SENDI.map((j, i) => { const p = R[j].clone(); if (i === HD) p.add(LID); return [p.x, p.y, p.z]; }); this.B = body(this.sudut); this.duduk = luruskan(DUDUK, this.B.st); this.m = new T.Matrix4(); this.kaki0 = V3().addVectors(R[J.upL], R[J.upR]).multiplyScalar(.5).sub(R[0]); this.kepala = V3().copy(R[J.head]).add(LID).sub(R[J.neck]).normalize(); this.jari = [V3().subVectors(R[J.toeL], R[J.footL]), V3().subVectors(R[J.toeR], R[J.footR])]; }
  // his points as he stood the moment before. m: who runs into him: no part of him starts out inside it
  kini(K, m) { const P = this.sekarang(K); if (m) { const sn = Math.sin(m.th), cs = Math.cos(m.th); let d = 0; for (const p of P) { const x = p[0] - m.x, z = p[2] - m.z, f = x * sn - z * cs, g = x * cs + z * sn; if (f > 0 && Math.abs(g) < m.wid / 2 + p[3]) d = Math.max(d, m.len / 2 + p[3] + .01 - f); } if (d > 0 && d < 1.6) for (const p of P) { p[0] += sn * d; p[2] -= cs * d; } } return P; }
  sekarang(K) { const v = this.s.v.value; return SENDI.map((j, i) => { const r = this.R[j], o = j * 12, x = i === HD ? r.x + LID.x : r.x, y = i === HD ? r.y + LID.y : r.y, z = i === HD ? r.z + LID.z : r.z; return [v[o] * x + v[o + 1] * y + v[o + 2] * z + v[o + 3] + K.x0, v[o + 4] * x + v[o + 5] * y + v[o + 6] * z + v[o + 7], v[o + 8] * x + v[o + 9] * y + v[o + 10] * z + v[o + 11] + K.z0, TEGAK[i][3], TEGAK[i][4]]; }); }
  // bends the figure to the points. ground(x, z): how high the road is there
  ikut(ground) {
    const { S, B, R } = this, P = (i, v) => B.at(i, v), ox = this.ox = Math.round(B.x[LH * 3]), oz = this.oz = Math.round(B.x[LH * 3 + 2]), geser = v => { v.x -= ox; v.z -= oz; return v; };
    const hip = geser(P(LH, a).add(P(RH, b)).multiplyScalar(.5)).clone(); up.copy(P(LS, a)).add(P(RS, b)).sub(P(LH, c)).sub(P(RH, t)).normalize(); r1.copy(P(RH, a)).sub(P(LH, b)); r1.addScaledVector(up, -r1.dot(up)).normalize(); r2.copy(P(RS, a)).sub(P(LS, b)); r2.addScaledVector(up, -r2.dot(up)).normalize();
    hip.x = (B.x[LH * 3] + B.x[RH * 3]) / 2 - ox; hip.z = (B.x[LH * 3 + 2] + B.x[RH * 3 + 2]) / 2 - oz; hip.y = (B.x[LH * 3 + 1] + B.x[RH * 3 + 1]) / 2;
    for (const q of S.q) q.identity(); S.q[0].setFromRotationMatrix(m4.makeBasis(r1, up, k.crossVectors(r1, up))); q1.setFromRotationMatrix(m4.makeBasis(r2, up, k.crossVectors(r2, up))); q2.copy(S.q[0]).conjugate().multiply(q1); for (const i of [J.sp0, J.sp1, J.sp2]) S.q[i].slerp(q2, .36); S.p.copy(hip).sub(a.copy(this.kaki0).applyQuaternion(S.q[0])); S.run();
    // his head: half in the neck, half on top of it
    { const n = S.P[J.neck], d = geser(P(HD, a)).sub(n).normalize(), v = b.copy(this.kepala).applyQuaternion(S.G[J.neck]); q1.setFromUnitVectors(v, d); q2.copy(S.G[J.sp2]).conjugate().multiply(q1).multiply(S.G[J.sp2]); const w = Math.min(1, 1.1 / (2 * Math.acos(clamp(Math.abs(q2.w), 0, 1)) + 1e-6)); if (w < 1) q2.copy(new T.Quaternion().slerp(q2.clone(), w)); S.q[J.neck].slerp(q2, .5); S.q[J.head].slerp(q2, .55); S.run(); }
    // arms and legs, elbow and knee where the points have them
    for (const [w, s, m, e] of [[0, LS, LE, LA], [1, RS, RE, RA], [2, LH, LK, LF], [3, RH, RK, RF]]) { const A = S.P[S.L[w].i], E = geser(P(e, a)), M = geser(P(m, b)); c.subVectors(E, A).normalize(); k.subVectors(M, A); k.addScaledVector(c, -k.dot(c)); const l = k.length(); t.set(0, 0, w > 1 ? -1 : 1).applyQuaternion(S.G[0]); if (l < .05) k.addScaledVector(t, .05 - l); S.reach(w, E.x, E.y, E.z, k.normalize()); void s; }
    // hands hang loose, feet give way when they would go into the road
    for (const [w, x, z] of [[0, .25, .10], [1, .30, -.12]]) { const L = S.L[w]; q1.setFromAxisAngle(a.set(1, 0, 0), x); q2.setFromAxisAngle(a.set(0, 0, 1), z); S.q[L.l].copy(q1).multiply(q2); }
    for (const w of [2, 3]) { const L = S.L[w], f = this.jari[w - 2], F = S.P[L.l], g = ground(F.x + ox, F.z + oz); let best = 0; for (let i = 0; i <= 8; i++) { best = -.12 - i * .16; q1.setFromAxisAngle(a.set(1, 0, 0), best); b.copy(f).applyQuaternion(q2.copy(S.G[L.j]).multiply(q1)); if (F.y + b.y > g + .035) break; } const n = w === 2 ? 'sL' : 'sR'; this[n] = this[n] === undefined ? best : this[n] + (best - this[n]) * .3; S.q[L.l].setFromAxisAngle(a.set(1, 0, 0), this[n]); }
    S.run().write(this.s.v.value);
  }
  luka(x) { this.s.mat.uniforms.uLuka.value = x; }
  gambar(O, ground) { this.ikut(ground); this.s.draw(this.m.makeTranslation(this.ox - O.x, -O.y, this.oz - O.z)); this.ada = 1; }
  hilang() { if (!this.ada) return; this.ada = 0; this.sL = this.sR = undefined; this.luka(0); this.s.hide(); }
}
void smooth;
