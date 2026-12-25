// The disc nobody holds. It hangs behind his head like the halo of a king in a shadow play until his hands send it somewhere; then it has places to be at certain moments (tools/orang/cakraan.py), and finds its own way between them without ever
// stopping, from wherever it happens to be. So whatever he was at may be broken off at any time: it simply turns round in the air. What it burns into the air on its way: rodaapi.js
import { V3, damp, lerp, smooth } from './gfx.js';
import { JN as J } from './sosok.js';

const E1 = V3(), E2 = V3(), E3 = V3(), P_ = V3(), W_ = V3(), N_ = V3(), QA = { x: 0, z: 0 }, QB = { x: 0, z: 0 }, H = 1 / 120, SELANG = 1 / 110;
export const JEJAK = 24; // so many places it remembers, one every SELANG seconds
export class Cakra {
  constructor() { this.C = V3(); this.V = V3(); this.N = V3(0, 0, 1); this.A = V3(1, 0, 0); this.w = 2; this.panas = .15; this.besar = .7; this.ada = 0; this.c = null; this.i = 0; this.rem = 0; this.tm = 0; this.mt = 0; this.diam = null; this.lawan = null; this.jl = 0; this.L = Array.from({ length: JEJAK }, () => ({ x: 0, y: 0, z: 0, k: 0, bx: 0, by: 0, bz: 0, l: 0 })); this.nL = 0; this.tL = 0; this.sudut = 0; }
  // where he has it when nothing is going on: right, up, ahead of him, and where its axle points
  rumah(p, o, n) {
    const P = p.P.P, sc = p.sc, sn = Math.sin(p.hd), cs = Math.cos(p.hd), di = (r, u, f) => o.set(p.x + (cs * r + sn * f) * sc, p.y + u * sc, p.z + (sn * r - cs * f) * sc); if (p.rebah || this.lemas) { /* it goes down with him, on its edge */ di(.62, .60, -.25); n.set(cs, .06, sn); return .55; }
    if (p.jagaM || this.tm > 0) { const h = P[J.neck]; o.set(p.x + h.x * sc + sn * .62 * sc, p.y + (h.y - .16) * sc, p.z + h.z * sc - cs * .62 * sc); n.set(sn, .05, -cs); return 1; }
    const h = P[J.neck], hd = P[J.head]; o.set(p.x + (h.x * .5 + hd.x * .5) * sc - sn * .30 * sc, p.y + (h.y + .02 + .012 * Math.sin(this.jl * 1.7)) * sc, p.z + (h.z * .5 + hd.z * .5) * sc + cs * .30 * sc); n.set(sn, .10, -cs).normalize(); return .7;
  }
  // from here on it is his. Where it was before does not matter
  mulai(p) { this.c = null; this.i = 0; this.ada = 1; this.tm = this.mt = 0; this.lemas = 0; this.rumah(p, this.C, this.N); this.V.set(0, 0, 0); this.nL = 0; this.A.set(0, 1, 0).addScaledVector(this.N, -this.N.y).normalize(); }
  tameng(t) { this.tm = t; } // in front of him for so long
  mental(x, y, z) { this.V.set(x, y, z); this.mt = .32; this.c = null; } // knocked away
  // how long until key k of the move he is in, in seconds
  sisa(p, k) { const a = p.anc, l = Math.max(.2, p.laju || 1); if (a) return k[0] <= a.t1 + .012 ? Math.max(.03, a.naik - a.t) : a.T - a.t + (k[0] - a.t1) / l; return (k[0] - p.t) / l; }
  // where key k is in the world by the time it is due, and how fast it passes there
  titik(p, K, i, o, v) {
    const k = K[i], sc = p.sc, sn = Math.sin(p.hd), cs = Math.cos(p.hd), ke = (r, f, out, u) => out.set((cs * r + sn * f) * sc, u * sc, (sn * r - cs * f) * sc); p.J.jalan(p.c, p.t, QA); p.J.jalan(p.c, Math.min(p.c.T, k[0]), QB); const ak = p.akar ?? 1; ke(k[1] + (QB.x - QA.x) * ak, -k[3] - (QB.z - QA.z) * ak, o, k[2]); o.x += p.x; o.y += p.y; o.z += p.z;
    if (v) { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)], d = Math.max(.02, b[0] - a[0]) / Math.max(.2, p.laju || 1); p.anc && k[0] <= p.anc.t1 + .012 ? v.set(0, 0, 0) : ke((b[1] - a[1]) / d, -(b[3] - a[3]) / d, v, (b[2] - a[2]) / d); }
    // a blow goes where the other one is, not where he should be
    const m = p.c.N?.some(n => Math.abs(n.hit - k[0]) < .02) && this.lawan?.(); if (m) { const y = o.y, beku = this.kunci && this.kunci.i === i ? this.kunci : null; let x = beku ? beku.x : m.x, z = beku ? beku.z : m.z; if (!beku && this.adil && k[0] - p.t < .13) this.kunci = { i, x, z }; const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), l = Math.min(d, 1.7); if (d > 1e-4) { o.x += dx / d * l; o.z += dz / d * l; } o.y = y; } return o;
  }
  // p: whose it is, after he has taken his pose. fr: how much time has passed for it (a blow that is felt stops it as well)
  step(p, dt, fr, q) {
    if (!this.ada || this.C.distanceToSquared(P_.set(p.x, p.y + 1, p.z)) > 900 && !this.langit) this.mulai(p); const c = p.c?.ev?.C ? p.c : null; if (c !== this.c || c && p.t < this.t0 - .02) { this.c = c; this.i = 0; this.kunci = null; if (c) while (this.i < c.ev.C.length && this.sisa(p, c.ev.C[this.i]) < .02) this.i++; } this.t0 = p.t; this.tm = Math.max(0, this.tm - fr); this.jl += fr;
    const K = c?.ev.C; let n = Math.min(24, Math.ceil(fr / H - 1e-6)); const h = n ? fr / n : 0; let sisa = 0, mau = 0, w = 2.2, b = .72;
    if (K && this.i < K.length && !(this.mt > 0)) {
      const waktu = this.sisa(p, K[this.i]); let lewat = 0; sisa = waktu + fr; /* what is left at the beginning of this picture: he has moved on already */
      for (let s = 0; s < n && this.i < K.length; s++) {
        const k = K[this.i]; if (!lewat) { this.titik(p, K, this.i, P_, W_); N_.set(k[4], k[5], k[6]); { const sn = Math.sin(p.hd), cs = Math.cos(p.hd), r = N_.x, f = -N_.z; N_.set(cs * r + sn * f, N_.y, sn * r - cs * f); } if (N_.dot(this.N) < 0) N_.negate(); lewat = 1; }
        const tahan = p.anc && k[0] <= p.anc.t1 + .012, t = Math.max(sisa, tahan ? .05 : 0); if (t <= h * 1.6 && !tahan) { this.C.copy(P_); this.V.copy(W_); this.N.copy(N_); this.i++; if (this.i < K.length) sisa = this.sisa(p, K[this.i]) + (n - 1 - s) * h; lewat = 0; } else { E1.subVectors(P_, this.C).multiplyScalar(6 / (t * t)).addScaledVector(this.V, -4 / t).addScaledVector(W_, -2 / t); const a = E1.length(); if (a > 2600) E1.multiplyScalar(2600 / a); this.V.addScaledVector(E1, h); this.C.addScaledVector(this.V, h); this.N.lerp(N_, 1 - Math.exp(-h * 3.2 / Math.max(t, .03))).normalize(); sisa -= h; } w = k[7]; mau = k[8]; b = 1.15; this.catat(h, p);
      }
      if (this.i >= K.length) { const k = K[K.length - 1]; w = k[7]; mau = k[8] * .6; b = 1; }
    } else {
      const jaga = p.jagaM || this.tm > 0, k = this.rumah(p, P_, N_); b = k * (jaga ? 1.12 : 1); mau = jaga ? .75 : p.rebah || this.lemas ? 0 : .22; w = jaga ? 30 : p.rebah ? .4 : 2.4; if (N_.dot(this.N) < 0) N_.negate(); if (this.mt > 0) { this.mt -= fr; w = 26; mau = .5; }
      for (let s = 0; s < n; s++) {
        if (this.mt > 0) { this.V.y -= 6 * h; this.V.multiplyScalar(Math.exp(-2.2 * h)); this.C.addScaledVector(this.V, h); const g = p.lantai ? p.lantai.soft(this.C.x, this.C.z) + .5 : 0; if (this.C.y < g) { this.C.y = g; this.V.y = Math.abs(this.V.y) * .5; } this.catat(h, p); continue; }
        // home, but not through him: round the side it is on, a little over his shoulder
        const sn = Math.sin(p.hd), cs = Math.cos(p.hd), dx = this.C.x - p.x, dz = this.C.z - p.z, f = dx * sn - dz * cs, r = dx * cs + dz * sn; E2.copy(P_); if (!jaga && !p.rebah && f > -.12) { const u = smooth(-.12, .55, f), sd = (r < 0 ? -1 : 1) * .86 * p.sc; E2.x = lerp(P_.x, p.x + cs * sd - sn * .15, u); E2.z = lerp(P_.z, p.z + sn * sd + cs * .15, u); E2.y = lerp(P_.y, p.y + 1.62 * p.sc, u); }
        const om = jaga ? 17 : lerp(9.5, 6.5, smooth(1, 5, this.C.distanceTo(E2))); E1.subVectors(E2, this.C).multiplyScalar(om * om); E3.set((p.lx || 0) - this.V.x, -this.V.y, (p.lz || 0) - this.V.z); E1.addScaledVector(E3, 2 * om * .92); const a = E1.length(), most = jaga ? 420 : 190; if (a > most) E1.multiplyScalar(most / a); this.V.addScaledVector(E1, h); this.C.addScaledVector(this.V, h); this.N.lerp(N_, 1 - Math.exp(-h * (jaga ? 16 : 5.5))).normalize(); this.catat(h, p);
      }
    }
    if (this.simpan) { b = .50; mau = 0; w = 1.1; } this.w = damp(this.w, w, 9, fr); this.panas = damp(this.panas, this.dingin ? 0 : mau, mau > this.panas ? 14 : 5, fr); this.besar = damp(this.besar, b, 13, fr); const l = Math.min(this.w, 17) * fr; this.sudut += this.w * fr; this.A.addScaledVector(this.N, -this.A.dot(this.N)); if (this.A.lengthSq() < 1e-4) this.A.set(this.N.y, this.N.z, this.N.x).addScaledVector(this.N, -(this.N.y * this.N.x + this.N.z * this.N.y + this.N.x * this.N.z)); this.A.normalize(); if (l) { E1.crossVectors(this.N, this.A); this.A.multiplyScalar(Math.cos(l)).addScaledVector(E1, Math.sin(l)).normalize(); }
    // and as a thing among things
    if (q) { q.k0 = this.besar * p.sc; q.a.copy(this.C).addScaledVector(this.A, -q.s.belakang * q.k0); q.b.copy(this.C).addScaledVector(this.A, q.s.depan * q.k0); q.f.copy(this.N); q.pu = 0; q.va.copy(this.V); q.vb.copy(this.V); q.st = 'tangan'; q.C.copy(this.C); } p.gC.copy(this.C); { const v = this.V.length(); if (v > 2) p.gD.copy(this.V).divideScalar(v); else p.gD.set(Math.sin(p.hd), 0, -Math.cos(p.hd)); }
  }
  // where it has been: its middle, and which way it was wide there
  catat(h, p) {
    this.tL += h; if (this.tL < SELANG) return; this.tL -= SELANG; if (this.tL > SELANG) this.tL = 0; const L = this.L, o = L.pop(), a = L[0], v = this.V.length(); o.x = this.C.x; o.y = this.C.y; o.z = this.C.z; const b = E1.crossVectors(this.N, this.V); if (b.lengthSq() < .03 * v * v) b.set(0, 1, 0).addScaledVector(this.V, -this.V.y / Math.max(.01, v * v)); if (b.lengthSq() < 1e-6) b.copy(this.A); b.normalize(); if (this.nL && b.x * a.bx + b.y * a.by + b.z * a.bz < 0) b.negate(); const r = .56 * this.besar * p.sc; o.bx = b.x * r; o.by = b.y * r; o.bz = b.z * r; o.k = this.panas * smooth(3.5, 11, v); o.l = this.nL ? a.l + Math.hypot(o.x - a.x, o.y - a.y, o.z - a.z) : 0; L.unshift(o); this.nL = Math.min(JEJAK, this.nL + 1);
  }
}

