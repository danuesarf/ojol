// What people along the road have in their hands: a broom of palm ribs, a red flag, a hoe, a tray of drinks on a strap, a phone, and the racing bike under whoever is out for a ride
import { T, V3, L_WORLD } from './gfx.js';
import { Geo, M } from './geo.js';
import { Batch, VA } from './kit.js';

const KAYU = M(0xb18c56, .72, 0, 'wood'), HITAM = M(0x17181b, .5), NON = [-1, -1, -1, -1];
// each stands on its own handle: up +y, away from him -z
const BENTUK = {
  sapu(g) { // from the top of the handle down
    g.use(KAYU).at(0, -.62, 0, q => q.cyl(.0115, .0125, 1.26, 7)); for (const y of [-.18, -.46, -.78, -1.04]) g.at(0, y, 0, q => q.cyl(.0142, .0142, .012, 7)); g.use(M(0x8e2a22, .8, 0, 'fabric')).at(0, -1.20, 0, q => q.cyl(.030, .036, .07, 9)); g.use(M(0x8c6a3a, .95)); for (let i = 0; i < 46; i++) { const a = (i * .618 % 1) * 2 - 1, b = (i * .381 % 1) * 2 - 1, r = .014, w = .19 * a, d = .055 * b, l = .30 + .06 * Math.cos(i * 2.3); g.tube([[r * a, -1.21, r * b], [r * a + w * .45, -1.21 - l * .55, r * b + d * .6], [w, -1.21 - l, d + .02]], .0024, 3, { curve: false }); } },
  bendera(g) { // from the fist up
    g.use(KAYU).at(0, .26, 0, q => q.cyl(.010, .011, .84, 7)); const w = { ...M(0xc81b16, .85, 0, 'fabric'), t: 0 }, f = (u, v) => [.012 + u * .46, .66 - v * .40 - .05 * u * u, .030 * Math.sin(u * 8 + v * 1.4) * (.3 + u)]; g.use(w).surf(f, 12, 5, { ul: .5, vl: .4 }).surf(f, 12, 5, { ul: .5, vl: .4, inv: true }); },
  cangkul(g) { // from the end of the handle down to the blade
    g.use(KAYU).at(0, -.60, 0, q => q.cyl(.0155, .0175, 1.24, 8)); g.use(M(0x3b3d40, .45, .7)).at(0, -1.19, 0, q => q.cyl(.027, .027, .075, 9)); g.at(0, -1.245, .085, [1.18, 0, 0], q => q.box(.165, .235, .007, { b: .002 })); },
  nampan(g) { // on the front of him, in the place where it hangs when he stands still
    const K = [0x2f8a4c, 0xd23a2a, 0xe2b32e, 0x3c7fc4, 0xe8e4da, 0x7a3f1f]; g.use(M(0x2f69a8, .45)); for (const [x, z, w, d] of [[0, -.505, .50, .012], [0, -.195, .50, .012], [-.245, -.35, .012, .32], [.245, -.35, .012, .32]]) g.at(x, .985, z, q => q.box(w, .085, d)); g.use(M(0x24527f, .6)).at(0, .948, -.35, q => q.box(.49, .010, .31)); g.use(HITAM); for (const s of [-1, 1]) g.tube([[s * .243, 1.02, -.24], [s * .205, 1.20, -.155], [s * .150, 1.40, -.055], [s * .095, 1.475, .050]], .0085, 5, { n: 9 }); g.tube([[-.095, 1.475, .050], [0, 1.462, .085], [.095, 1.475, .050]], .0085, 5, { n: 5 });
    for (let i = 0; i < 12; i++) { const x = -.20 + (i % 6) * .080, z = -.455 + (i > 5 ? .085 : 0), c = K[(i * 5 + 1) % 6], h = i % 3 ? .15 : .115; g.use({ ...M(c, .18), t: 0 }).at(x, .955 + h / 2, z, q => q.cyl(.027, .029, h, 9)); g.use(M(0xe9e6de, .4)).at(x, .955 + h * .55, z, q => q.cyl(.0295, .0295, h * .30, 9)); g.use(M(i & 1 ? 0xf0efe9 : 0x23262b, .4)).at(x, .955 + h + .012, z, q => q.cyl(.0135, .0135, .024, 8)); }
    for (let i = 0; i < 4; i++) { g.use(M([0xf1ede2, 0x5fb4d6, 0xe36a8c, 0xf1ede2][i], .7)).at(-.16 + i * .105, .985 + (i & 1) * .012, -.262, [0, (i - 1.5) * .12, 0], q => q.box(.088, .062, .108, { b: .008 })); } g.use(M(0xc9a233, .6)).at(.215, .975, -.27, q => q.box(.034, .045, .13)); },
  hp(g) { g.use(M(0x101114, .22)).box(.074, .154, .0085, { b: .003 }); g.use({ ...M(0x9fc4e8, .3), k: 8 }).at(0, 0, .0052, q => q.box(.066, .144, .0006)); },
};
const BANYAK = { sapu: 4, bendera: 4, cangkul: 6, nampan: 2, hp: 8 };
export class Alat {
  constructor(gfx, mat) { this.B = {}; for (const k in BENTUK) { const g = new Geo(700); BENTUK[k](g); const b = this.B[k] = new Batch(gfx, g.build(), mat, L_WORLD, VA, BANYAK[k]); b.begin(); b.end(); } this.m = new T.Matrix4(); this.z = [0, 0, 0, 0]; this.on = [.12, 0, 0, 0]; this.a = V3(); this.b = V3(); this.c = V3(); }
  get mesh() { return Object.values(this.B).map(b => b.mesh); }
  mulai() { for (const k in this.B) this.B[k].begin(); }
  // m: where he is, q: where the thing is with him
  taruh(k, m, q) { this.B[k].push(this.m.multiplyMatrices(m, q).elements, this.z, this.z, this.on, NON); }
  selesai() { for (const k in this.B) { const b = this.B[k]; b.mark(); b.end(); } }
  // a stick through p that points along d, its face turned to f
  tongkat(o, p, d, f, s = 1) { const y = this.b.copy(d).normalize(), x = this.a.crossVectors(y, f).normalize(), z = this.c.crossVectors(x, y); return o.makeBasis(x, y, z).scale(this.m1 ??= V3(1, 1, 1).setScalar(s)).setPosition(p); }
}
