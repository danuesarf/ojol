// Whoever rides the motorbikes in the traffic: figures out of tools/orang/pengendara.py on the walker's skeleton, sat on the bike by hand: seat, grips and floor of every kind are measured.
// The nearest few move: a foot goes down where they stop, they lean along, look where they are going, look round while they wait. Those behind them are the same figures in a stance worked out once.
// Until all of it has been fetched the plain riders of bikes.js do
import { T, V3, L_WORLD, uberMaterial, clamp, damp, lerp, smooth, tex } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { Sikap } from './sikap.js';
import { JN as J, NJ, bentuk, pic } from './sosok.js';

const DIR = new URL('../assets/', import.meta.url).href, lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
let get = null;
export const ambilPengendara = () => get ??= Promise.all([fetch(DIR + 'pengendara.json').then(r => { if (!r.ok) throw new Error('pengendara ' + r.status); return r.json(); }), pic('pengendara_a.webp', DEV.safe || DEV.lite), pic('pengendara_r.webp', DEV.lite && DEV.ram <= 4)]).catch(e => { get = null; throw e; });

// what there is to sit on: the seat (y) under him and under whoever is behind, the grips (right one), where the right sole goes, how far he bends forward, where he sits (z)
const MT = { maticKecil: { k: .764, b: .819, g: [.300, .985, -.335], f: [.128, .309, -.190] }, maticRetro: { k: .765, b: .792, g: [.300, .992, -.335], f: [.128, .308, -.190] }, maticSport: { k: .785, b: .849, g: [.310, 1.008, -.335], f: [.128, .309, -.190] }, maxi: { k: .789, b: .875, g: [.335, 1.030, -.360], f: [.150, .338, -.230] }, bebekBaru: { k: .796, b: .841, g: [.300, 1.020, -.335], f: [.165, .285, -.060] }, sport: { k: .815, b: .901, g: [.330, 1.005, -.375], f: [.172, .350, .150], m: .46, z: .26 }, trail: { k: .925, b: .954, g: [.360, 1.120, -.375], f: [.168, .440, .040], m: -.04, z: .20 } }; MT.bebekObrok = MT.bebekBaru;
const RATA = { k: .765, b: .820, g: [.303, .995, -.337], f: [.130, .309, -.185] }; // what those further off sit on
// ---- who sits on it. h: his own dice, 0 to 1
const SIAPA = {
  ojol: () => [['mO', 'setir']], ojolBox: () => [['mO', 'setir'], ['kotak', 'kotak']], ojolBerdua: h => [['mO', 'setir'], h(1) < .5 ? ['mW', h(2) < .4 ? 'miring' : 'bonceng'] : [h(1) < .78 ? 'mL1' : 'mL2', 'bonceng']],
  mas: h => [[h(1) < .56 ? 'mL1' : 'mL2', 'setir']], ibu: () => [['mW', 'setir']], bapak: () => [['mB', 'setir']], berdua: h => [[h(1) < .68 ? 'mL1' : 'mB', 'setir'], ['mW', h(2) < .45 ? 'miring' : 'bonceng']], keluarga: h => [['mB', 'setir'], ['mL1', 'anak'], ['mW', h(2) < .6 ? 'miring' : 'bonceng']], sport: () => [['mL2', 'sport']], trail: h => [[h(1) < .5 ? 'mL1' : 'mL2', 'trail']] };
const CELANA = [0x33435c, 0x33435c, 0x4a5f80, 0x24262b, 0x24262b, 0x55585e, 0x7d6f55, 0x5a5140].map(lin), LID = [0x17181b, 0x17181b, 0xe8e6df, 0xe8e6df, 0x8f1a1c, 0x1b2f58, 0xb8557a, 0x5c6166].map(lin), KERUDUNG = [0x1f2a3c, 0x4a3a34, 0x7a4a54, 0x2f4a46, 0x3a3340, 0x5b7480, 0x7d6a35, 0x17181b].map(lin), BAJU = [0x9a5a68, 0x5d7f8f, 0xc9b79a, 0x7a4a7c, 0x39454f, 0xb9b2a6, 0x8d3b34, 0x4f6b4a].map(lin);

const e = new T.Euler(0, 0, 0, 'YXZ'), turn = (o, x, y, z) => o.setFromEuler(e.set(x, y, z)), P1 = V3(), P2 = V3();
const DIAM = { t: 0, k: 0, s: -1, dua: 0, y: 0, p: 0, r: 0, a: 0, h: 0, g: 0, v: 8 }; // k: how far his foot is down, s: which one, y p: where he looks, r: the bike leans, a: he brakes (+), h: a hand on his thigh, v: how fast
// S: the stance to fill, b: the bike, c: how big he is, o: what he is doing. All of it in the bike's own space
export function duduk(S, role, b, c, o = DIAM) {
  for (const q of S.q) q.identity(); const k = o.k, s = o.s, n = 1 / c, fl = o.fl ?? 0; let yaw = 0;
  if (role === 'anak') { // stands in front of his father, holding on to the bars
    S.p.set(0, (b.f[1] + .02) * n + .108 + .800 + .079, -.075 * n); turn(S.q[0], -.06, 0, 0); for (const i of [J.sp0, J.sp1, J.sp2]) turn(S.q[i], -.03, 0, 0); turn(S.q[J.neck], .05, o.y * .5, 0); turn(S.q[J.head], .02, o.y * .5, 0); S.run(); for (const i of [0, 1]) { const g = i ? 1 : -1; S.reach(2 + i, g * .062 * n, b.f[1] * n + .108, (-.105) * n, P1.set(g * .15, 0, -1)); S.hold(2 + i, 0, 0, 0); S.reach(i, g * .145 * n, (b.g[1] + .030) * n, (b.g[2] + .055) * n, P1.set(g * .8, -.6, .3).normalize()); } S.run(); return S;
  }
  const belakang = role === 'bonceng' || role === 'miring', m = b.m || 0, z0 = belakang ? .575 : b.z ?? .215;
  if (role === 'miring') { // sideways, both feet on the left, as in a skirt
    S.p.set(-.035 * n, b.b * n + .150, .585 * n); turn(S.q[0], .10, Math.PI / 2, 0); for (const i of [J.sp0, J.sp1, J.sp2]) turn(S.q[i], -.07, -.20, 0); yaw = -.55; }
  else { S.p.set(fl * .5 * s * k + o.r * .02, (belakang ? b.b : b.k) * n + .152 + (belakang ? 0 : -.004 * k), z0 * n); turn(S.q[0], belakang ? .06 : .05 - m * .80, 0, o.r * .12 - s * k * .05);
    const f = belakang ? -.075 : -.135 - m * .24 - .025 * Math.min(1, o.v / 14) * (1 - k) - o.a * .03 + .025 * k; for (const i of [J.sp0, J.sp1, J.sp2]) turn(S.q[i], f, 0, o.r * .06 + s * k * .022); }
  const tilt = role === 'miring' ? .08 : belakang ? .08 : .13 + m * .95; turn(S.q[J.neck], tilt + o.p * .4, yaw * .4 + o.y * .45, -o.r * .18); turn(S.q[J.head], tilt + o.p * .6, yaw * .6 + o.y * .55, -o.r * .22); if (!belakang) { turn(S.q[J.colL], 0, -.16, 0); turn(S.q[J.colR], 0, .16, 0); } S.run();
  if (role === 'miring') { for (const [w, x, z] of [[3, -.265, .455], [2, -.285, .605]]) { S.reach(w, x * n, .392 * n + .03, z * n, P1.set(-1, .55, w > 2 ? -.10 : .05).normalize()); S.hold(w, -.12, Math.PI / 2, 0); } S.reach(1, .015 * n, (b.k + .285) * n, .372 * n, P1.set(.2, -.8, -.4).normalize()); S.reach(0, -.235 * n, (b.b + .150) * n, .545 * n, P1.set(-.1, -.6, .8).normalize()); S.run(); return S; }
  for (const i of [0, 1]) { const g = i ? 1 : -1, w = 2 + i;
    if (belakang) { S.reach(w, g * .212 * n, .322 * n + .112, .345 * n, P1.set(g * .55, .45, -1).normalize()); S.hold(w, 0, -g * .12, 0); if (o.h > .5 || i === o.hp) S.reach(i, g * .120 * n, (b.b + .165) * n, (.575 - .27) * n, P1.set(g * .8, -.5, .5).normalize()); else S.reach(i, g * .172 * n, (b.k + .235) * n, .370 * n, P1.set(g * .75, -.6, .35).normalize()); continue; }
    // the foot: on the floor, or out to the side and down onto the road
    const d = i ? (s > 0 ? k : k * o.dua) : (s < 0 ? k : k * o.dua), x = lerp(b.f[0], .285, smooth(0, .62, d)), y = lerp(b.f[1], (o.gy || 0) + .002, smooth(.18, 1, d)) + .05 * Math.sin(Math.PI * Math.min(1, d * 1.6)) * (d < .62 ? 1 : 0), z = lerp(b.f[2] + .035, .03, smooth(.05, .85, d)); S.reach(w, g * x * n, y * n + .110, z * n, P1.set(g * lerp(m > .3 ? .55 : .30, .42, d), lerp(m > .3 ? .55 : .35, 0, d), -1).normalize()); S.hold(w, m > .3 ? lerp(.20, 0, d) * -1 : 0, -g * lerp(.10, .22, d), 0);
    // the hands on the grips; the left one may have something better to do while he waits
    const h = i ? 0 : o.h, gx = b.g[0], up = role === 'trail' ? .25 : role === 'sport' ? -.15 : -.55; S.reach(i, g * lerp(gx - .010, .135, h) * n, (lerp(b.g[1] + .020, b.k + .172, h) + .03 * Math.sin(Math.PI * h)) * n, (lerp(b.g[2], .02, h)) * n + lerp(.080, 0, h), P1.set(g, up, .35).normalize()); if (!i && o.muka > .01) { const c_ = S.P[J.head]; P2.copy(c_); S.reach(0, P2.x - .035, P2.y + .015, P2.z - .165, P1.set(-1, -.55, .1).normalize(), o.muka); S.hold(0, 1.2, .5, .35, o.muka * .8); } }
  S.run(); return S;
}
// the head bigger or smaller about its joint, in the rows the chip takes
function kepala(R, S, k) { const o = J.head * 12, r = S.rest[J.head], p = S.P[J.head]; for (let l = 0; l < 3; l++) { for (let c = 0; c < 3; c++) R[o + l * 4 + c] *= k; R[o + l * 4 + 3] = (l ? l > 1 ? p.z : p.y : p.x) - R[o + l * 4] * r.x - R[o + l * 4 + 1] * r.y - R[o + l * 4 + 2] * r.z; } return R; }
// the same corners, once and for all where that stance puts them
function beku(at, R) {
  const P = at.position.array, N = at.normal.array, X = at.aX.array, A = at.aJ.array, n = P.length / 3, p = new Float32Array(n * 3), q = new Int8Array(n * 4), M = new Float32Array(12);
  for (let i = 0; i < n; i++) { const u = A[i * 4 + 2] / 255, w = A[i * 4 + 3] / 255, k = 1 - u - w, a = X[i * 4 + 3] * 12, b = A[i * 4] * 12, c = A[i * 4 + 1] * 12; for (let j = 0; j < 12; j++) M[j] = R[a + j] * k + R[b + j] * u + R[c + j] * w; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], f = N[i * 4], g = N[i * 4 + 1], h = N[i * 4 + 2]; let s = 0; const v = [0, 0, 0]; for (let l = 0; l < 3; l++) { p[i * 3 + l] = M[l * 4] * x + M[l * 4 + 1] * y + M[l * 4 + 2] * z + M[l * 4 + 3]; v[l] = M[l * 4] * f + M[l * 4 + 1] * g + M[l * 4 + 2] * h; s += v[l] * v[l]; } s = 127 / Math.sqrt(s || 1); for (let l = 0; l < 3; l++) q[i * 4 + l] = v[l] * s; }
  return { position: new T.BufferAttribute(p, 3), normal: new T.BufferAttribute(q, 4, true) };
}
const RUPA = { mO: ['setir', 'turun'], mL1: ['setir', 'turun', 'bonceng', 'trail', 'anak'], mL2: ['setir', 'turun', 'bonceng', 'sport', 'trail'], mB: ['setir', 'turun'], mW: ['setir', 'turun', 'bonceng', 'miring'], kotak: ['kotak'] }, STOK = { mO: 4, mL1: 4, mL2: 3, mB: 2, mW: 4 }, ANAK = .60, KEPALA = 1.32, NOL = [0, 0, 0, 0], NON = [-1, -1, -1, -1];
export class Pengendara {
  constructor(gfx, [D, ia, ir]) {
    this.g = gfx; this.ok = false; this.t = 0; this.L = []; this.n = 0; this.K = {}; this.D = D; this.rest = D.rest.map(r => V3(...r)); this.S = new Sikap(this.rest); this.R = new Float32Array(NJ * 12); this.m = new T.Matrix4(); this.w = new T.Matrix4(); this.sv = V3(); this.most = DEV.safe ? DEV.lv > 1 ? 3 : 4 : DEV.lite ? 6 : 9; this.halus = DEV.safe ? 0 : 11; this.a = tex(ia, { srgb: true, clamp: true, aniso: 8 }); this.r = tex(ir, { clamp: true, aniso: 2 }); const o = { a: this.a, r: this.r, topeng: 1 }; this.mat = uberMaterial({ name: 'naik', vehicle: true, orang: o }); this.o = o; this.job = []; for (const k in RUPA) this.job.push(() => this.siap(k)); this.all = [];
  }
  // one figure: its moving copies, and the stances it can be seen in from further off. A piece of work for every picture, not all at once
  siap(k) {
    const d = this.D.k[k], G = bentuk(d), at = G[0].attributes, kn = this.K[k] = { sc: d.sc, S: [], P: {}, G }, g = this.g, N = DEV.safe ? [16, 26] : [22, 54];
    for (const p of RUPA[k]) this.job.push(() => { let q = {}; if (p !== 'kotak') { const c = p === 'anak' ? d.sc * ANAK : d.sc, b = p === 'sport' ? MT.sport : p === 'trail' ? MT.trail : RATA; duduk(this.S, p === 'turun' ? 'setir' : p, b, c, p === 'turun' ? { ...DIAM, k: 1, v: 0, dua: k === 'mW' ? 1 : 0, h: k === 'mL1' ? 1 : 0 } : DIAM); this.S.write(this.R); if (p === 'anak') kepala(this.R, this.S, KEPALA); q = beku(at, this.R); } const V = i => { const h = new T.BufferGeometry(); for (const a of ['position', 'normal', 'uv', 'aC', 'aM', 'aX']) h.setAttribute(a, q[a] || at[a]); h.setIndex(G[i].index); h.boundingSphere = new T.Sphere(V3(0, .9, .1), 1.3); const c = new Batch(g, h, this.mat, L_WORLD, VA, N[i - 1]); c.begin(); c.end(); this.all.push(c); return c; }; kn.P[p] = [V(1), V(2)]; });
    for (let i = 0; i < (STOK[k] || 0); i++) this.job.push(() => { const v = { value: new Float32Array(NJ * 12) }, mat = uberMaterial({ name: 'naik', vehicle: true, rig: v, orang: this.o }), f = mat.uniforms.uFlap = { value: 0 }, s = { v, f, mat, b: null, on: 0, jatuh: 0 }; s.b = (DEV.safe ? [1] : [0, 1]).map(j => { const q = new Batch(g, G[j], mat, L_WORLD, VA, 1); q.R = 1e4; q.punya = s; q.begin(); q.end(); this.all.push(q); return q; }); kn.S.push(s); });
  }
  // called while there is still something to prepare; true once all of it can be drawn
  kerja() { if (this.ok || this.tunggu) return this.ok; const f = this.job.shift(); if (f) { f(); return false; } this.tunggu = 1; Promise.resolve(this.g.late(this.all.map(b => b.mesh))).then(() => { this.ok = true; }); return false; }
  mulai(dt, me) { this.n = 0; this.dt = dt; this.me = me; }
  // one more on a bike that is drawn right here. m: where the bike stands, l: 0 close by, 1 further off
  tambah(v, m, l) {
    const u = v.nk ??= this.baru(v); if (u.who !== v.who) Object.assign(u, this.baru(v)); const s = this.L[this.n++] ??= { m: new T.Matrix4(), v: null, l: 0, d: 0 }; s.m.copy(m); s.v = v; s.l = l; s.d = v.far - (u.on === this.f ? 1.2 : 0) - (v.f > 0 ? 3 : 0);
  }
  baru(v) { const h = k => { const x = Math.sin((v.seed || .37) * 97.13 + k * 31.73) * 43758.5453; return x - Math.floor(x); }, of = (L, k) => L[Math.floor(h(k) * L.length)], L = (SIAPA[v.who] || SIAPA.mas)(h).map(([f, r], i) => ({ f, r, i, kulit: h(20 + i), c: of(CELANA, 30 + i), l: of(LID, 40 + i), j: of(KERUDUNG, 50 + i), b: of(BAJU, 60 + i) })); return { who: v.who, L, k: 0, y: 0, p: 0, h: 0, a: 0, th: v.th, w: 0, on: -9, s: h(5) < .84 ? -1 : 1, dua: h(6) < .3 ? 1 : 0, u: h(7), mk: 0, seen: 0, A: [0, 0, 0, 0], B: [0, 0, 0, 0], C: [0, 0, 0, 0], D: [0, 0, 0, 0] }; }
  // his colours: the coat is the traffic's to say, the rest his own
  warna(u, q, v) {
    const { A, B, C, D } = u, o = v.ojol, H = v.H, isi = (a, c) => { a[0] = c[0]; a[1] = c[1]; a[2] = c[2]; }; A[3] = v.v; B[3] = v.seed; C[2] = q.kulit; D[3] = 0; if (q.f === 'kotak') { isi(A, v.A); isi(B, v.A); isi(D, v.A); return; }
    if (q.f === 'mO') { isi(A, v.A); isi(B, v.mate ? H : v.A); isi(D, v.A); return; } if (!q.i) { isi(A, v.A); isi(B, q.f === 'mW' ? q.j : q.c); isi(D, q.f === 'mW' || /dua|keluarga/i.test(v.who) ? q.l : H); return; }
    isi(A, q.r === 'anak' ? q.b : H); isi(B, q.f === 'mW' ? q.j : q.c); isi(D, o ? v.A : q.l);
  }
  // what he is doing at the moment
  laku(u, v, dt) {
    const t = this.t, me = this.me; let dth = v.th - u.th; dth -= Math.PI * 2 * Math.round(dth / (Math.PI * 2)); u.th = v.th; if (dt > 0 && Math.abs(dth) < .5) u.w = damp(u.w, dth / dt, 6, dt); const diam = Math.abs(v.v) < .55 || Math.abs(v.v) < 1.7 && (v.acc < -.25 || v.brake > .5) ? 1 : 0; u.k = damp(u.k, v.loose ? 0 : diam, diam ? 7 : 5.5, dt); u.lama = diam ? (u.lama || 0) + dt : 0; u.a = damp(u.a, clamp(-(v.acc || 0), -2, 4), 5, dt);
    // looks where he is going, and at a red light everywhere else
    const q = t * .21 + u.u * 60, n = Math.floor(q), c = Math.sin(n * 12.9898 + u.u * 78.2) * 43758.5453, r = c - Math.floor(c), tunggu = u.lama > 1.2; let y = clamp(-u.w * 1.1, -.75, .75) + (v.sig ? v.sig * -.30 * (Math.sin(t * 1.9 + u.u * 9) > .2 ? 1 : 0) : 0), p = 0; if (tunggu) { y += r < .30 ? .75 * (r < .15 ? 1 : -1) : r < .55 ? .3 * (r < .42 ? 1 : -1) : 0; p = r > .80 ? -.42 : 0; } if (me && v.far < 7.5 && r > .52 && r < (tunggu ? .82 : .66) && Math.abs(me.v - v.v) < 3) { /* somebody beside him: a look across */ const dx = me.x - v.x, dz = me.z - v.z, a = Math.atan2(dx * Math.cos(v.th) + dz * Math.sin(v.th), dx * Math.sin(v.th) - dz * Math.cos(v.th)); if (Math.abs(a) < 2.1) { y = clamp(-a, -1.12, 1.12); p = 0; } } u.y = damp(u.y, y, 3.4, dt); u.p = damp(u.p, p, 3, dt); u.h = damp(u.h, tunggu && Math.abs(v.v) < .12 && u.lama > 2 + u.u * 3 && (n + (u.u > .5 ? 1 : 0)) % 3 !== 0 ? 1 : 0, 3.2, dt); u.mk = damp(u.mk, tunggu && u.h < .1 && r > .62 && r < .70 ? 1 : 0, 3.5, dt); return u;
  }
  tampil() {
    const dt = this.dt, L = this.L, S = this.S; this.t += dt; this.f = (this.f || 0) + 1; for (const b of this.all) if (!b.punya?.jatuh) b.begin(); for (const k in this.K) for (const s of this.K[k].S) s.on = 0; const D = this.so ??= []; D.length = 0; for (let i = 0; i < this.n; i++) D.push(L[i]); D.sort((a, b) => a.d - b.d); let n = 0;
    for (const s of D) {
      const v = s.v, u = v.nk, near = s.l === 0 && v.far < 21 && n < this.most, b = MT[v.kind] || RATA; this.laku(u, v, dt); const o = this.oo ??= {}; Object.assign(o, DIAM); o.k = u.k; o.s = u.s; o.dua = u.dua; o.y = u.y; o.p = u.p + .012 * Math.sin(this.t * 1.3 + u.u * 20); o.r = clamp(v.lean || 0, -.8, .8); o.a = u.a; o.h = u.h; o.muka = u.mk; o.v = v.v; o.gy = u.k * .02; let hid = 0;
      for (const q of u.L) {
        const K = this.K[q.f], c = K.sc * (q.r === 'anak' ? ANAK : 1); this.warna(u, q, v); if (q.r === 'kotak') { this.w.makeTranslation(0, b.b + .222, .665).premultiply(s.m); const z = K.P.kotak[v.far < 24 ? 0 : 1]; z.push(this.w.elements, u.A, u.B, u.C, NON); continue; }
        const slot = near ? K.S.find(z => !z.on && !z.jatuh) : null; if (slot && (!DEV.safe || v.far < 13)) { slot.on = 1; n++; hid = 1; const lain = q.i && q.r !== 'anak'; if (lain) { o.y = -.6 * u.y + .35 * Math.sin(this.t * .37 + u.u * 11); o.h = u.u > .5 ? 1 : 0; o.p = u.u > .72 ? -.36 : 0; o.hp = u.u > .3 && u.u < .5 ? 1 : -1; } const R = slot.v.value; duduk(S, q.r, b, c, o); S.write(R); if (q.r === 'anak') kepala(R, S, KEPALA); slot.f.value = Math.min(1, Math.max(0, (v.v - 4) / 14)); this.w.copy(s.m).scale(this.sv.setScalar(c)); const z = slot.b[DEV.safe ? 0 : v.far < this.halus ? 0 : 1]; z.push(this.w.elements, u.A, u.B, u.C, u.D); }
        else { const r = q.r === 'setir' && u.k > .5 ? 'turun' : q.r, P = K.P[r] || K.P.setir, y = q.r === 'bonceng' || q.r === 'miring' ? b.b - RATA.b : q.r === 'sport' || q.r === 'trail' ? 0 : b.k - RATA.k; this.w.makeTranslation(0, y, 0).premultiply(s.m).scale(this.sv.setScalar(c)); P[v.far < (DEV.safe ? 7 : 24) ? 0 : 1].push(this.w.elements, u.A, u.B, u.C, u.D); }
      } if (hid) u.on = this.f;
    }
    for (const b of this.all) if (!b.punya?.jatuh) { b.mark(); b.end(); }
  }
  // one of them comes off his bike (crash.js): his body is taken out of the ranks and handed to whoever makes it fall. i: 0 the rider, 1 whoever sat behind him
  jatuh(v, i = 0) {
    if (!this.ok) return null; const u = v.nk?.who === v.who ? v.nk : this.baru(v), q = u.L.filter(z => z.r !== 'kotak' && z.r !== 'anak')[i], s = q && (this.K[q.f].S.find(z => !z.on && !z.jatuh) || this.K[q.f].S.find(z => !z.jatuh)); if (!s) return null; s.jatuh = 1; this.warna(u, q, v); const [A, B, C, D] = [u.A, u.B, u.C, u.D].map(a => a.slice()), hide = () => { for (const b of s.b) { b.begin(); b.end(); } }; A[3] = 0; hide(); s.f.value = 0;
    return { rest: this.rest, v: s.v, mat: s.mat, hide, draw: m => { const b = s.b[0]; b.begin(); b.push(m.elements, A, B, C, D); b.mark(); b.end(); }, lepas: () => { hide(); s.mat.uniforms.uLuka.value = 0; s.jatuh = 0; } };
  }
}
