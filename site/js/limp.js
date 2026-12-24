// A body that has let go, and a motorbike with nobody on it: points held together by sticks, dropped on the road.
import { T, V3 } from './gfx.js';

export class Limp {
  // pts: [x, y, z, radius, lightness], sticks: [i, j, length, kind] with kind 0 exact, 1 not closer than, 2 not further than
  constructor(pts, sticks, o = {}) { const n = this.n = pts.length; this.x = new Float64Array(n * 3); this.o = new Float64Array(n * 3); this.v = new Float64Array(n * 3); this.r = pts.map(p => p[3]); this.w = pts.map(p => p[4] ?? 1); this.st = sticks; this.mu = o.mu ?? .7; this.e = o.e ?? .1; this.hit = new Float32Array(n); this.on = new Uint8Array(n); this.slide = new Float32Array(n); this.it = o.it || 9; this.pts = pts; this.fix = o.fix; this.rad = o.rad; }
  // stand it in the world: m takes its own space to the world's, vel(i, x, y, z) gives each point its speed
  put(m, vel) { const p = V3(); for (let i = 0; i < this.n; i++) { p.set(...this.pts[i]).applyMatrix4(m); this.x.set([p.x, p.y, p.z], i * 3); this.v.set(vel(i, p.x, p.y, p.z), i * 3); } this.hit.fill(0); this.on.fill(0); }
  // ground(x, z) height below, boxes: solid things that may move themselves
  step(h, ground, boxes) {
    const { n, x, o, v, r, w, st } = this, vy = this.vy ??= new Float64Array(n), dep = this.dep ??= new Float64Array(n), bx = this.bx ??= new Array(n); this.rad?.(this);
    for (let i = 0; i < n; i++) { const k = i * 3; v[k + 1] -= 9.81 * h; vy[i] = v[k + 1]; for (let a = 0; a < 3; a++) { o[k + a] = x[k + a]; x[k + a] += v[k + a] * h; } dep[i] = 0; bx[i] = null; }
    for (let q = 0; q < this.it; q++) {
      for (const [i, j, L, kind] of st) { const a = i * 3, b = j * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6; if (kind === 1 && d >= L || kind === 2 && d <= L) continue; const s = (d - L) / d / (w[i] + w[j]) * (kind ? .7 : 1), p = s * w[i], u = s * w[j]; x[a] += dx * p; x[a + 1] += dy * p; x[a + 2] += dz * p; x[b] -= dx * u; x[b + 1] -= dy * u; x[b + 2] -= dz * u; }
      this.fix?.(this);
      for (let i = 0; i < n; i++) { const k = i * 3, g = ground(x[k], x[k + 2]) + r[i]; if (x[k + 1] < g) { dep[i] += g - x[k + 1]; x[k + 1] = g; } for (const B of boxes) this.push(B, i, bx); }
    }
    for (let i = 0; i < n; i++) {
      const k = i * 3; for (let a = 0; a < 3; a++) v[k + a] = (x[k + a] - o[k + a]) / h; const was = this.on[i]; this.on[i] = dep[i] > 0 ? 1 : 0; this.hit[i] = 0;
      if (dep[i] > 0) { const dn = Math.min(dep[i] / h, 30), t = Math.hypot(v[k], v[k + 2]), f = Math.min(1, this.mu * dn / (t || 1)); v[k] *= 1 - f; v[k + 2] *= 1 - f; this.slide[i] = t; if (!was && vy[i] < -1) { this.hit[i] = -vy[i]; v[k + 1] = Math.max(v[k + 1], -vy[i] * this.e); } }
      if (bx[i]) { const [B, nx, ny, nz, dn] = bx[i], rx = v[k] - B.vx, ry = v[k + 1], rz = v[k + 2] - B.vz, c = rx * nx + ry * ny + rz * nz, tx = rx - c * nx, ty = ry - c * ny, tz = rz - c * nz, t = Math.hypot(tx, ty, tz) || 1, f = Math.min(1, (this.grip ?? .38) * Math.min(dn / h, 30) / t), m = Math.max(c, 0) * .25; v[k] = B.vx + tx * (1 - f) + nx * m; v[k + 1] = ty * (1 - f) + ny * m; v[k + 2] = B.vz + tz * (1 - f) + nz * m; if (dn / h > 2.2) this.hit[i] = Math.max(this.hit[i], dn / h); }
      const s = Math.hypot(v[k], v[k + 1], v[k + 2]); if (s > 32) for (let a = 0; a < 3; a++) v[k + a] *= 32 / s; for (let a = 0; a < 3; a++) v[k + a] *= 1 - .25 * h;
    }
  }
  // out of a box by the shortest way. B: x, z, sn, cs (heading), l, w (half), y0, y1
  push(B, i, bx) { const { x, r } = this, k = i * 3, dx = x[k] - B.x, dz = x[k + 2] - B.z, f = dx * B.sn - dz * B.cs, g = dx * B.cs + dz * B.sn, y = x[k + 1], R = r[i], a = B.l + R - Math.abs(f - B.f), b = B.w + R - Math.abs(g), c = B.y1 + R - y, d = y + R - B.y0; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) return; if (c < a && c < b) { x[k + 1] += c; bx[i] = [B, 0, 1, 0, (bx[i]?.[4] || 0) + c]; } else if (a < b) { const s = Math.sign(f - B.f) || 1; x[k] += B.sn * s * a; x[k + 2] -= B.cs * s * a; bx[i] = [B, B.sn * s, 0, -B.cs * s, (bx[i]?.[4] || 0) + a]; } else { const s = Math.sign(g) || 1; x[k] += B.cs * s * b; x[k + 2] += B.sn * s * b; bx[i] = [B, B.cs * s, 0, B.sn * s, (bx[i]?.[4] || 0) + b]; } }
  at(i, p) { return p.set(this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2]); }
  speed() { let s = 0; for (let i = 0; i < this.n; i++) s += Math.hypot(this.v[i * 3], this.v[i * 3 + 1], this.v[i * 3 + 2]); return s / this.n; }
}

// ---------------------------------------------------------------- somebody
const LS = 0, RS = 1, LH = 2, RH = 3, LE = 4, RE = 5, LA = 6, RA = 7, LK = 8, RK = 9, LF = 10, RF = 11, HD = 12;
const REST = [[-.178, 1.355, 0], [.178, 1.355, 0], [-.09, .88, 0], [.09, .88, 0], [-.236, 1.095, .012], [.236, 1.095, .012], [-.272, .80, 0], [.272, .80, 0], [-.096, .48, -.004], [.096, .48, -.004], [-.096, .09, 0], [.096, .09, 0], [0, 1.60, 0]];
const RIDE = [[-.178, 1.30, .14, .10, .6], [.178, 1.30, .14, .10, .6], [-.09, .88, .23, .115, .5], [.09, .88, .23, .115, .5], [-.305, 1.115, -.09, .050, 1.5], [.305, 1.115, -.09, .050, 1.5], [-.285, 1.005, -.375, .042, 2], [.285, 1.005, -.375, .042, 2], [-.165, .80, -.13, .066, 1.1], [.165, .80, -.13, .066, 1.1], [-.15, .395, -.04, .060, 1.5], [.15, .395, -.04, .060, 1.5], [0, 1.565, .06, .128, .9]];
// the sticks that hold a body with its joints at R together
const batang = R => { const D = (a, b) => Math.hypot(...R[a].map((v, i) => v - R[b][i])), S = (a, b, k = 0, f = 1) => [a, b, D(a, b) * f, k]; return [S(LS, RS), S(LH, RH), S(LS, LH), S(RS, RH), S(LS, RH), S(RS, LH), S(LS, LE), S(LE, LA), S(RS, RE), S(RE, RA), S(LH, LK), S(LK, LF), S(RH, RK), S(RK, RF), S(HD, LS), S(HD, RS), S(HD, LH, 1, .86), S(HD, RH, 1, .86), S(HD, LH, 2, 1.03), S(HD, RH, 2, 1.03), [LS, LA, .17, 1], [RS, RA, .17, 1], [LH, LF, .25, 1], [RH, RF, .25, 1], [LK, RK, .13, 1], [LF, RF, .11, 1], [LS, LK, .42, 1], [RS, RK, .42, 1], [LE, RH, .16, 1], [RE, LH, .16, 1], [LA, HD, .16, 1], [RA, HD, .16, 1]]; }, BODY = batang(REST);
const a_ = V3(), b_ = V3(), c_ = V3(), d_ = V3(), e_ = V3(), q_ = new T.Quaternion();
// knees fold forwards and elbows backwards, never the other way
function joints(B) { const x = B.x, g = i => i * 3, ax = x[g(RS)] - x[g(LS)] + x[g(RH)] - x[g(LH)], ay = x[g(RS) + 1] - x[g(LS) + 1] + x[g(RH) + 1] - x[g(LH) + 1], az = x[g(RS) + 2] - x[g(LS) + 2] + x[g(RH) + 2] - x[g(LH) + 2], ux = x[g(LS)] + x[g(RS)] - x[g(LH)] - x[g(RH)], uy = x[g(LS) + 1] + x[g(RS) + 1] - x[g(LH) + 1] - x[g(RH) + 1], uz = x[g(LS) + 2] + x[g(RS) + 2] - x[g(LH) + 2] - x[g(RH) + 2]; let bx = ay * uz - az * uy, by = az * ux - ax * uz, bz = ax * uy - ay * ux; const l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l; // his back
  for (const [p, m, e, s] of [[LH, LK, LF, -1], [RH, RK, RF, -1], [LS, LE, LA, 1], [RS, RE, RA, 1]]) { const P = g(p), Q = g(m), E = g(e), k = ((x[Q] - (x[P] + x[E]) / 2) * bx + (x[Q + 1] - (x[P + 1] + x[E + 1]) / 2) * by + (x[Q + 2] - (x[P + 2] + x[E + 2]) / 2) * bz) * s; if (k < 0) { const t = -k * .45 * s; x[Q] += bx * t; x[Q + 1] += by * t; x[Q + 2] += bz * t; x[E] -= bx * t * .6; x[E + 1] -= by * t * .6; x[E + 2] -= bz * t * .6; } } }
export const DUDUK = RIDE, TEGAK = REST.map((p, i) => [...p, RIDE[i][3], RIDE[i][4]]); // astride, or on his feet
export const body = R => new Limp(RIDE, R ? batang(R) : BODY, { mu: .62, e: .07, fix: joints });
// points moved until the sticks have the length they should: a body that fits before it is let go
export function luruskan(pts, st, n = 160) { const P = pts.map(p => [...p]); for (let q = 0; q < n; q++) for (const [i, j, L, kind] of st) { const A = P[i], B = P[j], d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1e-6; if (kind === 1 && d >= L || kind === 2 && d <= L) continue; const s = (d - L) / d / 2; for (let c = 0; c < 3; c++) { const x = (B[c] - A[c]) * s; A[c] += x; B[c] -= x; } } return P; }

// bends the figure's skin to follow. src: rest positions and normals with the bone of each corner, out: arrays to fill
export class Skin {
  constructor(attr, n) { this.n = n; this.p0 = attr.position[0]; this.n0 = Float32Array.from(attr.normal[0], v => v / 127); this.b = new Uint8Array(n); this.k = new Float32Array(n); const X = attr.aX[0]; for (let i = 0; i < n; i++) { const c = X[i * 4 + 3]; this.b[i] = c >> 4; this.k[i] = (c & 15) / 15; } this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.R = Array.from({ length: 10 }, () => new T.Matrix4()); }
  bones(B) {
    const M = this.R, P = (i, v) => B.at(i, v), rest = (i, v) => v.set(...REST[i]), hip = P(LH, a_).add(P(RH, b_)).multiplyScalar(.5).clone(), sho = P(LS, a_).add(P(RS, b_)).multiplyScalar(.5).clone(), up = sho.clone().sub(hip).normalize(), rt = P(RS, a_).sub(P(LS, b_)).add(P(RH, c_)).sub(P(LH, d_)); rt.addScaledVector(up, -rt.dot(up)).normalize(); const bk = V3().crossVectors(rt, up), Rt = new T.Matrix4().makeBasis(rt, up, bk), at = (R, pivot, to, m) => { m.copy(R); e_.copy(pivot).applyMatrix4(R); return m.setPosition(to.x - e_.x, to.y - e_.y, to.z - e_.z); };
    at(Rt, V3(0, .88, 0), hip, M[0]); { const n = V3(0, 1.46, .005), N = n.clone().applyMatrix4(M[0]), u = P(HD, V3()).sub(N).normalize(), r = rt.clone().addScaledVector(u, -rt.dot(u)).normalize(); at(new T.Matrix4().makeBasis(r, u, V3().crossVectors(r, u)), n, N, M[1]); }
    const limb = (b, p, m, e) => { const R1 = new T.Matrix4(), R2 = new T.Matrix4(), ax = rest(m, V3()).sub(rest(p, a_)).normalize().transformDirection(Rt), to = P(m, V3()).sub(P(p, a_)).normalize(); R1.makeRotationFromQuaternion(q_.setFromUnitVectors(ax, to)).multiply(Rt); at(R1, rest(p, V3()), P(p, V3()), M[b]); const a2 = rest(e, V3()).sub(rest(m, a_)).normalize().transformDirection(R1), t2 = P(e, V3()).sub(P(m, a_)).normalize(); R2.makeRotationFromQuaternion(q_.setFromUnitVectors(a2, t2)).multiply(R1); at(R2, rest(m, V3()), P(m, V3()), M[b + 1]); };
    limb(2, LH, LK, LF); limb(4, RH, RK, RF); limb(6, LS, LE, LA); limb(8, RS, RE, RA); return this;
  }
  run() { const { n, p0, n0, b, k, pos, nor, R } = this; for (let i = 0; i < n; i++) { const B = b[i], w = k[i], j = i * 3, l = i * 4, x = p0[j], y = p0[j + 1], z = p0[j + 2], a = n0[l], c = n0[l + 1], d = n0[l + 2]; let m = R[B > 9 ? 0 : B].elements, f = 1 - w; let X = (m[0] * x + m[4] * y + m[8] * z + m[12]) * f, Y = (m[1] * x + m[5] * y + m[9] * z + m[13]) * f, Z = (m[2] * x + m[6] * y + m[10] * z + m[14]) * f, U = (m[0] * a + m[4] * c + m[8] * d) * f, V = (m[1] * a + m[5] * c + m[9] * d) * f, W = (m[2] * a + m[6] * c + m[10] * d) * f; if (w > .01) { m = R[B > 2 && B & 1 ? B - 1 : 0].elements; X += (m[0] * x + m[4] * y + m[8] * z + m[12]) * w; Y += (m[1] * x + m[5] * y + m[9] * z + m[13]) * w; Z += (m[2] * x + m[6] * y + m[10] * z + m[14]) * w; U += (m[0] * a + m[4] * c + m[8] * d) * w; V += (m[1] * a + m[5] * c + m[9] * d) * w; W += (m[2] * a + m[6] * c + m[10] * d) * w; } pos[j] = X; pos[j + 1] = Y; pos[j + 2] = Z; nor[j] = U; nor[j + 1] = V; nor[j + 2] = W; } }
}

// ---------------------------------------------------------------- the motorbike
const BIKE = [[0, .285, -.62, .285, 1], [0, .285, .61, .285, .8], [-.35, 1.0, -.385, .035, 1.6], [.35, 1.0, -.385, .035, 1.6], [0, .80, .45, .10, .9], [-.27, .305, 0, .025, .8], [.27, .305, 0, .025, .8], [0, .70, .86, .07, 1.2]], ALL = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) ALL.push([i, j, Math.hypot(...[0, 1, 2].map(a => BIKE[i][a] - BIKE[j][a])), 0]);
const side = (B, v) => { const x = B.x; return v.set(x[9] - x[6] + x[18] - x[15], x[10] - x[7] + x[19] - x[16], x[11] - x[8] + x[20] - x[17]).normalize(); };
// a wheel is a disc: it stands a third of a metre tall and lies almost flat
const discs = B => { const y = Math.abs(side(B, a_).y); B.r[0] = B.r[1] = .285 * Math.sqrt(Math.max(0, 1 - y * y)) + .055 * y; B.mu = .10 + .42 * y; };
export const bike = () => new Limp(BIKE, ALL, { mu: .5, e: .24, it: 7, rad: discs });
export function frame(B, m) { const rt = side(B, V3()), bk = B.at(1, V3()).sub(B.at(0, a_)); bk.addScaledVector(rt, -bk.dot(rt)).normalize(); const up = V3().crossVectors(bk, rt); m.makeBasis(rt, up, bk); const c = V3(), r = V3(); for (let i = 0; i < 8; i++) { c.add(B.at(i, a_)); r.add(b_.set(BIKE[i][0], BIKE[i][1], BIKE[i][2])); } c.multiplyScalar(1 / 8); r.multiplyScalar(1 / 8).applyMatrix4(m); return m.setPosition(c.sub(r)); }
export { HD, LS, RS, LH, RH, LA, RA, LF, RF, LK, RK, LE, RE };
