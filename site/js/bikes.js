// Motor bebek and matic. Soft shapes come baked from assets/bikes.json; lights, mirrors, rails and cargo are added here.
import * as T from '../vendor/three.min.js';
import { Geo, M, tone } from './geo.js';
import { BLK, CHR, STE, WHT, HEAD, TAIL, BRAKE, AMBL, AMBR, RUB } from './trucks.js';

const TILES = [.42, 1.05, .45, 1.0, 2.6, 5.0, .26, .46, .42, 1.0], bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
// packed mesh -> plain arrays in the shared vertex format
export function unpack(k, soft) { // soft: grain is projected per pixel instead (cockpit only)
  const P = new Uint16Array(bytes(k.p).buffer), N = new Int8Array(bytes(k.q).buffer), C = bytes(k.c), m = bytes(k.m), I = k.wide ? new Uint32Array(bytes(k.i).buffer) : new Uint16Array(bytes(k.i).buffer), n = k.n, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), X = new Uint8Array(n * 4), MM = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { pos[i * 3 + a] = k.lo[a] + P[i * 3 + a] / 65535 * (k.hi[a] - k.lo[a]); nor[i * 4 + a] = N[i * 4 + a]; MM[i * 4 + a] = m[i * 4 + a]; } X[i * 4] = N[i * 4 + 3]; const t = TILES[m[i * 4 + 2]], x = Math.abs(nor[i * 4]), y = Math.abs(nor[i * 4 + 1]), z = Math.abs(nor[i * 4 + 2]), [px, py, pz] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; const [u, v] = x > y && x > z ? [pz, -py] : y > z ? [px, pz] : [px, -py]; uv[i * 2] = soft ? 9999 : u * t; uv[i * 2 + 1] = soft ? t : v * t; }
  return { n, attr: { position: [pos, 3, false], normal: [nor, 4, true], uv: [uv, 2, false], aC: [C, 4, true], aM: [MM, 4, false], aX: [X, 4, false] }, index: I };
}
const fromGeo = g => { const b = g.build(), a = b.attributes; return { n: a.position.count, attr: Object.fromEntries(['position', 'normal', 'uv', 'aC', 'aM', 'aX'].map(k => [k, [a[k].array, a[k].itemSize, a[k].normalized]])), index: b.index.array }; };
export function merge(list) {
  list = list.map(g => g instanceof Geo ? fromGeo(g) : g); const n = list.reduce((s, g) => s + g.n, 0), ni = list.reduce((s, g) => s + g.index.length, 0), out = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'aC', 'aM', 'aX']) { const [a0, sz, nm] = list[0].attr[k], A = new a0.constructor(n * sz); let o = 0; for (const g of list) { A.set(g.attr[k][0], o); o += g.n * sz; } out.setAttribute(k, new T.BufferAttribute(A, sz, nm)); }
  const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, b = 0; for (const g of list) { for (let i = 0; i < g.index.length; i++) I[o++] = g.index[i] + b; b += g.n; } out.setIndex(new T.BufferAttribute(I, 1)); return out;
}

const PIC = M(0xffffff, .6), S = (x, z, r, kind) => ({ x, z, r, kind });
function fit(g, o) { // lamps, signals, plate, mirrors, grab rail
  const y = o.hy; g.use(HEAD).at(0, y, o.hz, q => q.ball(.078, .050, .034, 14, 8)); g.use(TAIL).at(0, o.ty, o.tz, q => q.ball(.052, .034, .038, 12, 7)); g.use(BRAKE).at(0, o.ty - .012, o.tz + .012, q => q.ball(.036, .018, .034, 10, 6));
  g.mirrorX((g, m) => { const A = m > 0 ? AMBR : AMBL; g.use(A).at(.115, y - .005, o.hz + .045, q => q.ball(.036, .026, .036, 10, 6)); g.use(BLK).at(.075, o.ty - .035, o.tz + .02, q => q.box(.08, .014, .014)); g.use(A).at(.125, o.ty - .035, o.tz + .025, q => q.ball(.030, .024, .030, 10, 6)); g.use(BLK).tube([[.205, y + .03, -.40], [.235, y + .14, -.42], [.30, y + .20, -.41]], .006, 5); g.at(.325, y + .225, -.41, [0, .1, 0], q => { q.ball(.062, .040, .014, 12, 7); q.use(CHR).at(0, 0, .010, r => r.ball(.054, .033, .006, 12, 6)); }); g.use(STE).tube([[.095, .735, .52], [.125, .80, .66], [.10, .83, .86], [0, .835, .90]], .009, 6); });
  g.use(PIC).at(0, .515, o.pz + .034, [-.42, 0, 0], q => q.pic(.265, .105, 2)); g.use(BLK).at(0, .515, o.pz + .027, [-.42, 0, 0], q => q.box(.275, .115, .008));
}
// obrok: a travelling greengrocer's load on both flanks
function obrok(g) {
  const weave = M(0xb98f56, .92, 0, 'fabric', { su: .5 }), greens = [0x6f9a3a, 0x3f6d2b, 0x9cc054, 0xb3281c, 0xd98032, 0xe5d9b0]; g.mirrorX(g => { g.use(weave).at(.40, .64, .60, q => q.box(.30, .42, .62, { b: .03, s: .3 })); g.use(tone(weave, .7)); for (const y of [.46, .64, .82]) g.at(.40, y, .60, q => q.box(.315, .022, .635, { b: .005 })); for (let i = 0; i < 26; i++) g.use(tone(M(greens[Math.floor(g.rnd() * 6)], .75), g.rnd(.7, 1.25))).at(.40 + g.rnd(-.12, .12), .88 + g.rnd(0, .10), .60 + g.rnd(-.27, .27), q => q.ball(g.rnd(.04, .075), g.rnd(.035, .06), g.rnd(.04, .075), 7, 5)); });
  g.use(weave).at(0, .98, .72, q => q.box(.52, .30, .42, { b: .03, s: .3 })); for (let i = 0; i < 30; i++) g.use(tone(M(greens[i % 3], .8), g.rnd(.7, 1.3))).at(g.rnd(-.24, .24), 1.15 + g.rnd(0, .14), .72 + g.rnd(-.18, .18), [g.rnd(-.8, .8), g.rnd(0, 3), g.rnd(-.8, .8)], q => q.box(.03, .20, .055, { b: .012 })); g.mirrorX(g => { for (let i = 0; i < 4; i++) g.use(tone(M(0xe8e4d8, .35), g.rnd(.8, 1.1))).at(.30 + g.rnd(-.02, .05), 1.00 - i * .03, .52 + i * .13, q => q.ball(.055, .085, .055, 8, 6)); });
}
export function makeBikes(baked) {
  const B = { hy: .985, hz: -.545, ty: .755, tz: .835, pz: .960 }, K = { hy: .975, hz: -.535, ty: .735, tz: .900, pz: .970 }, mk = (key, seed, o, fn) => () => { const g = new Geo(seed); fit(g, o); fn?.(g); return { built: merge([unpack(baked[key]), g]), wid: .74, hgt: 1.7, wheels: [S(0, -.62, o === B ? .285 : .265, 'm'), S(0, .61, o === B ? .285 : .265, 'm')], art: 'moto' }; };
  return {
    bebek: () => ({ ...mk('bebekSolo', 71, B)(), len: 1.95, name: 'Motor bebek' }),
    bebekMudik: () => ({ ...mk('bebekMudik', 72, B, g => g.use(PIC).at(0, 1.045, .910, q => q.pic(.40, .26, 1)))(), len: 2.0, name: 'Pemudik' }),
    bebekObrok: () => ({ ...mk('bebekSolo', 73, B, obrok)(), len: 1.95, wid: 1.12, name: 'Tukang sayur' }),
    matic: () => ({ ...mk('maticSolo', 74, K)(), len: 1.92, name: 'Motor matic' }),
    maticPair: () => ({ ...mk('maticPair', 75, K)(), len: 1.92, name: 'Boncengan' }),
  };
}
