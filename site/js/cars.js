// Bus AKAP, elf, angkot, pick up, and three everyday family cars: an MPV, a hatchback and an LCGC. Original shapes, no badges.
import { Matrix4 } from '../vendor/three.min.js';
import { Geo, M, tone } from './geo.js';
import { BLK, DRK, CHA, RUB, CHR, STE, GLS, WHT, RED, BODY, TRIM, NAT, CREAM, HEAD, TAIL, BRAKE, AMBL, AMBR, MARK } from './trucks.js';
export { wheel } from './trucks.js';

const PAINT = M(0xffffff, .2, 0, 'paint', { t: 2 }), PIC = M(0xffffff, .6), GLOSS = M(0x101317, .12), WIN = M(0x0d1217, .05, 0, 'paint', { k: 6, w: 1 }), S = (x, z, r, kind) => ({ x, z, r, kind }), flipX = new Matrix4().makeScale(-1, 1, 1);
const lerp = (a, b, t) => a + (b - a) * t;

// thin strip lying on a flank; y0(z), y1(z)
function ribbon(g, X, z0, z1, n, f, m) { for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), b = lerp(z0, z1, (i + 1) / n), [p, q] = f(a), [r, s] = f(b); if (q - p < .002 && s - r < .002) continue; g.quad([[X, p, a], [X, q, a], [X, s, b], [X, r, b]], m); } }
// a real wheel housing: body corners around the opening, dark liner behind it. The shell leaves the rectangle [z-a,z+a] x [y0,y1] open.
function arch(g, X, z, r, a, y0, y1, m = BODY, cy = .30) {
  const n = 9, P = i => { const t = Math.PI * i / n; return [z + Math.cos(t) * r, cy + Math.sin(t) * r]; }, arc = Array.from({ length: n + 1 }, (_, i) => P(i)); g.use(m);
  for (const sg of [1, -1]) { const pts = sg > 0 ? arc.slice(0, (n >> 1) + 2) : arc.slice(n >> 1).reverse(); for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], C = [z + sg * a, y1]; const t = [[X, ...rev(A)], [X, ...rev(B)], [X, ...rev(C)]]; tri3(g, t, sg > 0); } tri3(g, [[X, y0, z + sg * a], [X, ...rev(pts[0])], [X, y1, z + sg * a]], sg > 0); tri3(g, [[X, y0, z + sg * a], [X, y0, pts[0][0]], [X, ...rev(pts[0])]], sg > 0); }
  { const e = arc[n >> 1], f = arc[(n >> 1) + 1]; tri3(g, [[X, ...rev(e)], [X, y1, z - a], [X, y1, z + a]], true); }
  g.use(DRK); for (let i = 0; i < n; i++) { const A = arc[i], B = arc[i + 1]; g.quad([[X, A[1], A[0]], [X - .34, A[1], A[0]], [X - .34, B[1], B[0]], [X, B[1], B[0]]]); } g.slab(X - .36, y0, z - r, X - .34, cy + r, z + r);
  g.use(BLK); for (let i = 0; i < n; i++) { const A = arc[i], B = arc[i + 1], o = (p, k) => [z + (p[0] - z) * k, cy + (p[1] - cy) * k]; const a1 = o(A, 1.055), b1 = o(B, 1.055); g.quad([[X + .008, A[1], A[0]], [X + .008, B[1], B[0]], [X + .008, b1[1], b1[0]], [X + .008, a1[1], a1[0]]]); }
}
const rev = p => [p[1], p[0]];
function tri3(g, t) { const [a, b, c] = t, nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); const v = t.map(p => g.vert(p[0], p[1], p[2], 1, 0, 0, p[2], -p[1])); nx > 0 ? g.tri(...v) : g.tri(v[0], v[2], v[1]); }

// ------------------------------------------------------------------ passenger cars from a few key dimensions
function car(c) {
  const g = new Geo(c.seed), hw = c.W / 2, zf = -c.L / 2, zr = c.L / 2, gc = .20, half = (z, k, belt, top, xr, cabin) => ({ z, p: cabin ? [[0, gc], [.86 * k, gc], [.965 * k, gc + .11], [k, Math.min(.46, belt - .16)], [k * 1.0, Math.min(.74, belt - .06)], [k * .982, belt], [k * .935, belt + .035], [xr, top - .085], [xr * .93, top - .028], [xr * .55, top - .004], [0, top]] : [[0, gc], [.86 * k, gc], [.965 * k, gc + .11], [k, Math.min(.46, top - .16)], [k, Math.min(.74, top - .09)], [k * .975, top - .055], [k * .93, top - .028], [k * .80, top - .010], [k * .60, top - .002], [k * .3, top + .004], [0, top + .006]] });
  const H = c.H, xr = c.roof * hw, b0 = c.belt0, b1 = c.belt1, bz = z => lerp(b0, b1, (z - c.cowl) / (c.roofEnd - c.cowl)), mid = (c.cowl + c.ws) / 2;
  const sec = [half(zf, hw * .80, 0, .54), half(zf + .05, hw * .90, 0, .66), half(zf + .16, hw * .962, 0, c.hf), half(zf + .42, hw * .995, 0, c.hf + .055), half(c.cowl, hw, 0, c.hc), half(mid, hw, bz(mid), lerp(c.hc, H - .05, .53), xr * 1.06, 1), half(c.ws, hw, bz(c.ws), H - .045, xr * 1.0, 1), half(c.ws + .32, hw, bz(c.ws + .32), H, xr, 1)];
  for (const z of c.pillars) sec.push(half(z - .035, hw, bz(z), H - (z > .8 ? .012 : 0), xr, 1), half(z + .035, hw, bz(z), H - (z > .8 ? .014 : 0), xr, 1));
  sec.push(half(c.roofEnd, hw * .995, b1, H - .035, xr * .985, 1), half(c.tail - .02, hw * .985, b1 - .02, b1 + .055, hw * .86, 1), half(c.tail + .035, hw * .98, .80, .92, hw * .84, 1), half(zr - .03, hw * .955, .56, .66, hw * .84, 1), half(zr, hw * .90, .50, .585, hw * .80, 1));
  const A = c.r * 1.19, ha = A + .05, wells = [c.zfw, c.zrw]; for (const z0 of wells) for (const z of [z0 - ha, z0 + ha]) { let i = sec.findIndex(s => s.z > z); const p = sec[i - 1], q = sec[i], t = (z - p.z) / (q.z - p.z); sec.splice(i, 0, { z, p: p.p.map((a, k) => [lerp(a[0], q.p[k][0], t), lerp(a[1], q.p[k][1], t)]) }); }
  const at = z => sec.findIndex(s => s.z > z - 1e-6), IW = at(c.cowl), IG = at(c.ws), IR = at(c.roofEnd), PL = c.pillars.map(z => at(z - .035)), well = i => wells.some(z => sec[i].z > z - ha - 1e-4 && sec[i + 1].z < z + ha + 1e-4), PB = GLOSS, B = PAINT; g.loft(sec, (i, j) => { if (j >= 1 && j < 4 && well(i)) return null; if (j < 2) return BLK; if (i >= IW && i < IG && j >= 7) return GLS; if (i >= IR && sec[i + 1].z < c.tail + .001 && j >= 7) return j === 7 ? B : GLS; if (i >= IW && i < IG) return j === 6 ? PB : B; if (j === 6 && i >= IG && i < IR) return PL.some(k => i >= k && sec[i].z < sec[k].z + .069) ? PB : GLS; if (j === 5 && i >= IG && i < IR) return BLK; return B; }, { front: BLK, back: B });
  g.mirrorX((g, m) => {
    const X = hw; for (const z of wells) arch(g, X * .996, z, A, ha, gc + .02, .74, PAINT);
    g.use(BLK); for (const z of c.doors) g.slab(X - .006, .30, z - .004, X + .0015, bz(z) - .01, z + .004); g.slab(X - .004, .245, c.zfw + c.r * 1.3, X + .012, .315, c.zrw - c.r * 1.3); // gaps, sill
    for (const z of c.handles) g.use(c.blackHandle ? BLK : BODY).at(X + .010, .84, z, q => q.box(.024, .028, .16, { b: .008 }));
    g.use(BLK).at(X + .02, bz(c.ws) + .03, c.ws + .02, q => q.box(.08, .03, .05)); g.use(BODY).at(X + .115, bz(c.ws) + .085, c.ws - .01, q => q.box(.17, .125, .10, { b: .04 })); g.use(CHR).at(X + .115, bz(c.ws) + .085, c.ws + .042, q => q.box(.135, .095, .004)); g.use(m > 0 ? AMBR : AMBL).at(X + .16, bz(c.ws) + .07, c.ws - .058, q => q.box(.07, .014, .01));
    // face: lamp, indicator, fog
    g.use(BLK).at(X * .80, c.hf - .10, zf + .115, [0, -.36, 0], q => q.box(.36, .16, .10, { b: .03 })); g.use(HEAD).at(X * .80, c.hf - .10, zf + .085, [0, -.36, 0], q => q.box(.31, .115, .10, { b: .03 })); g.use(m > 0 ? AMBR : AMBL).at(X * .97, c.hf - .10, zf + .20, [0, -.9, 0], q => q.box(.13, .09, .06, { b: .02 })); g.use(BLK).at(X * .74, .38, zf + .01, q => q.box(.22, .13, .06, { b: .02 })); g.use(CHR).at(X * .74, .38, zf - .022, q => q.cyl(.035, .035, .01, 12, { ax: 'z' }));
    c.lamp(g, m, X); g.use(RED).at(X * .74, .40, zr + .004, q => q.box(.16, .04, .012, { b: .004 }));
  });
  g.use(BLK).at(0, c.hf - .11, zf + .035, q => q.box(hw * 1.12, .12, .07, { b: .02 })); g.use(CHR).at(0, c.hf - .075, zf + .003, q => q.box(hw * 1.05, .016, .02)); g.use(BLK).at(0, .36, zf - .002, q => q.box(hw * 1.0, .16, .04, { b: .015 }));
  g.use(PIC).at(0, .47, zf - .012, [0, Math.PI, 0], q => q.pic(.43, .135, 2));
  // tail: plate, garnish, spoiler, wiper, bumper insert, exhaust
  g.use(BLK).at(0, c.py, c.tail + .035 + (c.py < .75 ? .06 : 0), q => q.box(.62, .19, .05, { b: .012 })); g.use(PIC).at(0, c.py - .012, c.tail + .062 + (c.py < .75 ? .06 : 0), q => q.pic(.43, .135, 2)); g.use(c.garnish || CHR).at(0, c.py + .115, c.tail + .055 + (c.py < .75 ? .06 : 0), q => q.box(.66, .035, .03, { b: .008 }));
  g.use(BODY).at(0, H - .025, c.roofEnd + .07, [.10, 0, 0], q => q.box(xr * 1.82, .035, .22, { b: .014 })); g.use(BRAKE).at(0, H - .045, c.roofEnd + .175, q => q.box(.30, .016, .012)); g.use(BLK).at(0, .33, zr - .02, q => q.box(hw * 1.5, .17, .07, { b: .02 })); g.at(.10, b1 + .14, (c.roofEnd + c.tail) / 2 + .16, [-.62, 0, .15], q => q.box(.34, .012, .014));
  g.use(PIC).at(-.02, lerp(b1, H, .48), lerp(c.tail, c.roofEnd, .48) + .012, [-Math.atan2(c.tail - c.roofEnd, H - b1), 0, 0], q => q.pic(.92, .20, 1)); g.use(STE).at(-.45, .235, zr + .01, q => q.cyl(.025, .025, .12, 10, { ax: 'z' })); g.use(BLK).at(0, H + .06, c.roofEnd - .12, [.7, 0, 0], q => q.box(.010, .16, .010));
  c.extra?.(g);
  return { geo: g, len: c.L, wid: c.W + .06, hgt: H, wheels: [S(hw - .115, c.zfw, c.r, 'c'), S(hw - .115, c.zrw, c.r, 'c')], art: 'glass', name: c.name };
}

// seven-seat family MPV, the "mobil sejuta umat" class
export const mpv = () => car({ name: 'MPV', seed: 31, L: 4.20, W: 1.68, H: 1.69, roof: .77, hf: .84, hc: 1.03, cowl: -1.12, ws: -.42, belt0: .98, belt1: 1.05, roofEnd: 1.70, tail: 1.98, pillars: [.28, 1.12], doors: [-.72, .28, 1.05], handles: [.12, .92], zfw: -1.36, zrw: 1.27, r: .315, py: .86,
  lamp: (g, m, X) => { g.use(BLK).at(X * .905, .865, 1.955, [0, .55, 0], q => q.box(.20, .40, .12, { b: .03 })); g.use(TAIL).at(X * .905, .94, 1.972, [0, .55, 0], q => q.box(.17, .21, .12, { b: .035 })); g.use(m > 0 ? AMBR : AMBL).at(X * .905, .785, 1.972, [0, .55, 0], q => q.box(.165, .075, .12, { b: .02 })); g.use(WHT).at(X * .905, .71, 1.972, [0, .55, 0], q => q.box(.16, .05, .115, { b: .02 })); },
  extra: g => { g.mirrorX(g => g.use(BLK).tube([[.57, 1.68, -.15], [.57, 1.735, -.02], [.57, 1.735, 1.35], [.57, 1.68, 1.5]], .014, 6)); } });
// small city hatchback
export const hatch = () => car({ name: 'Hatchback', seed: 32, L: 3.72, W: 1.68, H: 1.49, roof: .74, hf: .80, hc: .98, cowl: -.92, ws: -.18, belt0: .94, belt1: 1.05, roofEnd: 1.28, tail: 1.70, pillars: [.34, 1.02], doors: [-.55, .34, 1.02], handles: [.20, .88], zfw: -1.14, zrw: 1.20, r: .305, py: .80,
  garnish: BLK, lamp: (g, m, X) => { g.use(TAIL).at(X * .845, .955, 1.70, [0, .42, 0], q => q.box(.27, .13, .10, { b: .035 })); g.at(X * .955, .86, 1.63, [0, .9, 0], q => q.box(.12, .22, .06, { b: .025 })); g.use(m > 0 ? AMBR : AMBL).at(X * .78, .93, 1.755, [0, .35, 0], q => q.box(.09, .05, .04, { b: .015 })); } });
// low-cost seven-seater, taller tail and wide lamps
export const lcgc = () => car({ name: 'LCGC', seed: 33, L: 4.06, W: 1.655, H: 1.60, roof: .765, hf: .82, hc: 1.0, cowl: -1.10, ws: -.42, belt0: .96, belt1: 1.03, roofEnd: 1.60, tail: 1.90, pillars: [.24, 1.06], doors: [-.74, .24, .98], handles: [.10, .84], zfw: -1.30, zrw: 1.22, r: .30, py: .62, blackHandle: true,
  lamp: (g, m, X) => { g.use(TAIL).at(X * .82, .93, 1.895, [0, .38, 0], q => q.box(.33, .15, .11, { b: .035 })); g.use(m > 0 ? AMBR : AMBL).at(X * .965, .92, 1.79, [0, .95, 0], q => q.box(.13, .10, .06, { b: .02 })); g.use(CHR).at(X * .3, .97, 1.945, q => q.box(X * .66, .03, .02)); } });

// ------------------------------------------------------------------ bus AKAP, long-distance coach
export function bus() {
  const g = new Geo(41), hw = 1.25, H = 3.62, gc = .36, P = (z, k, y0, t, r = .24) => ({ z, p: [[0, y0], [k * .90, y0], [k, y0 + .12], [k, 1.10], [k, 1.72], [k, 2.92], [k * .995, t - r], [k - r * .30, t - r * .30], [k - r, t], [0, t + .03]] });
  const sec = [P(-6.0, 1.10, .50, 3.30, .30), P(-5.94, 1.18, .42, 3.46, .28), P(-5.80, 1.235, gc, 3.57), P(-5.45, hw, gc, H), P(-4.42, hw, gc, H), P(-3.08, hw, gc, H), P(-.6, hw, gc, H), P(2.68, hw, gc, H), P(4.02, hw, gc, H), P(5.55, hw, gc, H), P(5.86, 1.235, gc + .02, 3.58), P(5.97, 1.19, .44, 3.50, .27), P(6.0, 1.14, .48, 3.42, .27)];
  g.loft(sec, (i, j) => j < 1 ? BLK : (i === 4 || i === 7) && (j === 1 || j === 2) ? null : j === 4 && i >= 2 && i < 9 ? GLS : BODY, { front: BODY, back: BODY });
  // front glass wraps the nose
  g.use(GLOSS).at(0, 2.18, -6.012, [0, 0, 0], q => q.box(2.16, 1.96, .02, { b: .008 })); g.use(GLS).at(0, 2.05, -6.026, q => q.box(2.06, 1.55, .01)); g.use(PIC).at(0, 3.02, -6.027, [0, Math.PI, 0], q => q.pic(1.7, .24, 3)); g.use(BLK); for (const x of [-.4, .55]) g.at(x, 1.42, -6.04, [0, 0, x > 0 ? 1.2 : 1.25], q => q.box(.03, .85, .012));
  g.use(PIC).at(0, .62, -6.02, [0, Math.PI, 0], q => q.pic(.46, .145, 2)); g.use(BLK).at(0, .86, -6.0, q => q.box(1.3, .12, .04, { b: .01 }));
  g.mirrorX((g, m) => {
    g.use(BLK).at(.86, .88, -5.985, [0, -.10, 0], q => q.box(.46, .22, .08, { b: .04 })); g.use(HEAD).at(.84, .88, -6.02, [0, -.10, 0], q => q.box(.36, .14, .05, { b: .03 })); g.use(m > 0 ? AMBR : AMBL).at(1.10, .88, -5.94, [0, -.9, 0], q => q.box(.13, .12, .05, { b: .02 }));
    g.use(BODY).tube([[1.05, 3.30, -5.85], [1.30, 3.34, -6.12], [1.46, 3.05, -6.26], [1.47, 2.75, -6.25]], .045, 8); g.use(BLK).at(1.47, 2.52, -6.24, q => q.box(.20, .52, .10, { b: .04 })); // mirrors like horns
    const X = hw + .003; ribbon(g, X, -5.4, 5.5, 26, z => { const t = (z + 5.4) / 10.9, a = .42 + .95 * t * t, b = a + .16 + .62 * Math.sin(t * 2.6) * t; return [a, Math.min(b, 1.70)]; }, TRIM); ribbon(g, X + .001, -5.4, 5.5, 26, z => { const t = (z + 5.4) / 10.9, a = .42 + .95 * t * t; return [a - .10 * t - .02, a - .035]; }, tone(TRIM, .45)); ribbon(g, X, 2.4, 5.5, 14, z => { const t = (z - 2.4) / 3.1; return [lerp(2.95, 1.75, t), lerp(2.95, 3.32, t)]; }, TRIM);
    g.use(BLK); for (const z of [-3.0, -1.3, .4, 2.1, 3.8]) g.slab(hw, 1.74, z - .012, hw + .004, 2.90, z + .012); g.slab(hw - .004, 1.02, -4.0, hw + .003, 1.032, 5.4); for (const z of [-1.9, -.7, .5, 1.7]) g.slab(hw - .004, .42, z, hw + .003, 1.02, z + .012);
    for (const z of [-3.75, 3.35]) arch(g, hw, z, .575, .67, .48, 1.10, BODY, .48);
    // tail lamps: a column each side
    g.use(GLOSS).at(1.03, 1.30, 5.985, [0, .22, 0], q => q.box(.26, 1.02, .06, { b: .03 })); g.use(TAIL).at(1.03, 1.60, 6.01, [0, .22, 0], q => q.box(.20, .26, .05, { b: .03 })); g.use(BRAKE).at(1.03, 1.29, 6.01, [0, .22, 0], q => q.box(.20, .24, .05, { b: .03 })); g.use(m > 0 ? AMBR : AMBL).at(1.03, .99, 6.01, [0, .22, 0], q => q.box(.20, .18, .05, { b: .03 })); g.use(RED).at(.86, .60, 6.03, q => q.box(.30, .05, .01));
  });
  // left-hand doors
  for (const z of [-4.75, 5.0]) { g.use(GLS).at(-hw - .004, 1.62, z, q => q.box(.012, 2.10, .74, { b: .003 })); g.use(BLK).at(-hw - .006, 1.62, z, q => q.box(.014, 2.12, .02)); for (const d of [-.39, .39]) g.at(-hw - .004, 1.62, z + d, q => q.box(.012, 2.24, .03)); }
  // rear: window, name panel, engine louvres, bumper
  g.use(GLOSS).at(0, 2.72, 6.0, [-.03, 0, 0], q => q.box(1.98, .98, .03, { b: .02 })); g.use(GLS).at(0, 2.72, 6.018, [-.03, 0, 0], q => q.box(1.86, .86, .01)); g.use(PIC).at(0, 1.92, 6.012, q => q.pic(1.78, .44, 1)); g.use(TRIM).at(0, 1.56, 6.004, q => q.box(1.62, .10, .012)); g.use(BLK).at(0, 1.18, 6.0, q => q.box(1.42, .52, .03, { b: .015 })); g.use(DRK); for (let i = 0; i < 6; i++) g.at(0, .98 + i * .082, 6.02, [.5, 0, 0], q => q.box(1.36, .012, .05));
  g.use(BODY).at(0, .60, 5.99, q => q.box(2.30, .30, .16, { b: .05 })); g.use(BLK).at(0, .43, 5.99, q => q.box(2.1, .10, .14)); g.use(PIC).at(0, .80, 6.045, q => q.pic(.46, .145, 2)); g.at(.0, 3.33, 5.985, [-.03, 0, 0], q => q.pic(1.5, .17, 4)); g.use(STE).at(-.8, .40, 6.05, q => q.cyl(.05, .05, .16, 12, { ax: 'z' })); g.use(BRAKE).at(0, 3.24, 6.0, q => q.box(.5, .025, .02));
  // roof
  g.use(BODY).at(0, H + .13, .6, q => q.box(1.76, .24, 2.9, { b: .09 })); g.use(BLK).at(0, H + .13, .6, q => q.box(1.5, .245, 2.4)); g.use(BODY).at(0, H + .08, -3.4, q => q.box(.7, .12, .7, { b: .04 })); g.use(CHA).at(0, .62, 0, q => q.box(1.9, .4, 10.6, { s: 1.5 })); g.use(RUB); for (const s of [-1, 1]) g.at(s * .92, .45, 4.15, q => q.box(.5, .5, .015));
  return { geo: g, len: 12.05, wid: 2.56, hgt: 3.75, wheels: [S(1.09, -3.75, .5, 'f'), S(.95, 3.35, .5, 'r')], art: 'bus', name: 'Bus AKAP' };
}

// ------------------------------------------------------------------ one-box vans share a hull
function van(c) {
  const g = new Geo(c.seed), hw = c.W / 2, H = c.H, gc = .24, zf = -c.L / 2, zr = c.L / 2, P = (z, k, y0, belt, t, xr, r = .10) => ({ z, p: [[0, y0], [k * .9, y0], [k, y0 + .10], [k, .62], [k * .995, belt], [lerp(k, xr, .10), belt + .05], [xr, t - r], [xr - r * .28, t - r * .3], [xr - r, t], [0, t + .02]] });
  const bl = c.belt, xr = hw * c.roof, sec = [P(zf, hw * .86, .34, .70, .86, hw * .80, .06), P(zf + .05, hw * .93, .28, .78, .96, hw * .86, .06), P(zf + .20, hw * .985, gc, bl - .05, c.hood, hw * .90, .06), P(c.cowl, hw, gc, bl, c.hood + .06, hw * .90, .06), P(lerp(c.cowl, c.ws, .5), hw, gc, bl, lerp(c.hood + .06, H - .03, .54), lerp(hw * .9, xr, .5), .09), P(c.ws, hw, gc, bl, H - .03, xr), P(c.ws + .3, hw, gc, bl, H, xr)];
  const ha = c.r * 1.2 + .05, wells = c.cutBack ? [c.zfw] : [c.zfw, c.zrw]; for (const z of c.st) sec.push(P(z, hw, gc, bl, H, xr)); if (c.cutBack === undefined) sec.push(P(zr - .16, hw, gc, bl, H - .02, xr), P(zr - .03, hw * .985, gc + .02, bl, H - .10, xr * .97), P(zr, hw * .95, gc + .06, bl, H - .16, xr * .94));
  const key = sec.map(s => s.z); for (const z0 of wells) for (const z of [z0 - ha, z0 + ha]) { const i = sec.findIndex(s => s.z > z), p = sec[i - 1], q = sec[i], t = (z - p.z) / (q.z - p.z); sec.splice(i, 0, { z, p: p.p.map((a, k) => [lerp(a[0], q.p[k][0], t), lerp(a[1], q.p[k][1], t)]) }); }
  const orig = i => key.findLastIndex(z => z <= sec[i].z + 1e-6), well = i => wells.some(z => sec[i].z > z - ha - 1e-4 && sec[i + 1].z < z + ha + 1e-4), last = key.length - (c.cutBack ? 0 : 3);
  g.loft(sec, (i, j) => { const o = orig(i); if (j >= 1 && j < 3 && well(i)) return null; if (j < 1) return BLK; if (o >= 3 && o < 5 && j >= 6) return GLS; if (j === 5 && o >= 5 && o < last) return c.win(o - 5) ? GLS : BODY; if (j === 5 && o >= 3 && o < 5) return GLOSS; return BODY; }, { front: BODY, back: c.cutBack ? BODY : BODY });
  g.mirrorX((g, m) => {
    for (const z of wells) arch(g, hw, z, c.r * 1.2, ha, gc + .08, .62 + .0, BODY, c.r - .01); g.use(BLK).at(hw * .74, .70, zf - .002, q => q.box(.30, .17, .05, { b: .02 })); g.use(HEAD).at(hw * .74, .70, zf - .018, q => q.box(.26, .13, .05, { b: .025 })); g.use(m > 0 ? AMBR : AMBL).at(hw * .74, .565, zf - .004, q => q.box(.22, .055, .05, { b: .01 }));
    g.use(BLK).tube([[hw, bl + .10, c.ws - .22], [hw + .14, bl + .20, c.ws - .30]], .012, 6); g.at(hw + .16, bl + .22, c.ws - .30, q => q.box(.13, .21, .06, { b: .02 })); g.use(BLK); for (const z of c.doors) g.slab(hw - .004, .34, z - .005, hw + .002, bl, z + .005); g.at(hw + .012, bl - .13, c.doors[1] - .16, q => q.box(.022, .03, .14, { b: .006 }));
  });
  g.use(BLK).at(0, .70, zf - .002, q => q.box(hw * .95, .11, .04, { b: .012 })); g.use(c.bump || BLK).at(0, .44, zf - .01, q => q.box(c.W * .97, .20, .10, { b: .03 })); g.use(PIC).at(0, .45, zf - .064, [0, Math.PI, 0], q => q.pic(.43, .135, 2)); g.use(BLK).at(.25, c.hood + .10, c.cowl + .02, [-.7, 0, 1.4], q => q.box(.012, .5, .012));
  return { g, hw, H, zf, zr, xr, bl };
}
function vanTail(g, hw, H, zr, bl, m, y = .92) { g.mirrorX((g, m) => { g.use(TAIL).at(hw * .88, y + .07, zr - .005, [0, .25, 0], q => q.box(.12, .17, .06, { b: .02 })); g.use(m > 0 ? AMBR : AMBL).at(hw * .88, y - .06, zr - .005, [0, .25, 0], q => q.box(.12, .09, .06, { b: .02 })); g.use(WHT).at(hw * .88, y - .14, zr - .005, [0, .25, 0], q => q.box(.12, .06, .055, { b: .02 })); }); g.use(BLK).at(0, .42, zr + .02, q => q.box(hw * 1.94, .17, .12, { b: .03 })); g.use(PIC).at(0, .68, zr + .012, q => q.pic(.43, .135, 2)); }

// angkot: side door open, route board on the roof
export function angkot() {
  const v = van({ seed: 51, L: 3.95, W: 1.58, H: 1.86, roof: .90, belt: 1.06, hood: 1.0, cowl: -1.60, ws: -1.08, st: [-.42, -.36, .55, .61, 1.30], win: i => ![2, 4].includes(i), doors: [-1.28, -.42], zfw: -1.32, zrw: 1.18, r: .285 }), { g, hw, H, zr, bl } = v;
  g.use(GLOSS).at(0, 1.38, zr + .003, q => q.box(1.16, .50, .03, { b: .012 })); g.use(PIC).at(0, 1.40, zr + .022, q => q.pic(1.08, .27, 1)); vanTail(g, hw, H, zr, bl); g.use(BLK).at(0, .86, zr + .005, q => q.box(.16, .04, .02));
  g.use(M(0x141416, .95)).at(-hw - .004, .93, .06, q => q.box(.012, 1.22, .92)); g.use(M(0x5b2b22, .8, 0, 'leather')).at(-hw + .10, .72, .34, q => q.box(.26, .10, .34, { b: .03 })); g.use(BODY).at(-hw - .03, .96, 1.02, q => q.box(.04, 1.24, .92, { b: .015 })); g.use(GLS).at(-hw - .053, 1.34, 1.02, q => q.box(.006, .40, .74));
  g.use(PIC).at(0, H + .12, -1.02, [0, Math.PI, 0], q => q.pic(.9, .20, 3)); g.at(0, H + .12, -1.0, q => q.pic(.9, .20, 3)); ribbon(g, hw + .003, -1.75, 1.8, 10, () => [.70, .80], TRIM); g.under(flipX, q => ribbon(q, hw + .003, -1.75, 1.8, 10, () => [.70, .80], TRIM));
  return { geo: g, len: 4.05, wid: 1.68, hgt: 2.0, wheels: [S(hw - .08, -1.32, .285, 'c'), S(hw - .08, 1.18, .285, 'c')], art: 'glass', name: 'Angkot' };
}
// elf: long-distance minibus with bags on the roof
export function elf() {
  const v = van({ seed: 52, L: 5.4, W: 1.86, H: 2.24, roof: .93, belt: 1.22, hood: 1.12, cowl: -2.12, ws: -1.50, st: [-.62, -.56, .32, .38, 1.26, 1.32, 2.1], win: i => ![2, 4, 6].includes(i), doors: [-1.72, -.62], zfw: -1.78, zrw: 1.45, r: .36, bump: BODY }), { g, hw, H, zr, bl } = v;
  g.use(GLOSS).at(0, 1.62, zr + .003, q => q.box(1.40, .68, .03, { b: .012 })); g.use(PIC).at(0, 1.64, zr + .022, q => q.pic(1.30, .325, 1)); vanTail(g, hw, H, zr, bl, 0, 1.0);
  g.use(STE); for (const s of [-1, 1]) { g.tube([[s * .74, H + .20, -1.2], [s * .74, H + .20, 2.2]], .014, 6); for (const z of [-1.2, -.1, 1, 2.2]) g.at(s * .74, H + .1, z, q => q.cyl(.012, .012, .2, 6)); } for (const z of [-1.2, -.3, .6, 1.4, 2.2]) g.at(0, H + .06, z, q => q.box(1.48, .02, .03)); for (let i = 0; i < 5; i++) g.use(STE).at(.45, .75 + i * .32, zr + .02, q => q.box(.28, .018, .018));
  const bag = [0x8c2f2a, 0x2d4d7c, 0xb98a3c, 0x3b5a41, 0x4a3a52, 0xc7b38c]; let k = 0; for (let z = -.95; z < 2; z += .50) for (const x of [-.42, 0, .42]) { const h = g.rnd(.18, .40); g.use(M(bag[k++ % 6], .8, 0, 'fabric')).at(x + g.rnd(-.05, .05), H + .08 + h / 2, z + g.rnd(-.06, .06), [0, g.rnd(-.3, .3), 0], q => q.box(g.rnd(.30, .42), h, g.rnd(.34, .46), { b: .06 })); } g.use(M(0x2f6db0, .6, 0, 'tarp')).surf((u, w) => [(w - .5) * 1.42, H + .40 + .12 * Math.sin(u * 8 + 1) * Math.sin(w * 9) - Math.pow(Math.abs(w - .5) * 2, 6) * .26, .55 + u * 1.55], 14, 10, { ul: 2, vl: 1.5 });
  const rb = q => { ribbon(q, hw + .003, -2.45, 2.55, 14, z => { const t = (z + 2.45) / 5; return [.62 + .12 * Math.sin(t * 5), .84 + .22 * t]; }, TRIM); }; rb(g); g.under(flipX, rb);
  return { geo: g, len: 5.5, wid: 1.98, hgt: 2.7, wheels: [S(hw - .10, -1.78, .36, 'c'), S(hw - .10, 1.45, .36, 'c')], art: 'glass', name: 'Elf' };
}
function pickup(seed) {
  const v = van({ seed, L: 4.24, W: 1.66, H: 1.83, roof: .90, belt: 1.10, hood: 1.0, cowl: -1.74, ws: -1.20, st: [-.38], win: () => true, cutBack: true, doors: [-1.44, -.46], zfw: -1.46, zrw: 1.22, r: .295 }), { g, hw, zr } = v, b0 = -.30, b1 = zr, fl = .74, h = .37;
  g.use(GLS).at(0, 1.42, -.374, q => q.box(1.1, .34, .012)); g.use(BODY).at(0, fl, (b0 + b1) / 2, q => q.box(1.66, .06, b1 - b0, { s: 1 })); g.mirrorX((g, m) => { g.use(BODY).at(hw, fl + h / 2, (b0 + b1) / 2, q => q.box(.04, h, b1 - b0, { b: .01, s: 1 })); for (let i = 0; i < 6; i++) g.at(hw + .02, fl + h / 2, b0 + .15 + i * .42, q => q.box(.02, h - .08, .05, { b: .006 })); g.use(BLK).at(hw - .12, .295, 1.22, q => q.cyl(.37, .37, .2, 16, { ax: 'x', a0: Math.PI * 1.55, a1: Math.PI * 2.45, cap: false })); g.use(CHA).at(.55, .52, (b0 + b1) / 2, q => q.box(.07, .14, b1 - b0)); g.use(TAIL).at(hw - .10, .60, b1 + .01, q => q.box(.16, .09, .05, { b: .015 })); g.use(m > 0 ? AMBR : AMBL).at(hw - .24, .60, b1 + .01, q => q.box(.10, .09, .05, { b: .015 })); g.use(RUB).at(hw - .17, .30, 1.72, q => q.box(.25, .32, .012)); });
  g.use(BODY).at(0, fl + h / 2, b1 - .01, q => q.box(1.66, h, .04, { b: .01 })); g.use(BLK).at(0, .47, b1 - .02, q => q.box(1.5, .10, .08)); g.use(PIC).at(0, .60, b1 + .014, q => q.pic(.43, .135, 2)); g.at(0, fl + h / 2, b1 + .014, q => q.pic(1.42, .30, 1)); return { ...v, b0, b1, fl, h, W: S };
}
const pk = (g, v, hgt, name) => ({ geo: g, len: 4.3, wid: 1.78, hgt, wheels: [S(v.hw - .08, -1.46, .295, 'c'), S(v.hw - .08, 1.22, .295, 'c')], art: 'pick', name });
// pick up sayur: baskets, cabbages, chillies, bananas
export function pickSayur() {
  const v = pickup(53), { g, b0, b1, fl, h } = v, X = .72, top = fl + h; g.use(NAT); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) g.at(s * X, top + .28, b0 + .1 + i * .56, q => q.box(.05, .74, .05, { g: 'y' })); for (const y of [.18, .38, .58]) g.at(s * (X + .03), top + y, (b0 + b1) / 2, q => q.box(.02, .07, b1 - b0 - .04, { g: 'z' })); }
  const veg = [M(0x6f9a3a, .8), M(0x8fb64e, .8), M(0x3f6d2b, .85), M(0xb3281c, .6), M(0xd9b63a, .7), M(0xd98032, .7)]; for (let z = b0 + .26; z < b1 - .1; z += .40) for (const x of [-.46, 0, .46]) { const m = veg[Math.floor(g.rnd() * 6)]; g.use(M(0xb58e58, .9, 0, 'fabric')).at(x, top + .10, z, q => q.lathe([[0, -.30], [.14, -.30], [.21, .12], [.225, .13], [.20, .15]], 12)); for (let i = 0; i < 9; i++) g.use(tone(m, g.rnd(.75, 1.25))).at(x + g.rnd(-.12, .12), top + .22 + g.rnd(0, .12), z + g.rnd(-.12, .12), q => q.ball(g.rnd(.06, .10), g.rnd(.05, .08), g.rnd(.06, .10), 8, 6)); }
  for (let i = 0; i < 26; i++) g.use(tone(M(0x86a83a, .7), g.rnd(.8, 1.3))).at(-.5 + g.rnd(0, 1), top + .52 + g.rnd(-.05, .16), b1 - .2 - g.rnd(0, .5), [g.rnd(-.6, .6), g.rnd(0, 3), g.rnd(-.5, .5)], q => q.box(.05, .05, .22, { b: .02 })); return pk(g, v, 2.3, 'Pick up sayur');
}
// pick up tahu bulat: awning, wok, loudspeaker, banner
export function pickTahu() {
  const v = pickup(54), { g, b0, b1, fl, h } = v, top = fl + h; g.use(STE); for (const s of [-1, 1]) for (const z of [b0 + .06, b1 - .08]) g.at(s * .76, top + .50, z, q => q.box(.035, 1.02, .035)); g.use(M(0xd6361f, .6, 0, 'tarp')).at(0, top + 1.04, (b0 + b1) / 2, [.04, 0, 0], q => q.box(1.86, .04, b1 - b0 + .3, { b: .012, s: 1 })); g.use(M(0xf0c030, .6, 0, 'tarp')); for (let i = 0; i < 9; i++) if (i % 2) g.at(-.93 + (i + .5) * 1.86 / 9, top + .92, b1 + .11, q => q.box(1.86 / 9, .22, .012));
  g.use(M(0xd6361f, .6, 0, 'tarp')); for (let i = 0; i < 9; i += 2) g.at(-.93 + (i + .5) * 1.86 / 9, top + .92, b1 + .11, q => q.box(1.86 / 9, .22, .012)); g.use(WHT).at(0, top + .12, b1 - .55, q => q.box(1.4, .05, .7, { b: .01 })); g.use(BLK).at(.3, top + .20, b1 - .55, q => q.lathe([[.10, -.05], [.26, .05], [.27, .06], [.25, .05], [.09, -.03]], 18)); g.use(M(0x3b7fc4, .35, .2)).at(-.45, fl + .24, .2, q => q.cyl(.15, .15, .42, 14)); g.use(M(0xe0a23a, .7)); for (let i = 0; i < 26; i++) g.at(-.35 + g.rnd(-.28, .28), top + .17 + g.rnd(0, .05), b1 - .55 + g.rnd(-.25, .25), q => q.ball(.034, .034, .034, 7, 5));
  g.use(M(0x6d7276, .5, .3)).at(.5, top + 1.18, .3, [0, .4, 0], q => q.lathe([[.04, -.18], [.05, -.02], [.18, .15]], 16, { ax: 'z' }).lathe([[.178, .15], [.05, .0], [0, .0]], 16, { ax: 'z' })); g.use(PIC).at(0, top + .55, b1 + .06, q => q.pic(1.5, .46, 3)); g.mirrorX((g, m) => g.use(PIC).at(.80, top + .55, (b0 + b1) / 2, [0, Math.PI / 2, 0], q => m < 0 ? q.under(flipX, r => r.pic(1.9, .58, 3)) : q.pic(1.9, .58, 3))); return pk(g, v, 2.3, 'Pick up tahu bulat');
}
