// Everybody else on the road. Each vehicle lives on a real carriageway, obeys its lights, picks a way out at junctions, turns round at openings.
import { T, U, V3, L_WORLD, L_BACK, uberMaterial, depthMaterial, rng, clamp, lerp, damp, smooth } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { Geo, M, applyAO, thin } from './geo.js';
import * as TR from './trucks.js';
import * as CA from './cars.js';
import { makeBikes, merge } from './bikes.js';
import { wrap } from './net.js';
import { lanesOf, thread, other } from './lane.js';

const lin = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => x ** 2.2);
const CAB = [0xd9a514, 0xbf3526, 0x2c7a48, 0x2b5da8, 0xe2dfd4, 0xcf6420, 0x3f86b8].map(lin), BAK = [0x2a6f92, 0x27755a, 0xa8432e, 0x35589a, 0xb07a3c, 0x6a4a33].map(lin);
const CARS = [0xe6e6e2, 0xe6e6e2, 0xe6e6e2, 0xa5a9ac, 0xa5a9ac, 0x17181b, 0x17181b, 0x4a4e54, 0x8f1d21, 0x26395e, 0x5a4a3b, 0xb9551f].map(lin);
const BUS = [0xe8e6de, 0xe8e6de, 0x1f7a56, 0x2456a0].map(lin), BUS2 = [0x1f7a56, 0x2456a0, 0xc4302b, 0xe0b32c].map(lin);
const MOTO = [0x17181b, 0x9e2320, 0x24448a, 0xd9d8d2, 0x2f3338, 0x7a1d3a].map(lin), JKT = [0x23262b, 0x3b2a22, 0x26405f, 0x6b2523, 0x8a7a55, 0x4d5560].map(lin), OJOL = [0x1c8a3c, 0x178044, 0x239a48].map(lin), ANG = [0x2f8f5b, 0x2b6cb0, 0xd4a21f].map(lin), RIM = [0xc2c4c6, 0xd6d2c4, 0x9ea2a5].map(lin);
// p: how common within its class, v: cruising speed in m/s
export const KINDS = {
  engkel: { c: 'truck', p: 1, v: [8, 11] }, boxTruck: { c: 'truck', p: 1.3, v: [8.5, 11.5] }, fuso: { c: 'truck', p: 0, v: [9, 12] }, double: { c: 'truck', p: 0, v: [9, 12] },
  mpv: { c: 'car', p: 3.2, v: [9.5, 14.5] }, lcgc: { c: 'car', p: 2.2, v: [9, 14] }, hatch: { c: 'car', p: 1.8, v: [9.5, 15.5] }, angkot: { c: 'car', p: .35, v: [7.5, 10.5] }, elf: { c: 'car', p: .4, v: [9.5, 13.5] }, pickSayur: { c: 'car', p: .35, v: [8.5, 11.5] },
  bus: { c: 'bus', p: 1, v: [9, 12] },
  bebek: { c: 'moto', p: 1.5, v: [9.5, 14.5] }, matic: { c: 'moto', p: 3, v: [9.5, 15.5] }, maticPair: { c: 'moto', p: 1.6, v: [9, 13] }, bebekObrok: { c: 'moto', p: .18, v: [7, 10] },
  gowes: { c: 'bike', p: 0, v: [6.8, 8.6] },
};
const BY = {}; for (const k in KINDS) (BY[KINDS[k].c] ??= []).push(k);
const CELL_ = { moto: .085, car: .13, truck: .17, bus: .17 }, MINI = { moto: .16, car: .27, truck: .42, bus: .5 }, LOD = { moto: [17, 46], car: [23, 60], truck: [30, 80], bus: [30, 85] }, DOT = { moto: [.30, 46], car: [.55, 55], truck: [.9, 75], bus: [.9, 80] }, LIM = { moto: 3300, car: 2600, truck: 4500, bus: 2800 };
// safe drawing: even close by, no more corners than this
function trim(g, max) { let o = g; for (const c of [.022, .035, .05, .065, .085, .11]) { if (o.attributes.position.count <= max) break; o = thin(g, c); } return o; } // detail melted away beyond so many metres, twice
export const SIDE = .28; // the rider's bars and knees, either side of him
const AHEAD = 110, R0 = 235, R1 = 250; // kept alive: so far round a point ahead of the rider, and on roads he is not going to take so far round himself
// how much is going on at each hour of the day: off to work, lunch, the long way home, an empty night
const RUSH = [[0, .22], [4.5, .2], [5.5, .55], [6.6, 1.15], [8.7, 1.2], [10, .95], [11.7, 1.05], [13.2, 1], [15, .95], [16.3, 1.2], [18.8, 1.3], [20, 1.05], [21.6, .75], [23, .4], [24, .22]];
export const rush = h => { for (let i = 1; i < RUSH.length; i++) if (h <= RUSH[i][0]) { const [a, p] = RUSH[i - 1], [b, q] = RUSH[i]; return lerp(p, q, (h - a) / (b - a)); } return .22; };
const arrays = g => { const a = g.attributes; return { n: a.position.count, attr: Object.fromEntries(['position', 'normal', 'uv', 'aC', 'aM', 'aX'].map(k => [k, [a[k].array, a[k].itemSize, a[k].normalized]])), index: g.index.array }; };
// the whole vehicle in a few hundred faces, wheels and all, for the distance and for the mirrors
function tiny(g, wheels, cell) { const w = new Geo(5), TY = M(0x19191a, .92, 0, 'leather'), HB = M(0x8b8e91, .5, .3, 'zinc'); for (const k of wheels) for (const sg of k.kind === 'm' ? [1] : [-1, 1]) { const b = k.kind === 'm' ? .09 : k.r * .62; w.at(k.x * sg, k.r, k.z, q => { q.use(TY).cyl(k.r, k.r, b, 9, { ax: 'x' }); q.use(HB).cyl(k.r * .56, k.r * .56, b + .03, 7, { ax: 'x' }); }); } return merge([arrays(thin(g, cell)), w]); }

const byS = (p, q) => p.s - q.s, byKey = (p, q) => p.key - q.key;
export class Traffic {
  constructor(gfx, city, A) {
    this.g = gfx; this.w = city; this.sets = A.decalSets; this.r = rng(Date.now() & 0xffff | 1); this.list = []; this.t = 0; this.id = 1; this.hour = 9; this.tick = 0; this.density = 1; this.fine = 1; this.events = []; this.popT = 0; this.on = new Map();
    const mods = { ...TR, ...CA, ...makeBikes(A.bikes) }, R = A.decalRects, mat = this.mat = uberMaterial({ name: 'vehicle', vehicle: true, dust: true, atlas: { value: A.decals }, rects: { value: R }, nrect: R.length }), dep = depthMaterial(), shade = b => (gfx.cast(b.mesh, dep, true), b); this.M = {}; // one plain model throws the shadow for all of them
    for (const k in KINDS) { if (k === 'gowes') continue; const m = mods[k](), g = m.built || m.geo.build(), c = KINDS[k].c; applyAO(g, A.ao?.[k]); const cap = c === 'moto' ? [14, 26, 46] : c === 'car' ? [9, 16, 30] : [5, 7, 12], lo = thin(g, CELL_[c]), mi = tiny(g, m.wheels, MINI[c]); this.M[k] = { ...m, geo: null, lod: LOD[c], cast: DEV.safe ? null : shade(new Batch(gfx, tiny(g, m.wheels, CELL_[c]), mat, L_WORLD, ['iA'], cap[0] + cap[1])), front: new Batch(gfx, DEV.safe ? trim(g, LIM[c]) : g, mat, L_WORLD, VA, cap[0]), far: new Batch(gfx, lo, mat, L_WORLD, VA, cap[1]), mini: new Batch(gfx, mi, mat, L_WORLD, VA, cap[2]), back: new Batch(gfx, mi, mat, L_BACK, VA, cap[1]) }; if (DEV.safe) this.M[k].mini.less(thin(mi, DOT[c][0]), DOT[c][1]); }
    this.W = {}; for (const k of ['f', 'r', 'c', 'm']) { const g = TR.wheel(k).build(); const lo = thin(g, .34); this.W[k] = { front: new Batch(gfx, DEV.safe ? thin(g, .09) : g, mat, L_WORLD, VA, 60), far: new Batch(gfx, lo, mat, L_WORLD, VA, 180) }; }
    // the dark patch a chassis keeps under itself, even in shade
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, .5], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 2, 1, 0, 3, 2]);
    const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: 'attribute vec4 iA; varying vec2 vU; varying vec4 vS; void main(){ vU=uv*2.-1.; vS=iA; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; varying vec4 vS; void main(){ vec2 q=(1.-abs(vU))*vS.xy; float a=smoothstep(0.,vS.z,q.x)*smoothstep(0.,vS.z,q.y); gl_FragColor=vec4(0.,0.,0.,a*vS.w); }' });
    this.blob = { front: new Batch(gfx, q, bm, L_WORLD, ['iA'], 170), back: new Batch(gfx, q, bm, L_BACK, ['iA'], 60) }; this.blob.front.mesh.renderOrder = 55; this.blob.back.mesh.renderOrder = 55;
    this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.e = new T.Euler(0, 0, 0, 'YXZ'); this.q = new T.Quaternion(); this.p = V3(); this.one = V3(1, 1, 1); this.o = {}; this.sc = V3();
  }
  pick(a) { return a[Math.floor(this.r() * a.length) % a.length]; }
  F(a, b) { return a + this.r() * (b - a); }
  chooseKind(L) { const u = this.r(), c = u < L.moto * 1.1 ? 'moto' : u < L.moto + L.bus ? 'bus' : u < L.moto + L.bus + L.truck ? 'truck' : 'car', l = BY[c]; let q = this.r() * l.reduce((s, k) => s + KINDS[k].p, 0); for (const k of l) if ((q -= KINDS[k].p) <= 0) return k; return l[0]; }

  dress(v) {
    const S = this.sets, k = v.kind, c = v.c, art = this.M[k]?.art, one = n => S[n] ? this.pick(S[n]) : -1, white = () => this.r() < .24 && S.pk_B ? one('pk_B') : one('pw_B'), yellow = () => one('py_B'); v.D = [-1, -1, -1, -1]; v.A = lin(0xffffff); v.B = v.A; v.rim = this.pick(RIM);
    if (c === 'truck') { v.B = this.pick(CAB); v.A = this.pick(BAK); v.D = [one({ big: 'big', wide: 'wide', hand: 'hand', hand2: 'hand', box: 'box' }[art] || 'big'), this.r() < .55 ? yellow() : white(), one('head'), one('flap')]; if (k === 'boxTruck') v.A = this.pick([0xdcdad2, 0xc9ced0, 0xb9c4c8, 0xe0d8c0].map(lin)); }
    else if (c === 'bus') { v.B = this.pick(BUS); v.A = this.pick(BUS2.filter(x => x[0] !== v.B[0])); v.D = [-1, yellow(), -1, -1]; }
    else if (c === 'car') { v.B = this.pick(CARS); v.A = this.pick(CARS); v.D = [this.r() < .25 ? one('car') : -1, white(), -1, -1]; if (k === 'angkot') { v.B = this.pick(ANG); v.D = [one('car'), yellow(), one('route'), -1]; } if (k === 'elf') { v.B = this.pick([0xe6e6e2, 0xa5a9ac, 0x17181b].map(lin)); v.D = [one('van'), yellow(), one('van'), -1]; } if (/pick/.test(k)) { v.B = this.pick([0x17181b, 0xe6e6e2, 0xa5a9ac, 0x26395e].map(lin)); v.D = [one('pick'), white(), one('pick'), one('flap')]; } }
    else if (c === 'moto') { v.B = this.pick(MOTO); v.A = this.pick(JKT); if (/matic/.test(k) && this.r() < .42) { v.A = this.pick(OJOL); v.ojol = 1; } v.D = [one('kardus'), white(), -1, -1]; v.rim = lin(0x24262a); }
  }
  add(line, s, o = {}) {
    const L = line._look, kind = o.kind || this.chooseKind(L), K = KINDS[kind], m = this.M[kind] || { len: 1.75, wid: .55, hgt: 1.7 }, v = { id: this.id++, hd: this.head(), slide: 0, mt: 0, stay: 0, pat: 0, kind, c: K.c, line, s, dir: o.dir || 1, len: m.len, wid: m.wid, hgt: m.hgt, v0: this.F(...K.v), lane: o.lane ?? 0, seed: this.r(), acc: 0, brake: 0, yaw: 0, lean: 0, spin: this.r() * 6, wait: 0, near: false, next: null, x: 0, z: 0, th: 0, far: 0, f: 0, g: 0, rdir: 0, rs: 999, rd: 0 };
    v.v0 *= 1.23 - .33 * rush(this.hour); v.v = o.v ?? v.v0 * .9; v.so = K.c === 'moto' ? this.F(.4, 1.3) : -this.F(.1, 2.4); v.keep = K.c === 'moto' ? this.F(-.25, .25) : 0; if (K.c !== 'moto' && K.c !== 'bike' && !line.arc) this.mood(v, L); this.dress(v); v.d = v.dT = o.d ?? this.laneD(v, line); this.pose(v); this.list.push(v); return v;
  }
  // nobody here keeps to the middle of a lane: some hug the left of it, some the right, a few help themselves to a bit of both
  mood(v, L) { const nl = lanesOf(L), free = Math.max(.1, (L.dual < .5 && !L.uni ? L.hw : 2 * L.hw / nl) - v.wid) / 2, u = this.r(); v.mt = this.t + this.F(4, 14); v.slide = u < .34 ? -free * this.F(.55, 1.02) : u < .69 ? free * this.F(.55, 1.02) : u < .86 || nl < 2 || v.wid > 2 ? this.F(-.2, .2) : (v.lane === 0 ? 1 : v.lane === nl - 1 || this.r() < .5 ? -1 : 1) * this.F(.9, 1.6); v.lazy = this.r() < .16 ? this.F(.55, .8) : 1; }
  // where a driver wants to be across the carriageway
  laneD(v, line) {
    const L = line._look, m = v.c === 'moto', H = L.hw; if (v.toll || v.wrong) return v.d; if (v.c === 'bike') return -H + (v.off || .85); let d; if (L.uni) d = (m ? [-5.95, -3.35, 0, 3.35] : [-5, -1.67, 1.67, 5])[Math.min(3, v.lane)] + v.keep * .7; else if (L.dual < .5) d = -H * (m ? .68 : .46) + v.keep * .7; else if (H > 5) d = (m ? [-4.35, -1.75, 1.7] : [-3.45, -.05, 3.35])[Math.min(2, v.lane)] + v.keep * .7; else d = m ? (v.lane ? 0 : -3.1) + v.keep * .5 : v.lane ? 1.92 : -1.95;
    return m ? d : clamp(d + v.slide, -H + v.wid / 2 + .24, (L.dual < .5 && !L.uni ? 0 : H) - v.wid / 2 - .20);
  }
  lanes(line) { return lanesOf(line._look); }
  pose(v) { const p = v.line.at(v.s, this.o), c = Math.cos(p.th), n = Math.sin(p.th); v.x = p.x + c * v.d; v.z = p.z + n * v.d; v.y = p.y; v.g_ = p.g; v.k = p.k; v.th = p.th + (v.dir < 0 ? Math.PI : 0); }
  head() { return this.r() < .46 ? this.F(.22, .6) : this.F(.7, 2.35); } // room to whoever is ahead, in shares of what is usual: some bunch up, some hang back
  // metres from one vehicle to the next that suit the road, the hour and the phone
  room(l, w) { const n = this.lanes(l); return (n > 3 ? 6.4 : n > 2 ? 6 : n > 1 ? 8.4 : 16) / Math.max(.05, rush(this.hour) * (.35 + .65 * this.density) * w * (l.edge.tun ? .55 : 1)); }

  // ---- who is out there
  reset(me, clear = 24) { this.list.length = 0; this.on.clear(); this.populate(me, clear); for (let i = 0; i < 24; i++) { const v = this.add(this.w.tol, (i + this.r()) * this.w.tol.len / 24, { dir: i % 2 ? 1 : -1, kind: this.pick(['double', 'mpv', 'bus', 'boxTruck', 'lcgc', 'fuso', 'mpv', 'elf']), d: (i % 2 ? -1 : 1) * (i % 4 < 2 ? 6 : 9.6), v: 19 + 7 * this.r() }); v.toll = 1; v.v0 = v.v; } this.sense(me); }
  // every twelfth metre of a road, and whether one may stop at the kerb there
  marks(l) {
    if (l.mk && l.mk.h === l.haz.length) return l.mk; const n = Math.floor(l.len / 12) + 1, x = new Float32Array(n), z = new Float32Array(n), ok = new Uint8Array(n), W = this.w, near = (a, s, p, q) => a > s - q && a < s + p; let bx = 0, bz = 0; for (let i = 0; i < n; i++) { const s = i * 12, o = l.at(s, this.o); x[i] = o.x; z[i] = o.z; bx += o.x / n; bz += o.z / n; }
    for (let i = 0; i < n; i++) { const s = i * 12; ok[i] = this.lanes(l) > 1 && !l.edge.tun && s > l.a + 55 && s < l.b - 95 && !l.haz.some(h => near(h.s, s, 34, 24)) && !l.turns.some(t => near(t.at, s, 40, 20)) && !(l.cuts || []).some(c => near((c.s0 + c.s1) / 2, s, 30, 30)) && !l.side.some(t => near(t.at, s, 60, 30)) && !W.lines.some(q => q.join?.line === l && near(q.join.at, s, 60, 40)) ? 1 : 0; }
    let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(x[i] - bx, z[i] - bz)); return l.mk = { n, x, z, ok, bx, bz, r, h: l.haz.length };
  }
  // The roads he rides on or is about to are kept full, the ones he only sees across a junction half so, the rest get a sprinkling.
  // Newcomers appear where he cannot see them: far ahead, well behind, or behind the trees of another street
  populate(me, first) {
    const fx = Math.sin(me.hd), fz = -Math.cos(me.hd), cx = me.x + fx * AHEAD, cz = me.z + fz * AHEAD, max = 24 + 36 + 124 * this.density, way = this.way ??= new Map(), S = this.w.path?.seg || []; way.clear(); let n = 0;
    for (let i = Math.max(0, S.indexOf(me.seg) - 1); i < S.length && n < 3; i++) { const l = S[i].line; if (!S[i].edge || !l) continue; n++; way.set(l, 1); if (l.back && !way.has(l.back)) way.set(l.back, .52); if (l.node) for (const q of l.node.ends) for (const k of [q.into, q.line]) if (k && !way.has(k)) way.set(k, .42); }
    const fill = (l, w) => { const K = this.marks(l), main = w > .5; if (Math.hypot(K.bx - cx, K.bz - cz) > K.r + R0) return; let a = -1; for (let i = 0; i <= K.n; i++) { const inn = i < K.n && (main ? Math.hypot(K.x[i] - cx, K.z[i] - cz) < R0 : Math.hypot(K.x[i] - me.x, K.z[i] - me.z) < R1); if (inn && a < 0) a = i; else if (!inn && a >= 0) { this.fill(l, a * 12, i * 12, this.room(l, w), me, fx, fz, main, first, max); a = -1; } } };
    for (const [l, w] of way) if (!l.edge.toll) fill(l, w); for (const l of this.w.lines) if (!way.has(l)) fill(l, .28);
    if (!first) for (let i = this.list.length - 1; i >= 0; i--) { const v = this.list[i]; if (v.toll) continue; const l = v.line.arc ? v.line.to : v.line, d = Math.hypot(v.x - cx, v.z - cz); if (d > R0 + 45 || (!way.has(l) && Math.hypot(v.x - me.x, v.z - me.z) > R1 + 45)) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); } }
  }
  fill(l, a, b, M, me, fx, fz, main, first, max) {
    a = Math.max(a, l.a + 14); b = Math.min(b, l.b - 16); const K = l.mk, q = [...(this.on.get(l) || [])], hid = s => { const i = Math.min(K.n - 1, Math.round(s / 12)), dx = K.x[i] - me.x, dz = K.z[i] - me.z, d = Math.hypot(dx, dz); return first ? d > first : dx * fx + dz * fz < 4 ? d > 95 : d > (main ? 210 : 130); }; let made = 0, i = 0; while (i < q.length && q[i].s < a) i++;
    let s = i && a - q[i - 1].s < 90 ? q[i - 1].s : a - M * .5, need = i ? q[i - 1].hd ?? 1 : l.hd ??= this.head();
    for (;;) {
      const end = i < q.length && q[i].s < b ? q[i].s : b; let p = Math.max(s + need * M, a);
      while (p < end - 5.5) { if (this.list.length >= max || made > (first ? 99 : 5)) return; const v = hid(p) && this.spawn(l, p, q, me, main && !first ? K.ok[Math.round(p / 12)] : 0); if (v) { made++; q.splice(i++, 0, v); need = v.hd; p = v.s + need * M; } else { need = l.hd = this.head(); p += Math.max(5, need * M); } }
      if (i >= q.length || q[i].s >= b) return; s = q[i].s; need = q[i].hd ?? 1; i++;
    }
  }
  // puts one more on the road at s if there is a lane free. kerb: it may also be found standing there with its hazard lights on
  spawn(l, s, q, me, kerb) {
    const L = l._look, n = this.lanes(l), kind = this.chooseKind(L), m = this.M[kind], c = KINDS[kind].c, k0 = Math.floor(this.r() * n); for (let j = 0; j < n; j++) {
      const lane = (k0 + j) % n; if (c !== 'moto' && c !== 'car' && lane === n - 1 && n > 1) continue; const v = this.add(l, s, { lane, kind }); if (q.some(u => Math.abs(u.s - s) < (u.len + v.len) / 2 + (c === 'moto' && u.c === 'moto' ? 1 : 2.6) && Math.abs(u.d - v.d) < (u.wid + v.wid) / 2 + .32)) { this.list.pop(); continue; }
      if (l.node === null && l.b - s < 60) v.v *= .6; const f = q.find(u => u.s > s && u.s - s < 24 && Math.abs(u.d - v.d) < 1.8); if (f) v.v = Math.min(v.v, f.v + 1); if (kerb && lane === 0 && c !== 'moto' && c !== 'bus' && this.r() < .11) { v.stay = this.F(3, 34); v.v = 0; v.hz = 1; v.d = v.dT = -L.hw + v.wid / 2 + .26; this.pose(v); } else if ((c === 'bus' || kind === 'angkot') && this.w.halte) { const h = this.w.halte.find(h => h.line === l && h.s > s + 50); if (h) v.pull = h.s + this.F(-3, 3); } void m; return v;
    } return null;
  }

  // ---- what comes next for a vehicle: straight on mostly, and now and then a turn round
  plan(v) {
    const l = v.line; if (l.arc || v.toll) return; const u = l.turns.find(t => t.at > v.s + 40); if (u && !v.noU && v.c !== 'bus' && v.c !== 'truck' && v.c !== 'bike' && this.r() < .13) { v.next = { arc: this.w.arc(l, l.back, u), at: u.at, u }; return; }
    const sd = l.side.find(t => t.at > v.s + 40); if (sd && v.c !== 'bus' && v.c !== 'bike' && !(sd.e.tun && v.c === 'truck') && this.r() < (sd.e.tun ? .45 : .16)) { v.next = { arc: this.w.arc(l, sd.into, sd), at: sd.at, turn: sd.turn, sd: 1 }; return; }
    const x = this.w.exits(l); if (!x) { v.next = { arc: this.w.arc(l, l.back), at: l.b }; return; } let q = this.r(), k = x[0]; const w = x.map(e => Math.abs(e.turn) < .6 ? 1.6 : e.turn < 0 ? .9 : .8), tot = w.reduce((a, b) => a + b, 0); q *= tot; for (let i = 0; i < x.length; i++) if ((q -= w[i]) <= 0) { k = x[i]; break; } v.next = { arc: this.w.arc(l, k.line, k.at !== undefined ? { at: k.at } : undefined), at: l.b, turn: k.turn };
  }

  // another way out for somebody who never made it across
  other(v, t) { const l = v.line; if (v.next.u || v.next.sd) { v.noU = 1; v.next = null; return; } const x = this.w.exits(l); if (!x) return; const k = x.filter(e => t > 0 ? e.turn < .6 : e.turn > -.6).sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn))[0]; if (k) v.next = { arc: this.w.arc(l, k.line, k.at !== undefined ? { at: k.at } : undefined), at: l.b, turn: k.turn }; }

  step(dt0, me) {
    this.t += dt0; this.dt = dt0; this.tick++; const l = this.list, W = this.w, on = this.on; this.events.length = 0; if ((this.popT += dt0) > .3) { this.popT = 0; this.populate(me); } this.kerb(dt0, me);
    const hurt = this.crash?.on && this.crash.sev > 1 && this.crash.t > .35 ? this.crash : null, S_ = W.path?.seg, into = me.seg && !me.seg.edge && me.seg.s1 - me.s < 9 ? S_[S_.indexOf(me.seg) + 1] : null; on.clear(); const arcs = this.arcs ??= []; arcs.length = 0; for (const v of l) { const k = v.line; let q = k.q_; if (!q) q = k.q_ = []; if (q.tick !== this.tick) { q.tick = this.tick; q.length = 0; on.set(k, q); if (k.arc) arcs.push(k); } q.push(v); } for (const a of on.values()) { if (a.length > 1) a.sort(byS); for (let i = 0; i < a.length; i++) a[i].ix = i; }
    const inc = this.inc ??= new Map(), gone = this.gone ??= new Map(); inc.clear(); gone.clear(); for (const k of arcs) for (const u of k.q_) { if (u.s < 20) (gone.get(k.from) || gone.set(k.from, []).get(k.from)).push(u); if (k.next > k.to.a + 12) (inc.get(k.to) || inc.set(k.to, []).get(k.to)).push(u); } // swinging in from a side street or an opening: the others make room
    for (const v of l) {
      if (v.toll) { v.s += v.v0 * v.dir * dt0; v.spin += v.v0 * dt0; if (v.s > v.line.len) v.s = 0; if (v.s < 0) v.s = v.line.len; this.pose(v); continue; }
      if (v.loose) { // run into: it slides where it was sent, wheels locked, and stays there
        const q = v.loose, off = (x, a) => x - Math.sign(x) * Math.min(Math.abs(x), a * dt0), th = v.line.at(v.s, this.o).th; q.t = (q.t || 0) + dt0; q.s = off(q.s, 6.2); q.d = off(q.d, 5.4); q.w = off(q.w, 1.9); v.s += q.s * dt0; v.d += q.d * dt0; v.yaw += q.w * dt0; v.v = Math.abs(q.s); v.spin += q.s * .15 * dt0; v.acc = damp(v.acc, -q.s * .6, 6, dt0); v.gx = Math.sin(th) * q.s + Math.cos(th) * q.d; v.gz = -Math.cos(th) * q.s + Math.sin(th) * q.d; v.brake = q.t < 2.2 ? 1 : 0; v.sig = 0; v.hz = q.t > 1.7 ? 1 : 0; this.pose(v); continue; }
      v.lag = (v.lag || 0) + dt0; if (v.far > 42 && !v.stay && (this.tick + v.id) % (v.far > 125 ? 4 : 2)) { if (v.v > 0) { const e = v.wrong ? -1 : 1; v.s += v.v * dt0 * e; v.spin += v.v * dt0; v.d += (v.dv || 0) * dt0; this.pose(v); } continue; } const dt = v.lag, ln = v.line, b = on.get(ln), moto = v.c === 'moto', hw = v.wid / 2; v.lag = 0; // the far ones think every third time
      if (v.wrong) { this.against(v, b, me, dt, dt0); continue; }
      if (v.stay > 0) { v.stay -= dt; v.v = v.dv = 0; v.acc = damp(v.acc, 0, 6, dt); v.yaw = damp(v.yaw, 0, 4, dt); v.brake = 0; v.hz = v.mute ? 0 : 1; v.sig = 0; if (v.stay <= 0) v.out = .01; this.pose(v); continue; } // standing at the kerb
      if (v.out) { v.out += dt; v.hz = 0; v.sig = 1; v.mt = Math.max(v.mt, this.t + 2); const d = this.laneD(v, ln); if (v.out < 1.2 || v.out < 4 && !this.clear(v, b, d, me)) { this.pose(v); continue; } v.out = 0; v.chg = this.t + 3; }
      let gap = 1e9, lv = 0, lead = null; if (!ln.arc && !v.next) this.plan(v); const nx = v.next, to = ln.arc ? ln.len - v.s : (nx ? nx.at : ln.b) - v.s, see = (g, vel, u) => { if (g < gap) { gap = g; lv = vel; lead = u; } }, mg = moto ? .15 : .22;
      // --- whoever is in front, here and beyond the bend
      const zip = !ln.arc && ln.haz.find(h => h.lanes !== undefined && v.s > h.s0 - 52 && v.s < h.s1 + 2), one = zip && !moto && v.c !== 'bike' && (!zip.works || ln._look.hw - zip.works.dB < 5.4); // one lane left: everybody in single file, whoever is ahead goes first
      for (let i = v.ix + 1; i < b.length; i++) { const u = b[i], g = u.s - v.s - (u.len + v.len) / 2; if (g > 90) break; if (one && u.c !== 'bike' && u.c !== 'moto' && u.s < zip.s1 + 4) { see(Math.max(g, 0), u.v, u); break; } if (g > -2 && Math.abs(u.d - v.d) < hw + u.wid / 2 + (g < 0 ? -.04 : mg)) { see(g, u.v, u); break; } }
      if (to < 45) { const a = ln.arc ? ln : nx?.arc; if (a) { if (!ln.arc) for (const u of on.get(a) || []) if (Math.abs(u.d - v.d) < hw + u.wid / 2 + .3) see(to + u.s - (u.len + v.len) / 2, u.v, u); const rest = ln.arc ? to : to + a.len; for (const u of on.get(a.to) || []) { const g = rest + u.s - a.next - (u.len + v.len) / 2; if (u.s < a.next - 1 || g > 60) continue; if (Math.abs(u.d - v.d) < hw + u.wid / 2 + .4) { see(g, u.v, u); break; } } if (ln.arc) for (const k of arcs) if (k !== ln && k.to === ln.to) for (const u of k.q_) { const g = to - (k.len - u.s) - (u.len + v.len) / 2; if (g > -1 && g < 20 && Math.abs(u.d - v.d) < hw + u.wid / 2 + .4) see(g, u.v, u); } } }
      { const L0 = ln.arc ? ln.from : ln, q = gone.get(L0); if (q && (!ln.arc || v.s < 15)) { const at = ln.arc ? ln.at0 + v.s : v.s, sn = Math.sin(v.th), cs = Math.cos(v.th); for (const u of q) { const p = u.line.at0 + u.s; if (u === v || u.line === ln || p < at || p - at > 32 || u.s > 20) continue; const dx = u.x - v.x, dz = u.z - v.z, f = dx * sn - dz * cs, g = Math.abs(dx * cs + dz * sn), c = Math.abs(Math.cos(u.th - v.th)), z = Math.sqrt(1 - c * c); if (f > 0 && g < hw + (u.wid * c + u.len * z) / 2 + .2) see(f - v.len / 2 - (u.len * c + u.wid * z) / 2, u.v * c, u); } } }
      // --- the rider, wherever he is
      { const dx = me.x - v.x, dz = me.z - v.z; if (dx * dx + dz * dz < 3600 && !v.off_) { const sn = Math.sin(v.th), cs = Math.cos(v.th), f = dx * sn - dz * cs, g = dx * cs + dz * sn, rel = Math.cos(me.hd - v.th), wide = hw + (moto ? .40 : f < v.len / 2 + .7 ? .30 : .45) + .75 * Math.abs(Math.sin(me.hd - v.th)); if (f > 0 && Math.abs(g) < wide) see(f - v.len / 2 - .95, Math.max(0, me.v * rel), me); } }
      if (W.foot.length && (ln.arc || to < 12)) { const sn = Math.sin(v.th), cs = Math.cos(v.th); for (const p of W.foot) { const dx = p.x - v.x, dz = p.z - v.z, f = dx * sn - dz * cs; if (f > 0 && f < 18 && Math.abs(dx * cs + dz * sn) < hw + .8) see(f - v.len / 2 - .9, 0, null); } } // people walking over the mouth of a side street
      if (into && into.line === ln && !ln.arc) { const g = into.e0 - v.s; if (g > 1 && g < 48) see(Math.max(0, g - v.len / 2 - 2.5), me.v * .5, me); } // lets the rider in once he is nearly there
      if (!ln.arc && inc.size) for (const u of inc.get(ln) || []) { const g = u.line.next - v.s; if (g > 1 && g < 52 && Math.abs(u.d - v.d) < hw + u.wid / 2 + .5) see(Math.max(0, g - v.len / 2 - u.len / 2 - .5), u.v * .5, u); }
      if (hurt && ln === hurt.line && v.s < hurt.ls - 1 && hurt.ls - v.s < 70) see(Math.max(0, hurt.ls - v.s - v.len / 2 - 4.5 + v.so * .8), 0, null); // somebody lies on the road
      // --- reasons to stop that are not vehicles. Nobody pulls up neatly: motorbikes creep over the line, cars stay well behind it
      let cap = v.v0 * (v.lazy || 1); const line = this.stopAt(v, ln, v.s, to), stop = line + (line > 3 || line + v.so > .1 ? v.so : 0); if (line < 90) see(Math.max(0, stop - v.len / 2), 0, null); for (const h of ln.haz) if (h.v && v.s > h.s0 - 28 && v.s < h.s1 + 4) cap = Math.min(cap, h.v);
      if (nx && !ln.arc && !moto && to < 42 && to > 18 && v.ok !== nx) { v.ok = nx; const n = this.lanes(ln), t = nx.u ? 2 : nx.turn || 0, L = ln._look; if (n > 1 && (t > .6 && v.d < L.hw - 2 * L.hw / n - .4 || t < -.6 && v.d > -L.hw + 2 * L.hw / n + .4)) this.other(v, t); }
      if (nx?.u && to < 12 && v.v < .4) { if ((v.hold = (v.hold || 0) + dt) > 13) { v.hold = 0; v.noU = 1; v.next = null; } } else v.hold = 0; // no gap for a U-turn: give up rather than block the road
      if (v.pull !== undefined) { const g = v.pull - v.s; if (g < -4 || to < 40) v.pull = undefined; else if (g < 85) { see(Math.max(0, g), 0, null); cap = Math.min(cap, 4 + Math.max(0, g) * .16); if (g < 2.6 && v.v < .5 && v.d > -ln._look.hw + hw + .9) v.pull = undefined; else if (g < 2.6 && v.v < .5) { v.pull = undefined; v.stay = v.c === 'bus' ? this.F(7, 14) : v.kind === 'angkot' ? this.F(4, 12) : this.F(6, 26); this.events.push({ type: 'stop', v }); } } }
      if (moto && !ln.arc) cap = this.weave(v, b, me, to, line < 90 ? stop : 99, cap, dt);
      else if (ln.arc) { const H = ln.to._look.hw, L = ln.to._look; v.dT = moto ? clamp(v.d, -H + .5, (L.dual < .5 && !L.uni ? 0 : H) - .5) : this.laneD(v, ln.to); }
      else {
        // --- lanes: out of the way of works, over for a turn, round somebody slow
        const nl = this.lanes(ln); if (nl > 1 && v.c !== 'bike') { let want = v.lane, must = 0; const turn = nx?.u ? 2 : nx?.turn || 0; if (to < 130 && Math.abs(turn) > .6) { want = turn > 0 ? nl - 1 : 0; must = 1; } if (v.pull - v.s < 150) { want = 0; must = 1; } for (const h of ln.haz) if (h.lanes !== undefined && v.s < h.s1 && v.s > h.s0 - 130 && h.lanes & 1 << want) { want = [0, 1, 2].slice(0, nl).find(i => !(h.lanes & 1 << i)) ?? want; must = 1; }
          const slow = lead && lead !== me && gap < 24 + v.v * .5 && lv < cap * .82 && lead.next !== undefined && to > 130; v.wait = slow ? v.wait + dt : Math.max(0, v.wait - dt * .5); if (!must && to < 130 && to > 14 && (v.tq = (v.tq ?? this.r()) - dt) < 0) { v.tq = 1.1; const q = [0, 0, 0, 0]; for (const u of b) if (u.s > v.s && u.v < 5 && u.c !== 'bike') q[u.lane] += u.c === 'moto' ? .35 : 1; const k = [v.lane - 1, v.lane + 1].filter(i => i >= 0 && i < nl).sort((a, b) => q[a] - q[b])[0]; if (q[v.lane] - q[k] > 1.4) want = k; } // the shorter queue at the lights
            else if (!must && v.wait > 1.4) { want = v.lane + (v.lane < nl - 1 && (v.lane === 0 || this.r() < .6) ? 1 : -1); v.wait = .3; } else if (!must && v.lane === nl - 1 && !slow && to > 130 && this.r() < dt * .05) want = v.lane - 1;
          if (want !== v.lane && (this.t > (v.chg || 0))) { const old = v.lane, st = Math.sign(want - old); v.lane = old + st; const d = this.laneD(v, ln); if (zip ? !this.beside(v, b, d, me) : !this.clear(v, b, d, me)) { v.lane = old; v.chg = this.t + .4; } else { v.chg = this.t + (zip ? .5 : 1.6); v.ev = 0; } } }
        // --- wanders about in its lane and a bit beyond, squeezes past what stands in the way
        { if (v.c !== 'bike' && this.t > v.mt && v.v > 2.5 && to > 25) this.mood(v, ln._look); const home = this.laneD(v, ln); if (v.pull - v.s < 34) v.dT = -ln._look.hw + hw + .26; else { if ((v.eT = (v.eT || 0) - dt) < 0) { v.eT = .35 + .3 * this.r(); v.ev = (lead && gap < 32 && lv < cap * .85) || v.ev ? this.evade(v, b, me, home, cap) : 0; } v.dT = home + (v.ev || 0); } }
        if (zip?.works) { const w = zip.works, k = clamp((v.s + v.len / 2 - w.s0 + 26) / 26, 0, 1); if (k > 0 && v.s < w.s1) v.dT = Math.max(v.dT, lerp(-w.hw + .25, w.dB, k) + v.wid / 2 + .3); }
      }
      this.elbow(v, b, me); let shift = 0;
      // the cones close in on him: over to the open side, at a crawl if need be
      if (zip?.works && v.s + v.len / 2 < zip.s1) { const w = zip.works, y = w.dB + .12 - (v.d - hw); if (y > 0) { const at = w.s0 - 26 + 26 * clamp((v.d - hw - .1 + w.hw - .25) / (w.dB + w.hw - .25), 0, 1) - v.s - v.len / 2; if (at < 34) { cap = Math.min(cap, Math.max(0, at - .4) / Math.max(.4, y / .75) + .12); shift = 1; } } }
      // somebody parked or standing in the way: creep round him if there is room beside him, else stop well short, so as to get out later
      if (lead && lead !== me && (lead.stay > 0 || lead.out || lead.wrong) && gap < 16) { const need = hw + lead.wid / 2 + mg + .02; if (Math.abs(v.dT - lead.d) >= need - .04) { const y = need - Math.abs(v.d - lead.d); cap = Math.min(cap, Math.max(0, gap - .5) / Math.max(.35, y / .75) + .1); gap = 1e9; lead = null; shift = 1; } else gap = Math.max(.3, gap - (moto ? .8 : 3.4)); } else if ((moto || v.c === 'bike') && gap < 2 && lv < .5) shift = .5;
      // --- speed: ease into bends, keep a sensible gap
      const bend = Math.max(Math.abs(v.k || 0), to < 26 && nx?.arc ? smooth(26, 4, to) * nx.arc.kmax : 0, to < 26 && nx?.arc && !nx.arc.kmax ? .1 : 0); if (nx?.arc && !nx.arc.kmax) nx.arc.kmax = Math.max(...nx.arc.k.map(Math.abs)); if (bend > .012) cap = Math.min(cap, Math.sqrt(2.2 / bend)); const v0 = Math.max(1.5, cap), a0 = { truck: .9, bus: 1.0, moto: 2.4, bike: .8 }[v.c] || 1.8, ss = (moto ? .9 : v.sgap ??= this.F(1.3, 2.6)) + v.v * (moto ? .72 : .85) + Math.max(0, v.v * (v.v - lv) / (2 * Math.sqrt(a0 * 2.4))); let a = a0 * (1 - (v.v / v0) ** 4 - (gap < 160 ? (ss / Math.max(gap, .35)) ** 2 : 0)); a = clamp(a, -8, a0); if (gap < .4) a = -8; if (this.why) v.why = [+gap.toFixed(1), +lv.toFixed(1), lead ? lead === me ? 'ME' : lead.kind + '#' + lead.id + '@' + lead.line.key : stop < 90 ? 'stop' + stop.toFixed(0) : '-']; this.temper(v, a, gap, lv, lead, me, line, dt); v.acc = damp(v.acc, a, 8, dt); v.v = Math.max(0, v.v + a * dt); v.brake = v.acc < -.7 || v.v < .25 ? 1 : v.acc > -.3 ? 0 : v.brake;
      const off = Math.abs(v.dT - v.d), rate = moto ? 1.5 : (off > 1.1 ? v.c === 'car' ? 1.3 : .9 : .62), dd = clamp((v.dT - v.d) * 1.3, -rate, rate) * Math.max(shift * .6, smooth(.3, 4, v.v)); v.dv = damp(v.dv || 0, dd, 4, dt); v.d += v.dv * dt0; v.s += v.v * dt0; v.spin += v.v * dt0; v.yaw = damp(v.yaw, Math.atan2(v.dv, Math.max(4, v.v)), 6, dt);
      const tn = ln.arc ? wrap(ln.th[ln.th.length - 1] - ln.th[0]) : to < 60 ? nx?.u ? 2 : nx?.turn || 0 : 0; v.sig = Math.abs(tn) > .5 ? Math.sign(tn) : v.pull - v.s < 60 ? -1 : !moto && Math.abs(v.dT - v.d) > 1.3 && v.seed < .72 ? Math.sign(v.dT - v.d) : moto && Math.abs(v.dv) > .7 && v.seed < .3 ? Math.sign(v.dv) : 0; v.lean = moto || v.c === 'bike' ? damp(v.lean, Math.atan(v.v * v.v * (v.k || 0) / 9.8) + v.dv * .13, 5, dt) : 0;
      // --- onto the arc, and off it again
      if (!ln.arc && v.s >= (nx ? nx.at : ln.b)) { v.s -= nx.at; v.line = nx.arc; v.next = null; v.ev = 0; } else if (ln.arc && v.s >= ln.len) { v.s = ln.next + v.s - ln.len; v.line = ln.to; v.next = null; v.noU = 0; v.lane = Math.min(v.lane, this.lanes(ln.to) - 1); v.fav = undefined; } this.pose(v);
    }
    this.sense(me);
  }
  // everybody near enough to matter to v, for the search in lane.js
  around(v, b, me, back, ahead) { let n = 0; for (let i = v.ix - 1; i >= 0 && v.s - b[i].s < back; i--) n = other(n, b[i].s - v.s, b[i].d, b[i].len / 2, b[i].wid / 2, b[i].v); for (let i = v.ix + 1; i < b.length && b[i].s - v.s < ahead; i++) n = other(n, b[i].s - v.s, b[i].d, b[i].len / 2, b[i].wid / 2, b[i].wrong ? -b[i].v : b[i].v); if (me.line === v.line) n = other(n, me.ls - v.s, me.d, 1, .40, me.v); for (const h of this.hawk || []) if (h.line === v.line) n = other(n, h.s - v.s, h.d, .4, .32, 0); return n; }
  // a motorbike takes whatever opening there is, and slows down for the tight ones
  weave(v, b, me, to, stop, cap, dt) {
    const L = v.line._look, H = L.hw, R = L.dual < .5 && !L.uni ? 0 : H; v.fav ??= lerp(-H + .7, R - .7, this.r() ** 1.7); let lo = -H + .5, hi = R - .5; const tn = v.next?.u ? 2 : v.next?.turn || 0, f = clamp((to - 22) / 75, 0, 1); if (tn > .6) lo = lerp(Math.max(lo, hi - 2.4), lo, f); else if (tn < -.6) hi = lerp(Math.min(hi, lo + 2.4), hi, f); if (v.pull - v.s < 40) hi = lo;
    for (const h of v.line.haz) if (h.works && v.s > h.s0 - 60 && v.s < h.s1 + 6) { const w = h.works, e = s => lerp(-w.hw + .25, w.dB, clamp((s - w.s0 + 26) / 26, 0, 1)) + .60; if (v.s < w.s1) { lo = Math.max(lo, e(v.s + 3 + v.v * 1.4)); if (v.d < e(v.s + 3) - .1) cap = Math.min(cap, 2.2); } }
    if ((v.wT = (v.wT ?? this.r() * .3) - dt) < 0) { v.wT = .22 + .2 * this.r(); const n = this.around(v, b, me, 14, 46), o = this.O ??= {}, q = this.Q ??= {}; q.d = v.d; q.v = v.v; q.v0 = v.v0; q.hl = v.len / 2; q.hw = v.wid / 2; thread(n, q, lo, hi, v.fav, .24, Math.min(44, Math.max(2, stop)), .26, .06, o); v.dT = o.cost > 55 ? v.d : o.d; v.sq = 99; for (let i = Math.max(0, v.ix - 3); i < b.length; i++) { const u = b[i], ds = u.s - v.s, D = (u.len + v.len) / 2; if (ds > D + 5) break; const sd = Math.abs(u.d - v.d) - (u.wid + v.wid) / 2; if (u !== v && ds > -D && sd < .6 && u.c !== 'moto') v.sq = Math.min(v.sq, Math.max(0, u.v) + 2.8 + Math.max(0, sd) * 9); } }
    v.dT = clamp(v.dT, lo, Math.max(lo, hi)); return Math.min(cap, v.sq ?? 99);
  }
  // something slow or standing in the lane: half out of it and past, if nobody is there
  evade(v, b, me, home, cap) { const L = v.line._look, H = L.hw, R = (L.dual < .5 && !L.uni ? .5 : H) - v.wid / 2 - .22, n = this.around(v, b, me, 16, 40), o = this.O ??= {}, q = this.Q ??= {}; q.d = v.d; q.v = v.v; q.v0 = cap; q.hl = v.len / 2; q.hw = v.wid / 2; thread(n, q, Math.max(-H + v.wid / 2 + .22, home - 2.3), Math.min(R, home + 2.3), home, .34, 34, .10, .34, o); const e = (o.cost > 55 ? v.d : o.d) - home; return Math.abs(e) < .12 ? 0 : e; }
  // whoever is alongside is not to be leant on
  elbow(v, b, me) {
    let lo = -1e9, hi = 1e9; const put = (d, w, cl) => { const g = w + v.wid / 2 + cl; if (d > v.d) hi = Math.min(hi, d - g); else lo = Math.max(lo, d + g); };
    for (const st of [-1, 1]) for (let i = v.ix + st; i >= 0 && i < b.length; i += st) { const u = b[i], ds = Math.abs(u.s - v.s), D = (u.len + v.len) / 2; if (ds > 14) break; if (ds < D + .9 + (st > 0 ? Math.max(0, v.v - u.v) : Math.max(0, u.v - v.v)) * .7 && Math.abs(u.d - v.d) > (u.wid + v.wid) * .25) put(u.d, u.wid / 2, u.c === 'moto' || v.c === 'moto' ? u.c === v.c ? .10 : .26 : .36); }
    if (me.line === v.line && Math.abs(me.ls - v.s) < v.len / 2 + 1.8 + Math.max(0, me.v - v.v) * .8) put(me.d, .35, v.c === 'moto' ? .22 : .42); if (lo > hi) { const c = (lo + hi) / 2; lo = hi = c; } v.dT = clamp(v.dT, lo, hi);
  }
  // against the traffic along the kerb, because the next opening is so far away
  against(v, b, me, dt, dt0) { let g = 99; for (let i = v.ix - 1; i >= 0 && v.s - b[i].s < 24; i--) { const u = b[i]; if (Math.abs(u.d - v.d) < (u.wid + v.wid) / 2 + .12) { g = v.s - u.s - (u.len + v.len) / 2; break; } } if (me.line === v.line && v.s > me.ls && Math.abs(me.d - v.d) < .74) g = Math.min(g, v.s - me.ls - 2); if (v.s < v.line.a + 26) g = 0; const w = g < 1 ? 0 : Math.min(v.v0, .6 + g * .45); v.v = damp(v.v, w, 2.4, dt); if (v.v < .05) v.v = 0; v.d = damp(v.d, -v.line._look.hw + ((v.shy = g < 1.2 ? Math.min(3, (v.shy || 0) + dt) : Math.max(0, (v.shy || 0) - dt * .4)) > 1.4 ? -.5 : g < 12 ? .24 : .46), 1.5, dt); v.s -= v.v * dt0; v.spin += v.v * dt0; v.dv = 0; v.brake = v.v < .3 ? 1 : 0; v.sig = 0; this.pose(v); }
  // every now and then somebody right in front of the rider pulls over
  kerb(dt, me) {
    if ((this.kT = (this.kT ?? 6) - dt) > 0) return; this.kT = this.F(5, 11); const l = me.line; if (!l) return; const K = this.marks(l), ok = s => K.ok[clamp(Math.round(s / 12), 0, K.n - 1)] && !l.haz.some(h => h.works && s > h.s0 - 70 && s < h.s1 + 25);
    if (this.r() < .3 && this.lanes(l) > 1 && !l.edge.tun && !this.list.some(v => v.wrong)) { const s = me.ls + this.F(150, 210); let fine = s < l.b - 30; for (let q = s - 70; q < s && fine; q += 12) if (!ok(q)) fine = false; if (l.haz.some(h => h.works && h.s1 > me.ls - 20 && h.s0 < s + 40)) fine = false; if (fine && !(this.on.get(l) || []).some(u => Math.abs(u.s - s) < 7 && u.d < -l._look.hw + 2)) { const v = this.add(l, s, { kind: this.pick(['bebek', 'matic', 'maticPair']), d: -l._look.hw + .46, dir: -1, v: 5 }); v.wrong = 1; v.v0 = this.F(4.5, 7); return; } }
    const c = (this.on.get(l) || []).filter(v => (v.c === 'car' && v.lane === 0 || v.kind === 'matic') && !v.pull && !v.stay && !v.out && !v.wrong && v.s > me.ls + 30 && v.s < me.ls + 170); if (!c.length) return; const v = this.pick(c); for (let s = v.s + Math.max(32, v.v * 3.2); s < v.s + 110; s += 12) if (ok(s)) { v.pull = s + this.F(-4, 4); return; }
  }
  // horns: at whoever dawdles at a green light, at a slow rider, at somebody cutting in
  temper(v, a, gap, lv, lead, me, line, dt) {
    if (v.far > 75 || v.c === 'bike' || this.t < (v.hT ??= this.t + this.F(1, 6))) return; const H = (k, w, mine) => { v.hT = this.t + this.F(...w); this.events.push({ type: 'honk', v, k, me: mine }); };
    if (lead === me) { if (a < -4.2 && gap < 9 && v.v > 4) return H(2, [6, 12], 1); if (gap < 9 && line > 90 && lv < Math.min(6, v.v0 * .55) && (v.pt = (v.pt || 0) + dt) > (v.patience ??= this.F(1.1, 4.5))) { v.pt = 0; return H(lv < 1 && this.r() < .5 ? 2 : 1, [4, 10], 1); } return; } v.pt = 0;
    if (lead?.next !== undefined && gap < 7 && lv < 1 && line > 90 && !lead.stay && this.r() < dt * .03) return H(1, [8, 20]); if (a < -5 && v.v > 5 && this.r() < dt * 2) H(1, [8, 20]);
  }
  // distance to the next line that must not be crossed right now. Works for the rider's autopilot too
  stopAt(v, ln, s, to) {
    let g = 1e9; if (!ln.arc) { if (ln.stop > s + .2 && ln.stop - s < 30 && !v.me && v.next?.arc && this.full(v.next.arc, v)) g = ln.stop - s; const st = this.w.sig.state(ln); if (st && ln.stop > s + .2 && ln.stop - s < 95) { const left = (v.next?.turn || 0) < -.6 && this.merge(v, v.next.arc); if ((st.c === 'r' && !left) || (st.c === 'y' && (ln.stop - s) > v.v * v.v / 7)) g = Math.min(g, ln.stop - s); } if ((v.next?.u || ln.join) && v.next && to < 40 && to > .3) { if (v.v < 1 && to < 9 && !v.me) v.wt = (v.wt || 0) + (this.dt || .016); if (!this.merge(v, v.next.arc)) g = Math.min(g, to - .5); } else if (to > 45) v.wt = 0; }
    if (ln.arc) for (const c of ln.to.haz) if (c.cross && c.s > ln.next - 1 && c.s < ln.next + 9) { const at = ln.len - s + c.s - ln.next - 2.7; if (at > .1 && at < 30 && c.cross.busy(c, v)) g = Math.min(g, at); }
    for (const c of ln.haz) { if (c.cross) { const at = c.s - 2.7 - s; if (at > .1 && at < 60 && at > v.v * v.v / 13 && c.cross.busy(c, v)) g = Math.min(g, at); } else if (c.halt) { if (c.halt.stop && c.s > s + .1 && c.s - s < 90 && c.s - s > v.v * v.v / 9) g = Math.min(g, c.s - s); } else if (c.works && c.flag.stop && c.sf > s + .1 && c.sf - s < 90 && (c.sf - s > v.v * v.v / 14)) g = Math.min(g, c.sf - s); } return g;
  }
  // room to slip into the road an arc leads to? Looks at who is on it, who is swinging into it, and who has a green light to do so
  merge(v, arc) {
    const n = arc.next, w = Math.max(0, (v.wt || 0) - 1.5), far = Math.max(.32, (v.next?.u ? 1.4 : .8) - .12 * w), near = Math.max(5, 26 - 4 * w), sg = (arc.sg ??= wrap(arc.th[arc.th.length - 1] - arc.th[0]) > 0 ? 1 : -1); // the longer he waits the bolder he gets. Only the lanes he swings across matter: from the left when turning left, from the median otherwise
    for (const u of this.on.get(arc.to) || []) if (u.s > n - near - u.v * far && u.s < n + 7 && !u.stay && !u.wrong && (u.d - v.d) * sg > -(u.wid + v.wid) / 2 - .45) return false; for (const k of this.arcs || []) if (k !== arc && k.to === arc.to && Math.abs(k.next - n) < 30) for (const u of k.q_) if (u !== v) return false;
    const N = arc.from?.node; if (N && !v.next?.u) for (const e of N.ends) { const l = e.into; if (!l || l === arc.from) continue; let st; for (const u of this.on.get(l) || []) if (u.next?.arc.to === arc.to && l.b - u.s < 20 + u.v * 1.6 && (st ??= this.w.sig.state(l)?.c || 'g') !== 'r') return false; } return true;
  }
  // no space left where an arc comes out?
  full(a, v) { for (const u of this.on.get(a.to) || []) if (u.s > a.next - 1 && u.s - u.len / 2 < a.next + v.len + 1.5 && u.v < 1.5 && !u.wrong && Math.abs(u.d - v.d) < 2) return true; return false; }
  // nobody right alongside, there or on the way there
  beside(v, b, d, me) { const sg = Math.sign(d - v.d), over = (q, w) => (q - v.d) * sg > .4 && (q - d) * sg < (v.wid + w) / 2 + .25; for (const u of b) if (u !== v && over(u.d, u.wid) && Math.abs(u.s - v.s) < (u.len + v.len) / 2 + .7) return false; return !(me.line === v.line && over(me.d, .7) && Math.abs(me.ls - v.s) < v.len / 2 + 2); }
  clear(v, b, d, me) { const hw = v.wid / 2, sg = Math.sign(d - v.d), way = q => (q - v.d) * sg > .4 && (q - d) * sg < 0; for (const u of b) { if (u === v) continue; const ds = u.s - v.s, L = (u.len + v.len) / 2; if (ds > -L - 4 - Math.max(0, u.v - v.v) * 2 && ds < L + 6 && (Math.abs(u.d - d) < hw + u.wid / 2 + .3 || ds < L + 1.5 && way(u.d))) return false; } if (me.line === v.line) { const ds = me.ls - v.s; if ((Math.abs(me.d - d) < hw + .75 || way(me.d)) && ds > -v.len / 2 - 4 - Math.max(0, me.v - v.v) * 1.8 && ds < v.len / 2 + 6) return false; } return true; }

  // ---- everyone as the rider sees them: metres ahead (rs), across (rd), with him 1, against -1, neither 0
  sense(me) {
    const fx = Math.sin(me.hd), fz = -Math.cos(me.hd), rx = -fz, rz = fx, R = this.w.path, i0 = R ? Math.max(0, R.seg.findIndex(g => me.s < g.s1) - 1) : 0, segs = R ? R.seg.slice(i0, i0 + 6) : [], ex = me.x + fx * 34, ez = me.z + fz * 34;
    for (const v of this.list) {
      const dx = v.x - me.x, dz = v.z - me.z; v.f = dx * fx + dz * fz; v.g = dx * rx + dz * rz; v.far = Math.hypot(dx, dz); v.key = Math.hypot(v.x - ex, v.z - ez); v.rdir = 0; v.rs = v.f; v.rd = me.d + v.g; v.off_ = Math.abs(v.y - (me.y || 0)) > 2.4; if (v.toll) continue; // off_: on another level, under or over him
     
      for (const g of segs) { if (g.edge) { if (v.line === g.line && v.s > g.e0 - 3 && v.s < g.e0 + g.s1 - g.s0 + 3) { v.rs = g.s0 + v.s - g.e0 - me.s; v.rd = v.d; v.rdir = 1; break; } if (v.line === g.line.back && v.far < 500 && g.s0 < me.s + 400) { const e = g.edge, f = 1 - v.s / v.line.len; v.rdir = -1; v.rs = v.far < 90 ? v.f : g.s0 + f * g.line.len - g.e0 - me.s; v.rd = 2 * e.off - v.d; break; } } else if (v.line.arc && Math.abs(v.f) < 60) { const a = R.seg[R.seg.indexOf(g) - 1], c = R.seg[R.seg.indexOf(g) + 1]; if (a && c && v.line.from === a.line && v.line.to === c.line) { v.rs = g.s0 + v.s / v.line.len * (g.s1 - g.s0) - me.s; v.rd = v.d; v.rdir = 1; break; } } }
      // how close it came
      const ds = Math.abs(v.f) - (v.len + 1.9) / 2, sg = Math.abs(v.g) - v.wid / 2 - .36; if (ds < 0 && sg < .75 && !v.near && !v.off_ && !v.ghost) { v.near = true; const c = Math.cos(v.th - me.hd); this.events.push({ type: 'near', v, gap: sg, rel: Math.abs(me.v - v.v * c) }); } if (ds > 12) v.near = false;
    }
  }
  // the first vehicle whose box the bike touches
  hit(me) { const sn = Math.sin(me.hd + me.psi), cs = -Math.cos(me.hd + me.psi); for (const v of this.list) { if (v.far > 12 || v.toll || v.off_ || v.ghost) continue; const a = Math.sin(v.th), b = Math.cos(v.th); for (const q of [.85, 0, -.85]) { const dx = me.x + sn * q - v.x, dz = me.z + cs * q - v.z, f = dx * a - dz * b, g = dx * b + dz * a; if (Math.abs(f) < v.len / 2 + .18 && Math.abs(g) < v.wid / 2 + SIDE) { v.hx = q; return v; } } } return null; }

  matrix(v, m) {
    const O = this.w.origin, t = this.t, rough = v.c === 'moto' || v.c === 'bike' ? 0 : Math.min(1, v.v / 12); this.p.set(v.x - O.x, v.y - (v.toll || v.line.arc ? .02 : .03 * Math.min(1, Math.abs(v.d) / 4.25)) - O.y + Math.sin(t * 9.1 + v.seed * 30) * .006 * rough, v.z - O.z); const pitch = Math.atan(v.g_ || 0) * v.dir + clamp(v.acc, -3, 1.5) * (v.c === 'moto' ? .010 : .0045) + Math.sin(t * 7.3 + v.seed * 11) * .0022 * rough, roll = -v.lean + Math.sin(t * 2.1 + v.seed * 50) * .0065 * rough - (v.c === 'moto' || v.c === 'bike' ? 0 : v.v * v.v * (v.k || 0) * v.dir * -.0025); this.e.set(pitch, -v.th - v.yaw, roll); return m.compose(this.p, this.q.setFromEuler(this.e), this.one);
  }
  // write every vehicle into the draw lists: full models close by, melted ones further off, mere shapes in the distance and in the mirrors
  draw(me) {
    const all = this.M, S = this.S ??= [...Object.values(all), ...Object.values(this.W), this.blob], night = U.uNight.value; for (const b of S) { b.front.begin(); b.far?.begin(); b.mini?.begin(); b.back?.begin(); b.cast?.begin(); } const m = this.m, w = this.m2, A = [0, 0, 0, 0], B = [0, 0, 0, 0], C = [0, 0, 0, 0], no = [-1, -1, -1, -1], z = [0, 0, 0, 0], RY = this.ry ??= new T.Matrix4().makeRotationY(Math.PI), X = this.x ??= new T.Matrix4(), sp = [0, 0, 0, 0], bs = [0, 0, 0, 0]; const sorted = (this.so ??= []); sorted.length = 0; for (const v of this.list) if (v.far < 640 && (v.f > -v.len / 2 - 4 || v.far < 150)) sorted.push(v);
    if (this.still?.length) { const fx = Math.sin(me.hd), fz = -Math.cos(me.hd), ex = me.x + fx * 34, ez = me.z + fz * 34; for (const v of this.still) { const dx = v.x - me.x, dz = v.z - me.z; v.far = Math.hypot(dx, dz); v.f = dx * fx + dz * fz; v.key = Math.hypot(v.x - ex, v.z - ez); if (v.far < 260 && v.f > -30) sorted.push(v); } } sorted.sort(byKey); const few = this.few ??= [1e9, 1e9]; if (DEV.safe) { const q = this.fs ??= new Float32Array(400), n = Math.min(400, sorted.length); for (let i = 0; i < n; i++) q[i] = sorted[i].far; q.subarray(0, n).sort(); few[0] = n > 3 ? q[2] : 1e9; few[1] = n > 10 ? q[9] : 1e9; } // in a jam only the closest few in full. Parked beside the road 
    for (const v of sorted) {
      const front = v.f > -v.len / 2 - 4, back = v.f < v.len / 2 + 3 && v.far < 150; const M = all[v.kind]; if (!M || v.hide) continue;
      this.matrix(v, m); const bl = (this.t * 1.5 + v.seed) % 1 < .55 ? 1 : 0; A[0] = v.A[0]; A[1] = v.A[1]; A[2] = v.A[2]; A[3] = v.v * Math.cos(v.th - me.hd); B[0] = v.B[0]; B[1] = v.B[1]; B[2] = v.B[2]; B[3] = v.seed; C[0] = v.parked || v.mute ? 0 : v.c === 'moto' ? Math.max(.55, night) : night > .25 || U.uWet.value > .4 ? 1 : 0; C[1] = v.brake; C[2] = (v.sig < 0 || v.hz ? 1 : 0) * bl; C[3] = (v.sig > 0 || v.hz ? 1 : 0) * bl;
      const e = m.elements, near = v.parked ? .55 : 1, lod = v.far > M.lod[1] * this.fine * (near + 1) / 2 || v.far > few[1] ? 2 : v.far > M.lod[0] * this.fine * near || v.far > few[0] ? 1 : 0; if (v.wreck) { const b = v.wreck; b.begin(); b.push(e, A, B, C, v.D); b.mark(); b.end(); } else if (front) (lod > 1 ? M.mini : lod ? M.far : M.front).push(e, A, B, C, v.D); if (back) M.back.push(e, A, B, C, v.D); if (v.key < 64 && !v.wreck) M.cast?.push(e, A);
      if (front && lod < 2) { sp[0] = v.rim[0]; sp[1] = v.rim[1]; sp[2] = v.rim[2]; sp[3] = A[3]; for (const k of M.wheels) for (let sg = k.kind === 'm' ? 1 : -1; sg < 2; sg += 2) { w.makeTranslation(k.x * sg, k.r, k.z); if (sg < 0 && k.kind !== 'm') w.multiply(RY); X.makeRotationX((sg < 0 && k.kind !== 'm' ? 1 : -1) * v.spin / k.r); w.multiply(X).scale(this.sc.set(k.r, k.r, k.r)).premultiply(m); const q = this.W[k.kind]; (v.far > 15 * this.fine ? q.far : q.front).push(w.elements, sp, z, z, no); } }
      if (v.far < 260) { const bw = v.wid + .5, bl2 = v.len + .5; w.makeTranslation(0, .035, 0).scale(this.sc.set(bw, 1, bl2)).premultiply(m); bs[0] = bw / 2; bs[1] = bl2 / 2; bs[2] = v.c === 'moto' ? .42 : .75; bs[3] = v.c === 'moto' ? .42 : .66; if (front) this.blob.front.push(w.elements, bs); if (back) this.blob.back.push(w.elements, bs); }
    }
    for (const b of S) { b.front.end(); b.far?.end(); b.mini?.end(); b.back?.end(); if (b.cast) { b.cast.mark(); b.cast.end(); } }
  }
}
