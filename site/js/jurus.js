// Moves that run from beginning to end: a roll, a dodge, whole rows of blows. Recorded ones (tools/orang/jurus.py, laga.py, rangkai.py), with the way they travel kept beside them
import { T } from './gfx.js';
import { NJ } from './sosok.js';

const W = 5 + NJ * 4, CERMIN = [0, 1, 2, 3, 4, 5, 14, 15, 16, 17, 18, 19, 20, 21, 6, 7, 8, 9, 10, 11, 12, 13], a = new T.Quaternion(), b = new T.Quaternion(), bytes = s => { const r = atob(s), o = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; };
let get = null; export const ambilJurus = () => get ??= fetch(new URL('../assets/jurus.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('jurus ' + r.status); return r.json(); }).then(d => new Jurus(d)).catch(e => { get = null; throw e; });
export class Jurus {
  constructor(d) { this.k = {}; this.n = {}; this.dari = {}; this.tambah(d); }
  // n: every blow in them by name (dor1.0 is the first of dor1). hit: when it lands, tarik: when he is furthest back for it, ancang: where he waits if he winds up for all to see, lepas: how long after it he may go on to something else, akhir: when he is through with it.
  // j: with which joint, dx to the right and jauh ahead of where he then stands, y above the ground; v: which way it is going
  tambah(d) {
    for (const n in d.k) {
      const c = d.k[n], k = this.k[n] = { nama: n, n: c.n, T: c.t, A: new Int16Array(bytes(c.d).buffer), ev: c.ev || null }, e = c.ev; if (!e) continue; const L = e.N || (e.hit !== undefined ? [{ t: e.hit, c: e.hit * .42, l: .3, j: e.j, x: e.dx, y: e.y, z: -e.jauh, kd: e.kd, b: 1, v: [0, 0, -4], utuh: 1 }] : null); if (!L) continue;
      k.N = L.map((q, i) => { const s = Math.hypot(...q.v), kanan = q.j === 17 || q.j === 21 || q.j === 19, kaki = q.j === 13 || q.j === 21 || q.j === 19, x = L[i + 1]; return this.n[e.N ? `${n}.${i}` : n] = { id: e.N ? `${n}.${i}` : n, c: n, i, hit: q.t, tarik: q.c, ancang: q.a ?? q.c, lepas: q.l, akhir: x ? Math.max(q.t + q.l, x.c - .02) : c.t, H: q.H || null, hitA: q.H ? q.H[q.H.length - 1].t : q.t, usai: q.u ?? q.t + q.l, g0: q.g0 || null, ud: q.ud || 0, ku: q.ku || 0, mulai: i ? L[i - 1].t + .06 : 0, j: q.j, dx: q.x, y: q.y, jauh: -q.z, kd: q.kd, b: q.b, s: q.s || 0, g: q.g, d: q.d, v: q.v, kaki: kaki && !q.s, kanan, utuh: q.utuh || 0,
        sisi: s > 2.2 && Math.abs(q.v[0]) > .35 * s ? -Math.sign(q.v[0]) * Math.min(1, Math.abs(q.v[0]) / s * 1.2) : kanan ? .25 : -.25, atas: q.y > 1.27 ? 1 : q.y > 1.13 ? .7 : q.y > .98 ? .35 : 0, naik: s > 2 ? q.v[1] / s : 0 }; }); for (const q of k.N) if (q.utuh) { const o = this.jalan(k, q.hit, {}); q.dx -= o.x; q.jauh += o.z; }
    }
    if (d.tabel) for (const n in d.tabel) { const r = d.tabel[n]; this.dari[n] = d.nama.map((q, i) => ({ n: this.n[q], b: r[i * 3], t: r[i * 3 + 1], m: r[i * 3 + 2] })).filter(e => e.b < 9 && e.n); } return this;
  }
  // The table for moves that came without one: from each of these blows (and stances) into the beginning of each other one, by how far the joints have to go for it, the big ones counting most
  jalin(L, kuda = []) {
    const N = L.flatMap(k => this.k[k]?.N || []), BB = [3, 2, 2, 2, .4, .4, 1, 2.2, 1.6, .5, 2, 1.6, .6, .2, 1, 2.2, 1.6, .5, 2, 1.6, .6, .2], sikap = (c, t) => { const u = Math.max(0, Math.min(c.n - 1, Math.round(t / c.T * (c.n - 1)))), o = u * W, A = c.A, q = []; for (let j = 0; j < NJ; j++) { const k = o + 5 + j * 4, l = Math.hypot(A[k], A[k + 1], A[k + 2], A[k + 3]) || 1; q.push([A[k] / l, A[k + 1] / l, A[k + 2] / l, A[k + 3] / l]); } return { q, h: A[o + 1] / 12000 }; }, beda = (a, b) => { let s = 0; for (let j = 0; j < NJ; j++) { const p = a.q[j], q = b.q[j]; s += BB[j] * 2 * Math.acos(Math.min(1, Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]))); } return s / 26 + Math.abs(a.h - b.h) * 1.2; };
    const dari = (id, a, me) => { this.dari[id] = N.filter(n => n !== me).map(n => { const c = this.k[n.c]; let b = 9, t = n.hit - .3; for (let u = Math.max(n.mulai, n.hit - .50); u <= n.hit - .20; u += .03) { const k = beda(a, sikap(c, u)) + .12 * Math.abs(n.hit - u - .32); if (k < b) { b = k; t = u; } } return { n, b, t, m: 0 }; }); }; for (const n of N) dari(n.id, sikap(this.k[n.c], Math.min(this.k[n.c].T, n.hit + n.lepas)), n); for (const k of kuda) if (this.k[k]) dari(k, sikap(this.k[k], 0)); return this;
  }
  // how far he has come by then: x to the right, z backwards
  jalan(c, t, o) { const u = Math.max(0, Math.min(c.n - 1.001, t / c.T * (c.n - 1))), i = Math.floor(u), w = u - i, A = c.A, p = i * W, q = p + W; o.x = (A[p + 3] * (1 - w) + A[q + 3] * w) / 6000; o.z = (A[p + 4] * (1 - w) + A[q + 4] * w) / 6000; return o; }
  // only joint j of it, as it is turned then
  sendi(c, t, j, q, m) { const u = Math.max(0, Math.min(c.n - 1.001, t / c.T * (c.n - 1))), i = Math.floor(u), w = u - i, A = c.A, k = m ? CERMIN[j] : j, p = i * W + 5 + k * 4, r = p + W; a.set(A[p], A[p + 1], A[p + 2], A[p + 3]); b.set(A[r], A[r + 1], A[r + 2], A[r + 3]); if (a.dot(b) < 0) b.set(-b.x, -b.y, -b.z, -b.w); q.set(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.z + (b.z - a.z) * w, a.w + (b.w - a.w) * w).normalize(); if (m) q.set(q.x, -q.y, -q.z, q.w); return q; }
  // which way what he holds in both hands points t seconds in, if that came along with it. hd: which way he faces
  batang(c, t, o, hd, m) { const L = c.ev?.br; if (!L) return null; const n = L.length / 2, u = Math.max(0, Math.min(n - 1.001, t / c.T * (n - 1))), i = Math.floor(u), w = u - i, k = Math.PI / 180, y = (L[i * 2] * (1 - w) + L[i * 2 + 2] * w) * k * (m ? -1 : 1) + hd, p = (L[i * 2 + 1] * (1 - w) + L[i * 2 + 3] * w) * k; return o.set(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); }
  // how it stands t seconds in: into the stance S. o gets how far it has come by then. m: the same in a mirror, left for right
  ke(c, t, S, o, m) {
    const u = Math.max(0, Math.min(c.n - 1.001, t / c.T * (c.n - 1))), i = Math.floor(u), w = u - i, A = c.A, p = i * W, q = p + W; S.p.set((A[p] * (1 - w) + A[q] * w) / 12000, (A[p + 1] * (1 - w) + A[q + 1] * w) / 12000, (A[p + 2] * (1 - w) + A[q + 2] * w) / 12000); if (o) { o.x = (A[p + 3] * (1 - w) + A[q + 3] * w) / 6000; o.z = (A[p + 4] * (1 - w) + A[q + 4] * w) / 6000; }
    for (let j = 0, k = 5; j < NJ; j++, k += 4) { a.set(A[p + k], A[p + k + 1], A[p + k + 2], A[p + k + 3]); b.set(A[q + k], A[q + k + 1], A[q + k + 2], A[q + k + 3]); if (a.dot(b) < 0) b.set(-b.x, -b.y, -b.z, -b.w); S.q[j].set(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w, a.z + (b.z - a.z) * w, a.w + (b.w - a.w) * w).normalize(); }
    if (m) { S.p.x = -S.p.x; if (o) o.x = -o.x; const Q = S.q; for (let j = 0; j < NJ; j++) { const k = CERMIN[j]; if (k < j) continue; const u = Q[j], v = Q[k]; if (k === j) u.set(u.x, -u.y, -u.z, u.w); else { a.copy(u); u.set(v.x, -v.y, -v.z, v.w); v.set(a.x, -a.y, -a.z, a.w); } } } return S;
  }
}
