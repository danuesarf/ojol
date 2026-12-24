// What an ojol carries on foot: a plastic bag with somebody's lunch, a cardboard box, and the folding table the shops put out with the orders that are ready.
import { smooth, lerp } from './gfx.js';
import { Geo, M } from './geo.js';

const TAU = Math.PI * 2, KAKI = M(0x8f9498, .35, .8, 'zinc');
// a kresek, hung from its two handles: they meet at 0,0,0 and it reaches down to -.41. m: what it is made of
function bag(g, m, seed = 0, k = 1, nu = 30, nv = 13) {
  const sq = (c, n) => Math.sign(c) * Math.abs(c) ** n, rip = (a, v) => .062 * Math.sin(a * 5 + v * 5 + seed) * (1 - v * .55) + .026 * Math.sin(a * 8 - v * 9 + seed * 2) + .012 * Math.sin(a * 3 + v * 17 + seed);
  const wall = (u, v) => { const a = u * TAU, f = smooth(0, .34, v), e = smooth(.88, 1, v), w = lerp(.056, .128, f) * (1 - .14 * e), d = lerp(.030, .086, f) * (1 - .14 * e), q = 1 + rip(a, v) * (1 - .5 * e), n = lerp(1, .62, f); return [sq(Math.cos(a), n) * w * q * k, (-.125 - .285 * v + .008 * Math.sin(a * 2 + seed) * (1 - v)) * k, sq(Math.sin(a), n) * d * q * k]; };
  g.use(m).surf(wall, nu, nv, { ul: .7, vl: .3 }); g.surf((u, v) => { const p = wall(u, 1), r = 1 - .97 * v; return [p[0] * r, p[1] - .006 * k * v, p[2] * r]; }, nu, 2, { ul: .4, vl: .1 });
  for (const z of [-1, 1]) g.surf((u, v) => { const t = u * 2 - 1, x = t * .052, y = -.128 + .128 * Math.sqrt(Math.max(0, 1 - t * t)) * 1.0, r = .010 + .010 * Math.abs(t); return [x * k * (1 - .35 * (1 - Math.abs(t))), (y + (v - .5) * r * 1.6) * k, (z * (.004 + .020 * Math.abs(t)) + (v - .5) * r * .9) * k]; }, 14, 2, { ul: .2, vl: .04, inv: z < 0 }).surf((u, v) => { const t = u * 2 - 1, x = t * .052, y = -.128 + .128 * Math.sqrt(Math.max(0, 1 - t * t)), r = .010 + .010 * Math.abs(t); return [x * k * (1 - .35 * (1 - Math.abs(t))), (y + (v - .5) * r * 1.6) * k, (z * (.004 + .020 * Math.abs(t)) + (v - .5) * r * .9) * k]; }, 14, 2, { ul: .2, vl: .04, inv: z > 0 });
  return g;
}
export const kresek = () => bag(new Geo(881), M(0xffffff, .34, 0, 'paint', { t: 1 })).build();
// a parcel, its middle at 0,0,0
export const kardus = () => { const g = new Geo(882), K = M(0xa87c4c, .82, 0, 'flat'); g.use(K).box(.31, .21, .23, { b: .004 }); g.use(M(0xd8b98a, .35)); g.at(0, .1062, 0, q => q.box(.312, .001, .046)); for (const s of [-1, 1]) g.at(s * .1556, .075, 0, q => q.box(.001, .062, .046)); g.use(M(0xf1efe8, .6)).at(.062, .1068, -.062, q => q.box(.095, .001, .066)); g.use(M(0x1b1c1e, .7)); for (let i = 0; i < 9; i++) g.at(.026 + i * .009, .1074, -.045, q => q.box(i % 3 ? .0022 : .0044, .0006, .022)); for (const [y, w] of [[-.072, .062], [-.083, .050]]) g.at(.052, .1074, y, q => q.box(w, .0006, .004)); return g.build(); };
// the side stand of a parked motorbike, in the bike's own space, which leans over to the left on it
export const standar = () => { const g = new Geo(884); g.use(M(0x2a2c2f, .5, .4, 'zinc')).tube([[-.095, .275, .12], [-.150, .180, .135], [-.262, .052, .175]], .0095, 7, { n: 6 }); g.at(-.268, .046, .178, [0, 0, .15], q => q.box(.055, .008, .040, { b: .002 })); return g.build(); };
// orders waiting to be fetched. It stands before the door with its long side to whoever comes, who comes from -z
export const meja = () => {
  const g = new Geo(883), W = 1.10, D = .52, H = .74; g.use(M(0xe9e7e0, .5)).at(0, H, 0, q => q.box(W, .035, D, { b: .012 })); g.use(KAKI); for (const x of [-1, 1]) { for (const s of [-1, 1]) g.tube([[x * (W / 2 - .10), .0, s * (D / 2 - .03)], [x * (W / 2 - .10), H - .02, s * -(D / 2 - .10)]], .013, 7, { curve: false }); g.tube([[x * (W / 2 - .10), .30, -(D / 2 - .12)], [x * (W / 2 - .10), .30, D / 2 - .12]], .009, 6, { curve: false }); }
  // a cloth over the front of it
  g.use(M(0x0f8a45, .85, 0, 'fabric')).surf((u, v) => { const x = (u - .5) * (W + .01), f = .012 * Math.sin(u * 31) * v; return [x, H + .020 - v * .36, -D / 2 - .010 - f - .004 * v]; }, 30, 3, { ul: 2, vl: .6 }).surf((u, v) => { const x = (u - .5) * (W + .01), f = .012 * Math.sin(u * 31) * v; return [x, H + .020 - v * .36, -D / 2 - .010 - f - .004 * v]; }, 30, 3, { ul: 2, vl: .6, inv: true }); g.at(0, H + .0195, 0, q => q.box(W + .01, .004, D + .012));
  // and what is on it
  for (const [x, z, r, k, c, s] of [[-.36, .03, .2, .80, 0xf2f0ea, 1], [-.10, .08, -.3, .72, 0xc42a2c, 2.4], [.13, -.05, .1, .78, 0xf2f0ea, 3.1]]) g.at(x, H + .022 + .415 * k, z, [0, r, 0], q => bag(q, M(c, .34), s, k, 22, 9));
  g.use(M(0xf4f1e8, .5)); for (const [x, z] of [[.36, -.04], [.44, .08]]) g.at(x, H + .092, z, q => q.lathe([[.030, -.070], [.044, .058], [.047, .060], [.047, .066], [0, .068]], 16)); g.use(M(0x1c1d20, .5)).at(.38, H + .055, .15, q => q.box(.10, .065, .06, { b: .006 })); return g.build();
};
