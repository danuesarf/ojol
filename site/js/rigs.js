// The bikes one trades up to, from the saddle: what the baked shapes (assets/rig_*.json, tools/bake_rigs.mjs) leave out, and where clocks, lamps and mirrors sit.
import { Geo, M, tone } from './geo.js';

const BLK = M(0x1c1d1f, .55, 0, 'leather'), RUB = M(0x1b1b1c, .88, 0, 'leather'), ALU = M(0xb9bcbf, .30, .9, 'zinc'), DARK = M(0x2b2d30, .42, .7, 'zinc'), GOLD = M(0xc09438, .28, .9, 'zinc'), CHR = M(0xd6d8da, .10, 1, 'zinc'), CAB = M(0x141416, .5), BRN = M(0x6b4327, .8, 0, 'leather'), WHT = M(0xdedcd4, .4), BTN = M(0x4a4d50, .55), REDB = M(0xa8261c, .5);
const PH = [-.176, 1.094, -.486], TILT = Math.PI / 2 - .80, PS = 1.34;
// face: where the clocks are, how they lean and how big they are (times .188 x .094); on: with the bars or with the frame. in the terms of the dial drawing (768 x 384): n: needle [x, y, length, from, to, top], digits box, bar, lamps
export const RIGS = {
  matic: { cell: [0, 0], at: [0, 1.040, -.440], lean: .80, up: .0045, k: [1.055, 1.045], n: [318, 232, 158, Math.PI * .98, Math.PI * 1.98, 140, 'v'], L: [236, 306], R: [400, 306], beam: [318, 306], ls: 34, mir: [[-.268, 1.226, -.408, .112, .074, 0], [.268, 1.226, -.408, .112, .074, 0]], hook: [-.045, .848, -.372], pitch: 'matic' },
  retro: { cell: [1, 0], at: [0, 1.040, -.440], lean: .80, up: .0045, k: [1.27, 1.27], n: [384, 192, 150, Math.PI * .78, Math.PI * 2.22, 120, 'v'], L: [306, 226], R: [462, 226], beam: [384, 118], ls: 28, mir: [[-.262, 1.236, -.408, .104, .104, 1], [.262, 1.236, -.408, .104, .104, 1]], hook: [-.045, .848, -.372], chrome: 1 },
  maxi: { cell: [0, 1], at: [0, 1.085, -.600], lean: .62, up: .008, fix: 1, k: [1.455, 1.34], box: [236, 104, 296, 170], font: 1, lcd: [.90, .97, 1.0], bar: [60, 46, 648, 26], barC: [.35, .85, 1.0], rpm: 9000, L: [96, 326], R: [672, 326], beam: [600, 326], ls: 44, mir: [[-.335, 1.200, -.560, .150, .086, 0], [.335, 1.200, -.560, .150, .086, 0]], glass: 1, hook: [-.045, .848, -.372] },
  trail: { cell: [1, 1], at: [0, 1.0745, -.4615], lean: .62, up: -.0045, k: [.595, .600], box: [96, 104, 300, 178], font: 0, lcd: [.012, .016, .010], flat: 1, bar: [64, 52, 430, 34], barC: [.012, .016, .010], rpm: 10000, L: [300, 352], R: [468, 352], beam: [600, 352], ls: 40, mir: [[-.300, 1.262, -.404, .098, .098, 1], [.300, 1.262, -.404, .098, .098, 1]], bag: 0 },
  sport: { cell: [0, 2], at: [0, 1.055, -.585], lean: .66, up: .006, fix: 1, k: [1.18, 1.17], n: [232, 196, 142, Math.PI * .72, Math.PI * 2.02, 14000, 'r'], box: [452, 78, 196, 116], font: 1, lcd: [.90, .97, 1.0], L: [480, 326], R: [680, 326], beam: [724, 326], ls: 40, mir: [[-.345, 1.150, -.640, .150, .078, 0], [.345, 1.150, -.640, .150, .078, 0]], glass: 2, bag: 0 },
  listrik: { cell: [1, 2], at: [0, 1.040, -.440], lean: .80, up: .0050, k: [1.055, 1.06], box: [262, 124, 244, 146], font: 1, lcd: [.90, 1.0, 1.0], bar: [58, 144, 106, 44], barC: [.22, .95, .55], full: 1, L: [96, 74], R: [672, 74], beam: [652, 306], ls: 46, mir: [[-.262, 1.216, -.410, .118, .062, 0], [.262, 1.216, -.410, .118, .062, 0]], hook: [-.045, .848, -.372] },
};
// grips, switches, levers, stems and housings of the mirrors, cables
export function bars(id) {
  const b = new Geo(91), R = RIGS[id], naked = id === 'trail' || id === 'sport', grip = id === 'retro' ? BRN : RUB, st = R.chrome ? CHR : BLK;
  if (id === 'trail') b.use(GOLD).tube([[-.345, 1.001, -.362], [-.215, 1.002, -.386], [-.120, 1.010, -.404], [-.078, .996, -.406], [.078, .996, -.406], [.120, 1.010, -.404], [.215, 1.002, -.386], [.345, 1.001, -.362]], .0130, 12).tube([[-.150, 1.026, -.398], [-.09, 1.052, -.402], [.09, 1.052, -.402], [.150, 1.026, -.398]], .0062, 8);
  else b.mirrorX(g => g.use(naked ? DARK : BLK).tube(naked ? [[.108, .996, -.418], [.190, 1.0, -.386], [.345, 1.001, -.362]] : [[.150, 1.0, -.388], [.210, 1.0, -.383], [.345, 1.001, -.362]], .0118, 10));
  b.mirrorX(g => { g.at(.268, 1.001, -.3735, [0, -.105, 0], q => { q.use(grip); const p = [[.0118, -.062]]; for (let i = 0; i < 15; i++) p.push([.0170, -.060 + i * .0082], [.0170, -.0555 + i * .0082], [.0156, -.0545 + i * .0082], [.0156, -.0528 + i * .0082]); p.push([.0192, .064], [.0196, .070], [.0150, .0705]); q.lathe(p, 18, { ax: 'x' }); q.use(naked ? DARK : ALU).at(.081, 0, 0, r => r.cyl(.0150, .0135, .020, 16, { ax: 'x' })); }); });
  // switches: dip, indicators and horn on the left, starter on the right
  b.at(-.196, 1.004, -.386, [.25, .10, 0], g => { g.use(BLK).box(.040, .050, .052, { b: .010 }); g.use(BTN).at(.002, .0265, .004, q => q.box(.017, .005, .010, { b: .002 })); g.use(M(0x74787d, .42)).at(.002, -.004, .027, q => q.cyl(.0080, .0074, .007, 16, { ax: 'z' })); g.use(BTN).at(.002, .012, .0272, q => q.box(.020, .008, .007, { b: .002 })); });
  b.at(.196, 1.003, -.386, [.25, -.10, 0], g => { g.use(BLK).box(.042, .050, .054, { b: .010 }); g.use(REDB).at(0, .0262, .004, q => q.box(.017, .005, .010, { b: .002 })); g.use(BTN).at(-.002, .003, .0282, q => q.cyl(.0078, .0072, .006, 16, { ax: 'z' })); });
  // a lever on either side
  b.mirrorX(g => { g.use(BLK).at(.206, .996, -.420, [0, -.1, 0], q => q.box(.030, .022, .026, { b: .006 })); g.use(naked ? DARK : R.chrome ? CHR : ALU).tube([[.202, .996, -.428], [.235, .994, -.445], [.290, .990, -.445], [.335, .988, -.428], [.352, .992, -.420]], t => .0066 - .0016 * Math.sin(t * 3.1), 8); g.at(.354, .993, -.419, q => q.ball(.0085, .0085, .0085, 10, 8)); });
  if (naked || id === 'maxi') { b.use(DARK).at(.176, 1.034, -.424, [.1, -.1, 0], g => { g.box(.046, .026, .032, { b: .006 }); g.use(BLK).at(0, .0145, 0, q => q.box(.048, .005, .034, { b: .002 })); }); b.use(CAB).tube([[.190, 1.008, -.440], [.150, 1.040, -.500], [.080, 1.000, -.560], [.05, .90, -.58]], .0044, 7).tube([[-.196, 1.004, -.440], [-.150, 1.030, -.505], [-.080, .990, -.560], [-.05, .90, -.58]], .0040, 7); }
  // the phone and its clamp, the same tired pair on every bike
  b.use(BLK).at(...PH, [-TILT, 0, .05], G => { for (const x of [-.058, .058]) G.at(x * PS, 0, .003 * PS, q => q.box(.006 * PS, .030 * PS, .012 * PS, { b: .002 })); G.at(0, 0, 0, q => q.box(.030 * PS, .050 * PS, .010 * PS, { b: .003 })); G.at(0, 0, .002 * PS, q => q.box(.120 * PS, .010 * PS, .006 * PS, { b: .002 })); }); b.tube([[-.176, 1.082, -.482], [-.172, 1.040, -.440], [-.168, 1.006, -.400]], .0070, 8); b.use(WHT).tube([[-.232, 1.060, -.470], [-.262, 1.030, -.462], [-.235, .985, -.470], [-.17, .93, -.50], [-.12, .84, -.46]], .0022, 6);
  if (!R.fix) mirrors(b, R, st);
  return b;
}
// stems and shells; the glass is the cockpit's own (it shows the street behind)
function mirrors(b, R, st) {
  for (const [x, y, z, w, h, round] of R.mir) {
    const s = Math.sign(x); b.use(st); if (R.fix) b.use(BLK).tube([[s * .150, R.at[1] - .035, R.at[2] - .030], [s * .205, R.at[1] - .020, R.at[2] - .024], [x - s * .055, y - .055, z - .012], [x, y - .004, z - .016]], t => .0112 - .0025 * t, 9); else b.tube([[s * .188, 1.016, -.400], [s * .194, 1.070, -.412], [s * .216, 1.140, -.420], [x - s * .012, y - h * .42, z - .012], [x, y - h * .2, z - .010]], .0052, 9).at(s * .188, 1.018, -.400, g => g.cyl(.0092, .0084, .020, 6));
    b.at(x, y, z, [-.10, -s * .13, 0], g => { if (round) g.lathe([[0, -.017], [w * .3, -.015], [w * .47, -.005], [w * .515, .003], [w * .495, .0052]], 32, { ax: 'z' }); else { g.box(w * 1.09, h * 1.12, .020, { b: .009 }); g.at(0, 0, -.010, q => q.box(w * .9, h * .86, .014, { b: .012 })); } });
  }
}
const RIMC = { matic: 0x1d4fa6, retro: 0xe0d5ba, listrik: 0xecece8, maxi: 0x3a3d41 };
export function body(id, rim) {
  const f = new Geo(92), R = RIGS[id]; if (R.fix) mirrors(f, R, BLK); if (rim) f.use(M(RIMC[id] ?? 0x222222, .18, .1)).tube(rim, .0112, 10);
  if (id === 'sport' || id === 'maxi') { const y0 = id === 'sport' ? 1.075 : 1.120, z0 = id === 'sport' ? -.668 : -.690; f.use(BLK).tube([[-.150, y0 - .010, z0 + .02], [-.085, y0 + .008, z0 - .012], [0, y0 + .013, z0 - .022], [.085, y0 + .008, z0 - .012], [.150, y0 - .010, z0 + .02]], .0048, 7); }
  if (id === 'sport') f.use(DARK).at(0, .9745, -.105, [.10, 0, 0], g => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.at(Math.cos(a) * .039, .0082, Math.sin(a) * .039, q => q.cyl(.0032, .0030, .003, 6)); } });
  if (id === 'trail') { f.use(ALU).tube([[-.072, .880, -.455], [0, .886, -.462], [.072, .880, -.455]], .012, 10); f.use(CAB).tube([[.02, 1.05, -.50], [.05, .97, -.53], [.04, .86, -.47]], .0042, 7).tube([[-.03, 1.05, -.50], [-.06, .96, -.53], [-.05, .84, -.46]], .0042, 7); }
  f.use(tone(BLK, 1.4)).at(0, .60, .30, g => g.box(.05, .05, .05, { b: .01 })); return f;
}
// a sheet of clear plastic: rows of points from its foot up. kind 1 stands tall over a big scooter, 2 is the bubble of a sports bike
export function screen(kind) {
  const P = [], N = [], UV = [], I = [], nu = 14, nv = 8, at = (u, v) => { const a = u * 2 - 1; return kind === 1 ? [a * (.175 + .035 * Math.sin(v * 2.4)), 1.120 + v * .275 - .035 * a * a * (.3 + v), -.700 - .030 * v + .075 * a * a + .070 * v * v] : [a * (.150 - .030 * v), 1.078 + v * .135 - .040 * a * a * (.4 + v), -.690 + .100 * v + .085 * a * a - .020 * Math.sin(v * 3.14)]; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(u, v), a = at(u + .01, v), b = at(u, v + .01), x = a.map((q, k) => q - p[k]), y = b.map((q, k) => q - p[k]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n); P.push(...p); N.push(...n.map(q => q / l)); UV.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } return { P, N, UV, I };
}
