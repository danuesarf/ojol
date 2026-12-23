// The motorbike bank. Bodies and riders come baked from assets/motor.json; number plates, mirrors and cargo are added here.
import * as T from '../vendor/three.min.js';
import { Geo, M, tone } from './geo.js';
import { BLK } from './trucks.js';

const TILES = [.42, 1.05, .45, 1.0, 2.6, 5.0, .26, .46, .42, 1.0], bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// packed mesh -> plain arrays in the shared vertex format
export function unpack(k, soft) { // soft: grain is projected per pixel instead (cockpit only)
  const P = new Uint16Array(bytes(k.p).buffer), N = new Int8Array(bytes(k.q).buffer), C = bytes(k.c), m = bytes(k.m), I = k.wide ? new Uint32Array(bytes(k.i).buffer) : new Uint16Array(bytes(k.i).buffer), n = k.n, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), X = new Uint8Array(n * 4), MM = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { pos[i * 3 + a] = k.lo[a] + P[i * 3 + a] / 65535 * (k.hi[a] - k.lo[a]); nor[i * 4 + a] = N[i * 4 + a]; MM[i * 4 + a] = m[i * 4 + a]; } X[i * 4] = N[i * 4 + 3] & 3; X[i * 4 + 1] = N[i * 4 + 3] >> 2; const t = TILES[m[i * 4 + 2]], x = Math.abs(nor[i * 4]), y = Math.abs(nor[i * 4 + 1]), z = Math.abs(nor[i * 4 + 2]), [px, py, pz] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; const [u, v] = x > y && x > z ? [pz, -py] : y > z ? [px, pz] : [px, -py]; uv[i * 2] = soft ? 9999 : u * t; uv[i * 2 + 1] = soft ? t : v * t; }
  return { n, attr: { position: [pos, 3, false], normal: [nor, 4, true], uv: [uv, 2, false], aC: [C, 4, true], aM: [MM, 4, false], aX: [X, 4, false] }, index: I };
}
const fromGeo = g => { const b = g.build(), a = b.attributes; return { n: a.position.count, attr: Object.fromEntries(['position', 'normal', 'uv', 'aC', 'aM', 'aX'].map(k => [k, [a[k].array, a[k].itemSize, a[k].normalized]])), index: b.index.array }; };
export function merge(list) {
  list = list.map(g => g instanceof Geo ? fromGeo(g) : g); const n = list.reduce((s, g) => s + g.n, 0), ni = list.reduce((s, g) => s + g.index.length, 0), out = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'aC', 'aM', 'aX']) { const [a0, sz, nm] = list[0].attr[k], A = new a0.constructor(n * sz); let o = 0; for (const g of list) { A.set(g.attr[k][0], o); o += g.n * sz; } out.setAttribute(k, new T.BufferAttribute(A, sz, nm)); }
  const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, b = 0; for (const g of list) { for (let i = 0; i < g.index.length; i++) I[o++] = g.index[i] + b; b += g.n; } out.setIndex(new T.BufferAttribute(I, 1)); return out;
}

const PIC = M(0xffffff, .6);
// obrok: a travelling greengrocer's load on both flanks
function obrok(g) {
  const weave = M(0xb98f56, .92, 0, 'fabric', { su: .5 }), greens = [0x6f9a3a, 0x3f6d2b, 0x9cc054, 0xb3281c, 0xd98032, 0xe5d9b0]; g.mirrorX(g => { g.use(weave).at(.40, .64, .60, q => q.box(.30, .42, .62, { b: .03, s: .3 })); g.use(tone(weave, .7)); for (const y of [.46, .64, .82]) g.at(.40, y, .60, q => q.box(.315, .022, .635, { b: .005 })); for (let i = 0; i < 26; i++) g.use(tone(M(greens[Math.floor(g.rnd() * 6)], .75), g.rnd(.7, 1.25))).at(.40 + g.rnd(-.12, .12), .88 + g.rnd(0, .10), .60 + g.rnd(-.27, .27), q => q.ball(g.rnd(.04, .075), g.rnd(.035, .06), g.rnd(.04, .075), 7, 5)); });
  g.use(weave).at(0, .98, .72, q => q.box(.52, .30, .42, { b: .03, s: .3 })); for (let i = 0; i < 30; i++) g.use(tone(M(greens[i % 3], .8), g.rnd(.7, 1.3))).at(g.rnd(-.24, .24), 1.15 + g.rnd(0, .14), .72 + g.rnd(-.18, .18), [g.rnd(-.8, .8), g.rnd(0, 3), g.rnd(-.8, .8)], q => q.box(.03, .20, .055, { b: .012 })); g.mirrorX(g => { for (let i = 0; i < 4; i++) g.use(tone(M(0xe8e4d8, .35), g.rnd(.8, 1.1))).at(.30 + g.rnd(-.02, .05), 1.00 - i * .03, .52 + i * .13, q => q.ball(.055, .085, .055, 8, 6)); });
}
// the motorbike bank: bodies and riders apart, so that anybody can sit on anything
const RIMS = { maticKecil: 10, maticSport: 10, maticRetro: 11, maxi: 11, bebekBaru: 10, sport: 11, trail: 12 }, SIT = { maticSport: [.015, 0], maxi: [.028, -.03], bebekBaru: [.020, 0] }, GLASS_ = M(0x8b979d, .04, 1);
function trim(g, q, near) { // number plate and mirrors
  const [py, pz, pt] = q.plate; g.at(0, py, pz + .020, [pt, 0, 0], w => { w.use(PIC).at(0, .004, .0075, r => r.pic(.265, .105, 2)); }); const [mx, my, mz, st] = q.mirror, x = mx + .098, y = my + .185, z = mz - .012;
  g.mirrorX(g => { g.use(BLK).tube([[mx - .01, my - .02, mz], [mx + .012, my + .055, mz - .012], [x - .015, y - .045, z - .006]], near ? .0062 : .008, near ? 6 : 4); g.at(x, y, z, [.04, .10, st === 'bulat' ? 0 : .12], w => { if (st === 'bulat') { w.use(BLK).ball(.054, .050, .016, near ? 16 : 8, near ? 8 : 5); if (near) w.use(GLASS_).at(0, 0, .0125, r => r.ball(.047, .043, .0055, 16, 6)); } else { w.use(BLK).box(.128, .074, .022, { b: near ? .010 : 0 }); if (near) w.use(GLASS_).at(0, 0, .0118, r => r.box(.112, .060, .002)); } }); }); }
export function makeMotor(D) {
  const body = (k, more, seed = 90) => { const q = D[k], f = n => { const g = new Geo(seed + n); trim(g, q, !n); more?.(g); return g; }; return { built: merge([unpack(q.a), f(0)]), lo: merge([unpack(q.b), f(1)]), len: q.len, wid: more ? 1.12 : .74, hgt: 1.72 + (q.lift || 0), wheels: [{ x: 0, z: q.zf, r: q.yf, kind: 'm', w: q.tyre[0] / .165 }, { x: 0, z: q.zr, r: q.yr, kind: 'm', w: q.tyre[1] / .165 }], rim: more ? 12 : RIMS[k], art: 'moto', pose: q.pose || 'duduk', sit: SIT[k] || [0, 0] }; };
  const kinds = {}; for (const k in D) if (!k.startsWith('r_')) kinds[k] = () => body(k); kinds.bebekObrok = () => body('bebekBaru', obrok, 96); const riders = {}; for (const k in D) if (k.startsWith('r_')) riders[k.slice(2)] = { pose: D[k].pose || 'duduk', a: merge([unpack(D[k].a)]), b: merge([unpack(D[k].b)]) }; return { kinds, riders };
}
