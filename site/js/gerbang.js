// Gates that open for those who have business behind them. At a cluster the guard steps out, takes the identity card and hangs a visitor's tag on the bars; on the way
// out it goes the other way round. Along the shops a machine gives out a ticket and a booth takes two thousand for it. Whoever rides into a boom finds out it is real.
import { T, V3, clamp, damp, lerp, smooth } from './gfx.js';
import { foot } from './roam.js';
import { wrap } from './net.js';

const NOSE = 1.06, TAIL = .95, SEE = 170, WHITE = [1, 1, 1, 0], CREAM = [1, 1, 1, .4], ON = [1, 0, 0, 0], NO = [-1, -1, -1, -1], HP = Math.PI / 2;
const lin = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => x ** 2.2), COKLAT = [lin(0xb39a6c), lin(0x3b2b1e), lin(0x3b2b1e)], PUTIH = [lin(0xe6e6e0), lin(0x1b2338), lin(0x1b2338)];
const jam = h => h < 10.5 && h > 3.5 ? 0 : h < 15 && h > 3 ? 1 : h < 18.6 && h > 3 ? 2 : 3, HAI = ['Pagi', 'Siang', 'Sore', 'Malam'];
// what is said at a gate: which recording, and the words
const KATA = { masuk: [0, 1, 2, 3].map(i => ['g' + i, `${HAI[i]}, Bang. KTP-nya dulu, ya.`]), ya: [['g4', 'Silakan. Pelan-pelan, banyak anak kecil.'], ['g5', 'Kartu tamunya jangan hilang, ya.']], balik: [['g6', 'Ini KTP-nya. Makasih, Bang.']], tolak: [['g7', 'Nggak ada order ke sini, Bang? Putar balik, ya.']], woi: [['g8', 'Woi! KTP-nya mana?!']], denda: [['g9', 'Lho, kapan masuknya? Denda sepuluh ribu, Bang.']], kenal: [['g10', 'Eh, Abang! Langsung masuk aja!'], ['g11', 'Bang! Kopinya nanti saya yang bayar!']], dadah: [['g12', 'Mampir lagi, Bang!']], karcis: [['k1', 'Silakan ambil karcis Anda.']], bayar: [['k2', 'Dua ribu, Bang.']], gratis: [['k3', 'Nggak ada receh? Ya udah, sana.']], salah: [['k4', 'Itu pintu keluar, Bang! Masuknya di sana!']] };

export class Gerbang {
  constructor(game, city, people, orders) {
    this.g = game; this.c = city; this.P = people; this.orders = orders; this.o = {}; this.m = new T.Matrix4(); this.m2 = new T.Matrix4(); this.k3 = V3(); this.acc = 9; this.near = 1e9; this.D = []; this.cones = []; this.hand = null;
    for (const g of city.gerbang) {
      const e = g.e, A = e.hw + .34, add = (kind, dir, s, arms) => { const o = e.fwd.at(s, {}), flag = { stop: true }, d = { g, e, kind, dir, s, len: arms.length > 1 ? A + .14 : A - .12, x: o.x, z: o.z, th: o.th, arms, a: 0, v: 0, open: 0, hold: 0, flag, wait: 0, t: 0, st: '', side: 0, hey: 0 }; const l = dir > 0 ? e.fwd : e.rev, at = dir > 0 ? s : e.fwd.len - s, h = { halt: flag, line: l, s: at - .45, s0: at, s1: at }; l.haz.push(h); l.haz.sort((p, q) => p.s0 - q.s0); this.D.push(d); return d; };
      if (g.jenis === 'ktp') { add('masuk', 1, g.s, [-A]); add('keluar', -1, g.s, [A]); for (const v of [3.2, 5.6, 8]) { const o = e.fwd.at(g.s - v, {}); this.cones.push({ x: o.x, z: o.z, x0: o.x, z0: o.z, y: -.03, r: v, tilt: 0, ax: 0, vx: 0, vz: 0 }); } }
      else { add('karcis', 1, g.s, [-A, A]); add('bayar', 1, g.s2, [-A, A]); }
    }
  }
  reset(R) { this.R = R; for (const d of this.D) { d.a = 0; d.open = d.hold = d.wait = d.t = 0; d.st = ''; d.side = 0; d.flag.stop = true; if (d.man) { this.P.drop(d.man); d.man = null; } } for (const c of this.cones) { c.x = c.x0; c.z = c.z0; c.tilt = c.vx = c.vz = 0; } R.tamu = R.karcis = null; this.hand = null; const K = this.g.ck?.kartu; if (K) { K.k = 0; K.what = null; K.tamu = false; } this.g.glance = null; this.acc = 9; }
  // where the order in hand wants him to go. A cluster only lets in who has something to do there
  due(d) { const o = this.orders, G = o.goal(); return !!G && G.k === d.g.k; }
  talk(d, k, i) { const L = KATA[k], q = L[(i ?? Math.floor(Math.random() * L.length)) % L.length], R = this.g.rider, m = d.man || d, dx = m.x - R.x, dz = m.z - R.z, sn = Math.sin(R.hd), cs = Math.cos(R.hd); this.g.ev.push({ type: 'ucap', id: q[0], t: q[1], who: d.kind === 'karcis' ? '' : d.kind === 'bayar' ? 'Petugas parkir' : 'Satpam', f: dx * sn - dz * cs, g: dx * cs + dz * sn }); }
  // the guard, where he stands when nobody comes: beside the boom, on his island
  home(d) { const e = d.e, inn = d.kind === 'masuk', q = e.fwd.at(inn ? d.s - 1.15 : d.s + 1.35, this.o), k = inn ? -e.hw - .72 : e.hw + .72; return { x: q.x + Math.cos(q.th) * k, z: q.z + Math.sin(q.th) * k, th: inn ? q.th + Math.PI : q.th }; }
  spawn(d) { if (d.kind === 'bayar') { const q = d.e.fwd.at(d.s - .75, this.o), k = -d.e.hw - 1.26; d.man = this.P.make('pria', { mode: 'work', x: q.x + Math.cos(q.th) * k, z: q.z + Math.sin(q.th) * k, y: .18, th: q.th + HP, th0: q.th + HP, g: 0, A: lin(0xf07a14), B: lin(0x24262b), sc: .98 }); return; } const h = this.home(d), [A, B, C] = /nav|ult|sim|ete/.test(d.g.k) ? PUTIH : COKLAT; d.man = this.P.make('satpam', { mode: 'work', x: h.x, z: h.z, y: .12, th: h.th, g: 0, A, B, C, sc: d.kind === 'masuk' ? 1.02 : .99 }); }
  // walks a to x,z, then turns to th. Gives back the metres still to go
  go(d, x, z, th, dt, v = 1.75) { const a = d.man, dx = x - a.x, dz = z - a.z, m = Math.hypot(dx, dz), e = d.e; if (m > .06) { const k = Math.min(m, v * dt), to = Math.atan2(dx, -dz); a.x += dx / m * k; a.z += dz / m * k; a.th += wrap((m > .5 ? to : th) - a.th) * Math.min(1, 9 * dt); a.g = m > .12 ? 1 : 0; a.v = a.g ? v : 0; a.ph += v * 2.6 * dt - (a.g ? 1.2 * dt : 0); } else { a.v = 0; if (a.g === 1) a.g = 0; a.th += wrap(th - a.th) * Math.min(1, 8 * dt); } e.fwd.at(d.s, this.o); foot(e.fwd, a.x, a.z, d.s, this.o); a.y = lerp(-.02, .12, clamp((Math.abs(this.o.d) - e.hw + .05) / .2, 0, 1)); return m; }

  step(dt, R, game) {
    const menu = game.mode === 'menu', S = this.orders.S, K = game.ck.kartu, Tf = game.traffic; let best = 1e9, look = 0; this.hand = null;
    for (const d of this.D) {
      const far = Math.hypot(d.x - R.x, d.z - R.z); d.far = far; best = Math.min(best, far); if (far > SEE) { if (d.man) { this.P.drop(d.man); d.man = null; } continue; } if (d.kind !== 'karcis' && !d.man) this.spawn(d);
      // he, seen from this boom: u metres still to go to it the way it lets people through, r metres right of the middle, h how much he faces that way
      const e = d.e, q = foot(e.fwd, R.x, R.z, d.s + (d.u0 ?? 0), this.o, d.s - 60, d.s + 60), on = !menu && !R.crash && Math.abs(q.s - d.s) < 40 && Math.abs(q.d) < e.hw + .8, u = (d.s - q.s) * d.dir, r = q.d * d.dir, c = Math.cos(R.hd - q.th) * d.dir; d.u0 = clamp(q.s - d.s, -60, 60);
      // --- the boom itself
      const busy = this.under(d, Tf, on, u, r); if (d.open) { d.hold -= dt; if (d.hold < 0 && !busy) d.open = 0; } d.v = damp(d.v, clamp(((d.open ? 1.36 : 0) - d.a) * 5, -1.5, 2.3), 9, dt); d.a = clamp(d.a + d.v * dt, 0, 1.40); if (d.a === 0 && d.v < 0) d.v = 0; d.flag.stop = d.a < .85;
      if (d.kind === 'masuk') { if (on) { if (d.pu !== undefined && d.pu > 0 !== u > 0 && Math.abs(u) < 3) this.pass(d, u < 0, R, game); d.pu = u; } else d.pu = undefined; }
      if (on && d.a < .80 && !(R.ghost > 0)) this.wall(d, u, r, c, R, game); else d.side = Math.abs(u) > NOSE ? Math.sign(u) : d.side;
      this.others(d, dt, Tf); if (menu) { if (d.man) this.idle(d, dt); continue; }
      const mine = on && c > .35 && r < .9 && u > -1.6, ahead = mine && u > NOSE - .3;
      if (d.g.jenis === 'ktp') this.pos(d, dt, R, game, S, K, { on, mine, ahead, u, r, c, far }); else this.loket(d, dt, R, game, S, K, { on, mine, ahead, u, r, c });
      if (d.st === 'tukar') look = d.g.jenis === 'ktp' ? 1 : d.kind === 'karcis' ? 1.5 : 2.2; /* the machine and the booth stand further to the side than the guard */
    }
    this.near = best; // while something changes hands he looks at it
    const G = game.glance ??= { x: 0, y: 0 }, tall = game.g.cam.aspect < 1; G.x = look * (tall ? .27 : .18); G.y = look ? -.05 : 0; if (!this.hand && K.k > 0) { K.k = Math.max(0, K.k - dt * 3.2); if (K.k === 0) K.what = null; }
    for (const c of this.cones) this.cone(c, dt, R); this.hump(R, game);
  }
  // over a hump, first with one wheel, then with the other. At walking pace it lifts him a little, any faster and it kicks
  hump(R, game) {
    const l = R.line, e = l?.edge; if (!e?.priv || R.crash || game.mode === 'menu') { this.he = null; return; } if (this.he !== l) { this.he = l; for (const h of this.c.polisi) h.f = h.r = null; } const V = Math.abs(R.v), c = Math.cos(R.psi || 0);
    for (const h of this.c.polisi) { if (h.e !== e) continue; const at = l === e.fwd ? h.s : e.fwd.len - h.s; for (const [k, o] of [['f', .62], ['r', -.62]]) { const p = R.ls + o * c - at, was = h[k]; h[k] = p; if (was === null || Math.abs(p - was) > 2 || p > 0 === was > 0 || V < .15) continue; const q = clamp(V / 9, .30, 1.15) * (.15 + .85 * R.joltK); R.jv += q * (k === 'f' ? 1.35 : 1.0); game.ev.push({ type: 'jolt', k: q * clamp(V / 5, .3, .9) }); if (k === 'f' && V > 6.6 && R.joltK > .3) { R.wob = Math.max(R.wob, .9 * smooth(5.6, 12, V)); game.ev.push({ type: 'rough' }); if (!(this.pt > game.t)) { this.pt = game.t + 16; game.ev.push({ type: 'say', t: 'Polisi tidur! Di dalam komplek 20 aja, Bang.' }); } } } }
  }
  // anybody under the boom, or about to be?
  under(d, Tf, on, u, r) { if (on && u > -2.4 && u < 2.4 + Math.max(0, this.R?.v || 0) * .6 && (d.arms.length > 1 || r < 1)) return true; const l = d.dir > 0 ? d.e.fwd : d.e.rev, at = d.dir > 0 ? d.s : d.e.fwd.len - d.s; for (const v of Tf.on.get(l) || []) if (Math.abs(v.s - at) < v.len / 2 + 1.2) return true; return false; }
  // the others: the machine or the guard knows them, so a moment is enough
  others(d, dt, Tf) { const l = d.dir > 0 ? d.e.fwd : d.e.rev, at = d.dir > 0 ? d.s : d.e.fwd.len - d.s; let w = 0; for (const v of Tf.on.get(l) || []) { const m = at - v.s - v.len / 2; if (m > -.2 && m < 4.2 && v.v < .7) w = 1; } d.wait = w ? d.wait + dt : 0; if (d.wait > .9) { this.up(d, 2.4); d.wait = 0; if (d.man && d.st === '' && d.kind !== 'bayar') { d.man.g = 11; d.hey = 1.1; } } }
  up(d, t) { d.open = 1; d.hold = Math.max(d.hold, t); }
  // a closed boom: slowly against it is a nudge, fast is an accident
  wall(d, u, r, c, R, game) {
    const w = r * d.dir, over = d.arms.some(p => p < 0 ? w > p - .3 && w < p + d.len + .27 : w < p + .3 && w > p - d.len - .27); if (!over) { d.side = Math.sign(u) || 1; return; }
    if (!d.side) d.side = Math.sign(u) || 1; const reach = c * d.side > 0 ? NOSE : TAIL, pen = reach - u * d.side; if (pen <= 0) { d.side = Math.sign(u); return; } const v = R.v * c * d.side; // coming at it
    if (v > 6.8 * (R.soft || 1) && !game.autopilot) { this.up(d, 5); d.v = 3; R.tumble(null, Math.random() < .5 ? -1 : 1); game.ev.push({ type: 'crash', v: null, wall: 1, say: d.g.jenis === 'ktp' ? 'Nabrak palang pos satpam.' : 'Nabrak palang parkir.' }); return; }
    const k = Math.min(pen, .5), f = d.e.fwd.at(d.s, this.o), sg = -d.dir * d.side; R.x += Math.sin(f.th) * sg * k; R.z -= Math.cos(f.th) * sg * k; if (v > .1) { if (v > 1.2 && !(this.hitT > game.t)) { this.hitT = game.t + 1.4; R.wob = Math.max(R.wob, .5); R.shake = Math.max(R.shake, Math.min(1, v * .2)); d.v = .5; game.ev.push({ type: 'scrape', k: clamp(v * .12, .2, .6) }); if (c < 0 && !(this.salah > game.t)) { this.salah = game.t + 7; if (d.g.jenis !== 'ktp') this.talk(d, 'salah'); else game.ev.push({ type: 'say', t: 'Itu jalur keluar, Bang. Lewat kiri.' }); } } R.v = 0; } else if (R.v < 0) R.v = 0;
  }
  // past the gate. Slipped in behind somebody else without a word: the whistle, and it will be paid for on the way out
  pass(d, inn, R, game) { if (inn && R.tamu !== d.g.k && !this.orders.S.satpam) { R.nyelonong = d.g.k; this.talk(d, 'woi'); game.ev.push({ type: 'peluit' }); if (d.man) { d.man.g = 3; d.hey = 2.2; } } else if (!inn && R.tamu === d.g.k) { R.tamu = null; game.ck.kartu.tamu = false; game.ev.push({ type: 'say', t: 'Kartu tamu kebawa. KTP ditebus Rp10.000', cls: 'bad', ms: 2600 }); this.pay(10000); } else if (!inn) R.nyelonong = null; }
  pay(n) { const d = this.orders.d, k = Math.min(n, Math.max(0, d.money)); d.money -= k; d.today = Math.max(0, d.today - k); this.g.ev.push({ type: 'keluar', n: k }); return k; }

  // --- the guard's side of it
  idle(d, dt) { if (d.kind === 'bayar') return; if (d.hey > 0) { d.hey -= dt; if (d.hey <= 0) d.man.g = 0; return; } const h = this.home(d); this.go(d, h.x, h.z, h.th, dt); }
  pos(d, dt, R, game, S, K, q) {
    const a = d.man, inn = d.kind === 'masuk', { u, mine, ahead } = q;
    if (d.st === '' && ahead && u < 26 && S.satpam && !d.open) { this.up(d, 3.2); a.g = 11; d.hey = 2.6; if (!(d.sapa > game.t)) { d.sapa = game.t + 25; this.talk(d, inn ? 'kenal' : 'dadah'); } return; } // they know each other
    if (S.satpam && d.open && mine) { d.hold = Math.max(d.hold, .9); d.hey = Math.max(d.hey, .3); this.face(d, R, dt); return; }
    if (d.st === '') {
      if (ahead && u < 21 && !d.open) { const h = this.home(d); if (d.hey > 0) { d.hey -= dt; this.face(d, R, dt); } else { this.go(d, h.x, h.z, Math.atan2(R.x - a.x, -(R.z - a.z)), dt); if (a.g !== 1) a.g = u < 14 && R.v > .6 ? 10 : 0; } if (u < NOSE + 5.6 && Math.abs(R.v) < .5) { if (inn && !this.due(d) && R.tamu !== d.g.k) { if (!(d.no > game.t)) { d.no = game.t + 9; this.talk(d, 'tolak'); a.g = 5; d.hey = 2; } return; } d.st = 'tukar'; d.t = 0; d.k = 0; d.what = inn ? 'ktp' : R.tamu === d.g.k ? 'tamu' : 'duit'; this.talk(d, inn ? 'masuk' : d.what === 'duit' ? 'denda' : 'balik', inn ? jam(game.hour) : 0); game.ev.push({ type: 'tangan' }); if (d.what === 'tamu') K.tamu = false; K.what = d.what; } }
      else this.idle(d, dt); return;
    }
    if (d.st === 'tukar') {
      if (!mine || u > NOSE + 6.6) { d.st = ''; if (d.what === 'tamu' && d.k < 1) K.tamu = true; return; } this.hand = d; K.k = Math.min(1, K.k + dt * 2.9); const sn = Math.sin(R.hd), cs = Math.cos(R.hd), x = R.x - cs * .58 + sn * 1.15, z = R.z - sn * .58 - cs * 1.15, m = this.go(d, x, z, wrap(R.hd + Math.PI - .52), dt, 2.3); if (d.k === 0) { if (m < .5 && K.k > .85) d.k = 1; if (a.g !== 1) a.g = 10; if (d.k === 1) d.t = 0; return; }
      d.t += dt; a.g = 10; const slow = d.what === 'duit' ? .9 : 0; if (d.k === 1 && d.t > .16) { d.k = 2; K.what = null; game.ev.push({ type: 'kertas' }); if (slow) this.pay(10000); } if (d.k === 2 && d.t > .42 + slow) { d.k = 3; K.what = inn ? 'tamu' : slow ? null : 'ktp'; if (K.what) game.ev.push({ type: 'kertas' }); } if (d.k === 3 && d.t > .78 + slow) { d.k = 4; this.up(d, 4.5); if (inn) { R.tamu = d.g.k; R.nyelonong = null; } else { R.tamu = null; R.nyelonong = null; } d.st = 'lewat'; a.g = 11; d.hey = 1.5; if (inn) { this.tag = 1; this.talk(d, 'ya'); } } return;
    }
    if (d.st === 'lewat') { if (K.k < .35 && this.tag) { K.tamu = true; this.tag = 0; } if (d.hey > 0 && u > -.5) { const sn = Math.sin(R.hd), cs = Math.cos(R.hd), g = (a.x - R.x) * cs + (a.z - R.z) * sn; if (g > -1.12) { const w = Math.min(1.15 + g, 1.5 * dt); a.x -= cs * w; a.z -= sn * w; } this.face(d, R, dt); } /* a step back, out of the way of the handlebars */ this.idle(d, dt); if (mine) d.hold = Math.max(d.hold, .8); if (!q.on || u < -1.8 || u > 9) { d.st = ''; d.hold = Math.min(d.hold, .5); } }
  }
  face(d, R, dt) { const a = d.man, th = Math.atan2(R.x - a.x, -(R.z - a.z)); if (a.g !== 1) a.th += wrap(th - a.th) * Math.min(1, 6 * dt); }
  // --- the machine and the booth
  loket(d, dt, R, game, S, K, q) {
    const { u, mine, ahead } = q, inn = d.kind === 'karcis', a = d.man; if (a) { const w = q.on && u > -2 && u < 16 ? clamp(wrap(Math.atan2(R.x - a.x, -(R.z - a.z)) - a.th0), -.8, .8) : 0; a.th += wrap(a.th0 + w - a.th) * Math.min(1, 5 * dt); a.g = d.st === 'tukar' && d.t > .15 ? 10 : 0; } /* the man in the booth looks round for whoever comes */ if (d.st === '') { if (ahead && !d.open && u < NOSE + (inn ? 2.6 : 3) + (game.autopilot ? 1.4 : 0) && Math.abs(R.v) < .7) { d.st = 'tukar'; d.t = 0; d.k = 0; K.what = inn ? null : 'karcis'; game.ev.push({ type: 'tangan' }); if (inn) this.talk(d, 'karcis'); } return; }
    if (d.st === 'tukar') { if (!mine || u > NOSE + 5.2) { d.st = ''; return; } this.hand = d; d.t += dt; K.k = Math.min(1, K.k + dt * 3.2); if (inn) { if (d.k === 0 && d.t > .38) { d.k = 1; game.ev.push({ type: 'bip' }); } if (d.k === 1 && d.t > .62) { d.k = 2; K.what = 'karcis'; game.ev.push({ type: 'kertas' }); } if (d.k === 2 && d.t > 1.05) { R.karcis = d.g.k; this.up(d, 4.5); d.st = 'lewat'; } }
      else { if (d.k === 0 && d.t > .42) { d.k = 1; K.what = this.orders.d.money >= 2000 ? 'duit' : null; this.talk(d, K.what ? 'bayar' : 'gratis'); } if (d.k === 1 && d.t > 1.0) { if (K.what) this.pay(2000); K.what = null; R.karcis = null; this.up(d, 4.5); d.st = 'lewat'; } } return; }
    if (d.st === 'lewat') { if (mine) d.hold = Math.max(d.hold, .8); if (!q.on || u < -1.8 || u > 9) { d.st = ''; d.hold = Math.min(d.hold, .5); } }
  }
  // little cones between the two lanes: they fall over and lie there
  cone(c, dt, R) { if (Math.abs(c.vx) + Math.abs(c.vz) > .01) { c.x += c.vx * dt; c.z += c.vz * dt; const k = Math.exp(-3 * dt); c.vx *= k; c.vz *= k; c.tilt = damp(c.tilt, 1.42, 9, dt); this.acc = 9; } const dx = c.x - R.x, dz = c.z - R.z; if (Math.abs(dx) > 1.4 || Math.abs(dz) > 1.4) return; const sn = Math.sin(R.hd), cs = Math.cos(R.hd), f = dx * sn - dz * cs, g = dx * cs + dz * sn; if (Math.abs(f) < 1.05 && Math.abs(g) < .30 && Math.abs(R.v) > .2) { const sg = Math.sign(g) || 1, v = Math.abs(R.v); if (!c.tilt) this.g.ev.push({ type: 'scrape', k: .3 }); c.vx = sn * R.v * .7 + cs * sg * (.6 + v * .25); c.vz = -cs * R.v * .7 + sn * sg * (.6 + v * .25); c.ax = Math.atan2(c.vx, -c.vz); c.tilt ||= .05; R.v *= .97; } }

  draw(R, dt, game) {
    const S = this.c.sets_, live = this.near < 60 && this.D.some(d => d.far < 60 && Math.abs(d.v) > .01); if ((this.acc += dt) < (live ? 0 : .12)) return; this.acc = 0; const G = S.palangG, H = S.kerucutK, fx = Math.sin(R.hd), fz = -Math.cos(R.hd), M = this.m, N = this.m2; for (const b of [G, H]) { b.near.begin(); b.back.begin(); }
    const put = (b, x, z) => { const f = (x - R.x) * fx + (z - R.z) * fz; if (f > -8) b.near.push(M.elements, WHITE, CREAM, ON, NO); if (f < 6 && f > -70) b.back.push(M.elements, WHITE, CREAM, ON, NO); };
    for (const d of this.D) { if (!(Math.hypot(d.x - R.x, d.z - R.z) < SEE)) continue; const cs = Math.cos(d.th), sn = Math.sin(d.th), shake = d.v > .4 && d.a < .1 ? Math.sin(game.t * 50) * .03 : 0; for (const p of d.arms) { const left = p < 0, x = d.x + cs * p - sn * .24, z = d.z + sn * p + cs * .24; M.makeRotationY(-d.th + (left ? 0 : Math.PI)); N.makeRotationZ(d.a + shake); M.multiply(N); M.scale(this.k3.set(d.len / 3.3, 1, 1)); M.setPosition(x, 1.14, z); put(G, x, z); } }
    for (const c of this.cones) { if (Math.abs(c.x - R.x) > 90 || Math.abs(c.z - R.z) > 90) continue; if (c.tilt) { M.makeRotationY(-c.ax); N.makeRotationX(-c.tilt); M.multiply(N); M.setPosition(c.x, c.y + .10 * smooth(0, 1.4, c.tilt), c.z); } else { M.makeRotationY(c.r); M.setPosition(c.x, c.y, c.z); } put(H, c.x, c.z); }
    for (const b of [G, H]) { b.near.mark(); b.near.end(); b.back.end(); }
  }
}
void HP;
