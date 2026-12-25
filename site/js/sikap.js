// Stances for the figure in sosok.js that no recording gives: astride the bike, a leg over the seat, a bag in the hand, a hand up against the traffic.
// Everything in our own space: right +x, forward -z. A stance is where the hips are and how every joint is turned against the one it hangs from.
import { T, V3, clamp, lerp, smooth } from './gfx.js';
import { NJ, JN as J, UP } from './sosok.js';

const Q = () => new T.Quaternion(), a = V3(), b = V3(), c = V3(), n = V3(), h = V3(), k = V3(), m4 = new T.Matrix4(), q1 = Q(), q2 = Q(), e = new T.Euler(0, 0, 0, 'YXZ'), BACK = V3(0, 0, 1), FRONT = V3(0, 0, -1);
const turn = (o, x, y, z) => o.setFromEuler(e.set(x, y, z));
// a turn that takes direction u with its side v onto direction x with its side y
const B0 = new T.Matrix4(), B1 = new T.Matrix4(), base = (M, x, y) => { const X = b.copy(x).normalize(), Z = c.crossVectors(X, y).normalize(), Y = n.crossVectors(Z, X); return M.makeBasis(X, Y, Z); };
// a bone that lies along u with its side v goes along x, and what it bends round is z
const engsel = (o, u, v, x, z) => { base(B0, u, v); const X = b.copy(x).normalize(); B1.makeBasis(X, c.crossVectors(z, X), z); return o.setFromRotationMatrix(B1.multiply(B0.transpose())); };

export class Sikap {
  constructor(rest) { this.rest = rest; this.p = V3(); this.q = Array.from({ length: NJ }, Q); this.G = Array.from({ length: NJ }, Q); this.P = Array.from({ length: NJ }, () => V3()); this.L = [[J.armL, J.foreL, J.handL], [J.armR, J.foreR, J.handR], [J.upL, J.legL, J.footL], [J.upR, J.legR, J.footR]].map(([i, j, l]) => { const u = V3().subVectors(rest[j], rest[i]), v = V3().subVectors(rest[l], rest[j]); return { i, j, l, u, v, lu: u.length(), lv: v.length() }; }); }
  copy(o) { this.p.copy(o.p); for (let i = 0; i < NJ; i++) this.q[i].copy(o.q[i]); return this; }
  mix(o, f) { this.p.lerp(o.p, f); for (let i = 0; i < NJ; i++) this.q[i].slerp(o.q[i], f); return this; }
  // out of the rows the shader takes, and back into them
  read(R) { for (let i = 0; i < NJ; i++) { const o = i * 12; m4.set(R[o], R[o + 1], R[o + 2], 0, R[o + 4], R[o + 5], R[o + 6], 0, R[o + 8], R[o + 9], R[o + 10], 0, 0, 0, 0, 1); this.G[i].setFromRotationMatrix(m4).normalize(); /* two loops mixed are no longer quite a turn */ if (i) this.q[i].copy(this.G[UP[i]]).conjugate().multiply(this.G[i]); else { this.q[0].copy(this.G[0]); const r = this.rest[0]; this.p.set(R[0] * r.x + R[1] * r.y + R[2] * r.z + R[3], R[4] * r.x + R[5] * r.y + R[6] * r.z + R[7], R[8] * r.x + R[9] * r.y + R[10] * r.z + R[11]); } } return this; }
  run(from = 0) { const { G, P, q, rest } = this; for (let i = from; i < NJ; i++) { const u = UP[i]; if (u < 0) { G[0].copy(q[0]); P[0].copy(this.p); } else { G[i].copy(G[u]).multiply(q[i]); P[i].subVectors(rest[i], rest[u]).applyQuaternion(G[u]).add(P[u]); } } return this; }
  write(R) { for (let i = 0; i < NJ; i++) { const o = i * 12, r = this.rest[i], p = this.P[i], w = m4.makeRotationFromQuaternion(this.G[i]).elements; for (let l = 0; l < 3; l++) { const x = w[l], y = w[4 + l], z = w[8 + l]; R[o + l * 4] = x; R[o + l * 4 + 1] = y; R[o + l * 4 + 2] = z; R[o + l * 4 + 3] = (l ? l > 1 ? p.z : p.y : p.x) - x * r.x - y * r.y - z * r.z; } } return R; }
  // the whole of it carried somewhere else: turned by th round the middle, then moved
  carry(th, x, y, z) { q1.setFromAxisAngle(a.set(0, 1, 0), -th); this.p.applyQuaternion(q1); this.p.x += x; this.p.y += y; this.p.z += z; this.q[0].premultiply(q1); return this; }
  // an arm (0 left, 1 right) or a leg (2, 3) reaches for a spot; side: which way the elbow or the knee points. f: how much of it. Needs run() before, and leaves G and P right for that limb
  reach(w, x, y, z, side, f = 1) {
    const L = this.L[w], { G, P, q } = this, A = P[L.i], leg = w > 1, o1 = this.o1 ??= Q(), o2 = this.o2 ??= Q(), o3 = this.o3 ??= Q(); o1.copy(q[L.i]); o2.copy(q[L.j]);
    h.set(x - A.x, y - A.y, z - A.z); const D = clamp(h.length(), Math.abs(L.lu - L.lv) + .02, (L.lu + L.lv) * .9985); h.normalize(); const s = k.copy(side).addScaledVector(h, -side.dot(h)).normalize(), m = (L.lu * L.lu - L.lv * L.lv + D * D) / (2 * D), r = Math.sqrt(Math.max(0, L.lu * L.lu - m * m)), up = this.v1 ??= V3(), lo = this.v2 ??= V3(), eng = this.v3 ??= V3(); /* knee and elbow are hinges: both bones hang on the same one */ eng.crossVectors(h, s).normalize(); up.copy(h).multiplyScalar(m).addScaledVector(s, r); lo.copy(h).multiplyScalar(D).sub(up); const R = leg ? FRONT : BACK;
    engsel(G[L.i], L.u, R, up, eng); engsel(G[L.j], L.v, R, lo, eng); q[L.i].copy(G[UP[L.i]]).conjugate().multiply(G[L.i]); q[L.j].copy(G[L.i]).conjugate().multiply(G[L.j]); if (f < 1) { o3.copy(q[L.i]); q[L.i].copy(o1).slerp(o3, f); o3.copy(q[L.j]); q[L.j].copy(o2).slerp(o3, f); } G[L.i].copy(G[UP[L.i]]).multiply(q[L.i]); P[L.j].copy(L.u).applyQuaternion(G[L.i]).add(A); G[L.j].copy(G[L.i]).multiply(q[L.j]); P[L.l].copy(L.v).applyQuaternion(G[L.j]).add(P[L.j]); G[L.l].copy(G[L.j]).multiply(q[L.l]); return this;
  }
  // which way this knee or elbow points as things are. In a limb that is nearly straight the joint itself no longer tells; how the thigh or the upper arm is turned does, and one passes into the other.
  // n: if the hand or the foot is about to go somewhere else, which way that is from hip or shoulder: the knee is carried along
  poros(w, o, n) {
    const L = this.L[w], { G, P } = this, A = P[L.i]; h.subVectors(P[L.l], A).normalize(); o.subVectors(P[L.j], A); o.addScaledVector(h, -o.dot(h)); const s = o.length(); k.copy(w > 1 ? FRONT : BACK).applyQuaternion(G[L.i]); k.addScaledVector(h, -k.dot(h)); const l = k.length(), g = l < .1 ? 1 : smooth(.015, .075, s);
    if (s > 1e-5) o.multiplyScalar(g / s); if (g < 1) o.addScaledVector(k, (1 - g) / l); o.normalize(); if (n) o.applyQuaternion(q1.setFromUnitVectors(h, n)); return o;
  }
  // a hand or a foot held at an angle of its own, whatever the limb does
  hold(w, x, y, z, f = 1) { const L = this.L[w]; turn(q1, x, y, z); q1.premultiply(q2.copy(this.G[L.j]).conjugate()); this.q[L.l].slerp(q1, f); this.G[L.l].copy(this.G[L.j]).multiply(this.q[L.l]); return this; }
}

// a value that runs through a list of moments: [when, ...numbers]. Smooth all the way
export function lewat(K, t, o) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const A = K[Math.max(0, i - 1)], B = K[i], C = K[i + 1], D = K[Math.min(K.length - 1, i + 2)], d = C[0] - B[0], u = clamp((t - B[0]) / d, 0, 1), u2 = u * u, u3 = u2 * u;
  for (let j = 1; j < B.length; j++) { const m0 = i ? (C[j] - A[j]) / (C[0] - A[0]) * d : 0, m1 = i + 2 < K.length ? (D[j] - B[j]) / (D[0] - B[0]) * d : 0; o[j - 1] = (2 * u3 - 3 * u2 + 1) * B[j] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * C[j] + (u3 - u2) * m1; } return o;
}

// ---- down off the bike and up again, by the clock from 0, astride with a foot on the ground, to 1, standing beside it. On the left side of the bike; the other side is the same in a mirror.
// The right leg goes back and over the seat while the hands keep the bars, as one gets off a bebek with a pillion's seat behind
const HIP = [[0, 0, .945, .235], [.16, -.075, .958, .205], [.40, -.235, .975, .165], [.62, -.36, .985, .13], [.82, -.47, 1.0, .10], [1, -.56, 1.003, .08]], // hips
  LEAN = [[0, -.20, 0, 0], [.22, -.42, -.10, .10], [.45, -.62, -.24, .20], [.68, -.42, -.12, .08], [.88, -.12, 0, 0], [1, 0, 0, 0]], // how far they lean: forward, turned, sideways
  CHEST = [[0, -.16, 0, 0], [.22, -.46, .06, .04], [.45, -.66, .16, .02], [.68, -.42, .10, 0], [.88, -.10, 0, 0], [1, 0, 0, 0]],
  FAR = [[0, .165, .36, -.17], [.14, .245, .40, .02], [.30, .27, .72, .50], [.44, .14, 1.02, .74], [.57, -.12, 1.00, .78], [.70, -.42, .62, .60], [.84, -.62, .16, .24], [1, -.655, .108, .13]], // the foot that goes over
  NEAR = [[0, -.31, .108, .02], [.10, -.36, .115, .02], [.20, -.40, .108, .02], [.86, -.40, .108, .02], [1, -.455, .108, .03]], // the one he stands on
  KAKI = [[0, .10], [.20, .55], [.45, 1.05], [.65, .85], [.84, .20], [1, 0]]; // how the far foot points
const BAR = [.300, 1.005, -.335], P3 = [0, 0, 0], K3 = V3(), E3 = V3(), ANG = [0, 0, 0], DIR = [0, 0, 0];
// S: the stance to fill, s: -1 off to the left, 1 to the right. gy(x, z): how much higher than the bike's wheels the ground is there. Gives the stance in the bike's own space
export function naik(S, t, s, gy) {
  const f = -s, M = (o, K) => { lewat(K, t, o); return o; }; M(P3, HIP); const up = smooth(.35, 1, t) * gy(-.5 * f, .06); S.p.set(P3[0] * f, P3[1] + up, P3[2]); M(ANG, LEAN); for (const i in S.q) S.q[i].identity(); turn(S.q[0], ANG[0], ANG[1] * f, ANG[2] * f); const G0 = Q().copy(S.q[0]); M(ANG, CHEST); const Gc = turn(Q(), ANG[0], ANG[1] * f, ANG[2] * f), third = G0.conjugate().multiply(Gc), I = Q(); for (const i of [J.sp0, J.sp1, J.sp2]) S.q[i].slerpQuaternions(I, third, .36);
  turn(q1, clamp(-ANG[0] * .55, -.4, .42), 0, 0); S.q[J.neck].slerpQuaternions(I, q1, .5); S.q[J.head].slerpQuaternions(I, q1, .6); S.run();
  // legs: w is the leg that swings
  const over = s < 0 ? 3 : 2, stay = 5 - over; M(P3, FAR); const g1 = smooth(.72, .84, t) * gy(-.64 * f, .13); K3.set(.25 * f * (1 - 1.6 * smooth(.4, .7, t)), .15, -1).normalize(); S.reach(over, P3[0] * f, P3[1] + g1, P3[2], K3); lewat(KAKI, t, DIR); S.hold(over, DIR[0], 0, 0);
  M(P3, NEAR); const g0 = gy(P3[0] * f, P3[2]); K3.set(-.22 * f, 0, -1).normalize(); S.reach(stay, P3[0] * f, P3[1] + g0, P3[2], K3); S.hold(stay, 0, 0, 0);
  // hands on the bars; the far one lets go first
  const w0 = 1 - smooth(.66, .88, t), w1 = 1 - smooth(.42, .66, t), near = s < 0 ? 0 : 1; E3.set(-.75 * f, -.45, .45).normalize(); if (w0 > 0) { S.reach(near, -BAR[0] * f, BAR[1], BAR[2], E3, w0); S.hold(near, -.25, 0, 0, w0 * .6); } E3.set(.75 * f, -.45, .45).normalize(); if (w1 > 0) { S.reach(1 - near, BAR[0] * f, BAR[1], BAR[2], E3, w1); S.hold(1 - near, -.25, 0, 0, w1 * .6); }
  return S;
}
export const TANGAN = { L: 0, R: 1 };
void lerp;
