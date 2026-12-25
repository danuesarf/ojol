// What he sees of himself from the saddle. Sleeves and trousers are those of the figure that gets off the motorcycle (sosok.js), laid on the bones of somebody who sits and steers. The hands stay the ones that were modelled round the grips.
import { T, L_COCKPIT, depthMaterial } from './gfx.js';
import { JN as J } from './sosok.js';
import { ruas, lipatan } from './naung.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TANGAN = [[J.armR, J.foreR, J.handR, J.colR], [J.armL, J.foreL, J.handL, J.colL]], KAKI = [[J.upL, J.legL, J.footL, J.toeL], [J.upR, J.legR, J.footR, J.toeR]], BADAN = [J.sp0, J.sp1, J.sp2, J.neck, J.head, J.colL, J.colR];
const CONDONG = -.24, S1 = V(), E1 = V(), L1 = V(), P1 = V(), H1 = V(), A1 = V(), K1 = V(), Q = [V(), V(), V()], M4 = new T.Matrix4(), Q4 = new T.Quaternion(), X = V(1, 0, 0);
// sleeves with the ends of the gloves, trousers, shoes. His eyes sit where they see the road well, and that is lower than they would be over his own chest: so no chest
function potong(g) {
  const I = g.index.array, M = g.attributes.aM.array, Xx = g.attributes.aX.array, A = g.attributes.aJ.array, n = M.length / 4, Lg = new Uint8Array(22), Kk = new Uint8Array(22), l = new Float32Array(n), h = new Float32Array(n), k = new Float32Array(n), up = new Uint16Array(n), out = []; for (const t of TANGAN) Lg[t[0]] = Lg[t[1]] = Lg[t[2]] = 1; for (const t of KAKI) Kk[t[2]] = Kk[t[3]] = 1;
  for (let i = 0; i < n; i++) { up[i] = i; const a = A[i * 4 + 2] / 255, b = A[i * 4 + 3] / 255; for (const [j, w] of [[Xx[i * 4 + 3], 1 - a - b], [A[i * 4], a], [A[i * 4 + 1], b]]) { if (Lg[j]) l[i] += w; if (Kk[j]) k[i] += w; if (j === J.handL || j === J.handR) h[i] += w; } }
  // the sheet is cut where the cloth is sewn, so whatever hangs together is one piece of the pattern: whole pieces stay or go, and every end is a seam
  const akar = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = akar(I[i]); up[akar(I[i + 1])] = a; up[akar(I[i + 2])] = a; }
  const S = new Map(); for (let i = 0; i < n; i++) { const a = akar(i), q = S.get(a) || S.set(a, [0, 0, 0, 0]).get(a); q[0]++; q[1] += l[i]; q[2] += k[i]; q[3] += M[i * 4 + 2] === 1; } const ok = i => { const q = S.get(akar(i)); return (q[1] / q[0] > .6 || q[2] / q[0] > .5 || q[3] / q[0] > .5) && h[i] < .5; };
  for (let i = 0; i < I.length; i += 3) if (ok(I[i]) && ok(I[i + 1]) && ok(I[i + 2])) out.push(I[i], I[i + 1], I[i + 2]);
  const q = new T.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new T.BufferAttribute(new Uint16Array(out), 1)); q.boundingSphere = new T.Sphere(V(0, .9, 0), 1.6); return q;
}
// three directions at right angles: along d, about a
const sumbu = (d, a, o = [V(), V(), V()]) => { o[0].copy(d).normalize(); o[2].crossVectors(o[0], a).normalize(); o[1].crossVectors(o[2], o[0]); return o; };
export class Diri {
  // s: the figure, ck: the cockpit he sits in
  constructor(gfx, s, ck) {
    this.s = s; this.ck = ck; const R = s.rest, mat = s.mat, m = this.mat = new T.ShaderMaterial(), u = mat.uniforms; mat.uniforms = {}; m.copy(mat); mat.uniforms = m.uniforms = u; u.uSd = { value: [0, 1, 2, 3].map(() => new T.Vector4()) }; m.defines = { ...mat.defines, MILIK: 1 };
    m.vertexShader = 'uniform vec4 uSd[4];\n#define iA uSd[0]\n#define iB uSd[1]\n#define iC uSd[2]\n#define iD uSd[3]\n' + mat.vertexShader.replace(/attribute\s+vec4\s+i[A-DT](?:\s*,\s*i[A-DT])*\s*;/g, ''); this.sd = u.uSd.value;
    const me = this.mesh = new T.Mesh(potong(s.G), m); me.layers.set(L_COCKPIT); me.frustumCulled = false; me.renderOrder = -10; me.visible = false; gfx.cast(me, depthMaterial({ rig: s.v, lipat: s.o.lipat || null }), false, true); ck.root.add(me);
    const ke = (a, b) => V().subVectors(R[b], R[a]), len = (a, b) => R[a].distanceTo(R[b]); this.t0 = TANGAN.map(([a, b, c]) => { const L = ke(a, c), ax = V().crossVectors(V(0, 0, 1), L); return { l1: len(a, b), l2: len(b, c), a: sumbu(ke(a, b), ax), b: sumbu(ke(b, c), ax) }; }); this.k0 = KAKI.map(([a, b, c]) => { const L = ke(a, c), ax = V().crossVectors(V(0, 0, -1), L); return { l1: len(a, b), l2: len(b, c), a: sumbu(ke(a, b), ax), b: sumbu(ke(b, c), ax) }; });
    this.S = [V(), V()];
  }
  // one bone: turned from the way it lies in the mould to B, with its joint at p
  tulang(j, B, B0, p) { const v = this.s.v.value, o = j * 12, r = this.s.rest[j]; for (let i = 0; i < 3; i++) { let t = p.getComponent(i); for (let c = 0; c < 3; c++) { const k = B[0].getComponent(i) * B0[0].getComponent(c) + B[1].getComponent(i) * B0[1].getComponent(c) + B[2].getComponent(i) * B0[2].getComponent(c); v[o + i * 4 + c] = k; t -= k * r.getComponent(c); } v[o + i * 4 + 3] = t; } }
  // the same with a turn that is known, about a point r of the mould that comes to lie at p
  kaku(j, q, r, p) { const v = this.s.v.value, o = j * 12, e = M4.makeRotationFromQuaternion(q).elements; for (let i = 0; i < 3; i++) { v[o + i * 4] = e[i]; v[o + i * 4 + 1] = e[4 + i]; v[o + i * 4 + 2] = e[8 + i]; v[o + i * 4 + 3] = p.getComponent(i) - e[i] * r.x - e[4 + i] * r.y - e[8 + i] * r.z; } }
  // two bones from a to c, bending towards e. Gives where they meet
  dua(a, c, e, l1, l2, o) { const L = L1.subVectors(c, a), d = Math.min(L.length(), (l1 + l2) * .9985); L.normalize(); const k = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))); P1.copy(e).addScaledVector(L, -e.dot(L)).normalize(); return o.copy(a).addScaledVector(L, l1 * k).addScaledVector(P1, l1 * Math.sqrt(1 - k * k)); }
  // i: 0 the right arm, 1 the left; W: his wrist, S: his shoulder. Off the bars it hangs behind the eye
  lengan(i, on, W, S) {
    const q = this.t0[i], [a, b, c, k] = TANGAN[i], s = i ? -1 : 1; if (on) { S1.copy(S); H1.copy(W); const d = S1.distanceTo(H1), m = (q.l1 + q.l2) * .985; if (d > m) S1.lerp(H1, 1 - m / d); } else { S1.set(s * .19, 1.25, .62); H1.set(s * .22, .80, .70); }
    E1.set(s * .85, -1, .1); const e = this.dua(S1, H1, E1, q.l1, q.l2, K1); L1.subVectors(H1, S1); A1.crossVectors(P1, L1); this.S[i].copy(S1); this.tulang(a, sumbu(V().subVectors(e, S1), A1, Q), q.a, S1); const f = sumbu(V().subVectors(H1, e), A1, Q); this.tulang(b, f, q.b, e); this.tulang(c, f, q.b, H1);
    Q4.setFromAxisAngle(X, CONDONG); this.kaku(k, Q4, this.s.rest[a], S1);
  }
  // B: hips, knees and ankles as the cockpit has worked them out, left first
  tungkai(B) {
    for (let i = 0; i < 2; i++) { const b = B[i], q = this.k0[i], [h, k, a, t] = KAKI[i], R = this.s.rest; H1.copy(b.h); A1.copy(b.a); A1.y += R[a].y - .088; const d = H1.distanceTo(A1), m = (q.l1 + q.l2) * .996; if (d > m) H1.lerp(A1, 1 - m / d); E1.subVectors(b.k, H1); const e = this.dua(H1, A1, E1, q.l1, q.l2, K1), ax = V().crossVectors(P1, V().subVectors(A1, H1)); this.tulang(h, sumbu(V().subVectors(e, H1), ax, Q), q.a, H1); this.tulang(k, sumbu(V().subVectors(A1, e), ax, Q), q.b, e); this.kaku(a, b.qf, R[a], A1); this.kaku(t, b.qf, R[a], A1); }
    const R = this.s.rest; Q4.setFromAxisAngle(X, CONDONG * -.6); this.kaku(J.hip, Q4, E1.addVectors(R[J.upL], R[J.upR]).multiplyScalar(.5).clone(), P1.addVectors(B[0].h, B[1].h).multiplyScalar(.5));
  }
  jadi() {
    const s = this.s, R = s.rest; Q4.setFromAxisAngle(X, CONDONG); E1.addVectors(R[J.armL], R[J.armR]).multiplyScalar(.5); P1.addVectors(this.S[0], this.S[1]).multiplyScalar(.5); for (const j of BADAN) if (j !== J.colL && j !== J.colR) this.kaku(j, Q4, E1, P1);
    ruas(s.v.value, R, s.kp.value); if (s.lk) lipatan(s.v.value, s.lk, s.lp.value); this.sd[0].fromArray(s.A); this.sd[1].fromArray(s.B); this.sd[3].set(-1, -1, -1, -1); this.mesh.visible = true;
  }
}
