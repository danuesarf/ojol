// Truk engkel, colt diesel double, fuso bak kayu, tangki, box, dump, kontainer. All own designs, no maker's badges.
import { Matrix4 } from '../vendor/three.min.js';
import { Geo, M } from './geo.js';

export const BLK = M(0x1b1c1f, .55), DRK = M(0x232428, .8, 0, 'paint'), CHA = M(0x2a2826, .82, .1, 'zinc'), RUB = M(0x18181a, .93, 0, 'leather'), CHR = M(0xd9dbde, .17, 1), STE = M(0x8f9397, .45, .8), GLS = M(0x0b1015, .05), WHT = M(0xe9e8e2, .45), RED = M(0xb01712, .45), YEL = M(0xe0a312, .5);
export const BODY = M(0xffffff, .36, 0, 'paint', { t: 2 }), TRIM = M(0xffffff, .55, 0, 'paint', { t: 1 }), TWOOD = M(0xffffff, .72, 0, 'wood', { t: 1 }), WOOD = M(0x5f4630, .86, 0, 'wood'), OLD = M(0x54402e, .9, 0, 'wood'), NAT = M(0xa98d66, .86, 0, 'wood'), CREAM = M(0xdccfa8, .7, 0, 'wood');
export const HEAD = M(0xeef2f6, .07, 0, 'paint', { k: 1 }), TAIL = M(0xa3120e, .18, 0, 'paint', { k: 2 }), BRAKE = M(0xa3120e, .18, 0, 'paint', { k: 3 }), AMBL = M(0xd8720c, .18, 0, 'paint', { k: 4 }), AMBR = M(0xd8720c, .18, 0, 'paint', { k: 5 }), MARK = M(0xd8850c, .25, 0, 'paint', { k: 8 });
const PIC = M(0xffffff, .62), GLOSS = M(0xffffff, .3);
const S = (x, z, r, kind) => ({ x, z, r, kind }); // wheels

// cab-over cab. Drawn 1.9 wide, 2.16 high, 1.62 long with its front at z=0, then scaled to size
function cab(g, w, h, L, z0, o = {}) {
  const W = 1.9; g.at(0, 0, z0, q => q.under(scale(w / W, h / 2.16, L / 1.62), g => {
    const arch = []; for (let i = 0; i <= 6; i++) { const a = .24 + (Math.PI - .48) * i / 6; arch.push([.86 + Math.cos(a) * .50, .50 + Math.sin(a) * .47]); }
    g.use(BODY).side([[.05, .50], [0, .70], [-.02, .98], [0, 1.23], [.05, 1.31], [.34, 2.02], [.43, 2.12], [.60, 2.16], [1.50, 2.155], [1.59, 2.10], [1.62, 1.98], [1.62, .611], ...arch, [.33, .50]], W, .045, { crease: .55 });
    g.use(BLK).slab(-.9, .45, .30, .9, .98, 1.5); // dark arch
    // windscreen and side glass, each on a black rubber surround
    const ws = [[-.012, 1.30], [.29, 2.03]], nx = -.924, ny = .383; const shield = (hw0, hw1, e, a, b) => { const p = (t, x) => { const z = .045 + (.335 - .045) * t, y = 1.315 + (2.015 - 1.315) * t; return [x, y + ny * e, z + nx * e]; }; g.quad([p(a, hw0), p(a, -hw0), p(b, -hw1), p(b, hw1)]); };
    g.use(BLK); shield(.90, .84, .004, -.03, 1.02); g.use(GLS); shield(.855, .80, .008, .03, .965);
    g.use(BLK).at(-.35, 1.335, .015, [-.40, 0, .12], q => q.box(.62, .014, .012)).at(.32, 1.335, .015, [-.40, 0, .12], q => q.box(.62, .014, .012));
    g.mirrorX((g, m) => {
      const X = W / 2; const win = (e, z0, z1, y0, y1) => g.quad([[X + e, y0, z0 + .02], [X + e, y1, z0 + .27], [X + e, y1, z1], [X + e, y0, z1]]);
      g.use(BLK); win(.002, .19, 1.46, 1.27, 2.02); g.use(GLS); win(.005, .235, 1.42, 1.31, 1.985); g.use(BLK).slab(X, 1.3, .60, X + .010, 1.99, .625);
      for (const z of [.17, 1.485]) g.slab(X - .004, .68, z, X + .002, z > 1 ? 2.04 : 1.27, z + .012); g.slab(X - .004, .67, .17, X + .002, .682, 1.49);
      g.use(BLK).slab(X, 1.12, 1.24, X + .03, 1.16, 1.40); g.slab(X - .02, .46, .92, X + .06, .52, 1.3); // handle, step
      g.use(DRK).slab(X - .02, 1.05, .03, X + .012, 1.10, 1.52); // belt strip
      // corner: indicator, headlamp
      g.use(BLK).at(X - .235, .83, -.012, q => q.box(.42, .235, .06, { b: .015 })); g.use(CHR).at(X - .28, .83, -.03, q => q.box(.27, .19, .04, { b: .02 })); g.use(HEAD).at(X - .28, .83, -.046, q => q.box(.245, .165, .03, { b: .03 }));
      g.use(m > 0 ? AMBR : AMBL).at(X - .08, .83, -.018, q => q.box(.11, .17, .07, { b: .02 })); g.at(X - .01, 1.02, .10, q => q.box(.03, .07, .12, { b: .01 }));
      // mirrors on tube arms
      g.use(BLK).tube([[X - .04, 1.86, .28], [X + .10, 1.90, .10], [X + .20, 1.80, .02], [X + .20, 1.28, .0], [X + .08, 1.20, .06], [X - .02, 1.20, .10]], .013, 6);
      g.at(X + .215, 1.60, .0, [0, .12, 0], q => { q.box(.19, .36, .055, { b: .022 }); q.use(CHR).at(0, 0, .029, r => r.box(.155, .32, .004)); });
      g.use(MARK).at(X - .2, 2.17, .55, q => q.box(.09, .035, .05, { b: .01 }));
    });
    g.use(BLK).at(0, .84, -.012, q => q.box(1.02, .30, .05, { b: .012 })); for (let i = 0; i < 4; i++) g.use(i === 1 ? CHR : DRK).at(0, .74 + i * .065, -.04, q => q.box(.98, .022, .02));
    g.use(o.bumper || WHT).at(0, .52, -.01, q => q.box(1.92, .23, .15, { b: .035 })); g.use(BLK).at(0, .40, .04, q => q.box(1.7, .1, .1));
    g.use(PIC).at(0, .52, -.088, [0, Math.PI, 0], q => q.pic(.42, .135, 2));
    g.use(DRK).at(0, 1.13, -.022, [.05, 0, 0], q => q.box(1.3, .012, .01));
    if (o.visor !== false) g.use(TRIM).at(0, 2.10, .24, [.35, 0, 0], q => q.box(1.7, .03, .30, { b: .01 }));
  }));
}
const scale = (x, y, z) => new Matrix4().makeScale(x, y, z);

function rails(g, z0, z1, y, hw = .38) { g.use(CHA); for (const s of [-1, 1]) g.slab(s * hw - .035, y - .20, z0, s * hw + .035, y, z1, { s: 1.5 }); for (let z = z0 + .4; z < z1; z += .95) g.slab(-hw, y - .15, z, hw, y - .03, z + .07); }
function axle(g, z, r, w) { g.use(CHA).at(0, r, z, q => q.cyl(.07, .07, w - .3, 8, { ax: 'x' }).ball(.20, .19, .21, 10, 7)); g.mirrorX(g => { g.use(CHA).at(w / 2 - .52, r + .12, z, q => q.box(.09, .06, 1.15, { b: .01 })); }); }
function tank(g, x, y, z, r, L) { g.use(M(0x4c4f52, .5, .4, 'zinc')).at(x, y, z, q => q.cyl(r, r, L, 16, { ax: 'z' })); g.use(BLK); for (const k of [-.3, .3]) g.at(x, y, z + L * k, q => q.cyl(r + .008, r + .008, .05, 16, { ax: 'z', cap: false })); g.use(STE).at(x + Math.sign(x) * r * .6, y + r * .85, z - L * .3, q => q.cyl(.04, .04, .05, 10)); }

// planks between the axles that keep bikes out from under the truck
function guard(g, x, z0, z1, top = .92) {
  const L = z1 - z0; g.use(NAT); for (const y of [top - .10, top - .40]) g.at(x, y, (z0 + z1) / 2, [0, Math.PI / 2, 0], q => q.planks(L, .125, 1, { t: .032, vary: .15, gap: 0 }));
  const n = Math.max(2, Math.round(L / .85)); for (let i = 0; i <= n; i++) g.use(i === n ? CREAM : NAT).at(x - Math.sign(x) * .045, top - .25, z0 + .06 + (L - .12) * i / n, q => q.box(.055, .66, .085, { g: 'y', b: .006 }));
}
function lamps(g, x, y, z, m) { g.use(BLK).at(x, y, z, q => q.box(.46, .155, .06, { b: .012 })); g.use(TAIL).at(x + .145 * m, y, z + .03, q => q.cyl(.058, .058, .03, 14, { ax: 'z' })); g.use(BRAKE).at(x, y, z + .03, q => q.cyl(.058, .058, .03, 14, { ax: 'z' })); g.use(m > 0 ? AMBR : AMBL).at(x - .145 * m, y, z + .03, q => q.cyl(.058, .058, .03, 14, { ax: 'z' })); }
function rearEnd(g, z, w, y, o = {}) { // cross beam, lights, plate, striped bumper, mud flaps
  g.use(CHA).at(0, y, z - .06, q => q.box(w - .06, .17, .10)); g.mirrorX((g, m) => { lamps(g, w / 2 - .33, y, z + .01, m); });
  g.use(PIC).at(o.px || -.18, y - .01, z + .012, q => q.pic(.43, .135, 2)); g.use(CHA); for (const s of [-1, 1]) g.slab(s * .42 - .035, .46, z - .13, s * .42 + .035, y - .08, z - .07);
  const n = 10, bw = (w - .1) / n; for (let i = 0; i < n; i++) g.use(i % 2 ? WHT : RED).at(-w / 2 + .05 + bw * (i + .5), .50, z - .05, q => q.box(bw, .13, .055));
}
function flaps(g, z, x, w = .54, top = .86) { g.mirrorX((g, m) => { g.use(RUB).at(x, top - .30, z, [.06, 0, 0], q => q.box(w, .60, .012)); g.use(PIC).at(x, top - .36, z + .012, [.06, 0, 0], q => (m < 0 ? q.under(scale(-1, 1, 1), r => r.pic(w * .92, .2, 4)) : q.pic(w * .92, .2, 4))); }); }
function fender(g, x, z, r, w) { g.use(BLK).at(x, r + .02, z, q => q.cyl(r + .10, r + .10, w, 18, { ax: 'x', a0: Math.PI * 1.55, a1: Math.PI * 2.45, cap: false })); }

// slatted timber body with painted posts. zf..zr along the truck, fl floor height, h wall height
function bakKayu(g, zf, zr, w, fl, h, o = {}) {
  const L = zr - zf, zc = (zf + zr) / 2, X = w / 2, nb = o.boards || Math.round(h / .235), board = o.wood || WOOD;
  g.use(OLD); for (let z = zf + .18; z < zr - .1; z += .52) g.at(0, fl - .11, z, q => q.box(w - .02, .10, .08, { g: 'x', s: 1.2 })); g.use(OLD).at(0, fl - .03, zc, q => q.box(w - .04, .05, L, { g: 'z', s: 1.4 }));
  g.mirrorX(g => {
    g.use(CHA).at(X - .02, fl - .055, zc, q => q.box(.06, .11, L, { s: 1.4 }));
    g.use(board).at(X - .035, fl + h / 2, zc, [0, Math.PI / 2, 0], q => q.planks(L, h, nb, { seg: 2, t: .032 }));
    const n = Math.max(3, Math.round(L / (o.gap || .82))); for (let i = 0; i <= n; i++) { const z = zf + .05 + (L - .10) * i / n, top = fl + h + (o.over ?? .06), bot = fl - .20;
      g.use(TWOOD).at(X + .022, (top + bot) / 2, z, q => q.box(.075, top - bot, .10, { g: 'y', b: .007, s: .9 })); g.use(CREAM).at(X + .022, bot - .045, z, q => q.box(.077, .09, .102, { g: 'y', b: .007 }));
      g.use(STE); for (const y of [fl - .06, fl + h * .33, fl + h * .68]) g.at(X + .062, y, z, q => q.ball(.017, .017, .012, 7, 4)); }
    g.use(TWOOD).at(X - .01, fl + h + .03, zc, q => q.box(.13, .075, L + .02, { g: 'z', b: .008, s: 1.4 }));
  });
  // headboard with a peak over the cab
  g.use(board).at(0, fl + h / 2 + .05, zf + .02, q => q.planks(w - .1, h + .1, nb, { t: .035 }));
  if (o.peak) { const y = fl + h; g.use(TWOOD).at(0, y + .06, zf - .02, q => q.box(w + .06, .10, .10, { b: .01 })); g.use(TRIM).at(0, y - .02, zf - o.peak / 2, [-.16, 0, 0], q => q.box(w - .04, .035, o.peak, { b: .008 })); g.mirrorX(g => g.at(X - .02, 0, 0, q => q.use(TRIM).side([[zf, y - .34], [zf, y + .10], [zf - o.peak, y + .02], [zf - o.peak, y - .10]], .03, .004))); g.use(PIC).at(0, y - .04, zf - o.peak - .012, [0, Math.PI, 0], q => q.pic(w - .3, .24, 3)); }
}
function tailgate(g, z, w, fl, h, o = {}) { // painted back: art panel, frame, upper boards
  const X = w / 2, ah = o.art, y0 = fl + .02; g.use(TWOOD); for (const s of [-1, 1]) g.at(s * (X - .045), fl + h / 2 - .06, z + .01, q => q.box(.11, h + .26, .09, { g: 'y', b: .008, s: 1 }));
  g.at(0, fl - .02, z + .012, q => q.box(w - .02, .09, .085, { g: 'x', b: .008, s: 1 })); g.at(0, y0 + ah + .045, z + .012, q => q.box(w - .02, .075, .08, { g: 'x', b: .008, s: 1 }));
  g.use(BLK).at(0, y0 + ah / 2, z - .012, q => q.box(w - .16, ah, .03)); g.use(PIC).at(0, y0 + ah / 2, z + .006, q => q.pic(w - .20, ah - .02, 1));
  const rest = h - ah - .10; if (rest > .15) { g.use(o.wood || WOOD).at(0, y0 + ah + .09 + rest / 2, z - .01, q => q.planks(w - .18, rest, Math.max(1, Math.round(rest / .235)), { seg: 1, t: .032 })); g.use(TWOOD).at(0, fl + h + .03, z, q => q.box(w - .02, .08, .10, { g: 'x', b: .008, s: 1 })); g.at(0, y0 + ah + .09 + rest / 2, z + .02, q => q.box(.09, rest, .05, { g: 'y', b: .006 })); }
  g.use(STE); for (const x of [-.72, .72]) g.at(x * w / 2, y0 + ah * .5, z + .03, q => q.box(.045, ah * .92, .02, { b: .005 })); // hinges and pins
  for (const s of [-1, 1]) g.tube([[s * (X - .06), y0 + ah + .02, z + .06], [s * (X - .03), y0 + ah * .6, z + .075], [s * (X - .12), y0 + .06, z + .06]], .008, 5);
}
function terpal(g, zf, zr, w, y, hump, m, seed = 1) { // tarpaulin roped down over the load
  const L = zr - zf, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, n = (u, v) => Math.sin(u * 9 + seed) * .35 + Math.sin(v * 7 + u * 5 + seed * 2) * .4 + Math.sin(u * 23 + v * 17) * .14 + Math.sin(u * 41 - v * 29) * .07;
  const f = (u, v, up = 0) => { const a = (v - .5) * 2, e = sm(Math.min(u, 1 - u) * L * 1.7), k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(a), 3.4))), hang = Math.max(0, Math.abs(a) - .93) * 5; return [a * (w / 2 + .06 + up), y - .16 * (1 - e) - hang * .5 + (hump * k * (.25 + .75 * e) * e) * (1 + .17 * n(u, v)) + up, zf + L * u]; };
  g.use(m).surf((u, v) => f(u, v), 34, 20, { ul: L, vl: w }); g.use(M(0xcdb68a, .9, 0, 'fabric')); for (let i = 1; i < 7; i++) { const p = []; for (let j = 0; j <= 14; j++) p.push(f(i / 7 + (i % 2 ? .02 : -.02) * (j / 14 - .5), j / 14, .014)); g.tube(p, .010, 5, { curve: false }); }
}

// steel body: ribbed walls, rails, rust. o.lat: open lattice above the solid wall
const STEEL = M(0xffffff, .5, .05, 'zinc', { t: 1 }), PICT = M(0xffffff, .52, 0, 'paint', { t: 1 });
function lattice(g, len, h, n) { // diamonds between two rails, in the xy plane
  g.use(STEEL).at(0, h - .025, 0, q => q.box(len, .05, .045, { b: .006 })).at(0, .025, 0, q => q.box(len, .05, .045, { b: .006 })); const p = len / n, a = Math.atan2(h - .06, p / 2), L = Math.hypot(h - .06, p / 2); for (let i = 0; i < n * 2; i++) { const x = -len / 2 + p / 4 + i * p / 2; for (const s of [-1, 1]) g.at(x, h / 2, s * .008, [0, 0, s * a], q => q.box(L, .026, .018)); } for (let i = 0; i <= n; i++) g.at(-len / 2 + i * p, h / 2, 0, q => q.box(.04, h, .042));
}
function bakBesi(g, zf, zr, w, fl, h, o = {}) {
  const L = zr - zf, zc = (zf + zr) / 2, X = w / 2; g.use(CHA); for (let z = zf + .2; z < zr - .1; z += .5) g.at(0, fl - .10, z, q => q.box(w - .04, .10, .07)); g.use(STEEL).at(0, fl - .02, zc, q => q.box(w - .04, .05, L, { s: 1.2 }));
  g.mirrorX(g => {
    g.use(STEEL).at(X - .03, fl + h / 2, zc, q => q.box(.03, h, L, { s: .9 })); const n = Math.round(L / (o.rib || .46)); for (let i = 0; i <= n; i++) g.at(X + .012, fl + h / 2 - .02, zf + .035 + (L - .07) * i / n, q => q.box(.055, h + .06, .075, { b: .012, s: 1 }));
    for (const [y, t] of [[fl + .02, .10], [fl + h * .52, .06], [fl + h - .02, .09]]) g.at(X + .004, y, zc, q => q.box(.075, t, L, { b: .012, s: 1.2 })); if (o.lat) g.at(X - .02, fl + h, zc, [0, Math.PI / 2, 0], q => lattice(q, L, o.lat, Math.round(L / .72)));
    g.use(CHA).at(X - .02, fl - .09, zc, q => q.box(.05, .09, L, { s: 1.4 })); g.use(STE); for (let i = 0; i < 5; i++) g.at(X + .02, fl - .11, zf + .4 + i * (L - .8) / 4, q => q.box(.03, .05, .06)); });
  g.use(STEEL).at(0, fl + (h + (o.lat || 0)) / 2 + .10, zf + .02, q => q.box(w - .06, h + (o.lat || 0) + .2, .05, { s: 1 })); for (const x of [-.6, 0, .6]) g.at(x * w / 2, fl + h / 2 + .1, zf - .02, q => q.box(.07, h + .2, .05));
}
function gateBesi(g, z, w, fl, h, o = {}) { // solid gate carries the lettering, open lattice or old boards above it
  const X = w / 2, ah = o.art, top = h + (o.lat || 0); g.use(STEEL); for (const s of [-1, 1]) g.at(s * (X - .035), fl + top / 2 - .04, z + .01, q => q.box(.08, top + .14, .085, { b: .012, s: 1 }));
  g.at(0, fl + ah / 2, z - .005, q => q.box(w - .12, ah, .03, { s: 1 })); for (const y of [fl + .015, fl + ah]) g.at(0, y, z + .012, q => q.box(w - .1, .065, .055, { b: .012, s: 1 })); g.use(PICT).at(0, fl + ah / 2 + .01, z + .0125, q => q.pic(w - .24, ah - .09, 1));
  const up = top - ah - .06; if (up > .12) { if (o.boards) g.use(M(0x8d8371, .92, 0, 'wood')).at(0, fl + ah + .05 + up / 2, z - .01, q => q.planks(w - .16, up, Math.max(1, Math.round(up / .24)), { t: .03 })); else g.at(0, fl + ah + .035, z, q => lattice(q, w - .15, up, 3)); g.use(STEEL).at(0, fl + top, z + .005, q => q.box(w - .02, .07, .07, { b: .012 })); }
  g.use(STE); for (const x of [-.78, .78]) for (const y of [fl + .06, fl + ah - .02]) g.at(x * X, y, z + .045, q => q.box(.10, .05, .03, { b: .008 })); for (const s of [-1, 1]) g.tube([[s * (X - .06), fl + ah + .02, z + .06], [s * (X - .02), fl + ah * .6, z + .075], [s * (X - .10), fl + .04, z + .06]], .008, 5);
}
function crown(g, w, y, z) { const h = .46, o = [[-w / 2 + .10, 0], [w / 2 - .10, 0], [w / 2 + .03, h * .42], [w / 2 - .02, h * .80], [w / 2 - .22, h], [-w / 2 + .22, h], [-w / 2 + .02, h * .80], [-w / 2 - .03, h * .42]]; g.at(0, y, z, [.30, 0, 0], q => { q.use(TRIM).prism(o, .05, .012); q.use(PIC).at(0, h * .52, -.027, [0, Math.PI, 0], r => r.pic(w - .34, .24, 3)); q.use(MARK); for (const x of [-.8, -.4, 0, .4, .8]) q.at(x * w * .5, h + .01, 0, r => r.box(.09, .035, .05, { b: .01 })); }); g.use(CHA); for (const s of [-1, 1]) g.at(s * w * .32, y + .14, z + .20, [-.7, 0, 0], q => q.box(.03, .40, .03)); }

const T_BRN = M(0x5b3d2c, .6, 0, 'tarp'), T_BLUE = M(0x2d5f93, .55, 0, 'tarp'), T_ORG = M(0xc25a1c, .55, 0, 'tarp'), T_GREY = M(0x7f8f93, .5, 0, 'tarp'), T_GRN = M(0x3e5d3c, .6, 0, 'tarp');

// 4 wheels, short bed: truk engkel "kepala kuning"
export function engkel() {
  const g = new Geo(11), w = 1.78, zf = -2.35, bed0 = -.86, bed1 = 2.36, fl = .93; rails(g, zf + .5, bed1 - .05, .80, .34); cab(g, 1.72, 2.02, 1.42, zf); axle(g, 1.28, .385, 1.7); axle(g, zf + .76, .385, 1.7);
  bakKayu(g, bed0, bed1, w, fl, .86, { boards: 4, gap: .64, over: .03, wood: M(0x7a5230, .85, 0, 'wood') }); tailgate(g, bed1, w, fl, .86, { art: .66 }); rearEnd(g, bed1 - .02, w, .70); flaps(g, bed1 - .28, .60, .42, .80); guard(g, w / 2 - .08, -.62, .72, .80); guard(g, -w / 2 + .08, -.62, .72, .80); tank(g, .52, .52, -.2, .19, .62); g.mirrorX(g => fender(g, .70, 1.28, .385, .24));
  terpal(g, bed0 + .05, bed1 - .06, w - .12, fl + .84, .46, T_ORG, 3);
  return { geo: g, len: 4.85, wid: w + .1, hgt: 2.25, wheels: [S(.70, zf + .76, .385, 'f'), S(.70, 1.28, .385, 'f')], art: 'wide', name: 'Truk engkel' };
}
// colt diesel double, tall timber sides
export function double() {
  const g = new Geo(12), w = 2.06, zf = -3.15, bed0 = -1.42, bed1 = 3.12, fl = 1.06; rails(g, zf + .5, bed1 - .05, .92, .38); cab(g, 1.95, 2.24, 1.60, zf); axle(g, 1.55, .43, 1.9); axle(g, zf + .86, .43, 1.9);
  bakKayu(g, bed0, bed1, w, fl, 1.78, { gap: .78, peak: .62 }); tailgate(g, bed1, w, fl, 1.78, { art: 1.14 }); rearEnd(g, bed1 - .02, w, .82); flaps(g, bed1 - .55, .74); guard(g, w / 2 - .09, -1.12, .82, .90); guard(g, -w / 2 + .09, -1.12, .82, .90); tank(g, -.62, .60, -.35, .22, .85); g.use(BLK).at(.62, .60, -.5, q => q.box(.4, .36, .5, { b: .02 })); g.mirrorX(g => fender(g, .76, 1.55, .43, .50));
  return { geo: g, len: 6.45, wid: w + .12, hgt: 3.0, wheels: [S(.80, zf + .86, .43, 'f'), S(.76, 1.55, .43, 'r')], art: 'big', name: 'Colt diesel double' };
}
export function doubleTerpal() { const v = double(); terpal(v.geo, -1.36, 3.04, 1.94, 1.06 + 1.76, .62, T_GREY, 7); v.hgt = 3.5; return v; }

// steel-bodied trucks, the yellow and lime-green kind that fill the Pantura
export function engkelBesi() {
  const g = new Geo(61), w = 1.80, zf = -2.35, b0 = -.86, b1 = 2.40, fl = .93, h = .62; rails(g, zf + .5, b1 - .05, .80, .34); cab(g, 1.72, 2.02, 1.42, zf, { visor: false }); axle(g, 1.28, .385, 1.7); axle(g, zf + .76, .385, 1.7); bakBesi(g, b0, b1, w, fl, h, { lat: .34 }); gateBesi(g, b1, w, fl, h, { art: .62, lat: .34 }); rearEnd(g, b1 - .02, w, .70); flaps(g, b1 - .28, .60, .42, .80); guard(g, w / 2 - .08, -.62, .72, .80); guard(g, -w / 2 + .08, -.62, .72, .80); tank(g, .52, .52, -.2, .19, .62); g.mirrorX(g => fender(g, .70, 1.28, .385, .24));
  g.use(M(0xc9b48c, .95, 0, 'fabric')); for (let z = b0 + .4; z < b1 - .40; z += .50) for (const x of [-.52, 0, .52]) for (let k = 0; k < 2; k++) g.use(M(k ? 0xd8cba8 : 0xb9a57c, .95, 0, 'fabric')).at(x + g.rnd(-.04, .04), fl + .16 + k * .27, z + g.rnd(-.03, .03), [g.rnd(-.06, .06), g.rnd(-.15, .15), 0], q => q.ball(.29, .155, .30, 10, 7));
  return { geo: g, len: 4.9, wid: w + .1, hgt: 2.1, wheels: [S(.70, zf + .76, .385, 'f'), S(.70, 1.28, .385, 'f')], art: 'hand2', name: 'Truk engkel' };
}
export function doubleBesi() {
  const g = new Geo(62), w = 2.10, zf = -3.15, b0 = -1.42, b1 = 3.16, fl = 1.06, h = 1.36; rails(g, zf + .5, b1 - .05, .92, .38); cab(g, 1.95, 2.24, 1.60, zf, { visor: false }); crown(g, 1.9, 2.20, zf + .52); axle(g, 1.55, .43, 1.9); axle(g, zf + .86, .43, 1.9); bakBesi(g, b0, b1, w, fl, h, { lat: .46 }); gateBesi(g, b1, w, fl, h, { art: 1.16, lat: .46 }); rearEnd(g, b1 - .02, w, .82); flaps(g, b1 - .55, .74); guard(g, w / 2 - .09, -1.12, .82, .90); guard(g, -w / 2 + .09, -1.12, .82, .90); tank(g, -.62, .60, -.35, .22, .85); g.use(BLK).at(.62, .60, -.5, q => q.box(.4, .36, .5, { b: .02 })); g.mirrorX(g => fender(g, .76, 1.55, .43, .50));
  terpal(g, b0 + .06, b1 - .10, w - .10, fl + h + .44, .55, T_BRN, 11); return { geo: g, len: 6.5, wid: w + .12, hgt: 3.45, wheels: [S(.80, zf + .86, .43, 'f'), S(.76, 1.55, .43, 'r')], art: 'hand', name: 'Colt diesel double' };
}
export function tronton() {
  const g = new Geo(63), w = 2.44, zf = -4.75, b0 = -2.62, b1 = 4.86, fl = 1.26, h = 1.62; rails(g, zf + .5, b1 - .05, 1.10, .42); cab(g, 2.38, 2.80, 1.98, zf, { visor: false }); crown(g, 2.3, 2.76, zf + .62); for (const z of [2.0, 3.3]) axle(g, z, .5, 2.3); axle(g, zf + 1.05, .5, 2.3); bakBesi(g, b0, b1, w, fl, h, { lat: .5, rib: .5 }); gateBesi(g, b1, w, fl, h, { art: 1.36, lat: .5, boards: 1 }); rearEnd(g, b1 - .02, w, 1.0); flaps(g, b1 - .55, .86, .6, 1.0); guard(g, w / 2 - .09, -2.2, 1.18, 1.06); guard(g, -w / 2 + .09, -2.2, 1.18, 1.06); tank(g, -.78, .72, -1.2, .29, 1.15); g.use(BLK).at(.78, .70, -1.4, q => q.box(.45, .42, .7, { b: .02 })); g.mirrorX(g => { fender(g, .92, 2.0, .5, .56); fender(g, .92, 3.3, .5, .56); });
  terpal(g, b0 + .06, b1 - .12, w - .10, fl + h + .48, .85, T_BLUE, 4); return { geo: g, len: 9.75, wid: w + .12, hgt: 4.2, wheels: [S(.98, zf + 1.05, .5, 'f'), S(.90, 2.0, .5, 'r'), S(.90, 3.3, .5, 'r')], art: 'hand', name: 'Tronton' };
}

// big ten-wheeler with timber walls and tarpaulin
export function fuso() {
  const g = new Geo(13), w = 2.42, zf = -4.65, bed0 = -2.55, bed1 = 4.62, fl = 1.26; rails(g, zf + .5, bed1 - .05, 1.10, .42); cab(g, 2.36, 2.78, 1.95, zf); for (const z of [1.95, 3.25]) axle(g, z, .50, 2.3); axle(g, zf + 1.05, .50, 2.3);
  bakKayu(g, bed0, bed1, w, fl, 2.18, { gap: .90, peak: .80 }); tailgate(g, bed1, w, fl, 2.18, { art: 1.36 }); rearEnd(g, bed1 - .02, w, 1.00); flaps(g, bed1 - .55, .86, .6, 1.0); guard(g, w / 2 - .09, -2.15, 1.15, 1.06); guard(g, -w / 2 + .09, -2.15, 1.15, 1.06); tank(g, -.78, .72, -1.2, .29, 1.15); g.use(BLK).at(.78, .70, -1.4, q => q.box(.45, .42, .7, { b: .02 })); g.use(RUB).at(0, .78, 4.02, q => q.cyl(.46, .46, .24, 20)); g.mirrorX(g => { fender(g, .92, 1.95, .5, .56); fender(g, .92, 3.25, .5, .56); });
  terpal(g, bed0 + .05, bed1 - .08, w - .14, fl + 2.16, .55, T_BLUE, 5);
  return { geo: g, len: 9.4, wid: w + .12, hgt: 3.95, wheels: [S(.98, zf + 1.05, .5, 'f'), S(.90, 1.95, .5, 'r'), S(.90, 3.25, .5, 'r')], art: 'big', name: 'Fuso bak kayu' };
}
export function tangki() {
  const g = new Geo(14), w = 2.42, zf = -4.35, t0 = -2.15, t1 = 4.22, yc = 2.18; rails(g, zf + .5, t1 - .1, 1.12, .42); cab(g, 2.36, 2.70, 1.95, zf); for (const z of [1.75, 3.05]) axle(g, z, .50, 2.3); axle(g, zf + 1.05, .50, 2.3);
  const P = M(0xffffff, .40, .15, 'paint', { t: 2 }), rx = 1.17, ry = .98; g.use(P).at(0, yc, 0, q => q.lathe([[0, t0 - .16], [.55, t0 - .13], [.88, t0 - .04], [1, t0 + .10], [1, 0], [1, 1.1], [1, 2.2], [1, t1 - .10], [.88, t1 + .04], [.55, t1 + .13], [0, t1 + .16]].map(p => [p[0], p[1]]), 40, { ax: 'z', sx: ry, sy: rx }));
  // lathe about z: sx scales y, sy scales x
  g.use(WHT); for (const z of [t0 + .12, -.55, 1.05, 2.65, t1 - .12]) { const p = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; p.push([Math.cos(a) * (rx + .012), yc + Math.sin(a) * (ry + .012), z]); } g.tube(p, .020, 6, { curve: false, cap: false }); }
  g.use(CHA).at(0, yc + ry + .06, 1, q => q.box(.62, .03, 5.4, { s: 1.5 })); for (const z of [-.9, 1.2, 3.1]) g.use(STE).at(0, yc + ry + .05, z, q => q.cyl(.24, .24, .14, 16)); g.use(STE); for (const s of [-1, 1]) g.tube([[s * .34, yc + ry + .02, -1.7], [s * .34, yc + ry + .34, -1.5], [s * .34, yc + ry + .34, 3.5], [s * .34, yc + ry + .02, 3.7]], .018, 6);
  g.mirrorX(g => { g.use(BLK).at(.98, 1.21, 1.02, q => q.box(.36, .10, 6.2, { s: 1.5 })); g.use(CHA).at(1.13, 1.02, .75, q => q.cyl(.085, .085, 5.5, 14, { ax: 'z' })); g.use(STE); for (const z of [-1.8, .7, 3.3]) g.at(1.13, 1.02, z, q => q.cyl(.105, .105, .06, 14, { ax: 'z' })); g.use(CHA); for (const z of [-1.5, .4, 2.4, 3.8]) g.slab(.45, 1.05, z, 1.0, 1.35, z + .1); });
  g.use(PIC).at(0, yc + .30, t1 + .165, q => q.pic(1.36, .42, 1)); g.at(0, yc - .28, t1 + .17, q => q.pic(.86, .3, 3)); g.use(STE); for (const s of [-1, 1]) g.tube([[.72 + s * .16, 1.0, t1 + .16], [.72 + s * .16, 2.6, t1 + .20], [.6 + s * .16, 3.15, t1 - .05]], .016, 6); for (let y = 1.15; y < 2.9; y += .3) g.at(.72, y, t1 + .175, q => q.box(.32, .02, .025));
  rearEnd(g, t1 + .10, w, 1.0, { px: -.3 }); flaps(g, 3.75, .86, .6, 1.0); guard(g, w / 2 - .09, -2.05, .92, 1.0); guard(g, -w / 2 + .09, -2.05, .92, 1.0); g.mirrorX(g => { fender(g, .92, 1.75, .5, .56); fender(g, .92, 3.05, .5, .56); });
  return { geo: g, len: 8.95, wid: w + .1, hgt: 3.35, wheels: [S(.98, zf + 1.05, .5, 'f'), S(.90, 1.75, .5, 'r'), S(.90, 3.05, .5, 'r')], art: 'tank', name: 'Truk tangki' };
}
export function boxTruck() {
  const g = new Geo(15), w = 2.08, zf = -3.1, b0 = -1.36, b1 = 3.08, fl = 1.02, h = 2.12, AL = M(0xdfe2e3, .42, .25, 'paint'); rails(g, zf + .5, b1, .92, .38); cab(g, 1.95, 2.22, 1.60, zf); axle(g, 1.5, .43, 1.9); axle(g, zf + .86, .43, 1.9);
  g.use(AL).at(0, fl + h / 2, (b0 + b1) / 2, q => q.box(w, h, b1 - b0, { b: .03, s: 1.2 })); g.use(STE); g.mirrorX(g => { for (const y of [fl + .03, fl + h - .03]) g.at(w / 2, y, (b0 + b1) / 2, q => q.box(.05, .09, b1 - b0 + .02, { s: 2 })); for (let z = b0 + .3; z < b1; z += .42) g.at(w / 2 + .003, fl + h / 2, z, q => q.box(.012, h - .16, .03)); g.at(w / 2 - .03, fl + h / 2, b1, q => q.box(.08, h, .05, { b: .01 })); });
  g.use(BLK).at(0, fl + h / 2, b1 + .001, q => q.box(.014, h - .08, .012)); g.use(STE); for (const x of [-.55, -.22, .22, .55]) { g.at(x, fl + h / 2, b1 + .03, q => q.cyl(.014, .014, h - .1, 8)); g.at(x + .06, fl + .75, b1 + .035, q => q.box(.16, .03, .02)); }
  g.use(PIC).at(0, fl + 1.52, b1 + .010, q => q.pic(1.62, .5, 1)); g.mirrorX((g, m) => g.use(PIC).at(w / 2 + .016, fl + 1.2, (b0 + b1) / 2, [0, Math.PI / 2, 0], q => m < 0 ? q.under(scale(-1, 1, 1), r => r.pic(2.7, .82, 3)) : q.pic(2.7, .82, 3)));
  rearEnd(g, b1, w, .82); flaps(g, b1 - .55, .74); guard(g, w / 2 - .09, -1.1, .78, .90); guard(g, -w / 2 + .09, -1.1, .78, .90); tank(g, -.62, .6, -.3, .22, .8); g.mirrorX(g => fender(g, .76, 1.5, .43, .5));
  return { geo: g, len: 6.3, wid: w + .06, hgt: 3.2, wheels: [S(.80, zf + .86, .43, 'f'), S(.76, 1.5, .43, 'r')], art: 'box', name: 'Truk box' };
}
export function dump() {
  const g = new Geo(16), w = 2.12, zf = -3.0, b0 = -1.30, b1 = 2.95, fl = 1.12, h = 1.15, P = M(0xffffff, .5, .1, 'zinc', { t: 1 }), SAND = M(0x9a7c50, .97, 0, 'concrete'); rails(g, zf + .5, b1 - .1, .92, .38); cab(g, 1.95, 2.24, 1.60, zf); axle(g, 1.45, .43, 1.9); axle(g, zf + .86, .43, 1.9);
  g.use(P).at(0, fl + .03, (b0 + b1) / 2, q => q.box(w - .1, .07, b1 - b0, { s: 1.2 })); g.mirrorX(g => { g.use(P).at(w / 2 - .03, fl + h / 2, (b0 + b1) / 2, q => q.box(.05, h, b1 - b0, { s: 1.1 })); for (let i = 0; i <= 6; i++) g.at(w / 2 + .02, fl + h / 2 - .06, b0 + .06 + (b1 - b0 - .12) * i / 6, q => q.box(.09, h + .14, .11, { b: .018 })); for (const y of [fl + h, fl + .02]) g.at(w / 2 + .005, y, (b0 + b1) / 2, q => q.box(.11, .09, b1 - b0, { b: .015, s: 1.4 })); });
  g.use(P).at(0, fl + h / 2 + .16, b0 + .02, q => q.box(w - .08, h + .32, .05)); g.at(0, fl + h + .30, b0 - .36, [-.05, 0, 0], q => q.box(w - .12, .05, .80, { b: .01 })); g.at(0, fl + h / 2, b1 - .02, q => q.box(w - .10, h - .04, .05)); for (const x of [-.95, -.33, .33, .95]) g.at(x, fl + h / 2, b1 + .02, q => q.box(.09, h, .06, { b: .012 }));
  g.use(PIC).at(0, fl + h * .56, b1 + .056, q => q.pic(w - .34, .56, 1)); g.use(SAND).surf((u, v) => { const a = (v - .5) * 2, b = (u - .5) * 2, k = Math.max(0, 1 - Math.pow(Math.abs(a), 2.2)) * Math.max(0, 1 - Math.pow(Math.abs(b), 3)); return [a * (w / 2 - .06), fl + h - .16 + .62 * k + .05 * Math.sin(u * 21) * Math.sin(v * 13), b0 + .06 + (b1 - b0 - .12) * u]; }, 16, 12, { ul: 4, vl: 2 });
  rearEnd(g, b1 - .06, w, .84); flaps(g, b1 - .55, .74); guard(g, w / 2 - .09, -1.05, .72, .90); guard(g, -w / 2 + .09, -1.05, .72, .90); tank(g, -.62, .6, -.3, .22, .8); g.mirrorX(g => fender(g, .76, 1.45, .43, .5));
  return { geo: g, len: 6.1, wid: w + .14, hgt: 2.75, wheels: [S(.80, zf + .86, .43, 'f'), S(.76, 1.45, .43, 'r')], art: 'wide', name: 'Dump truck' };
}
export function kontainer() {
  const g = new Geo(17), w = 2.44, zf = -7.6, c0 = -4.72, c1 = 7.45, fl = 1.32, h = 2.56, C = M(0xffffff, .55, .1, 'zinc', { t: 1 }); rails(g, zf + .5, -2.0, 1.02, .42); cab(g, 2.40, 2.86, 2.0, zf); for (const z of [-3.6, 5.05, 6.3]) axle(g, z, .5, 2.3); axle(g, zf + 1.1, .5, 2.3); rails(g, -4.3, c1 - .1, 1.26, .5);
  const n = 40, L = c1 - c0 - .3, prof = []; for (let i = 0; i < n; i++) { const z = c0 + .15 + L * i / n, d = L / n; prof.push([z, 0], [z + d * .32, 0], [z + d * .5, .036], [z + d * .82, .036]); } prof.push([c1 - .15, 0]);
  g.mirrorX(g => { g.use(C); for (let i = 0; i < prof.length - 1; i++) { const [z0, d0] = prof[i], [z1, d1] = prof[i + 1], X = w / 2 - .012; g.quad([[X - d1, fl + .10, z1], [X - d0, fl + .10, z0], [X - d0, fl + h - .08, z0], [X - d1, fl + h - .08, z1]]); }
    for (const y of [fl + .07, fl + h - .04]) g.at(w / 2 - .05, y, (c0 + c1) / 2, q => q.box(.11, .13, c1 - c0, { b: .012, s: 2 })); for (const z of [c0 + .07, c1 - .07]) g.at(w / 2 - .06, fl + h / 2 + .01, z, q => q.box(.13, h, .15, { b: .014, s: 1.3 }));
    g.use(CHA).at(.95, .95, 2.2, q => q.box(.06, .06, 4.3, { s: 1.5 })); for (const z of [.4, 1.8, 3.2]) g.slab(.92, .95, z, .98, 1.2, z + .06); g.use(STE).at(.75, .7, -1.6, q => q.box(.10, 1.0, .12)); fender(g, .92, -3.6, .5, .56); fender(g, .92, 5.05, .5, .56); fender(g, .92, 6.3, .5, .56); });
  g.use(C).at(0, fl + h - .02, (c0 + c1) / 2, q => q.box(w - .1, .05, c1 - c0 - .1, { s: 1.6 })); g.at(0, fl + .06, (c0 + c1) / 2, q => q.box(w - .1, .10, c1 - c0 - .1, { s: 1.6 })); g.at(0, fl + h / 2, c0 + .05, q => q.box(w - .14, h - .1, .04)); g.at(0, fl + h / 2, c1 - .05, q => q.box(w - .14, h - .1, .04)); g.use(BLK).at(0, fl + h / 2, c1 - .026, q => q.box(.016, h - .16, .01));
  g.use(STE); for (const x of [-.86, -.36, .36, .86]) { g.at(x, fl + h / 2, c1 - .005, q => q.cyl(.018, .018, h - .18, 8)); g.at(x + .09, fl + 1.02, c1 + .005, q => q.box(.22, .035, .02)); } g.use(PIC).at(-.60, fl + 1.95, c1 - .022, q => q.pic(.82, .42, 1)); g.at(.62, fl + 1.95, c1 - .022, q => q.pic(.80, .30, 3)); g.mirrorX((g, m) => g.use(PIC).at(w / 2 + .002, fl + 1.62, 1.4, [0, Math.PI / 2, 0], q => m < 0 ? q.under(scale(-1, 1, 1), r => r.pic(4.6, .92, 3)) : q.pic(4.6, .92, 3)));
  rearEnd(g, c1 - .02, w, 1.05); flaps(g, 6.95, .9, .6, 1.02); tank(g, -.85, .74, -5.0, .29, 1.0); g.use(BLK).at(.85, .72, -5.0, q => q.box(.4, .4, .8, { b: .02 }));
  return { geo: g, len: 15.1, wid: w + .06, hgt: 3.92, wheels: [S(1.0, zf + 1.1, .5, 'f'), S(.90, -3.6, .5, 'r'), S(.90, 5.05, .5, 'r'), S(.90, 6.3, .5, 'r')], art: 'cont', name: 'Truk kontainer' };
}

// ------------------------------------------------------------------ wheels: 'f' front/single, 'r' dual rear, 'c' car, 'm' motorbike. Unit radius 1, spin about x
export function wheel(kind) {
  const g = new Geo(21), TY = M(0x1c1c1e, .94, 0, 'leather'), TR = M(0x202022, .95, 0, 'tread', { su: .55 }), RIM = M(0xffffff, .5, .2, 'zinc', { t: 1 }), HOLE = M(0x101012, .9, 0, 'paint', { k: 10 }), HUB = M(0x9a9da0, .4, .7, 'zinc');
  const tyre = (x0, x1, rim, crown = .985) => { const c = (x0 + x1) / 2, h = (x1 - x0) / 2; g.use(TR).lathe([[crown - .02, x0 + h * .14], [1, x0 + h * .42], [1, x1 - h * .42], [crown - .02, x1 - h * .14]], 30, { ax: 'x' }); g.use(TY).lathe([[crown - .02, x1 - h * .14], [.93, x1 - h * .01], [.80, x1 + h * .03], [rim + .02, x1 - h * .10], [rim - .02, x1 - h * .22]], 30, { ax: 'x' }).lathe([[rim - .02, x0 + h * .22], [rim + .02, x0 + h * .10], [.80, x0 - h * .03], [.93, x0 + h * .01], [crown - .02, x0 + h * .14]], 30, { ax: 'x' }); };
  const holes = (x, r, n, hr, sg = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.use(HOLE).at(x, Math.sin(a) * r, Math.cos(a) * r, q => q.cyl(hr, hr, .012, 10, { ax: 'x' })); } }, nuts = (x, r, n) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832; g.use(HUB).at(x, Math.sin(a) * r, Math.cos(a) * r, q => q.cyl(.026, .024, .05, 6, { ax: 'x' })); } };
  if (kind === 'f') { tyre(-.28, .28, .60); g.use(RIM).lathe([[.585, .22], [.56, .10], [.50, .06], [.42, .13], [.30, .20], [.26, .21]], 30, { ax: 'x' }); g.use(HUB).lathe([[.26, .21], [.20, .23], [.17, .34], [.10, .37], [0, .37]], 20, { ax: 'x' }); holes(.10, .47, 8, .058); nuts(.215, .245, 8); }
  if (kind === 'r') { tyre(.10, .60, .60); tyre(-.50, .02, .60); g.use(RIM).lathe([[.585, .55], [.565, .30], [.54, .12], [.44, .07], [.30, .06], [.24, .10]], 30, { ax: 'x' }); g.use(HUB).lathe([[.24, .10], [.20, .12], [.19, .36], [.12, .40], [0, .40]], 20, { ax: 'x' }); holes(.095, .42, 8, .06); nuts(.09, .275, 8); }
  // cars: the spokes are drawn by the shader (kind 24), so they stay clean at any distance and blur when they spin
  if (kind === 'c' || kind === 'c2') { const n = kind === 'c' ? 26 : 13, o = { ax: 'x' }, AL = M(0xffffff, .3, .7, 'paint', { t: 1 }), FACE = M(0xffffff, .3, .7, 'paint', { t: 1, k: 24, su: 1 / .42 }); g.use(TR).lathe([[.965, -.24], [1, -.15], [1, .15], [.965, .24]], n, o); g.use(TY).lathe(n > 20 ? [[.965, .24], [.92, .295], [.80, .315], [.70, .29], [.665, .25]] : [[.965, .24], [.82, .31], [.665, .25]], n, o).lathe([[.70, -.27], [.94, -.29], [.965, -.24]], n, o); if (n > 20) g.use(AL).lathe([[.668, .25], [.635, .262], [.612, .235], [.605, .20]], n, o); g.use(FACE); let was = null; for (const [r, x, k] of [[n > 20 ? .612 : .668, .215, .2], [.34, .17, .12], [0, .185, 0]]) { const l = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.283185, c = Math.cos(a), s = Math.sin(a), q = Math.hypot(1, k); l.push(g.vert(x, s * r, c * r, 1 / q, -s * k / q, -c * k / q, c * r, s * r)); if (was && i) g.face(was[i - 1], l[i - 1], l[i], was[i]); } was = l; } }
  // motorbikes: round tyre, spokes drawn by the shader on both faces (kind 25), a brake disc on the left
  if (kind === 'm' || kind === 'm2') { const near = kind === 'm', n = near ? 24 : 12, o = { ax: 'x' }, AL = M(0xffffff, .32, .6, 'paint', { t: 1 }), FACE = M(0xffffff, .32, .6, 'paint', { t: 1, k: 25, su: 1 / .42 }); g.use(TR).lathe(near ? [[.93, -.135], [.985, -.075], [1, 0], [.985, .075], [.93, .135]] : [[.93, -.135], [1, 0], [.93, .135]], n, o); g.use(TY).lathe(near ? [[.93, .135], [.86, .165], [.79, .145], [.762, .10]] : [[.93, .135], [.84, .165], [.762, .10]], n, o).lathe(near ? [[.762, -.10], [.79, -.145], [.86, -.165], [.93, -.135]] : [[.762, -.10], [.84, -.165], [.93, -.135]], n, o); if (near) g.use(AL).lathe([[.766, .100], [.742, .110], [.722, .078], [.722, -.078], [.742, -.110], [.766, -.100]], n, o);
    for (const sg of near ? [1, -1] : [1, -1]) { let was = null; g.use(FACE); for (const [r, x] of [[near ? .73 : .766, .045], [.20, .055], [0, .055]]) { const l = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.283185, c = Math.cos(a), s = Math.sin(a); l.push(g.vert(x * sg, s * r, c * r, sg, 0, 0, c * r, s * r)); if (was && i) sg > 0 ? g.face(was[i - 1], l[i - 1], l[i], was[i]) : g.face(was[i - 1], was[i], l[i], l[i - 1]); } was = l; } }
    g.use(STE); if (near) { g.cyl(.115, .115, .32, 10, o); g.lathe([[.27, -.135], [.40, -.135]], 20, o).lathe([[.40, -.115], [.27, -.115]], 20, o); } }
  return g;
}
