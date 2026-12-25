// The champions. Five of them hold the street, each with a weapon of his own and one attack that fills the whole picture. What they share is here: how hard they are to stop, when the big one is due, how they walk in and how it is
// filmed. And the first of them, the Pawang Hujan, who has the water.
import { T, U, V3, clamp, damp, lerp, smooth, tex } from './gfx.js';
import { DEV } from './device.js';
import { JN as J, pic, bentuk } from './sosok.js';
import { wrap } from './net.js';
import { Gerak } from './orang.js';
import { Kit } from './sihir.js';
import { Pusaran, TriAir, Ciprat, ambilAir, PECAH } from './pusaran.js';
import { Matel, Raga, SIFAT, DAYA, JANGKAU } from './laga.js';

const DIR = new URL('../assets/', import.meta.url).href, json = f => fetch(DIR + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }), acak = (a, b) => a + Math.random() * (b - a), pilih = L => L[Math.floor(Math.random() * L.length)], E1 = V3(), E2 = V3(), E3 = V3(), kecil = DEV.safe || DEV.lite;
Object.assign(DAYA, { 'tri1.0': [11, 16, 1.0, 1.5], 'tri1.1': [13, 18, 1.1, 1.9], 'tri2.0': [12, 18, 1.1, .8], 'tri2.1': [15, 24, 1.3, 2.0], 'tri3.0': [11, 16, 1.05, 1.0], 'tri3.1': [11, 16, 1.05, 1.0], 'tri3.2': [20, 32, 1.5, 2.4], 'tri4.0': [20, 34, 1.5, 2.2], 'tri5.0': [28, 50, 1.7, 2.2], 'tri6.0': [14, 22, 1.25, 1.6], 'tri6.1': [22, 36, 1.5, 3.0] });
Object.assign(JANGKAU, { 'tri1.0': 1.7, 'tri2.0': 1.5, 'tri3.0': 1.5, 'tri4.0': 1.6, 'tri5.0': 4.6, 'tri6.0': 1.9 });
SIFAT.jawara_air = { sabar: 3, hp: 3000, seim: 980, cepat: 1, aba: .56, jeda: [.0, .35], teguh: 1.7, elak: .20, blok: .30, berat: .42, r: 2.9, pola: [['lurusB.0'], ['kait1.0', 'kait1.1'], ['dor2.0', 'dor2.1', 'dor2.2'], ['dorongK.0'], ['sabitB.0', 'putarT.0']] };

// who they are. pola: what he does in one go. d: how far off the other one is, b: from which part of the fight on
export const BOS = {
  jawara_air: { nama: 'Pawang Hujan', gelar: 'Jawara Air', senjata: 'trisula', sakti: 'Pusaran', warna: '#7fd4ff', pola: [
    { L: ['tri1.0', 'tri1.1'], d: [0, 4.2] }, { L: ['tri2.0', 'tri2.1'], d: [0, 3.8] }, { L: ['tri3.0', 'tri3.1', 'tri3.2'], d: [0, 3.8] }, { L: ['tri4.0'], d: [0, 3.4] }, { L: ['!tri5.0'], d: [2.6, 99] }, { L: ['tri1.0', 'tri2.1'], d: [0, 4.2] },
    { L: ['tri6.0', 'tri6.1'], b: 1, d: [0, 4] }, { L: ['tri1.0', 'tri1.1', 'tri4.0'], b: 1, d: [0, 4.2] }, { L: ['tri2.0', 'tri2.1', '!tri5.0'], b: 1, d: [0, 3.8] },
    { L: ['tri3.0', 'tri3.1', 'tri3.2', 'tri6.0', 'tri6.1'], b: 2, d: [0, 3.8] }, { L: ['tri4.0', '!tri5.0'], b: 2, d: [0, 3.6] },
  ] },
};

// ---------------------------------------------------------------- everything one of them needs, before he comes. G: the fight, k: who
const SIAP = {};
export const siapkan = (G, k, bilang) => SIAP[k] ??= (async () => {
  const g = G.K.g, n = 8; let m = 0; const s = p => p.then(v => { bilang?.(++m / n); return v; }); await G.load(); G.build(); const [d, ia, ir, ib, jt, ...air] = await Promise.all([s(json(k + '.json')), s(pic(k + '_a.webp', kecil)), s(pic(k + '_r.webp', kecil)), s(pic(k + '_b.webp', kecil)), s(json('jurus_trisula.json')), s(ambilAir('pusaran')), s(ambilAir('panggil')), s(ambilAir('sayap')), ambilAir('mahkota')]);
  G.jurus.tambah(jt); const rest = d.rest.map(q => V3(...q)), all = [], r = G.R[k] = new Raga(g, bentuk(d), { name: 'matel', vehicle: true, orang: { a: tex(ia, { srgb: true, clamp: true, aniso: 8 }), r: tex(ir, { clamp: true, aniso: 4 }), pudar: 1, lipat: { b: tex(ib, { clamp: true, aniso: 2 }), kain: G.kd, ks: d.ks, dm: d.dm, lk: { value: new Float32Array(24) } } } }, d.sc, rest, d.lk); r.jalan = new Gerak(G.gk.jalanL, d.rest); r.lari = new Gerak(G.gk.lariL, d.rest); all.push(...r.meshes);
  if (!G.kit) { G.kit = new Kit(g, G.suluh); G.kit.guncang = q => G.guncang(q); all.push(...G.kit.meshes); } const M = { kolom: new Pusaran(G.kit, air[0]), panggil: new Ciprat(g, air[1], 1, { diam: 1 }), sayap: new Ciprat(g, air[2], 2), mahkota: new Ciprat(g, air[3], 5), tri: new TriAir(g) }; for (const q of [M.kolom, M.panggil, M.sayap, M.mahkota]) G.kit.anak.add(q); G.kit.anak.add({ tick() { }, habis: () => M.tri.habis() }); for (const q in M) all.push(...M[q].meshes);
  (G.sihir ??= {})[k] = M; (G.kelas ??= {})[k] = Air; G.bk_ = new Bidik(G); for (const m of [...Object.values(G.R).flatMap(q => q.meshes), ...G.benda.meshes, ...G.K.s.meshes]) m.renderOrder = Math.max(m.renderOrder, 53); G.snd.airSiap?.(); await Promise.resolve(g.late(all)); return true;
})().catch(e => { delete SIAP[k]; throw e; });

// ---------------------------------------------------------------- the camera when it leaves his shoulder: shot after shot. p, l: the eye and what it looks at, [right, ahead, up] from a place and a heading, from the first to the last moment of the shot
export class Bidik {
  constructor(G) { this.G = G; this.L = null; this.C = { x: 0, y: 0, z: 0, hd: 0 }; this.a = V3(); this.b = V3(); }
  // di: { x, y, z, hd } or a function that writes it; usai: when it is over
  mulai(L, di, o = {}) { this.L = L; this.di = di; this.i = 0; this.t = 0; this.o = o; this.w = 1; this.G.bidik = this; this.potong(); return this; }
  potong() { this.G.K.g.cut = true; }
  langkah(dt) { if (!this.L) return; this.t += dt; const S = this.L[this.i]; if (this.t >= S.T) { this.t -= S.T; if (++this.i >= this.L.length) { this.lepas(); return; } if (!this.L[this.i].sambung) this.potong(); this.L[this.i].awal?.(); } }
  lepas() { if (!this.L) return; this.L = null; if (this.G.bidik === this) this.G.bidik = null; this.potong(); const u = this.o.usai; this.o = {}; u?.(); }
  mata(C, O) {
    const S = this.L?.[this.i]; if (!S) return; const P = typeof this.di === 'function' ? this.di(this.C) : this.di, u = clamp(this.t / S.T, 0, 1), e = S.pel ? 1 - (1 - u) ** S.pel : u * u * (3 - 2 * u), sn = Math.sin(P.hd), cs = Math.cos(P.hd), k = S.sisi ?? 1, di = (q, o) => o.set(P.x + cs * q[0] * k + sn * q[1], P.y + q[2], P.z + sn * q[0] * k - cs * q[1]), mix = (q, o) => { di(q[0], E1); di(q[1] || q[0], E2); return o.lerpVectors(E1, E2, e); }, a = mix(S.p, this.a), b = mix(S.l, this.b), T_ = this.G.K.T; a.y = Math.max(a.y, T_.h(a.x, a.z) + .16);
    const g = (this.G.K.guncang || 0) ** 2 * .10, t = this.G.K.game.t * 41; a.x += g * Math.sin(t); a.y += g * Math.sin(t * 1.3 + 1); a.z += g * Math.cos(t * .9); const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; C.position.set(a.x - O.x, a.y - O.y, a.z - O.z); C.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), -Math.atan2(dx, -dz), S.r ? lerp(S.r[0], S.r[1] ?? S.r[0], e) : 0, 'YXZ'); C.fov = lerp(S.f[0], S.f[1] ?? S.f[0], e) * (C.aspect > 1 ? .80 : 1);
  }
}
// a heading for the eye, round x, z, from which nothing stands in the way for r metres: the one nearest to th
export const lega = (G, x, z, th, r) => { const T_ = G.K.T; let b = th, k = -1; for (let i = 0; i < 16; i++) { const a = th + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * .38; let d = r; for (let q = 1; q <= r; q += .6) if (T_.d(x + Math.sin(a) * q, z - Math.cos(a) * q) < .35) { d = q; break; } const s = d / r - .035 * i; if (s > k) { k = s; b = a; } } return b; };

// ---------------------------------------------------------------- what they have in common
const DIAM = { muncul: 0, kuasai: 0, lompat: .25 }; // how much his eyes follow the other one while he is at that
export class Jawara extends Matel {
  constructor(G, jenis, i) { super(G, jenis, i); this.bos = 1; this.bo = BOS[jenis]; this.M = G.sihir[jenis]; this.kit = G.kit; }
  mulai(x, z, hd) { super.mulai(x, z, hd); const s = SIFAT[this.jenis]; this.s = { ...s, hp: s.hp * (this.G.o.tebal || 1) }; this.hp = this.s.hp; this.bab = 0; this.sakti = 0; this.akhirnya = 0; this.utang = 0; this.sakT = acak(13, 17); this.tabah = this.tabahM = 1; this.q = null; this.pus = this.G.benda.baru(this.bo.senjata); this.G.beri(this.p, this.pus); this.p.baru = null; return this; }
  pilihPola() { const d = this.d ?? 3, ada = this.p.sj?.s.pusaka; if (!ada) { const q = pilih(this.s.pola.filter(q => q !== this.dulu)); return this.dulu = q; } const L = this.bo.pola.filter(q => (q.b ?? 0) <= this.bab && d >= q.d[0] && d <= q.d[1] && q !== this.dulu), q = pilih(L.length ? L : this.bo.pola); this.dulu = q; return q.L; }
  // how much he has already lost decides how he goes on, and at each of the two marks the big one is due
  atur(dt) {
    const G = this.G, k = this.hp / this.s.hp, b = k < .33 ? 2 : k < .66 ? 1 : 0; if (b > this.bab) { this.bab = b; this.utang = 1; G.pesan('babak', this); } if (b === 2 && k < .24 && !this.utang && !this.sakti && this.pernah >= 2) this.akhirnya = 1; if (this.sakti || G.mati || G.akhir) return; if ((this.sakT -= dt) < 0) this.utang = 1;
    if (this.utang && this.hp > 0 && (this.st === 'kitar' || this.st === 'pulih') && this.p.sj?.s.pusaka && !G.pam && G.film.on !== 1 && !G.bidik && G.st !== 'jatuh' && G.st !== 'oleng' && G.st !== 'bos' && (!G.giliran || G.giliran === this)) { this.utang = 0; this.sakT = acak(21, 28) - 4 * this.bab; this.pernah = (this.pernah || 0) + 1; this.mulaiSakti(); }
  }
  // blows while he calls it up: enough of them and it comes to nothing
  luka_(l) { if (this.sakti === 1 && (this.tabah -= l) <= 0) this.patahSakti(); }
  get gagal() { return this.sakti === 1 ? clamp(this.tabah / this.tabahM, 0, 1) : -1; }
  // back on his feet he clears the room round him first
  ledak() { }
  // three in a row and he has had enough: he goes for it himself, or steps back to get his length again
  sikapi() {
    this.sibukT = .35; if (this.sakti || this.kebal > 0 || !['kitar', 'pulih', 'kena', 'tangkis'].includes(this.st)) return; const G = this.G, p = this.p, u = Math.random(), s = this.s, pin = .8 + .2 * (G.lv ?? 1); if (this.runtun >= s.sabar) { this.runtun = 0; this.kena = 0; if (u < .30 * pin && p.main('hindarB', { masuk: [.05, .07], akar: .9, laju: 1.12 })) { this.ke('elak'); this.kebal = .34; this.balik = 1; } else if (u < .48) { p.siaga(.07); this.ke('tangkis'); this.tahanN = 0; p.jaga = .7; this.lama = .45; this.balik = 1; } else { this.balik = 0; if (G.giliran === this) G.giliran = null; G.rebut(this, 1); } return; }
    if (this.st === 'kena') return; if (u < s.elak * .5 * pin) { if (p.main(pilih(['hindarB', 'hindarKi', 'hindarKa']), { masuk: [.06, .08], akar: .85, laju: 1.12 })) { this.ke('elak'); this.kebal = .34; this.balik = 1; } } else if (u < (s.elak * .5 + s.blok * .5) * pin) { if (this.st !== 'tangkis') { p.siaga(.08); this.ke('tangkis'); this.tahanN = 0; } p.jaga = Math.max(p.jaga, .5); this.lama = acak(.4, .7); this.balik = 1; }
  }
  step(dt) { if (this.st === 'jatuh' && this.fase === 2) { this.kebal = Math.max(this.kebal, .3); if (!this.ldk && this.p.t > this.p.c.T * .52) { this.ldk = 1; this.ledak(); } } else if (this.st !== 'jatuh') this.ldk = 0; if (this.hidup && !this.G.damai) this.atur(dt); if (this.p.beku <= 0) this.aksi(dt); super.step(dt); if (this.st in DIAM) this.p.lihatK = DIAM[this.st]; }
  gambar(dt, O, cam) { super.gambar(dt, O, cam); this.rupa(dt, O); }
  aksi() { } rupa() { } mulaiSakti() { } patahSakti() { this.sakti = 0; }
  get sibuk() { return super.sibuk || this.st === 'mundur' || this.st === 'panggil' || this.st === 'lompat'; }
  // his weapon falls with him, and nobody else picks it up
  ko(dx, dz, k) { const q = this.pus; super.ko(dx, dz, k); this.sakti = 0; this.kit.layar.redup(0, 2); if (q) { if (this.p.sj === q) { this.p.sj = null; q.gaib = 0; q.lepas(dx * 1.4 + acak(-.6, .6), 2.2, dz * 1.4 + acak(-.6, .6), .5); } else q.gaib = 1; } }
  // he walks into the picture, and until he is done nobody moves. A tap and it is over sooner. selesai: then it begins
  masukLah(selesai) { const G = this.G, A = G.aku, p = this.p; if (G.mode !== 'siaga') G.masuk(); this.ke('muncul'); this.tM = 0; this.selesaiM = selesai; G.jedaG = 99; G.st = 'bos'; G.stT = 0; G.ronta = 0; G.peranBos = () => { A.wx = A.wz = 0; A.mau = Math.atan2(p.x - A.x, -(p.z - A.z)); A.lihatK = .8; }; this.adegan?.(); }
  mulaiLah() { const G = this.G, f = this.selesaiM; if (this.st !== 'muncul') return; if (G.bidik) G.bidik.lepas(); G.peranBos = null; G.st = 'bebas'; G.stT = 0; G.jedaG = .7; this.ke('kitar'); this.siap = .2; this.selesaiM = null; this.G.S && (this.G.S.s = undefined); G.pesan('mulai', this); f?.(); }
}

// ---------------------------------------------------------------- Pawang Hujan. What he throws is not iron any more by the time it leaves his hand
const PANGGIL = 1.62, /* s he calls */ LEPAS = .80, TERBANG = .20, KUNCI = .17, JARI = 2.45, AIRC = [[.92, .98, 1], [.42, .72, .80]], BIRU = [.30, .72, 1], CAH = [.34, .74, 1], MERAH = [[1, .16, .06], [1, .50, .22]];
export class Air extends Jawara {
  mulai(x, z, hd) { super.mulai(x, z, hd); this.warnaP = -1; this.lebarP = .24; this.hj = null; this.gelapD = lerp(.30, .10, U.uNight.value); this.kolom = this.ombak = this.lempar_ = this.pulang_ = null; this.baris = null; this.tS = 0; return this; }
  // head down, the shaft beside him; down it comes on the stones, and only then does he look up
  adegan() { const p = this.p, G = this.G; this.hujan(); p.main('triM', { masuk: [.01, .01] }); p.baru = null; p.L.t = 1e9; const sisi = this.sisiM = 1; this.kit.layar.redup(this.gelapD, 9); G.bk_.mulai([{ T: 1.02, sisi, p: [[1.05, 2.05, .26], [.92, 1.80, .32]], l: [[.30, .06, .50], [.32, .06, .46]], f: [41, 38] }, { T: 1.34, sisi, p: [[-.42, 1.95, 1.22], [-.20, 1.22, 1.52]], l: [[.08, 0, 1.50], [.03, 0, 1.70]], f: [38, 34], r: [.03, 0] }, { T: 1.62, sisi, p: [[-1.7, 3.5, .52], [-1.0, 4.5, .95]], l: [[0, 0, 1.15], [0, 0, 1.25]], f: [54, 50], pel: 2 }], { x: p.x, y: p.y, z: p.z, hd: p.hd }, { film: 1 }); }
  tampil(dt) {
    const G = this.G, p = this.p, a = this.tM, b = this.tM = a + dt, kini = q => a < q && b >= q; p.mau = p.hd; if (kini(.56)) { const c = p.batang(-p.sj.s.belakang, E3), x = c.x, z = c.z, y = this.tanah(x, z); this.cincin(0, x, z, { r: [.1, 3.4], lebar: 1.0, tinggi: .16, umur: .6, warna: AIRC, a: .9 }); this.cincin(3, x, z, { r: [0, 5], umur: 1.9, warna: [[.75, .88, .94], [1, 1, 1]], a: .7 }); this.cincin(2, x, z, { r: [0, 6], umur: 60, terang: 1.1, a: .7, warna: [[0, 0, 0], [.035, .045, .05]] }); this.tetes(x, y, z, 1, { r: [0, .15], v: [.6, 3.6], up: [1.4, 4.4], umur: .9 }); G.guncang(.7); G.snd.air?.('cipak', 0); G.snd.jatuhan?.(1.2); G.K.buzz?.(30); }
    if (kini(2.36)) { G.pesan('bos', this); p.main('tri6', { masuk: [.10, .14], dari: .10, laju: .92 }); G.snd.air?.('loncat', 0); } for (const [q, n] of [[2.36 + .38, 'tri6.0'], [2.36 + .71, 'tri6.1']]) if (kini(q)) this.mendarat(G.jurus.n[n]); if (b > 3.94 || G.ronta && b > .5) this.mulaiLah();
  }
  // rain of his own, wherever the two of them go
  hujan() { const G = this.G, K = G.K; if (this.hj) return; this.hj = [0, 1, 2, 3].map(i => { const q = this.kit.tabur.mulai('tetes', 0, 0, 0, { arah: i * 1.7, r: [.3 + i * .4, 8 + i], h: [6.2, 8.8], v: [0, .15], up: [-9.6, -7.8], g: 0, seret: .02, sz: [.0032, .0052], ulur: .055, umur: 1.35, jeda: 1.35, terus: 1e7, a: .50 }); q.ikut = o => { o.x = K.x - G.O.x + 1.6 * Math.sin(i * 1.9); o.y = K.T.soft(K.x, K.z) - G.O.y; o.z = K.z - G.O.z + 1.6 * Math.cos(i * 1.9); q.u.uK.value.w = o.y; }; return q; }); }
  reda() { for (const q of this.hj || []) { q.ikut = null; q.akhir = 0; q.t = 1; q.u.uL.value.y = .01; } this.hj = null; }

  // ---- the pieces of it: somebody else may want them too
  tanah(x, z) { return this.G.K.T.soft(x, z); }
  tetes(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('tetes', x - O.x, y - O.y, z - O.z, { n, v: [1, 5], up: [1, 5], sz: [.010, .034], ulur: .014, umur: .7, seret: .8, lantai: this.tanah(x, z) - O.y, ...o }); }
  kabut(x, y, z, n, o = {}) { const O = this.G.O; this.kit.tabur.mulai('kabut', x - O.x, y - O.y, z - O.z, { n, v: [.6, 2.4], up: [.2, 1.1], g: 0, seret: 1.8, sz: [.4, 1.0], umur: .8, a: .15, ...o }); }
  cincin(j, x, z, o) { const O = this.G.O; return this.kit.cincin.mulai(j, x - O.x, this.tanah(x, z) - O.y, z - O.z, o); }
  cipratan(jenis, x, y, z, yaw, besar, o) { const O = this.G.O; return this.M[jenis].mulai(x - O.x, y - O.y, z - O.z, yaw, besar, o); }

  // ---- the big one
  mulaiSakti() { const G = this.G, p = this.p, A = G.aku; G.giliran = this; if (this.d < 4.4) { const th = Math.atan2(A.x - p.x, -(A.z - p.z)), r = 5.2 - this.d; this.ke('mundur'); this.sakti = 2; p.main('hindarB', { masuk: [.07, .09], akar: 0, tarik: { x: -Math.sin(th) * r, z: Math.cos(th) * r, t: .40, p: 1.8 } }); p.lom = { t0: 0, t1: .38, h: .34 }; G.debu(p.x, p.z, .9, th); } else this.panggil(); }
  panggil() { const G = this.G, p = this.p; this.ke('panggil'); this.sakti = 1; this.tabah = this.tabahM = 75 + 20 * (G.lv ?? 1); this.tS = 0; this.basah_ = 0; p.main('triP', { masuk: [.18, .24] }); this.T_ = PANGGIL * lerp(1, G.L.aba, .6); this.kit.layar.redup(.80, 3.4); G.pesan('sakti', this); G.snd.air?.('naik', G.pan(p)); G.celoteh(['g6'], this, .9); this.M.panggil.mulai(0, 0, 0, 0, 1, { laju: 1 }); this.surut = 0;
    if (this.pernah === 1 && G.mode === 'siaga' && !G.kebal) { /* the first time one is shown what it is, and nobody can do anything about it */ this.tabah = this.tabahM = 1e9; const A = G.aku; G.st = 'bos'; G.stT = 0; G.peranBos = () => { A.wx = A.wz = 0; A.mau = Math.atan2(p.x - A.x, -(p.z - A.z)); }; A.siaga(.2); const th = Math.atan2(A.x - p.x, -(A.z - p.z)); p.hd = p.mau = th; G.bk_.mulai([{ T: this.T_ + .02, p: [[-1.55, 3.1, .46], [-1.05, 2.55, .66]], l: [[.20, 0, 1.10], [.24, 0, 1.52]], f: [58, 54], r: [.05, .0] }], { x: p.x, y: p.y, z: p.z, hd: th }, { film: 1, usai: () => { if (G.st === 'bos' && !this.ps_) { G.st = 'bebas'; G.peranBos = null; } } }); } }
  // broken off: it all falls down round his feet
  patahSakti() { const G = this.G, p = this.p; this.sakti = 0; this.surut = .28; this.kit.layar.redup(this.gelapD, 3); if (this.pus) this.pus.gaib = 0; const c = p.gC; this.tetes(c.x, c.y, c.z, 1, { r: [0, .5], h: [-.6, .9], v: [.5, 4], up: [0, 3.5] }); this.tetes(p.x, p.y + 1, p.z, 1, { r: [.4, 1.4], h: [0, 1], v: [.3, 3], up: [0, 3] }); this.kabut(p.x, p.y + .4, p.z, .5, { r: [.2, 1.4] }); this.cincin(0, p.x, p.z, { r: [.4, 3.6], lebar: 1, tinggi: .2, umur: .5, warna: AIRC, a: .8 }); G.snd.air?.('jatuh', G.pan(p)); G.lepas(this); this.seim = 0; this.ke('oleng'); p.main('kenaB', { masuk: [.05, .06, 3], cermin: Math.random() < .5 }); G.pelan(.28, .45); G.snd.oleng?.(G.pan(p)); G.pesan('gagal', this); }
  lompat() { const G = this.G, p = this.p, A = G.aku; this.ke('lompat'); this.sakti = 2; p.main('triL', { masuk: [.08, .10] }); this.surut = .22; this.kit.layar.redup(.85, 6); this.tj = { x: A.x, z: A.z, kunci: 0 }; this.tanda = this.cincin(1, A.x, A.z, { r: [0, JARI + .25], umur: LEPAS + TERBANG + .04, terang: 1.25, warna: MERAH }); G.snd.bahaya?.(); G.snd.air?.('loncat', G.pan(p)); this.pecik = 0; }
  // it leaves his hand
  lempar() { const G = this.G, p = this.p, q = this.pus, t = this.tj; p.sj = null; q.st = 'gaib'; q.gaib = 1; const y = this.tanah(t.x, t.z); this.lempar_ = { t: 0, T: TERBANG, a: p.gC.clone().addScaledVector(p.gD, .3), b: V3(t.x, y + 1.0, t.z), y }; this.sakti = 0; G.snd.air?.('lempar', G.pan(p)); G.lepas(this); G.jedaG = 1.0; this.kit.layar.kilas(p.gC.x - G.O.x, p.gC.y - G.O.y, p.gC.z - G.O.z, 1.7, BIRU, 1.5, .16); this.tetes(p.gC.x, p.gC.y, p.gC.z, .5, { v: [2, 6] }); }
  // and strikes
  hantam() {
    const G = this.G, { x, z } = this.tj, y = this.tanah(x, z), O = G.O, A = G.aku; this.kolom = { x, z, y, t: 0, kena: 0 }; this.M.kolom.mulai(x - O.x, y - O.y, z - O.z, this.p.hd); G.snd.air?.('hantam', G.pan({ x, z })); G.guncang(1); G.K.kam.hentak(-.06, 6, .02); G.K.buzz?.(60); G.pelan(.30, .22); G.K.cipratAir?.(1); if (!G.mati && Math.hypot(A.x - x, A.z - z) < 1.15) this.tangkap();
    G.pilar = { x, z, r: 2.6 }; G.dekatM = 5.4; G.dongak = .08;
  }
  // whoever stands in it goes up with it
  tangkap() {
    const G = this.G, A = G.aku, k = this.kolom; if (G.mati || k.kena || G.film.on === 1) return; if (G.kebal) { if (!k.elak) { k.elak = 1; G.terjang(this, { l: 0, s: 0, k: 1, ux: 0, uz: 0 }); } return; } k.kena = 1; if (G.mode !== 'siaga') { G.K.gerak.stop(); G.masuk(); } G.pam = null; G.mau = null; if (G.pitaku) { G.pita.lepas(G.pitaku); G.pitaku = null; } if (G.sabitku) { G.sabit.lepas(G.sabitku); G.sabitku = null; } if (G.wp) G.pulangH?.(); G.st = 'bos'; G.stT = 0; G.ronta = 0; G.kombo = 0; G.sakit = 1; G.hp = Math.max(1, G.hp - 9 * G.L.luka); G.snd.erang?.(1, 0);
    this.ps = { t: 0, r: Math.max(.35, Math.hypot(A.x - k.x, A.z - k.z)), th: Math.atan2(A.x - k.x, -(A.z - k.z)), det: .4, jatuh: 0 }; A.main('melayang', { masuk: [.05, .07, 2.4] }); A.baru = null; A.L.t = 1e9; A.rebah = 1; A.ap = 0; A.vt = 0; A.px = A.pz = A.vx = A.vz = 0; G.peranBos = dt => this.diAir(dt); G.pesan('terjebak', this);
    // seen from behind the one who did it, small in front of what he has made
    const p = this.p, hd = Math.atan2(k.x - p.x, -(k.z - p.z)), d = Math.hypot(k.x - p.x, k.z - p.z), sisi = -1, /* so that one sees his raised fist */ th = lega(G, k.x, k.z, hd + Math.PI, d + 4.4), c = { x: k.x, y: k.y, z: k.z, hd: th + Math.PI }; G.bk_.mulai([
      { T: .46, sisi, p: [[2.3, -3.6, .42], [1.9, -4.4, .55]], l: [[0, 0, 1.4], [0, 0, 2.2]], f: [56, 64], r: [.08, .04], pel: 2 },
      { T: 1.45, sisi, p: [[.95, -(d + 4.4), .86], [.80, -(d + 3.7), .94]], l: [[.1, 0, 1.9], [.05, 0, 2.3]], f: [66, 63], r: [-.03, .0] },
      { T: 9, sisi, p: [[4.6, -9.6, 1.1], [3.2, -8.8, 1.5]], l: [[0, 0, 3.8], [0, 0, 3.0]], f: [62, 58] },
    ], c);
  }
  // round and round, up into it, until it bursts or he has fought his way out
  diAir(dt) {
    const G = this.G, A = G.aku, s = this.ps, k = this.kolom, K = G.K; s.t += dt; A.lihatK = 0; A.wx = A.wz = 0;
    if (!s.jatuh) {
      const u = smooth(.05, 1.5, s.t); s.r = damp(s.r, lerp(1.3, 2.62 + .16 * Math.sin(s.t * 3.1), smooth(.15, .9, s.t)), 6, dt); s.th += dt * lerp(4.2, 3.4, u); const x = k.x + Math.sin(s.th) * s.r, z = k.z - Math.cos(s.th) * s.r; A.x = damp(A.x, x, 14, dt); A.z = damp(A.z, z, 14, dt); A.ap = damp(A.ap, 3.0 * u + .35 * Math.sin(s.t * 4.3), 5, dt); A.hd = A.mau = wrap(A.hd + dt * (3 + 3.4 * u)); if (A.t > 1.05) A.t = .42; A.dada.v.x += Math.sin(s.t * 13) * 14 * dt; A.lengan[0].v.x += Math.cos(s.t * 9) * 30 * dt; A.lengan[1].v.x += Math.sin(s.t * 10) * 30 * dt;
      if ((s.det -= dt) < 0) { s.det = .42; G.hp = Math.max(1, G.hp - 3.2 * G.L.luka); G.sakit = 1; K.buzz?.(12); { const q = K.g.post?.uHurt; if (q) q.value = Math.max(q.value, .3); } } const lepas = G.ronta >= 7 && s.t > .7; if (lepas || !k || k.t >= PECAH) { s.jatuh = lepas ? 1 : 2; const l = lepas ? 6 : 17; G.hp = Math.max(0, G.hp - l * G.L.luka); G.seim = Math.min(G.seim, lepas ? 60 : 25); const ox = Math.sin(s.th), oz = -Math.cos(s.th); A.vt = lepas ? 1.5 : 3.6; A.px = A.pz = 0; A.dorong(ox, oz, lepas ? 5.5 : 7.5); s.ox = ox; s.oz = oz; A.t = .30; G.snd.erang?.(1, 0); G.nanti(.22, () => { if (G.bidik && G.st === 'bos') G.bidik.lepas(); }); if (lepas) { G.pesan('lolos', this); this.tetes(A.x, A.y + 1, A.z, 1, { v: [2, 6] }); G.pelan(.4, .3); } }
      return;
    }
    A.vt -= 15 * dt; A.ap += A.vt * dt; A.hd = A.mau = wrap(A.hd + dt * 2.4 * Math.exp(-s.t)); if (A.t > 1.2) A.t = 1.2;
    if (A.vt < 0 && A.ap < -.78) { A.darat(); G.peranBos = null; A.hd = A.mau = Math.atan2(-s.ox, s.oz); A.main('terpental', { dari: .30, masuk: [.06, .08, 2], akar: .45 }); A.rebah = 1; G.st = 'jatuh'; G.fase = 0; G.stT = 0; G.debu(A.x, A.z, 1.5, A.hd); this.tetes(A.x, A.y + .1, A.z, .8, { v: [1, 5], up: [1, 4] }); G.guncang(.6); G.snd.jatuhan?.(1.1); G.jedaG = 1.3; if (G.bidik) G.bidik.lepas(); if (G.hp <= 0) G.tamat(this); }
  }
  ledak() { const G = this.G, A = G.aku, p = this.p, dx = A.x - p.x, dz = A.z - p.z, d = Math.hypot(dx, dz) || .01; this.cipratan('mahkota', p.x, p.y, p.z, p.hd, 1.25, { laju: 1.3 }); this.cincin(0, p.x, p.z, { r: [.4, 4.6], lebar: 1.5, tinggi: .42, umur: .46, warna: AIRC, a: .95 }); this.tetes(p.x, p.y, p.z, 1, { r: [.4, 1], v: [3, 8], up: [2, 6] }); G.guncang(.55); G.snd.air?.('loncat', G.pan(p)); if (d < 2.7) G.terjang(this, { l: 6, s: 22, k: 1.05, ux: dx / d, uz: dz / d, dor: 5.5, jatuh: 0 }); }
  // it comes back to him when he wants it
  pulang() { const G = this.G, q = this.pus, k = this.kolom || this.tj; this.pulang_ = { t: 0, T: .46, a: V3(k.x, this.tanah(k.x, k.z) + 1.0, k.z), D: V3(0, 1, 0) }; G.snd.air?.('naik2', G.pan(this.p)); void q; }

  // ---- picture by picture: what it does to people
  aksi(dt) {
    const G = this.G, p = this.p, A = G.aku, th = Math.atan2(A.x - p.x, -(A.z - p.z));
    switch (this.st) {
      case 'mundur': p.mau = th; p.belok = 8; if (!p.c || p.t >= p.c.T - .05 || p.t > .46) this.panggil(); break;
      case 'panggil': { p.mau = th; p.belok = 2.4; const a = this.tS; this.tS += dt; if (a < .10 && this.tS >= .10) { /* what he held is gone; it comes back as water */ this.pus.gaib = 1; const c = p.gC; this.tetes(c.x, c.y, c.z, .8, { r: [0, .06], h: [-.9, 1.3], v: [.3, 2.2], up: [-1, 1.5], umur: .6 }); this.cincin(2, p.x, p.z, { r: [0, 5.5], umur: 9, terang: 1.1, a: .7, warna: [[0, 0, 0], [.035, .045, .05]] }); this.cincin(3, p.x, p.z, { r: [0, 5], umur: 1.8, warna: [[.75, .88, .94], [1, 1, 1]], a: .5 }); this.tetes(p.x, p.y, p.z, 1, { r: [.6, 3.4], v: [-.8, .4], up: [1.5, 4.2], pusar: 1.6, umur: .9, jeda: .5, terus: this.T_ - .5 }); this.kabut(p.x, p.y, p.z, .3, { r: [.8, 3], h: [0, .2], pusar: 1.2, jeda: .8, terus: this.T_ - .4, sz: [.7, 1.6] }); } if (a < 1.12 && this.tS >= 1.12) { const c = p.gC, O = G.O; this.kit.layar.kilas(c.x - O.x, c.y + .9 - O.y, c.z - O.z, 1.5, BIRU, 1.8, .24); G.snd.air?.('jadi', G.pan(p)); G.guncang(.3); } if (this.tS >= this.T_) this.lompat(); break; }
      case 'lompat': {
        const t = this.tj; p.mau = Math.atan2(t.x - p.x, -(t.z - p.z)); p.belok = 7; if (!this.pecik && p.t >= .24) { this.pecik = 1; this.cipratan('mahkota', p.x, p.y, p.z, p.hd, .95, { laju: 1.15 }); this.cincin(0, p.x, p.z, { r: [.3, 3.8], lebar: 1.1, tinggi: .24, umur: .5, warna: AIRC, a: .85 }); G.guncang(.45); G.debu(p.x, p.z, 1.2, p.hd); } if (p.t < LEPAS - KUNCI && !G.mati) { t.x = A.x + (A.lx || 0) * .10; t.z = A.z + (A.lz || 0) * .10; const o = this.tanda.u.uO.value; o.x = t.x - G.O.x; o.y = this.tanah(t.x, t.z) - G.O.y; o.z = t.z - G.O.z; }
        if (!this.lempar_ && this.sakti && p.t >= LEPAS) this.lempar(); if (!this.sakti && p.t >= p.c.T - .06) { p.main('stop', { masuk: [.26, .32], dari: .30, laju: .75 }); this.ke('kuasai'); } break; }
      case 'kuasai': { const k = this.kolom, t = this.tj; p.mau = Math.atan2(t.x - p.x, -(t.z - p.z)); p.belok = 6; p.lihatK = 0; if (p.t > 1.15) p.t = 1.15; if (!k || k.t > (k.kena ? PECAH + .35 : 1.9)) { p.siaga(.34); this.ke('kitar'); this.siap = .3; } break; }
      case 'muncul': this.tampil(dt); break;
    }
    { const q = this.lempar_; if (q) { q.t += dt; if (q.t >= q.T) { this.lempar_ = null; this.hantam(); } } }
    { const k = this.kolom; if (k) {
      const a = k.t; k.t += dt; const kini = q => a < q && k.t >= q, dx = A.x - k.x, dz = A.z - k.z, d = Math.hypot(dx, dz) || .01; if (!G.mati && !k.kena && k.t > .07 && k.t < .85 && d < lerp(1.1, JARI, smooth(.08, .55, k.t))) this.tangkap(); if (!k.kena && k.t > .5 && k.t < PECAH && d < 2.75 && G.st !== 'bos') { /* a wall of it: it does not let anybody through */ const f = 2.75 - d; A.x += dx / d * f * .5; A.z += dz / d * f * .5; A.dorong(dx / d, dz / d, 5 * dt); }
      if (kini(PECAH - .80)) { this.tandaP = this.cincin(1, k.x, k.z, { r: [0, 6.0], umur: .80, terang: 1.05, warna: MERAH, a: .8 }); G.snd.air?.('tegang', G.pan(k)); } if (kini(PECAH)) { this.ombak = { t: 0, r: 2.3 }; G.snd.air?.('pecah', G.pan(k)); G.K.buzz?.(50); this.kit.layar.redup(.40, 2.5); if (!G.bidik) G.pelan(.45, .20); } if (kini(PECAH + .55)) { this.kit.layar.redup(this.gelapD, 1.6); G.pilar = null; G.dekatM = G.dongak = 0; if (this.hidup) this.pulang(); } if (k.t > PECAH + 1.5) this.kolom = null; } }
    { const o = this.ombak; if (o) { o.t += dt; const u = Math.min(1, o.t / .85), r = 2.4 + 8.1 * (1 - (1 - u) ** 2.4), k = this.kolom, dx = A.x - k.x, dz = A.z - k.z, d = Math.hypot(dx, dz) || .01; if (!o.kena && G.st !== 'bos' && d > o.r - .35 && d <= r && d < 6.2) { o.kena = 1; G.terjang(this, { l: 15, s: 40, k: 1.35, ux: dx / d, uz: dz / d, dor: 5.2, jatuh: d < 5.2 }); } o.r = r; if (u >= 1) this.ombak = null; } }
    { const q = this.pulang_; if (q) { q.t += dt; if (q.t >= q.T) { this.pulang_ = null; if (this.hidup && !p.sj) { this.pus.gaib = 0; this.pus.st = 'tangan'; p.sj = this.pus; p.baru ??= [.10, .14]; G.snd.ambil?.('besi', G.pan(p)); this.tetes(p.gC.x, p.gC.y, p.gC.z, .7, { r: [0, .1], h: [-.5, 1], v: [.5, 3.5] }); } } } }
    this.geyser(dt);
  }
  // a row of spouts that runs along the ground to where he stood
  geyser(dt) { const b = this.baris; if (!b) return; b.t -= dt; if (b.t > 0) return; b.t += .105; const G = this.G, A = G.aku, r = 1.5 + 1.35 * b.i, x = b.x + b.dx * r, z = b.z + b.dz * r; if (++b.i > b.n || G.K.T.d(x, z) < .3) { this.baris = null; return; } this.cipratan('mahkota', x, this.tanah(x, z), z, b.i * 1.7, .72 + .05 * b.i, { laju: 1.5 }); this.tetes(x, this.tanah(x, z), z, .5, { r: [.1, .5], v: [.4, 2], up: [3, 7], umur: .9 }); this.cincin(0, x, z, { r: [.2, 1.7], lebar: .6, tinggi: .16, umur: .34, warna: AIRC, a: .8 }); G.guncang(.28); G.snd.air?.('cipak', G.pan({ x, z })); const dx = A.x - x, dz = A.z - z, d = Math.hypot(dx, dz) || .01; if (d < 1.05 && !b.kena) { if (G.terjang(this, { l: 12, s: 30, k: 1.2, ux: b.dx, uz: b.dz, dor: 3.4, jatuh: 1 })) b.kena = 1; } }
  // iron again, but wet: what a blow with it leaves behind
  mendarat(n) {
    const p = this.p; if (!n.s || !p.sj) return; const G = this.G, h = p.batang(p.sj.s.depan * .92, E3), sn = Math.sin(p.hd), cs = Math.cos(p.hd), x = h.x, z = h.z, g = this.tanah(x, z);
    if (n.c === 'tri5') { this.cipratan('mahkota', x, g, z, p.hd, 1.15, { laju: 1.2 }); this.cincin(0, x, z, { r: [.3, 4.2], lebar: 1.3, tinggi: .30, umur: .5, warna: AIRC, a: .9 }); this.tetes(x, g, z, 1, { r: [.1, .8], v: [1.5, 6], up: [2.5, 7], umur: .95 }); this.kabut(x, g, z, .4, { r: [.2, 1.2], v: [1.5, 4] }); G.guncang(.8); G.snd.air?.('cipak', G.pan(p)); if (this.bab > 0) this.baris = { x, z, dx: sn, dz: -cs, i: 0, n: 5 + this.bab, t: .10, kena: 0 }; }
    else if (n.id === 'tri4.0' || n.id === 'tri3.2' || n.id === 'tri2.1' || n.id === 'tri6.1') { this.cipratan('sayap', p.x + sn * .9, p.y, p.z - cs * .9, p.hd, .62 + .14 * this.bab, { laju: 1.5, vx: sn * 2.2, vz: -cs * 2.2 }); this.tetes(x, h.y, z, .7, { arah: p.hd, busur: 1.6, v: [3, 8], up: [0, 3.5] }); G.snd.air?.('cipak', G.pan(p)); }
    else this.tetes(x, h.y, z, .35, { arah: p.hd, busur: 1.8, v: [1.5, 5.5], up: [0, 2.6], umur: .5 });
  }

  // ---- and what it looks like
  rupa(dt, O) {
    const p = this.p, M = this.M, tr = M.tri, C = E1, D = E2, gelap = this.kit.layar.kini; let ada = 0;
    if (this.surut > 0) this.surut = Math.max(0, this.surut - dt); { const q = M.panggil.L[0]; if (this.st === 'panggil' && q.O) { q.O.x = p.x - O.x; q.O.y = p.y - O.y; q.O.z = p.z - O.z; q.O.yaw = p.hd; q.O.besar = p.sc; q.O.gelap = gelap; q.O.kabur = 1; } else if (q.O) { q.O.kabur = this.surut / .28; if (this.surut <= 0) { q.O = null; q.a.habis(); } } }
    if (this.st === 'panggil' && this.tS > .12 || this.st === 'lompat' && this.sakti) { const t = this.st === 'panggil' ? this.tS : 9; C.copy(p.gC).sub(O); tr.taruh(C, p.gD, this.G.t, 1.16, clamp((t - .28) / .95, 0, 1), 1 - smooth(1.0, 1.45, t), 1); ada = 1; }
    else if (this.lempar_) { const q = this.lempar_, u = Math.min(1, q.t / q.T); D.subVectors(q.b, q.a).normalize(); C.lerpVectors(q.a, q.b, u).sub(O); tr.taruh(C, D, this.G.t, 1.24, 1, .25, 1, .4 + .6 * u); ada = 1; }
    else if (this.pulang_) { const q = this.pulang_, u = clamp(q.t / q.T, 0, 1), e = u * u * (3 - 2 * u); C.lerpVectors(q.a, p.gC, e); C.y += 1.7 * Math.sin(Math.PI * u); if (dt > 0) { if (q.k) { D.subVectors(C, q.k); if (D.lengthSq() > 1e-6) q.D.lerp(D.normalize(), .35).normalize(); } (q.k ??= V3()).copy(C); } D.copy(q.D).lerp(p.gD, smooth(.72, 1, u)).normalize(); C.sub(O); tr.taruh(C, D, this.G.t, 1.1, 1, .5 * (1 - u), 1, .7 * (1 - u)); ada = 1; }
    if (!ada && p.sj === this.pus && !this.pus.gaib && this.st !== 'ko') { /* iron, with water running over it */ const v = p.gV.length(), n = p.nd, k = this.st === 'serang' && n?.s && !p.anc ? smooth(n.hit - .16, n.hit - .04, p.t) * smooth(n.hit + .26, n.hit + .08, p.t) : 0; this.ek = damp(this.ek || 0, k * (n?.c === 'tri1' || n?.c === 'tri5' ? .75 : .35), 22, dt); C.copy(p.gC).sub(O); tr.taruh(C, p.gD, this.G.t, 1.02, 1, .10 + .25 * k, .58 + .3 * k, this.ek); ada = 1; void v; }
    if (!ada && tr.m.visible) tr.habis();
    { const G = this.G, S = G.suluh, k = this.kolom, q = this.lempar_ || this.pulang_; if (k && k.t < PECAH + .5) { const u = smooth(0, 1.0, k.t); G.sihirT = 1; S.nyala(k.x - O.x, k.y + .3 - O.y, k.z - O.z, .6 + 6.5 * u, CAH, k.t < PECAH ? 5.2 + 2.6 * Math.exp(-k.t * 5) : 2.4, 12); } else if (this.st === 'panggil' && this.sakti === 1) { G.sihirT = 1; S.nyala(p.gC.x - O.x, p.y + .5 - O.y, p.gC.z - O.z, 1.8, CAH, 1.0 + 2.0 * smooth(.3, 1.2, this.tS), 6); } else if (this.st === 'muncul') { G.sihirT = 1; const sn = Math.sin(p.hd), cs = Math.cos(p.hd); S.nyala(p.x + sn * 1.5 - cs * 1.1 - O.x, p.y + 1.9 - O.y, p.z - cs * 1.5 - sn * 1.1 - O.z, .7, [.72, .88, 1], .5 + 1.5 * U.uNight.value, 9); } else if (this.sakti || q) { G.sihirT = 1; S.nyala(C.x, C.y - .3, C.z, .6, CAH, 2.6, 16); } else if (G.sihirT) { G.sihirT = 0; } }
  }
}
