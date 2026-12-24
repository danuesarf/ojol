// The helmet he swings: a weight that hangs from his fist by its strap. Nobody moves it but the fist. It lags behind, whips round, flies out as far as the strap lets it, knocks against people, the ground
// and himself, and swings on when he stands still. Only in the last moment before a blow is meant to land is it led a little, so that it gets there when the arm says so.
import { V3, clamp } from './gfx.js';

export const TALI = .40, JARI = .135; // from the middle of the fist to the middle of the helmet, and how thick the helmet is
const G = 9.8, d = V3(), a = V3(), q = V3(), n = V3(), t = V3(), LAMA = 28;
export class Bandul {
  constructor() { this.c = V3(); this.v = V3(); this.h = V3(); this.u = V3(0, -1, 0); this.w = V3(); this.L = this.Lm = TALI; this.ada = 0; this.tarik = 0; this.J = Array.from({ length: LAMA }, () => ({ h: V3(), c: V3() })); this.nj = 0; this.sisa = 0; this.bunyiT = 0; }
  // hanging still under a fist
  gantung(H) { this.h.copy(H); this.c.copy(H).y -= this.L; this.v.set(0, 0, 0); this.u.set(0, -1, 0); this.w.set(0, 0, 0); this.ada = 1; this.nj = 0; return this; }
  // already flying: he catches it as it is
  tangkap(H, C, V) { this.h.copy(H); this.c.copy(C); this.v.copy(V); this.u.subVectors(C, H).normalize(); this.w.set(0, 0, 0); this.ada = 1; this.nj = 0; return this; }
  // H: where the fist is now. o: tanah(x, z) the ground; tuju { x, y, z, s, k }: where it has to be s seconds from now, and how firmly it is led; badan: his own body, [ax, ay, az, bx, by, bz, r] each;
  // sentuh(c, v): somebody else is in the way? It may change both and says so; bentur(k): it knocked against the ground
  step(H, dt, o = {}) {
    if (!this.ada) { this.gantung(H); return; } if (dt <= 0) return; const h0 = this.h, c = this.c, v = this.v; if (h0.distanceToSquared(H) > 4) { /* he is somewhere else altogether */ t.subVectors(H, h0); c.add(t); h0.copy(H); for (const j of this.J) { j.h.add(t); j.c.add(t); } } this.L += (this.Lm - this.L) * (1 - Math.exp(-dt * 16)); const N = Math.max(1, Math.ceil(dt / .0035)), h = dt / N, L = this.L, T_ = o.tuju; let keras = 0; this.bunyiT -= dt;
    for (let i = 0; i < N; i++) {
      const w = (i + 1) / N; t.lerpVectors(h0, H, w); a.set(0, -G, 0); if (T_) { const s = T_.s - (i + 1) * h; if (s > 0 && s < .15) { const s1 = Math.max(s, .018); q.set(T_.x - c.x - v.x * s, T_.y - c.y - v.y * s, T_.z - c.z - v.z * s).multiplyScalar(2 / (s1 * s1)); const m = q.length(), most = 700 * (T_.k ?? 1); a.addScaledVector(q, Math.min(1, most / Math.max(m, 1e-6)) * Math.min(1, (.15 - s) / .05)); } }
      v.addScaledVector(a, h).multiplyScalar(Math.exp(-(o.redam ?? .45) * h)); q.copy(c).addScaledVector(v, h); d.subVectors(q, t); let l = d.length(); if (l > L) { q.copy(t).addScaledVector(d, L / l); keras = Math.max(keras, (l - L) / (h * h)); }
      let pantul = 0; if (o.badan) for (const b of o.badan) { /* slides round him, never through */ const bx = b[3] - b[0], by = b[4] - b[1], bz = b[5] - b[2], k = clamp(((q.x - b[0]) * bx + (q.y - b[1]) * by + (q.z - b[2]) * bz) / Math.max(1e-6, bx * bx + by * by + bz * bz), 0, 1); n.set(q.x - b[0] - bx * k, q.y - b[1] - by * k, q.z - b[2] - bz * k); const e = n.length(), r = b[6] + JARI * .8; if (e < r && e > 1e-4) q.addScaledVector(n, (r - e) / e); }
      if (o.tanah) { const g = o.tanah(q.x, q.z) + JARI; if (q.y < g) { q.y = g; const vy = v.y; v.subVectors(q, c).divideScalar(h); if (vy < -1.2) { v.y = -vy * .34; o.bentur?.(clamp(-vy / 9, .1, 1.4)); } v.x *= .985; v.z *= .985; pantul = 1; } }
      if (o.sentuh && o.sentuh(q, v)) pantul = 1; if (!pantul) v.subVectors(q, c).divideScalar(h); { const s = v.lengthSq(); if (s > 1300) v.multiplyScalar(36 / Math.sqrt(s)); } c.copy(q);
      // which way it hangs: after the strap when that is taut, tumbling when it is not
      d.subVectors(c, t); l = d.length(); if (l > 1e-4) { d.divideScalar(l); const K = l > L * .97 ? 1500 : 160, u = this.u; n.crossVectors(u, d); this.w.addScaledVector(n, K * h).multiplyScalar(Math.exp(-(l > L * .97 ? 42 : 9) * h)); n.crossVectors(this.w, u); u.addScaledVector(n, h).normalize(); }
      if ((this.sisa += h) > .0055) { this.sisa = 0; const J = this.J, j = J.pop(); j.h.copy(t); j.c.copy(c); J.unshift(j); this.nj++; }
    }
    this.tarik = keras * .001; h0.copy(H);
  }
}
// how far a spot is from a limb, and which way out of it. b: [ax, ay, az, bx, by, bz, r]
export function keluar(p, b, o) { const bx = b[3] - b[0], by = b[4] - b[1], bz = b[5] - b[2], k = clamp(((p.x - b[0]) * bx + (p.y - b[1]) * by + (p.z - b[2]) * bz) / Math.max(1e-6, bx * bx + by * by + bz * bz), 0, 1); o.set(p.x - b[0] - bx * k, p.y - b[1] - by * k, p.z - b[2] - bz * k); const l = o.length(); if (l > 1e-5) o.divideScalar(l); else o.set(0, 1, 0); return l - b[6]; }
