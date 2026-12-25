// What one can lay hands on in a fight: a steel pipe, a wheel spanner, a helmet, a beam, a plastic chair, a broom, a bamboo pole. Each of them lies about, is picked up, swung, knocked out of a hand, thrown, and
// in the end most of them break. In the air and on the ground a thing is two points held apart by its own length, which is all it takes to make it tumble, bounce and come to rest the way it should.
import { T, V3, L_WORLD, uberMaterial, clamp } from './gfx.js';
import { Geo, M, tone } from './geo.js';
import { Batch, VA } from './kit.js';
import { NJ } from './sosok.js';
import { Bandul } from './bandul.js';
import { Cakra } from './cakra.js';

// n: what it is called, s: how it is held (1 in one hand, 2 in both, 3 a long one in both), depan: how far it reaches out of the fist, belakang: how much of it sticks out behind, r: how thick,
// l: what it does compared with a pipe, awet: how many blows it lasts, bunyi: what it sounds like
export const SENJATA = {
  pipa: { n: 'pipa besi', s: 1, depan: .62, belakang: .12, r: .02, l: 1, awet: 60, bunyi: 'besi', kg: 1.6 }, kunci: { n: 'kunci roda', s: 1, depan: .40, belakang: .10, r: .02, l: .92, awet: 60, bunyi: 'besi', kg: 1.2 }, helm: { n: 'helm', s: 1, tali: 1, depan: .27, belakang: .02, r: .12, l: .95, awet: 12, bunyi: 'plastik', kg: 1.1 },
  helmku: { n: 'helm cadangan', bentuk: 'helm', s: 1, tali: 1, ku: 1, depan: .27, belakang: .02, r: .12, l: 1, awet: 1e9, bunyi: 'plastik', kg: 1.3 }, // the spare one every ojol carries for whoever rides along. His own way of fighting
  balok: { n: 'balok kayu', s: 2, depan: .80, belakang: .32, r: .035, l: 1.05, awet: 12, bunyi: 'kayu', kg: 2.4 }, kursi: { n: 'kursi plastik', s: 2, depan: .80, belakang: .04, r: .19, l: .9, awet: 4, bunyi: 'plastik', kg: 2.0 },
  sapu: { n: 'sapu', s: 3, depan: .98, belakang: .46, r: .02, l: .74, awet: 9, bunyi: 'kayu', kg: .7 }, bambu: { n: 'bambu', s: 3, depan: 1.12, belakang: .58, r: .022, l: .9, awet: 14, bunyi: 'kayu', kg: 1.2 },
  // what the champions carry, and whoever has won it from them: never breaks, is never lost
  trisula: { n: 'trisula', s: 3, pusaka: 'air', jurus: 'tri', kuda: 'kudaT', jaga: 'jagaT', depan: 1.51, belakang: 1.06, r: .022, l: 1, awet: 1e9, bunyi: 'besi', kg: 2.6 },
  // nobody holds this one: it goes where his hands send it, and when they rest it hangs behind his head like the halo of a king in a shadow play. Its middle is its middle
  cakra: { n: 'cakra', s: 5, pusaka: 'surya', jurus: 'cak', kuda: 'kudaC', jaga: 'jagaC', depan: .5, belakang: .5, r: .025, l: 1, awet: 1e9, bunyi: 'besi', kg: 3 },
  potongan: { n: '', s: 0, depan: .22, belakang: .22, r: .02, l: 0, awet: 0, bunyi: 'kayu', kg: .4 }, pecahan: { n: '', s: 0, depan: .12, belakang: .12, r: .02, l: 0, awet: 0, bunyi: 'plastik', kg: .2 },
};
const WARNA = { helmku: [0x1fae4b], helm: [0x16181b, 0xd8d6cf, 0x9c1f1c, 0x1f3f7a], kursi: [0xb8231f, 0x1f4fa3, 0x1f7d43, 0xc9551b], sapu: [0x1d7f8c, 0xb52a4a, 0x2f7d3a], pecahan: [0xb8231f, 0x1f4fa3, 0x1f7d43, 0xc9551b], potongan: [0xb08a55, 0xa9a65a] }, linear = h => [16, 8, 0].map(s => { const x = (h >> s & 255) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
const HITAM = M(0x15161a, .5), TANAH = M(0x1c1512, .95);
// each stands on the middle of the grip, y towards the far end
const BENTUK = {
  pipa(g) {
    const B = M(0x9a9ea1, .36, .92); g.use(B).at(0, .25, 0, q => q.cyl(.0168, .0168, .74, 14, { cap: false })); g.use(TANAH); for (const [y, s] of [[.6205, 1], [-.1205, -1]]) g.at(0, y - .004 * s, 0, q => q.cyl(.0140, .0140, .006, 12)); g.use(B); for (const [y0, y1] of [[.618, .621], [-.121, -.118]]) g.at(0, (y0 + y1) / 2, 0, q => q.lathe([[.0138, -.0015], [.0168, -.0015], [.0168, .0015], [.0138, .0015], [.0138, -.0015]], 14));
    g.use(M(0x6f7376, .5, .85)); for (let i = 0; i < 7; i++) g.at(0, .588 + i * .0043, 0, q => q.cyl(.0174, .0171, .0019, 14)); g.use(M(0x777b7d, .42, .9)).at(0, .535, 0, q => q.lathe([[.0168, -.030], [.0222, -.028], [.0226, -.020], [.0216, -.018], [.0216, .018], [.0226, .020], [.0222, .028], [.0168, .030]], 16)); // a coupling still screwed to it
    const K = M(0x6b3d22, .95, .15); for (const [y, h, a0, a1] of [[.42, .06, .4, 2.6], [.30, .03, 3.5, 5.2], [.12, .045, 1.2, 3.1], [-.08, .05, 4.2, 6.1], [.20, .02, .2, 1.0]]) g.use(K).at(0, y, 0, q => q.cyl(.01705, .01705, h, 8, { cap: false, a0, a1 }));
  },
  kunci(g) { const B = M(0x33363a, .42, .8); g.use(B).tube([[0, -.10, 0], [0, .10, 0], [0, .33, 0], [0, .375, .004], [0, .395, .026], [0, .398, .055]], .0098, 10, { n: 22 }); g.at(0, .398, .068, q => q.cyl(.0165, .0165, .042, 12, { ax: 'z' })); g.use(M(0x8c9093, .3, .95)).at(0, .398, .0885, q => q.lathe([[.0105, 0], [.0165, 0], [.0168, -.004]], 12, { ax: 'z' })); g.use(TANAH).at(0, .398, .086, q => q.cyl(.0105, .0105, .004, 6, { ax: 'z' })); g.use(M(0x9a9da0, .3, .95)).at(0, -.108, 0, q => q.cyl(.004, .0098, .018, 8)); g.use(M(0x2a2c2f, .8)).at(0, -.01, 0, q => q.cyl(.0135, .0130, .15, 10)); },
  balok(g) { const K = M(0xb58a50, .85, 0, 'wood'); g.use(K).at(0, .24, 0, q => q.box(.048, 1.12, .068, { g: 'y', b: .0035, s: .3 })); g.use(tone(K, .72)); for (const y of [.8004, -.3204]) g.at(0, y, 0, q => q.box(.0465, .0014, .0665)); g.use(tone(K, .55)); for (const [y, x] of [[.55, .008], [.12, -.01], [-.16, .006]]) for (const s of [-1, 1]) g.at(x, y, s * .0342, q => q.ball(.008, .011, .0006, 7, 4)); g.use(M(0xb7201a, .9)).at(0, .70, 0, q => q.box(.0486, .022, .0686, { b: .003 })); g.use(M(0x8d8f90, .4, .9)); for (const [y, z] of [[.735, .012], [.64, -.015]]) g.at(.0246, y, z, q => q.cyl(.0032, .0032, .002, 7, { ax: 'x' })); },
  kursi(g) { // upside down in his hands: the back with the grip, the seat, and the legs first
    const C = { ...M(0xffffff, .42), t: 2 }; g.under(new T.Matrix4().makeRotationX(Math.PI).setPosition(0, .775, -.17), q => {
      q.use(C); q.at(0, .435, 0, [.03, 0, 0], a => a.box(.415, .022, .40, { b: .010 })); q.at(0, .410, .196, a => a.box(.40, .042, .014, { b: .006 })); for (const s of [-1, 1]) q.at(s * .200, .412, 0, a => a.box(.014, .040, .39, { b: .006 }));
      for (const x of [-1, 1]) for (const [z, dz, h] of [[.170, .035, .425], [-.170, -.050, .425]]) { q.use(C).tube([[x * .188, h, z], [x * .205, h / 2, z + dz * .5], [x * .222, .008, z + dz]], t => .0185 - .005 * t, 8, { n: 5 }); q.use(HITAM).at(x * .222, .005, z + dz, a => a.cyl(.0155, .0150, .010, 8)); }
      q.use(C); const p = (x, y) => [x, y, -.180 - .11 * Math.max(0, (y - .43) / .36) ** 1.2 - .02 * (1 - (x / .2) ** 2)]; for (const s of [-1, 1]) q.tube([p(s * .190, .42), p(s * .192, .56), p(s * .185, .70), p(s * .165, .775)], .015, 8, { n: 10 }); q.tube([-.168, -.09, 0, .09, .168].map(x => p(x, .782 + .012 * (1 - (x / .17) ** 2))), .0175, 8, { n: 12 }); q.tube([-.19, -.1, 0, .1, .19].map(x => p(x, .515)), .011, 7, { n: 10 }); for (const x of [-.10, -.034, .034, .10]) q.tube([p(x, .515), p(x * 1.02, .65), p(x, .780)], .0115, 7, { n: 6 });
    });
  },
  sapu(g) { // the bristles away from him
    const P = { ...M(0xffffff, .5), t: 2 }; g.use(P).at(0, .15, 0, q => q.cyl(.0118, .0118, 1.22, 9)); g.use(M(0xe9e4d8, .5)); for (let i = 0; i < 9; i++) g.at(0, -.36 + i * .125, 0, q => q.cyl(.0121, .0121, .030, 9, { cap: false })); g.use(HITAM).at(0, -.455, 0, q => q.cyl(.010, .0135, .02, 9)); g.use(P).at(0, .762, 0, q => q.lathe([[.013, -.05], [.020, -.03], [.045, .0], [.105, .028], [.108, .045], [0, .046]], 14, { sy: .30 }));
    g.use(M(0x1a1410, .97)); for (const s of [0, 1]) g.surf((u, v) => { const x = (u - .5) * 2, w = .105 + .035 * v; return [x * w, .795 + v * (.185 - .030 * x * x), (s ? -1 : 1) * .028 * Math.sqrt(Math.max(0, 1 - x * x * .92)) * (1 + .15 * v) * (1 - .55 * v)]; }, 16, 3, s ? {} : { inv: true }); for (let i = 0; i < 40; i++) { const x = ((i * .618) % 1 - .5) * 2, z = ((i * .381) % 1 - .5) * .036; g.tube([[x * .104, .80, z], [x * .125, .90, z * 1.3], [x * .142, .965 + .035 * Math.cos(i * 2.1) - .03 * x * x, z * 1.5]], .0022, 3, { curve: false }); }
  },
  bambu(g) { const B = M(0xa8a254, .42), T_ = tone(B, .62), n = 6, y0 = -.58, h = 1.70 / n; for (let i = 0; i < n; i++) { const y = y0 + h * i, r = .0222 - .0009 * i; g.use(tone(B, 1 + .10 * Math.sin(i * 2.4))).at(0, y + h / 2, 0, q => q.lathe([[r * 1.05, -h / 2], [r * .97, -h / 2 + .02], [r * .96, 0], [r * .97, h / 2 - .02], [r * 1.03, h / 2]], 12)); g.use(T_).at(0, y + h, 0, q => q.lathe([[r * .97, -.006], [r * 1.12, -.001], [r * 1.12, .001], [r * .97, .006]], 12)); } g.use(tone(M(0xd8c994, .8), 1)); for (const [y, s] of [[1.12, 1], [-.58, -1]]) g.at(0, y, 0, q => q.lathe([[.012, .0006 * s], [.0212, .0004 * s]], 12)); g.use(TANAH); for (const [y, s] of [[1.119, 1], [-.579, -1]]) g.at(0, y, 0, q => q.cyl(.0122, .0122, .001, 9)), void s; },
  trisula(g) { // ironwood and bronze, three points of blued steel, and the stone the water answers to
    const K = M(0x2a1a12, .55, 0, 'wood'), P = M(0x9a6b2e, .34, .95), B = M(0x8fb0c0, .20, .97), G_ = M(0x51606a, .34, .95); g.use(K).at(0, -.04, 0, q => q.cyl(.0165, .0165, 1.90, 12, { cap: false })); g.use(M(0x1b2230, .95, 0, 'fabric')); for (let i = 0; i < 30; i++) g.at(0, -.36 + i * .0245, 0, [.10 * (i & 1 ? 1 : -1), 0, .10], q => q.cyl(.0186, .0186, .0225, 10, { cap: false }));
    g.use(P); for (const y of [-.385, .385, .60, -.62]) g.at(0, y, 0, q => q.lathe([[.0165, -.016], [.0232, -.012], [.0205, -.005], [.0248, 0], [.0205, .005], [.0232, .012], [.0165, .016]], 14)); g.at(0, -1.0, 0, q => q.lathe([[.0008, -.075], [.0135, -.030], [.0215, .0], [.0190, .012], [.0165, .05]], 14)); g.at(0, .905, 0, q => q.lathe([[.0165, -.055], [.0265, -.040], [.0215, -.018], [.0325, .012], [.0385, .040], [.0290, .066], [.0180, .080]], 16, { sy: .72 }));
    // a point: flat, with a ridge down the middle. P: its line, w: half its width along it, t: half its thickness
    const mata = (L, w, t, n = 18) => { const pos = u => { const m = L.length - 1, x = Math.min(m - 1e-6, u * m), i = Math.floor(x), f = x - i, a_ = L[Math.max(0, i - 1)], b_ = L[i], c_ = L[i + 1], d_ = L[Math.min(m, i + 2)]; return [0, 1].map(k => .5 * (2 * b_[k] + (c_[k] - a_[k]) * f + (2 * a_[k] - 5 * b_[k] + 4 * c_[k] - d_[k]) * f * f + (3 * b_[k] - a_[k] - 3 * c_[k] + d_[k]) * f * f * f)); }; for (const s of [1, -1]) g.surf((u, v) => { const p = pos(v), q = pos(Math.min(1, v + .01)), r = pos(Math.max(0, v - .01)), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, e = (u - .5) * 2, W = w(v) + .0007; return [p[0] + dy / l * e * W, p[1] - dx / l * e * W, s * t(v) * (1 - Math.abs(e)) ** .8]; }, 8, n, s > 0 ? { inv: true } : {}); };
    g.use(B); mata([[0, .93], [0, 1.10], [0, 1.28], [0, 1.42]], v => .030 * (1 - v ** 3) * (.62 + .60 * Math.sin(Math.min(1, v * 1.25) * 2.6)), v => .0105 * (1 - v * .85)); for (const s of [-1, 1]) { mata([[s * .012, .955], [s * .085, .965], [s * .128, 1.045], [s * .118, 1.17], [s * .100, 1.315]], v => .0265 * (1 - v ** 3) * (.75 + .45 * Math.sin(v * 3)), v => .0100 * (1 - v * .85), 24); mata([[s * .070, .985], [s * .135, .955], [s * .175, .895], [s * .182, .835]], v => .0190 * (1 - v ** 2.4), v => .0080 * (1 - v * .9), 14); }
    g.use(G_); for (const s of [1, -1]) g.at(0, .955, s * .0165, q => q.lathe([[.0265, -.003 * s], [.0265, .004 * s], [.0205, .006 * s]], 18, { ax: 'z' })); g.use({ ...M(0x2fc4e8, .10, .2) }); for (const s of [1, -1]) g.at(0, .955, s * .0205, q => q.ball(.0195, .0195, .0085, 16, 10));
  },
  cakra(g) { // two wheels of gold one inside the other, eight curved blades, eight stones the colour of coals. It lies in x and y
    const E = M(0xc08a2e, .28, .95), D = M(0x5a3812, .45, .9), B = M(0x3a3230, .30, .94), K = M(0xd9a94a, .20, .96), pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    g.use(E).lathe([[.322, -.009], [.332, -.0165], [.350, -.013], [.362, -.021], [.390, -.021], [.402, -.011], [.402, .011], [.390, .021], [.362, .021], [.350, .013], [.332, .0165], [.322, .009], [.322, -.009]], 72, { ax: 'z' }); g.lathe([[.262, -.006], [.268, -.0115], [.280, -.0115], [.286, -.006], [.286, .006], [.280, .0115], [.268, .0115], [.262, .006], [.262, -.006]], 60, { ax: 'z' });
    g.use(D); for (const s of [1, -1]) g.at(0, 0, s * .0212, q => q.lathe([[.368, 0], [.368, .0012 * s], [.384, .0012 * s], [.384, 0]], 72, { ax: 'z' })); g.use(K); for (let i = 0; i < 48; i++) { const [x, y] = pol(.376, i / 48 * Math.PI * 2 + .065); for (const s of [1, -1]) g.at(x, y, s * .0222, q => q.ball(.0060, .0060, .0032, 7, 4)); }
    for (let i = 0; i < 8; i++) {
      const a0 = i / 8 * Math.PI * 2, W = v => .062 * (1 - v ** 2.1) * (.80 + .30 * Math.sin(Math.min(1, v * 1.5) * 2.4)) + .0008, pos = v => pol(.388 + .190 * v, a0 + .62 * Math.max(0, v) ** 1.55 - .06), t = v => .0125 * (1 - .82 * v); g.use(B);
      for (const s of [1, -1]) g.surf((u, v) => { const p = pos(v), q = pos(v + .012), r = pos(v - .012), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, e = (u - .5) * 2; return [p[0] + dy / l * e * W(v), p[1] - dx / l * e * W(v), s * t(v) * (1 - Math.abs(e)) ** .75]; }, 8, 18, s > 0 ? { inv: true } : {});
      g.use(E); { const b = a0 + .20, P = [pol(.281, b - .10), pol(.300, b - .02), pol(.326, b + .02)].map(q => [...q, 0]); g.tube(P, .0072, 7, { n: 6 }); const Q = [pol(.281, b + .10), pol(.300, b + .02), pol(.326, b - .02)].map(q => [...q, 0]); g.tube(Q, .0072, 7, { n: 6 }); }
      { const [x, y] = pol(.376, a0 + .0); g.use(K); for (const s of [1, -1]) g.at(x, y, s * .020, q => q.lathe([[.0225, 0], [.0225, .0055 * s], [.0165, .0080 * s]], 14, { ax: 'z' })); g.use({ ...M(0xff7a18, .10, .1) }); for (const s of [1, -1]) g.at(x, y, s * .0245, q => q.ball(.0165, .0165, .0085, 12, 7)); }
    }
  },
  potongan(g) { g.use({ ...M(0xffffff, .85, 0, 'wood'), t: 2 }); g.box(.030, .36, .030, { g: 'y', b: .003 }); for (let i = 0; i < 7; i++) { const x = ((i * .618) % 1 - .5) * .024, z = ((i * .381) % 1 - .5) * .024, l = .03 + .05 * ((i * .27) % 1); g.at(x, .18 + l / 2, z, [((i * .7) % 1 - .5) * .3, 0, ((i * .43) % 1 - .5) * .3], q => q.cyl(.0052, .0004, l, 4)); } },
  pecahan(g) { g.use({ ...M(0xffffff, .42), t: 2 }); g.tube([[-.008, -.12, 0], [.004, 0, .012], [-.004, .12, 0]], t => .016 - .004 * t, 7, { n: 6 }); g.at(.02, .05, 0, [0, .4, .3], q => q.box(.07, .06, .010, { b: .003 })); },
};
const BANYAK = { pipa: 4, kunci: 3, helm: 5, balok: 4, kursi: 4, sapu: 4, bambu: 3, trisula: 3, cakra: 3, potongan: 8, pecahan: 12 }, G = 9.8, a = V3(), b = V3(), c = V3(), d = V3(), x = V3(), z = V3(), m = new T.Matrix4(), m2 = new T.Matrix4(), h0 = V3(), h1 = V3(), h2 = V3(), h3 = V3(), acak = (p, q) => p + Math.random() * (q - p);
// how a stick lies in a closed hand (tools/orang/tongkat.py), and where it comes out of the hands of a body whose joints are given as rows. R, rest: his joints, w: 0 left, 1 right -> C the middle of the fist, D the way it points
const TENGAH = [.014, -.086, -.024], POROS = [-.28, .08, -.955];
export function kepalan(R, rest, w, C, D) { const j = w ? 17 : 9, s = w ? 1 : -1, o = j * 12, r = rest[j], px = r.x + TENGAH[0] * s, py = r.y + TENGAH[1], pz = r.z + TENGAH[2], ax = POROS[0] * s, ay = POROS[1], az = POROS[2]; C.set(R[o] * px + R[o + 1] * py + R[o + 2] * pz + R[o + 3], R[o + 4] * px + R[o + 5] * py + R[o + 6] * pz + R[o + 7], R[o + 8] * px + R[o + 9] * py + R[o + 10] * pz + R[o + 11]); D.set(R[o] * ax + R[o + 1] * ay + R[o + 2] * az, R[o + 4] * ax + R[o + 5] * ay + R[o + 6] * az, R[o + 8] * ax + R[o + 9] * ay + R[o + 10] * az).normalize(); }
void NJ;

// one of them. st: 'tangan' somebody has it, 'terbang' it is in the air, 'lantai' it lies there
export class Benda {
  constructor(k, w) { this.k = k; this.s = SENJATA[k]; this.awet = this.s.awet; const W = WARNA[k]; this.warna = [...(w || (W ? linear(W[Math.floor(Math.random() * W.length)]) : [1, 1, 1])), 0]; this.a = V3(); this.b = V3(); this.va = V3(); this.vb = V3(); this.f = V3(0, 0, 1); this.pu = 0; this.vp = 0; this.st = 'lantai'; this.t = 0; this.diam = 0; this.k0 = 1; this.L = this.s.depan + this.s.belakang; this.B = this.s.tali ? new Bandul() : null; this.P = this.s.s === 5 ? new Cakra() : null; this.C = V3(); }
  // somebody has it: C the middle of the grip, D which way it points, in metres
  di(C, D, dt, o) { this.C.copy(C); if (this.B) { /* on its strap: where it is, is its own business */ const B = this.B; if (this.st !== 'tangan') { B.ada = 0; } B.step(C, dt, o); this.a.copy(B.c).addScaledVector(B.u, -.162); this.b.copy(B.c).addScaledVector(B.u, .125); this.va.copy(B.v); this.vb.copy(B.v); this.st = 'tangan'; return; } a.copy(C).addScaledVector(D, -this.s.belakang); b.copy(C).addScaledVector(D, this.s.depan); if (this.st === 'tangan' && dt > 0) { this.va.subVectors(a, this.a).divideScalar(dt); this.vb.subVectors(b, this.b).divideScalar(dt); } else { this.va.set(0, 0, 0); this.vb.set(0, 0, 0); } this.a.copy(a); this.b.copy(b); this.st = 'tangan'; }
  // let go of. v: how fast it goes on, putar: how much of its swing it keeps
  lepas(vx, vy, vz, putar = .35) { c.addVectors(this.va, this.vb).multiplyScalar(.5); for (const v of [this.va, this.vb]) { v.sub(c).multiplyScalar(putar); if (v.length() > 6) v.setLength(6); v.x += vx; v.y += vy; v.z += vz; } this.st = 'terbang'; this.t = 0; this.diam = 0; if (this.P) this.P.ada = 0; this.vp = this.P ? 0 : acak(-6, 6); this.bunyiT = 0; if (this.B) this.B.ada = 0; return this; }
  taruh(px, py, pz, hd, tegak) { const L = this.L; if (tegak) { this.a.set(px, py + L, pz); this.b.set(px, py, pz); this.f.set(Math.sin(hd), 0, -Math.cos(hd)); } else { const y = py + this.s.r; this.a.set(px - Math.sin(hd) * L / 2, y, pz + Math.cos(hd) * L / 2); this.b.set(px + Math.sin(hd) * L / 2, y, pz - Math.cos(hd) * L / 2); this.f.set(0, 1, 0); } this.st = 'lantai'; return this; }
  get tengah() { return c.addVectors(this.a, this.b).multiplyScalar(.5); }
  // how far somebody stands from it, on the ground
  jauh(px, pz) { const A = this.a, B = this.b, ux = B.x - A.x, uz = B.z - A.z, l = ux * ux + uz * uz, t = l > 1e-6 ? clamp(((px - A.x) * ux + (pz - A.z) * uz) / l, 0, 1) : 0; return Math.hypot(px - A.x - ux * t, pz - A.z - uz * t); }
  step(dt, H, bunyi) {
    this.t += dt; if (this.st !== 'terbang') return; const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n, r = this.s.r; let bentur = 0;
    for (let i = 0; i < n; i++) {
      a.copy(this.a); b.copy(this.b); this.va.y -= G * h; this.vb.y -= G * h; this.a.addScaledVector(this.va, h); this.b.addScaledVector(this.vb, h); d.subVectors(this.b, this.a); const l = d.length() || 1e-6, e = (l - this.L) / l / 2; this.a.addScaledVector(d, e); this.b.addScaledVector(d, -e); let kena = 0;
      for (const [p, q, v] of [[this.a, a, this.va], [this.b, b, this.vb]]) { v.subVectors(p, q).divideScalar(h); const g = H(p.x, p.z) + r; if (p.y < g) { const k = -v.y; p.y = g; if (k > .5) { bentur = Math.max(bentur, k); v.y = k * (this.s.bunyi === 'besi' ? .34 : .26); this.vp *= .6; this.vp += acak(-1, 1) * k; } else v.y = 0; const s = Math.exp(-(k > .5 ? 14 : 5) * h * (k > .5 ? 6 : 1)); v.x *= s; v.z *= s; kena++; } } this.pu += this.vp * h; if (this.P && kena) { this.vp = 0; this.f.y += (this.f.y < 0 ? -1 : 1) * 9 * h; this.f.normalize(); } if (kena) this.vp *= Math.exp(-6 * h); this.diam = kena === 2 && this.va.length() + this.vb.length() < .5 ? this.diam + h : 0;
    }
    if (bentur > .7 && this.t > this.bunyiT) { this.bunyiT = this.t + .07; bunyi?.(this, clamp(bentur * .16, .12, 1)); } if (this.diam > .25 || this.t > 6) { this.st = 'lantai'; this.va.set(0, 0, 0); this.vb.set(0, 0, 0); }
  }
  // where it is, as a matrix, seen from O
  matriks(o, O) { d.subVectors(this.b, this.a).normalize(); x.crossVectors(d, this.f); if (x.lengthSq() < 1e-4) x.crossVectors(d, z.set(0, 0, 1)); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); z.crossVectors(x, d); if (this.pu) { const cs = Math.cos(this.pu), sn = Math.sin(this.pu); a.copy(x).multiplyScalar(cs).addScaledVector(z, sn); z.multiplyScalar(cs).addScaledVector(x, -sn); x.copy(a); } c.copy(this.a).addScaledVector(d, this.s.belakang).sub(O); if (this.k0 !== 1) { x.multiplyScalar(this.k0); d.multiplyScalar(this.k0); z.multiplyScalar(this.k0); } return o.makeBasis(x, d, z).setPosition(c); }
}

const POLOS = [1, 1, 1, .3], HAL = [0, 0, 0, 0], TAK = [-1, -1, -1, -1], RUAS = 7, U0 = V3(0, 1, 0), U1 = V3(), Z1 = V3(), B1 = V3(), B2 = V3(), p0 = V3(), p1 = V3(), y1 = V3(), BM = (dx, A, U, Z, X_) => m2.makeBasis(X_, h3.copy(U).multiplyScalar(-1), z.copy(Z).multiplyScalar(-1)).setPosition(A.x + X_.x * dx, A.y + X_.y * dx, A.z + X_.z * dx);
// all there are, and how they are drawn
// one of them on its own, to be drawn some other way (out of water, out of light)
export const cetak = k => { const g = new Geo(900 + k.length); BENTUK[k](g); return (PERBESAR[k] || (q => q))(g.build()); };
// what has to be read from ten metres off is heavier than it would be in a museum
const PERBESAR = { trisula(g) { const P = g.attributes.position, A = P.array, s = P.itemSize || 3; for (let i = 0; i < P.count; i++) { const o = i * s, y = A[o + 1], k = clamp((y - .84) / .08, 0, 1); A[o] *= 1.55 + (1.34 - 1.55) * k; A[o + 2] *= 1.55 + (2.1 - 1.55) * k; if (y > .9) A[o + 1] = .9 + (y - .9) * 1.18; } P.needsUpdate = true; g.boundingSphere = null; g.computeBoundingSphere(); return g; } };
export class Senjata {
  // hl: the helmet, cut out of the figure that wears it, with the paint of that figure on it
  constructor(gfx, mat, hl) {
    this.B = {}; for (const k in BENTUK) { const q = this.B[k] = new Batch(gfx, cetak(k), mat, L_WORLD, VA, BANYAK[k]); q.begin(); q.end(); }
    { const k = hl.k, n = k.n, j = new Uint8Array(n * 3), w = new Uint8Array(n * 2), b64 = a => { let s = ''; for (const x of a) s += String.fromCharCode(x); return btoa(s); }, g = hl.bentuk({ ...k, j: b64(j), w: b64(w), l: k.i })[0]; g.boundingSphere = new T.Sphere(new T.Vector3(0, .15, 0), .24); const q = this.B.helm = new Batch(gfx, g, uberMaterial({ name: 'helm', vehicle: true, orang: hl.o }), L_WORLD, VA, BANYAK.helm); q.begin(); q.end(); this.jt = k.t; this.warnaH = hl.B; }
    this.L = []; this.z = [1, 1, 1, 0]; this.on = [.12, 0, 0, 0]; const buat = (seed, f, n) => { const g = new Geo(seed); f(g); const q = new Batch(gfx, g.build(), mat, L_WORLD, VA, n); q.begin(); q.end(); return q; };
    // webbing, a piece of it one long; the buckle; the ring it is sewn to
    this.T = buat(77, g => { g.use(M(0x24262a, .88, 0, 'fabric')).at(0, .5, 0, p => p.box(.0235, 1, .0030)); g.use(M(0x3c4046, .9, 0, 'fabric')); for (const x of [-.0090, .0090]) g.at(x, .5, 0, p => p.box(.0013, 1, .0036)); }, 84);
    this.K = buat(78, g => { g.use(M(0x17181a, .42)).at(0, 0, 0, p => p.box(.031, .046, .0125, { b: .0035, s: .3 })); g.use(M(0xb3201b, .38)).at(0, .004, .0066, p => p.box(.015, .017, .004, { b: .0015 })); g.use(M(0x8b9094, .32, .95)).at(0, -.026, 0, p => p.box(.027, .007, .0062, { b: .0014 })); }, 6);
    this.R = buat(79, g => { g.use(M(0x9a9fa4, .28, .95)).at(0, 0, 0, p => p.cyl(.0088, .0088, .0044, 14, { ax: 'x' })); g.at(0, .0125, 0, p => p.box(.0036, .011, .026, { b: .001 })); }, 12);
  }
  get meshes() { return [...Object.values(this.B), this.T, this.K, this.R].map(q => q.mesh); }
  baru(k, w) { const q = new Benda(k, w); this.L.push(q); const b = q.s.bentuk || k, n = this.L.filter(p => (p.s.bentuk || p.k) === b); if (n.length > BANYAK[b]) this.buang(n.find(p => p.st !== 'tangan') || n[0]); return q; }
  buang(q) { const i = this.L.indexOf(q); if (i >= 0) this.L.splice(i, 1); }
  bersih() { this.L.length = 0; this.hide(); }
  // it breaks: two halves of a stick, or bits of a chair
  patah(q) { this.buang(q); const plastik = q.s.bunyi === 'plastik', n = plastik ? 4 : 2; for (let i = 0; i < n; i++) { const p = this.baru(plastik ? 'pecahan' : 'potongan', plastik ? q.warna.slice(0, 3) : q.k === 'bambu' ? linear(0xa9a65a) : undefined), t = plastik ? .3 + .6 * Math.random() : i ? .22 : .74; c.lerpVectors(q.a, q.b, t); d.subVectors(q.b, q.a).normalize(); if (plastik) d.add(x.set(acak(-1, 1), acak(-1, 1), acak(-1, 1))).normalize(); p.di(c, d, 0); p.lepas(acak(-1.6, 1.6), acak(1.2, 3.2), acak(-1.6, 1.6), 0); p.va.x += acak(-2, 2); p.vb.y += acak(-2, 2); p.sampah = 1; } }
  step(dt, H, bunyi) { for (const q of this.L) q.step(dt, H, bunyi); if (this.L.some(q => q.sampah && q.t > 9)) this.L = this.L.filter(q => !(q.sampah && q.t > 9)); }
  // the nearest one that lies within reach
  dekat(px, pz, r, siapa) { let k = r, o = null; for (const q of this.L) { if (q.st === 'tangan' || !q.s.s || q.s.pusaka || q.st === 'terbang' && q.t < .35 || siapa && !siapa(q)) continue; const e = q.jauh(px, pz); if (e < k) { k = e; o = q; } } return o; }
  draw(O) {
    const E = [this.T, this.K, this.R]; for (const k in this.B) this.B[k].begin(); for (const q of E) q.begin(); for (const q of this.L) if (!q.gaib) { const k = q.s.bentuk || q.k, e = q.matriks(m, O).elements; if (k === 'helm') this.B.helm.push(e, POLOS, q.s.ku ? this.warnaH : q.warna, HAL, TAK); else this.B[k].push(e, this.z, q.warna, this.on, TAK); if (q.B) this.tali(q, O); } for (const k in this.B) { this.B[k].mark(); this.B[k].end(); } for (const q of E) { q.mark(); q.end(); }
  }
  hide() { for (const q of [...Object.values(this.B), this.T, this.K, this.R]) { q.begin(); q.end(); } }
  // The strap: sewn to a ring on either side, buckled, and held in his fist where both halves meet. Taut it is straight, slack it hangs in a bow; in the air it trails behind
  tali(q, O) {
    if (this.T.n > 70) return; const e = m.elements, X = (x, y, z, o) => o.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]), [jx, jy, jz] = this.jt, k0 = q.k0 || 1, pegang = q.st === 'tangan' || q.ikat, H = X(0, -.150, jz, h0); if (pegang) H.copy(q.C).sub(O); U1.set(e[4], e[5], e[6]).divideScalar(k0); /* crown */ Z1.set(e[8], e[9], e[10]).divideScalar(k0); /* where it looks */
    X(0, jy, jz, h1); d.subVectors(h1, H); const jauh = d.length() || 1e-3; d.divideScalar(jauh); // from the fist to the mouth of the helmet
    for (const s of [-1, 1]) {
      const A = X(s * jx, jy, jz, h1), l = A.distanceTo(H), sisa = Math.max(0, .315 * k0 - l), r = Math.min(.45, .30 + sisa * .8) * l; B1.copy(A).addScaledVector(U1, -r * .75).addScaledVector(x.set(e[0], e[1], e[2]), s * sisa * .10); B2.copy(H).addScaledVector(d, r * .9); if (sisa > .004) { const t = pegang ? sisa * .62 : 0; B1.y -= t; B2.y -= t; } p0.copy(A); let py = 0;
      this.R.push(BM(s * .0025, A, U1, Z1, x).elements, this.z, this.z, this.on, TAK);
      for (let i = 1; i <= RUAS; i++) {
        const t = i / RUAS, u = 1 - t, a_ = u * u * u, b_ = 3 * u * u * t, c_ = 3 * u * t * t, d_ = t * t * t; p1.set(A.x * a_ + B1.x * b_ + B2.x * c_ + H.x * d_, A.y * a_ + B1.y * b_ + B2.y * c_ + H.y * d_, A.z * a_ + B1.z * b_ + B2.z * c_ + H.z * d_); y1.subVectors(p1, p0); const w = y1.length(); if (w < 1e-4) continue; y1.divideScalar(w); x.copy(Z1).addScaledVector(y1, -Z1.dot(y1)); if (x.lengthSq() < 1e-3) x.copy(U1).addScaledVector(y1, -U1.dot(y1)); x.normalize(); z.crossVectors(x, y1); m2.makeBasis(x, h3.copy(y1).multiplyScalar(w * 1.05), z).setPosition(p0.x + z.x * s * .0016 * t, p0.y + z.y * s * .0016 * t, p0.z + z.z * s * .0016 * t); this.T.push(m2.elements, this.z, this.z, this.on, TAK);
        if (s > 0 && py < .56 && t >= .56) { m2.makeBasis(x, y1, z).setPosition(h2.lerpVectors(p0, p1, .5)); this.K.push(m2.elements, this.z, this.z, this.on, TAK); } py = t; p0.copy(p1);
      }
    }
    // what sticks out of the other side of his fist
    if (pegang && !q.ikat) { x.copy(Z1).addScaledVector(d, -Z1.dot(d)); if (x.lengthSq() > 1e-3) { x.normalize(); y1.copy(d).multiplyScalar(-1).addScaledVector(U0, -.35).normalize(); x.addScaledVector(y1, -x.dot(y1)).normalize(); z.crossVectors(x, y1); m2.makeBasis(x, h3.copy(y1).multiplyScalar(.075), z).setPosition(H); this.T.push(m2.elements, this.z, this.z, this.on, TAK); } }
  }
}
