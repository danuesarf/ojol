// The car bank on the road: every type as numbers in one picture (place, facing, spot on the sheet, stuff), its drawing in another.
// All types share one list of triangles per fineness, so a whole street of different cars is a single draw.
import * as T from '../vendor/three.min.js';
import { Hull, SHEET, mix, cl } from './hull.js';
import { spec, NAMES } from './carbank.js';
import { sheet } from './carsheet.js';
const { min, max, abs, sqrt, hypot, sin, cos, atan2, PI, sign, round, floor } = Math, srgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

// ---- what things are made of: colour, rough, metal, layer of the detail sheet, lacquered | tint (1 second colour, 2 body colour), kind of light (22 look it up on the sheet), slot of lettering
export const STUFF = [
  ['skin', 0xffffff, .2, 0, 1, 2, 22], ['atas', 0xffffff, .2, 0, 1, 2, 22], ['bawah', 0x141517, .85, 0], ['cat', 0xffffff, .2, 0, 1, 2], ['hitam', 0x1a1b1d, .58, 0], ['kilap', 0x0c0d0f, .10, 0], ['krom', 0xd6d8da, .16, 1], ['cermin', 0x5b666c, .04, 1],
  ['plat', 0xffffff, .6, 0, 0, 0, 0, 2], ['stiker', 0xffffff, .6, 0, 0, 0, 0, 1], ['ban', 0x17171a, .9, 0], ['pelek', 0x9a9da1, .35, .7], ['celah', 0x050506, .8, 0], ['taksi', 0xf3efe2, .4, 0, 0, 0, 23], ['atap', 0xffffff, .2, 0, 1, 1, 22], ['perak', 0x9b9fa3, .42, .55], ['baik', 0x26272a, .9, 0], ['belakang', 0xa3120e, .14, 0, 0, 0, 2],
].map(([k, c, r, m, lac = 0, t = 0, kd = 0, d = 0]) => ({ k, c: srgb(c), r, m, lac, t, kd, d }));
const Q = Object.fromEntries(STUFF.map((s, i) => [s.k, i]));

// fineness: next to you, across the junction, down the road
const FINE = {
  front: { F: 4, C: 4, W: 10, M: 3, K: 3, side: 6, rowsA: [0, .05, .13, .24, .37, .5, .62, .73, .83, .92, .97, 1], rowsB: [0, .06, .28, .56, .82, .93, 1], H: [5, 5], D: [5, 7], Q: [3, 4], hem: 1 },
  far: { F: 2, C: 2, W: 6, M: 2, K: 2, side: 2, rowsA: [0, .16, .5, .78, .93, 1], rowsB: [0, .45, .86, 1], H: [2, 2], D: [2, 3], Q: [2, 2], hem: 1 },
  mini: { F: 1, C: 1, W: 4, M: 0, K: 1, side: 1, rowsA: [0, .5, .9, 1], rowsB: [0, .86, 1], H: [1, 1], D: [1, 1], Q: [1, 1] },
  dot: { F: 1, C: 1, W: 2, M: 0, K: 1, side: 1, rowsA: [0, .7, 1], rowsB: [0, 1], H: [1, 1], D: [1, 1], Q: [1, 1] },
};

class Parts {
  constructor() { this.P = []; this.N = []; this.U = []; this.O = []; this.R = []; this.I = []; }
  v(p, n, u, v, m, ao = 1) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.U.push(u, v); this.O.push(ao); this.R.push(m); return this.P.length / 3 - 1; }
  add(s, mats, roof) { // a skin and its mirror image
    const n = s.P.length / 3; for (const g of [1, -1]) { const b = this.P.length / 3; for (let i = 0; i < n; i++) { this.P.push(s.P[i * 3] * g, s.P[i * 3 + 1], s.P[i * 3 + 2]); this.N.push(s.N[i * 3] * g, s.N[i * 3 + 1], s.N[i * 3 + 2]); this.U.push(s.U[i * 2], s.U[i * 2 + 1]); this.O.push(s.O[i]); this.R.push(mats[s.R[i]]); } for (let i = 0; i < s.I.length; i += 3) g > 0 ? this.I.push(b + s.I[i], b + s.I[i + 1], b + s.I[i + 2]) : this.I.push(b + s.I[i], b + s.I[i + 2], b + s.I[i + 1]); } void roof;
  }
  // box round c, half sizes h, turned by r (x, then y, then z), its top (+y) shrunk to t of its size
  box(c, h, r, m, t = 1, ao = 1) {
    const on = !!c; c ||= [0, .6, 0]; h ||= [0, 0, 0]; const [rx, ry, rz] = r || [0, 0, 0], turn = p => { let [x, y, z] = p; [y, z] = [y * cos(rx) - z * sin(rx), y * sin(rx) + z * cos(rx)]; [x, z] = [x * cos(ry) + z * sin(ry), -x * sin(ry) + z * cos(ry)]; [x, y] = [x * cos(rz) - y * sin(rz), x * sin(rz) + y * cos(rz)]; return [x, y, z]; };
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = s; const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[ax] = s * h[ax]; p[a] = i * h[a]; p[b] = j * h[b]; if (p[1] > 0) { p[0] *= t; p[2] *= t; } const q = turn(p); return this.v(on ? [c[0] + q[0], c[1] + q[1], c[2] + q[2]] : c, turn(n), 0, 0, m, ao); }); s > 0 ? this.I.push(k[0], k[1], k[2], k[0], k[2], k[3]) : this.I.push(k[0], k[2], k[1], k[0], k[3], k[2]); }
  }
  // something round and smooth: a pebble, squarer with a smaller e
  blob(c, r, m, e = .7, nu = 9, nv = 5, lean = 0) {
    const on = !!c; c ||= [0, .6, 0]; const w = (x, p) => sign(x) * abs(x) ** p, b = this.P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i / nu * PI * 2, t = (j / nv - .5) * PI, x = w(cos(t), e) * w(cos(a), e), z = w(cos(t), e) * w(sin(a), e), y = w(sin(t), e), n = [w(cos(t), 2 - e) * w(cos(a), 2 - e) / r[0], w(sin(t), 2 - e) / r[1], w(cos(t), 2 - e) * w(sin(a), 2 - e) / r[2]], l = hypot(...n) || 1; this.v(on ? [c[0] + x * r[0] + y * r[1] * lean, c[1] + y * r[1], c[2] + z * r[2]] : c, n.map(q => q / l), 0, 0, m, .8 + .2 * y); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = b + i * (nv + 1) + j, q = p + nv + 1; this.I.push(p, p + 1, q + 1, p, q + 1, q); }
  }
  // a square bar through a number of points
  tube(L, w, h, m, k) { const b = this.P.length / 3, on = !!L; L ||= Array(k).fill([0, .6, 0]); for (let i = 0; i < k; i++) { const p = L[i], q = L[min(k - 1, i + 1)], o = L[max(0, i - 1)], dz = q[2] - o[2], dy = q[1] - o[1], l = hypot(dy, dz) || 1, uy = dz / l, uz = -dy / l; for (const [i2, j2] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) this.v(on ? [p[0] + i2 * w, p[1] + j2 * h * uy, p[2] + j2 * h * uz] : p, [i2 * .7, j2 * .7 * uy, j2 * .7 * uz], 0, 0, m); } for (let i = 0; i < k - 1; i++) for (let j = 0; j < 4; j++) { const p = b + i * 4 + j, q = b + i * 4 + (j + 1) % 4; this.I.push(p, q, q + 4, p, q + 4, p + 4); } }
  // a thin line lying on the skin. L: [place, facing, across]
  line(L, w, m, k) { const b = this.P.length / 3; for (let i = 0; i < k; i++) { const [p, n, a] = L ? L[i] : [[0, .6, 0], [1, 0, 0], [0, 0, 0]]; for (const s of [-1, 1]) this.v([p[0] + n[0] * .0045 + a[0] * w * s, p[1] + n[1] * .0045 + a[1] * w * s, p[2] + n[2] * .0045 + a[2] * w * s], n, 0, 0, m, .5); } for (let i = 0; i < k - 1; i++) { const p = b + i * 2; this.I.push(p, p + 1, p + 3, p, p + 3, p + 2, p, p + 3, p + 1, p, p + 2, p + 3); } }
  // a picture: middle, half width, half height, facing (0, ny, nz)
  pic(c, w, h, ny, nz, m) { const on = !!c; c ||= [0, .6, 0]; const s = nz < 0 ? -1 : 1, up = [abs(nz), -ny * s]; const k = [[-1, -1, 0, 1], [1, -1, 1, 1], [1, 1, 1, 0], [-1, 1, 0, 0]].map(([i, j, u, v]) => this.v(on ? [c[0] + i * w * s, c[1] + j * h * up[0], c[2] + j * h * up[1]] : c, [0, ny, nz], u, v, m)); this.I.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  wheel(x, y, z, r, w, sg) { const b = this.P.length / 3, n = 7; this.v([x + sg * w, y, z], [sg, 0, 0], 0, 0, Q.pelek, .8); for (const [rr, m] of [[.62, Q.pelek], [.64, Q.ban], [1, Q.ban]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2; this.v([x + sg * w, y + sin(a) * r * rr, z + cos(a) * r * rr], [sg, 0, 0], 0, 0, m, m === Q.pelek ? .45 : .9); } for (let i = 0; i < n; i++) { const a = i / n * PI * 2; this.v([x + sg * w, y + sin(a) * r, z + cos(a) * r], [0, sin(a), cos(a)], 0, 0, Q.ban, .5); } for (let i = 0; i < n; i++) { const a = i / n * PI * 2; this.v([x - sg * w, y + sin(a) * r, z + cos(a) * r], [0, sin(a), cos(a)], 0, 0, Q.ban, .3); }
    const t = (p, q, s) => sg > 0 ? this.I.push(p, s, q) : this.I.push(p, q, s); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t(b, b + 1 + i, b + 1 + j); for (const o of [1 + n, 1 + n * 3]) { t(b + o + i, b + o + n + i, b + o + n + j); t(b + o + i, b + o + n + j, b + o + j); } } }
}

// ---- everything that is bolted on. Always the same pieces in the same order; what a type lacks has no size
function fit(g, H, c, lod) {
  const n = c.n, hw = H.hw, sh = z => H.sh(z), [w0, w1] = H.zw, spot = (z, y) => H.spot(z, y);
  const door = n(c.doors[0]), my = sh(door) + .105, rz = c.black ? Q.hitam : Q.cat;
  if (lod === 'dot') { for (const z of H.zw) for (const s of [1, -1]) { const b = g.P.length / 3, x = s * (hw - .03); for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) g.v([x, j * c.r * 1.9 + .02, z + i * c.r * .92], [s, 0, 0], 0, 0, Q.ban, .7); s > 0 ? g.I.push(b, b + 2, b + 1, b, b + 3, b + 2) : g.I.push(b, b + 1, b + 2, b, b + 2, b + 3); } return; }
  if (lod === 'mini') { for (const z of H.zw) for (const s of [1, -1]) g.wheel(s * (hw - .115), c.r, z, c.r, .10, s); const y = c.py, z = H.face(0, y, 1); g.pic([0, y, z + .02], .215, .068, 0, 1, Q.plat); return; }
  const bz = H.end !== undefined ? H.end - H.bk(1) : H.zr - H.bk(1), roof = z => H.R(0, z), xr = z => H.hs(z) - H.tum(1);
  for (const s of [1, -1]) { // mirrors on the doors
    const m = [s * (hw + .105), my, door - .02]; if (lod === 'front') { g.blob(m, [.112, .078, .062], rz, .62, 9, 5, s * .06); g.box([s * (hw + .02), my - .06, door + .02], [.055, .016, .030], [0, 0, s * .35], Q.hitam); const k = .92; const b = g.P.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.v([m[0] + i * .094 * k, m[1] + j * .060 * k, m[2] + .0615], [0, 0, 1], 0, 0, Q.cermin); g.I.push(b, b + 1, b + 2, b, b + 2, b + 3); } else g.box(m, [.10, .07, .055], null, rz); }
  const sp = c.spoiler; g.box(sp ? [0, roof(bz) - .004 - sp * .06, bz + sp * .5 - .03] : null, [xr(bz) * .80, .014, sp * .5 + .03], [.10, 0, 0], Q.cat, .95);
  // number plates front and rear, and what people stick on the rear window
  { const clear = (y, sg) => { const F = (x, y) => H.face(x, y, sg), k = (F(0, y + .06) - F(0, y - .06)) / .12; let o = 0; for (const x of [0, .11, .215]) for (const e of [-.068, -.03, 0, .03, .068]) o = max(o, sg * (F(x, y + e) - F(0, y) - k * e)); const l = hypot(k, 1); g.pic([0, y, F(0, y) + sg * (o + .007)], .215, .068, -k * sg / l, sg / l, Q.plat); }; clear(c.py, 1); clear(c.fy ?? H.sillF + .27, -1); const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; H.B(5, .22, a); H.B(5, .52, b); const dz = b[2] - a[2], dy = b[1] - a[1], q = hypot(dz, dy); g.pic(c.bed || c.deck ? null : [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .008], .40, .087, -dz / q, dy / q, Q.stiker); }
  if (lod !== 'front') return;
  const lit = c.flush ? .005 : .014; for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const h = c.handles[i]; if (h === undefined) { g.box(null, null, null, 0); continue; } const p = spot(n(h), c.hy); g.box([s * (p[0] + lit * .5), c.hy, n(h)], [lit, .013, .078], null, c.black ? Q.hitam : Q.cat, .9); }
  // shut lines. The back edge of the last door follows the wheel
  const R = H.ar + .045, edge = (z, y) => { if (z < w1 && z > w1 - R - .6 || z >= w1) { const d = y - H.cy; if (d < 0 ? z > w1 - R : hypot(z - w1, d) < R) return w1 - (d < 0 ? R : sqrt(R * R - d * d)); } if (z < w0 + R) { const d = y - H.cy; if (d < 0 || hypot(z - w0, d) < R) return w0 + (d < 0 ? R : sqrt(max(0, R * R - d * d))); } return z; };
  const D = [...c.doors.map(n)]; if (D.length < 3 && c.handles.length > 1) D.push(w1 + .03); const low = H.gc + .085, along = (s, f, k) => Array.from({ length: k }, (_, i) => { const [z, y] = f(i / (k - 1)), p = spot(z, y); return [z, y, p[0], s]; }).map(([z, y, x, s], i, L) => { const a = L[max(0, i - 1)], b = L[min(k - 1, i + 1)], tz = b[0] - a[0], ty = b[1] - a[1], l = hypot(tz, ty) || 1; return [[s * x, y, z], [s, 0, 0], [0, -tz / l, ty / l]]; });
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) { const z = D[i]; if (z === undefined) { g.line(null, 0, 0, 9); continue; } const top = sh(z) - .006; g.line(along(s, t => { const y = mix(top, low, t); return [edge(z + (i === 0 ? -.05 * sin(t * PI) * t : 0), y), y]; }, 9), .0042, Q.celah, 9); } const e0 = edge(D[0], low), e1 = edge(D[min(2, D.length - 1)], low); g.line(along(s, t => [mix(e0, e1, t), low], 4), .0042, Q.celah, 4);
    if (c.slide) { const y = c.hy + .06; g.line(along(s, t => [mix(D[2] ?? D[1], H.zr - .32, t), y], 4), .009, Q.celah, 4); } else g.line(null, 0, 0, 4); }
  // tailgate
  { const y0 = H.sillR + .24, y1 = sh(H.zr) - .02, x = H.cxr + .04; for (const s of [1, -1]) g.line(c.bed || c.deck ? null : Array.from({ length: 4 }, (_, i) => { const y = mix(y1, y0, i / 3); return [[s * x, y, H.face(x, y, 1)], [0, 0, 1], [1, 0, 0]]; }), .0042, Q.celah, 4); g.line(c.bed || c.deck ? null : Array.from({ length: 4 }, (_, i) => { const q = mix(-x, x, i / 3); return [[q, y0, H.face(abs(q), y0, 1)], [0, 0, 1], [0, 1, 0]]; }), .0045, Q.celah, 4); }
  for (const s of [1, -1]) { const a = n(c.L * .40), b = n(c.L * .90); g.tube(c.rails ? Array.from({ length: 6 }, (_, i) => { const z = mix(a, b, i / 5); return [s * (xr(z) - .075), H.R(xr(z) - .075, z) + (i % 5 ? .036 : .002), z]; }) : null, .014, .013, c.rails > 1 ? Q.perak : Q.hitam, 6); const y = H.gc + .075; c.tray ? g.box([s * (hw - .17), .60, H.zr - .035], [.105, .045, .03], null, Q.belakang) : g.box(c.step ? [s * (hw + .005), y, (w0 + w1) / 2] : null, [.065, .018, (w1 - w0) / 2 - H.ar - .04], null, Q.hitam); }
  g.box(c.fin ? [0, roof(bz - .14) + .028, bz - .14] : null, [.022, .034, .075], [-.12, 0, 0], Q.cat, .35);
  { const a = [0, 0, 0, 0], b = [0, 0, 0, 0]; H.B(.02, .02, a); H.B(.02, .22, b); const t = atan2(b[2] - a[2], b[1] - a[1]); for (const x of [-.30, .28]) { H.B(abs(x) / (hw * .8), .03, a); g.box([x, a[1] + .006, a[2] - .012], [.27, .007, .009], [0, 0, .035], Q.hitam); } void t; H.B(4.9, .12, a); H.B(4.9, .30, b); g.box(c.wiper ? [.08, a[1] + .02, a[2] + .014] : null, [.17, .008, .010], [0, 0, .10], Q.hitam); }
  g.box([0, roof(n(c.top[0] - (-c.L / 2)) + .55) + .06, c.top[0] + .55], [.21, .055, .075], null, Q.taksi, .86); // only taxis show it
}

// one type at every fineness
export function build(key) {
  const c = spec(key), H = new Hull(c), out = {}; for (const lod in FINE) { const g = new Parts(); g.add(H.skin(FINE[lod]), [Q.skin, Q.atas, Q.bawah, c.tray ? Q.cat : Q.baik, Q.atap]); fit(g, H, c, lod); out[lod] = g; } return { key, c, H, ...out };
}
// facing, squeezed into one number: an octahedron unfolded, twelve bits each way
const oct = (x, y, z) => { const l = abs(x) + abs(y) + abs(z) || 1; let a = x / l, b = z / l; if (y < 0) { const p = (1 - abs(b)) * (a < 0 ? -1 : 1), q = (1 - abs(a)) * (b < 0 ? -1 : 1); a = p; b = q; } const e = v => round(cl(v * .5 + .5) * 4095); return e(a) * 4096 + e(b); };
const WIDE = 2048, PER = WIDE / 2;
// everything packed for the chip. rects: where each piece of lettering lies on its sheet
export function pack(list, rects) {
  const LOD = Object.keys(FINE), first = {}, index = {}; let nv = 0; for (const l of LOD) { first[l] = nv; nv += list[0][l].P.length / 3; } const rows = Math.ceil(nv / PER), tall = list.length * rows + 2, A = new Float32Array(WIDE * tall * 4);
  list.forEach((m, t) => { for (const l of LOD) { const g = m[l], k = g.P.length / 3; if (k !== list[0][l].P.length / 3 || g.I.length !== list[0][l].I.length) throw new Error(`${m.key} ${l}: ${k} ${g.I.length}`); for (let i = 0; i < k; i++) { const id = first[l] + i, o = ((t * rows + floor(id / PER)) * WIDE + id % PER * 2) * 4; A[o] = g.P[i * 3]; A[o + 1] = g.P[i * 3 + 1]; A[o + 2] = g.P[i * 3 + 2]; A[o + 3] = oct(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); A[o + 4] = g.U[i * 2]; A[o + 5] = g.U[i * 2 + 1]; A[o + 6] = g.R[i]; A[o + 7] = g.O[i]; } } });
  const t0 = list.length * rows; STUFF.forEach((s, i) => { const o = (t0 * WIDE + i * 3) * 4; A.set([...s.c.map(sqrt), 1, s.r * 255, s.m * 255, 0, s.lac, s.t, s.kd, s.d, 0], o); }); list.forEach((m, i) => { const o = (t0 * WIDE + 512 + i) * 4; A.set([m.H.St, SHEET.Y * SHEET.h / SHEET.side, m.c.L, i % 4], o); const e = [0, 0, 0, 0]; m.H.B(1.5, .5, e); A.set([m.H.zc + (m.c.fo < .7 && m.c.cowl[1] > 1.05 ? .98 : 1.28), m.H.hw - .13, m.H.sh(0), m.c.H - .10, e[3] / m.H.St, m.H.end !== undefined ? m.H.end - .1 : m.H.zr - .28, m.H.zc + .45, /mpv|suv7|suvB|minibus|vanM/i.test(m.key) ? 3 : m.c.tray || m.key === 'evMungil' ? 1 : 2], (t0 * WIDE + 768 + i * 2) * 4); }); rects.forEach((r, i) => A.set([r.x, r.y, r.z, r.w], ((t0 + 1) * WIDE + i) * 4));
  const tex = new T.DataTexture(A, WIDE, tall, T.RGBAFormat, T.FloatType); tex.minFilter = tex.magFilter = T.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const geo = {}; for (const l of LOD) { const g = geo[l] = new T.BufferGeometry(), k = list[0][l].P.length / 3, p = new Float32Array(k * 3); for (let i = 0; i < k; i++) p[i * 3] = first[l] + i; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(list[0][l].I), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .8, 0), 3); }
  return { tex, rows, table: t0, geo };
}
// a type as an ordinary model, for the one that gets hit
export function solid(m, lod = 'front') {
  const g = m[lod], n = g.P.length / 3, o = new T.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), X = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const s = STUFF[g.R[i]]; for (let k = 0; k < 3; k++) { N[i * 4 + k] = round(g.N[i * 3 + k] * 127); C[i * 4 + k] = round(sqrt(s.c[k]) * 255); } C[i * 4 + 3] = round(g.O[i] * 255); M.set([s.r * 255, s.m * 255, 0, s.lac], i * 4); X.set([s.t, s.kd, s.d, 0], i * 4); }
  o.setAttribute('position', new T.BufferAttribute(new Float32Array(g.P), 3)); o.setAttribute('normal', new T.BufferAttribute(N, 4, true)); o.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.U), 2)); o.setAttribute('aC', new T.BufferAttribute(C, 4, true)); o.setAttribute('aM', new T.BufferAttribute(M, 4)); o.setAttribute('aX', new T.BufferAttribute(X, 4)); o.setIndex(new T.BufferAttribute(new Uint16Array(g.I), 1)); return o;
}
export function sheets(list, A) { const { w, h } = SHEET; if (!A) { A = new Uint8Array(w * h * 4 * list.length); list.forEach((m, i) => A.set(sheet(m.H, m.c.draw(), i % 2), i * w * h * 4)); } const t = new T.DataArrayTexture(A, w, h, list.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// the whole bank, one car per breath
export async function bank(rects, step = async () => { }) {
  const { w, h } = SHEET, L = [], A = new Uint8Array(w * h * 4 * NAMES.length); for (const k of NAMES) { const m = build(k); A.set(sheet(m.H, m.c.draw(), L.length % 2), L.length * w * h * 4); L.push(m); await step(); }
  const B = pack(L, rects); B.sheet = sheets(L, A); B.types = Object.fromEntries(L.map((m, t) => [m.key, { hull: t, len: m.c.L, wid: m.c.W + .06, hgt: m.c.H, r: m.c.r, zw: m.H.zw, cab: [m.H.zc + .15, m.H.end ?? m.c.L / 2 - .06] }])); B.solid = k => solid(build(k)); return B;
}
export { NAMES };
