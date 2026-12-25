// The big attacks, one for each element, for whoever holds the weapon: the champion it belongs to, or the one who won it off him. Here: water. He calls it, it runs into his fist and becomes a trident; he leaps, throws; where it
// lands the water coils up into a column with everybody in it, stands, bursts, and a wave runs out along the ground. What the weapon leaves behind when it is swung is here too.
import { T, U, V3, clamp, damp, lerp, smooth } from './gfx.js';
import { wrap } from './net.js';
import { Kit } from './sihir.js';
import { Pusaran, TriAir, Ciprat, ambilAir, PECAH } from './pusaran.js';

const DIR = new URL('../assets/', import.meta.url).href, json = f => fetch(DIR + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }), acak = (a, b) => a + Math.random() * (b - a), E1 = V3(), E2 = V3(), E3 = V3();
export const LEPAS = .80, TERBANG = .20, JARI = 2.45, AIRC = [[.92, .98, 1], [.42, .72, .80]], BIRU = [.30, .72, 1], CAH = [.34, .74, 1], MERAH = [[1, .16, .06], [1, .50, .22]];

// what each element needs, fetched once. bilang(done): called as things come in
const BAHAN = {}; export const bahan = (u, bilang = () => { }) => BAHAN[u] ??= Promise.all(u === 'air' ? [json('jurus_trisula.json'), ...['pusaran', 'panggil', 'sayap', 'mahkota'].map(ambilAir)].map(p => p.then(v => { bilang(); return v; })) : []).catch(e => { delete BAHAN[u]; throw e; });

// ready to be used by one side: the kit they all share, the moves, the meshes. aku: for the player himself
export const siapkanSakti = async (G, u, aku, bilang) => {
  const D = await bahan(u, bilang), g = G.K.g, S = G.sk ??= {}, k = (aku ? 'aku_' : '') + u, all = []; if (S[k]) return S[k]; if (!G.jurus.k.triP) { G.jurus.tambah(D[0]); G.jurus.jalin(['tri1', 'tri2', 'tri3', 'tri4', 'tri5', 'tri6'], ['kudaT', 'jagaT']); } if (!G.kit) { G.kit = new Kit(g, G.suluh); G.kit.guncang = q => G.guncang(q); all.push(...G.kit.meshes); } const s = S[k] = new SaktiAir(G, D, { aku }); all.push(...s.meshes); for (const m of [...Object.values(G.R).flatMap(q => q.meshes), ...G.benda.meshes, ...G.K.s.meshes]) m.renderOrder = Math.max(m.renderOrder, 53); G.snd.airSiap?.(); await Promise.resolve(g.late(all)); s.jadi = 1; return s;
};

// ---------------------------------------------------------------- somebody it has got hold of. m: one of them, or nothing: the player himself
class Korban {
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

// ---------------------------------------------------------------- water
export class SaktiAir {
  // D: what bahan('air') brought. o: aku (it is the player's)
  constructor(G, D, o = {}) { const g = G.K.g, [, a, b, c, d] = D; this.G = G; this.o = o; this.kit = G.kit; this.M = { kolom: new Pusaran(G.kit, a), panggil: new Ciprat(g, b, 1), sayap: new Ciprat(g, c, 2), mahkota: new Ciprat(g, d, o.aku ? 2 : 5), tri: new TriAir(g) }; for (const k of ['kolom', 'panggil', 'sayap', 'mahkota']) G.kit.anak.add(this.M[k]); G.kit.anak.add({ tick() { }, habis: () => this.habis() }); this.f = ''; this.L = []; this.bab = 0; this.gelapD = 0; }
  get meshes() { return Object.values(this.M).flatMap(q => q.meshes); }
  // p: whose hands, q: the thing in them, korban(): who can be hit by it
  pasang(p, q, korban) { this.habis(); this.p = p; this.q = q; this.korban = korban; return this; }
  habis() { this.f = ''; this.kolom = this.ombak = this.terbang = this.pulang_ = this.baris = this.lemparan = null; this.L.length = 0; this.tS = 0; this.surut = 0; this.ek = 0; this.M?.tri.habis(); if (this.lampu) { this.lampu = 0; this.G.sihirT = 0; } }
  get ada() { return this.p && this.p.sj === this.q && !this.q.gaib; }

  // ---- the pieces of it
  tanah(x, z) { return this.G.K.T.soft(x, z); }
  tetes(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('tetes', x - O.x, y - O.y, z - O.z, { n, v: [1, 5], up: [1, 5], sz: [.010, .034], ulur: .014, umur: .7, seret: .8, lantai: this.tanah(x, z) - O.y, ...o }); }
  kabut(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('kabut', x - O.x, y - O.y, z - O.z, { n, v: [.6, 2.4], up: [.2, 1.1], g: 0, seret: 1.8, sz: [.4, 1.0], umur: .8, a: .15, ...o }); }
  cincin(j, x, z, o) { const O = this.G.O; return this.kit.cincin.mulai(j, x - O.x, this.tanah(x, z) - O.y, z - O.z, o); }
  cipratan(jenis, x, y, z, yaw, besar, o) { const O = this.G.O; return this.M[jenis].mulai(x - O.x, y - O.y, z - O.z, yaw, besar, o); }
  bunyi(k, q = this.p) { this.G.snd.air?.(k, this.o.aku ? 0 : this.G.pan(q)); }

  // ---- he calls it. lama: for how long
  panggil(lama) { const p = this.p; this.f = 'panggil'; this.lama = lama; this.tS = 0; this.surut = 0; this.pecik = 0; p.main('triP', { masuk: [.18, .24], laju: 1.62 / lama }); this.kit.layar.redup(.80, 3.4); this.bunyi('naik'); this.lj = 1.62 / lama; this.M.panggil.mulai(0, 0, 0, 0, 1, { laju: this.lj }); }
  // everybody near him goes back a step or three, so that there is room for it
  tolak() { const p = this.p, G = this.G; this.cipratan('mahkota', p.x, p.y, p.z, p.hd, 1.25, { laju: 1.4 }); this.cincin(0, p.x, p.z, { r: [.4, 5.0], lebar: 1.5, tinggi: .42, umur: .46, warna: AIRC, a: .95 }); this.tetes(p.x, p.y, p.z, 1, { r: [.4, 1], v: [3, 8], up: [2, 6] }); G.guncang(.6); this.bunyi('loncat'); for (const m of this.korban()) { if (!m) continue; const q = m.p, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < 4.4) this.o.tolak?.(m, dx / d, dz / d, 4.6 - d); } }
  // broken off: it all falls down round his feet
  batal() { const p = this.p; if (this.f !== 'panggil' && this.f !== 'lompat') return; this.f = ''; this.surut = .28; this.kit.layar.redup(this.gelapD, 3); this.q.gaib = 0; const c = p.gC; this.tetes(c.x, c.y, c.z, 1, { r: [0, .5], h: [-.6, .9], v: [.5, 4], up: [0, 3.5] }); this.tetes(p.x, p.y + 1, p.z, 1, { r: [.4, 1.4], h: [0, 1], v: [.3, 3], up: [0, 3] }); this.kabut(p.x, p.y + .4, p.z, .5, { r: [.2, 1.4] }); this.cincin(0, p.x, p.z, { r: [.4, 3.6], lebar: 1, tinggi: .2, umur: .5, warna: AIRC, a: .8 }); this.bunyi('jatuh'); }
  // and leaps. ke: { x, z }, may still be moved until it leaves his hand
  lompat(ke, tarik) { this.f = 'lompat'; this.p.main('triL', { masuk: [.08, .10], tarik }); this.surut = .22; this.pecik = 0; this.kit.layar.redup(.85, 6); this.ke = ke; this.bunyi('loncat'); }
  lempar() { const G = this.G, p = this.p, q = this.q, t = this.ke, y = this.tanah(t.x, t.z), O = G.O; p.sj = null; q.st = 'gaib'; q.gaib = 1; this.f = 'lepas'; this.terbang = { t: 0, a: p.gC.clone().addScaledVector(p.gD, .3), b: V3(t.x, y + 1.0, t.z), y }; this.bunyi('lempar'); this.kit.layar.kilas(p.gC.x - O.x, p.gC.y - O.y, p.gC.z - O.z, 1.7, BIRU, 1.5, .16); this.tetes(p.gC.x, p.gC.y, p.gC.z, .5, { v: [2, 6] }); this.o.lepas?.(); }
  // it strikes, and everything else follows from that
  hantam() { const G = this.G, { x, z } = this.ke, y = this.tanah(x, z), O = G.O; this.kolom = { x, z, y, t: 0, laju: this.o.aku ? 1.18 : 1 }; this.M.kolom.laju = this.kolom.laju; this.M.kolom.mulai(x - O.x, y - O.y, z - O.z, this.p.hd); this.bunyi('hantam', this.kolom); G.guncang(1); G.K.kam.hentak(-.06, 6, .02); G.K.buzz?.(60); G.pelan(.30, .22); this.o.hantam?.(this.kolom); this.saring(1.15); }
  // whoever stands within r of it and does not get out of its way in time
  saring(r) { const k = this.kolom, G = this.G; for (const m of this.korban()) { const v = m || null, p = m ? m.p : G.aku; if (this.L.some(q => q.m === v) || (m ? !m.hidup : G.mati || G.film.on === 1) || Math.hypot(p.x - k.x, p.z - k.z) > r) continue; if (!m && G.kebal) { if (!k.elak) { k.elak = 1; G.terjang(this.siapa, { l: 0, s: 0, k: 1, ux: 0, uz: 0 }); } continue; } if (m && m.st === 'ko') continue; const q = new Korban(G, v); q.t = 0; q.r = Math.max(.35, Math.hypot(p.x - k.x, p.z - k.z)); q.th = Math.atan2(p.x - k.x, -(p.z - k.z)) + (this.L.length ? 1.9 * this.L.length : 0); q.det = .4; q.lepas = 0; q.pegang(); q.sakit(m ? 26 : 9); this.L.push(q); if (!m) { G.snd.erang?.(1, 0); } this.o.dapat?.(q, k); } }
  // round and round, up the outside of it, until it bursts or he has fought his way out. Says whether he is still in it
  bawa(q, dt) {
    const G = this.G, p = q.p, k = this.kolom, m = q.m; q.t += dt; p.wx = p.wz = 0; if (m && m.st !== 'film') return false; const u = smooth(.05, 1.5, q.t); q.r = damp(q.r, lerp(1.3, 2.62 + .16 * Math.sin(q.t * 3.1 + q.th), smooth(.15, .9, q.t)), 6, dt); q.th += dt * lerp(4.2, 3.4, u); p.x = damp(p.x, k.x + Math.sin(q.th) * q.r, 14, dt); p.z = damp(p.z, k.z - Math.cos(q.th) * q.r, 14, dt); p.ap = damp(p.ap, 3.0 * u + .35 * Math.sin(q.t * 4.3 + q.th), 5, dt); p.hd = p.mau = wrap(p.hd + dt * (3 + 3.4 * u)); if (p.t > 1.05) p.t = .42; p.dada.v.x += Math.sin(q.t * 13) * 14 * dt; p.lengan[0].v.x += Math.cos(q.t * 9) * 30 * dt; p.lengan[1].v.x += Math.sin(q.t * 10) * 30 * dt;
    if ((q.det -= dt) < 0) { q.det = .42; q.sakit(m ? 24 : 3.2, 12); if (m) { G.kombo++; G.komboT = 2.2; } } const bebas = !m && G.ronta >= 7 && q.t > .7; if (!bebas && k.t < PECAH) return true; const ox = Math.sin(q.th), oz = -Math.cos(q.th); q.ox = ox; q.oz = oz; p.t = .30; q.jatuh(ox, oz, bebas ? 1.5 : 3.6, bebas ? 5.5 : 7.5, m ? 190 : bebas ? 6 : 17); q.lepas = bebas ? 1 : 2; if (!m) { G.seim = Math.min(G.seim, bebas ? 60 : 25); G.snd.erang?.(1, 0); if (bebas) { this.tetes(p.x, p.y + 1, p.z, 1, { v: [2, 6] }); G.pelan(.4, .3); } } this.o.keluar?.(q); return !m;
  }
  // the player on his way down again; the others know how to fall by themselves
  jatuhkan(q, dt) { const G = this.G, A = G.aku; q.t += dt; A.vt -= 15 * dt; A.ap += A.vt * dt; A.hd = A.mau = wrap(A.hd + dt * 2.4 * Math.exp(-q.t)); if (A.t > 1.2) A.t = 1.2; if (A.vt >= 0 || A.ap > -.78) return true; A.darat(); A.hd = A.mau = Math.atan2(-q.ox, q.oz); A.main('terpental', { dari: .30, masuk: [.06, .08, 2], akar: .45 }); A.rebah = 1; G.st = 'jatuh'; G.fase = 0; G.stT = 0; G.debu(A.x, A.z, 1.5, A.hd); this.tetes(A.x, A.y + .1, A.z, .8, { v: [1, 5], up: [1, 4] }); G.guncang(.6); G.snd.jatuhan?.(1.1); this.o.darat?.(q); if (G.hp <= 0) G.tamat(this.siapa); return false; }

  // ---- picture by picture
  tick(dt) {
    if (!this.p) return; const G = this.G, p = this.p;
    if (this.f === 'panggil') { const a = this.tS; this.tS += dt * this.lj; const b = this.tS; if (a < .10 && b >= .10) { /* what he held is gone; it comes back as water */ this.q.gaib = 1; const c = p.gC, T_ = this.lama; this.tetes(c.x, c.y, c.z, .8, { r: [0, .06], h: [-.9, 1.3], v: [.3, 2.2], up: [-1, 1.5], umur: .6 }); this.cincin(2, p.x, p.z, { r: [0, 5.5], umur: 9, terang: 1.1, a: .7, warna: [[0, 0, 0], [.035, .045, .05]] }); this.cincin(3, p.x, p.z, { r: [0, 5], umur: 1.8, warna: [[.75, .88, .94], [1, 1, 1]], a: .5 }); this.tetes(p.x, p.y, p.z, 1, { r: [.6, 3.4], v: [-.8, .4], up: [1.5, 4.2], pusar: 1.6, umur: .9, jeda: .5, terus: T_ * .7 }); this.kabut(p.x, p.y, p.z, .3, { r: [.8, 3], h: [0, .2], pusar: 1.2, jeda: .8, terus: T_ * .75, sz: [.7, 1.6] }); } if (a < 1.12 && b >= 1.12) { const c = p.gC, O = G.O; this.kit.layar.kilas(c.x - O.x, c.y + .9 - O.y, c.z - O.z, 1.5, BIRU, 1.8, .24); this.bunyi('jadi'); G.guncang(.3); } if (b >= 1.62) this.f = 'siap'; }
    if (this.f === 'lompat') { const t = this.ke; p.mau = Math.atan2(t.x - p.x, -(t.z - p.z)); p.belok = 7; if (!this.pecik && p.t >= .24) { this.pecik = 1; this.cipratan('mahkota', p.x, p.y, p.z, p.hd, .95, { laju: 1.15 }); this.cincin(0, p.x, p.z, { r: [.3, 3.8], lebar: 1.1, tinggi: .24, umur: .5, warna: AIRC, a: .85 }); G.guncang(.45); G.debu(p.x, p.z, 1.2, p.hd); } if (p.t >= LEPAS) this.lempar(); }
    { const q = this.terbang; if (q) { q.t += dt; if (q.t >= TERBANG) { this.terbang = null; this.hantam(); } } }
    { const k = this.kolom; if (k) {
      const a = k.t; k.t += dt * k.laju; const kini = q => a < q && k.t >= q; if (k.t > .07 && k.t < (this.o.aku ? 1.95 : .85)) this.saring(lerp(1.1, JARI, smooth(.08, .55, k.t))); if (this.o.aku && k.t > .16 && k.t < 1.85) for (const m of this.korban()) { /* in his hands it draws in everybody round about */ const q = m.p, dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || .01; if (d > 9.5 || d < 1.6 || m.st === 'film' || this.L.some(v => v.m === m)) continue; if ((m.srT ?? -9) < G.t - .55) { m.srT = G.t; this.o.seret?.(m, -dx / d, -dz / d); } const v = 8.5 * smooth(.16, .6, k.t) * dt; q.x -= dx / d * v; q.z -= dz / d * v; } if (k.t > .5 && k.t < PECAH) for (const m of this.korban()) { /* a wall of it: it does not let anybody through */ const q = m ? m.p : G.aku; if (this.L.some(v => v.p === q) || !m && G.st === 'bos') continue; const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || .01; if (d < 2.75) { q.x += dx / d * (2.75 - d) * .5; q.z += dz / d * (2.75 - d) * .5; q.dorong(dx / d, dz / d, 5 * dt); } }
      if (kini(PECAH - .80)) this.o.tegang?.(k); if (kini(PECAH)) { this.ombak = { t: 0, r: 2.3, kena: new Set() }; this.bunyi('pecah', k); G.K.buzz?.(50); this.kit.layar.redup(Math.max(.40, this.gelapD), 2.5); if (!G.bidik) G.pelan(.45, .20); this.o.pecah?.(k); } if (kini(PECAH + .55)) { this.kit.layar.redup(this.gelapD, 1.6); this.o.reda?.(k); if (this.q.gaib && this.o.boleh?.() !== false) { this.pulang_ = { t: 0, a: V3(k.x, k.y + 1.0, k.z), D: V3(0, 1, 0) }; this.bunyi('naik2'); } } if (k.t > PECAH + 1.5) this.kolom = null; } }
    for (let i = this.L.length - 1; i >= 0; i--) { const q = this.L[i]; if (!(q.lepas ? !q.m && this.jatuhkan(q, dt) : this.kolom && this.bawa(q, dt))) this.L.splice(i, 1); }
    { const o = this.ombak; if (o) { o.t += dt; const u = Math.min(1, o.t / .85), r = 2.4 + 8.1 * (1 - (1 - u) ** 2.4), k = this.kolom; if (k) for (const m of this.korban()) { const q = m ? m.p : G.aku, dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || .01; if (o.kena.has(m) || d <= o.r - .35 || d > r || d > 6.2 || this.L.some(v => v.p === q) || (m ? !m.hidup || m.st === 'film' || m.st === 'melayang' : G.st === 'bos')) continue; o.kena.add(m); this.o.ombak?.(m, dx / d, dz / d, d); } o.r = r; if (u >= 1) this.ombak = null; } }
    { const q = this.pulang_; if (q) { q.t += dt; if (q.t >= .46) { this.pulang_ = null; this.o.kembali?.(); if (this.o.boleh?.() !== false) { this.q.gaib = 0; G.snd.ambil?.('besi', G.pan(p)); this.tetes(p.gC.x, p.gC.y, p.gC.z, .7, { r: [0, .1], h: [-.5, 1], v: [.5, 3.5] }); } } } }
    { /* a row of spouts that runs along the ground to where he stood */ const b = this.baris; if (b && (b.t -= dt) <= 0) { b.t += .105; const r = 1.5 + 1.35 * b.i, x = b.x + b.dx * r, z = b.z + b.dz * r; if (++b.i > b.n || G.K.T.d(x, z) < .3) this.baris = null; else { const y = this.tanah(x, z); this.cipratan('mahkota', x, y, z, b.i * 1.7, .72 + .05 * b.i, { laju: 1.5 }); this.tetes(x, y, z, .5, { r: [.1, .5], v: [.4, 2], up: [3, 7], umur: .9 }); this.cincin(0, x, z, { r: [.2, 1.7], lebar: .6, tinggi: .16, umur: .34, warna: AIRC, a: .8 }); G.guncang(.28); this.bunyi('cipak', { x, z }); for (const m of this.korban()) { const q = m ? m.p : G.aku; if (!b.kena.has(m) && Math.hypot(q.x - x, q.z - z) < 1.05) { b.kena.add(m); this.o.semburan?.(m, b.dx, b.dz); } } } } }
  }
  // iron again, but wet: what a blow with it leaves behind. n: which
  mendarat(n) {
    const p = this.p; if (!n.s || !this.ada) return; const G = this.G, h = p.batang(p.sj.s.depan * .92, E3), sn = Math.sin(p.hd), cs = Math.cos(p.hd), x = h.x, z = h.z, g = this.tanah(x, z);
    if (n.c === 'tri5') { this.cipratan('mahkota', x, g, z, p.hd, 1.15, { laju: 1.2 }); this.cincin(0, x, z, { r: [.3, 4.2], lebar: 1.3, tinggi: .30, umur: .5, warna: AIRC, a: .9 }); this.tetes(x, g, z, 1, { r: [.1, .8], v: [1.5, 6], up: [2.5, 7], umur: .95 }); this.kabut(x, g, z, .4, { r: [.2, 1.2], v: [1.5, 4] }); G.guncang(.8); this.bunyi('cipak'); if (this.bab > 0) this.baris = { x, z, dx: sn, dz: -cs, i: 0, n: 5 + this.bab, t: .10, kena: new Set() }; }
    else if (n.id === 'tri4.0' || n.id === 'tri3.2' || n.id === 'tri2.1' || n.id === 'tri6.1') { this.cipratan('sayap', p.x + sn * .9, p.y, p.z - cs * .9, p.hd, .62 + .14 * this.bab, { laju: 1.5, vx: sn * 2.2, vz: -cs * 2.2 }); this.tetes(x, h.y, z, .7, { arah: p.hd, busur: 1.6, v: [3, 8], up: [0, 3.5] }); this.bunyi('cipak'); }
    else this.tetes(x, h.y, z, .35, { arah: p.hd, busur: 1.8, v: [1.5, 5.5], up: [0, 2.6], umur: .5 });
  }

  // ---- and what it looks like, after everybody has taken his pose. bertarung: he is in the middle of a blow
  rupa(dt, O, bertarung) {
    if (!this.p) return; const p = this.p, G = this.G, M = this.M, tr = M.tri, C = E1, D = E2, gelap = this.kit.layar.kini; let ada = 0;
    if (this.surut > 0) this.surut = Math.max(0, this.surut - dt); { const q = M.panggil.L[0]; if (q.O && (this.f === 'panggil' || this.f === 'siap')) { q.O.x = p.x - O.x; q.O.y = p.y - O.y; q.O.z = p.z - O.z; q.O.yaw = p.hd; q.O.besar = p.sc; q.O.gelap = gelap; q.O.kabur = 1; } else if (q.O) { q.O.kabur = this.surut / .28; if (this.surut <= 0) { q.O = null; q.a.habis(); } } }
    if (this.f === 'panggil' && this.tS > .12 || this.f === 'siap' || this.f === 'lompat') { const t = this.f === 'panggil' ? this.tS : 9; C.copy(p.gC).sub(O); tr.taruh(C, p.gD, G.t, 1.16, clamp((t - .28) / .95, 0, 1), 1 - smooth(1.0, 1.45, t), 1); ada = 1; }
    else if (this.terbang) { const q = this.terbang, u = Math.min(1, q.t / TERBANG); D.subVectors(q.b, q.a).normalize(); C.lerpVectors(q.a, q.b, u).sub(O); tr.taruh(C, D, G.t, 1.24, 1, .25, 1, .4 + .6 * u); ada = 1; }
    else if (this.lemparan) { const w = this.lemparan; tr.taruh(C.copy(w.c).sub(O), w.D, G.t, 1.22, 1, .20, 1, w.f === 1 ? .85 : .2); ada = 1; }
    else if (this.pulang_) { const q = this.pulang_, u = clamp(q.t / .46, 0, 1), e = u * u * (3 - 2 * u); C.lerpVectors(q.a, p.gC, e); C.y += 1.7 * Math.sin(Math.PI * u); if (dt > 0) { if (q.k) { D.subVectors(C, q.k); if (D.lengthSq() > 1e-6) q.D.lerp(D.normalize(), .35).normalize(); } (q.k ??= V3()).copy(C); } D.copy(q.D).lerp(p.gD, smooth(.72, 1, u)).normalize(); C.sub(O); tr.taruh(C, D, G.t, 1.1, 1, .5 * (1 - u), 1, .7 * (1 - u)); ada = 1; }
    else if (this.ada && !p.rebah || this.ada && !this.o.aku) { /* iron, with water running over it */ const n = p.nd, k = bertarung && n?.s && !p.anc ? smooth(n.hit - .16, n.hit - .04, p.t) * smooth(n.hit + .26, n.hit + .08, p.t) : 0; this.ek = damp(this.ek || 0, k * (n?.c === 'tri1' || n?.c === 'tri5' ? .75 : .35), 22, dt); C.copy(p.gC).sub(O); tr.taruh(C, p.gD, G.t, 1.02, 1, .10 + .25 * k, .58 + .3 * k, this.ek); ada = 1; }
    if (!ada && tr.m.visible) tr.habis();
    { const S = G.suluh, k = this.kolom, q = this.terbang || this.pulang_ || this.lemparan; if (k && k.t < PECAH + .5) { const u = smooth(0, 1.0, k.t); this.lampu = G.sihirT = 1; S.nyala(k.x - O.x, k.y + .3 - O.y, k.z - O.z, .6 + 6.5 * u, CAH, k.t < PECAH ? 5.2 + 2.6 * Math.exp(-k.t * 5) : 2.4, 12); } else if (this.f === 'panggil' || this.f === 'siap') { this.lampu = G.sihirT = 1; S.nyala(p.gC.x - O.x, p.y + .5 - O.y, p.gC.z - O.z, 1.8, CAH, 1.0 + 2.0 * smooth(.3, 1.2, this.tS), 6); } else if (this.f === 'lompat' || q) { this.lampu = G.sihirT = 1; S.nyala(C.x, C.y - .3, C.z, .6, CAH, 2.6, 16); } else if (this.lampu) this.lampu = G.sihirT = 0; }
  }
}
void T; void U; void acak;
