// The champions. Five of them hold the street, each with a weapon of his own and one attack that fills the whole picture. What they share is here: how hard they are to stop, when the big one is due, how they walk in and how it is
// filmed. And the first of them, the Pawang Hujan, who has the water.
import { T, U, V3, clamp, damp, lerp, smooth, tex } from './gfx.js';
import { DEV } from './device.js';
import { JN as J, pic, bentuk } from './sosok.js';
import { wrap } from './net.js';
import { Gerak } from './orang.js';
import { PECAH } from './pusaran.js';
import { Mustika } from './mustika.js';
import { lega } from './saktidasar.js';
import { siapkanSakti, bahan, LEPAS, JARI, AIRC, MERAH } from './sakti.js';
import { Matel, Raga, SIFAT, DAYA, JANGKAU, LEBAR, NAIK, BUMI } from './laga.js';

const DIR = new URL('../assets/', import.meta.url).href, json = f => fetch(DIR + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }), acak = (a, b) => a + Math.random() * (b - a), pilih = L => L[Math.floor(Math.random() * L.length)], E1 = V3(), E2 = V3(), E3 = V3(), kecil = DEV.safe || DEV.lite;
Object.assign(DAYA, { 'tri1.0': [11, 16, 1.0, 1.5], 'tri1.1': [13, 18, 1.1, 1.9], 'tri2.0': [12, 18, 1.1, .8], 'tri2.1': [15, 24, 1.3, 2.0], 'tri3.0': [11, 16, 1.05, 1.0], 'tri3.1': [11, 16, 1.05, 1.0], 'tri3.2': [20, 32, 1.5, 2.4], 'tri4.0': [20, 34, 1.5, 2.2], 'tri5.0': [28, 50, 1.7, 2.2], 'tri6.0': [14, 22, 1.25, 1.6], 'tri6.1': [22, 36, 1.5, 3.0] });
NAIK['tri4.0'] = 3.7; BUMI['tri5.0'] = 1; for (const c of ['tri2', 'tri3', 'tri6']) LEBAR.add(c);
Object.assign(DAYA, { 'cak1.0': [11, 16, 1.0, 1.3], 'cak1.1': [11, 16, 1.0, 1.3], 'cak1.2': [18, 28, 1.4, 1.9], 'cak2.0': [12, 18, 1.1, .9], 'cak2.1': [19, 30, 1.45, 3.2], 'cak3.0': [13, 20, 1.15, .9], 'cak3.1': [19, 30, 1.45, 2.0], 'cak4.0': [20, 34, 1.5, 2.2], 'cak5.0': [30, 52, 1.7, 2.4], 'cak6.0': [14, 22, 1.2, 1.5], /* and on its way back it takes him along */ 'cak6.1': [13, 20, 1.15, -2.6] });
NAIK['cak4.0'] = 3.7; BUMI['cak5.0'] = 1; for (const c of ['cak1', 'cak2', 'cak3', 'cak6']) LEBAR.add(c); Object.assign(JANGKAU, { 'cak1.0': 2.0, 'cak2.0': 1.7, 'cak3.0': 2.3, 'cak4.0': 1.8, 'cak5.0': 4.4, 'cak6.0': 2.8 });
Object.assign(JANGKAU, { 'tri1.0': 1.7, 'tri2.0': 1.5, 'tri3.0': 1.5, 'tri4.0': 1.6, 'tri5.0': 4.6, 'tri6.0': 1.9 });
SIFAT.jawara_air = { sabar: 3, hp: 3000, seim: 980, cepat: 1, aba: .56, jeda: [.0, .35], teguh: 1.7, elak: .20, blok: .30, berat: .42, r: 2.9, pola: [['lurusB.0'], ['kait1.0', 'kait1.1'], ['dor2.0', 'dor2.1', 'dor2.2'], ['dorongK.0'], ['sabitB.0', 'putarT.0']] };

SIFAT.jawara_surya = { sabar: 3, hp: 2900, seim: 940, cepat: 1, aba: .60, jeda: [.05, .4], teguh: 1.6, elak: .30, blok: .22, berat: .46, r: 3.3, pola: [['lurusB.0'], ['kait1.0', 'kait1.1'], ['dorongK.0'], ['sabitB.0', 'putarT.0'], ['kata2.0', 'kata2.1']] };

// who they are. pola: what he does in one go. d: how far off the other one is, b: from which part of the fight on
export const BOS = {
  jawara_air: { nama: 'Pawang Hujan', gelar: 'Jawara Air', unsur: 'air', senjata: 'trisula', sakti: 'Pusaran', warna: '#7fd4ff', pola: [
    { L: ['tri1.0', 'tri1.1'], d: [0, 4.2] }, { L: ['tri2.0', 'tri2.1'], d: [0, 3.8] }, { L: ['tri3.0', 'tri3.1', 'tri3.2'], d: [0, 3.8] }, { L: ['tri4.0'], d: [0, 3.4] }, { L: ['!tri5.0'], d: [2.6, 99] }, { L: ['tri1.0', 'tri2.1'], d: [0, 4.2] },
    { L: ['tri6.0', 'tri6.1'], b: 1, d: [0, 4] }, { L: ['tri1.0', 'tri1.1', 'tri4.0'], b: 1, d: [0, 4.2] }, { L: ['tri2.0', 'tri2.1', '!tri5.0'], b: 1, d: [0, 3.8] },
    { L: ['tri3.0', 'tri3.1', 'tri3.2', 'tri6.0', 'tri6.1'], b: 2, d: [0, 3.8] }, { L: ['tri4.0', '!tri5.0'], b: 2, d: [0, 3.6] },
  ] },
  jawara_surya: { nama: 'Dalang Gerhana', gelar: 'Jawara Surya', unsur: 'surya', senjata: 'cakra', sakti: 'Gerhana', warna: '#ffb648', kelas: () => import('./dalang.js').then(m => m.Dalang), pola: [
    { L: ['cak1.0', 'cak1.1', 'cak1.2'], d: [0, 4.4] }, { L: ['cak2.0', 'cak2.1'], d: [0, 4.2] }, { L: ['cak3.0', 'cak3.1'], d: [0, 4.6] }, { L: ['cak4.0'], d: [0, 3.8] }, { L: ['!cak5.0'], d: [2.6, 99] }, { L: ['cak6.0', 'cak6.1'], d: [2.2, 99] }, { L: ['cak1.0', 'cak1.1'], d: [0, 4.4] },
    { L: ['cak1.0', 'cak1.1', 'cak4.0'], b: 1, d: [0, 4.4] }, { L: ['cak6.0', 'cak6.1', 'cak3.0', 'cak3.1'], b: 1, d: [1.6, 99] }, { L: ['cak2.0', 'cak2.1', '!cak5.0'], b: 1, d: [0, 4.2] },
    { L: ['cak1.0', 'cak1.1', 'cak1.2', 'cak2.0', 'cak2.1'], b: 2, d: [0, 4.4] }, { L: ['cak3.0', 'cak3.1', '!cak5.0'], b: 2, d: [0, 4.6] },
  ] },
};

// ---------------------------------------------------------------- everything one of them needs, before he comes. G: the fight, k: who
const SIAP = {};
export const siapkan = (G, k, bilang) => SIAP[k] ??= (async () => {
  const g = G.K.g, n = BOS[k].unsur === 'air' ? 9 : 7; let m = 0; const s = p => p.then(v => { bilang?.(++m / n); return v; }), satu = () => bilang?.(++m / n); await G.load(); G.build(); const [d, ia, ir, ib] = await Promise.all([s(json(k + '.json')), s(pic(k + '_a.webp', kecil)), s(pic(k + '_r.webp', kecil)), s(pic(k + '_b.webp', kecil)), bahan(BOS[k].unsur, satu)]);
  const rest = d.rest.map(q => V3(...q)), r = G.R[k] = new Raga(g, bentuk(d), { name: 'matel', vehicle: true, orang: { a: tex(ia, { srgb: true, clamp: true, aniso: 8 }), r: tex(ir, { clamp: true, aniso: 4 }), pudar: 1, lipat: { b: tex(ib, { clamp: true, aniso: 2 }), kain: G.kd, ks: d.ks, dm: d.dm, lk: { value: new Float32Array(24) } } } }, d.sc, rest, d.lk); r.jalan = new Gerak(G.gk.jalanL, d.rest); r.lari = new Gerak(G.gk.lariL, d.rest);
  await siapkanSakti(G, BOS[k].unsur, 0); (G.kelas ??= {})[k] = BOS[k].kelas ? await BOS[k].kelas() : Air; G.bk_ ??= new Bidik(G); if (!G.batu) { G.batu = new Mustika(G); G.kit.anak.add(G.batu); } await Promise.resolve(g.late([...r.meshes, ...G.batu.meshes])); return true;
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
    const S = this.L?.[this.i]; if (!S) return; const P = typeof this.di === 'function' ? this.di(this.C) : this.di, u = clamp(this.t / (S.lama || S.T), 0, 1), e = S.pel ? 1 - (1 - u) ** S.pel : u * u * (3 - 2 * u), sn = Math.sin(P.hd), cs = Math.cos(P.hd), k = S.sisi ?? 1, di = (q, o) => o.set(P.x + cs * q[0] * k + sn * q[1], P.y + q[2], P.z + sn * q[0] * k - cs * q[1]), mix = (q, o) => { di(q[0], E1); di(q[1] || q[0], E2); return o.lerpVectors(E1, E2, e); }, a = mix(S.p, this.a), b = mix(S.l, this.b), T_ = this.G.K.T; a.y = Math.max(a.y, T_.h(a.x, a.z) + .16);
    const g = (this.G.K.guncang || 0) ** 2 * .10, t = this.G.K.game.t * 41; a.x += g * Math.sin(t); a.y += g * Math.sin(t * 1.3 + 1); a.z += g * Math.cos(t * .9); const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; C.position.set(a.x - O.x, a.y - O.y, a.z - O.z); C.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), -Math.atan2(dx, -dz), S.r ? lerp(S.r[0], S.r[1] ?? S.r[0], e) : 0, 'YXZ'); C.fov = lerp(S.f[0], S.f[1] ?? S.f[0], e) * (C.aspect > 1 ? .80 : 1);
  }
}

// the column with somebody in it (k), as the one who made it (p) sees it: from close by, then from behind him, small in front of what he has made, then from the side. Gives the shots and the place they are meant from
export const kolomBidik = (G, k, p, sisi) => { const hd = Math.atan2(k.x - p.x, -(k.z - p.z)), d = Math.hypot(k.x - p.x, k.z - p.z), th = lega(G, k.x, k.z, hd + Math.PI, d + 4.4); return [[
  { T: .46, sisi, p: [[2.3, -3.6, .42], [1.9, -4.4, .55]], l: [[0, 0, 1.4], [0, 0, 2.2]], f: [56, 64], r: [.08, .04], pel: 2 },
  { T: 1.45, sisi, p: [[.95, -(d + 4.4), .86], [.80, -(d + 3.7), .94]], l: [[.1, 0, 1.9], [.05, 0, 2.3]], f: [66, 63], r: [-.03, .0] },
  { T: 9, sisi, p: [[4.6, -9.6, 1.1], [3.2, -8.8, 1.5]], l: [[0, 0, 3.8], [0, 0, 3.0]], f: [62, 58] },
], { x: k.x, y: k.y, z: k.z, hd: th + Math.PI }]; };

// ---------------------------------------------------------------- what they have in common
const DIAM = { muncul: 0, kuasai: 0, lompat: .25 }; // how much his eyes follow the other one while he is at that
export class Jawara extends Matel {
  constructor(G, jenis, i) { super(G, jenis, i); this.bos = 1; this.bo = BOS[jenis]; this.kit = G.kit; this.sk = G.sk[this.bo.unsur]; this.sk.siapa = this; }
  batal_() { this.sk.batal(); this.sakti = 0; }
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
  aksi() { }
  // ---- the big one. First he gets his length. jauh: how much of it he needs
  jauhSakti = 5.2; serapah = ['g6'];
  mulaiSakti() { const G = this.G, p = this.p, A = G.aku, j = this.jauhSakti; G.giliran = this; if (this.d < j - .8) { const th = Math.atan2(A.x - p.x, -(A.z - p.z)), r = j - this.d; this.ke('mundur'); this.sakti = 2; p.main('hindarB', { masuk: [.07, .09], akar: 0, tarik: { x: -Math.sin(th) * r, z: Math.cos(th) * r, t: .40, p: 1.8 } }); p.lom = { t0: 0, t1: .38, h: .34 }; G.debu(p.x, p.z, .9, th); } else this.panggil(); }
  panggil() {
    const G = this.G, p = this.p, lama = this.lamaP * lerp(1, G.L.aba, .6); this.ke('panggil'); this.sakti = 1; this.tabah = this.tabahM = 75 + 20 * (G.lv ?? 1); this.sk.bab = this.bab; this.sk.panggil(lama); G.pesan('sakti', this); G.celoteh(this.serapah, this, .9);
    if (this.pernah === 1 && G.mode === 'siaga' && !G.kebal) { /* the first time one is shown what it is, and nobody can do anything about it */ this.tabah = this.tabahM = 1e9; const A = G.aku; G.st = 'bos'; G.stT = 0; G.peranBos = () => { A.wx = A.wz = 0; A.mau = Math.atan2(p.x - A.x, -(p.z - A.z)); }; A.siaga(.2); const th = Math.atan2(A.x - p.x, -(A.z - p.z)); p.hd = p.mau = th; G.bk_.mulai(this.bidikP(lama), { x: p.x, y: p.y, z: p.z, hd: th }, { film: 1, usai: () => { if (G.st === 'bos' && !this.sk.L.length) { G.st = 'bebas'; G.peranBos = null; } } }); }
  }
  patahSakti() { const G = this.G, p = this.p; this.sakti = 0; this.sk.batal(); G.lepas(this); this.seim = 0; this.ke('oleng'); p.main('kenaB', { masuk: [.05, .06, 3], cermin: Math.random() < .5 }); G.pelan(.28, .45); G.snd.oleng?.(G.pan(p)); G.pesan('gagal', this); }
  // the player gets out of a blow of this size with nothing worse than a few steps, or not at all. What every element does with him in the same way
  umum(S) { const G = this.G; return { boleh: () => this.hidup, keluar: q => { G.nanti(.22, () => { if (G.bidik && G.st === 'bos') G.bidik.lepas(); }); G.pesan(q.lepas === 1 ? 'lolos' : 'jatuh', this); }, darat: () => { G.jedaG = 1.3; if (G.bidik) G.bidik.lepas(); }, reda: () => { G.pilar = null; G.dekatM = G.dongak = 0; }, dapat: (q, k) => this.dapat(k) }; }
  get sibuk() { return super.sibuk || this.st === 'mundur' || this.st === 'panggil' || this.st === 'lompat'; }
  // his weapon falls with him, and nobody else picks it up
  ko(dx, dz, k) { const q = this.pus, G_ = this.G; super.ko(dx, dz, k); this.sakti = 0; if (G_.K.tas && !G_.hadiah) { G_.K.tas.dapat(this.bo.unsur); G_.hadiah = { m: this, u: this.bo.unsur }; } this.kit.layar.redup(0, 2); if (q) { if (this.p.sj === q) { this.p.sj = null; q.gaib = 0; q.lepas(dx * 1.4 + acak(-.6, .6), 2.2, dz * 1.4 + acak(-.6, .6), .5); } else q.gaib = 1; } }
  // he walks into the picture, and until he is done nobody moves. A tap and it is over sooner. selesai: then it begins
  masukLah(selesai) { const G = this.G, A = G.aku, p = this.p; if (G.mode !== 'siaga') G.masuk(); this.ke('muncul'); this.tM = 0; this.selesaiM = selesai; G.jedaG = 99; G.st = 'bos'; G.stT = 0; G.ronta = 0; G.peranBos = () => { A.wx = A.wz = 0; A.mau = Math.atan2(p.x - A.x, -(p.z - A.z)); A.lihatK = .8; }; this.adegan?.(); }
  mulaiLah() { const G = this.G, f = this.selesaiM; if (this.st !== 'muncul') return; if (G.bidik) G.bidik.lepas(); G.peranBos = null; G.st = 'bebas'; G.stT = 0; G.jedaG = .7; this.ke('kitar'); this.siap = .2; this.selesaiM = null; this.G.S && (this.G.S.s = undefined); G.pesan('mulai', this); f?.(); }
}

// ---------------------------------------------------------------- Pawang Hujan. What he throws is not iron any more by the time it leaves his hand
const PANGGIL = 1.62, /* s he calls */ KUNCI = .17; // s before it leaves his hand, from where on it goes where it goes
export class Air extends Jawara {
  constructor(G, jenis, i) {
    super(G, jenis, i); const S = this.sk; S.o = { ...this.umum(S),
      lepas: () => { this.sakti = 0; G.lepas(this); G.jedaG = 1.0; }, kembali: () => { const p = this.p; if (this.hidup && !p.sj) { this.pus.st = 'tangan'; p.sj = this.pus; p.baru ??= [.10, .14]; } },
      hantam: k => { G.pilar = { x: k.x, z: k.z, r: 2.6 }; G.dekatM = 5.4; G.dongak = .08; },
      tegang: k => { S.cincin(1, k.x, k.z, { r: [0, 6.0], umur: .80, terang: 1.05, warna: MERAH, a: .8 }); S.bunyi('tegang', k); }, ombak: (m, ux, uz, d) => G.terjang(this, { l: 15, s: 40, k: 1.35, ux, uz, dor: 5.2, jatuh: d < 5.2 }), semburan: (m, ux, uz) => G.terjang(this, { l: 12, s: 30, k: 1.2, ux, uz, dor: 3.4, jatuh: 1 }),
    };
  }
  mulai(x, z, hd) { super.mulai(x, z, hd); this.warnaP = -1; this.lebarP = .24; this.hj = null; this.sk.pasang(this.p, this.pus, () => [null]); this.sk.gelapD = lerp(.30, .10, U.uNight.value); this.sk.bab = 0; this.G.sakL.push(this.sk); return this; }
  // head down, the shaft beside him; down it comes on the stones, and only then does he look up
  adegan() { const p = this.p, G = this.G; this.hujan(); p.main('triM', { masuk: [.01, .01] }); p.baru = null; p.L.t = 1e9; const sisi = 1; this.kit.layar.redup(this.sk.gelapD, 9); G.bk_.mulai([{ T: 1.02, sisi, p: [[1.05, 2.05, .26], [.92, 1.80, .32]], l: [[.30, .06, .50], [.32, .06, .46]], f: [41, 38] }, { T: 1.34, sisi, p: [[-.42, 1.95, 1.22], [-.20, 1.22, 1.52]], l: [[.08, 0, 1.50], [.03, 0, 1.70]], f: [38, 34], r: [.03, 0] }, { T: 1.62, sisi, p: [[-1.7, 3.5, .52], [-1.0, 4.5, .95]], l: [[0, 0, 1.15], [0, 0, 1.25]], f: [54, 50], pel: 2 }], { x: p.x, y: p.y, z: p.z, hd: p.hd }, { film: 1 }); }
  tampil(dt) {
    const G = this.G, S = this.sk, p = this.p, a = this.tM, b = this.tM = a + dt, kini = q => a < q && b >= q; p.mau = p.hd; if (kini(.56)) { const c = p.batang(-p.sj.s.belakang, E3), x = c.x, z = c.z, y = S.tanah(x, z); S.cincin(0, x, z, { r: [.1, 3.4], lebar: 1.0, tinggi: .16, umur: .6, warna: AIRC, a: .9 }); S.cincin(3, x, z, { r: [0, 5], umur: 1.9, warna: [[.75, .88, .94], [1, 1, 1]], a: .7 }); S.cincin(2, x, z, { r: [0, 6], umur: 60, terang: 1.1, a: .7, warna: [[0, 0, 0], [.035, .045, .05]] }); S.tetes(x, y, z, 1, { r: [0, .15], v: [.6, 3.6], up: [1.4, 4.4], umur: .9 }); G.guncang(.7); G.snd.air?.('cipak', 0); G.snd.jatuhan?.(1.2); G.K.buzz?.(30); }
    if (kini(2.36)) { G.pesan('bos', this); p.main('tri6', { masuk: [.10, .14], dari: .10, laju: .92 }); G.snd.air?.('loncat', 0); } for (const [q, n] of [[2.36 + .38, 'tri6.0'], [2.36 + .71, 'tri6.1']]) if (kini(q)) S.mendarat(G.jurus.n[n]); if (b > 3.94 || G.ronta && b > .5) this.mulaiLah();
  }
  // rain of his own, wherever the two of them go
  hujan() { const G = this.G, K = G.K; if (this.hj) return; this.hj = [0, 1, 2, 3].map(i => { const q = this.kit.tabur.mulai('tetes', 0, 0, 0, { arah: i * 1.7, r: [.3 + i * .4, 8 + i], h: [6.2, 8.8], v: [0, .15], up: [-9.6, -7.8], g: 0, seret: .02, sz: [.0032, .0052], ulur: .055, umur: 1.35, jeda: 1.35, terus: 1e7, a: .50 }); q.ikut = o => { o.x = K.x - G.O.x + 1.6 * Math.sin(i * 1.9); o.y = K.T.soft(K.x, K.z) - G.O.y; o.z = K.z - G.O.z + 1.6 * Math.cos(i * 1.9); q.u.uK.value.w = o.y; }; return q; }); }
  reda() { for (const q of this.hj || []) { q.ikut = null; q.akhir = 0; q.t = 1; q.u.uL.value.y = .01; } this.hj = null; }

  // ---- the big one
  lamaP = PANGGIL; bidikP(lama) { return [{ T: lama + .02, p: [[-1.55, 3.1, .46], [-1.05, 2.55, .66]], l: [[.20, 0, 1.10], [.24, 0, 1.52]], f: [58, 54], r: [.05, .0] }]; }
  lompat() { const G = this.G, A = G.aku; this.ke('lompat'); this.sakti = 2; this.tj = { x: A.x, z: A.z }; this.sk.lompat(this.tj); this.tanda = this.sk.cincin(1, A.x, A.z, { r: [0, JARI + .25], umur: LEPAS + .24, terang: 1.25, warna: MERAH }); G.snd.bahaya?.(); }
  // the player goes up in it: seen from behind the one who did it, small in front of what he has made
  dapat(k) {
    const G = this.G; G.pesan('terjebak', this); G.bk_.mulai(...kolomBidik(G, k, this.p, -1)); /* on the side where one sees his raised fist */
  }
  ledak() { const G = this.G, S = this.sk, A = G.aku, p = this.p, dx = A.x - p.x, dz = A.z - p.z, d = Math.hypot(dx, dz) || .01; S.cipratan('mahkota', p.x, p.y, p.z, p.hd, 1.25, { laju: 1.3 }); S.cincin(0, p.x, p.z, { r: [.4, 4.6], lebar: 1.5, tinggi: .42, umur: .46, warna: AIRC, a: .95 }); S.tetes(p.x, p.y, p.z, 1, { r: [.4, 1], v: [3, 8], up: [2, 6] }); G.guncang(.55); G.snd.air?.('loncat', G.pan(p)); if (d < 2.7) G.terjang(this, { l: 6, s: 22, k: 1.05, ux: dx / d, uz: dz / d, dor: 5.5, jatuh: 0 }); }
  mendarat(n) { this.sk.bab = this.bab; this.sk.mendarat(n); }

  // ---- picture by picture
  aksi(dt) {
    const G = this.G, p = this.p, A = G.aku, S = this.sk, th = Math.atan2(A.x - p.x, -(A.z - p.z));
    switch (this.st) {
      case 'mundur': p.mau = th; p.belok = 8; if (!p.c || p.t >= p.c.T - .05 || p.t > .46) this.panggil(); break;
      case 'panggil': p.mau = th; p.belok = 2.4; if (S.f === 'siap') this.lompat(); break;
      case 'lompat': { const t = this.tj; if (S.f === 'lompat' && p.t < LEPAS - KUNCI && !G.mati) { t.x = A.x + (A.lx || 0) * .10; t.z = A.z + (A.lz || 0) * .10; const o = this.tanda.u.uO.value; o.x = t.x - G.O.x; o.y = S.tanah(t.x, t.z) - G.O.y; o.z = t.z - G.O.z; } if (S.f !== 'lompat' && p.t >= p.c.T - .06) { p.main('stop', { masuk: [.26, .32], dari: .30, laju: .75 }); this.ke('kuasai'); } break; }
      case 'kuasai': { const k = S.kolom, t = this.tj; p.mau = Math.atan2(t.x - p.x, -(t.z - p.z)); p.belok = 6; if (p.t > 1.15) p.t = 1.15; if (!k || k.t > (S.L.length ? PECAH + .35 : 1.9)) { p.siaga(.34); this.ke('kitar'); this.siap = .3; } break; }
      case 'muncul': this.tampil(dt); break;
    }
  }
}
