// From one movement into the next without mixing the two. What is left of the old one (how far every joint is off, and how fast it was going) is laid on top of the new one and dies
// away. The new movement is there at once, so whatever he does can be broken off at any moment. How long the old one lingers is up to each joint: one that is far off takes its time, because
// nobody's arm gets anywhere in no time at all. After D. Bollo, "Inertialization", GDC 2018
import { T, V3 } from './gfx.js';
import { NJ } from './sosok.js';
import { Sikap } from './sikap.js';

const q = new T.Quaternion(), p = new T.Quaternion(), v = V3(), LAJU = [6.5, 7, 7, 7.5, 9, 9, 10, 14, 17, 17, 11, 13, 14, 14, 10, 14, 17, 17, 11, 13, 14, 14]; // how fast each joint may be brought round, radians a second: the back slowly, the hands quickly

// a value that starts x0 away, moving at v0, and comes to rest at nothing after t1 seconds: a curve of the fifth degree, never past the mark
class Sisa {
  constructor() { this.t1 = 0; }
  mulai(x0, v0, t1) {
    if (Math.abs(x0) < 1e-5 && Math.abs(v0) < 1e-3) { this.t1 = 0; return; }
    const s = x0 < 0 ? -1 : 1; x0 *= s; v0 = Math.min(0, v0 * s); // moving further away is not carried on: it would swing out
    if (v0 < 0) t1 = Math.min(t1, -5 * x0 / v0); t1 = Math.max(t1, 1e-3);
    const t2 = t1 * t1, t3 = t2 * t1, a0 = Math.max(0, (-8 * v0 * t1 - 20 * x0) / t2);
    this.t1 = t1; this.s = s; this.F = x0; this.E = v0; this.D = a0 / 2;
    this.C = -(3 * a0 * t2 + 12 * v0 * t1 + 20 * x0) / (2 * t3);
    this.B = (3 * a0 * t2 + 16 * v0 * t1 + 30 * x0) / (2 * t3 * t1);
    this.A = -(a0 * t2 + 6 * v0 * t1 + 12 * x0) / (2 * t3 * t2);
  }
  di(t) { return t >= this.t1 ? 0 : this.s * (((((this.A * t + this.B) * t + this.C) * t + this.D) * t + this.E) * t + this.F); }
}

export class Luruh {
  constructor(rest) {
    this.a = new Sikap(rest); this.b = new Sikap(rest); this.n = 0; this.dt = 1 / 60; this.t = 1e9; // the last two pictures of him, hips measured from the ground he stands on
    this.J = Array.from({ length: NJ }, () => ({ u: V3(1, 0, 0), s: new Sisa() })); this.u = V3(1, 0, 0); this.s = new Sisa();
  }
  get on() { return this.t < this.T; }
  // every picture, once it is known what he looks like. x, y, z: where he stands
  ingat(S, x, y, z, dt) { const o = this.b; this.b = this.a; this.a = o; o.copy(S); o.p.x -= x; o.p.y -= y; o.p.z -= z; this.dt = Math.max(1 / 240, dt); this.n++; }
  // from now on S and what follows it is what he does. T: how long the old lingers at the least, pinggul: how long in the hips; gesit: how much quicker than usual he may be
  mulai(S, x, y, z, T = .12, pinggul = T, gesit = 1) {
    if (this.n < 2) return; const { a, b, dt } = this; this.t = 0; this.T = Math.max(T, pinggul); const lama = (x0, l, T0) => { const t = Math.min(.55, Math.max(T0, 1.875 * Math.abs(x0) / (l * gesit))); this.T = Math.max(this.T, t); return t; };
    for (let i = 0; i < NJ; i++) {
      const o = this.J[i]; q.copy(S.q[i]).conjugate(); p.copy(a.q[i]).multiply(q); if (p.w < 0) p.set(-p.x, -p.y, -p.z, -p.w); const m = Math.hypot(p.x, p.y, p.z), x0 = 2 * Math.atan2(m, p.w); if (m > 1e-6) o.u.set(p.x / m, p.y / m, p.z / m);
      p.copy(b.q[i]).multiply(q); let x1 = 2 * Math.atan2(p.x * o.u.x + p.y * o.u.y + p.z * o.u.z, p.w); if (x1 > Math.PI) x1 -= 2 * Math.PI; else if (x1 < -Math.PI) x1 += 2 * Math.PI;
      o.s.mulai(x0, (x0 - x1) / dt, lama(x0, LAJU[i], i ? T : pinggul));
    }
    v.copy(a.p); v.x -= S.p.x - x; v.y -= S.p.y - y; v.z -= S.p.z - z; const x0 = v.length(); if (x0 > 1e-6) this.u.copy(v).multiplyScalar(1 / x0); v.copy(b.p); v.x -= S.p.x - x; v.y -= S.p.y - y; v.z -= S.p.z - z; this.s.mulai(x0, (x0 - v.dot(this.u)) / dt, lama(x0, 1.9, pinggul));
  }
  // lays what is left on top of S
  pakai(S, dt) {
    if (!this.on) return S; const t = this.t += dt; for (let i = 0; i < NJ; i++) { const o = this.J[i], x = o.s.di(t); if (x) S.q[i].premultiply(q.setFromAxisAngle(o.u, x)); } const x = this.s.di(t); if (x) S.p.addScaledVector(this.u, x); return S;
  }
}
