// Moves that run from beginning to end: a roll, a dodge, a blow. Recorded ones, cut and sped up (tools/orang/jurus.py), with the way they travel kept beside them
import { T } from './gfx.js';
import { NJ } from './sosok.js';

const W = 5 + NJ * 4, CERMIN = [0, 1, 2, 3, 4, 5, 14, 15, 16, 17, 18, 19, 20, 21, 6, 7, 8, 9, 10, 11, 12, 13], a = new T.Quaternion(), b = new T.Quaternion(), bytes = s => { const r = atob(s), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
let get = null; export const ambilJurus = () => get ??= fetch(new URL('../assets/jurus.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('jurus ' + r.status); return r.json(); }).then(d => new Jurus(d)).catch(e => { get = null; throw e; });
export class Jurus {
  constructor(d) { this.k = {}; for (const n in d.k) { const c = d.k[n]; this.k[n] = { nama: n, n: c.n, T: c.t, A: new Int16Array(bytes(c.d).buffer), ev: c.ev || null }; } }
  // how it stands t seconds in: into the stance S. o gets how far it has come by then: x to the right, z backwards. m: the same in a mirror, left for right
  ke(c, t, S, o, m) {
    const u = Math.max(0, Math.min(c.n - 1.001, t / c.T * (c.n - 1))), i = Math.floor(u), w = u - i, A = c.A, p = i * W, q = p + W; S.p.set((A[p] * (1 - w) + A[q] * w) / 12000, (A[p + 1] * (1 - w) + A[q + 1] * w) / 12000, (A[p + 2] * (1 - w) + A[q + 2] * w) / 12000); if (o) { o.x = (A[p + 3] * (1 - w) + A[q + 3] * w) / 6000; o.z = (A[p + 4] * (1 - w) + A[q + 4] * w) / 6000; }
    for (let j = 0, k = 5; j < NJ; j++, k += 4) { a.set(A[p + k], A[p + k + 1], A[p + k + 2], A[p + k + 3]); b.set(A[q + k], A[q + k + 1], A[q + k + 2], A[q + k + 3]); if (a.dot(b) < 0) b.set(-b.x, -b.y, -b.z, -b.w); S.q[j].set(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.z + (b.z - a.z) * w, a.w + (b.w - a.w) * w).normalize(); }
    if (m) { S.p.x = -S.p.x; if (o) o.x = -o.x; const Q = S.q; for (let j = 0; j < NJ; j++) { const k = CERMIN[j]; if (k < j) continue; const u = Q[j], v = Q[k]; if (k === j) u.set(u.x, -u.y, -u.z, u.w); else { a.copy(u); u.set(v.x, -v.y, -v.z, v.w); v.set(a.x, -a.y, -a.z, a.w); } } } return S;
  }
}
