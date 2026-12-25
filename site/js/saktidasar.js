// What the big attacks of every element have in common, whoever makes them: who is caught in one and what becomes of him, and the small things they are all built out of. The attacks themselves: sakti.js (water), surya.js (sun)
import { wrap } from './net.js';

// ---------------------------------------------------------------- somebody it has got hold of. m: one of them, or nothing: the player himself
export class Korban {
  constructor(G, m) { this.G = G; this.m = m; this.p = m ? m.p : G.aku; }
  get mati() { return this.m ? !this.m.hidup : !!this.G.mati; }
  // he is in the air from here on, and everything he was at is over
  pegang() {
    const G = this.G, m = this.m, p = this.p; if (m) { G.lepas(m); m.redup(); if (m.batal_) m.batal_(); m.ke('film'); m.kebal = 0; } else { if (G.mode !== 'siaga') { G.K.gerak.stop(); G.masuk(); } G.pam = null; G.mau = null; if (G.pitaku) { G.pita.lepas(G.pitaku); G.pitaku = null; } if (G.sabitku) { G.sabit.lepas(G.sabitku); G.sabitku = null; } if (G.wp) G.pulangH?.(); G.st = 'bos'; G.stT = 0; G.ronta = 0; G.kombo = 0; }
    p.main('melayang', { masuk: [.05, .07, 2.4], cermin: Math.random() < .5 }); p.baru = null; p.L.t = 1e9; p.rebah = 1; p.ap = 0; p.vt = 0; p.px = p.pz = p.vx = p.vz = 0;
  }
  // l: how much it takes; as long as he is held nobody dies of it
  sakit(l, s = 0) { const G = this.G, m = this.m; if (m) { m.hp = Math.max(1, m.hp - l); m.seim -= s; } else { G.hp = Math.max(1, G.hp - l * G.L.luka); G.seim -= s; G.sakit = 1; const u = G.K.g.post?.uHurt; if (u) u.value = Math.max(u.value, .3); G.K.buzz?.(12); } }
  // let go of: he falls. ox, oz: which way, vt: how fast upwards, v: how fast that way
  jatuh(ox, oz, vt, v, l) {
    const G = this.G, m = this.m, p = this.p; p.px = p.pz = 0; p.dorong(ox, oz, v); if (m) { m.hp -= l; m.seim = Math.min(m.seim, m.s.seim * .35); if (m.hp <= 0) { G.kombo++; G.tumbang(m, ox, oz, { k: 1.7 }, true); return; } p.vt = vt; m.ke('melayang'); m.pantul = 0; m.pt = 3.2; m.udaraN = 9; } else { p.vt = vt; G.hp = Math.max(0, G.hp - l * G.L.luka); }
  }
}

// ---------------------------------------------------------------- the attack, without what it is made of
export class Sakti {
  // o: aku (it is the player's)
  constructor(G, o = {}) { this.G = G; this.o = o; this.kit = G.kit; this.M = {}; this.f = ''; this.L = []; this.bab = 0; this.gelapD = 0; G.kit.anak.add({ tick() { }, habis: () => this.habis() }); }
  get meshes() { return Object.values(this.M).flatMap(q => q.meshes); }
  // p: whose hands, q: the thing in them, korban(): who can be hit by it
  pasang(p, q, korban) { this.habis(); this.p = p; this.q = q; this.korban = korban; return this; }
  habis() { this.f = ''; this.kolom = this.ombak = this.terbang = this.pulang_ = this.baris = this.lemparan = null; this.L.length = 0; this.tS = 0; this.surut = 0; if (this.lampu) { this.lampu = 0; this.G.sihirT = 0; } }
  get ada() { return this.p && this.p.sj === this.q && !this.q.gaib; }

  // ---- the pieces of it
  tanah(x, z) { return this.G.K.T.soft(x, z); }
  tetes(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('tetes', x - O.x, y - O.y, z - O.z, { n, v: [1, 5], up: [1, 5], sz: [.010, .034], ulur: .014, umur: .7, seret: .8, lantai: this.tanah(x, z) - O.y, ...o }); }
  kabut(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('kabut', x - O.x, y - O.y, z - O.z, { n, v: [.6, 2.4], up: [.2, 1.1], g: 0, seret: 1.8, sz: [.4, 1.0], umur: .8, a: .15, ...o }); }
  cincin(j, x, z, o) { const O = this.G.O; return this.kit.cincin.mulai(j, x - O.x, this.tanah(x, z) - O.y, z - O.z, o); }
  bunyi(k, q = this.p) { this.G.snd.air?.(k, this.o.aku ? 0 : this.G.pan(q)); }
  // what flies up where the player comes down
  percikan(A) { this.tetes(A.x, A.y + .1, A.z, .8, { v: [1, 5], up: [1, 4] }); }
  // everybody near him goes back a step or three, so that there is room for it
  minggir(r = 4.4, sampai = 4.6) { const p = this.p; for (const m of this.korban()) { if (!m) continue; const q = m.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < r) this.o.tolak?.(m, dx / d, dz / d, sampai - d); } }
  // in the player's hands it draws in everybody round about. r: as close as that is close enough
  tarikan(k, dt, r, kuat) { for (const m of this.korban()) { const q = m.p, dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || .01; if (d > 9.5 || d < r || m.st === 'film' || this.L.some(v => v.m === m)) continue; if ((m.srT ?? -9) < this.G.t - .55) { m.srT = this.G.t; this.o.seret?.(m, -dx / d, -dz / d); } const v = 8.5 * kuat * dt; q.x -= dx / d * v; q.z -= dz / d * v; } }
  // whoever stands within r of it and does not get out of its way in time
  saring(r) { const k = this.kolom, G = this.G; for (const m of this.korban()) { const v = m || null, p = m ? m.p : G.aku; if (this.L.some(q => q.m === v) || (m ? !m.hidup : G.mati || G.film.on === 1) || Math.hypot(p.x - k.x, p.z - k.z) > r) continue; if (!m && G.kebal) { if (!k.elak) { k.elak = 1; G.terjang(this.siapa, { l: 0, s: 0, k: 1, ux: 0, uz: 0 }); } continue; } if (m && m.st === 'ko') continue; const q = new Korban(G, v); q.t = 0; q.r = Math.max(.35, Math.hypot(p.x - k.x, p.z - k.z)); q.th = Math.atan2(p.x - k.x, -(p.z - k.z)) + (this.L.length ? 1.9 * this.L.length : 0); q.det = .4; q.lepas = 0; q.pegang(); q.sakit(m ? 26 : 9); this.L.push(q); if (!m) { G.snd.erang?.(1, 0); } this.o.dapat?.(q, k); } }
  // the player on his way down again; the others know how to fall by themselves
  jatuhkan(q, dt) { const G = this.G, A = G.aku; q.t += dt; A.vt -= 15 * dt; A.ap += A.vt * dt; A.hd = A.mau = wrap(A.hd + dt * 2.4 * Math.exp(-q.t)); if (A.t > 1.2) A.t = 1.2; if (A.vt >= 0 || A.ap > -.78) return true; A.darat(); A.hd = A.mau = Math.atan2(-q.ox, q.oz); A.main('terpental', { dari: .30, masuk: [.06, .08, 2], akar: .45 }); A.rebah = 1; G.st = 'jatuh'; G.fase = 0; G.stT = 0; G.debu(A.x, A.z, 1.5, A.hd); this.percikan(A); G.guncang(.6); G.snd.jatuhan?.(1.1); this.o.darat?.(q); if (G.hp <= 0) G.tamat(this.siapa); return false; }
}

// a heading for the eye, round x, z, from which nothing stands in the way for r metres: the one nearest to th
export const lega = (G, x, z, th, r) => { const T_ = G.K.T; let b = th, k = -1; for (let i = 0; i < 16; i++) { const a = th + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * .38; let d = r; for (let q = 1; q <= r; q += .35) if (T_.d(x + Math.sin(a) * q, z - Math.cos(a) * q) < .45) { d = q; break; } const s = d / r - .035 * i; if (s > k) { k = s; b = a; } } return b; };
