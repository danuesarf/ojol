// Everybody else in a green jacket. A room always has a good thirty riders: whoever is really there, and for the empty places riders whose whole day follows from
// the clock, so that everybody meets the same ones at the same corner. Close by they ride in the traffic like anyone else.
import { DEV } from './device.js';
import { T, L_WORLD, clamp, damp, smooth } from './gfx.js';
import { Batch, Loose } from './kit.js';
import { dice, clock, CROWD } from './clock.js';
import { KINDS } from './traffic.js';
import { COAT } from './own.js';
import { dueOf } from './run.js';

const JEANS = [.012, .024, .055], HIJAU = [.022, .19, .055], SLOT = 214, CHAIN = 14, STAND = 13, LIFE = 2700, lin = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => x ** 2.2);
export const NAMES = ['Asep', 'Ujang77', 'Bang Jago', 'dimas', 'Mas Bro', 'Cecep', 'kopi pahit', 'Yanto RX', 'Budi', 'RIZKY', 'Joko', 'si Ucok', 'Wawan', 'adit_bsd', 'Pak De', 'Topan', 'Heri', 'bangfajar', 'Dadang', 'Slamet', 'Kang Oman', 'gaspol', 'Rudi', 'Iwan', 'mamat', 'Eko', 'Bayu', 'jajang', 'Agus', 'Tono', 'NgabEko', 'Rizal', 'ojol sejati', 'Dedi', 'putra', 'Kocak', 'Sule', 'arif', 'Bejo', 'Ipul', 'Mang Encep', 'reza', 'Uda Ade', 'Bang Toyib', 'fikri', 'Kliwon', 'Doni', 'teh botol', 'Gilang', 'Akang', 'Pakde Yon', 'Nanang', 'sipaling', 'Hendra', 'Ableh', 'Yusuf', 'Cak Imin', 'bocah BSD', 'Umar', 'Lutfi', 'Jepri', 'Komeng', 'anak kos', 'Sardi'];
// what the traffic calls the bikes one can own
export const KIND = { bebek: 'bebekBaru', matic: 'maticKecil', retro: 'maticRetro', maxi: 'maxi', trail: 'trail', sport: 'sport', listrik: 'maticSport' }, RIDES = Object.keys(KIND);
const JOB = Object.keys(COAT), BACK = [[2, 1, -1], [-1, 2], [1, -1], [1], [0, 5, -1], [2, 1], [-1, 2], [0, -1]]; // what one answers to what

export class Mates {
  constructor(game, orders, A) {
    this.g = game; this.tr = game.traffic; this.orders = orders; this.F = orders.feed; this.P = orders.P; this.room = CROWD - 1; this.chains = new Map(); this.B = Array.from({ length: CROWD }, (_, i) => ({ i, id: 'b' + i, k: -1, n: '' })); this.H = new Map(); this.tt = 9; this.tags = new Tags(game.g); this.near = []; this.due = []; this.net = null; this.hear = null; void A; this.Z = [['AEON Mall', /^(AEON Mall|ICE BSD|The Breeze|QBig|Prasetiya Mulya|Icon Centro|Sky House|Green Office Park|Digital Hub|EduCenter)$/], ['Summarecon Mall Serpong', /^(Summarecon Mall Serpong|Kampus UMN|Atria Hotel|Bethsaida|Pasar Sinpasa|Serpong M-Town|Carstensz)$/], ['Living World', /^(Living World|Mall @ Alam Sutera|Binus Alam Sutera|Pasar 8|Alfa Tower|WTC Matahari)$/]].map(([n, hub]) => { const c = this.P.find(p => p.n === n) || this.P[0]; return { H: this.P.map((p, i) => hub.test(p.n) ? i : -1).filter(i => i >= 0), W: this.P.map(p => Math.max(1, Math.round(7 * Math.exp(-Math.hypot(p.x - c.x, p.z - c.z) / 800)))) }; }); // where they hang about: half of them in BSD, the others round Summarecon and in Alam Sutera
  }
  // everybody but him: real ones first, then as many of the others as there are empty places
  *all() { for (const h of this.H.values()) if (h.on) yield h; for (const b of this.B) if (b.i < this.room) yield b; }

  // ---- a day in the life of number i. Nothing is remembered, everything follows from the clock
  name(i, t) { const d = Math.floor(t / 86400 + 7 / 24); return NAMES[(i * 27 + 11 * d) % NAMES.length]; }
  // how far his own loan has come: instalments paid, and on what he rides
  stage(i, t) { const T_ = t + dice(i, 81) * LIFE, k = Math.floor(T_ / LIFE), u = T_ - k * LIFE, a = 1 + Math.floor(dice(i, k, 82) ** 1.5 * 13), da = Math.min(LIFE - 60, 200 + a * 178); return u < da ? { run: k * 2, n: Math.min(a, Math.floor(u / 184)), last: a } : { run: k * 2 + 1, n: Math.floor((u - da) / 184), last: 99 }; }
  bike(i, s) { const u = dice(i, s.run, 83); return s.n < 3 ? 'bebek' : s.n < 6 ? u < .55 ? 'matic' : 'retro' : s.n < 9 ? u < .6 ? 'maxi' : 'trail' : u < .55 ? 'sport' : 'listrik'; }
  chain(i, q) { const key = i * 1e7 + q % 1e7; let c = this.chains.get(key); if (c) return c; if (this.chains.size > 200) this.chains.clear(); const { H, W } = this.Z[[0, 1, 0, 2, 0, 1][i % 6]]; c = [H[Math.floor(dice(i, q, 72) * H.length)]]; for (let j = 1; j <= CHAIN; j++) { const D = this.F.row(c[j - 1]), L = [], u = dice(i * 131 + j, q, 73); if (dice(i * 131 + j, q, 75) < .34) for (const m of H) if (D[m] > 300 && D[m] < 1950) L.push(m, m); /* back to where the others hang about, or wherever there is work, mostly in the middle of town */ if (!L.length) for (let m = 0; m < D.length; m++) if (D[m] > 380 && D[m] < 1700) for (let w = W[m]; w > 0; w--) L.push(m); c.push(L.length ? L[Math.floor(u * L.length)] : (c[j - 1] + 1) % this.P.length); } this.chains.set(key, c); return c; }
  // which ride he is on now, and how far along
  leg(b, t) {
    const T_ = t + dice(b.i, 71) * SLOT, k = Math.floor(T_ / SLOT); b.u = T_ - k * SLOT; if (b.k === k) return; b.k = k; const q = Math.floor(k / CHAIN), c = this.chain(b.i, q), j = k - q * CHAIN; b.a = c[j]; b.b = c[j + 1]; b.sol = this.F.sol[b.b]; b.path = null; b.pace = 7.6 + 2.8 * dice(b.i, k, 74); b.full = (k & 1) === 1; b.n = this.name(b.i, t); const s = this.stage(b.i, t), o = b.st; if (o && b.i < this.room && o.run !== s.run && !(o.run & 1) && b.x !== undefined) this.hear?.('kabar', b, { n: b.n, c: o.last, b: b.ride, w: dice(b.i, o.run, 87) < .72 ? 'leasing' : 'rs', x: b.x, z: b.z }); else if (o && o.run === s.run && o.n < 12 && s.n >= 12 && !(s.run & 1)) this.hear?.('kabar', b, { n: b.n, c: 12, b: b.ride, w: '', x: b.x, z: b.z }); b.st = s; b.ride = this.bike(b.i, s); b.job = JOB[Math.floor(dice(b.i, s.run, 84) ** 2.2 * JOB.length)]; if (b.car) { b.car.next = b.car.line.arc ? b.car.next : null; b.car.pull = undefined; b.there = 0; if (b.car.stay > 0 && b.car.stay < 1e6) b.car.stay = .1; this.dress(b); }
  }
  // where he ought to be: on which line, how far along it
  spot(b) { if (!b.path) { const p = b.path = [], f = this.P[b.a]; let L = 0; this.F.g.walk(f.line, f.s, b.sol, (l, s0, s1, w, m) => { p.push({ l, s0, s1, at: L }); L += s1 - s0 + (m || 0); }); b.len = L; } const m = clamp((b.u - STAND) * b.pace, 0, b.len), p = b.path; let i = p.length - 1; while (i > 0 && p[i].at > m) i--; b.l = p[i].l; b.s = Math.min(p[i].s1, p[i].s0 + m - p[i].at); const off = 10.5 + (b.i % 7) * 2.4; if (!i) b.s = Math.max(b.s, p[0].s0 + off); if (i === p.length - 1 && m > b.len - 1) b.s = p[i].s1 + off; /* they wait in a row, just past the place where people get on */ b.still = b.u < STAND ? STAND - b.u : m >= b.len - 1 ? SLOT - b.u : 0; }

  // where number i lost his last bike, or himself, and when
  fell(i, t) { const f = dice(i, 81) * LIFE; let k = Math.floor((t + f) / LIFE); for (let n = 0; n < 2; n++, k--) { const a = 1 + Math.floor(dice(i, k, 82) ** 1.5 * 13), end = k * LIFE - f + Math.min(LIFE - 60, 200 + a * 178); if (end > t || a > 12) continue; const b = { i, k: -1 }; const st = this.hear; this.hear = null; this.leg(b, end - 3); this.hear = st; this.spot(b); const o = b.l.at(b.s, {}); return { n: b.n, c: a, b: b.ride, w: dice(i, k * 2, 87) < .72 ? 'leasing' : 'rs', x: o.x, z: o.z, t: end, s: i * 4096 + k % 4096, k: `b${i}.${k}` }; } return null; }

  // ---- the board. what: 'kini' who is out there, 'hari' the best of today, 'semua' of all time. me: his own line
  earned(i, k, a) { let q = 0; for (let j = 0; j < a; j++) q += dueOf(j); return Math.round(q * (1.05 + .35 * dice(i, k, 86)) / 500) * 500 + 3000 * a; }
  rows(what, me) {
    const t = clock.now(), L = []; if (what === 'kini') { for (const m of this.all()) { if (m.st) L.push({ n: m.n || this.name(m.i, t), c: m.st.n, o: m.om ?? this.earned(m.i, m.st.run, m.st.n) }); } }
    else if (what === 'hari') { const d0 = (Math.floor(t / 86400 + 7 / 24) - 7 / 24) * 86400; for (let i = 0; i < CROWD; i++) { const f = dice(i, 81) * LIFE, k1 = Math.floor((t + f) / LIFE); let b = null; for (let k = Math.ceil((d0 + f) / LIFE); k < k1; k++) if (dice(i, k, 85) < .13) { const a = 1 + Math.floor(dice(i, k, 82) ** 1.5 * 13); if (!b || a > b.c) b = { n: this.name(i, t), c: a, o: this.earned(i, k, a) }; } if (b) L.push(b); } }
    else for (let i = 0; i < 24; i++) { const a = 5 + Math.floor(dice(i, 91) ** 1.7 * 11); L.push({ n: NAMES[(i * 13 + 5) % NAMES.length], c: a, o: this.earned(i, 7, a) }); }
    for (const e of this.extra?.[what] || []) L.push(e); if (me) L.push({ ...me, me: 1 }); L.sort((a, b) => b.c - a.c || b.o - a.o); L.forEach((e, i) => { e.i = i + 1; }); const at = L.findIndex(e => e.me); return at > 29 ? [...L.slice(0, 28), L[at]] : L.slice(0, 30);
  }

  // ---- on foot. The bike stands there without him, and he walks about beside it in his green jacket and with his helmet on
  kakikan(b, x, y, z, th, v, dt) {
    const P = this.g.folk; if (!P) return; let a = b.jk; if (!a || !P.list.includes(a)) { a = b.jk = P.make('pria', { mode: 'work', x, y, z, th, g: 0, sc: 1 }); a.k = 'bonceng'; } a.A = lin(COAT[b.job] ?? COAT.baru); a.B = JEANS; a.C = b.job === 'baru' || !b.job ? HIJAU : lin(COAT[b.job]); a.x = x; a.z = z; a.y = damp(a.y, y, 12, dt); a.th += (th - a.th - Math.PI * 2 * Math.round((th - a.th) / (Math.PI * 2))) * (1 - Math.exp(-10 * dt)); a.v = v; const g = v > 2.6 ? 2 : v > .25 ? 1 : a.lihat ? 9 : 0; if (g !== a.g) a.g = g; a.ph += (g === 2 ? v * 1.05 * 1.45 : g === 1 ? v * 2.6 : 1.2) * dt; return a;
  }
  lepaskan(b) { if (!b.jk) return; this.g.folk?.drop(b.jk); b.jk = null; }
  // the ones who follow the clock get off as well where they wait: over to the footpath, a look at the phone, and back in good time. n: seconds he still has
  mondar(b, dt) { let n = 0;
    const v = b.car, on = v && v.stay > 0 && v.v < .1 && !v.loose && !v.line.arc; if (!on || !(v.far < 140)) { if (b.off) { b.off = 0; this.lepaskan(b); if (v) this.dress(b); } return; } n = v.stay; const from = 34 + 46 * dice(b.i, b.k, 95), go = dice(b.i, b.k, 96) < .62; if (!go || n > from || n < 2.2) { if (b.off) { b.off = 0; v.lean = 0; this.lepaskan(b); this.dress(b); } return; }
    if (!b.off) { b.off = 1; v.who = ''; } v.lean = -.15; const l = v.line, hw = l._look.hw, s1 = v.s + (dice(b.i, b.k, 97) - .5) * 7, d1 = -hw - 1.8 - 1.0 * dice(b.i, b.k, 98), d0 = v.d - .62, m = Math.hypot(s1 - v.s, d1 - d0), T1 = m / 1.25, u = n > from - T1 ? (from - n) / T1 : n < 2.4 + T1 ? (n - 2.4) / T1 : 1, q = l.at(v.s + (s1 - v.s) * u, this.o_ ??= {}), d = d0 + (d1 - d0) * u, x = q.x + Math.cos(q.th) * d, z = q.z + Math.sin(q.th) * d, w = u < 1 ? 1.25 : 0, back = n < 2.4 + T1, dir = Math.atan2(d1 - d0, s1 - v.s) + (back ? Math.PI : 0); const a = this.kakikan(b, x, d < -hw - .1 ? .13 : -.02, z, w ? q.th + dir : q.th + 1.4 + .8 * dice(b.i, b.k, 99), w, dt); if (a) a.lihat = 1;
  }

  // ---- in the traffic
  // looks: his bike, his jacket, and on odd rides somebody or something on the back
  dress(b) {
    const v = b.car; if (!v) return; const M = this.tr.M[v.kind], coat = lin(COAT[b.job] ?? COAT.baru); this.tr.man(v, M.pose === 'duduk' || M.pose === 'maxi' ? { orang: 'ojolBerdua', barang: 'ojolBox' }[b.S ? b.back : b.full ? b.i & 1 ? 'barang' : 'orang' : ''] || 'ojol' : M.pose === 'bebek' ? 'ojol' : v.who); if (!this.tr.who[v.who]) v.who = 'ojol'; v.A = coat; if (!/Berdua/.test(v.who)) v.H = lin(b.job === 'baru' ? 0x1c8a3c : COAT[b.job]); if (b.off) v.who = '';
  }
  enter(b) {
    const Tf = this.tr, l = b.l, kind = KIND[b.ride], on = Tf.on.get(l) || []; if (l.edge.tun || b.s < l.a + 8 || b.s > l.b - 10) return false; const kerb = b.still > 3, v = Tf.add(l, b.s, { kind, ...(kerb ? { d: -l._look.hw + .55, v: 0 } : {}) }); if (on.some(u => u !== v && Math.abs(u.s - v.s) < (u.len + v.len) / 2 + 1.2 && Math.abs(u.d - v.d) < (u.wid + v.wid) / 2 + .35)) { Tf.list.pop(); return false; }
    v.mate = b; b.car = v; b.there = 0; v.v0 = clamp(b.pace * 1.35, 9, KINDS[kind].v[1]); if (kerb) { v.stay = b.still; v.v = 0; v.mute = 1; b.there = 1; } this.dress(b); return true;
  }
  // what comes next on his way, in the terms of the traffic: a turn, a way round, or the kerb where he is wanted
  plan(v) {
    const b = v.mate, l = v.line, W = this.g.city; if (b.there) return null; const q = this.F.g.best(l, v.s + 2, b.sol); if (q.here) { v.pull = q.gs + 10.5 + (b.i % 7) * 2.4; b.there = 1; return null; } if (q.u) return { arc: W.arc(l, l.back, q.u), at: q.u.at, u: q.u }; if (q.sd) return { arc: W.arc(l, q.sd.into, q.sd), at: q.sd.at, turn: q.sd.turn, sd: 1 }; if (q.x) { const e = W.exits(l)?.find(e => e.line === q.x && (e.at ?? e.line.a) === q.to); return e ? { arc: W.arc(l, e.line, e.at !== undefined ? { at: e.at } : undefined), at: l.b, turn: e.turn } : null; } return null;
  }
  // at the kerb: as long as his next ride is not due
  rest(v) { v.mute = 1; return Math.max(4, SLOT - (v.mate.u || 0)); }

  // he sounds his horn, or calls something out: whoever is near may answer. q: what he called (SAPA in wire.js)
  horn() { this.net?.horn(); this.answer(-1); }
  greet(q) { this.net?.greet(q); this.answer(q); }
  answer(q) { const t = clock.now(); let n = 0; for (const m of this.near) { if (m.d > 46 || n > 1) break; if (m.S || !m.car || m.hush > t || Math.random() > (q < 0 ? .3 : n ? .25 : .8)) continue; m.hush = t + 6 + Math.random() * 9; n++; this.due.push({ t: t + .6 + Math.random() * 1.2 + n * .5, m, q: q < 0 ? Math.random() < .75 ? -1 : 0 : BACK[q][Math.floor(Math.random() * BACK[q].length)] }); } }

  step(dt, R) {
    if (this.due.length) { const t = clock.now(); for (let i = this.due.length - 1; i >= 0; i--) { const d = this.due[i]; if (d.t > t) continue; this.due.splice(i, 1); if (!d.m.car) continue; if (d.q < 0) this.tr.events.push({ type: 'honk', v: d.m.car, k: 1, me: 0 }); else this.hear?.('sapa', d.m, d.q); } }
    for (const b of this.B) if (b.i < this.room && (b.off || b.car && b.car.stay > 0)) this.mondar(b, dt);
    this.tt += dt; if (this.tt < .24) return; this.tt = 0; const t = clock.now(), Tf = this.tr, fx = Math.sin(R.hd), fz = -Math.cos(R.hd), cx = R.x + fx * 100, cz = R.z + fz * 100, menu = this.g.mode === 'menu', near = this.near; near.length = 0; const live = this.live ??= new Set(); live.clear(); for (const v of Tf.list) if (v.mate) live.add(v);
    for (const b of this.B) {
      if (b.i >= this.room) { if (b.car) { if (live.has(b.car)) { b.car.mate = null; Tf.clothe(b.car); } b.car = null; } continue; } this.leg(b, t); if (b.car && !live.has(b.car)) b.car = null;
      if (b.car) { const v = b.car; b.x = v.x; b.z = v.z; b.th = v.th; b.v = v.v; } else {
        this.spot(b); const o = b.l.at(b.s, this.q ??= {}), h = b.l.edge.hw; b.x = o.x - Math.cos(o.th) * h * .5; b.z = o.z - Math.sin(o.th) * h * .5; b.th = o.th; b.v = b.still ? 0 : b.pace; const d = Math.hypot(b.x - R.x, b.z - R.z), f = (b.x - R.x) * fx + (b.z - R.z) * fz; if (Math.hypot(b.x - cx, b.z - cz) < 205 && (d > 88 || f < -25 && d > 40 || this.first) && !Tf.co?.has(b.i) && (!Tf.co || this.first || Tf.co.may(b.x, b.z))) this.enter(b);
      }
    } this.net?.see(R, cx, cz, fx, fz, menu, this.first); this.first = 0;
    for (const m of this.all()) { m.d = Math.hypot(m.x - R.x, m.z - R.z); if (m.d < 1600) near.push(m); } near.sort((a, b) => a.d - b.d); if (menu) this.tags.none();
  }
  reset() { for (const b of this.B) { b.car = null; b.off = 0; b.jk = null; } for (const h of this.H.values()) { h.car = null; h.jk = null; h.di = null; } this.first = 1; this.tt = 9; }
  // those he can wave to
  close(r = 70) { let n = 0; for (const m of this.near) if (m.d < r) n++; return n; }
  draw(R, dt, game) { if (game.mode === 'menu') { this.tags.none(); return; } this.tags.draw(this.near, dt, game); }
}

// ---- names over their heads: one sheet of lettering, one draw call
const COLS = 4, ROWS = 16, TW = 256, TH = 40;
class Tags {
  constructor(gfx) {
    this.g = gfx; const c = this.c = document.createElement('canvas'); c.width = COLS * TW; c.height = ROWS * TH; this.x = c.getContext('2d', { willReadFrequently: true }); const t = this.tex = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; this.cell = new Map(); this.free = Array.from({ length: COLS * ROWS }, (_, i) => i);
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); q.setAttribute('aE', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)); q.setIndex([0, 1, 3, 0, 3, 2]); this.uA = { value: 1 };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { map: { value: t }, uA: this.uA, uL: { value: 1 } }, vertexShader: `attribute vec2 aE; attribute vec4 iA,iB; varying vec2 vU; varying float vA; uniform float uA; void main(){ vU=(vec2(aE.x,-aE.y)*.5+.5+iB.xy)/vec2(${COLS}.,${ROWS}.); vA=iB.z; vec4 p=projectionMatrix*viewMatrix*vec4(iA.xyz,1.); p.xy+=aE*iA.w*vec2(${(TW / TH).toFixed(3)}/uA,1.)*p.w; gl_Position=p; }`, fragmentShader: 'uniform sampler2D map; uniform float uL; varying vec2 vU; varying float vA; void main(){ vec4 c=texture2D(map,vU); float a=c.a*vA; if(a<.004) discard; gl_FragColor=vec4(c.rgb*uL*a,a); }' }); this.uL = m.uniforms.uL;
    this.b = DEV.safe ? new Loose(gfx, q, m, L_WORLD, ['iA', 'iB'], 16, null, 0) : new Batch(gfx, q, m, L_WORLD, ['iA', 'iB'], 16); this.b.mesh.renderOrder = 74; this.I = new T.Matrix4().elements; this.wide = []; this.box = []; this.v = new T.Vector3();
  }
  // a name gets a place on the sheet the first time it is needed
  at(n) { let i = this.cell.get(n); if (i !== undefined) return i; if (!this.free.length) { this.cell.clear(); this.free = Array.from({ length: COLS * ROWS }, (_, i) => i); } i = this.free.shift(); this.cell.set(n, i); const g = this.x, x = i % COLS * TW, y = Math.floor(i / COLS) * TH; g.clearRect(x, y, TW, TH); g.font = '800 27px Overpass,Arial,sans-serif'; const w = Math.min(TW - 12, Math.ceil(g.measureText(n).width) + 22); this.wide[i] = w / TW; g.fillStyle = 'rgba(12,16,18,.62)'; g.beginPath(); g.roundRect ? g.roundRect(x + (TW - w) / 2, y + 2, w, TH - 4, 10) : g.rect(x + (TW - w) / 2, y + 2, w, TH - 4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + TW / 2, y + TH / 2 + 3, TW - 26); this.g.patch(this.tex, x, y, TW, TH); return i; }
  none() { this.b.begin(); this.b.end(); }
  draw(near, dt, game) {
    const now = clock.now(), O = game.city.origin, R = game.rider, a = this.qa ??= [0, 0, 0, 0], b = this.qb ??= [0, 0, 0, 0], B = this.b, fx = Math.sin(R.hd), fz = -Math.cos(R.hd); this.uA.value = game.g.cam.aspect; this.uL.value = game.g.post?.uExpo ? 1 / Math.max(.05, game.g.post.uExpo.value) : 1; B.begin(); let n = 0, n_ = 0; const X = this.box;
    for (const m of near) { if (m.d > 95 || n >= 14) break; const c = m.car, v = c && m.jk || c; if (!v || v.hide || v.loose) continue; const f = (v.x - R.x) * fx + (v.z - R.z) * fz, d = Math.hypot(v.x - R.x, v.z - R.z), k0 = smooth(78, 58, d) * smooth(1.2, 3.4, f); if (k0 < .02) { m.tg = 0; continue; } if (m.say && m.say.u < now) m.say = null; const i = this.at(m.say ? m.say.t : m.n); a[0] = v.x - O.x; a[1] = v.y - O.y + (v.who === 'sport' ? 1.62 : 1.86) + .1 + d * .004; a[2] = v.z - O.z; a[3] = .0125 * smooth(90, 8, d) + .0065;
      const p = this.v.set(a[0], a[1], a[2]).project(game.g.cam), hx = a[3] * TW / TH / this.uA.value * this.wide[i], hy = a[3]; let free = 1; for (let j = 0; j < n_; j++) { const q = X[j]; if (Math.abs(q[0] - p.x) < (q[2] + hx) * .96 && Math.abs(q[1] - p.y) < (q[3] + hy) * .9) { free = 0; break; } } if (free) { const q = X[n_] ??= [0, 0, 0, 0]; q[0] = p.x; q[1] = p.y; q[2] = hx; q[3] = hy; n_++; } m.tg = damp(m.tg || 0, free, free ? 5 : 9, dt); const k = k0 * m.tg; if (k < .02) continue; /* one name in front of another: only the nearer one is shown */
      b[0] = i % COLS; b[1] = Math.floor(i / COLS); b[2] = k; if (DEV.safe) B.push(0, a, b); else B.push(this.I, a, b); n++; } B.end();
  }
}

