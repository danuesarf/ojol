// A small modelling kit. Every vehicle, building and cockpit part is written in code with these.
// Conventions: metres, y up, forward is -z, right is +x. Runs in the browser and in Node (for baking occlusion).
import * as T from '../vendor/three.min.js';

// detail-texture layers and how many tiles fit in a metre
export const LAYER = { paint: 0, wood: 1, tarp: 2, zinc: 3, fabric: 4, leather: 5, plaster: 6, tile: 7, concrete: 8, tread: 9, block: 10, wall: 11, flat: 12 };
const TILES = [.42, 1.05, .45, 1.0, 2.6, 5.0, .26, .46, .42, 1.0, .5, .333, .333];

const srgb = h => { const f = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return [f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)]; };
// c: hex colour, r rough, m metal, l layer, t tint slot (1 trim, 2 body, 3 mix), k light kind, d decal slot, w free number
export const M = (c, r = .6, m = 0, l = 'paint', o = {}) => ({ c: srgb(c), r, m, l: LAYER[l], t: o.t || 0, k: o.k || 0, d: o.d || 0, w: o.w || 0, su: o.su || 1 });
export const tone = (m, f) => ({ ...m, c: m.c.map(x => x * f) });

export class Geo {
  constructor(seed = 5) { this.P = []; this.N = []; this.U = []; this.C = []; this.MM = []; this.X = []; this.I = []; this.mx = new T.Matrix4(); this.st = []; this.cur = M(0x888888); this.s = seed; this.v = new T.Vector3(); this.n = new T.Vector3(); this.flip = false; }
  rnd(a = 0, b = 1) { let s = this.s = (this.s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a); }
  use(m) { this.cur = m; return this; }
  // run fn inside a moved/rotated frame
  at(x, y, z, r, fn) { if (typeof r === 'function') { fn = r; r = null; } const k = new T.Matrix4().makeRotationFromEuler(new T.Euler(r?.[0] || 0, r?.[1] || 0, r?.[2] || 0, 'YXZ')); k.setPosition(x, y, z); return this.under(k, fn); }
  under(k, fn) { this.st.push(this.mx); this.mx = this.mx.clone().multiply(k); const f = this.flip; this.flip = this.mx.determinant() < 0; fn(this); this.mx = this.st.pop(); this.flip = f; return this; }
  mirrorX(fn) { fn(this, 1); return this.under(new T.Matrix4().makeScale(-1, 1, 1), g => fn(g, -1)); }
  vert(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const p = this.v.set(x, y, z).applyMatrix4(this.mx), n = this.n.set(nx, ny, nz).transformDirection(this.mx), m = this.cur, k = m.d ? 1 : TILES[m.l] * m.su;
    this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(u * k, v * k); this.C.push(m.c[0], m.c[1], m.c[2], 1); this.MM.push(m.r * 255, m.m * 255, m.l, 0); this.X.push(m.t, m.k, m.d, m.w); return this.P.length / 3 - 1;
  }
  tri(a, b, c) { this.flip ? this.I.push(a, c, b) : this.I.push(a, b, c); }
  face(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  // box centred on the origin. b: bevel, g: grain direction for wood ('x','y','z'), s: split long faces every s metres
  box(w, h, d, o = {}) {
    const b = Math.min(o.b || 0, w / 2.01, h / 2.01, d / 2.01), X = w / 2, Y = h / 2, Z = d / 2, ou = this.rnd() * 7, ov = this.rnd() * 7, id = {}, wood = o.g, sz = [w, h, d];
    const F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
    for (const [ax, sg] of F) {
      const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, H = [X, Y, Z], n = [0, 0, 0]; n[ax] = sg; const long = wood ? 'xyz'.indexOf(wood) : -1;
      const n1 = o.s ? Math.max(1, Math.ceil(sz[a1] / o.s)) : 1, n2 = o.s ? Math.max(1, Math.ceil(sz[a2] / o.s)) : 1, gr = [];
      for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) {
        const p = [0, 0, 0]; p[ax] = sg * H[ax]; p[a1] = (-1 + 2 * i / n1) * (H[a1] - b); p[a2] = (-1 + 2 * j / n2) * (H[a2] - b);
        let u, v; if (long === a1) { u = p[a1]; v = p[a2]; } else if (long === a2) { u = p[a2]; v = p[a1]; } else if (long === ax) { u = p[a1] * .2; v = p[a2]; } else if (a2 === 1) { u = p[a1]; v = -p[a2]; } else if (a1 === 1) { u = p[a2]; v = -p[a1]; } else { u = p[a1]; v = p[a2]; }
        gr.push(this.vert(...p, ...n, u + ou, v + ov)); if (this.cur.k === 6) this.X[this.X.length - 1] += p[1] > 0 ? 128 : 64; /* a window knows its top from its bottom: after dark the ceiling is what one sees of a lit room */
      }
      const q = (i, j) => gr[i * (n2 + 1) + j]; for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) sg > 0 ? this.face(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)) : this.face(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j));
      for (const [i, j, k1, k2] of [[0, 0, -1, -1], [n1, 0, 1, -1], [n1, n2, 1, 1], [0, n2, -1, 1]]) { const s = [0, 0, 0]; s[ax] = sg; s[a1] = k1; s[a2] = k2; id[ax + ':' + s.join()] = q(i, j); }
    }
    if (b > 0) { // bevel strips share the face normals, so edges catch light softly
      const g = (ax, s) => id[ax + ':' + s.join()];
      for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, c = (e + 2) % 3; for (const sa of [-1, 1]) for (const sc of [-1, 1]) { const p = [0, 0, 0], q = [0, 0, 0]; p[a] = q[a] = sa; p[c] = q[c] = sc; p[e] = -1; q[e] = 1; const A = g(a, p), B = g(a, q), C2 = g(c, q), D = g(c, p); sa * sc > 0 ? this.face(A, D, C2, B) : this.face(A, B, C2, D); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z], A = g(0, s), B = g(1, s), C2 = g(2, s); x * y * z > 0 ? this.tri(A, B, C2) : this.tri(A, C2, B); }
    }
    return this;
  }
  // box between two corners
  slab(x0, y0, z0, x1, y1, z1, o) { return this.at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, g => g.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o)); }
  // cylinder or cone along an axis, centred
  cyl(r0, r1, h, seg = 16, o = {}) {
    const ax = o.ax || 'y', k = (a, b, c) => ax === 'y' ? [a, b, c] : ax === 'x' ? [b, c, a] : [c, a, b], sl = (r0 - r1) / h, a0 = o.a0 || 0, a1 = o.a1 || Math.PI * 2, A = [], B = [], ou = this.rnd() * 5;
    for (let i = 0; i <= seg; i++) { const t = a0 + (a1 - a0) * i / seg, c = Math.sin(t), s = Math.cos(t), l = Math.hypot(1, sl); A.push(this.vert(...k(c * r0, -h / 2, s * r0), ...k(c / l, sl / l, s / l), ou + t * r0, 0)); B.push(this.vert(...k(c * r1, h / 2, s * r1), ...k(c / l, sl / l, s / l), ou + t * r0, h)); if (i) this.face(A[i - 1], A[i], B[i], B[i - 1]); }
    const cap = (r, y, sg) => { if (r < 1e-4) return; const c = this.vert(...k(0, y, 0), ...k(0, sg, 0), 0, 0), q = []; for (let i = 0; i <= seg; i++) { const t = a0 + (a1 - a0) * i / seg; q.push(this.vert(...k(Math.sin(t) * r, y, Math.cos(t) * r), ...k(0, sg, 0), Math.sin(t) * r, Math.cos(t) * r)); if (i) sg > 0 ? this.tri(c, q[i - 1], q[i]) : this.tri(c, q[i], q[i - 1]); } };
    if (o.cap !== false && o.cap !== 1) cap(r0, -h / 2, -1); if (o.cap !== false && o.cap !== 0) cap(r1, h / 2, 1); return this;
  }
  // revolve [radius, along] points round an axis; corners sharper than ~35 degrees stay crisp
  lathe(pts, seg = 24, o = {}) {
    const ax = o.ax || 'y', k = (a, b, c) => ax === 'y' ? [a, b, c] : ax === 'x' ? [b, c, a] : [c, a, b], a0 = o.a0 || 0, a1 = o.a1 || Math.PI * 2;
    const seg2 = pts.slice(1).map((p, i) => { const q = pts[i], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }); let along = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const nA = i && dot2(seg2[i - 1], seg2[i]) > .8 ? avg2(seg2[i - 1], seg2[i]) : seg2[i], nB = i < seg2.length - 1 && dot2(seg2[i + 1], seg2[i]) > .8 ? avg2(seg2[i + 1], seg2[i]) : seg2[i], p = pts[i], q = pts[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]); let pa, pb; const sw = o.sx || 1, sh = o.sy || 1;
      for (let j = 0; j <= seg; j++) { const t = a0 + (a1 - a0) * j / seg, c = Math.sin(t), s = Math.cos(t), R = Math.max(p[0], q[0]); const a = this.vert(...k(c * p[0] * sw, p[1], s * p[0] * sh), ...k(c * nA[0] / sw, nA[1], s * nA[0] / sh), t * R, along), b = this.vert(...k(c * q[0] * sw, q[1], s * q[0] * sh), ...k(c * nB[0] / sw, nB[1], s * nB[0] / sh), t * R, along + len); if (j) this.face(pa, a, b, pb); pa = a; pb = b; }
      along += len;
    } return this;
  }
  ball(rx, ry = rx, rz = rx, su = 14, sv = 9) {
    const id = []; for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) { const a = i / su * Math.PI * 2, b = j / sv * Math.PI, x = Math.sin(b) * Math.sin(a), y = -Math.cos(b), z = Math.sin(b) * Math.cos(a), l = Math.hypot(x / rx, y / ry, z / rz); id.push(this.vert(x * rx, y * ry, z * rz, x / rx / l, y / ry / l, z / rz / l, a * rx, b * ry)); }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = j * (su + 1) + i, b = a + su + 1; this.face(id[a], id[a + 1], id[b + 1], id[b]); } return this;
  }
  // pipe through points; r may be a number or fn(t)
  tube(pts, r, seg = 8, o = {}) {
    const P = o.curve === false ? pts.map(p => new T.Vector3(...p)) : new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal').getPoints(o.n || Math.max(2, (pts.length - 1) * 5)), R = typeof r === 'function' ? r : () => r, tn = P.map((p, i) => P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize());
    let u = new T.Vector3(0, 1, 0); if (Math.abs(tn[0].y) > .9) u.set(1, 0, 0); u.crossVectors(u, tn[0]).normalize(); let len = 0, prev;
    P.forEach((p, i) => { if (i) { len += p.distanceTo(P[i - 1]); u.sub(tn[i].clone().multiplyScalar(u.dot(tn[i]))).normalize(); } const w = new T.Vector3().crossVectors(tn[i], u), rr = R(i / (P.length - 1)), ring = []; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; ring.push(this.vert(p.x + nx * rr, p.y + ny * rr, p.z + nz * rr, nx, ny, nz, a * rr, len)); } if (prev) for (let j = 0; j < seg; j++) this.face(prev[j], prev[j + 1], ring[j + 1], ring[j]); prev = ring;
      if (o.cap !== false && (i === 0 || i === P.length - 1)) { const sg = i ? 1 : -1, c = this.vert(p.x, p.y, p.z, tn[i].x * sg, tn[i].y * sg, tn[i].z * sg), q = []; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, cc = Math.cos(a), s = Math.sin(a); q.push(this.vert(p.x + (u.x * cc + w.x * s) * rr, p.y + (u.y * cc + w.y * s) * rr, p.z + (u.z * cc + w.z * s) * rr, tn[i].x * sg, tn[i].y * sg, tn[i].z * sg)); if (j) sg > 0 ? this.tri(c, q[j - 1], q[j]) : this.tri(c, q[j], q[j - 1]); } } }); return this;
  }
  // prism: outline [[x,y]..] in the xy plane, thickness d along z, centred, softened by bevel b
  prism(out, d, b = 0, o = {}) {
    let A = 0; out.forEach((p, i) => { const q = out[(i + 1) % out.length]; A += p[0] * q[1] - q[0] * p[1]; }); const pts = A < 0 ? [...out].reverse() : out, n = pts.length, ou = this.rnd() * 5;
    const nr = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const inset = pts.map((p, i) => { const a = nr[(i + n - 1) % n], c = nr[i], k = b / Math.max(.35, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] - (a[0] + c[0]) * k, p[1] - (a[1] + c[1]) * k]; });
    const tr = T.ShapeUtils.triangulateShape(inset.map(p => new T.Vector2(p[0], p[1])), []);
    for (const sg of [1, -1]) { const ids = inset.map(p => this.vert(p[0], p[1], sg * d / 2, 0, 0, sg, p[0] + ou, -p[1])); for (const t of tr) sg > 0 ? this.tri(ids[t[0]], ids[t[1]], ids[t[2]]) : this.tri(ids[t[0]], ids[t[2]], ids[t[1]]); }
    const z = d / 2 - b; let al = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], pi = inset[i], qi = inset[(i + 1) % n], N0 = nr[i], sm = (a, c) => dot2(a, c) > (o.crease ?? .7) ? avg2(a, c) : a, na = sm(N0, nr[(i + n - 1) % n]), nb = sm(N0, nr[(i + 1) % n]), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const a = this.vert(p[0], p[1], z, na[0], na[1], 0, z, al), c = this.vert(q[0], q[1], z, nb[0], nb[1], 0, z, al + l), e = this.vert(q[0], q[1], -z, nb[0], nb[1], 0, -z, al + l), f = this.vert(p[0], p[1], -z, na[0], na[1], 0, -z, al); this.face(a, f, e, c); al += l;
      if (b > 0) for (const sg of [1, -1]) { const g = this.vert(pi[0], pi[1], sg * d / 2, 0, 0, sg, z, al), h = this.vert(qi[0], qi[1], sg * d / 2, 0, 0, sg, z, al + l); sg > 0 ? this.face(a, c, h, g) : this.face(f, g, h, e); }
    } return this;
  }
  // prism given as a side profile [[z,y]..], extruded across the width
  side(out, w, b = 0, o) { return this.under(new T.Matrix4().makeRotationY(-Math.PI / 2), g => g.prism(out, w, b, o)); }
  // smooth surface through fn(i/nu, j/nv) -> [x,y,z]
  surf(fn, nu, nv, o = {}) {
    const q = [], id = [], e = 1e-3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = fn(u, v), a = fn(Math.min(1, u + e), v), b = fn(Math.max(0, u - e), v), c = fn(u, Math.min(1, v + e)), d = fn(u, Math.max(0, v - e)), du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]; const l = Math.hypot(...n) || 1; if (o.inv) n = n.map(x => -x); id.push(this.vert(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, u * (o.ul || 1), v * (o.vl || 1))); q.push(p); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; o.inv ? this.face(id[a], id[a + 1], id[b + 1], id[b]) : this.face(id[a], id[b], id[b + 1], id[a + 1]); } return this;
  }
  // body shell: sections front to back, each {z, p:[[x,y]..]} from the keel up the right flank to the roof centre; mirrored left.
  // mat(i,j) picks the paint of the patch between sections i,i+1 and outline points j,j+1 (null leaves a hole)
  loft(sec, mat, o = {}) {
    const n = sec.length - 1, m = sec[0].p.length - 1, Q = (i, j) => { const s = sec[i], p = s.p[j]; return [p[0], p[1], s.z + (p[2] || 0)]; }, F = [], cr = o.crease ?? .72;
    for (let i = 0; i < n; i++) { F.push([]); for (let j = 0; j < m; j++) { const a = Q(i, j), b = Q(i + 1, j), c = Q(i + 1, j + 1), d = Q(i, j + 1), e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], k = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], l = Math.hypot(...k) || 1; F[i].push([k[0] / l, k[1] / l, k[2] / l]); } }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    this.mirrorX(g => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = mat(i, j); if (!k) continue; g.cur = k; const f = F[i][j]; let ln = 0; const V = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => { const N = [0, 0, 0]; for (const [x, y] of [[a - 1, b - 1], [a - 1, b], [a, b - 1], [a, b]]) { const h = F[x]?.[Math.min(y, m - 1)]; if (y < 0) continue; if (h && dot(h, f) > cr) { N[0] += h[0]; N[1] += h[1]; N[2] += h[2]; } if (y === m && h) { N[0] -= h[0] * 0; } } if (b === m) N[0] = 0; const l = Math.hypot(...N) || 1, p = Q(a, b); return g.vert(...p, N[0] / l, N[1] / l, N[2] / l, p[2], -p[1] - Math.abs(p[0]) * .3); }); g.face(...V); } });
    for (const [i, sg] of [[0, -1], [n, 1]]) { const k = sg < 0 ? o.front : o.back; if (!k) continue; this.cur = k; const h = sec[i].p, out = [...h.map(p => [p[0], p[1]]), ...h.slice(1, -1).reverse().map(p => [-p[0], p[1]])].filter((p, a, A) => { const q = A[(a + 1) % A.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }), tr = T.ShapeUtils.triangulateShape(out.map(p => new T.Vector2(...p)), []), ids = out.map(p => this.vert(p[0], p[1], sec[i].z, 0, 0, sg, p[0], -p[1])); for (const t of tr) sg > 0 ? this.tri(ids[t[0]], ids[t[1]], ids[t[2]]) : this.tri(ids[t[0]], ids[t[2]], ids[t[1]]); }
    return this;
  }
  // flat picture, facing +z; uv 0..1 with v down
  // a picture laid over a curved surface: rows of points, each with the way it faces, lifted a little off it
  sheet(q, slot, id = 0, lift = .0009) { const m = this.cur, n = q.nu + 1; this.cur = { ...m, d: slot, w: id }; const v = q.g.map((p, i) => this.vert(p[0] + p[3] * lift, p[1] + p[4] * lift, p[2] + p[5] * lift, p[3], p[4], p[5], (i % n) / q.nu, 1 - Math.floor(i / n) / q.nv)); for (let j = 0; j < q.nv; j++) for (let i = 0; i < q.nu; i++) this.face(v[j * n + i], v[j * n + i + 1], v[j * n + n + i + 1], v[j * n + n + i]); this.cur = m; return this; }
  pic(w, h, slot, id = 0) { const m = this.cur; this.cur = { ...m, d: slot, w: id }; const a = this.vert(-w / 2, -h / 2, 0, 0, 0, 1, 0, 1), b = this.vert(w / 2, -h / 2, 0, 0, 0, 1, 1, 1), c = this.vert(w / 2, h / 2, 0, 0, 0, 1, 1, 0), d = this.vert(-w / 2, h / 2, 0, 0, 0, 1, 0, 0); if (this.flip) { this.U.splice(-8, 8, 1, 1, 0, 1, 0, 0, 1, 0); } this.face(a, b, c, d); this.cur = m; return this; }
  quad(p, m) { const [a, b, c, d] = p, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1, L1 = Math.hypot(...e1), L2 = Math.hypot(...e2); if (m) this.use(m); this.face(...[[a, 0, L2], [b, L1, L2], [c, L1, 0], [d, 0, 0]].map(([q, u, v]) => this.vert(...q, n[0] / l, n[1] / l, n[2] / l, u, v))); return this; }

  // boards standing in the xy plane, running along x. fn(i,j) may veto or tint a board
  planks(len, hgt, n, o = {}) {
    const m = this.cur, bh = hgt / n, seg = o.seg || 1, t = o.t || .03; for (let i = 0; i < n; i++) { let x = -len / 2; const cuts = seg === 1 ? [1] : [this.rnd(.3, .7), 1]; let prev = 0; for (const c of cuts) { const L = (c - prev) * len; this.cur = tone(m, this.rnd(1 - (o.vary ?? .3), 1 + (o.vary ?? .3))); this.at(x + L / 2, -hgt / 2 + bh * (i + .5), this.rnd(-.004, .004), [this.rnd(-.012, .012), 0, this.rnd(-.0016, .0016)], g => g.box(L - .006, bh - (o.gap ?? .014), t, { g: 'x', s: 1.6 })); x += L; prev = c; } } this.cur = m; return this;
  }

  build() {
    const n = this.P.length / 3, g = new T.BufferGeometry(), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), A = Uint8Array.from(this.MM), X = Uint8Array.from(this.X);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(this.N[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, this.C[i * 4 + k]))) * 255); } C[i * 4 + 3] = 255; }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.U), 2)); g.setAttribute('aC', new T.BufferAttribute(C, 4, true)); g.setAttribute('aM', new T.BufferAttribute(A, 4)); g.setAttribute('aX', new T.BufferAttribute(X, 4));
    g.setIndex(n > 65535 ? new T.BufferAttribute(new Uint32Array(this.I), 1) : new T.BufferAttribute(new Uint16Array(this.I), 1)); return g;
  }
}
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1], avg2 = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// baked ambient occlusion: one byte per vertex, base64. Skipped if a model has been edited since the bake.
export function applyAO(g, b64) { if (!b64) return false; const s = atob(b64), c = g.attributes.aC; if (s.length !== c.count) return false; for (let i = 0; i < s.length; i++) c.array[i * 4 + 3] = s.charCodeAt(i); return true; }

// the same model with everything smaller than a cell melted together: for far off, where nobody can tell
export function thin(g, cell) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, A = g.attributes.aM.array, X = g.attributes.aX.array, src = g.index.array, n = P.length / 3, at = new Map(), cx = [], cy = [], cz = [], cn = [], of = new Int32Array(n), vk = new Map(), first = [], nx = [], ny = [], nz = [], vc = [], cellOf = [], R = v => Math.round(v / cell) + 512;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = X[i * 4 + 2] ? -1 - i : R(x) + R(y) * 1024 + R(z) * 1048576; // number plates and lettering stay whole
    let c = at.get(k); if (c === undefined) { at.set(k, c = cx.length); cx.push(0); cy.push(0); cz.push(0); cn.push(0); } cx[c] += x; cy[c] += y; cz[c] += z; cn[c]++;
    const a = N[i * 4], b = N[i * 4 + 1], d = N[i * 4 + 2], q = Math.abs(a) > Math.abs(b) ? Math.abs(a) > Math.abs(d) ? a > 0 ? 0 : 1 : d > 0 ? 4 : 5 : Math.abs(b) > Math.abs(d) ? b > 0 ? 2 : 3 : d > 0 ? 4 : 5; let h = q; for (let j = 0; j < 4; j++) h = (h * 31 + A[i * 4 + j] * 7 + X[i * 4 + j]) % 16381; const key = c * 16384 + h; let v = vk.get(key); if (v === undefined) { vk.set(key, v = first.length); first.push(i); nx.push(0); ny.push(0); nz.push(0); cellOf.push(c); } nx[v] += a; ny[v] += b; nz[v] += d; of[i] = v;
  }
  const ix = [], seen = new Set(); for (let i = 0; i < src.length; i += 3) { const a = of[src[i]], b = of[src[i + 1]], c = of[src[i + 2]], p = cellOf[a], q = cellOf[b], r = cellOf[c]; if (p === q || q === r || p === r) continue; const lo = Math.min(p, q, r), hi = Math.max(p, q, r), k = (lo * 65536 + (p + q + r - lo - hi)) * 65536 + hi, w = q === lo ? (r > p) : p === lo ? (q > r) : (p > q), kk = k * 2 + (w ? 1 : 0); if (seen.has(kk)) continue; seen.add(kk); ix.push(a, b, c); }
  const used = new Int32Array(first.length).fill(-1), keep = []; for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (used[v] < 0) { used[v] = keep.length; keep.push(v); } ix[i] = used[v]; }
  const o = new T.BufferGeometry(); for (const k in g.attributes) { const b = g.attributes[k], w = b.itemSize, a = new b.array.constructor(keep.length * w); keep.forEach((v, i) => { const f = first[v]; for (let j = 0; j < w; j++) a[i * w + j] = b.array[f * w + j]; if (k === 'position') { const c = cellOf[v]; a[i * 3] = cx[c] / cn[c]; a[i * 3 + 1] = cy[c] / cn[c]; a[i * 3 + 2] = cz[c] / cn[c]; } if (k === 'normal') { const l = Math.hypot(nx[v], ny[v], nz[v]) || 1; a[i * 4] = Math.round(nx[v] / l * 127); a[i * 4 + 1] = Math.round(ny[v] / l * 127); a[i * 4 + 2] = Math.round(nz[v] / l * 127); } }); o.setAttribute(k, new T.BufferAttribute(a, w, b.normalized)); }
  o.setIndex(new T.BufferAttribute(keep.length > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); return o;
}
// one big mesh in pieces that can be left out one by one. key(x, z): which piece a spot belongs to.
// Each piece gets vertices of its own: a phone's chip works through everything between the lowest and the highest number in an index, needed or not
export function pieces(g, key) {
  const P = g.attributes.position.array, src = g.index.array, by = new Map(); for (let i = 0; i < src.length; i += 3) { const [a, b, c] = [src[i], src[i + 1], src[i + 2]], k = key((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3); let l = by.get(k); if (!l) by.set(k, l = []); l.push(a, b, c); }
  const out = []; for (const [k, l] of by) { const o = new T.BufferGeometry(), to = new Map(), ix = l.map(i => { let j = to.get(i); if (j === undefined) to.set(i, j = to.size); return j; }), from = [...to.keys()]; for (const q in g.attributes) { const A = g.attributes[q], w = A.itemSize, a = new A.array.constructor(from.length * w); from.forEach((i, j) => { for (let m = 0; m < w; m++) a[j * w + m] = A.array[i * w + m]; }); o.setAttribute(q, new T.BufferAttribute(a, w, A.normalized)); } o.setIndex(new T.BufferAttribute(from.length > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); const b = new T.Box3(), v = new T.Vector3(); for (const i of from) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new T.Sphere()); out.push([k, o]); } return out;
}

export const rr = (w, h, r, n = 4) => { const o = []; for (const [cx, cy, a] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Math.PI / 2; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return o; };
