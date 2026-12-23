// Curves and crossings shared by the highway and the city: directed lines, joined routes, turning arcs, junction slabs.
import { T, V3, clamp, lerp, smooth } from './gfx.js';

export const DS = 2;
export const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export function dense(p) { // Catmull-Rom through traced points, then even two-metre steps
  const q = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < 10; k++) { const t = k / 10, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); q.push([f(0), f(1)]); } } q.push(p[p.length - 1]); return even(q);
}
export function even(q) { let L = 0; const c = [0]; for (let i = 1; i < q.length; i++) c.push(L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const n = Math.max(2, Math.round(L / DS)), o = []; let j = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < c.length - 2 && c[j + 1] < s) j++; const t = (s - c[j]) / Math.max(1e-6, c[j + 1] - c[j]); o.push([lerp(q[j][0], q[j + 1][0], t), lerp(q[j][1], q[j + 1][1], t)]); } return o; }

const _o = {};
// a directed reference line: the middle of the carriageway you ride on. h: its height
export class Line {
  constructor(p, look, h = 0) {
    this.x = p.map(a => a[0]); this.z = p.map(a => a[1]); this.h = typeof h === 'number' ? h : 0; this.y = typeof h === 'number' ? null : h; const n = p.length, m = n - 1; this.th = p.map((a, i) => { const b = p[Math.max(0, i - 1)], c = p[Math.min(m, i + 1)]; return Math.atan2(c[0] - b[0], -(c[1] - b[1])); }); for (let i = 1; i < n; i++) this.th[i] = this.th[i - 1] + wrap(this.th[i] - this.th[i - 1]);
    const k = this.th.map((_, i) => (this.th[Math.min(m, i + 2)] - this.th[Math.max(0, i - 2)]) / ((Math.min(m, i + 2) - Math.max(0, i - 2)) * DS)); this.k = k.map((_, i) => { let s = 0, w = 0; for (let j = -4; j <= 4; j++) if (k[i + j] !== undefined) { s += k[i + j]; w++; } return s / w; }); this.len = this.s = m * DS; this._look = look;
  }
  at(s, o = {}) { const f = clamp(s / DS, 0, this.x.length - 1.001), i = f | 0, t = f - i, e = s < 0 ? s : s > this.len ? s - this.len : 0; o.th = lerp(this.th[i], this.th[i + 1], t); o.x = lerp(this.x[i], this.x[i + 1], t) + Math.sin(o.th) * e; o.z = lerp(this.z[i], this.z[i + 1], t) - Math.cos(o.th) * e; if (this.y) { o.y = lerp(this.y[i], this.y[i + 1], t); o.g = (this.y[i + 1] - this.y[i]) / DS; } else { o.y = this.h; o.g = 0; } o.k = lerp(this.k[i], this.k[i + 1], t); return o; }
  // distance along the line nearest to a point, and how far off to its right that point lies
  near(x, z, o = {}) { const n = this.x.length; let b = 1e12, j = 0; const d2 = i => (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; for (let i = 0; i < n; i += 8) { const d = d2(i); if (d < b) { b = d; j = i; } } for (let i = Math.max(0, j - 8); i <= Math.min(n - 1, j + 8); i++) { const d = d2(i); if (d < b) { b = d; j = i; } } const t = this.th[j], dx = x - this.x[j], dz = z - this.z[j]; o.s = clamp(j * DS + dx * Math.sin(t) - dz * Math.cos(t), 0, this.len); o.d = dx * Math.cos(t) + dz * Math.sin(t); return o; }
  pos(s, d, h, v) { const o = this.at(s, _o); v.x = o.x + Math.cos(o.th) * d; v.y = o.y + h; v.z = o.z + Math.sin(o.th) * d; return v; }
  look(s, o = {}) { return Object.assign(o, this._look); }
}
// the way ahead: carriageways joined end to end by turns, extended as choices are made
export class Route {
  constructor() { this.x = []; this.z = []; this.y = []; this.th = []; this.k = []; this.seg = []; this.s = 0; }
  push(line, a, b, look, edge, dir, to) { const n = Math.max(1, Math.round((b - a) / DS)), s0 = this.s, o = {}; for (let i = this.x.length ? 1 : 0; i <= n; i++) { line.at(a + i * DS, o); const p = this.th.length ? this.th[this.th.length - 1] : o.th; this.x.push(o.x); this.z.push(o.z); this.y.push(o.y); this.th.push(p + wrap(o.th - p)); this.k.push(o.k); } this.s = (this.x.length - 1) * DS; const g = { s0, s1: this.s, look, edge, dir, e0: a, to, line }; this.seg.push(g); return g; }
  cut(s) { const n = Math.round(s / DS) + 1; for (const k of ['x', 'z', 'y', 'th', 'k']) this[k].length = n; this.s = (n - 1) * DS; }
  clone() { const r = new Route(); for (const k of ['x', 'z', 'y', 'th', 'k']) r[k] = this[k].slice(); r.seg = this.seg.map(g => ({ ...g })); r.s = this.s; return r; }
  segAt(s) { for (let i = this.seg.length - 1; i > 0; i--) if (s >= this.seg[i].s0) return this.seg[i]; return this.seg[0]; }
  // widths ease from one road to the next across a turn
  look(s, o = {}) { const g = this.segAt(s); Object.assign(o, g.look); o.free = g.look.free || 0; o.bl = g.look.bl; o.br = g.look.br; if (g.rail) { const f = clamp((s - g.s0) / DS, 0, g.rail.length / 2 - 1.001), i = f | 0, t = f - i; o.bl = lerp(g.rail[i * 2], g.rail[i * 2 + 2], t); o.br = lerp(g.rail[i * 2 + 1], g.rail[i * 2 + 3], t); } if (g.to) { const t = smooth(g.s0, g.s1, s); o.hw = lerp(g.look.hw, g.to.hw, t); o.med = lerp(g.look.med, g.to.med, t); } return o; }
  at(s, o = {}) { const f = s / DS, n = this.x.length, i = clamp(Math.floor(f), 0, n - 2), t = clamp(f - i, 0, 1), e = s < 0 ? s : s > this.s ? s - this.s : 0; o.th = lerp(this.th[i], this.th[i + 1], t); o.x = lerp(this.x[i], this.x[i + 1], t) + Math.sin(o.th) * e; o.z = lerp(this.z[i], this.z[i + 1], t) - Math.cos(o.th) * e; o.y = lerp(this.y[i], this.y[i + 1], t); o.g = (this.y[i + 1] - this.y[i]) / DS; o.k = lerp(this.k[i], this.k[i + 1], t); return o; }
}
Route.prototype.pos = Line.prototype.pos;
// a turning arc from pose a to pose b
export function turnLine(a, b, look, h = 0, bow = 0) { const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz), dt = Math.abs(wrap(b.th - a.th)), r = bow ? dist * bow : dt > 2.6 ? dist * .74 + 2 : dist * (.36 + .06 * smooth(.9, 1.7, dt)), P = [[a.x, a.z], [a.x + Math.sin(a.th) * r, a.z - Math.cos(a.th) * r], [b.x - Math.sin(b.th) * r, b.z + Math.cos(b.th) * r], [b.x, b.z]], q = []; for (let i = 0; i <= 48; i++) { const t = i / 48, u = 1 - t; q.push([0, 1].map(k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k])); } return new Line(even(q), look, h); }

// asphalt where roads meet. ends: { x, z, th (outwards), w: half width }. One end alone becomes a turning bulb.
// o: { kerb, hard, dry, lamp, grass, fresh, x0, z0, h, bulb }
export function padGeometry(ends, c, o = {}) {
  const E = ends.map(e => ({ ...e, th: wrap(e.th), u: [Math.sin(e.th), -Math.cos(e.th)], r: [Math.cos(e.th), Math.sin(e.th)] })).sort((a, b) => a.th - b.th), P = [], K = [];
  if (E.length === 1) { const a = E[0], R = o.bulb || a.w + 6, A = [a.x + a.r[0] * a.w, a.z + a.r[1] * a.w], B = [a.x - a.r[0] * a.w, a.z - a.r[1] * a.w], f = [], D = Math.sqrt(Math.max(0, R * R - a.w * a.w)), cx = a.x - a.u[0] * D, cz = a.z - a.u[1] * D; f.push(A); for (let i = 0; i <= 26; i++) { const t0 = Math.asin(clamp(a.w / R, -1, 1)), t = t0 + (2 * Math.PI - 2 * t0) * i / 26, q = Math.sin(t), w = Math.cos(t); f.push([cx + a.r[0] * R * q + a.u[0] * R * w, cz + a.r[1] * R * q + a.u[1] * R * w]); } f.push(B); P.push([B[0] + a.u[0] * .6, B[1] + a.u[1] * .6], [A[0] + a.u[0] * .6, A[1] + a.u[1] * .6], ...f); K.push(f); c = { x: cx, z: cz }; }
  else E.forEach((a, i) => { const b = E[(i + 1) % E.length], A = [a.x + a.r[0] * a.w, a.z + a.r[1] * a.w], A0 = [a.x - a.r[0] * a.w, a.z - a.r[1] * a.w], B = [b.x - b.r[0] * b.w, b.z - b.r[1] * b.w]; P.push([A0[0] + a.u[0] * .6, A0[1] + a.u[1] * .6], [A[0] + a.u[0] * .6, A[1] + a.u[1] * .6]);
    const det = a.u[0] * b.u[1] - a.u[1] * b.u[0]; let C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (Math.abs(det) > .25) { const t = ((B[0] - A[0]) * b.u[1] - (B[1] - A[1]) * b.u[0]) / det, q = [A[0] + a.u[0] * t, A[1] + a.u[1] * t]; if (t < 0 && Math.hypot(q[0] - c.x, q[1] - c.z) < Math.hypot(a.x - c.x, a.z - c.z) * 1.9) C = q; }
    const f = bow(A, C, B); P.push(...f); K.push(f); });
  return slab(P, K, c, o);
}
export const bow = (A, C, B, n = 12) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, q = 1 - t; return [q * q * A[0] + 2 * q * t * C[0] + t * t * B[0], q * q * A[1] + 2 * q * t * C[1] + t * t * B[1]]; });
// P: outline of the asphalt, K: the kerbs along it, each with a footpath behind. c: somewhere on the asphalt
export function slab(P, K, c, o = {}) {
  const x0 = o.x0 || 0, z0 = o.z0 || 0, h0 = o.h || 0, pos = [], nor = [], aS = [], aB = [], aD = [], aE = [], aG = [], ix = [], hard = o.hard ?? 2, dry = o.dry ?? .22; const v = (x, y, z, s, d, zone) => { pos.push(x - x0, y + h0, z - z0); nor.push(0, 1, 0); aS.push(s, d, zone); aB.push(o.grass ?? 1, 0, 0, 0); aD.push(1, 0, 0, 0); aE.push(1, 0, o.fresh ?? .55, 0); aG.push(hard, dry, o.lamp || 0, 5.6); return pos.length / 3 - 1; };
  const up = (a, b, c) => { const p = i => [pos[i * 3], pos[i * 3 + 2]], [A, B, C] = [p(a), p(b), p(c)]; (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? ix.push(a, c, b) : ix.push(a, b, c); };
  for (const p of P) v(p[0], -.028, p[1], p[1], p[0], .25); for (const t of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), [])) up(...t);
  const O = o.kerb === false ? [[0, -.028, 0], [.35, -.055, .35], [2.6, -.075, 2.6], [5.25, -.10, 5.25], [10, -.20, 10]] : [[0, -.03, 0], [.05, .13, .05], [2.6, .13, 2.6], [5.25, .13, 5.25], [10, .16, 10]];
  // where two kerbs run close to each other the footpath between them reaches no further than half way: beyond that it would lie over the other one
  const room = (f, N) => { const n = f.length, run = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [2, 4, 6, 8, 11, 14].map(k => [a[0] + (a[0] - b[0]) / l * k, a[1] + (a[1] - b[1]) / l * k]); }, all = [...f, ...run(f[0], f[1]), ...run(f[n - 1], f[n - 2])]; return f.map((p, i) => all.reduce((w, q) => { const x = q[0] - p[0], z = q[1] - p[1], k = x * N[i][0] + z * N[i][1]; return k > .02 ? Math.min(w, (x * x + z * z) / (2 * k) * 1.03) : w; }, 99)); };
  for (const f of K) { let pr = null, s = 0; const N = f.map((p, i) => { const a = f[Math.max(0, i - 1)], b = f[Math.min(f.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...t) || 1, nx = [t[1] / l, -t[0] / l]; return (p[0] + nx[0] - c.x) ** 2 + (p[1] + nx[1] - c.z) ** 2 < (p[0] - c.x) ** 2 + (p[1] - c.z) ** 2 ? [-nx[0], -nx[1]] : nx; }), most = room(f, N); f.forEach((p, i) => { const nx = N[i]; if (i) s += Math.hypot(p[0] - f[i - 1][0], p[1] - f[i - 1][1]); const row = O.map(([q, h, d]) => { const w = Math.min(q, most[i]); return v(p[0] + nx[0] * w, h, p[1] + nx[1] * w, s, w < q ? w : d, 2); }); if (pr) for (let k = 0; k < O.length - 1; k++) { up(pr[k], pr[k + 1], row[k + 1]); up(pr[k], row[k + 1], row[k]); } pr = row; }); }
  const g = new T.BufferGeometry(), F = (k, a, w) => g.setAttribute(k, new T.Float32BufferAttribute(a, w)); F('position', pos, 3); F('normal', nor, 3); F('aS', aS, 3); F('aB', aB, 4); F('aD', aD, 4); F('aE', aE, 4); F('aG', aG, 4); g.setIndex(ix); g.userData.kerbs = K; return g;
}
// the road is three centimetres higher in its middle than at the kerbs; paint has to follow that. hw: half the width
export const crown = (d, hw) => -.03 * Math.min(1, Math.abs(d) / hw);
// a flat bar across the road from a to b (metres right of the middle), len long, lift above the asphalt
export function band(q, a, b, len, hw, lift = .012) { const n = Math.max(1, Math.ceil((b - a) / 1.8)), id = []; for (let i = 0; i <= n; i++) { const d = a + (b - a) * i / n, y = crown(d, hw) + lift; id.push(q.vert(d, y, len / 2, 0, 1, 0, d, 0), q.vert(d, y, -len / 2, 0, 1, 0, d, len)); } for (let i = 0; i < n; i++) q.face(id[i * 2], id[i * 2 + 2], id[i * 2 + 3], id[i * 2 + 1]); return q; }
// zebra bars and a stop line across an approach whose middle is at pose p (heading towards the junction). w: half width, two: also carries oncoming traffic
export function zebra(q, p, w, two, stop, mat, x0 = 0, z0 = 0, h = 0) { q.at(p.x - x0, h, p.z - z0, [0, -p.th, 0], r => { r.use(mat); for (let d = -w + .7; d < w - .4; d += 1.05) band(r, d - .26, d + .26, 3, w); if (stop) r.at(0, 0, 2.8, t => band(t, -w + .5, two ? -.5 : w - .5, .40, w)); }); }
// arrows painted in a lane, long and thin so that they read from the saddle. kind: S straight on, L left, R right, l and r the side arm of a double one
const ARR = { S: [[-.08, 0], [.08, 0], [.08, 3.3], [.42, 3.3], [0, 5], [-.42, 3.3], [-.08, 3.3]], L: [[-.02, 0], [.16, 0], [.16, 2.95], [-.42, 3.55], [-.42, 4.3], [-1.05, 3.1], [-.42, 1.9], [-.42, 2.75], [-.02, 2.35]], l: [[-.08, 1.05], [-.08, 1.65], [-.5, 2.1], [-.5, 2.85], [-1.08, 1.75], [-.5, .65], [-.5, 1.45]] };
for (const [a, b] of ['RL', 'rl']) ARR[a] = ARR[b].map(p => [-p[0], p[1]]);
export function arrow(q, p, d, hw, kind, mat) { q.at(p.x, 0, p.z, [0, -p.th, 0], r => r.at(d, crown(Math.max(0, Math.abs(d) - .5), hw) + .010, 0, t => { t.use(mat); for (const k of kind) { const o = ARR[k], id = o.map(v => t.vert(v[0], 0, -v[1], 0, 1, 0, v[0], v[1])); for (const [a, b, c] of T.ShapeUtils.triangulateShape(o.map(v => new T.Vector2(v[0], v[1])), [])) (o[b][0] - o[a][0]) * (o[c][1] - o[a][1]) - (o[b][1] - o[a][1]) * (o[c][0] - o[a][0]) > 0 ? t.tri(id[a], id[b], id[c]) : t.tri(id[a], id[c], id[b]); } })); }
void V3;
