// What a pair of feet needs to know about the town: how high the ground is, what is in the way, and how far off that is. Taken from the very meshes that are drawn,
// a window of forty-eight metres that follows whoever walks, worked out a little at a time.
import { T, clamp } from './gfx.js';
import { outlines } from './blocks.js';

const C = .2, N = 240, HALF = N * C / 2, G = 1.0, M = N * C / G, FAR = 1e3, UP = new T.Vector3(0, 1, 0);
// trunks, by the thickness of what one bumps into. Everything else that grows can be pushed through
const TRUNK = { trembesi: .44, rumpun: .72, kiara: .40, jangkung: .24, mahoni: .22, cemara: .20, ketapang: .22, broad: .22, mango: .24, pinus: .20, palem: .24, kipas: .26, kelapa: .24, glodokan: .22, pisang: .28, kamboja: .22, kurma: .30, bambu: .55, tekoma: .30 }, HEDGE = { pangkas: [2, .30], soka: [2, .30], kana: [2, .4] }, LIVING = { pagarHidup: [2, .34] };
const DEKOR = /^(panji|papanGantung|sorotG|polisiTidur|lantaiOjol|kerucutK?|palangG|rumput|ilalang|semak|kembang|lili|paris)$/, TIPIS = /^(spanduk|umbul|rambu|tiangB|papanTamu|lampu)/;

export class Tapak {
  constructor(city) {
    this.c = city; this.x = this.z = 1e9; this.cut = new Map(); this.S = new Uint8Array(N * N); this.D = new Float32Array(N * N); this.S2 = new Uint8Array(N * N); this.D2 = new Float32Array(N * N); this.H = new Float32Array(N * N); this.H2 = new Float32Array(N * N); this.atas = 0; this.job = null;
    this.blok = outlines(city.data).map(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { p: b.p, x0, x1, z0, z1 }; });
  }
  // a model seen from above: where walls stand at the height of knee, hip and chest, where something hangs at head height, and which slabs one may step on
  model(t) {
    let m = this.cut.get(t); if (m) return m; const b = this.c.sets_[t]; if (!b) return null; const g = b.near.g, P = g.attributes.position.array, I = g.index.array, rendah = new Set(), body = new Set(), tall = new Set(), head = new Set(), tinggi = new Set(), lantai = []; let r = 0; const st = .12, put = (set, x, z) => set.add(Math.round(x / st) * 65536 + Math.round(z / st) + 32768);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, d = I[i + 1] * 3, e = I[i + 2] * 3, ya = P[a + 1], yb = P[d + 1], yc = P[e + 1], lo = Math.min(ya, yb, yc), hi = Math.max(ya, yb, yc); if (hi < .60 && hi > -.05) { const ux = P[d] - P[a], uy = yb - ya, uz = P[d + 2] - P[a + 2], vx = P[e] - P[a], vy = yc - ya, vz = P[e + 2] - P[a + 2], ny = uz * vx - ux * vz, l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx); if (l > .02 && ny > .75 * l) lantai.push(P[a], ya, P[a + 2], P[d], yb, P[d + 2], P[e], yc, P[e + 2]); }
      for (const [h, set] of [[.46, rendah], [1.0, body], [1.35, tall], [2.0, head], [2.7, tinggi]]) { if (lo > h || hi < h) continue; const q = []; for (const [p, u] of [[a, d], [d, e], [e, a]]) { const y0 = P[p + 1], y1 = P[u + 1]; if ((y0 <= h) === (y1 <= h)) continue; const k = (h - y0) / (y1 - y0); q.push(P[p] + (P[u] - P[p]) * k, P[p + 2] + (P[u + 2] - P[p + 2]) * k); } if (q.length < 4) continue; const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.ceil(L / st); for (let j = 0; j <= n; j++) put(set, q[0] + (q[2] - q[0]) * j / (n || 1), q[1] + (q[3] - q[1]) * j / (n || 1)); }
    }
    const out = set => { const o = new Float32Array(set.size * 2); let i = 0; for (const k of set) { const X = Math.floor(k / 65536), Z = k - X * 65536 - 32768; o[i++] = X * st; o[i++] = Z * st; r = Math.max(r, Math.hypot(X * st, Z * st)); } return o; }; m = { rendah: out(rendah), body: out(body), tall: out(tall), head: out(head), tinggi: out(tinggi), lantai: new Float32Array(lantai) }; for (let i = 0; i < lantai.length; i += 3) r = Math.max(r, Math.hypot(lantai[i], lantai[i + 2])); m.r = r; this.cut.set(t, m); return m;
  }
  // every item near a spot
  *near(x, z, R) { for (const t of this.c.tiles.values()) if (Math.abs(t.p.x - x) < R + 80 && Math.abs(t.p.z - z) < R + 80) yield* t.it; for (const L of this.c.about(x, z, R + 30)) yield* L; }

  // ---- the window. Everything lands in a second set of tables, which take over when they are done
  *lay(x, z) {
    const x0 = x - HALF, z0 = z - HALF, S = this.S2, D = this.D2, E = this.H2, tri = [], cell = Array.from({ length: M * M }, () => null); S.fill(0); const mark = (X, Z, v) => { const i = Math.floor((X - x0) / C), j = Math.floor((Z - z0) / C); if (i >= 0 && j >= 0 && i < N && j < N) S[j * N + i] |= v; }, disc = (X, Z, r, v) => { const n = Math.ceil(r / C); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) * C <= r + .05) mark(X + i * C, Z + j * C, v); };
    const slab = (ax, ay, az, bx, by, bz, cx, cy, cz) => { const u0 = Math.min(ax, bx, cx), u1 = Math.max(ax, bx, cx), v0 = Math.min(az, bz, cz), v1 = Math.max(az, bz, cz); if (u1 < x0 || v1 < z0 || u0 > x0 + 2 * HALF || v0 > z0 + 2 * HALF) return; const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(den) < 1e-7) return; const n = tri.length; tri.push(cx, cz, (bz - cz) / den, (cx - bx) / den, (cz - az) / den, (ax - cx) / den, ay, by, cy); for (let j = clamp(Math.floor((v0 - z0) / G), 0, M - 1), J = clamp(Math.floor((v1 - z0) / G), 0, M - 1); j <= J; j++) for (let i = clamp(Math.floor((u0 - x0) / G), 0, M - 1), I = clamp(Math.floor((u1 - x0) / G), 0, M - 1); i <= I; i++) (cell[j * M + i] ??= []).push(n); };
    // the ground itself
    for (const m of this.c.group.children) {
      if (m.material !== this.c.kit.groundMat || m === this.c.sheetMesh) continue; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, e = m.matrixWorld.elements, ox = e[12], oy = e[13], oz = e[14]; if (Math.abs(s.center.x + ox - x) > s.radius + HALF || Math.abs(s.center.z + oz - z) > s.radius + HALF) continue;
      const P = g.attributes.position.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; slab(P[a] + ox, P[a + 1] + oy, P[a + 2] + oz, P[b] + ox, P[b + 1] + oy, P[b + 2] + oz, P[c] + ox, P[c + 1] + oy, P[c + 2] + oz); if (i % 1200 === 0) yield; }
    } yield;
    // what stands on it
    let k = 0; for (const e of this.near(x, z, HALF)) {
      const dx = Math.abs(e.x - x), dz = Math.abs(e.z - z); if (dx > HALF + 60 || dz > HALF + 60 || DEKOR.test(e.t)) continue; if (++k % 24 === 0) yield; const b = this.c.sets_[e.t]; if (!b) continue; const cs = Math.cos(e.r), sn = Math.sin(e.r), wx = (X, Z) => e.x + cs * X * e.sx + sn * Z * e.sz, wz = (X, Z) => e.z - sn * X * e.sx + cs * Z * e.sz;
      if (b.plant) { if (dx > HALF + 3 || dz > HALF + 3) continue; const r = TRUNK[e.t], h = HEDGE[e.t] || LIVING[e.t]; if (r) disc(e.x, e.z, r * e.sx, 19); else if (h) { const v = HEDGE[e.t] ? 4 : 3, a = h[0], w = h[1]; for (let u = -a; u <= a; u += C / e.sx * .8) for (let q = -w; q <= w + .01; q += .15) mark(wx(u, q), wz(u, q), v); } continue; }
      const m = this.model(e.t); if (!m) continue; const R = m.r * Math.max(e.sx, e.sz); if (dx > HALF + R || dz > HALF + R) continue; const H = m.head, L = m.lantai; for (const [B, v] of [[m.rendah, 1], [m.body, 17], [m.tall, 25], [m.tinggi, 32]]) for (let i = 0; i < B.length; i += 2) mark(wx(B[i], B[i + 1]), wz(B[i], B[i + 1]), v); if (!TIPIS.test(e.t)) for (let i = 0; i < H.length; i += 2) mark(wx(H[i], H[i + 1]), wz(H[i], H[i + 1]), 2); const y = i => e.y + L[i] * e.sy; for (let i = 0; i < L.length; i += 9) slab(wx(L[i], L[i + 2]), y(i + 1), wz(L[i], L[i + 2]), wx(L[i + 3], L[i + 5]), y(i + 4), wz(L[i + 3], L[i + 5]), wx(L[i + 6], L[i + 8]), y(i + 7), wz(L[i + 6], L[i + 8]));
    } yield;
    for (const b of this.blok) { if (b.x1 < x0 || b.z1 < z0 || b.x0 > x0 + 2 * HALF || b.z0 > z0 + 2 * HALF) continue; const P = b.p; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(bx - ax, bz - az) / .15); for (let j = 0; j <= n; j++) mark(ax + (bx - ax) * j / (n || 1), az + (bz - az) * j / (n || 1), 59); } } yield;
    // water, and the open ramps of the tunnel
    for (let j = 0; j < N; j += 6) { for (let i = 0; i < N; i += 6) { const X = x0 + (i + 3) * C, Z = z0 + (j + 3) * C; if (this.c.land(X, Z) & 2 || this.c.rampAt(X, Z) < -.4) for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) S[(j + b) * N + i + a] |= 17; } if (j % 48 === 0) yield; }
    // how far it is to the nearest of all that
    const a = C, d = C * Math.SQRT2; for (const [D, F] of [[E, 16], [this.D2, 1]]) { /* first from what is higher than a man in the air gets his feet, then from everything */ for (let i = 0; i < N * N; i++) D[i] = S[i] & F ? 0 : 9; for (let j = 1; j < N; j++) { for (let i = 1; i < N - 1; i++) { const q = j * N + i; D[q] = Math.min(D[q], D[q - 1] + a, D[q - N] + a, D[q - N - 1] + d, D[q - N + 1] + d); } if (j % 40 === 0) yield; } for (let j = N - 2; j >= 0; j--) { for (let i = N - 2; i > 0; i--) { const q = j * N + i; D[q] = Math.min(D[q], D[q + 1] + a, D[q + N] + a, D[q + N + 1] + d, D[q + N - 1] + d); } if (j % 40 === 0) yield; } }
    this.S2 = this.S; this.D2 = this.D; this.H2 = this.H; this.S = S; this.D = D; this.H = E; this.tri = tri; this.cell = cell; this.x = x; this.z = z; this.x0 = x0; this.z0 = z0; this.no = (this.no || 0) + 1;
  }
  // keeps the window round him
  follow(x, z) {
    const off = Math.max(Math.abs(x - this.x), Math.abs(z - this.z)); if (off > HALF - 3) { this.job = null; for (const _ of this.lay(x, z)); return; }
    if (this.stale || !this.job && off > 7) { this.job = this.lay(x, z); this.jx = x; this.jz = z; this.stale = 0; } if (this.job) { const t = performance.now(); while (performance.now() - t < 1.6) if (this.job.next().done) { this.job = null; break; } }
  }
  // the highest thing under his feet
  h(x, z) { const i = Math.floor((x - this.x0) / G), j = Math.floor((z - this.z0) / G), L = i >= 0 && j >= 0 && i < M && j < M ? this.cell[j * M + i] : null; let y = -.07; if (L) for (const n of L) { const t = this.tri, dx = x - t[n], dz = z - t[n + 1], u = dx * t[n + 2] + dz * t[n + 3], v = dx * t[n + 4] + dz * t[n + 5]; if (u < -.0005 || v < -.0005 || u + v > 1.0005) continue; const q = u * t[n + 6] + v * t[n + 7] + (1 - u - v) * t[n + 8]; if (q > y) y = q; } return y; }
  // the same with the edges taken off: a kerb is a short slope to somebody walking
  soft(x, z, r = .15) { return (this.h(x, z) * 2 + this.h(x + r, z) + this.h(x - r, z) + this.h(x, z + r) + this.h(x, z - r)) / 6; }
  // metres to the nearest thing solid, smoothly in between
  d(x, z) { const u = (x - this.x0) / C - .5, v = (z - this.z0) / C - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > N - 2 || j > N - 2) return 9; const a = u - i, b = v - j, q = j * N + i, D = this.atas ? this.H : this.D; return (D[q] * (1 - a) + D[q + 1] * a) * (1 - b) + (D[q + N] * (1 - a) + D[q + N + 1] * a) * b; }
  // and which way is out
  out(x, z, o) { const e = .12, a = this.d(x + e, z) - this.d(x - e, z), b = this.d(x, z + e) - this.d(x, z - e), l = Math.hypot(a, b); o.x = l > 1e-5 ? a / l : 0; o.z = l > 1e-5 ? b / l : 0; return o; }
  flag(x, z) { const i = Math.floor((x - this.x0) / C), j = Math.floor((z - this.z0) / C); return i >= 0 && j >= 0 && i < N && j < N ? this.S[j * N + i] : 0; }
  semak(x, z) { return !!(this.flag(x, z) & 4); }
  // something as high as the eye of whoever follows him
  tinggi(x, z, up = 0) { return !!(this.flag(x, z) & (up ? 32 : 8)); }
  // the window at once, all of it, for somebody who gets down here and now
  sure(x, z) { if (this.job && Math.max(Math.abs(x - this.jx), Math.abs(z - this.jz)) < 9) { for (const _ of this.job); this.job = null; } if (Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) > 9 || this.stale) { for (const _ of this.lay(x, z)); this.job = null; this.stale = 0; } }

  // The way on foot from one spot to another: nearest first, round whatever is in the way. Gives back corner points, or the best he can do towards it. most: how far he is willing to go
  way(ax, az, bx, bz, r = .30, most = 60) {
    const at = (x, z) => { const i = Math.floor((x - this.x0) / (2 * C)), j = Math.floor((z - this.z0) / (2 * C)); return i >= 0 && j >= 0 && i < N / 2 && j < N / 2 ? j * N / 2 + i : -1; }, n = N / 2, px = k => this.x0 + (k % n + .5) * 2 * C, pz = k => this.z0 + (Math.floor(k / n) + .5) * 2 * C, a = at(ax, az); if (a < 0) return null; const cost = new Float32Array(n * n).fill(1e9), from = new Int32Array(n * n).fill(-1), heap = [[0, a]]; cost[a] = 0; let best = a, bh = Math.hypot(ax - bx, az - bz), steps = 0;
    const push = q => { let i = heap.push(q) - 1; while (i > 0) { const p = i - 1 >> 1; if (heap[p][0] <= q[0]) break; heap[i] = heap[p]; i = p; } heap[i] = q; }, pop = () => { const t = heap[0], q = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= q[0]) break; heap[i] = heap[c]; i = c; } heap[i] = q; } return t; };
    while (heap.length && steps++ < 9000) { const [, k] = pop(), x = px(k), z = pz(k), g = cost[k], h = Math.hypot(x - bx, z - bz); if (h < bh - .01) { bh = h; best = k; } if (h < .5 || g > most) { if (h < .5) break; continue; } const i = k % n, j = Math.floor(k / n); for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v || i + u < 0 || j + v < 0 || i + u >= n || j + v >= n) continue; const q = k + v * n + u, X = px(q), Z = pz(q), D = this.d(X, Z); if (D < r) continue; const c = g + Math.hypot(u, v) * 2 * C * (1 + (D < .6 ? .5 : 0) + (this.semak(X, Z) ? 5 : 0)); if (c < cost[q] - 1e-4) { cost[q] = c; from[q] = k; push([c + Math.hypot(X - bx, Z - bz), q]); } } }
    const L = []; for (let k = best; k >= 0; k = from[k]) L.push([px(k), pz(k)]); L.reverse(); return { p: L, left: bh, len: cost[best], x: px(best), z: pz(best) };
  }
}
export { C as SEL, UP };
