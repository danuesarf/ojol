// What goes on beside the road: drivers waiting for an order, carts with their customers, sweepers and gardeners, cars left at the kerb,
// the man who stops the traffic so that others can turn round, hawkers between the waiting cars, birds, kites and a plane on its way in.
import { T, U, V3, L_WORLD, L_BACK, clamp, lerp, damp, smooth, rng } from './gfx.js';
import { Batch, VA, spare } from './kit.js';
import { berm } from './ground.js';
import { lookOf } from './verge.js';
import { lanesOf } from './lane.js';
import { LIFE, birdMesh, kiteMesh, plane } from './lifeprops.js';
import { rush } from './traffic.js';
import { cast } from './people.js';
import { clock, dice } from './clock.js';

let rnd = Math.random;
const lin = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => x ** 2.2), F = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)], WHITE = [1, 1, 1], HP = Math.PI / 2;
const OJOL = [0x1c8a3c, 0x178044, 0x239a48].map(lin), CLOTH = [0xc23326, 0x2f6fb0, 0x2e8a55, 0xd9a12a, 0x7d3f8f, 0xe08a2c].map(lin), CART = [0xc9d6d2, 0xd8b34a, 0x4f86b5, 0xb84a3a, 0x5f9a6a, 0xe2dccb].map(lin), CATS = [[0xb8732e, 0xe8d8c0], [0x2a2826, 0xd8d4cc], [0x8a8580, 0xe6e2da], [0xe4dfd4, 0xb8732e]].map(p => p.map(lin));
const CIVIL = ['pria', 'hijab', 'wanita', 'kantor', 'pria', 'hijab'], NO = [-1, -1, -1, -1];
// hours somebody is there, how common, metres past the kerb, half the length it takes up
const KIND = {
  ngetem: { h: [5.5, 23.5], p: 2.6, out: 4.6, r: 3.4 }, gerobak: { h: [8.5, 21.8], p: 2.1, out: 4.7, r: 2.6 }, es: { h: [9.3, 17.8], p: .9, out: 4.6, r: 2.4 }, starling: { h: [5.3, 24], p: 1.3, out: 4.3, r: 2 }, tenda: { h: [16.8, 24], p: 1.5, out: 6.3, r: 3.4 },
  sapu: { h: [5.2, 10.6], p: .9, out: .15, r: 3 }, taman: { h: [6.4, 16.4], p: .7, med: 1, r: 3 }, mangkal: { h: [5.5, 23], p: .5, road: 1, r: 7 }, parkir: { h: [7, 22], p: .75, road: 1, r: 9 }, mogok: { h: [0, 24], p: .3, road: 1, r: 9 },
  // these have a fixed place: a stall with a name, the corner of a mall where the ojol wait, motorbikes before the shops, the man who minds them
  lapak: { h: [0, 24], p: 0, out: 6.3, r: 3.4, fix: 1 }, mal: { h: [6, 24], p: 0, out: 2, r: 9, fix: 1 }, motor: { h: [7.5, 22.5], p: 0, out: 3, r: 3, fix: 1 }, jukir: { h: [7.5, 22.5], p: 0, out: 1, r: 1, fix: 1 },
};
const SIGN = { gerobak: [2, 4, 18, 2, 4, 18, 0], tenda: [3, 2, 3, 0], es: [5] }; // places in the list of shop signs: noodles, meatballs, soto, catfish, young coconut

export class Life {
  constructor(gfx, city, people, traffic, places) {
    this.c = city; this.P = people; this.tr = traffic; this.places = places; this.t = 0; this.acc = 0; this.chk = 0; this.on = []; this.o = {}; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.p = V3(); this.s = V3(); this.up = V3(0, 1, 0); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.hour = 9; this.S = {};
    for (const k in LIFE) { const g = LIFE[k]().build(), cap = /starling|payung|gerobakL/.test(k) ? 10 : 6; this.S[k] = { near: new Batch(gfx, g, city.mats.a, L_WORLD, VA, cap, city.kit.dep).less(spare(g), 30), back: new Batch(gfx, g, city.mats.a, L_BACK, VA, 4) }; }
    const b = birdMesh(), k = kiteMesh(); this.birds = new Batch(gfx, b.g, b.m, L_WORLD, ['iA', 'iB'], 64); this.kites = new Batch(gfx, k.g, k.m, L_WORLD, ['iA', 'iB'], 8); this.jet = new Batch(gfx, plane().build(), city.mats.a, L_WORLD, VA, 1); this.B = []; this.scenes = this.plan(); this.ogah = this.wavers(); this.sky(); traffic.still = []; traffic.hawk = [];
  }
  spot(l, s, out, o = {}) { l.at(s, this.o); const d = -l.edge.hw - out; o.x = this.o.x + Math.cos(this.o.th) * d; o.z = this.o.z + Math.sin(this.o.th) * d; o.th = this.o.th; o.y = this.o.y; return o; }
  // the bank some footpaths lean against
  rise(l, s, out) { if (out < 5.2) return .12; const e = l.edge, f = l === e.fwd ? s : e.fwd.near(...this.xz(l, s)).s, p = this.c.plan.find(p => p.e === e && f >= p.s0 - .5 && f <= p.s0 + p.len + .5); return .12 + (p ? (lookOf(p).side[l === e.fwd ? 0 : 1].bank || 0) * berm(out) : 0); }
  xz(l, s) { l.at(s, this.o); return [this.o.x, this.o.z]; }

  // ---- decided once, the same every time: who usually stands where
  plan() {
    const r = rng(20261), S = [], c = this.c, K = Object.entries(KIND), tot = K.reduce((a, [, k]) => a + k.p, 0), q = {};
    for (const l of c.lines) {
      const e = l.edge; if (e.tun || e.priv || l.b - l.a < 150) continue; let s = l.a + 26 + r() * 40, road = -999;
      while (s < l.b - 34) {
        let u = r() * tot, k = 'ngetem'; for (const [n, v] of K) if ((u -= v.p) <= 0) { k = n; break; } const near = (c.halte || []).find(h => h.line === l && Math.abs(h.s - s) < 40); if (near && r() < .6) k = 'ngetem'; const D = KIND[k];
        if (D.road ? (lanesOf(l._look) > 1 && s - road > 420 && this.kerbside(l, s, D.r)) : D.med ? (e.med > .8 && !e.uni && !e.one && this.along(l, s, D.r)) : this.fits(l, s, D.out, D.r)) { this.spot(l, s, D.out || 0, q); S.push({ k, l, s, x: q.x, z: q.z, seed: r(), n: r() }); if (D.road) road = s; s += lerp(46, 118, r()); } else s += 8;
      }
    }
    const all = S.splice(0); /* those with a fixed place go first: there is only room for so many at a time */ for (const p of c.lapak || []) S.push({ k: 'lapak', l: p.line, s: p.s, x: p.x, z: p.z, seed: r(), n: r() }); for (const g of c.pangkal || []) { const l = g.e.fwd; this.spot(l, g.s, 2, q); S.push({ k: 'mal', l, s: g.s, x: q.x, z: q.z, seed: r(), n: r() }); }
    { const o = {}, by = {}; c.unit.forEach(u => { const l = u.lane ? c.E[u.lane].fwd : c.kerb(u.x, u.z)?.line; if (!l || !u.ok || !(u.shop ? r() < .75 : r() < .22)) return; l.near(u.x, u.z, o); const out = -o.d - l.edge.hw - (u.lane ? 1.25 : 2.6); if (out < 1.1 || o.s < l.a + 12 || o.s > l.b - 10) return; S.push({ k: 'motor', l, s: o.s + (u.lane ? 0 : 1.4), out, x: u.x, z: u.z, seed: r(), n: r() }); if (u.lane && !by[u.lane] && o.s > l.len * .42) { by[u.lane] = 1; S.push({ k: 'jukir', l, s: o.s + 3.2, x: u.x + u.nx * 2, z: u.z + u.nz * 2, seed: r(), n: r() }); } }); }
    return [...S, ...all];
  }
  along(l, s, w) { const c = this.c; for (const t of l.turns) if (Math.abs(t.at - s) < 26 + w || Math.abs(t.at + 18 - s) < 22 + w) return false; if (l.haz.some(h => h.cross && Math.abs(h.s - s) < 11 + w)) return false; if (c.cross.some(q => Math.hypot(q.x - this.xz(l, s)[0], q.z - this.xz(l, s)[1]) < 38)) return false; return true; }
  fits(l, s, out, w) {
    const c = this.c, q = {}, no = c.sepi(l); if (no && s > no[0] - 20 && s < no[1] + 20) return false; if (!this.along(l, s, w) && (l.haz.some(h => h.cross && Math.abs(h.s - s) < 7 + w) || c.cross.some(k => Math.hypot(k.x - this.xz(l, s)[0], k.z - this.xz(l, s)[1]) < 38))) return false; if ((c.halte || []).some(h => h.line === l && Math.abs(h.s - s) < 5.4 + w)) return false; if (this.places.some(p => p.line === l && Math.abs(p.s - s) < 6 + w)) return false; if (l.side.some(t => Math.abs(t.at + 8 - s) < 18 + w)) return false;
    for (const a of [-w - 1, -w / 2, 0, w / 2, w + 1]) { for (const o of [2.4, out, out + 1.2]) { this.spot(l, s + a, o, q); if (c.land(q.x, q.z) & 19) return false; } if (c.room(q.x, q.z, l.edge.id) < 2) return false; } return true;
  }
  kerbside(l, s, w) { if (s < l.a + 90 || s > l.b - 140) return false; const K = this.tr.marks(l); for (let a = s - 24; a <= s + 24; a += 12) if (!K.ok[Math.round(a / 12)]) return false; if (this.places.some(p => p.line === l && Math.abs(p.s - s) < 20 + w)) return false; return !(this.c.halte || []).some(h => h.line === l && Math.abs(h.s - s) < 26); }
  // room between the trees, lamps and benches that really stand there
  clear(l, s, out, w) { const q = this.spot(l, s, out, {}), c = Math.sin(q.th), z = -Math.cos(q.th); for (const t of this.c.tiles.values()) { if (!t.it || Math.hypot(t.p.x - q.x, t.p.z - q.z) > 110) continue; for (const e of t.it) { const R = SOLID[e.t]; if (!R) continue; const dx = e.x - q.x, dz = e.z - q.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const a = Math.abs(dx * c + dz * z), b = Math.abs(dx * z - dz * c); if (a < w + R && b < 1.1 + R) return false; } } return true; }

  reset(R, game) { for (const s of this.on) s.up = null; this.on.length = 0; this.tr.still.length = 0; this.tr.hawk.length = 0; this.B.length = 0; this.sell = null; this.cop = null; for (const g of this.ogah) { g.man = null; g.flag.stop = false; g.st = 0; } this.chk = 9; this.hour = game.hour; }

  // ---- one scene comes to life, by its own dice: the same cart, the same customers on every phone
  raise(sc) { const r = rng((sc.no ??= this.scenes.indexOf(sc)) * 131 + 7), was = this.tr.r; rnd = r; cast(r); this.tr.r = r; try { return this.build(sc); } finally { rnd = Math.random; cast(); this.tr.r = was; } }
  man(k, l, s, out, face, g, o = {}) { const q = this.spot(l, s, out, {}); return this.P.make(k, { mode: 'work', x: q.x, z: q.z, y: q.y + (o.up ?? this.rise(l, s, out)), th: q.th + face, g, ...o }); }
  bike(l, s, out, face, o = {}) { const q = this.spot(l, s, out, {}), kind = o.kind || pick(['maticKecil', 'maticSport', 'maticKecil', 'maticRetro', 'maxi', 'bebekBaru']), M = this.tr.M[kind], v = { id: 1e6 + rnd() * 1e6 | 0, kind, c: 'moto', toll: 1, parked: 1, x: q.x, z: q.z, y: q.y + this.rise(l, s, out), th: q.th + face, k: 0, g_: 0, dir: 1, acc: 0, yaw: 0, lean: F(-.05, .05), v: 0, seed: rnd(), spin: F(0, 6), wid: M.wid, len: M.len, hgt: M.hgt, line: STILL, d: 0, sig: 0, brake: 0 }; this.tr.dress(v); this.tr.man(v, o.ojol && rnd() < .55 ? pick(['ojol', 'ojol', 'ojolBox']) : ''); this.tr.still.push(v); return v; }
  prop(t, l, s, out, r = 0, o = {}) { const q = this.spot(l, s, out, {}); return { t, x: q.x, y: q.y + (o.y ?? this.rise(l, s, out) - .02), z: q.z, r: HP - q.th + r, A: WHITE, B: WHITE, D: NO, sc: 1, ...o }; }
  block(l, s, d, kind, o = {}) { const v = this.tr.add(l, s, { kind, d, v: 0, look: Math.floor(rnd() * 65536) }); v.fix = 1; v.stay = 1e9; v.mute = !o.hz; v.hz = o.hz ? 1 : 0; v.v = 0; if (o.ojol) this.tr.man(v, pick(['ojol', 'ojol', 'ojolBox'])); return v; }
  build(sc) {
    const { l, k } = sc, D = KIND[k], X = { it: [], men: [], bikes: [], cars: [] }, sign = n => [this.c.shops[SIGN[n][Math.floor(sc.n * SIGN[n].length)]], -1, -1, -1]; let s = sc.s; const M = (...a) => X.men.push(this.man(...a)), B = (...a) => X.bikes.push(this.bike(...a)), I = (...a) => X.it.push(this.prop(...a));
    if (!D.fix && !D.road && !D.med && D.out > 1) { const w = D.r - .6, t = [0, 3, -3, 6, -6].find(a => this.clear(l, s + a, D.out, w)); if (t === undefined) return null; s += t; }
    if (k === 'ngetem') { const n = 3 + Math.floor(sc.n * 3.99); for (let i = 0; i < n; i++) B(l, s + (i - (n - 1) / 2) * .98 + F(-.08, .08), 4.6 + F(-.15, .15), HP + F(-.22, .22), { ojol: rnd() < .8 }); if (sc.seed < .7) M('pria', l, s + n * .5 + .5, 5.0, -F(.4, 1.2), rnd() < .5 ? 9 : 0, { A: pick(OJOL) }); if (sc.seed < .4) M('pria', l, s + n * .5 + 1.0, 4.1, Math.PI + .6, 0, { A: pick(OJOL) }); if (sc.seed > .55) { I('starling', l, s - n * .5 - 1.3, 4.5, 0, { A: pick(CART) }); M('pria', l, s - n * .5 - 1.2, 5.2, HP, 0); } }
    else if (k === 'gerobak' || k === 'es') { I('gerobakL', l, s, 4.8, 0, { A: pick(CART), B: pick(CLOTH), D: sign(k) }); M('pria', l, s + .2, 5.65, HP, 0); I('payung', l, s - 2.5, 4.9, F(0, 1), { A: pick(CLOTH), B: [.86, .84, .78] }); const n = 1 + Math.floor(sc.seed * 3); for (let i = 0; i < n; i++) M(pick(CIVIL), l, s - .9 + i * .8, 3.75 + F(-.1, .15), -HP + F(-.4, .4), rnd() < .45 ? 9 : 0); if (sc.seed > .4) M(pick(CIVIL), l, s - 2.3, 5.65, HP + .3, 7, { up: this.rise(l, s, 5) - .06 }); if (sc.n > .35) B(l, s + 2.3, 4.5, F(-.3, .1), { ojol: sc.n > .7 }); if (sc.seed > .5) I('kucing', l, s + 1.25, 4.0, F(-1, 1), { A: CATS[Math.floor(sc.n * 3.99)][0], B: CATS[Math.floor(sc.n * 3.99)][1] }); }
    else if (k === 'starling') { I('starling', l, s, 4.4, 0, { A: pick(CART) }); M('pria', l, s + .1, 5.1, HP, 0); const n = 1 + Math.floor(sc.seed * 2.6); for (let i = 0; i < n; i++) M(rnd() < .6 ? 'pria' : 'kantor', l, s - .8 + i * .75, 3.7, -HP + F(-.5, .5), i % 2 ? 9 : 0); if (sc.n > .4) B(l, s - 2.1, 4.5, HP + .2, { ojol: 1 }); if (sc.n > .7) B(l, s - 3.1, 4.6, HP - .1, { ojol: 1 }); }
    else if (k === 'tenda') { I('tendaL', l, s, 6.4, 0, { A: pick(CLOTH), D: sign('tenda') }); M('pria', l, s + .8, 7.2, HP, 0); const n = 2 + Math.floor(sc.seed * 2.9); for (let i = 0; i < n; i++) M(pick(CIVIL), l, s - 1.3 + i * .85, 5.42, -HP + F(-.2, .2), 7, { up: this.rise(l, s, 6.4) - .02 }); B(l, s + 3.4, 5.2, HP + .15, { ojol: sc.n > .5 }); B(l, s + 4.3, 5.2, HP - .1); if (sc.n > .4) B(l, s - 3.5, 5.1, HP + .1, { ojol: 1 }); }
    else if (k === 'lapak') { const u = sc.seed < .6; if (u) I('tendaL', l, s, 6.4, 0, { A: pick(CLOTH) }); else { I('gerobakL', l, s, 5.6, 0, { A: pick(CART), B: pick(CLOTH) }); I('payung', l, s - 2.6, 5.7, F(0, 1), { A: pick(CLOTH), B: [.86, .84, .78] }); } M('pria', l, s + .8, u ? 7.2 : 6.5, HP, 0); const n = 2 + Math.floor(sc.n * 2.6); for (let i = 0; i < n; i++) M(pick(CIVIL), l, s - 1.3 + i * .85, u ? 5.42 : 4.5 + F(-.1, .1), -HP + F(-.2, .2), u ? 7 : rnd() < .4 ? 9 : 0, u ? { up: this.rise(l, s, 6.4) - .02 } : {}); B(l, s + 3.9, 4.9, HP + .15, { ojol: 1 }); B(l, s + 4.9, 4.9, HP - .1, { ojol: sc.n > .4 }); if (sc.seed > .3) B(l, s - 4.2, 5.0, HP + .1); }
    else if (k === 'mal') { const n = 4 + Math.floor(sc.n * 2.9); for (let i = 0; i < n; i++) B(l, s + 6.6 + i * .98 + F(-.06, .06), 1.45 + F(-.08, .08), HP + F(-.16, .16), { ojol: rnd() < .92 }); for (let i = 0; i < 3; i++) if (rnd() < .85) M('pria', l, s - 2.9 + i * 1.15, 2.24, HP + F(-.25, .25), 7, { up: .345, A: pick(OJOL) }); M('pria', l, s + 1.1, 1.55, HP + F(-.6, .6), 9, { up: .22, A: pick(OJOL) }); M('pria', l, s + 4.9, 1.3, F(1.8, 2.6), 0, { A: pick(OJOL) }); M('pria', l, s + 5.7, 1.0, -F(.6, 1.2), 0, { A: pick(OJOL) }); M(pick(['hijab', 'wanita', 'kantor']), l, s + 2.6, 1.4, HP - .4, 9, { up: .22 }); }
    else if (k === 'motor') { const n = 2 + Math.floor(sc.n * 3.2); for (let i = 0; i < n; i++) B(l, s + (i - (n - 1) / 2) * .92 + F(-.06, .06), sc.out, -HP + F(-.12, .12), { ojol: rnd() < .12 }); if (sc.seed > .7) M(pick(CIVIL), l, s + n * .5 + .4, sc.out - .4, F(-2, 2), rnd() < .5 ? 9 : 0); }
    else if (k === 'jukir') M('pria', l, s, .9, HP + .6, 5, { A: lin(0xf07a14) });
    else if (k === 'sapu') { for (const [a, o] of [[0, .12], [sc.n > .4 ? 4.6 : 3, .16]]) M('penyapu', l, s + a, o, F(-.5, .5), 8, { up: .13 }); I('tong', l, s - 2.6, 2.1, HP); }
    else if (k === 'taman') { const out = -2 * l.edge.hw - .42; for (const a of [0, 2.2 + sc.n]) M('tukang', l, s + a, out, HP + F(-.4, .4), 8, { up: .16 }); I('tong', l, s - 2.4, out - .5, HP + .2, { y: .14 }); }
    else { // these stand on the asphalt, so everybody has to go round them
      const hw = l.edge.hw, L = this.tr.on.get(l) || [], free = (a, b) => !L.some(u => u.s > a - 8 && u.s < b + 5 && u.d < -hw + 3); if (!free(s - 6, s + 12)) return 0; if (l.haz.some(h => h.works && s > h.s0 - 120 && s < h.s1 + 60)) return null;
      if (k === 'mangkal') { const n = 2 + Math.floor(sc.n * 2.9); for (let i = 0; i < n; i++) X.cars.push(this.block(l, s + i * 2.25, -hw + .44, pick(['maticKecil', 'maticSport', 'bebekBaru']), { ojol: 1 })); M('pria', l, s + n * 2.25 + .4, 1.9, Math.PI * .8, 9, { A: pick(OJOL) }); }
      else if (k === 'parkir') { const n = 1 + Math.floor(sc.n * 2.4); for (let i = 0; i < n; i++) { const t = pick(['mpvKeluarga', 'lcgcMpv', 'hatch', 'mpvBesar', 'suv7', 'crossMpv', 'evHatch', 'sedan']); X.cars.push(this.block(l, s + i * 6.1, -hw + this.tr.M[t].wid / 2 + .16, t, { hz: !i && sc.seed < .4 })); } }
      else { const t = pick(['pickSayur', 'engkel', 'angkot', 'mpvLama', 'pikapB']), V = this.tr.M[t]; X.cars.push(this.block(l, s, -hw + V.wid / 2 + .2, t, { hz: 1 })); I(sc.seed < .5 ? 'cabang' : 'segitiga', l, s - V.len / 2 - (sc.seed < .5 ? .15 : 9), -V.wid / 2 - .2, sc.seed < .5 ? 0 : -HP, { y: 0 }); M('pria', l, s - V.len / 2 + .4, .25, Math.PI, 9, { up: .13 }); if (sc.n > .5) M('pria', l, s + V.len / 2 + .5, .2, HP, 8, { up: .13 }); }
    } return X;
  }
  lower(sc) { const X = sc.up; sc.up = null; if (!X) return; for (const a of X.men) this.P.drop(a); const T_ = this.tr; if (X.bikes.length) T_.still = T_.still.filter(v => !X.bikes.includes(v)); if (X.cars.length) T_.list = T_.list.filter(v => !X.cars.includes(v)); }
  open(k) { const [a, b] = KIND[k].h; return this.hour >= a && this.hour <= b && !(this.wet > .35 && /sapu|taman|es|starling/.test(k)); }

  step(dt, R, game) {
    this.t += dt; this.hour = game.hour; this.wet = game.wet; const fx = Math.sin(R.hd), fz = -Math.cos(R.hd);
    if ((this.chk += dt) > .5) {
      this.chk = 0; const far = this.first ? 200 : 200; for (let i = this.on.length - 1; i >= 0; i--) { const s = this.on[i], dx = s.x - R.x, dz = s.z - R.z; if (Math.hypot(dx, dz) > 250 || dx * fx + dz * fz < -75) { this.lower(s); this.on.splice(i, 1); } }
      for (const s of this.scenes) { if (s.up !== undefined && s.up !== null || this.on.length > 15) continue; const dx = s.x - R.x, dz = s.z - R.z; if (Math.abs(dx) > far || Math.abs(dz) > far || dx * dx + dz * dz > far * far || dx * fx + dz * fz < -30 || !this.open(s.k)) continue; if (KIND[s.k].road && dx * dx + dz * dz < 95 * 95) continue; const X = this.raise(s); if (!X) { if (X === null) s.up = undefined; continue; } s.up = X; this.on.push(s); }
      this.flock(R, fx, fz);
    }
    for (const g of this.ogah) this.wave(g, dt, R, game); this.hawkers(dt, R, game); this.police(dt, R); this.fly(dt, R, fx, fz); this.calls(dt, R, game);
  }

  // ---- the man at the opening in the median: steps out, holds up a hand, and asks for his coin
  wavers() { const L = [], r = rng(515); for (const l of this.c.lines) { const e = l.edge; if (e.tun || e.toll || !l.back || lanesOf(l._look) < 3) continue; for (const u of l.turns) { if (!u.g || u.g.mrg || r() > .62) continue; const b = l.back, s = u.to - 11.5; if (s < b.a + 40 || u.to > b.b - 20) continue; const flag = { stop: false }, h = { halt: flag, line: b, s, s0: s, s1: s }; b.haz.push(h); b.haz.sort((p, q) => p.s0 - q.s0); const q = b.at(u.to, {}); L.push({ l, u, b, s, flag, man: null, st: 0, w: 0, x: q.x, z: q.z, p: 0 }); } } return L; }
  wave(g, dt, R, game) {
    const d = Math.hypot(g.x - R.x, g.z - R.z), here = d < 170 && this.hour > 6 && this.hour < 21.5; if (!here) { if (g.man && d > 210) { this.P.drop(g.man); g.man = null; g.flag.stop = false; g.st = 0; } if (!g.man) return; }
    const b = g.b, H = b.edge.hw, at = (s, d) => { b.at(s, this.o); g.man.x = this.o.x + Math.cos(this.o.th) * d; g.man.z = this.o.z + Math.sin(this.o.th) * d; return this.o.th; }; if (!g.man) { g.man = this.P.make('pria', { mode: 'work', g: 9, y: .16, x: 0, z: 0, th: 0, C: lin(0xd9661c) }); g.p = 0; g.st = 0; }
    // is anybody waiting to come round?
    const ew = g.l.edge.hw, left = g.u.at - R.ls, mine = R.line === g.l && R.v < 3.6 && (R.nextTurn?.u === g.u && left < 12 || R.free && left < 12 && left > -14 && R.d > ew - 2.5), turning = (!R.line && R.seg?.u || R.free && R.line?.edge === g.l.edge && R.d > ew + .4) && Math.hypot(R.x - g.x, R.z - g.z) < 26, ai = (this.tr.on.get(g.l) || []).some(v => v.ext ? v.v < 3.6 && g.u.at - v.s < 12 && g.u.at - v.s > -14 && v.d > ew - 2.5 : v.next?.u === g.u && g.u.at - v.s < 10 && v.v < 1.2); g.w = mine || ai || turning && g.st === 1 ? g.w + dt : Math.max(0, g.w - dt * 2);
    if (g.st === 0 && g.w > (mine ? .35 : 1.6) && !(g.rest > 0)) { g.st = 1; g.t = 0; g.for = mine; if (mine && !g.said) { g.said = 1; game.ev.push({ type: 'say', t: 'Pak Ogah: "Yok, Bang, maju! Saya tahan."', ms: 2600 }); } } g.rest = (g.rest || 0) - dt;
    if (g.st === 1) { g.t += dt; g.p = Math.min(1, g.p + dt * .75); if (mine) g.for = true; if ((g.w <= 0 && g.t > 2.5) || g.t > 13) { g.st = 0; g.rest = g.t > 13 ? 5 : 1.5; if (g.for) { g.for = false; g.said = 0; g.owe = 1.2; } } } else g.p = Math.max(0, g.p - dt * .6); g.flag.stop = g.st === 1 && g.p > .35;
    if (g.owe > 0 && (g.owe -= dt) <= 0 && Math.hypot(R.x - g.x, R.z - g.z) < 60 && R.line === b) game.ev.push({ type: 'ogah' });
    const th = at(g.s + 3.2 - g.p * 1.4, H + .55 - g.p * 2.3); g.man.y = g.p > .22 ? -.02 : .16; g.man.th = th + Math.PI * (g.p > 0 ? 1 : .8); g.man.g = g.p > 0 && g.p < 1 ? 1 : g.st === 1 ? 3 : this.t % 40 < 24 ? 0 : 9; if (g.man.g === 1) g.man.ph += 3.4 * dt; g.man.v = 0;
  }

  // ---- tissues, drinks, sweets: up and down between the cars while the light is red
  hawkers(dt, R, game) {
    const l = R.line, st = l && !l.edge.tun && lanesOf(l._look) > 2 ? this.c.sig.state(l) : null, ok = st && !st.free && l.stop - R.ls < 120 && l.stop - R.ls > -4 && this.hour > 7.5 && this.hour < 21 && !(this.wet > .3); let S = this.sell; if (S && (S.l !== l || !ok) && Math.hypot(S.a.x - R.x, S.a.z - R.z) > 45) { this.P.drop(S.a); this.sell = S = null; this.tr.hawk.length = 0; }
    if (!S) { if (!ok || this.no === l) return; this.no = l; const no = this.c.lines.indexOf(l), k = Math.floor(clock.now() / 300); if (dice(no, k, 66) > .62) return; cast(rng(no * 7919 + k % 1e6)); const a = this.P.make('asongan', { mode: 'work', x: 0, z: 0, y: .16, th: 0, g: 0 }); S = this.sell = { l, a, s: l.stop - 5, d: l.edge.hw + .75, ds: 0, go: 0 }; cast(); }
    const L = S.l, H = L.edge.hw, z = this.c.sig.state(L), red = z && z.c === 'r', left = z ? z.left : 0, q = this.tr.on.get(L) || [], held = q.filter(v => v.v < .3 && v.s > L.stop - 40).length; let vs = 0, dT = H + .75; if (red && left > 6.5 && held > 3 && S.s > L.stop - 34) { S.go = 1; } else if (!red || left < 5) S.go = 0;
    // the widest gap between the cars where he stands and a step further on
    if (S.go) { let b = null; for (let d = -.6; d < H - .3; d += .3) { let c = 9; for (const v of q) if (Math.abs(v.s - S.s + .8) < v.len / 2 + 1.1) c = Math.min(c, Math.abs(v.d - d) - v.wid / 2); if (R.line === L && Math.abs(R.ls - S.s) < 2.2) c = Math.min(c, Math.abs(R.d - d) - .4); const k = Math.min(c, .8) - Math.abs(d - S.d) * .12; if (c > .27 && (!b || k > b.k)) b = { d, k }; } dT = b ? b.d : S.d; vs = Math.abs(dT - S.d) < .35 ? -1.05 : 0; } else if (S.d > H + .5 && S.s < L.stop - 5.5) vs = 1.1;
    const run = S.go ? 1.2 : 2.4, step = clamp(dT - S.d, -run * dt, run * dt); S.d += step; S.s += vs * dt; const mv = Math.abs(step) / Math.max(dt, 1e-4) > .2 || vs; L.at(S.s, this.o); const a = S.a; a.x = this.o.x + Math.cos(this.o.th) * S.d; a.z = this.o.z + Math.sin(this.o.th) * S.d; a.y = S.d > H + .1 ? .16 : -.02; a.g = mv ? 1 : 0; a.v = 0; const want = this.o.th + (vs < 0 ? Math.PI : vs > 0 ? 0 : Math.abs(step) > .002 ? Math.sign(step) * HP : Math.PI); a.th = damp(a.th, a.th + wrap(want - a.th), 7, dt); a.ph += (mv ? 3 : 1.2) * dt;
    const K = this.tr.hawk; K.length = 0; if (S.d < H + .2) K.push({ line: L, s: S.s, d: S.d }); if (!R.crash && R.v > 1 && R.line === L && Math.abs(S.s - R.ls - .8) < 1.4 && Math.abs(S.d - R.d) < .62) { S.d += (S.d > R.d ? 1 : -1) * .35; R.v *= .6; R.wob = 1; if (!(this.sorry > this.t)) { this.sorry = this.t + 4; game.ev.push({ type: 'say', t: pick(['Eh, Bang! Nyenggol dagangan.', 'Pelan, Bang! Lagi jualan ini.']), cls: 'bad' }, { type: 'people' }); } }
  }
  // rush hour: an officer at the corner waving them through
  police(dt, R) {
    const l = R.line, big = l && l.stop !== undefined && !l.edge.tun && lanesOf(l._look) > 2 && !this.c.sig.by.get(l)?.k.free, busy = rush(this.hour) > 1.08; let C = this.cop; if (C && Math.hypot(C.a.x - R.x, C.a.z - R.z) > 190) { this.P.drop(C.a); this.cop = C = null; } if (!C) { if (!big || !busy || l.stop - R.ls > 170 || l.stop - R.ls < 70 || this.nc === l) return; this.nc = l; if (dice(this.c.lines.indexOf(l), Math.floor(clock.now() / 900), 67) > .55) return; const q = this.spot(l, l.stop + 1.2, .9, {}); C = this.cop = { l, a: this.P.make('tukang', { mode: 'work', x: q.x, z: q.z, y: .14, th: q.th + Math.PI - .5, g: 0, A: lin(0xc8e01c), B: lin(0x2a2620), C: lin(0xf2f2ee) }), th: q.th }; }
    const s = this.c.sig.state(C.l), g = s && s.c === 'g'; C.a.g = g ? 3 : s && s.left < 3 ? 3 : 0; C.a.th = damp(C.a.th, C.th + Math.PI - (g ? .5 : 1.1), 3, dt);
  }

  // ---- in the air
  flock(R, fx, fz) {
    if (this.wet > .3 || this.hour < 5.4 || this.hour > 18.6) return; const B = this.B; for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.end || Math.hypot(b.x - R.x, b.z - R.z) > 260 || (b.x - R.x) * fx + (b.z - R.z) * fz < -60) B.splice(i, 1); }
    // sparrows and pigeons on the asphalt's edge, gone the moment anything comes near
    if (R.line && !R.line.edge.tun && !B.some(b => b.m === 'peck') && Math.random() < .16) { const l = R.line, s = R.ls + F(55, 110); if (s < l.b - 50 && s > l.a + 20) { const n = 5 + Math.floor(F(0, 8)), dove = Math.random() < .45, c = dove ? lin(0x8f8d92) : lin(0x6e5236), side = Math.random() < .6 ? -1 : 1, H = l.edge.hw; for (let i = 0; i < n; i++) { l.at(s + F(-2.2, 2.2), this.o); const d = side * (H - F(-1.6, .9)); B.push({ m: 'peck', x: this.o.x + Math.cos(this.o.th) * d, z: this.o.z + Math.sin(this.o.th) * d, y: Math.abs(d) > H ? .17 : .03, th: F(0, 6.28), sz: dove ? .34 : .20, c: c.map(v => v * F(.75, 1.25)), ph: F(0, 6), t: F(0, 2), sd: side }); } } }
    // swallows hunting high over the road, and towards evening a string of egrets going home
    if (!B.some(b => b.m === 'loop') && Math.random() < .3) { const f = F(50, 110), g = F(-45, 45), cx = R.x + fx * f - fz * g, cz = R.z + fz * f + fx * g, h = F(16, 27); for (let i = 0; i < 9; i++) B.push({ m: 'loop', cx, cz, h: h + F(-4, 5), r: F(8, 24), w: F(.35, .7) * (Math.random() < .5 ? 1 : -1), a: F(0, 6.28), x: cx, z: cz, y: h, th: 0, sz: .30, c: lin(0x23262c), ph: F(0, 6), t: 0 }); }
    if (this.hour > 16.6 && !B.some(b => b.m === 'line') && Math.random() < .05) { const a = R.hd + F(-1.2, 1.2) + (Math.random() < .5 ? HP : -HP), px = R.x + fx * 150 - Math.sin(a) * 170, pz = R.z + fz * 150 + Math.cos(a) * 170, h = F(38, 60); for (let i = 0; i < 9; i++) { const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); B.push({ m: 'line', x: px - Math.sin(a) * Math.abs(k) * 2.4 + Math.cos(a) * k * 2.1, z: pz + Math.cos(a) * Math.abs(k) * 2.4 + Math.sin(a) * k * 2.1, y: h, th: a, sz: .85, c: lin(0xf0eee6), ph: i * .7, t: 0 }); } }
  }
  fly(dt, R) {
    for (const b of this.B) {
      b.t += dt; if (b.m === 'peck') { const d = Math.hypot(b.x - R.x, b.z - R.z); let go = d < 9 + R.v * .75 || game_horn(this, b); if (!go && b.t > .25) { b.t = Math.random() * .2; for (const v of this.tr.list) if (v.v > 2 && Math.hypot(v.x - b.x, v.z - b.z) < 5.5) { go = true; break; } if (Math.random() < .10) { b.th += F(-1.2, 1.2); b.x += Math.sin(b.th) * .10; b.z -= Math.cos(b.th) * .10; } } b.k = 0; if (go) { b.m = 'up'; b.t = -F(0, .22); b.th = Math.atan2(b.x - R.x, -(b.z - R.z)) + F(-.7, .7); b.v = F(6, 10); b.vy = F(2.6, 4.6); if (!(this.flap > this.t)) { this.flap = this.t + 1.5; this.snd?.wings(clamp(((b.x - R.x) * Math.cos(R.hd) + (b.z - R.z) * Math.sin(R.hd)) / 8, -1, 1), 1 / (1 + d / 14)); } } }
      else if (b.m === 'up') { if (b.t < 0) continue; b.k = 1; b.ph += dt * 27 * (.35 / Math.max(.2, b.sz)) ** .4; b.vy = damp(b.vy, .9, .7, dt); b.th += Math.sin(b.t * 2 + b.sz * 40) * dt * .5; b.x += Math.sin(b.th) * b.v * dt; b.z -= Math.cos(b.th) * b.v * dt; b.y += b.vy * dt; if (b.t > 7) b.end = 1; }
      else if (b.m === 'loop') { b.a += b.w * dt; const r = b.r * (1 + .25 * Math.sin(b.t * .7 + b.ph)); const x = b.cx + Math.cos(b.a) * r, z = b.cz + Math.sin(b.a) * r * .7; b.th = Math.atan2(x - b.x, -(z - b.z)); b.x = x; b.z = z; b.y = b.h + 2.4 * Math.sin(b.t * .9 + b.ph * 3); b.k = .75 + .25 * Math.sin(b.t * 1.7 + b.ph); if (Math.sin(b.t * 1.3 + b.ph) > -.2) b.ph += dt * 24; b.roll = b.w > 0 ? -.5 : .5; }
      else { b.k = 1; b.ph += dt * 8.5; b.x += Math.sin(b.th) * 11 * dt; b.z -= Math.cos(b.th) * 11 * dt; if (b.t > 34) b.end = 1; }
    }
    // the plane: one every minute or two, low enough to read as a plane
    const J = this.J; if (!J) { if ((this.jt = (this.jt ?? 14) - dt) < 0) { const w = Math.random() < .5 ? 1 : -1, a = R.hd + F(-.35, .35), dst = F(620, 900); this.J = { x: R.x + Math.sin(a) * dst - w * Math.cos(a) * 900, z: R.z - Math.cos(a) * dst - w * Math.sin(a) * 900, th: a + w * (HP + F(-.12, .12)), y: F(230, 330), t: 0 }; } } else { J.t += dt; J.x += Math.sin(J.th) * 62 * dt; J.z -= Math.cos(J.th) * 62 * dt; J.y -= 2.6 * dt; if (J.t > 32) { this.J = null; this.jt = F(45, 110); } }
  }
  // kites stay over the same fields every afternoon
  sky() { const r = rng(88), c = this.c; this.K = []; for (const l of c.lines) { if (l.edge.tun || l.edge.priv) continue; for (let s = l.a + 60; s < l.b - 60; s += 90) { if (r() > .5) continue; const q = this.spot(l, s, 55 + r() * 70, {}); if (c.land(q.x, q.z) & 19 || c.room(q.x, q.z) < 24) continue; this.K.push({ x: q.x, z: q.z, h: 34 + r() * 38, c: pickR(r, CLOTH), ph: r() * 6, sz: 1.5 + r() * .9 }); } } }

  // what one hears of it: a spoon against a bowl, birds
  calls(dt, R, game) { const S = game.hooks.sound; this.snd = S; if (!S || game.mode === 'menu' || (this.ct = (this.ct ?? 3) - dt) > 0) return; this.ct = F(2.2, 6); let b = null; for (const s of this.on) if (s.up && /gerobak|tenda|es/.test(s.k)) { const d = Math.hypot(s.x - R.x, s.z - R.z); if (d < 48 && (!b || d < b.d)) b = { d, s }; } const pan = o => clamp(((o.x - R.x) * Math.cos(R.hd) + (o.z - R.z) * Math.sin(R.hd)) / 14, -.9, .9); if (b && Math.random() < .75) return S.bowl?.(pan(b.s), 1 / (1 + b.d / 13)); if (this.hour > 5.3 && this.hour < 18.4 && !(this.wet > .3) && R.v < 11) S.chirp?.(F(-.9, .9), F(.35, 1) * (this.hour < 8 ? 1.3 : 1)); }

  draw(R, dt, game) {
    const O = this.c.origin, A = [0, 0, 0, 0], B = [0, 0, 0, 0], fx = Math.sin(R.hd), fz = -Math.cos(R.hd); void game;
    if ((this.acc += dt) > .11) { this.acc = 0; const C = [1, 0, 0, 0]; for (const k in this.S) { this.S[k].near.begin(); this.S[k].back.begin(); } for (const s of this.on) if (s.up) for (const e of s.up.it) { const f = (e.x - R.x) * fx + (e.z - R.z) * fz, d = Math.hypot(e.x - R.x, e.z - R.z); this.m.compose(this.p.set(e.x - O.x, e.y - O.y, e.z - O.z), this.q.setFromAxisAngle(this.up, e.r), this.s.setScalar(e.sc)); A[0] = e.A[0]; A[1] = e.A[1]; A[2] = e.A[2]; B[0] = e.B[0]; B[1] = e.B[1]; B[2] = e.B[2]; B[3] = .4; const S = this.S[e.t]; if (f > -6 && d < 230) S.near.push(this.m.elements, A, B, C, e.D); if (f < 5 && d < 60) S.back.push(this.m.elements, A, B, C, e.D); } for (const k in this.S) { this.S[k].near.mark(); this.S[k].near.end(); this.S[k].back.end(); } }
    this.birds.begin(); for (const b of this.B) { this.e.set(b.m === 'up' ? -.25 : 0, -b.th, b.roll || 0); this.m.compose(this.p.set(b.x - O.x, b.y - O.y, b.z - O.z), this.q.setFromEuler(this.e), this.s.setScalar(1)); A[0] = b.ph; A[1] = b.k || 0; A[2] = b.sz; A[3] = 0; B[0] = b.c[0]; B[1] = b.c[1]; B[2] = b.c[2]; this.birds.push(this.m.elements, A, B); } this.birds.end();
    this.kites.begin(); if (this.hour > 14.2 && this.hour < 18.3 && !(this.wet > .25)) { const L = this.K.map(k => [Math.hypot(k.x - R.x, k.z - R.z), k]).filter(q => q[0] < 330).sort((a, b) => a[0] - b[0]).slice(0, 7); for (const [, k] of L) { const t = this.t, sx = Math.sin(t * .31 + k.ph) * 7 + Math.sin(t * .83 + k.ph * 2) * 2.4, sy = Math.sin(t * .47 + k.ph) * 4; this.e.set(-.62 + .10 * Math.sin(t * 1.3 + k.ph), 2.1 + .3 * Math.sin(t * .4 + k.ph), .34 * Math.sin(t * .83 + k.ph * 2 + 1.2)); this.m.compose(this.p.set(k.x + sx - O.x, k.h + sy - O.y, k.z + sx * .6 - O.z), this.q.setFromEuler(this.e), this.s.setScalar(1)); A[0] = k.ph; A[1] = 0; A[2] = k.sz; B[0] = k.c[0]; B[1] = k.c[1]; B[2] = k.c[2]; this.kites.push(this.m.elements, A, B); } } this.kites.end();
    this.jet.begin(); if (this.J) { const J = this.J; this.e.set(-.03, -J.th, 0); this.m.compose(this.p.set(J.x - O.x, J.y - O.y, J.z - O.z), this.q.setFromEuler(this.e), this.s.setScalar(1)); A[0] = A[1] = A[2] = 1; B[0] = B[1] = B[2] = 1; B[3] = .3; this.jet.push(this.m.elements, A, B, [1, 0, 0, 0], NO); } this.jet.end();
  }
  horn(R) { this.beep = this.t + .3; void R; }
}
const game_horn = (L, b) => { void b; return L.beep > L.t; }, STILL = { arc: 0 }, SOLID = { trembesi: .62, rumpun: .95, kiara: .7, jangkung: .4, mahoni: .4, tekoma: .8, cemara: .3, ketapang: .3, kipas: .4, lampuTamanS: .3, lampuBintang: .4, tembokUkir: 2, batuTegak: 3, tuguTaman: 1.8, gapuraTaman: 6, selasar: 2.6, pagarHidup: 1.7, broad: .4, mango: .4, pinus: .4, palem: .4, kelapa: .35, glodokan: .4, kembang: .6, kamboja: .5, pisang: .5, lampuTaman: .3, lampu1: .3, lampuCbd: .3, bangku: 1.2, hidran: .3, papanBSD: .8, portal: .6, rambuBSD: .3, pagarSeng: 1.6, pagarBesi: 1.6, pagarMural: 1.6, tembokTinggi: 2, gerobak: 1.2, tiangBendera: .2, gerbangCluster: 4, halte: 4.4, mobilP: 2.2, patok: 1, pagarCetak: 2, tembokBatako: 1.8, umbul: .2, spanduk: .4 }, pickR = (r, a) => a[Math.floor(r() * a.length) % a.length], wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
void U; void smooth;
