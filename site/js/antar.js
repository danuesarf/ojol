// What he gets off the bike for: food that waits at the counter instead of at the kerb, and customers who live behind the trotoar. Finds out where that is by looking at the ground
// itself, puts somebody there, shows the way, and lets the bag change hands.
import { T, V3, L_WORLD, clamp, damp, lerp, smooth, uberMaterial, depthMaterial } from './gfx.js';
import { Batch, VA } from './kit.js';
import { Tapak } from './tapak.js';
import { Tanda } from './glow.js';
import { kresek, kardus, meja } from './bekal.js';
import { JN as J } from './sosok.js';
import { wrap } from './net.js';

const lin = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(x => x ** 2.2), pick = a => a[Math.floor(Math.random() * a.length)], N4 = [0, 0, 0, 0], NO = [-1, -1, -1, -1], DOWN = V3(0, -1, 0);
export const UPAH = 3000; // what a walk adds to the fare
const KRESEK = [0xf1efe8, 0xf1efe8, 0xf1efe8, 0xc92a2c, 0x202225].map(lin), DUS = /kado|kue|kotak|dokumen|berkas|kulkas|karung|galon|aki |kipas|barbel|semen|spanduk/i, KUAH = /kuah|soto|seblak|es teh|kopi|bubur|teh susu|boba|degan|kocok|rawon|bakso|miring|cair/i;
const KATA = ['Atas nama {} ya, Bang.', 'Nih, udah siap dari tadi.', 'Pesanan {}, komplit ya, Bang.', 'Sambalnya dipisah ya, Bang.', 'Hati-hati di jalan, Bang.', 'Kode pesanannya cocok. Silakan, Bang.'], BASAH = ['Jangan digoyang ya, Bang. Berkuah.', 'Pelan-pelan, Bang, kuahnya penuh.'];

export class Antar {
  // o: game, kaki, orders, folk, sound, say(text, class, ms), buzz
  constructor(o) { Object.assign(this, o); this.c = o.game.city; this.siap = 0; this.L = null; this.sisa = []; this.pegang = this.sodor = 0; this.S = { x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, on: 0 }; this.H = V3(); this.v = V3(); this.w = V3(); this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.one = V3(1, 1, 1); this.t = 0; }
  build() {
    if (this.siap || !this.kaki.siap) return; const g = this.game.g, mat = uberMaterial({ name: 'bekal', vehicle: true }), dep = depthMaterial(), B = (geo, n) => new Batch(g, geo, mat, L_WORLD, VA, n, dep); this.K = [B(kresek(), 3), B(kardus(), 3), B(meja(), 3)]; for (const b of this.K) { b.begin(); b.end(); } this.T = new Tapak(this.c); this.T.cut = this.kaki.T.cut; this.T.blok = this.kaki.T.blok; this.tanda = new Tanda(g); this.kaki.over = (W, R, dt, guling) => this.tangan(W, R, dt, guling); this.kaki.pulang = () => this.balik(); g.late([...this.K.map(b => b.mesh), this.tanda.b.mesh]); this.siap = 1;
  }
  // does this end of the trip take a walk? leg: 0 where it is fetched, 1 where it is brought
  perlu(o, leg) { return !!this.siap && !!o && o.type !== 'orang' && !!(leg ? o.j1 : o.j0 && !this.orders.S.depan) && !((o.nol || 0) & 1 << leg) && !this.game.autopilot; }
  mulai(o, leg) { this.tutup(); if (!this.perlu(o, leg)) return false; this.L = { o, leg, p: leg ? o.to : o.from, st: 0, w: 0, lama: 0, bag: this.isi(o) }; return true; }
  isi(o) { const h = [...(o.id + '')].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffff, 7); return { k: o.type === 'paket' && DUS.test(o.item) ? 1 : 0, c: KRESEK[h % KRESEK.length] }; }

  // ---- where to. The nearest his feet can take him to the door; somebody behind the trotoar where there is no door to go to
  bebas(x, z, r = .38) { for (let q = 0; q < 2.8; q += .4) for (let i = 0; i < (q ? 10 : 1); i++) { const a = i * .6283, X = x + Math.sin(a) * q, Z = z + Math.cos(a) * q; if (this.T.d(X, Z) >= r) return [X, Z]; } return null; }
  *cari(L) {
    const p = L.p, T_ = this.T, C = this.c; let tx = p.x, tz = p.z, man = null; if (p.lapak && !L.leg) { let b = 3.6; for (const a of this.folk.list) { if (a.mode !== 'work' || a.g > 5) continue; const d = Math.hypot(a.x - tx, a.z - tz); if (d < b) { b = d; man = a; } } if (man) { tx = man.x; tz = man.z; } }
    const dx = tx - p.wx, dz = tz - p.wz, m = Math.hypot(dx, dz) || 1, c = Math.min(m * .5, 15) / m, ox = p.wx - p.sx, oz = p.wz - p.sz, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol; let near = L.leg && !p.kav, W = null, a = null;
    if (!near) { yield* T_.lay(p.wx + dx * c, p.wz + dz * c); yield; a = this.bebas(p.wx, p.wz); W = a && T_.way(a[0], a[1], tx, tz, .34, 64); yield; if (!W || W.left > (p.kav ? 14 : man ? 3.4 : 7) || W.len < .8 || W.len > 46) { W = null; near = !p.kav; if (!near) return; man = null; } }
    if (near) { // a spot some way in, clear of the road, with something near it to stand by
      yield* T_.lay(p.wx + ux * 9, p.wz + uz * 9); yield; a = this.bebas(p.wx, p.wz); if (!a) return; let s = 0; for (const ch of p.n) s = s * 33 + ch.charCodeAt(0) & 0x7fffffff; const r = () => (s = (s + 1) * 16807 % 2147483647) / 2147483647, L_ = []; for (let i = 0; i < 60; i++) { const u = 5.5 + 11 * r(), v = (r() - .5) * 20, x = p.wx + ux * u - uz * v, z = p.wz + uz * u + ux * v, d = T_.d(x, z); if (d < .8 || C.land(x, z) & 3 || C.room(x, z) < 2.6 || T_.semak(x, z)) continue; const h = T_.h(x, z); if (h < -.05 || h > .7) continue; L_.push([Math.abs(u - 11) * .16 + Math.max(0, d - 2.2) * .35 + Math.abs(v) * .05, x, z]); } L_.sort((q, w) => q[0] - w[0]); yield;
      for (const [, x, z] of L_.slice(0, 6)) { const w = T_.way(a[0], a[1], x, z, .34, 36); yield; if (w && w.left < .7 && w.len > 4 && w.len < 30) { W = w; break; } } if (!W) return;
    }
    const P = W.p, n = P.length - 1, [ex, ez] = P[n]; let i = n, d = 0; while (i > 0 && d < 1.2) { d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); i--; } L.x = P[i][0]; L.z = P[i][1]; L.y = T_.h(L.x, L.z); L.way = P.slice(0, i + 1); L.sx = man ? man.x : ex; L.sz = man ? man.z : ez; if (man) { L.x = ex; L.z = ez; L.y = T_.h(ex, ez); L.way = P; } L.sy = man ? man.y : T_.h(ex, ez); L.sth = Math.atan2(L.x - L.sx, -(L.z - L.sz)); L.man = man;
    if (!L.leg && !p.lapak) for (const s of [1, -1]) { const cx = Math.cos(L.sth) * s, cz = Math.sin(L.sth) * s, x = ex + cx * .98, z = ez + cz * .98; if (T_.d(x, z) > .42 && T_.d(x + cx * .35, z + cz * .35) > .25) { L.meja = { x, z, y: T_.h(x, z), th: L.sth }; break; } } L.ok = 1;
  }
  orang(L) { const o = L.o, F = this.folk; if (L.man) { L.who = L.man; L.was = { th: L.man.th, g: L.man.g }; return; } const k = L.leg ? F.who(o, false) : pick(['pria', 'pria', 'hijab', 'wanita']); L.who = F.make(k, { mode: 'work', x: L.sx, z: L.sz, y: L.sy, th: L.sth, g: 0 }); L.mine = 1; }

  // ---- one picture's worth
  step(dt, _, game) {
    if (!this.siap || game.mode !== 'ride') return; this.t += dt; const R = game.rider, Q = this.orders, K = this.kaki, L = this.L; this.bubar(dt, R); this.sodor = damp(this.sodor, L?.st === 3 ? 1 : 0, 9, dt); const has = this.dibawa(); this.pegang = damp(this.pegang, has && K.on ? 1 : 0, 8, dt); if (!L) return;
    if (Q.o !== L.o || Q.state !== (L.leg ? 'antar' : 'jemput')) { this.tutup(); return; } const x = K.on ? K.x : R.x, z = K.on ? K.z : R.z, far = Math.hypot(L.p.wx - x, L.p.wz - z);
    if (!L.st && far < 125) { L.st = 1; L.job = this.cari(L); } if (L.st === 1) { const t = performance.now(), T1 = far < 16 ? 40 : 1.5; while (performance.now() - t < T1) if (L.job.next().done) { L.job = null; if (!L.ok) { this.batal(L); return; } L.st = 2; this.orang(L); break; } }
    if (L.st < 2) return; const a = L.who, near = Math.hypot(x - L.sx, z - L.sz);
    if (L.st === 2) {
      if (near < 14) { const to = Math.atan2(x - a.x, -(z - a.z)); a.th += wrap(to - a.th) * (1 - Math.exp(-4 * dt)); } a.g = near < 5.5 && K.on ? 10 : L.leg && far < 75 ? 3 : L.was?.g ?? 0;
      if (K.walking && (Math.hypot(x - L.x, z - L.z) < .98 || near < 1.42)) { L.st = 3; L.w = 0; K.tahan = 1.3; K.sorot = { x: a.x, z: a.z }; this.sound.kertas?.(); this.buzz?.(15); }
      // nobody has to walk: whoever just waits at the kerb gets it there, without what the walk would have paid
      if (!K.on && Q.box === 'turun') { L.lama += dt; if (L.lama > 22) { L.o.fare = Math.max(3000, L.o.fare - UPAH); this.say(L.leg ? `${L.o.who} akhirnya nyamperin kamu.` : 'Kelamaan. Pesanannya dianterin ke depan.', '', 3000); this.batal(L); } } else L.lama = Math.max(0, L.lama - dt);
    } else if (L.st === 3) { L.w += dt / 1.15; a.g = 10; if (L.w > .5 && !L.pindah) { L.pindah = 1; this.S.on = 0; this.sound.found?.(); if (!L.leg) this.say(`${L.p.n}: "${(KUAH.test(L.o.item) && Math.random() < .7 ? pick(BASAH) : pick(KATA)).replace('{}', L.o.who)}"`, 'talk', 2600); } if (L.w >= 1) { a.g = 0; K.sorot = null; if (L.leg) { const o = L.o; this.L = null; this.sisa.push({ a, mine: L.mine, was: L.was, go: L.mine ? .9 : 0, bag: L.bag, t: 0 }); Q.drop(R, game); this.pul = 1; return; } L.st = 4; } }
    else if (L.st === 4) {
      // soup does not care for running
      if (K.walking && K.v > 2.4 && KUAH.test(L.o.item)) { L.tumpah = (L.tumpah || 0) + dt; if (L.tumpah > 1.1) { L.o.mood = Math.max(30, L.o.mood - 3.2 * dt * (L.o.cake || 1)); if (!L.bilang) { L.bilang = 1; this.say('Jangan lari, nanti tumpah!', 'bad', 2200); } } }
      if (!K.on) { this.sisa.push({ a, mine: L.mine, was: L.was, meja: L.meja, t: 0 }); this.L = null; Q.board(R, game); }
    }
  }
  // is it in his hand right now?
  dibawa() { const L = this.L; return !!L && (L.leg ? !L.pindah && L.st > 0 : !!L.pindah); }
  // the way back is what matters now
  balik() { const L = this.L, K = this.kaki; return K.on && (L ? L.st === 4 : !!this.pul); }
  // it cannot be done on foot after all: then at the kerb, as always
  batal(L) { L.o.nol = (L.o.nol || 0) | 1 << L.leg; if (L.who) this.sisa.push({ a: L.who, mine: L.mine, was: L.was, meja: L.meja, go: L.leg && L.mine ? .1 : 0, t: 0 }); this.L = null; if (L.leg) L.o.state = 'to'; this.folk.wait(L.p, L.o); }
  tutup() { const L = this.L; this.kaki.sorot = null; if (L?.who) this.sisa.push({ a: L.who, mine: L.mine, was: L.was, meja: L.meja, t: 0 }); this.L = null; }
  // whoever has nothing more to do here: walks off, or stays at his table until nobody looks
  bubar(dt, R) {
    if (this.pul && !this.kaki.on) this.pul = 0; for (let i = this.sisa.length - 1; i >= 0; i--) { const s = this.sisa[i], a = s.a; s.t += dt; const d = Math.hypot(a.x - R.x, a.z - R.z), on = this.folk.list.includes(a); if (!s.mine) { if (on && s.was && s.t > 1.2) { a.g = s.was.g; a.th += wrap(s.was.th - a.th) * Math.min(1, 3 * dt); } if (s.t > 4 || !on) this.sisa.splice(i, 1); continue; }
      if (s.go && s.t > s.go) { if (s.to === undefined) { s.to = a.th + Math.PI + (Math.random() - .5) * .8; a.g = 1; } a.th += wrap(s.to - a.th) * Math.min(1, 5 * dt); const k = 1.2 * Math.min(1, (s.t - s.go) * 1.4); a.x += Math.sin(a.th) * k * dt; a.z -= Math.cos(a.th) * k * dt; a.ph += k * 2.6 * dt; a.v = k; if (this.T.d(a.x, a.z) < .35 && s.t - s.go > .8) s.to += 1.9 * dt * 3; } if (!on || d > 85 || s.go && s.t > 16 && (d > 26 || s.t > 40)) { this.folk.drop(a); this.sisa.splice(i, 1); } }
  }
  reset() { for (const s of this.sisa) if (s.mine) this.folk.drop(s.a); this.sisa.length = 0; if (this.L) { if (this.L.mine && this.L.who) this.folk.drop(this.L.who); this.L.st = 0; this.L.job = null; this.L.who = null; this.L.ok = 0; this.L.pindah = 0; } this.pul = 0; }

  // ---- what the strip in the sky says while he is on foot: [which arrow, metres, name], or words
  tuju() {
    const L = this.L, K = this.kaki, P = K.park; if (!K.on || !P || P.kosong) return null; const home = Math.hypot(P.x - K.x, P.z - K.z); if (L?.st === 3) return { t: 'Tunggu sebentar' }; if (L && L.st === 2) return { k: 'kaki', d: Math.hypot(L.x - K.x, L.z - K.z), n: L.leg ? L.o.who : L.p.n }; if (L?.st === 4 || home > 7) return { k: 'motor', d: home, n: L?.st === 4 ? 'balik ke motor' : 'ke motor' }; return null;
  }

  // ---- his arms: a bag hangs straight down, a box takes both, and a hand is held out to whoever gets it
  tangan(W, R, dt, guling) {
    if (guling) { /* head over heels: whatever he carries goes round with him, and soup does not like it */ W.read(R); W.run(); this.H.copy(W.P[J.handR]).addScaledVector(DOWN, .055); const L = this.L; if (this.dibawa() && L && !(this.gul > this.t)) { this.gul = this.t + 1; const kuah = KUAH.test(L.o.item); L.o.mood = Math.max(25, L.o.mood - (kuah ? 22 : 7) * (L.o.cake || 1)); this.say(kuah ? 'Kuahnya tumpah!' : 'Pesanannya kebanting!', 'bad', 2200); } return; }
    const c = this.pegang, h = this.sodor, L = this.L, box = (L?.bag || this.last)?.k; if (L) this.last = L.bag; const up = this.lambai(dt), K_ = this.kaki, tn = this.hadap = damp(this.hadap || 0, L?.st === 3 && L.who ? wrap(Math.atan2(L.who.x - K_.x, -(L.who.z - K_.z)) - K_.hd) : 0, 6, dt); if (c < .01 && h < .01 && up < .01 && Math.abs(tn) < .01) { this.S.on = 0; return; } W.read(R); if (Math.abs(tn) > .01) { /* he turns to whoever he deals with */ const cx = K_.x - K_.x0, cz = K_.z - K_.z0; W.p.x -= cx; W.p.z -= cz; W.carry(tn, cx, 0, cz); } W.run(); const f = this.v.set(0, 0, -1).applyQuaternion(W.G[J.sp2]); f.y = 0; f.normalize(); const rx = -f.z, rz = f.x, E = this.w;
    if (c > .01) {
      if (box) { const C = W.P[J.sp2], x = C.x + f.x * .36, y = C.y - .19, z = C.z + f.z * .36; for (const s of [-1, 1]) W.reach(s < 0 ? 0 : 1, x + rx * .165 * s, y - .035, z + rz * .165 * s, E.set(rx * s * .7 - f.x * .3, -.8, rz * s * .7 - f.z * .3).normalize(), c); this.H.set(x, y + .06, z); this.hx = Math.atan2(f.x, -f.z); }
      else { const A = W.P[J.armR], H = W.P[J.handR], sx = H.x - A.x, sz = H.z - A.z, sw = (sx * f.x + sz * f.z) * .34; W.reach(1, A.x + rx * .085 + f.x * (.02 + sw), A.y - .515, A.z + rz * .085 + f.z * (.02 + sw), E.set(-f.x, -.2, -f.z).normalize(), .92 * c); }
    }
    if (h > .01 && L?.who && !(box && L.leg)) { const a = L.who, K = this.kaki, sc = a.sc || 1, sa = Math.sin(a.th), ca = Math.cos(a.th), hx = a.x + (sa * .55 + ca * .19) * sc, hz = a.z + (-ca * .55 + sa * .19) * sc; W.reach(1, hx - K.x0, a.y + 1.24 * sc, hz - K.z0, E.set(-f.x * .3 + rx * .5, -.8, -f.z * .3 + rz * .5).normalize(), smooth(0, 1, h) * (L.pindah && !L.leg ? 1 - smooth(.62, .95, L.w) : 1)); }
    if (up > .01) { const s = this.arah, i = s < 0 ? 0 : 1, A = W.P[i ? J.armR : J.armL], th = Math.atan2(f.x, -f.z) + s * this.sudut, dx = Math.sin(th), dz = -Math.cos(th); W.reach(i, A.x + dx * .485, A.y + .05, A.z + dz * .485, E.set(-f.x * .35, -1, -f.z * .35).normalize(), up); W.hold(i, 1.2, -th, 0, up * .8); }
    if (!(box && c > .01)) this.H.copy(W.P[J.handR]).addScaledVector(DOWN, .055); W.run(); W.write(R);
  }
  // crossing the road the way it is done here: a hand out against whatever is coming, and keep walking
  lambai(dt) {
    const K = this.kaki, R = this.game.rider; let b = null, k = 24; if (K.walking && R.line && !R.tepi && K.v > .3) for (const v of this.game.traffic.list) { if (v.toll || v.ext || v.off_ || v.v < 1.2 || !(v.far < k)) continue; const dx = K.x - v.x, dz = K.z - v.z, f = dx * Math.sin(v.th) - dz * Math.cos(v.th), g = Math.abs(dx * Math.cos(v.th) + dz * Math.sin(v.th)); if (f > 0 && g < 3.4) { k = v.far; b = v; } }
    let up = 0; if (b && !(this.pegang > .3 && this.last?.k)) { /* measured from where he faces, on the side of the arm that does it: 0 ahead, 1.57 straight out. An arm goes no further than a shoulder lets it: from just across the chest to straight out, never round the back */ const a = wrap(Math.atan2(b.x - K.x, -(b.z - K.z)) - K.hd), s = this.pegang > .3 || a < 0 ? -1 : 1, u = a * s; up = smooth(-.6, -.25, u) * smooth(2.45, 2.05, u); if (this.naikT > .06 && this.arah !== s) up = 0; /* the one comes down before the other goes up */ else { const to = clamp(u, -.10, 1.50); this.arah = s; this.sudut = this.naikT > .06 ? this.sudut + clamp(to - this.sudut, -2.6 * dt, 2.6 * dt) : to; } } this.naikT = damp(this.naikT || 0, up, up ? 7 : 10, dt); return this.naikT;
  }

  // ---- drawn along with everything else
  draw(R, dt, game) {
    if (!this.siap) return; const L = this.L, K = this.kaki, O = this.c.origin, B = this.K, D = this.tanda; for (const b of B) b.begin(); D.begin(O); const put = (b, x, y, z, q, c, s = 1) => { this.m.compose(this.v.set(x - O.x, y - O.y, z - O.z), q, this.one.setScalar(s)); this.A ??= [0, 0, 0, 0]; this.A[0] = c[0]; this.A[1] = c[1]; this.A[2] = c[2]; b.push(this.m.elements, this.A, this.C ??= [0, 0, 0, .3], N4, NO); }, yaw = th => this.q.setFromAxisAngle(this.w.set(0, 1, 0), -th), W1 = [1, 1, 1];
    const out = !game.wreck?.on && (!K.on || K.luar); for (const s of this.sisa) { if (s.meja) put(B[2], s.meja.x, s.meja.y, s.meja.z, yaw(s.meja.th), W1); if (s.bag) this.ditangan(s.a, s.bag, put, yaw, B); } if (L?.meja) put(B[2], L.meja.x, L.meja.y, L.meja.z, yaw(L.meja.th), W1);
    // the bag: in the hand of whoever has it, swinging after his
    if (L?.who && (L.leg ? L.pindah : !L.pindah)) this.ditangan(L.who, L.bag, put, yaw, B, L.st === 3 ? clamp((L.w - .5) * 5, 0, 1) : 1); if (this.dibawa() && K.on && out && this.pegang > .3) {
      const x = this.H.x + K.x0, y = this.H.y, z = this.H.z + K.z0; if (L.bag.k) { this.S.on = 0; put(B[1], x, y, z, yaw(this.hx || 0), W1); } else { const S = this.S, l = .28; if (!S.on || Math.hypot(S.x - x, S.z - z) > 1) { S.on = 1; S.x = S.ox = x; S.z = S.oz = z; S.y = S.oy = y - l; } const vx = (S.x - S.ox) * .965, vy = (S.y - S.oy) * .965, vz = (S.z - S.oz) * .965; S.ox = S.x; S.oy = S.y; S.oz = S.z; const h = Math.min(dt, .034); S.x += vx; S.y += vy - 9.81 * h * h; S.z += vz; const dx = S.x - x, dy = S.y - y, dz = S.z - z, m = Math.hypot(dx, dy, dz) || 1; S.x = x + dx / m * l; S.y = y + Math.min(-.12, dy / m * l); S.z = z + dz / m * l; const e = this.w.set(S.x - x, S.y - y, S.z - z).normalize(); this.q2 ??= new T.Quaternion(); this.q2.setFromUnitVectors(DOWN, e); const q = yaw(K.hd + 1.35).premultiply(this.q2); put(B[0], x, y, z, q, L.bag.c); }
    } else this.S.on = 0;
    if (game.mode === 'ride' && !game.wreck?.on && !game.cepat?.on) this.jejak(D, L, K, game); D.end(); for (const b of B) { b.mark(); b.end(); }
  }
  // in the right hand of one of the townspeople: hanging at his side, or held out
  ditangan(a, bag, put, yaw, B, f = 1) { const sc = a.sc || 1, sa = Math.sin(a.th), ca = Math.cos(a.th), g = a.g === 10, r = g ? .19 : .275, d = g ? .54 : .02, y = g ? 1.235 : .80, w = a.g === 1 ? .14 * Math.sin(a.ph) : 0; if (bag.k) { put(B[1], a.x + (sa * (g ? .60 : .34)) * sc, a.y + (g ? 1.15 : 1.05) * sc, a.z - (ca * (g ? .60 : .34)) * sc, yaw(a.th), [1, 1, 1]); return; } put(B[0], a.x + (sa * (d + w) + ca * r) * sc, a.y + (y - .03) * sc, a.z + (-ca * (d + w) + sa * r) * sc, yaw(a.th + 1.3), bag.c, .4 + .6 * f); }
  // the light he walks to
  jejak(D, L, K, game) {
    const R = game.rider, t = this.t, x = K.on ? K.x : R.x, z = K.on ? K.z : R.z, bob = .10 * Math.sin(t * 4.2); if (L && L.st >= 2 && L.st < 4 && L.who) { const h = L.leg, d = Math.hypot(L.x - x, L.z - z), a = smooth(150, 90, d); D.put(1, h, L.x, L.y + .05, L.z, .72, a * (L.st === 3 ? .5 : 1), 0, L.st === 3 ? L.w : 0); D.put(2, h, L.x, L.y, L.z, .55, a * smooth(2.2, 7, d) * .9, 9 + d * .16); if (L.st === 2) D.put(3, h, L.sx, L.sy + 2.12 + bob, L.sz, .15 + .0045 * d, a); if (K.on) this.lintas(D, h, L.way, x, z, 0); }
    if (this.balik() && K.park && !K.park.kosong) { const P = K.park, d = Math.hypot(P.x - x, P.z - z), a = smooth(1.6, 3.2, d); D.put(3, 2, P.x, P.y + 1.50 + bob, P.z, .15 + .0045 * d, a); D.put(2, 2, P.x, P.y, P.z, .5, a * smooth(4, 9, d) * .8, 8 + d * .16); if (L?.way) this.lintas(D, 2, L.way, x, z, 1); }
  }
  // little arrows along the ground, from where he is to where he has to be
  lintas(D, h, W, x, z, back) {
    const n = W.length; if (n < 2) return; let b = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(W[i][0] - x, W[i][1] - z); if (d < bd) { bd = d; b = i; } } if (bd > 6) return; const s = back ? -1 : 1, T_ = this.kaki.T, gap = 1.1, off = (this.t * 1.5) % gap; let run = -.9 - off + gap, made = 0; for (let i = b; back ? i > 0 : i < n - 1; i += s) { const [ax, az] = W[i], [bx, bz] = W[i + s], l = Math.hypot(bx - ax, bz - az); while (run < l && made < 22) { if (run >= 0) { const q = run / l, X = ax + (bx - ax) * q, Z = az + (bz - az) * q, j = clamp(i + s * 2, 0, n - 1), k = clamp(i - s, 0, n - 1), th = Math.atan2(W[j][0] - W[k][0], -(W[j][1] - W[k][1])); D.put(0, h, X, T_.h(X, Z) + .045, Z, .18, smooth(22, 12, made) * smooth(.2, 1.4, made * gap + off * .2 + .4), th); made++; } run += gap; } run -= l; if (made > 21) break; }
  }
}
void lerp;
