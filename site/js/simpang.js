// Simpang Susun BSD: where the toll road goes over Jl. BSD Raya Utama, with its ramps over and under, the toll gates, and the power line that crosses all of it.
// Traced from the map, heights and make from the street pictures. Nobody on a motorbike gets in here: it is for looking at.
import { DEV } from './device.js';
import { T, U, L_WORLD, L_BACK, uberMaterial, clamp, lerp, smooth } from './gfx.js';
import { Geo, M, tone, pieces } from './geo.js';
import { Line, DS, dense } from './net.js';

const W0 = 3.7;
// x, z, height, half width (where it is not the usual one). In the direction people drive. over: carried by columns from this height up. wall: concrete panels from this point on, not a grass bank
export const RAMP = {
  masukT: { rail: 1, p: [[-731, 538, .2, .5], [-730.4, 556, .2, 2.2], [-729.2, 578, .2], [-727.6, 600, .2], [-725.8, 622, .2], [-723, 644, .2], [-716.5, 662, .2], [-704.5, 675, .2], [-688, 684, .2], [-662, 692, .25], [-639.5, 697.2, .4], [-613.1, 704.2, .5], [-586.7, 711.2, 1.4], [-560.3, 717.5, 3], [-532, 721.5, 4.8], [-500, 721, 6.3], [-467.5, 714, 7.1], [-430, 699, 7.2]] },
  kolT: { rail: 1, p: [[-722.6, 650, .2, 2.2], [-718.6, 670, .2, 3.4], [-714.2, 690, .2], [-708.4, 714, .2], [-703.6, 741, .2], [-699.8, 767, .2], [-696.6, 793.5, .2], [-694.4, 820, .2], [-693.8, 850, .2], [-695.6, 880, .2], [-699.2, 907, .2], [-704.2, 932, .2], [-709.2, 955, .2], [-710.7, 978, .2], [-709.3, 1000, .2], [-708.1, 1025, .2], [-707, 1048, .2, 3], [-706.2, 1070, .2, 1.6], [-705.2, 1090, .2, .5]] },
  gelungT: { p: [[-694, 868, .2, 2.4], [-690.4, 891, .2, 3.4], [-685.3, 912, .3], [-677, 938, .8], [-664, 958, 1.5], [-646, 970.5, 2.3], [-626.3, 974.7, 3.1], [-604.3, 969.5, 3.9], [-586.7, 957.2, 4.6], [-575.7, 939.6, 5.3], [-573, 917, 5.9], [-576.4, 900, 6.4], [-587, 883.6, 6.9], [-604.3, 871.5, 7.1], [-622, 868, 7.2], [-641, 873.5, 7.2], [-662, 887.5, 7.2]] },
  keluarB: { p: [[-1010, 1094.5, 7.2, 3], [-985, 1073, 7.2], [-965, 1052, 7.2], [-950.5, 1026, 6.9], [-939.5, 995, 6.2], [-931.5, 961.6, 5.4], [-925.3, 930.8, 4.7], [-919.3, 902, 4.2], [-910, 868, 4], [-901.1, 844, 4], [-886.6, 815.4, 4.2], [-868.1, 784.7, 4.6], [-848, 760, 4.7], [-827, 738.5, 4.1], [-806.5, 719.5, 3.1], [-791, 702, 2.1], [-780.5, 682, 1.1], [-774.6, 660, .35], [-771.2, 640, .2, 3.4], [-769, 618, .2, 2.5], [-767, 596, .2, 1.5], [-764.9, 574, .2, .5]] },
  layangU: { over: 5.5, wall: 1, low: 1.6, tiang: [[-787.5, 720.2], [-768.3, 716.2], [-747, 718.6], [-727.4, 731.6], [-716.4, 750.5]], p: [[-852, 764.5, 4.7, 2.6], [-836, 749.5, 5.2], [-820.5, 738, 5.9], [-803, 727.5, 6.7], [-785, 719.5, 7.3], [-766, 716, 7.6], [-747, 718.5, 7.6], [-732, 726.5, 7.3], [-721.7, 739.5, 6.6], [-715, 754, 5.7], [-710.3, 770.6, 4.7], [-706.4, 787, 3.6], [-703.2, 806.6, 2.4], [-700.4, 826, 1.2], [-697.6, 846, .35], [-696.4, 862, .2, 2.5]] },
  kolB: { rail: 1, p: [[-662.7, 1377, .2, .5], [-676.2, 1350, .2, 1.8], [-689.2, 1325, .2, 3.2], [-701.7, 1302, .2], [-714.7, 1277, .2], [-726, 1250, .2], [-736.8, 1222.5, .2], [-747.2, 1192.4, .2], [-756, 1163.8, .2], [-761.3, 1137.4, .2], [-764.3, 1111, .2], [-766.5, 1084.7, .2], [-768.3, 1058.3, .2], [-769.6, 1031.9, .2], [-770.6, 996.7, .2], [-769.6, 970, .2], [-766.5, 940, .2], [-763.5, 910, .2], [-762.1, 881.4, .2], [-762.1, 846, .2], [-762.1, 819.8, .2], [-762.6, 784.7, .2], [-764.3, 745, .2], [-767, 712, .2], [-769, 690, .2, 3], [-768, 672, .2, 1.8], [-766.4, 655, .2, .5]] },
  masukB: { p: [[-757.5, 1172, .2, 2.4], [-762.5, 1150, .2, 3.4], [-769.2, 1131, .4], [-778, 1106.6, 1.3], [-786.8, 1081, 2.8], [-800, 1060, 4.2], [-816, 1046, 5.4], [-834, 1041, 6.4], [-852, 1043.5, 7], [-871, 1051, 7.2], [-890, 1062, 7.2], [-912, 1077, 7.2, 3]] },
  layangS: { over: 5.9, wall: 1, low: 1.25, tiang: [[-665, 1059.6], [-682, 1064.4], [-699.5, 1065.5], [-724.4, 1053.6], [-744.4, 1025.2]], p: [[-612, 1018, 6.9, 2.6], [-624, 1032, 7, 3.4], [-637.3, 1043.5, 7.1], [-650.5, 1052.2, 7.2], [-663.7, 1059.2, 7.3], [-679, 1064, 7.4], [-696.6, 1065.6, 7.5], [-713.3, 1061.5, 7.5], [-728.3, 1050.5, 7.3], [-739.7, 1035, 6.9], [-748.1, 1015.2, 5.8], [-754.5, 993, 4.3], [-759, 970.3, 2.7], [-762, 948, 1.2], [-763.6, 928, .35], [-763.4, 908, .2, 2.4]] },
  gelungB: { p: [[-766, 914, .2, 2.4], [-770.5, 897, .2, 3.2], [-777, 878, .4], [-787, 858, 1], [-801, 841.5, 1.7], [-819, 830.5, 2.4], [-837.3, 827, 3.1], [-862, 832, 3.9], [-884, 851.5, 4.8], [-895.5, 877, 5.7], [-895, 903, 6.5], [-884, 924, 7], [-866, 936.5, 7.2], [-845, 941.5, 7.2], [-823, 940, 7.2], [-803, 933, 7.2], [-784, 921.5, 7.2, 3]] },
  keluarT: { p: [[-338, 704, 7.2, 3], [-366, 717.5, 7.2], [-392, 733, 7.2], [-415, 752, 7.2], [-438, 778, 7.1], [-467.4, 814, 7], [-485, 838, 7], [-497.5, 856, 7], [-509, 877, 7], [-520.5, 901, 6.9], [-538.3, 928.6, 6.9], [-558.1, 952.8, 6.9], [-577.9, 976.9, 6.9], [-602.1, 1003.3, 6.9], [-624.1, 1029.7, 6.9], [-641.7, 1053.9, 6.4], [-657.9, 1075.9, 5.7], [-672.4, 1097.9, 4.9], [-682.4, 1122, 4], [-687.2, 1146.2, 3.1], [-688.5, 1172.6, 2.1], [-686.6, 1203.4, 1.1], [-682.4, 1228, .4], [-678, 1246, .2], [-674.6, 1262, .2, 3], [-669.6, 1280, .2, 1.8], [-663.4, 1300, .2, .5]] },
};
// the two ways round that never touch the street: from the toll road over a bridge, under the toll road and up the loop again. For the cars
const PUTAR = [['keluarT', 0, 14, 'layangS', 2, 15, [[-765, 916]], 'gelungB', 2, 17], ['keluarB', 0, 13, 'layangU', 1, 15, [[-694.6, 874]], 'gelungT', 2, 17]];
// toll gates: on which ramp, and where. Pylons of the line that comes over from Cisauk
const GERBANG = [['masukT', -613, 704], ['keluarT', -497.5, 856], ['kolB', -768.3, 1058]], SUTET = [[-1168, 1331], [-924, 1128], [-691, 945], [-387, 772], [-162, 655], [44.4, 618.5], [299.4, 570], [653.4, 503], [960, 446]];

// a line through the traced points that knows its height and its width everywhere
function lay(p, key) {
  const P = dense(p.map(a => [a[0], a[1]])), n = P.length, ix = []; let j = 0; for (const a of p) { let b = 1e9, k = j; for (let i = j; i < Math.min(n, j + 70); i++) { const d = Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); if (d < b) { b = d; k = i; } } ix.push(j = k); } ix[0] = 0; ix[ix.length - 1] = n - 1;
  const run = f => { const o = new Array(n); for (let q = 0; q < p.length - 1; q++) for (let i = ix[q]; i <= ix[q + 1]; i++) o[i] = lerp(f(p[q]), f(p[q + 1]), (i - ix[q]) / Math.max(1, ix[q + 1] - ix[q])); return o; }, even = (a, r) => a.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) if (a[i + k] !== undefined) { s += a[i + k]; w++; } return s / w; });
  const l = new Line(P, { dual: 0 }, even(run(a => a[2]), 5)); l.w = run(a => a[3] ?? W0); l.key = key; return l;
}
export const ramps = () => Object.fromEntries(Object.entries(RAMP).map(([id, r]) => [id, Object.assign(lay(r.p, id), { r })]));
export const putaran = () => PUTAR.map(([a, a0, a1, b, b0, b1, mid, c, c0, c1], i) => { const l = lay([...RAMP[a].p.slice(a0, a1), ...RAMP[b].p.slice(b0, b1), ...mid.map(q => [...q, .2]), ...RAMP[c].p.slice(c0, c1)].map(q => [q[0], q[1], q[2]]), 'putar' + i); return l; });

const COR = M(0xb5ab99, .9, 0, 'concrete'), DEK = M(0x8f887b, .94, 0, 'concrete'), TOP = M(0x625e58, .95, 0, 'concrete'), BWH = M(0x77716a, .92, 0, 'concrete'), PUT = M(0xd9d7cf, .7, 0, 'concrete'), BESI = M(0x9aa0a2, .5, .55, 'zinc'), PIPA = M(0xb9bdbd, .45, .5), PAN = M(0xb9b0a0, .9, 0, 'concrete');
const hs = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;

// strips that follow a line. A and B: [metres right of it, height] at sample i. Seen from the side to which one turns left going from A to B
function jalur(g, l, a, b, A, B, m, st = 2) {
  if (b <= a) return; g.use(m); let p = null; for (let i = a; ; i = Math.min(b, i + st)) { const th = l.th[i], c = Math.cos(th), s = Math.sin(th), [d0, y0] = A(i), [d1, y1] = B(i), dx = d1 - d0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, n = [-dy / L * c, dx / L, -dy / L * s], v = i * DS, q = [g.vert(l.x[i] + c * d0, y0, l.z[i] + s * d0, ...n, d0 + y0, v), g.vert(l.x[i] + c * d1, y1, l.z[i] + s * d1, ...n, d0 + y0 + L, v)]; if (p) g.face(p[0], p[1], q[1], q[0]); p = q; if (i === b) break; }
}
// grass banks are drawn with the ground's own paint, so that they are the same grass
class Tebing {
  constructor() { this.p = []; this.n = []; this.s = []; this.i = []; }
  add(l, a, b, A, B, st = 2) { this.last = -1; for (let i = a; ; i = Math.min(b, i + st)) { const th = l.th[i], c = Math.cos(th), s = Math.sin(th), P = ([d, y]) => [l.x[i] + c * d, y, l.z[i] + s * d]; this.row(P(A(i)), P(B(i)), th); if (i === b) break; } }
  // one more pair of points across the bank, joined to the pair before
  row(a, b, th) { const c = Math.cos(th), s = Math.sin(th), dx = (b[0] - a[0]) * c + (b[2] - a[2]) * s, dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, k = this.p.length / 3, p = this.last; for (const [x, y, z] of [a, b]) { this.p.push(x, y, z); this.n.push(-dy / L * c, dx / L, -dy / L * s); this.s.push(z, x + 8192 + y * 1.3, 2); } if (p >= 0) this.i.push(p, p + 1, k + 1, p, k + 1, k); this.last = k; }
  build() { const g = new T.BufferGeometry(), n = this.p.length / 3, f = (k, a, w) => g.setAttribute(k, new T.Float32BufferAttribute(a, w)), all = v => Array.from({ length: n }, () => v).flat(); f('position', this.p, 3); f('normal', this.n, 3); f('aS', this.s, 3); f('aB', all([1, 0, 0, 0]), 4); f('aD', all([1, 0, 0, 0]), 4); f('aE', all([1, 0, 0, 0]), 4); f('aG', all([2, .24, 0, 5]), 4); g.setIndex(this.i); return g; }
}

function ramp(g, G, l) {
  const { r } = l, n = l.x.length - 1, w = i => l.w[i], y = i => l.y[i], over = i => r.over && y(i) > r.over, low = r.low || 1.4; let a = 0; const kind = i => over(i) ? 2 : y(i) > .75 ? 1 : 0, cut = [];
  for (let i = 1; i <= n; i++) if (i === n || kind(i) !== kind(a)) { cut.push([a, i, kind(a)]); a = i; }
  for (const [a, b, k] of cut) {
    jalur(g, l, a, b, i => [-w(i), y(i)], i => [w(i), y(i)], DEK); for (const s of [-1, 1]) if (w((a + b) >> 1) > 2) jalur(g, l, a, b, i => [s * (w(i) - .5) - .06, y(i) + .015], i => [s * (w(i) - .5) + .06, y(i) + .015], PUT, 4);
    for (const s of [-1, 1]) {
      const f = (A, B, m, st) => s > 0 ? jalur(g, l, a, b, A, B, m, st) : jalur(g, l, a, b, B, A, m, st), o = i => s * (w(i) + .26);
      if (k === 0) { f(i => [s * w(i), y(i)], i => [s * (w(i) + .05), -.12], COR); if (r.rail) pagar(g, l, a, b, i => s * (w(i) + .45), s); continue; }
      f(i => [s * w(i), y(i)], i => [s * w(i), y(i) + .92], COR);
      if (k === 2) { f(i => [s * w(i), y(i) + .92], i => [o(i), y(i) + .92], COR); f(i => [o(i), y(i) + .92], i => [o(i), y(i) - .42], COR); f(i => [o(i), y(i) - .42], i => [s * w(i) * .62, y(i) - .52], BWH); f(i => [s * w(i) * .62, y(i) - .52], i => [s * w(i) * .50, y(i) - low], BWH); }
      else if (r.wall) { f(i => [s * w(i), y(i) + .92], i => [o(i), y(i) + .92], COR); f(i => [o(i), y(i) + .92], i => [o(i), y(i) - .30], COR); panel(g, l, a, b, i => s * (w(i) + .20), s); }
      else { f(i => [s * w(i), y(i) + .92], i => [o(i), y(i) + .92], COR); f(i => [o(i), y(i) + .92], i => [o(i), y(i) - .12], COR); const A = i => [o(i), y(i) - .10], B = i => [s * (w(i) + .26 + Math.max(.3, y(i) * 1.55)), -.10]; s > 0 ? G.add(l, a, b, A, B, 3) : G.add(l, a, b, B, A, 3); }
    }
    if (k === 2) { jalur(g, l, a, b, i => [w(i) * .50, y(i) - low], i => [-w(i) * .50, y(i) - low], BWH); for (const i of [a, b]) if (i > 0 && i < n) { const c = Math.cos(l.th[i]), s = Math.sin(l.th[i]), W = w(i) + .2, P = (d, h) => [l.x[i] + c * d, h, l.z[i] + s * d]; for (const q of [[P(-W, -.2), P(W, -.2), P(W, y(i) - .4), P(-W, y(i) - .4)], [P(W, -.2), P(-W, -.2), P(-W, y(i) - .4), P(W, y(i) - .4)]]) g.quad(q, PAN); } }
  }
  for (const [x, z] of r.tiang || []) { const o = l.near(x, z, {}), q = l.at(o.s, {}), h = q.y - low; g.use(COR).at(q.x, h / 2 - .15, q.z, t => t.cyl(.78, .78, h - .3, 14, { cap: false })); g.at(q.x, h - .42, q.z, [0, -q.th, 0], t => t.box(W0 * 1.35, .84, 1.7, { b: .08 })); }
  // lamp posts on the outer edge of what stands high
  for (let s = 18; s < l.len - 10; s += 38) { const q = l.at(s, {}); if (q.y < 1.6) continue; const W = l.w[Math.round(s / DS)] + .15; g.use(PIPA).at(q.x - Math.cos(q.th) * W, q.y + .8, q.z - Math.sin(q.th) * W, [0, -q.th, 0], t => t.tube([[0, 0, 0], [0, 6.4, 0], [.35, 7.6, 0], [1.9, 8.1, 0]], .065, 5)); }
}
// a steel rail on posts
function pagar(g, l, a, b, D, s) { const f = (A, B) => { jalur(g, l, a, b, A, B, BESI, 3); jalur(g, l, a, b, B, A, BESI, 3); }, y = i => l.y[i]; f(i => [D(i), y(i) + .44], i => [D(i) - s * .05, y(i) + .60]); f(i => [D(i) - s * .05, y(i) + .60], i => [D(i), y(i) + .76]); g.use(BESI); for (let i = a + 1; i < b; i += 2) { const c = Math.cos(l.th[i]), n = Math.sin(l.th[i]), d = D(i) + s * .09; g.at(l.x[i] + c * d, y(i) + .28, l.z[i] + n * d, [0, -l.th[i], 0], q => q.box(.11, .92, .14)); } }
// a wall of cast panels, a metre and a half to each, no two of quite the same grey
function panel(g, l, a, b, D, s) { for (let i = a; i < b; i++) { const top = [l.y[i] - .28, l.y[i + 1] - .28], P = (j, h) => { const c = Math.cos(l.th[j]), n = Math.sin(l.th[j]), d = D(j); return [l.x[j] + c * d, h, l.z[j] + n * d]; }; for (let k = 0; k * 1.5 < Math.max(...top); k++) { const y0 = k * 1.5 - .1, q = [P(i, Math.min(y0, top[0])), P(i + 1, Math.min(y0, top[1])), P(i + 1, Math.min(y0 + 1.44, top[1])), P(i, Math.min(y0 + 1.44, top[0]))]; g.quad(s > 0 ? q : q.reverse(), tone(PAN, .80 + .30 * hs(i + s * 7, k))); } } }

// ---- a toll gate: a roof over the lane, two islands with booths
const BIRU = M(0x16457f, .5), KUN = M(0xe0b01e, .55), ATAP = M(0xe6e6e1, .6), KACA = M(0x18262e, .08, 0, 'paint', { k: 6 }), ORG = M(0xe2571c, .5), PIC = M(0xffffff, .6);
function gerbang(g, l, s, id) {
  const q = l.at(s, {}), y = q.y; g.at(q.x, y, q.z, [0, -q.th, 0], t => {
    t.use(ATAP).at(0, 6.15, 0, r => r.box(15.6, .34, 9.6)); for (const e of [-1, 1]) { t.use(BIRU).at(0, 5.95, e * 4.86, r => r.box(15.8, 1.15, .16)); t.use(KUN).at(0, 5.32, e * 4.88, r => r.box(15.8, .14, .18)); t.use(PIC).at(0, 6.0, e * 4.96, [0, e > 0 ? 0 : Math.PI, 0], r => r.pic(5.6, 1.0, 1, id.GERBANG)); t.use(BIRU).at(e * 7.86, 5.95, 0, r => r.box(.16, 1.15, 9.8)); }
    for (const e of [-1, 1]) { t.use(COR).at(e * 5.1, .12, 0, r => r.box(1.7, .5, 13, { b: .06 })); t.use(KUN).at(e * 5.1, .75, 5.9, r => r.cyl(.34, .30, .9, 10)); for (const z of [-3.4, 3.4]) t.use(PIPA).at(e * 5.1, 3, z, r => r.box(.32, 6, .32)); t.use(ATAP).at(e * 5.1, .95, 0, r => r.box(1.3, 1.2, 2.6)); t.use(KACA).at(e * 5.1, 2.05, 0, r => r.box(1.26, 1.0, 2.56)); t.use(BIRU).at(e * 5.1, 2.68, 0, r => r.box(1.5, .26, 2.9)); }
    t.use(ORG).at(1.6, 1.05, -2.2, r => r.box(5.0, .10, .06)); for (let k = 0; k < 4; k++) t.use(ATAP).at(-.2 + k * 1.2, 1.05, -2.2, r => r.box(.5, .104, .064)); t.use(KUN).at(4.15, .7, -2.2, r => r.box(.3, 1.2, .3)); });
}

// ---- the frame over the way in, with where it leads. s: metres along the street, southbound; the frame spans the ramp, one arm hangs over the street
function rangka(g, city, s, id) {
  const l = city.E.utamaS.fwd, q = l.at(s, {}), H = l.edge.hw; g.at(q.x, 0, q.z, [0, -q.th, 0], t => {
    const x0 = -H - 18.6, x1 = -H - 1.5; t.use(PIPA); for (const x of [x0, x1]) t.at(x, 3.9, 0, r => r.box(.34, 8.0, .34)); for (const y of [6.6, 7.7]) for (const z of [-.28, .28]) t.at((x0 + x1) / 2, y, z, r => r.box(x1 - x0, .09, .09)); for (let k = 0; k < 11; k++) { const x = x0 + (k + .5) * (x1 - x0) / 11; for (const z of [-.28, .28]) t.at(x, 7.15, z, [0, 0, (k % 2 ? 1 : -1) * .72], r => r.box(.06, 1.5, .05)); } t.at(x1 + 2.6, 7.15, 0, r => r.box(5.2, .16, .16));
    const board = (x, y, w, h, k) => { t.use(BESI).at(x, y, .10, r => r.box(w + .1, h + .1, .05)); t.use(PIC).at(x, y, .14, r => r.pic(w, h, 1, id[k])); }; board(-H - 13.4, 7.0, 5.1, 1.7, 'TOLB'); board(-H - 7.0, 7.0, 5.1, 1.7, 'TOLL'); board(x1 + 3.0, 6.9, 4.5, 1.5, 'RAYA'); t.use(PIPA).at(-H - 1.4, 1.6, 9, r => r.cyl(.045, .045, 3.4, 6)); t.use(PIC).at(-H - 1.4, 3.1, 9.06, r => r.pic(.95, .95, 1, id.MOTOR)); });
}

// ---- thin things: wires, and the lattice of the pylons. Lines as thick as they really are, or fainter where that is less than one dot
class Kawat {
  constructor() { this.p = []; this.w = []; }
  line(a, b, w) { this.p.push(...a, ...b); this.w.push(w, w); }
  mesh(gfx) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('aW', new T.Float32BufferAttribute(this.w, 1)); const u = this.u = { uPx: { value: 600 }, uC: { value: new T.Color(.055, .058, .062) } };
    const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uFogC: U.uFogC, uNight: U.uNight }, vertexShader: 'attribute float aW; uniform float uPx; varying float vA; void main(){ vec4 v=viewMatrix*modelMatrix*vec4(position,1.); float l=length(v.xyz); vA=clamp(aW*uPx/l,0.,1.)*(1.-smoothstep(420.,900.,l)); gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform vec3 uC,uFogC; uniform float uNight; varying float vA; void main(){ gl_FragColor=vec4(mix(uC,uFogC,.18)*(1.-.75*uNight),vA*.92); }' })); m.renderOrder = 41; g.computeBoundingSphere(); m.frustumCulled = true; m.matrixAutoUpdate = false; void gfx; return m;
  }
}
// a pylon 41 m high with three pairs of arms, and what hangs between two of them
function menara(g, K, x, z, th) {
  const c = Math.cos(th), s = Math.sin(th), at = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c], half = y => y < 24 ? lerp(3.1, 1.0, y / 24) : lerp(1.0, .48, (y - 24) / 17), leg = (a, b, r) => { const m = [0, 1, 2].map(i => (a[i] + b[i]) / 2), d = [0, 1, 2].map(i => b[i] - a[i]), L = Math.hypot(...d), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...d).divideScalar(L)); g.under(new T.Matrix4().compose(new T.Vector3(...m), q, new T.Vector3(1, 1, 1)), t => t.box(r, L, r)); };
  g.use(BESI); const Y = [0, 5.2, 9.8, 13.9, 17.6, 21, 24, 27, 30, 33, 36, 38.6, 41]; for (const [a, b] of [[0, 24], [24, 41]]) for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) leg(at(u * half(a), a - .2, v * half(a)), at(u * half(b), b, v * half(b)), a ? .15 : .22);
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.use(COR).at(...at(u * 3.1, .15, v * 3.1), t => t.box(.9, .8, .9)); g.use(BESI);
  for (let i = 0; i < Y.length - 1; i++) { const a = Y[i], b = Y[i + 1], p = half(a), q = half(b); for (const [m, n] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { const A = at(m[0] * p, a, m[1] * p), B = at(n[0] * p, a, n[1] * p), C = at(m[0] * q, b, m[1] * q), D = at(n[0] * q, b, n[1] * q); K.line(A, D, .09); K.line(B, C, .09); K.line(C, D, .08); } }
  const out = []; for (const [y, w] of [[27.6, 4.6], [32.0, 4.2], [36.4, 3.7]]) for (const e of [-1, 1]) { const T_ = at(e * w, y + .25, 0); for (const v of [-1, 1]) { leg(at(e * half(y), y, v * half(y)), T_, .09); K.line(at(e * half(y + 1.5), y + 1.5, v * half(y + 1.5)), T_, .08); } const t = at(e * w, y - 1.5, 0); K.line(T_, t, .12); out.push(t); } out.push(at(0, 41, 0)); return out;
}

// ---------------------------------------------------------------- everything together
export function simpang(city, dep) {
  const g = new Geo(77), G = new Tebing(), R = city.ramps, id = city.plang.id; for (const k in R) ramp(g, G, R[k]); for (const [k, x, z] of GERBANG) gerbang(g, R[k], R[k].near(x, z, {}).s, id); rangka(g, city, 797, id);
  { const l = R.keluarT, KN = M(0xd9a417, .6), HT = M(0x1b1c1d, .7), n = l.x.length - 1; for (let i = n - 58; i < n - 3; i++) { const D = l.w[i] + .55, P = (j, d, h) => [l.x[j] - Math.cos(l.th[j]) * d, h, l.z[j] - Math.sin(l.th[j]) * d], y = l.y[i]; for (const [d, f] of [[D, 1], [D + .32, 0]]) { const q = [P(i, d, y - .1), P(i + 1, d, y - .1), P(i + 1, d, y + .86), P(i, d, y + .86)]; g.quad(f ? q : q.reverse(), KN); if (f) for (const [y0, y1, k] of [[-.1, .38, 1], [.38, .86, -1]]) { const e = d - .012, a = k > 0 ? .30 : .55, b = k > 0 ? .55 : .30, W = t => [0, 1, 2].map(c => lerp(P(i, e, 0)[c], P(i + 1, e, 0)[c], t)), A = W(a - .20), B = W(a + .02), C = W(b + .02), E = W(b - .20); g.quad([[A[0], y + y0, A[2]], [B[0], y + y0, B[2]], [C[0], y + y1, C[2]], [E[0], y + y1, E[2]]], HT); } } g.quad([P(i, D, y + .86), P(i + 1, D, y + .86), P(i + 1, D + .32, y + .86), P(i, D + .32, y + .86)], KN); } }
  tol(g, G, city); const K = new Kawat(), tip = SUTET.map(([x, z], i) => { const a = SUTET[Math.max(0, i - 1)], b = SUTET[Math.min(SUTET.length - 1, i + 1)]; return menara(g, K, x, z, Math.atan2(b[0] - a[0], -(b[1] - a[1]))); });
  for (let i = 0; i < tip.length - 1; i++) tip[i].forEach((a, j) => { const b = tip[i + 1][j], L = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = (j === 6 ? .017 : .024) * L, n = 16; let p = a; for (let k = 1; k <= n; k++) { const t = k / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; K.line(p, q, j === 6 ? .03 : .05); p = q; } });
  const mat = uberMaterial({ name: 'tol', side: T.DoubleSide, atlas: { value: city.plang.t }, rects: { value: city.plang.rects }, nrect: city.plang.rects.length }), key = (x, z) => Math.floor(x / 150) + ',' + Math.floor(z / 150); for (const [, q] of pieces(g.build(), key)) city.still(new T.Mesh(q, mat), dep, 200, 240, 1300);
  for (const [, q] of pieces(G.build(), key)) { const m = new T.Mesh(q, city.kit.groundMat); m.layers.enable(L_BACK); m.matrixAutoUpdate = false; m.renderOrder = 37; city.group.add(m); if (DEV.safe) { const b = q.boundingSphere; city.stills.push({ m, x: b.center.x, z: b.center.z, r: b.radius, cast: 0, back: 0, view: 520 }); } }
  const w = city.kawat = K.mesh(city.g); w.layers.set(L_WORLD); city.group.add(w); w.onBeforeRender = (r, s, cam) => { K.u.uPx.value = cam.projectionMatrix.elements[5] * (city.g.H || 700) * .5; };
}

// ---- the toll road itself: on its bank, and on girders where our streets and the ramps go under
function tol(g, G, city) {
  const t = city.tol, H = t.h, W = 15.5;
  // where the openings begin and end, slanted along with the street below
  const slant = (s, d) => { for (const c of city.cross) { const w = 1 - smooth(c.gap + 2, c.gap + 62, Math.abs(s - c.s)); if (w > 0) return s + w * c.sk(d); } return s; }, P = (s, d, h) => { const o = t.at(slant(s, d), {}); return [o.x + Math.cos(o.th) * d, h, o.z + Math.sin(o.th) * d]; }, Q = (a, b, d0, y0, d1, y1, m) => g.quad([P(a, d0, y0), P(b, d0, y0), P(b, d1, y1), P(a, d1, y1)], m);
  const cuts = new Set([0, t.len]); for (let s = 0; s < t.len; s += 12) cuts.add(s); for (const c of city.cross) { cuts.add(c.s - c.g1); cuts.add(c.s + c.g0); } const S = [...cuts].sort((a, b) => a - b), open = s => city.cross.some(c => s > c.s - c.g1 && s < c.s + c.g0);
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i], b = S[i + 1], br = open((a + b) / 2); if (b - a < .05) continue; Q(b, a, -W, H, W, H, TOP);
    for (const s of [-1, 1]) { const f = (a, b, ...r) => s > 0 ? Q(a, b, ...r) : Q(b, a, ...r); f(b, a, s * (W + .3), H + 1.05, s * (W + .3), H - (br ? .55 : .1), COR); f(a, b, s * W, H + 1.05, s * W, H, COR); f(b, a, s * W, H + 1.05, s * (W + .3), H + 1.05, COR); if (br) f(b, a, s * (W + .1), H - .55, s * (W + .1), H - 1.72, BWH); }
    if (br) { Q(a, b, -W, H - .45, W, H - .45, BWH); for (let k = 0; k < 13; k++) { const d = (k - 6) * 2.46, m = Math.max(1, Math.round((b - a) / 6)); for (let i = 0; i < m; i++) { const p = lerp(a, b, i / m), q = lerp(a, b, (i + 1) / m); Q(p, q, d - .30, H - 1.72, d + .30, H - 1.72, COR); for (const e of [-1, 1]) { const f = (...r) => e > 0 ? Q(q, p, ...r) : Q(p, q, ...r); f(d + e * .30, H - 1.72, d + e * .30, H - 1.52, COR); f(d + e * .30, H - 1.52, d + e * .11, H - 1.36, COR); f(d + e * .11, H - 1.36, d + e * .11, H - .42, COR); } } } for (let u = a + 3; u < b - 2; u += 6.2) for (let k = 0; k < 12; k++) { const q0 = P(u, (k - 5.5) * 2.46, 0), th = t.at(u, {}).th; g.use(COR).at(q0[0], H - .90, q0[2], [0, Math.PI / 2 - th, 0], q => q.box(.22, .9, 2.24)); } }
  }
  // the banks, drawn as grass
  for (const s of [-1, 1]) for (const [d0, y0, d1, y1] of [[.28, H - .1, 5.2, H * .57], [5.2, H * .57, 12, -.1]]) { G.last = -1; for (let i = 0; i < S.length; i++) { if (i && open((S[i - 1] + S[i]) / 2)) G.last = -1; if (open(S[i] + .1) && open(S[i] - .1)) continue; const a = P(S[i], s * (W + d0), y0), b = P(S[i], s * (W + d1), y1), th = t.at(S[i], {}).th; s > 0 ? G.row(a, b, th) : G.row(b, a, th); } }
  for (const c of city.cross) {
    for (const sg of [-1, 1]) { const s = sg < 0 ? c.s - c.g1 : c.s + c.g0, w = [P(s, -W - .3, 0), P(s, W + .3, 0)], f = (a, b, y0, y1, m) => { g.quad([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], m); g.quad([[b[0], y0, b[2]], [a[0], y0, a[2]], [a[0], y1, a[2]], [b[0], y1, b[2]]], m); }; f(w[0], w[1], -.2, H - .2, PAN); for (const e of [-1, 1]) { const a = P(s, e * (W + .3), 0), b = P(s, e * (W + 12), 0); for (const q of [[[a[0], -.1, a[2]], [b[0], -.1, b[2]], [b[0], .02, b[2]], [a[0], H, a[2]]], [[b[0], -.1, b[2]], [a[0], -.1, a[2]], [a[0], H, a[2]], [b[0], .02, b[2]]]]) g.quad(q, COR); } }
    // rows of columns: in the median, and at either side between the street and what runs beside it
    const e = city.E[c.id]; for (const [d, r] of c.kolom) for (let k = -3; k <= 3; k++) { const o = e.mid.at(c.m + k * 5.2 / c.sn, {}); g.use(COR).at(o.x + Math.cos(o.th) * d, (H - 1.9) / 2, o.z + Math.sin(o.th) * d, q => q.cyl(r, r, H - 1.9, 12, { cap: false })); }
    for (const [d] of c.kolom) { const o = e.mid.at(c.m, {}); g.use(COR).at(o.x + Math.cos(o.th) * d, H - 2.0, o.z + Math.sin(o.th) * d, [0, Math.PI / 2 - c.th, 0], q => q.box(33 / c.sn, .62, 1.4, { s: 8 })); }
  }
  for (let s = 30; s < t.len; s += 36) { const o = t.at(s, {}); g.at(o.x, H, o.z, [0, Math.PI / 2 - o.th, 0], q => { q.use(PIPA).at(0, 4.6, 0, r => r.cyl(.11, .06, 9.2, 7)); for (const e of [-1, 1]) q.tube([[0, 8.6, 0], [0, 9.6, e * .8], [0, 9.8, e * 2.4]], .05, 5); }); } g.use(COR); for (let s = 0; s < t.len - 12; s += 12) if (!open(s + 6)) { const a = t.at(s + 6, {}); g.at(a.x, H + .45, a.z, [0, Math.PI / 2 - a.th, 0], q => q.box(12.1, .9, .5, { s: 6 })); }
}
