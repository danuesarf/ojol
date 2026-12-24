// The people nearby: real bodies in clothes that hang in folds (tools/orang), on the walker's own skeleton of twenty-two joints. Whoever is further off stays the simple figure of people.js.
// Bodies out of Humanoit's engine (MIT) and Meta's Momentum Human Rig (Apache 2.0), see README
import { T, V3, U, L_WORLD, uberMaterial, depthMaterial, clamp, damp, lerp, smooth, tex } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { Sikap } from './sikap.js';
import { JN as J, NJ, UP } from './sosok.js';

const DIR = new URL('../assets/', import.meta.url).href, bytes = s => { const r = atob(s), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }, TAU = Math.PI * 2;
// which body goes with which of the townspeople
const SIAPA = { pria: a => a.ex < .62 ? 'pria' : 'bapak', kantor: () => 'kantor', hijab: () => 'hijab', wanita: () => 'wanita', satpam: () => 'satpam', tukang: () => 'tukang', lari: () => 'lari', lariW: () => 'lariW' }, STOK = { pria: 3, bapak: 2, kantor: 3, hijab: 4, wanita: 3, satpam: 2, tukang: 2, lari: 2, lariW: 2 }, PEREMPUAN = new Set(['hijab', 'wanita', 'lariW']);
const BISA = new Set([0, 1, 2, 3, 4, 9, 10, 11]); // the things he may be doing that are known here
let get = null; const pic = async (f, small) => { const b = await (await fetch(DIR + f)).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; try { const i = await createImageBitmap(b, o); return small ? await createImageBitmap(i, { resizeWidth: i.width >> 1, resizeHeight: i.height >> 1, resizeQuality: 'medium', ...o }) : i; } catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
export const ambilOrang = () => get ??= Promise.all([fetch(DIR + 'orang.json').then(r => { if (!r.ok) throw new Error('orang ' + r.status); return r.json(); }), fetch(DIR + 'gerak.json').then(r => { if (!r.ok) throw new Error('gerak ' + r.status); return r.json(); }), pic('orang_a.webp', DEV.lite && DEV.ram <= 4), pic('orang_r.webp', DEV.lite)]).catch(e => { get = null; throw e; });

// a loop of movement: every frame as the rows the chip takes, joint after joint
class Gerak {
  constructor(d, rest) {
    this.n = d.n; this.len = d.len; this.t = d.t; this.rt = null; const R = this.R = new Float32Array(d.n * NJ * 12), A = new Int16Array(bytes(d.d).buffer), G = Array.from({ length: NJ }, () => new T.Quaternion()), P = Array.from({ length: NJ }, () => V3()), q = new T.Quaternion(), m = new T.Matrix4(); let o = 0, w = 0;
    for (let f = 0; f < d.n; f++) { const p = [A[o++] / 16000, A[o++] / 16000, A[o++] / 16000]; for (let j = 0; j < NJ; j++) { q.set(A[o++], A[o++], A[o++], A[o++]).normalize(); if (UP[j] < 0) { G[j].copy(q); P[j].set(...p); } else { G[j].copy(G[UP[j]]).multiply(q); P[j].set(rest[j][0] - rest[UP[j]][0], rest[j][1] - rest[UP[j]][1], rest[j][2] - rest[UP[j]][2]).applyQuaternion(G[UP[j]]).add(P[UP[j]]); } const e = m.makeRotationFromQuaternion(G[j]).elements, r = rest[j], c = [P[j].x, P[j].y, P[j].z]; for (let l = 0; l < 3; l++) { R[w++] = e[l]; R[w++] = e[4 + l]; R[w++] = e[8 + l]; R[w++] = c[l] - e[l] * r[0] - e[4 + l] * r[1] - e[8 + l] * r[2]; } } }
  }
  // the same smaller: every joint only part of the way from the middle of what it does
  kecil(out, k, amp) { const N = NJ * 12; if (!this.rt) { this.rt = new Float32Array(N); for (let i = 0; i < this.R.length; i++) this.rt[i % N] += this.R[i] / this.n; } for (let j = 0; j < N; j++) out[j] += this.rt[j] * k * (1 - amp); }
  // u: how far round, 0 to 1. k: how much of it goes into what is there already
  ke(out, u, k, first) { const N = NJ * 12, x = (u - Math.floor(u)) * this.n, i = Math.floor(x) % this.n, w = x - Math.floor(x), a = i * N, b = (i + 1) % this.n * N, R = this.R, p = k * (1 - w), q = k * w; if (first) for (let j = 0; j < N; j++) out[j] = R[a + j] * p + R[b + j] * q; else for (let j = 0; j < N; j++) out[j] += R[a + j] * p + R[b + j] * q; }
}
const E1 = V3(), E2 = V3();
export class Warga {
  constructor(gfx, [D, G, ia, ir], gelap) {
    this.g = gfx; this.rest = G.rest.map(r => V3(...r)); this.M = {}; for (const k in G.k) this.M[k] = new Gerak(G.k[k], G.rest); this.W = new Sikap(this.rest); this.K = {}; this.L = []; this.f = 0; this.most = DEV.safe ? DEV.lv > 1 ? 7 : 9 : 14; this.dekat = DEV.safe ? 5 : 8; const tA = this.tA = tex(ia, { srgb: true, clamp: true, aniso: 4 }), tR = this.tR = tex(ir, { clamp: true, aniso: 2 }), all = []; this.m = new T.Matrix4(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.q = new T.Quaternion(); this.p = V3(); this.s = V3();
    for (const k in D.k) { const [hi, lo] = this.geo(D.k[k]), S = []; for (let i = 0; i < (STOK[k] || 1); i++) { const v = { value: new Float32Array(NJ * 12) }, mat = uberMaterial({ name: 'orang', vehicle: true, rig: v, orang: { a: tA, r: tR } }), dep = depthMaterial({ rig: v }), b = [hi, lo].map(g => { const q = new Batch(gfx, g, mat, L_WORLD, VA, 1, dep); q.R = 1e4; q.begin(); q.end(); return q; }); S.push({ v, b, on: 0 }); all.push(b[0].mesh, b[1].mesh); } this.K[k] = { S, sc: D.k[k].sc }; } this.bay = new Batch(gfx, ...gelap, L_WORLD, ['iA'], this.most * 2); this.bay.mesh.renderOrder = 55; this.bay.begin(); this.bay.end(); all.push(this.bay.mesh); gfx.late(all);
  }
  // the dark patch under everybody, where the chip draws no shadows of its own
  teduh(L) { const b = this.bay, S = U.uSunDir.value, a = this.sa ??= [0, 0, 0, 0], put = (x, y, z, th, w, l, soft, k) => { this.m.makeRotationY(-th); this.m.scale(this.s.set(w, 1, l)); this.m.setPosition(x, y + .022, z); a[0] = w / 2; a[1] = l / 2; a[2] = soft; a[3] = k; b.push(this.m.elements, a); }; b.begin(); if (this.g.q.plain) { const h = Math.hypot(S.x, S.z), len = Math.min(2.6, 1.7 * h / Math.max(.12, S.y)), k = .34 * smooth(.04, .3, S.y) * (1 - U.uNight.value) * (1 - .8 * smooth(.1, .5, U.uWet.value)); for (const q of L) { const f = smooth(36, 24, q.jr); put(q.x, q.y, q.z, q.th, .74, .66, .34, .42 * f); if (k > .02 && h > .05) put(q.x - S.x / h * len * .46, q.y, q.z - S.z / h * len * .46, Math.atan2(-S.x, S.z), .66, len + .4, .32, k * f); } } b.end(); }
  geo(k) {
    const P = new Uint16Array(bytes(k.p).buffer), Q = new Int8Array(bytes(k.q).buffer), U = new Uint16Array(bytes(k.u).buffer), Jn = bytes(k.j), Wt = bytes(k.w), X = bytes(k.x), n = k.n, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), aC = new Uint8Array(n * 4).fill(255), aM = new Uint8Array(n * 4), aX = new Uint8Array(n * 4), aJ = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = k.lo[c] + P[i * 3 + c] / 65535 * (k.hi[c] - k.lo[c]); nor[i * 4 + c] = Q[i * 3 + c]; } aM[i * 4] = X[i * 2 + 1]; aX[i * 4] = X[i * 2]; aX[i * 4 + 3] = Jn[i * 3]; aJ[i * 4] = Jn[i * 3 + 1]; aJ[i * 4 + 1] = Jn[i * 3 + 2]; aJ[i * 4 + 2] = Wt[i * 2]; aJ[i * 4 + 3] = Wt[i * 2 + 1]; }
    const at = { position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 4, true), uv: new T.BufferAttribute(U, 2, true), aC: new T.BufferAttribute(aC, 4, true), aM: new T.BufferAttribute(aM, 4), aX: new T.BufferAttribute(aX, 4), aJ: new T.BufferAttribute(aJ, 4) }; return [k.i, k.l].map(I => { const g = new T.BufferGeometry(); for (const a in at) g.setAttribute(a, at[a]); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(I).buffer), 1)); g.boundingSphere = new T.Sphere(V3(0, .9, 0), 1.4); return g; });
  }
  mulai() { this.f++; this.L.length = 0; for (const k in this.K) for (const s of this.K[k].S) s.on = 0; }
  // may this one be drawn here? Then he is remembered, and the nearest of them get their bodies in tampil()
  boleh(a, g, d) { if (d > (a.sk === this.f - 1 ? 38 : 33) || !BISA.has(g) || !SIAPA[a.k]) return false; const k = a.jadi ??= SIAPA[a.k](a); if (!this.K[k]) return false; this.L.push(a); a.jr = d - (a.sk === this.f - 1 ? 1.6 : 0); return true; }
  // hands out the bodies. Gives back those who have to make do with the simple figure
  tampil(dt, O) {
    const L = this.L.sort((a, b) => a.jr - b.jr), sisa = [], ada = this.ada ??= []; ada.length = 0; let n = 0; for (const a of L) { const K = this.K[a.jadi], s = n < this.most ? K.S.find(q => !q.on) : null; if (!s) { sisa.push(a); continue; } n++; s.on = 1; ada.push(a); const baru = a.sk !== this.f - 1; a.sk = this.f; this.sikap(a, s.v.value, dt, baru); const sc = K.sc * (.972 + .056 * a.ex), b = a.jr < this.dekat ? 0 : 1; this.m.compose(this.p.set(a.x, a.y, a.z), this.q.setFromEuler(this.e.set(0, -a.th, 0)), this.s.setScalar(sc)); a.tg = sc; s.b[b].begin(); s.b[b].push(this.m.elements, O.A(a), O.B(a), O.C(a), O.D(a)); s.b[b].mark(); s.b[b].end(); const z = s.b[1 - b]; if (z.n || z.up) { z.begin(); z.end(); } }
    for (const k in this.K) for (const s of this.K[k].S) if (!s.on) for (const b of s.b) if (b.n || b.up) { b.begin(); b.end(); } this.teduh(ada); return sisa;
  }
  // how he stands or walks right now
  sikap(a, R, dt, baru) {
    const g = Math.floor(a.g), M = this.M, w = PEREMPUAN.has(a.jadi) ? 'P' : 'L', S = a.po ??= { u: 0, x: a.x, z: a.z, j: 0, l: 0, k: 0, g: 0, v: 0, n: 0 }; if (baru) { S.x = a.x; S.z = a.z; S.u = a.ph / TAU - .25; S.j = g === 1 || g === 4 ? 1 : 0; S.l = g === 2 ? 1 : 0; S.k = 0; S.v = a.v || 0; }
    const dx = a.x - S.x, dz = a.z - S.z, m = Math.hypot(dx, dz), maju = dx * Math.sin(a.th) - dz * Math.cos(a.th); S.x = a.x; S.z = a.z; const v = m < 1.5 && dt > 0 ? maju / dt : S.v; S.v = damp(S.v, clamp(v, -2, 6), 8, dt); const lari = g === 2 ? 1 : 0, jalan = !lari && Math.abs(S.v) > .12 || g === 1 || g === 4 ? 1 : 0; S.j = damp(S.j, lari ? 0 : jalan * smooth(.05, .5, Math.abs(S.v)), 7, dt); S.l = damp(S.l, lari * smooth(.3, 1.2, S.v), 7, dt);
    const A = M['jalan' + w], B = M['lari' + w], C = M['diam' + w], sc = a.tg || 1, amp = clamp(.30 + S.v / 5.2, .62, 1), len = lerp(A.len, B.len * amp, S.l / (S.j + S.l + 1e-6)) * sc; if (m < 1.5) S.u += maju / len; const d = Math.max(0, 1 - S.j - S.l), tot = d + S.j + S.l; let first = true; if (d > .004) { C.ke(R, (performance.now() / 1000 + a.ex * 40) / C.t, d / tot, true); first = false; } if (S.j > .004) { A.ke(R, S.u, S.j / tot, first); first = false; } if (S.l > .004) { B.ke(R, S.u, S.l / tot * amp, first); B.kecil(R, S.l / tot, amp); }
    // what else he does with his hands and his head
    const ges = g === 3 || g === 4 || g > 8 ? g : 0; if (ges && ges !== S.g && S.k < .05) S.g = ges; S.k = damp(S.k, ges && ges === S.g ? 1 : 0, 8, dt); const k = S.k, dek = a.jr < 14, tengok = dek && (!ges || ges === 3) ? .55 * Math.sin(a.ph * .23 + a.ex * 9) * (1 - .6 * S.j) * (1 - S.l) : 0; S.n = damp(S.n, a.lihat ?? tengok, 3, dt); if (k < .01 && Math.abs(S.n) < .02) return; const W = this.W; W.read(R);
    if (Math.abs(S.n) > .02) { this.q.setFromAxisAngle(E1.set(0, 1, 0), -S.n * .45); W.q[J.neck].premultiply(this.q); W.q[J.head].premultiply(this.q); } W.run(); if (k > .01) { const c = W.P[J.sp2], t = a.ph, s = S.g === 4 ? a.ex2 || 1 : 1, i = s < 0 ? 0 : 1, sh = W.P[i ? J.armR : J.armL];
      if (S.g === 3) { W.reach(1, sh.x + .20 + .10 * Math.sin(t * 3), sh.y + .40, sh.z - .12, E2.set(1, -.5, .2).normalize(), k); W.hold(1, -.2, 0, -.25 * Math.sin(t * 3), k); }
      else if (S.g === 4) { W.reach(i, sh.x + s * .47, sh.y + .02 + .02 * Math.sin(t * 2), sh.z - .16, E2.set(0, -1, .3).normalize(), k); W.hold(i, 1.2, -s * 1.3, 0, k * .8); }
      else if (S.g === 9) { const h = W.P[J.head]; W.reach(1, h.x + .115, h.y + .035, h.z - .015, E2.set(.8, -.6, .2).normalize(), k); W.hold(1, .5, 0, .5, k); }
      else if (S.g === 10) { W.reach(1, .19 / 1, 1.24 / 1, -.55, E2.set(.5, -.8, .1).normalize(), k); W.hold(1, 1.45, 0, 0, k * .8); }
      else if (S.g === 11) { const h = W.P[J.head]; W.reach(1, h.x + .105, h.y + .095, h.z - .075, E2.set(1, .0, .1).normalize(), k); W.hold(1, .2, .6, 1.1, k); } void c; }
    W.run(); W.write(R);
  }
}
