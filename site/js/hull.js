// Coachwork. A car body as smooth surfaces worked out from its measurements and a handful of curves, at any fineness.
// Metres; forward is -z, right is +x. Half of it is worked out (x >= 0), the other half is its mirror image.
// Windows, lamps and trim are not modelled: they are drawn on a sheet that is wrapped round the car (S: metres along the outline
// from the middle of the nose to the middle of the tail, y: height), kept as distances to their edges, so that they stay sharp.
const { PI, sin, cos, acos, asin, min, max, abs, sqrt, hypot } = Math, HP = PI / 2;
export const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// a curve through points that never overshoots
export function curve(P) {
  if (typeof P === 'function') return P; const n = P.length, d = [], m = []; if (n === 1) return () => P[0][1]; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1e-9)); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) { const a = d[i - 1], b = d[i], h = P[i][0] - P[i - 1][0], k = P[i + 1][0] - P[i][0]; m[i] = a * b <= 0 ? 0 : 3 * (h + k) / ((2 * k + h) / a + (k + 2 * h) / b); }
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return P[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + P[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2); };
}

// what a sheet looks like: S over 640 dots, y over 184, and below that the car from above, 88 dots for half its width
export const SHEET = { w: 640, h: 272, side: 184, top: 88, R: .04, Y: 2.0 };

export class Hull {
  // c: L W H wb fo r | gc | nose, tail, flank: [[share of the height, metres inwards]..] | shoulder, hood, roof: [[z, y]..] | cowl [z,y], screen: z of its top, end: [z of the tail at the belt.. at the roof] ...
  constructor(c) {
    this.c = c; const hw = this.hw = c.W / 2, zf = this.zf = -c.L / 2, zr = this.zr = c.L / 2; this.zw = [zf + c.fo, zf + c.fo + c.wb]; this.ar = c.ar || c.r + .05; this.cy = c.r + .005;
    this.nose = curve(c.nose || [[0, .10], [.14, .03], [.36, 0], [.60, .015], [.82, .06], [.94, .12], [1, .19]]); this.tail = curve(c.tail || [[0, .07], [.10, .02], [.30, 0], [.46, .012], [.52, .045], [.8, .06], [1, .075]]); this.flank = curve(c.flank || [[0, .075], [.10, .022], [.36, .002], [.62, .004], [.86, .008], [.95, .020], [1, .036]]);
    this.sh = curve(c.shoulder); this.hood = curve(c.hood); this.roof = curve(c.roof); this.sillF = c.sillF ?? .21; this.sillR = c.sillR ?? .27; this.gc = c.gc ?? .21;
    const p = { bf: .10, rf: [.34, .42], br: .05, rr: [.22, .24], tf: .035, tr: .025, ...c.plan }; this.p = p; this.z0 = zf + p.bf + p.rf[1]; this.z1 = zr - p.br - p.rr[1]; this.cxf = hw - p.tf - p.rf[0]; this.cxr = hw - p.tr - p.rr[0]; this.lf = HP * sqrt((p.rf[0] ** 2 + p.rf[1] ** 2) / 2); this.lr = HP * sqrt((p.rr[0] ** 2 + p.rr[1] ** 2) / 2);
    this.S0 = this.cxf + this.lf; this.St = this.S0 + (this.z1 - this.z0) + this.lr + this.cxr; // where the flank begins; all the way round
    this.znf = zf + this.nose(.45) + p.bf * (this.cxf / hw) ** 2; this.znr = zr - this.tail(.45) - p.br * (this.cxr / hw) ** 2;
    // the cabin: share of its height -> place of the windscreen, of the back, and how far the sides lean in
    const [zc, yc] = c.cowl; this.zc = zc; this.yc = yc; this.ws = curve(c.screen || [[0, zc], [.5, mix(zc, c.top[0], .52)], [.92, mix(zc, c.top[0], .97)], [1, c.top[0] + .05]]); this.bk = curve(c.back || [[0, this.tail(1)], [.5, .16], [.86, .27], [.96, .33], [1, .42]]); this.tum = curve(c.tumble || [[0, .040], [.45, .085], [.84, .150], [.95, .185], [1, .245]]);
    this.q = { bow: .13, r: [.13, .12], ...c.glasshouse }; this.lb = HP * sqrt((this.q.r[0] ** 2 + this.q.r[1] ** 2) / 2); this.end = c.cabEnd; // a pick-up's cab stops short of its tail
    this.relief = c.relief || (() => 0); this.flare = c.flare ?? .016;
  }
  hs(z) { const p = this.p, [a, b] = this.zw; return this.hw - p.tf * ss(a + .35, this.z0, z) - p.tr * ss(b - .1, this.z1, z); }
  Sz(z) { return z < this.z0 ? this.cxf + this.lf * acos(cl((z - this.z0) / (this.znf - this.z0))) / HP : z > this.z1 ? this.S0 + this.z1 - this.z0 + this.lr * asin(cl((z - this.z1) / (this.znr - this.z1))) / HP : this.S0 + z - this.z0; }
  zS(S) { const e = this.S0 + this.z1 - this.z0; return S < this.S0 ? mix(this.z0, this.znf, cos(cl((S - this.cxf) / this.lf) * HP)) : S > e ? mix(this.z1, this.znr, sin(cl((S - e) / this.lr) * HP)) : S - this.S0 + this.z0; }
  uz(z) { return z < this.z0 ? 1 + acos(cl((z - this.z0) / (this.znf - this.z0))) / HP : z > this.z1 ? 3 + asin(cl((z - this.z1) / (this.znr - this.z1))) / HP : 2 + (z - this.z0) / (this.z1 - this.z0); }
  // pushed out round the wheels, and wherever the design asks for it
  puff(z, y) { let o = this.relief(z, y); for (const w of this.zw) { const d = hypot(z - w, y - this.cy) / this.ar; if (d < 1.5) o += this.flare * ss(1.40, 1.05, d); } return o; }
  arch(z) { let y = 0; for (const w of this.zw) { const d = z - w; if (abs(d) < this.ar) y = max(y, this.cy + sqrt(this.ar ** 2 - d * d)); } return y; }

  // the lower body. u: 0..1 nose, 1..2 its corner, 2..3 flank, 3..4 rear corner, 4..5 tail. v: sill to shoulder
  A(u, v, o) {
    const p = this.p, c = this.c, i = min(4, u | 0), t = u - i; let x, z, y, S, f = 0, r = 0, a = 0; const z0 = this.z0, z1 = this.z1;
    if (i === 0) { f = 1; } else if (i === 1) { a = t * HP; f = cos(a) ** 2; } else if (i === 3) { a = t * HP; r = sin(a) ** 2; } else if (i === 4) r = 1; const zs = i === 2 ? mix(z0, z1, t) : i === 1 ? mix(z0, this.znf, cos(a)) : i === 3 ? mix(z1, this.znr, sin(a)) : i < 2 ? z0 : z1;
    const lo = mix(mix((c.brk !== undefined && zs > c.brk) || zs > this.zw[1] ? this.sillR : zs < this.zw[0] ? this.sillF : this.gc, this.sillF, f), this.sillR, r), hi = i === 0 ? c.noseTop : i === 1 ? mix(c.noseTop, this.sh(z0), sin(a) ** 1.5) : this.sh(i > 2 ? this.z1 + (this.zr - this.z1) * (i === 3 ? t : 1) : zs); const yb = i > 0 && i < 4 ? max(lo, this.arch(zs)) : lo; y = mix(yb, hi, v); const q = cl((y - lo) / (hi - lo));
    const fl = this.flank(q) - (i > 0 && i < 4 ? this.puff(zs, y) : 0), nz = this.nose(q), tz = this.tail(q);
    if (i === 0) { x = t * this.cxf; z = this.zf + nz + p.bf * (x / this.hw) ** 2; S = x; } else if (i === 1) { const zz = this.zf + nz + p.bf * (this.cxf / this.hw) ** 2, xe = this.hs(z0) - fl; x = mix(this.cxf, xe, sin(a)); z = mix(z0, zz, cos(a)); S = this.cxf + this.lf * t; }
    else if (i === 2) { x = this.hs(zs) - fl; z = zs; S = this.Sz(zs); } else if (i === 3) { const zz = this.zr - tz - p.br * (this.cxr / this.hw) ** 2, xe = this.hs(z1) - fl; x = mix(this.cxr, xe, cos(a)); z = mix(z1, zz, sin(a)); S = this.Sz(z1) + this.lr * t; } else { x = (1 - t) * this.cxr; z = this.zr - tz - p.br * (x / this.hw) ** 2; S = this.Sz(z1) + this.lr + this.cxr - x; }
    o[0] = x; o[1] = y; o[2] = z; o[3] = S; return o;
  }
  // the cabin: 0..1 windscreen, 1..2 the pillar beside it, 2..3 side windows, 3..4 rear corner, 4..5 the back. v: shoulder to roof
  B(u, v, o) {
    const p = this.p, i = min(4, u | 0), t = u - i, tw = this.tum(v), g = this.q, wz = this.ws(v), bz = this.end !== undefined ? this.end + this.bk(v) * -1 : this.zr - this.bk(v); let x, z, S, a, base; const zA = wz + g.bow * .72 + g.r[1], xA = this.hs(zA) - tw, cxa = xA - g.r[0], rr = this.end !== undefined ? [.10, .10] : p.rr, zB = bz - (this.end !== undefined ? .03 : p.br) - rr[1], xB = this.hs(zB) - tw, cxb = xB - rr[0];
    if (i === 0) { x = t * cxa; z = wz + g.bow * .72 * (x / this.hw) ** 2; S = this.Sz(zA) - this.lb - (cxa - x); base = this.yc; } else if (i === 1) { a = t * HP; const zz = wz + g.bow * .72 * (cxa / this.hw) ** 2; x = cxa + g.r[0] * sin(a); z = mix(zA, zz, cos(a)); S = this.Sz(zA) - this.lb * (1 - t); base = mix(this.yc, this.sh(zA) - .012, sin(a)); }
    else if (i === 2) { z = mix(zA, zB, t); x = this.hs(z) - tw; S = this.Sz(z); base = this.sh(z) - .012; } else if (i === 3) { a = t * HP; const zz = bz - (this.end !== undefined ? .03 : p.br) * (cxb / this.hw) ** 2; x = cxb + rr[0] * cos(a); z = mix(zB, zz, sin(a)); S = this.Sz(zB) + (this.end !== undefined ? .16 : this.lr) * t; base = this.sh(min(this.zr, z + .05)) - .012; } else { x = (1 - t) * cxb; z = bz - (this.end !== undefined ? .03 : p.br) * (x / this.hw) ** 2; S = this.Sz(zB) + (this.end !== undefined ? .16 : this.lr) + cxb - x; base = this.sh(this.end !== undefined ? this.end : this.zr) - .012; }
    // the roof above this spot of the outline
    const v1 = 1, T = this.top_ ??= [0, 0]; this.rim(u, T); const y1 = this.R(T[0], T[1]); o[0] = x; o[1] = mix(base, y1, v); o[2] = z; o[3] = S; void v1; return o;
  }
  rim(u, o) { // the outline of the roof, seen from above
    const k = this.rk ??= new Map(), h = k.get(u); if (h) { o[0] = h[0]; o[1] = h[1]; return; } const p = this.p, i = min(4, u | 0), t = u - i, tw = this.tum(1), g = this.q, wz = this.ws(1), bz = this.end !== undefined ? this.end - this.bk(1) : this.zr - this.bk(1), e = this.end !== undefined, zA = wz + g.bow * .72 + g.r[1], xA = this.hs(zA) - tw, cxa = xA - g.r[0], rr = e ? [.10, .10] : p.rr, br = e ? .03 : p.br, zB = bz - br - rr[1], cxb = this.hs(zB) - tw - rr[0]; let x, z;
    if (i === 0) { x = t * cxa; z = wz + g.bow * .72 * (x / this.hw) ** 2; } else if (i === 1) { const a = t * HP; x = cxa + g.r[0] * sin(a); z = mix(zA, wz + g.bow * .72 * (cxa / this.hw) ** 2, cos(a)); } else if (i === 2) { z = mix(zA, zB, t); x = this.hs(z) - tw; } else if (i === 3) { const a = t * HP; x = cxb + rr[0] * cos(a); z = mix(zB, bz - br * (cxb / this.hw) ** 2, sin(a)); } else { x = (1 - t) * cxb; z = bz - br * (x / this.hw) ** 2; } k.set(u, [x, z]); o[0] = x; o[1] = z;
  }
  R(x, z) { return this.roof(z) - (this.c.crown ?? .045) * (x / this.hw) ** 2 * 1.6; }
  // the upper edge of the nose at x: how far forward, how high
  lip(x, o) { this.A(x <= this.cxf ? x / this.cxf : 1 + asin(cl((x - this.cxf) / (this.hs(this.z0) - this.flank(1) - this.cxf))) / HP, 1, o); return o; }
  // bonnet: across, along. It starts on the edge of the nose and rises over it
  H(s, w, o) { const xe = this.hs(mix(this.z0, this.zc, w)) - this.flank(1) - .003, x1 = this.cxf + (this.hs(this.z0) - this.flank(1) - this.cxf) * .93, x = s * mix(x1, xe, ss(0, .30, w)); this.lip(min(x, x1), o); const y0 = o[1], z0 = o[2], z = mix(z0, this.zc + .03 + this.q.bow * .72 * (x / this.hw) ** 2, w), e = min(this.sh(z), this.hood(z)), f = ss(.62, 1, s), y = mix(this.hood(z) - (this.c.hoodCrown ?? .02) * s * s, e, f * f) + (this.c.bulge?.(x, z) || 0) - .002, k = 1 - cl(w / .17); o[0] = x; o[1] = mix(y, y0, k * k * (2 - k)); o[2] = z; o[3] = z; return o; }
  D(s, w, o) { const T = [0, 0], u = 2 + w; this.rim(2, T); const zA = T[1]; this.rim(3, T); const zB = T[1], z = mix(zA, zB, w); this.rim(u, T); const xe = T[0] + .002; let x = s * xe; const g = this.ws(1) + this.q.bow * .72 * (x / this.hw) ** 2, e = this.end !== undefined, h = (e ? this.end - this.bk(1) : this.zr - this.bk(1)) - (e ? .03 : this.p.br) * (x / this.hw) ** 2, zz = w < .5 ? mix(g, z, ss(0, .16, w) + 0) : mix(z, h, ss(.84, 1, w)); o[0] = x; o[1] = this.R(x, zz); o[2] = zz; o[3] = zz; return o; }

  // ---- drawing board: a point on the car -> a dot on the sheet. 's' z,y flank  'r' x,y tail  'f' x,y nose  'w' x,v windscreen  'v' z,v cabin side by share of its height  'b' x,v back by share  't' x,z from above
  at(k, a, b) {
    const o = [0, 0, 0, 0], v = y => { // height -> A or B and its share
      return y; }; void v; if (k === 't') return [(b - this.zf) / this.c.L, -a]; if (k === 's') return [this.Sz(a), b]; if (k === 'f') return a <= this.cxf ? [a, b] : [this.cxf + this.lf * min(1, (a - this.cxf) / (this.hw - this.p.tf - this.cxf)), b];
    if (k === 'r') { const top = this.sh(this.zr) - .012; if (b <= top) return a <= this.cxr ? [this.St - a, b] : [this.St - this.cxr - this.lr * min(1, (a - this.cxr) / (this.hw - this.p.tr - this.cxr)), b]; this.rim(5, this.top_ ??= [0, 0]); const y1 = this.R(0, this.top_[1]); return this.at('b', a, (b - top) / (y1 - top)); }
    if (k === 'w' || k === 'b') { const e = k === 'w', f = u => { this.B(u, b, o); return o[0]; }; const x1 = f(e ? 1 : 4); let u; if (a <= x1) u = e ? a / x1 : 5 - a / x1; else { let lo = e ? 1 : 3, hi = e ? 2 : 4; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, q = f(m); (e ? q < a : q > a) ? lo = m : hi = m; } u = (lo + hi) / 2; } this.B(u, b, o); return [o[3], o[1]]; }
    if (k === 'v') { this.B(2, b, o); const zA = o[2]; this.B(3, b, o); const u = 2 + cl((a - zA) / (o[2] - zA)); this.B(u, b, o); return [this.Sz(a), o[1]]; } throw new Error('at ' + k);
  }
  uv(S, y) { return [S / this.St, y / SHEET.Y * SHEET.side / SHEET.h]; }
  uvTop(x, z) { return [(z - this.zf) / this.c.L, (SHEET.side + abs(x) / this.hw * (SHEET.top - 4)) / SHEET.h]; }

  // ---- the surface at a given fineness: the same corners in the same order for every car, so that all of them can share one list of triangles.
  // f: F nose and tail, C corner to wheel, W round a wheel, M between the wheels, K corners of the cabin, side its windows, rowsA, rowsB, H bonnet, D roof, Q boot lid, hem
  cols(f) { const span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + 1) / n), [w0, w1] = this.zw, R = this.ar, e = R * 1.0002, i = R * .9998, ring = w => Array.from({ length: f.W + 1 }, (_, k) => this.uz(w - cos(PI * k / f.W) * i)); const a = this.uz(w0 - e), b = this.uz(w0 + e), c = this.uz(w1 - e), d = this.uz(w1 + e); const mid = this.c.brk === undefined || f.M < 2 ? span(b, c, f.M + 1) : [...span(b, this.uz(this.c.brk - .004), f.M - 1), this.uz(this.c.brk + .004), c]; return [0, ...span(0, 1, f.F), ...span(1, a, f.C), ...ring(w0), b, ...mid, ...ring(w1), d, ...span(d, 4, f.C), ...span(4, 5, f.F)]; }
  skin(f) {
    const P = [], N = [], U = [], O = [], R = [], I = [], a = [0, 0, 0, 0], b = [0, 0, 0, 0], c = [0, 0, 0, 0], d = [0, 0, 0, 0], e = 1.5e-3, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), low = y => mix(.30, 1, ss(this.gc - .10, .62, y));
    // F: the surface, part: 0 wrapped round, 1 seen from above, 2 what is black underneath
    const grid = (F, us, vs, part, ao) => { const base = P.length / 3, w = vs.length; for (const u of us) for (const v of vs) { F(u, v, a); const x = a[0], y = a[1], z = a[2], S = a[3], u0 = max(us[0], u - e * 4), u1 = min(us[us.length - 1], u + e * 4), v0 = max(vs[0], v - e * 3), v1 = min(vs[w - 1], v + e * 3); F(u1, v, a); F(u0, v, b); F(u, v1, c); F(u, v0, d); let nx = (a[2] - b[2]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[2] - d[2]), ny = (a[0] - b[0]) * (c[2] - d[2]) - (a[2] - b[2]) * (c[0] - d[0]), nz = (a[1] - b[1]) * (c[0] - d[0]) - (a[0] - b[0]) * (c[1] - d[1]); const l = hypot(nx, ny, nz) || 1; if (x < 1e-5) nx = 0; P.push(x, y, z); N.push(nx / l, ny / l, nz / l); U.push(...(part ? this.uvTop(x, z) : this.uv(S, y))); O.push(ao ? ao(x, y, z, u, v) : low(y)); R.push(part); }
      for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < w - 1; j++) { const p = base + i * w + j, q = p + w; I.push(p, q + 1, q, p, p + 1, q + 1); } };
    const cols = this.cols(f), none = !this.c.deck, zK = this.end ?? this.zr - .08;
    grid((u, v, o) => this.A(u, v, o), cols, f.rowsA, 0);
    grid((u, v, o) => this.B(u, v, o), [0, ...span(0, 1, f.F).slice(1), ...span(1, 2, f.K).slice(1), ...span(2, 3, f.side).slice(1), ...span(3, 4, f.K).slice(1), ...span(4, 5, f.F).slice(1)], f.rowsB, 0, (x, y, z, u, v) => mix(.72, 1, ss(0, .12, v)));
    grid((s, w, o) => this.H(s, w, o), span(0, 1, f.H[0]), span(0, 1, f.H[1]).map(w => w ** (f.H[1] > 2 ? 1.6 : 1)), 1, (x, y, z, s, w) => mix(1, .62, ss(.86, 1, w))); grid((s, w, o) => this.D(s, w, o), span(0, 1, f.D[0]), span(0, 1, f.D[1]), 4, () => 1);
    if (f.Q && this.c.bed) { // an open bed: floor, walls and rim
      const b = this.c.bed, q = f.Q[0] > 2, zA = this.end + .02, zB = this.zr - (b.t ?? .10), pl = (x, L) => { let i = 0; while (i < L.length - 2 && x > L[i + 1][0]) i++; const [a, u] = L[i], [c, v] = L[i + 1]; return u + (v - u) * cl((x - a) / (c - a)); }; grid((s, w, o) => { const z = q ? pl(w, [[0, zA], [.25, zA + .03], [.75, zB - .03], [1, zB]]) : mix(zA, zB, w), top = this.sh(z) - .004, X = this.hs(z) - this.flank(1) - .003, wall = q ? min(pl(w, [[0, 0], [.25, 1], [.75, 1], [1, 0]]), pl(s, [[0, 1], [.334, 1], [.667, 0], [1, 0]])) : 1; o[0] = q ? pl(s, [[0, 0], [.334, X - (b.w ?? .09)], [.667, X - (b.w ?? .09) + .012], [1, X]]) : s * X; o[1] = q ? mix(top, b.y, wall) : top - .10; o[2] = z; o[3] = 0; }, span(0, 1, f.Q[0]), span(0, 1, f.Q[1]), 3, (x, y, z) => mix(.35, .9, ss(b.y, this.sh(z), y))); }
    else if (f.Q) grid((s, w, o) => { const z = mix(zK - .55, this.zr - this.tail(1) - .004 - this.p.br * (s * this.cxr / this.hw) ** 2, w), x = s * (this.hs(z) - this.flank(1) - .004 - .05 * ss(.8, 1, w)); o[0] = none ? 0 : x; o[1] = none ? .6 : this.sh(z) - .012 + (this.c.crownK ?? .012) * (1 - s * s); o[2] = none ? 0 : z; o[3] = 0; }, span(0, 1, f.Q[0]), span(0, 1, f.Q[1]), 1, (x, y, z, s, w) => mix(.7, 1, ss(.3, .55, w)));
    // turned under: the lip of the bumpers and sills, and the housing of the wheels
    if (f.hem) { const base = P.length / 3; for (const u of cols) { this.A(u, 0, a); const z = cl(a[2], this.zf + .5, this.zr - .5), wh = this.arch(this.zS(a[3])) > 0 && u > 1 && u < 4 && a[1] > this.cy - .01, k = wh ? .27 : .09; let dx = max(0, a[0] - .35) - a[0], dz = z - a[2]; if (u > 1 && u < 4) dz *= .3; const l = hypot(dx, dz) || 1; if (wh) { dx = -1; dz = 0; } else { dx /= l; dz /= l; } P.push(a[0], a[1], a[2], a[0] + dx * k, a[1] + (wh ? 0 : .025), a[2] + dz * k); const w = this.zw[a[2] > 0 ? 1 : 0], ny = wh ? this.cy - a[1] : -1, nz = wh ? w - a[2] : 0, m = hypot(ny, nz) || 1; N.push(0, ny / m, nz / m, 0, ny / m, nz / m); U.push(0, 0, 0, 0); O.push(wh ? .5 : .3, wh ? .12 : .1); R.push(2, 2); } for (let i = 0; i < cols.length - 1; i++) { const p = base + i * 2, q = p + 2; I.push(p, q, q + 1, p, q + 1, p + 1); }
      // no looking through the wheel housings, nor up through the floor
      const q = P.length / 3, x = this.hw - .30, tray = this.c.brk !== undefined, y0 = tray ? this.gc + .02 : this.sillR + .02, y1 = min(this.cy + this.ar + .02, .86), z0 = this.zw[0] - this.ar * .96, z1 = this.zw[1] + (tray ? .12 : this.ar * .96); P.push(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0, 0, y0, z0, 0, y0, z1); N.push(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, -1, 0, 0, -1, 0); U.push(...Array(12).fill(0)); O.push(.06, .06, .10, .10, .08, .08); R.push(2, 2, 2, 2, 2, 2); I.push(q, q + 2, q + 1, q, q + 3, q + 2, q, q + 1, q + 5, q, q + 5, q + 4); }
    return { P, N, U, O, R, I };
  }
  // a spot on the flank or the cabin side, and which way it faces
  spot(z, y) { const o = [0, 0, 0, 0], u = 2 + cl((z - this.z0) / (this.z1 - this.z0)), hi = this.sh(z); if (y <= hi) { const lo = max(this.gc, this.arch(z)); this.A(u, (y - lo) / (hi - lo), o); return [o[0], o[1], o[2]]; } let v = .5; for (let i = 0; i < 16; i++) { this.B(2, v, o); const a = o[2]; this.B(3, v, o); const k = 2 + cl((z - a) / (o[2] - a)); this.B(k, v, o); v = cl(v + (y - o[1]) / (this.c.H - hi)); } return [o[0], o[1], o[2]]; }
  // the same on the tail (sg 1) or the nose (sg -1): x, y -> z
  face(x, y, sg) { const o = [0, 0, 0, 0], F = (u, v) => { sg > 0 ? this.A(u, v, o) : this.A(u, v, o); }, hi = sg > 0 ? this.sh(this.zr) - .012 : this.c.noseTop, lo = sg > 0 ? this.sillR : this.sillF; if (y <= hi) { const X = abs(x), cx = sg > 0 ? this.cxr : this.cxf; let u; if (X <= cx) u = sg > 0 ? 5 - X / cx : X / cx; else { let a = sg > 0 ? 3 : 1, b = a + 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; F(m, (y - lo) / (hi - lo)); (sg > 0 ? o[0] > X : o[0] < X) ? a = m : b = m; } u = (a + b) / 2; } F(u, (y - lo) / (hi - lo)); return o[2]; } this.rim(5, this.top_ ??= [0, 0]); const y1 = this.R(0, this.top_[1]), v = (y - hi) / (y1 - hi); this.B(5, v, o); return o[2]; }
}
