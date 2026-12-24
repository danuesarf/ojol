// The fight. One stick and four buttons: Pukul, Tendang, Tangkis, Hindar. Tap on and one blow runs into the next the way they were thrown in one go; where a row ends he gets into another one that
// begins the way this one ended (the table in rangkai.json knows). A parry or a dodge breaks off whatever he is doing, at any moment. The others circle, take turns, and before each blow they wind up
// for all to see, wait, and let go. How a body moves is in petarung.js, what a blow looks like in kilat.js.
//
//   parried in time   the other one is thrown open and loses his balance     (Tangkis within .20 s)
//   dodged in time    time slows, and the next blow finds him wherever he is (Hindar within the first .30 s of it)
//   balance gone      he reels: the next Pukul or Tendang ends it            (pamungkas)
//   red glint         cannot be parried, only dodged
import { T, V3, L_WORLD, U, uberMaterial, depthMaterial, clamp, damp, lerp, smooth, tex } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';
import { NJ, JN as J, bytes, pic, bentuk } from './sosok.js';
import { wrap } from './net.js';
import { Jurus } from './jurus.js';
import { Gerak } from './orang.js';
import { Petarung } from './petarung.js';
import { Rebah } from './rebah.js';
import { Kilat, Pita } from './kilat.js';
import { RS, LS, HD } from './limp.js';

const DIR = new URL('../assets/', import.meta.url).href, json = f => fetch(DIR + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }), E1 = V3(), E2 = V3(), pilih = L => L[Math.floor(Math.random() * L.length)], acak = (a, b) => a + Math.random() * (b - a), PUTIH = [1, 1, 1, 0], N4 = [0, 0, 0, 0], NO = [-1, -1, -1, -1];
let get = null; export const ambilLaga = () => get ??= Promise.all([Promise.all([json('laga.json'), json('rangkai.json')]).then(([d, r]) => new Jurus(d).tambah(r)), json('matel.json'), json('gerak.json'), pic('matel_a.webp', DEV.safe || DEV.lite), pic('matel_r.webp', DEV.safe || DEV.lite)]).catch(e => { get = null; throw e; });

// what a blow does. l: taken from his body, s: from his balance, k: how heavy, dor: how fast it sends him back; sisi: which way it turns a face (1: to the right of whoever gets it), atas: 0 stomach .. 1 face
const DAYA = {
  jab: [7, 9, .55, .5], silang: [11, 14, .85, .9], dor1: [11, 13, .82, .8], dor2: [11, 13, .82, .8], cepat1: [8, 10, .65, .6], cepat2: [9, 11, .7, .6], cepat3: [9, 11, .7, .6], kait1: [14, 18, .98, .8], kait2: [15, 19, 1.02, .9], badan1: [13, 18, .92, .7], naik1: [17, 24, 1.12, .6], lurusB: [15, 19, 1.02, 1.3], berat1: [26, 46, 1.55, 1.8], ayunB: [29, 50, 1.6, 2.2],
  langkahP: [15, 20, 1.02, 1.6], kata1: [13, 18, .95, 1.2], kata2: [13, 18, .95, 1.2], kata3: [15, 20, 1.0, 1.4], depan: [16, 24, 1.1, 1.9], depanK: [18, 27, 1.18, 2.2], sabit: [18, 25, 1.18, 1.4], sabitK: [20, 28, 1.25, 1.5], samping: [17, 27, 1.15, 2.4], sampingK: [19, 30, 1.22, 2.7], putarK: [25, 42, 1.5, 2.5], rendahK: [14, 24, .98, .6], dobrak: [10, 38, 1.15, 3.9], terbangK: [27, 44, 1.55, 3.1], tornado: [28, 46, 1.55, 2.6], kupu: [18, 30, 1.3, 1.9],
  seruduk: [18, 44, 1.6, 4.4],
}, LEBAR = new Set(['putarK', 'sabit', 'sabitK', 'ayunB', 'tornado', 'kupu']), daya = n => n.daya ??= (([l, s, k, dor]) => ({ l, s, k, dor, sisi: n.sisi, atas: n.atas }))(DAYA[n.c] || [10, 14, .9, 1]);
const BADAN = j => j === 13 || j === 21 ? .26 : j === 7 || j === 15 ? .32 : .235, /* from the middle of whoever is hit to the joint that hits him */ GAGANG_ = { 9: 0, 17: 1 };
// from where he stands at t in that recording to where the blow lands: r to the right, f ahead. Not yet as big as he is
const R1 = { x: 0, z: 0 }, R2 = { x: 0, z: 0 }, jauhnya = (p, n, t) => { const c = p.k[n.c]; p.J.jalan(c, t, R1); p.J.jalan(c, n.hit, R2); return { r: (R2.x - R1.x + n.dx) * (p.m ? -1 : 1), f: R1.z - R2.z + n.jauh }; };
// blows with a purpose: straight after a parry or a dodge, the heavy ones, those that shove; and how somebody who can no longer stand straight is finished off
const BALAS = new Set(['naik1.0', 'sabitK.0', 'putarK.0', 'kait1.0', 'berat1.0', 'kata2.0', 'sabit.0']), BERAT = new Set(['berat1.0', 'ayunB.0', 'tornado.0', 'putarK.0']), DORONG = new Set(['dobrak.0', 'samping.0', 'depan.0']), JAUH = new Set(['langkahP.0', 'kata1.0', 'kata2.0', 'lurusB.0', 'depanK.0', 'sampingK.0', 'sabitK.0', 'terbangK.0', 'tornado.0', 'rendahK.0']);
const PAMUNGKAS = [['kait1.0', 'kait1.1', 'putarK.0'], ['kata2.0', 'kata2.1', 'sabitK.0'], ['dor2.0', 'dor2.1', 'dor2.2', 'tornado.0'], ['badan1.0', 'badan1.1', 'naik1.0', 'sabit.0'], ['rendahK.0', 'berat1.0', 'terbangK.0'], ['cepat1.0', 'cepat1.1', 'ayunB.0'], ['sabitK.0', 'putarK.0']];
// those who come for the bike. aba: seconds he winds up before he lets go, jeda: seconds he waits between turns, teguh: how heavy a blow has to be to stop him, sabar: how many in a row he takes before he does something about it, pola: what he does in one go (! cannot be parried)
const SIFAT = {
  matel1: { sabar: 3, hp: 190, seim: 135, cepat: 1, aba: .56, jeda: [.2, .7], teguh: .5, elak: .22, blok: .5, berat: 1, r: 2.5, pola: [['lurusB.0'], ['kait1.0', 'kait1.1'], ['dor2.0', 'dor2.1', 'dor2.2'], ['kata2.0', 'kata2.1'], ['dor1.0', 'dor1.1', 'sabit.0'], ['depanK.0'], ['kait2.0', 'kait2.1', 'depan.0'], ['!ayunB.0']] },
  matel2: { sabar: 2, hp: 138, seim: 105, cepat: 1.06, aba: .48, jeda: [.15, .6], teguh: .3, elak: .5, blok: .25, berat: 1.15, r: 2.9, pola: [['sabitK.0', 'putarK.0'], ['rendahK.0', 'kait2.0'], ['sampingK.0'], ['tornado.0'], ['cepat1.0', 'cepat1.1', 'sabit.0'], ['depanK.0', 'putarK.0'], ['kata1.0', 'kata1.1'], ['!kupu.0', '!kupu.1'], ['!terbangK.0']] },
  matel3: { sabar: 3, hp: 290, seim: 195, cepat: .92, aba: .70, jeda: [.4, 1.0], teguh: 1.15, elak: .04, blok: .45, berat: .62, r: 2.3, pola: [['berat1.0'], ['kait2.0', 'kait2.1'], ['depanK.0'], ['badan1.0', 'badan1.1', 'naik1.0'], ['lurusB.0', 'berat1.0'], ['kait1.0', 'kait1.1', 'depanK.0'], ['!seruduk'], ['!ayunB.0']] },
};
export const LEVEL = [{ aba: 1.35, luka: .55, jeda: 1.4 }, { aba: 1.14, luka: .78, jeda: 1.1 }, { aba: 1, luka: .98, jeda: .9 }, { aba: .86, luka: 1.18, jeda: .7 }];

// a body to be drawn, with numbers of its own for its joints
class Raga {
  constructor(gfx, [hi, lo], mat, sc, rest) { this.v = { value: new Float32Array(NJ * 12) }; this.sc = sc; this.rest = rest; this.mat = uberMaterial({ ...mat, rig: this.v }); this.luka_ = this.mat.uniforms.uLuka ??= { value: 0 }; const dep = depthMaterial({ rig: this.v }); this.b = [hi, lo].map(g => { const q = new Batch(gfx, g, this.mat, L_WORLD, VA, 1, dep); q.R = 1e4; q.begin(); q.end(); return q; }); this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.s = V3(); this.p = V3(); this.milik = null; }
  get meshes() { return this.b.map(q => q.mesh); }
  draw(x, y, z, jauh) { const b = this.b[jauh > 11 ? 1 : 0], c = this.b[jauh > 11 ? 0 : 1]; this.m.compose(this.p.set(x, y, z), this.q, this.s.setScalar(this.sc)); b.begin(); b.push(this.m.elements, PUTIH, PUTIH, N4, NO); b.mark(); b.end(); if (c.n || c.up) { c.begin(); c.end(); } }
  hide() { for (const b of this.b) if (b.n || b.up) { b.begin(); b.end(); } }
}

// ---------------------------------------------------------------- one of them
class Matel {
  constructor(G, jenis, i) { this.G = G; this.jenis = jenis; this.i = i; this.s = SIFAT[jenis]; this.raga = G.raga(jenis); this.raga.milik = this; this.p = new Petarung(G.jurus, G.rest, { sc: this.raga.sc, lantai: G.K.T, tapak: (k, v) => G.tapak(this.p, k, v) }); this.jatuhan = null; }
  mulai(x, z, hd) { this.p.di(x, z, hd); this.p.y = this.G.K.T.soft(x, z); if (this.G.o.tebal > 1) this.s = { ...SIFAT[this.jenis], hp: SIFAT[this.jenis].hp * this.G.o.tebal }; this.hp = this.s.hp; this.seim = this.s.seim; this.t = 0; this.runtun = 0; this.tahanN = 0; this.kena = 0; this.kebal = 0; this.arah = Math.random() < .5 ? -1 : 1; this.siap = acak(.4, 1); this.balik = 0; this.ke('masuk'); return this; }
  ke(st) { this.st = st; this.t = 0; const p = this.p; if (st !== 'tangkis') p.jagaM = 0; p.anc = null; if (st === 'kitar' || st === 'maju' || st === 'pulih') { if (p.c) p.siaga(.18); p.loko = null; } if (st !== 'serang') this.redup(); return this; }
  get hidup() { return this.st !== 'ko' && this.st !== 'kabur' && this.st !== 'pergi' && this.st !== 'bangkit'; }
  // nothing but gestures: gaya, over and over, and now and then something in between
  bicara(gaya, masuk = .35) { this.ke('bicara'); this.gaya = gaya; const p = this.p; p.main(gaya, { masuk: [masuk, masuk * 1.15], dari: Math.random() * (p.k[gaya]?.T || 1) * .8 }); return this; }
  isyarat(nama, laju = 1) { this.p.main(nama, { masuk: [.20, .24], laju, sekali: 1 }); return this; }
  // on his way to x, z; there he is gone (onto his bike, as a rule). lari: he does not walk
  pergi(x, z, lari, tiba) { this.ke('pergi'); this.p.siaga(.24); this.tuj = { x, z, lari, tiba }; this.redup(); return this; }
  get sibuk() { return this.st === 'serang' || this.st === 'maju'; }
  redup() { if (this.pita) { this.G.pita.lepas(this.pita); this.pita = null; } this.merah = 0; }
  // how far off his man has to stand for this to land, middle to middle, if he begins it at t
  static jarak(p, n, t = n.ancang) { const a = jauhnya(p, n, t); return a.f * p.sc + BADAN(n.j) + .015; }

  step(dt) {
    const p = this.p, G = this.G, A = G.aku, s = this.s; this.t += dt; if (p.beku > 0) { p.langkah(dt); return; } this.kena = Math.max(0, this.kena - dt * .55); this.kebal = Math.max(0, this.kebal - dt); this.sibukT = Math.max(0, (this.sibukT || 0) - dt); if (this.st !== 'oleng' && this.t > 1.2) this.seim = Math.min(s.seim, this.seim + dt * 9); const dx = A.x - p.x, dz = A.z - p.z, d = Math.hypot(dx, dz) || .01, th = Math.atan2(dx, -dz); this.d = d; p.wx = p.wz = 0; p.lihat = A; p.lihatK = .8;
    switch (this.st) {
      case 'masuk': { p.mau = th; p.belok = 7; if (d > 3.4) { p.loko = d > 9 ? G.lari : G.jalan; const v = d > 9 ? 3.9 : 1.55; p.wx = dx / d * v; p.wz = dz / d * v; } else { p.loko = null; p.baru = [.25, .25]; this.ke('kitar'); } break; }
      case 'kitar': { // circles where one can see him, a little closer, a little further
        p.mau = th; p.belok = 8; const q = G.tempat(this), ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez), v = Math.min(e > 1.1 && this !== G.target ? 3.0 : 1.35, e * 2.2) * s.cepat * (this.sibukT > 0 ? .12 : 1); if (e > .18) { p.wx = ex / e * v; p.wz = ez / e * v; } if (d < 1.2 && !(this.sibukT > 0)) { p.wx -= dx / d * 1.1; p.wz -= dz / d * 1.1; } p.lihatK = .9; if (this.siap > 0) this.siap -= dt; break; }
      case 'maju': { p.mau = th; p.belok = 10; const j = this.pola[0].n, jr = Matel.jarak(p, j) + .55; if (d > jr) { const v = (d > 3.4 ? 3.3 : 2.5) * s.cepat; p.wx = dx / d * v; p.wz = dz / d * v; } else this.serang(); if (this.t > 2.6) { G.giliran = null; this.siap = .5; this.ke('kitar'); } break; }
      case 'serang': this.pukul(dt, th, d); break;
      case 'pulih': p.mau = th; p.belok = 5; if (this.t > this.lama) { this.siap = acak(...s.jeda) * G.L.jeda; this.ke('kitar'); } break;
      case 'tangkis': p.mau = th; p.belok = 9; p.jagaM = 1; if (d < 1.3) { p.wx = -dx / d * .7; p.wz = -dz / d * .7; } if (this.t > this.lama) { p.jagaM = 0; if (this.balik) { this.balik = 0; G.rebut(this); } else this.ke('kitar'); } break;
      case 'elak': if (p.t >= p.c.T - .02) { if (this.balik) { this.balik = 0; G.rebut(this); } else this.ke('kitar'); } break;
      case 'kena': p.mau = th; p.belok = 3; if (this.t > this.lama) this.ke('kitar'); break;
      case 'terbuka': p.mau = th; p.belok = 2; if (this.t > this.lama) this.ke('kitar'); break; // his blow was turned aside
      case 'oleng': if (p.c && !p.berputar && p.t >= p.c.T - .06) p.main('pusing', { masuk: [.22, .24], dari: acak(0, 2) }); p.lihatK = 0; p.mau = p.hd; if (this.t > 2.6) { this.seim = s.seim * .6; this.ke('kitar'); } break;
      case 'jatuh': { const c = p.c; if (this.fase === 0 && p.t >= c.T) { this.fase = 1; this.t = 0; } if (this.fase === 1 && this.t > this.lama) { this.fase = 2; p.main(this.telungkup ? 'bangunP' : 'bangunT', { masuk: [.22, .22], akar: 1 }); this.kebal = 1.4; } if (this.fase === 2 && p.t >= p.c.T - .05) { p.rebah = 0; p.pasang = 1; if (this.telungkup) p.hd = p.mau = wrap(p.hd + Math.PI); /* he has got up with his back to it */ p.siaga(.28); this.ke('kitar'); this.siap = .5; } break; }
      case 'bicara': p.mau = th; p.belok = 4; p.lihatK = .9; if (p.c && !p.berputar && p.t >= p.c.T - .05) p.main(this.gaya, { masuk: [.26, .30] }); break;
      case 'pergi': { const q = this.tuj, ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez) || .01, v = q.lari ? 4.4 : 1.6; p.loko = q.lari ? G.lari : G.jalan; p.lihatK = 0; p.mau = Math.atan2(ex, -ez); p.belok = 7; const k = Math.max(.15, Math.cos(wrap(p.mau - p.hd))); p.wx = Math.sin(p.hd) * v * k; p.wz = -Math.cos(p.hd) * v * k; if (e < .7 || this.t > 12) { this.hilang = 1; q.tiba?.(this); } break; }
      case 'bangkit': if (p.t >= p.c.T - .06) { p.rebah = 0; p.pasang = 1; p.siaga(.2); this.lanjut?.(this); } p.lihatK = 0; break; // up again after lying there
      case 'kabur': { p.loko = G.lari; const v = 4.6; p.mau = this.lariTh; p.belok = 9; p.wx = Math.sin(p.hd) * v; p.wz = -Math.cos(p.hd) * v; p.lihatK = 0; if (d > 26 || this.t > 9) this.hilang = 1; break; }
    }
    if (this.st === 'ko') { this.jatuh_(dt); return; } if (p.rebah && this.st === 'jatuh' && this.fase < 2) p.lihatK = 0; p.langkah(dt); this.pisah(dt);
  }
  // nobody stands inside anybody
  pisah() { const p = this.p, G = this.G; if (p.rebah) return; for (const o of [G.aku, ...G.L_.filter(m => m !== this && m.hidup && !m.p.rebah).map(m => m.p)]) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), r = o === G.aku ? .52 : .62; if (d < r && d > .001) { p.x += dx / d * (r - d) * .7; p.z += dz / d * (r - d) * .7; } } }

  // ---- his turn
  ambil(pola) { const N = this.G.jurus.n; this.pola = pola.map(n => n[0] === '!' ? { n: N[n.slice(1)], merah: 1 } : { n: N[n], merah: 0 }); this.n = 0; this.ke('maju'); }
  serang() { this.ke('serang'); this.runtun = 0; this.jurus(0); }
  // the blow itself. The first of a row: he winds up, waits, lets go. The others run on out of it, or, where the row changes, he winds up once more, shorter
  jurus(i) {
    const p = this.p, G = this.G, q = this.pola[i], n = q.n, s = this.s, g = daya(n), jalan = i && p.nd && p.nd.c === n.c && n.i === p.nd.i + 1, d0 = Math.hypot(G.aku.x - p.x, G.aku.z - p.z), laju = s.cepat * (n.ancang !== n.tarik ? 1.08 : clamp((n.hit - n.tarik) / (g.k > 1.4 ? .24 : .27), .55, 1.35)); this.n = i; this.sudah = this.kilau = this.lepas_ = 0; this.q = q; this.merah = q.merah; if (this.pita) { G.pita.lepas(this.pita); this.pita = null; }
    if (jalan) { p.terus(n, clamp((n.hit - p.t) / (.40 * G.L.aba), .7, 1.05) * s.cepat); return; }
    const T = (i ? .36 : s.aba * (this.cepat ? .78 : 1) * acak(.88, 1.22)) * G.L.aba * (q.merah || g.k > 1.4 ? 1.22 : 1), /* never quite as long as the last time */ e = i ? G.sambung(p, n) : null; p.main(n, { dari: Math.min(n.ancang, e ? e.t : Math.max(n.mulai, n.ancang - .28)), cermin: e ? e.m : undefined, masuk: i ? [.20, .26] : [.26, .32], laju, belok: 7 }); p.ancang(T, Math.min(T * .62, .40), n.kaki ? .55 : 1, i || d0 > 1.9 ? 0 : .20);
    if (q.merah) { const h = p.titik(p.sendi(), E1); G.kilat.mulai(2, h.x - G.O.x, h.y - G.O.y, h.z - G.O.z, 0, 1.5); G.snd.bahaya?.(); }
  }
  pukul(dt, th, d) {
    const p = this.p, G = this.G, A = G.aku, n = p.nd, q = this.q, hit = n.hit, a = p.anc, sisa = a ? a.T - a.t + (hit - a.t1) / p.laju : (hit - p.t) / p.laju, g = daya(n);
    if (!this.kilau && sisa < .42) { /* now it is coming */ this.kilau = 1; const h = p.titik(p.sendi(), E1); if (!q.merah) G.kilat.mulai(4, h.x - G.O.x, h.y - G.O.y, h.z - G.O.z, 0, .8); }
    if (a || p.t < n.ancang - .01) { p.mau = th; p.belok = 7; if (d > Matel.jarak(p, n) + .35) { const v = a ? 1.0 : .5; p.x += Math.sin(p.hd) * v * dt; p.z -= Math.cos(p.hd) * v * dt; } } else {
      if (!this.lepas_) { this.lepas_ = 1; const o = G.sasar(p, A, n, JAUH.has(n.id) || n.utuh ? 1.5 : .85); p.mau = o.hd; p.belok = 14; p.tarik = { x: o.x, z: o.z, t: hit - .01, t0: p.t, u: 0 }; if (g.k > .8) this.pita = G.pita.mulai(this, g.k > 1.1 ? .10 : .06, q.merah); G.snd.ayun?.(g.k, G.pan(p)); if (g.k > 1.2) G.debu(p.x, p.z, .6, p.hd + Math.PI); } else if (p.t < hit - .09) p.mau = th; }
    if (this.pita) { const h = p.titik(p.sendi(), E1); G.pita.titik(this.pita, h.x - G.O.x, h.y - G.O.y, h.z - G.O.z); }
    if (!this.sudah && p.t >= hit - .02) { this.sudah = 1; G.kenaAku(this, q); if (this.st !== 'serang') return; } if (this.sudah && p.t > hit + .12) this.redup();
    if (this.sudah && this.n < this.pola.length - 1 && !(G.mati || G.st === 'jatuh')) { const m = this.pola[this.n + 1].n; if (p.t >= hit + (m.c === n.c && m.i === n.i + 1 ? .03 : n.lepas)) { this.jurus(this.n + 1); return; } }
    if (p.t >= n.akhir) { this.lama = (.26 + .25 * g.k) * (this.pola.length > 1 ? 1.15 : 1); G.lepas(this); p.siaga(.32); this.ke('pulih'); }
  }
  // he sees it coming: steps out of it, or takes it on his arms
  sikapi(nama) {
    this.sibukT = .50;
    if (this.runtun >= this.s.sabar && this.kebal <= 0 && ['kitar', 'pulih', 'kena'].includes(this.st)) { /* enough of that */ const u = Math.random(), p = this.p, G = this.G, s = this.s; this.runtun = 0; this.kena = 0; if (u < .26 + s.elak * .5 && p.main(pilih(['hindarB', 'hindarB', 'hindarKi', 'hindarKa']), { masuk: [.05, .07], akar: .85, laju: 1.15 })) { this.ke('elak'); this.kebal = .34; this.balik = 1; } else if (u < .74 || G.giliran && G.giliran !== this) { p.siaga(.07); this.ke('tangkis'); this.tahanN = 0; p.jaga = .7; this.lama = .7; this.balik = 1; } else { this.balik = 0; G.rebut(this, 1); } return; }
    if (this.kebal > 0 || !['kitar', 'pulih', 'kena', 'tangkis'].includes(this.st)) return; const s = this.s, capek = smooth(1.5, 3.8, this.kena), u = Math.random(); if (this.st === 'kena' && capek < .2) return; const el = s.elak * .45 + capek * (s.elak * .5 + .16), bl = s.blok * .30 + capek * (s.blok * .5 + .22); if (u < el && this.G.pam !== this) { const p = this.p, w = p.main(pilih(['hindarB', 'hindarB', 'hindarKi', 'hindarKa']), { masuk: [.06, .08], akar: .8, laju: 1.12 }); if (w) { this.ke('elak'); this.kebal = .34; this.kena = 0; this.balik = Math.random() < .6 ? 1 : 0; } } else if (u < el + bl) { if (this.st !== 'tangkis') { this.p.siaga(.08); this.ke('tangkis'); this.tahanN = 0; } this.p.jaga = Math.max(this.p.jaga, .5); this.lama = acak(.5, .9); this.balik = Math.random() < .4 + capek * .5 ? 1 : 0; this.kena = 0; } void nama;
  }
  // thrown off his feet, and up again
  roboh(dx, dz, k, g) {
    const p = this.p, G = this.G, putar = g && Math.abs(g.sisi) > .6 && g.atas > .5, n = putar && Math.random() < .7 ? 'terputar' : g && g.atas > .5 && Math.random() < .5 ? 'terpental2' : 'terpental', c = p.k[n], t = { terpental: .42, terpental2: .50, terputar: .98 }[n]; p.mau = p.hd = Math.atan2(-dx, dz); p.main(n, { masuk: [.06, .08, 1.8], akar: n === 'terpental' ? .62 + .25 * k : 1, cermin: putar ? g.sisi * g.w < 0 : Math.random() < .5 }); p.rebah = 1; if (n === 'terpental') p.px = p.pz = 0; else p.dorong(dx, dz, 2.2 + k); this.telungkup = n === 'terputar'; void c;
    this.ke('jatuh'); this.fase = 0; this.lama = acak(.35, .8); G.lepas(this); G.nanti(t, () => { if (this.st !== 'jatuh') return; G.snd.jatuhan?.(1, G.pan(p)); G.debu(p.x, p.z, 1.3, p.hd); G.guncang(.35); });
  }
  // and not again. From here on nothing holds him up but his bones
  ko(dx, dz, k) {
    const p = this.p, sc = p.sc, R = this.jatuhan ??= new Rebah(this.raga), P = p.P, pts = R.sudut.map((q, i) => { const j = [J.armL, J.armR, J.upL, J.upR, J.foreL, J.foreR, J.handL, J.handR, J.legL, J.legR, J.footL, J.footR, J.head][i], a = E1.copy(P.P[j]); if (i === HD) a.add(E2.set(0, .085, -.012).applyQuaternion(P.G[j])); return [a.x + p.x / sc, a.y + p.y / sc, a.z + p.z / sc, R.B.r[i], R.B.w[i]]; });
    R.B.pts = pts; const vx = (p.lx || 0) * .5, vz = (p.lz || 0) * .5, tw = acak(-1.4, 1.4); R.B.put(new T.Matrix4(), (i, x, y) => { const h = clamp((y - p.y / sc) / 1.6, 0, 1), s = i === LS ? 1 : i === RS ? -1 : 0; return [vx + dx * k * (.7 + 2.5 * h) + dz * s * tw, k * (.5 + .7 * h), vz + dz * k * (.7 + 2.5 * h) - dx * s * tw]; }); this.ke('ko'); this.G.lepas(this); this.bunyi = 0; R.sL = R.sR = undefined;
  }
  // he comes round, and has had enough. lanjut: what he does next
  bangun(lanjut) { if (this.st !== 'ko') return; const p = this.p, B = this.jatuhan.B, sc = p.sc, hx = (B.x[6 * 0 + 6] || 0), T_ = this.G.K.T; void hx; const L = B.x, kep = HD * 3, pin = 2 * 3, dx = L[kep] - L[pin], dz = L[kep + 2] - L[pin + 2]; p.hd = p.mau = Math.atan2(-dx, dz); p.x = L[pin] * sc; p.z = L[pin + 2] * sc; p.y = T_.soft(p.x, p.z); p.vx = p.vz = 0; p.main('bangunT', { masuk: [.01, .01], laju: .92 }); p.rebah = 1; this.ke('bangkit'); this.lanjut = lanjut; }
  jatuh_(dt) { const B = this.jatuhan.B, sc = this.p.sc, T_ = this.G.K.T, g = (x, z) => T_.h(x * sc, z * sc) / sc; if (this.t > 7) return; const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n; i++) B.step(dt / n, g, []); for (let i = 0; i < B.n; i++) if (B.hit[i] > 1.6 && this.bunyi < 3) { this.bunyi++; this.bunyi === 1 ? this.G.snd.jatuhan?.(clamp(B.hit[i] * .22, .5, 1)) : this.G.snd.gedebuk?.(clamp(B.hit[i] * .3, .5, 1.6)); if (this.bunyi === 1) this.G.debu(B.x[i * 3] * sc, B.x[i * 3 + 2] * sc, 1, this.p.hd); } this.p.x = B.x[6] * sc; this.p.z = B.x[8] * sc; }
  gambar(dt, O, cam) { const p = this.p, r = this.raga; if (this.st === 'ko') { const R = this.jatuhan, sc = p.sc; r.mat.uniforms.uPudar.value = 0; R.ikut((x, z) => this.G.K.T.h(x * sc, z * sc) / sc); r.draw(R.ox * sc - O.x, -O.y, R.oz * sc - O.z, 0); return; } p.sikap(dt).write(r.v.value); { /* whoever gets between the eye and the fight goes thin */ const K = this.G.K, cx = cam.x + O.x, cz = cam.z + O.z, ax = K.x - cx, az = K.z - cz, l = Math.hypot(ax, az) || 1, bx = p.x - cx, bz = p.z - cz, f = (bx * ax + bz * az) / l, g = Math.abs(bx * az - bz * ax) / l, tutup = this !== this.G.target && this.st !== 'serang' && f < l - .35 && g < .95 || Math.hypot(bx, bz) < 1.3; this.pudar = damp(this.pudar || 0, tutup ? .82 : 0, tutup ? 14 : 8, dt); r.mat.uniforms.uPudar.value = this.pudar; } r.draw(p.x - O.x, p.y - O.y, p.z - O.z, Math.hypot(p.x - O.x - cam.x, p.z - O.z - cam.z)); }
}

// ---------------------------------------------------------------- the whole of it
export class Laga {
  constructor(kaki) { this.K = kaki; this.on = false; this.mode = 'lari'; this.L_ = []; this.R = {}; this.L = LEVEL[1]; this.tunggu = []; this.lam = 0; this.O = kaki.c.origin; this.v = V3(); this.siap = 0; this.S = null; this.aku = null; }
  get snd() { return this.K.sound || {}; }
  get siaga() { return this.on && this.mode === 'siaga'; }
  async load() { if (this.ld) return this.ld; this.ld = ambilLaga().then(p => { this.parts = p; }); try { await this.ld; } catch { this.ld = null; } return this.ld; }
  // bodies, shaders and all, while the picture stands still
  build() {
    if (this.siap) return true; if (!this.parts || !this.K.siap) return false; const [jurus, D, G, ia, ir] = this.parts, g = this.K.g, K = this.K; this.jurus = jurus; this.rest = K.s.rest; this.parts = null; const tA = tex(ia, { srgb: true, clamp: true, aniso: 8 }), tR = tex(ir, { clamp: true, aniso: 4 }), mat = { name: 'matel', vehicle: true, orang: { a: tA, r: tR, pudar: 1 } }, all = []; for (const k in D.k) { const r = this.R[k] = new Raga(g, bentuk(D.k[k]), mat, D.k[k].sc, this.rest); all.push(...r.meshes); }
    this.jalan = new Gerak(G.k.jalanL, G.rest); this.lari = new Gerak(G.k.lariL, G.rest); this.kilat = new Kilat(g); this.pita = new Pita(g); this.bay = new Batch(g, ...K.game.traffic.gelap, L_WORLD, ['iA'], 8); this.bay.mesh.renderOrder = 55; this.bay.begin(); this.bay.end(); this.m = new T.Matrix4(); all.push(...this.kilat.meshes, ...this.pita.meshes, this.bay.mesh); this.aku = new Petarung(jurus, this.rest, { L: K.gerak.L, lantai: K.T, tapak: (k, v) => this.tapak(this.aku, k, v) }); this.siap = 1; this.matang = 0; Promise.resolve(g.late(all)).then(() => { this.matang = 1; }); return true;
  }
  raga(k) { return this.R[k]; }
  nanti(t, f) { this.tunggu.push({ t, f }); }

  // ---- begins. o: siapa [names], level, hp, at (where they come from: [x, z] each, or a direction), selesai(won), kalah()
  mulai(o) {
    if (!this.build()) return false; const K = this.K; this.o = o; this.on = true; this.L = LEVEL[clamp(o.level ?? 1, 0, 3)]; this.hpM = o.hpM || 100; this.hp = o.hp ?? this.hpM; this.seim = 100; this.t = 0; this.akhir = 0; this.giliran = null; this.jedaG = 1.0; this.target = null; this.mau = null; this.terakhir = []; this.calon = null; this.mR = { m: 0, r: 0, th: 0 }; this.hasil = 0; this.elakT = this.balasT = 0; this.kombo = 0; this.komboT = 0; this.st = 'bebas'; this.stT = 0; this.tekan_ = {}; this.tangkisT = 9; this.tunggu.length = 0; this.lam = 0; this.pam = null; this.mode = 'lari'; this.geser = 0; this.mati = 0; this.slot = acak(-.3, .3); this.damai = o.damai ? 1 : 0;
    const n = o.siapa.length, th = o.th ?? K.yaw; this.L_ = o.siapa.map((k, i) => { if (o.di) { const q = o.di[i]; return new Matel(this, k, i).mulai(q.x, q.z, q.hd); } const a = th + (n > 1 ? (i / (n - 1) - .5) * 1.3 : 0), r = o.jauh ?? 5.5; let x = K.x + Math.sin(a) * r, z = K.z - Math.cos(a) * r; for (let q = 0; q < 14 && K.T.d(x, z) < .45; q++) { const b = a + (q & 1 ? 1 : -1) * (q + 1) * .22, w = r * (1 - q * .04); x = K.x + Math.sin(b) * w; z = K.z - Math.cos(b) * w; } return new Matel(this, k, i).mulai(x, z, Math.atan2(K.x - x, z - K.z)); }); this.snd.laga?.(); if (!this.damai) this.masuk(); this.S = K.sorot = { x: K.x, z: K.z, laga: 1, sud: .5, bob: .42, dk: 0, pit: -.17 }; if (o.sisi) this.S.s = o.sisi; { const q = this.L_[0]?.p; if (q) { this.S.x = q.x; this.S.z = q.z; this.S.ada = 1; } } K.s.kepal?.(this.damai ? 0 : 1); return true;
  }
  // talk is over
  ribut() { if (this.damai !== 1) return; this.damai = 0; this.akhir = this.hasil = 0; this.jedaG = .8; this.t = 0; this.K.tahan = 0; for (const m of this.L_) { m.p.siaga(.28); m.ke('kitar'); m.siap = acak(.2, .8); } this.K.s.kepal?.(1); if (this.mode !== 'siaga') this.masuk(); else this.st = 'bebas'; }
  // it is over, but they are still there: they come round, run, ride off. He goes where he likes
  reda() { this.damai = 2; this.pam = null; this.target = null; this.mau = null; this.tahanB = 0; if (this.mode === 'siaga') this.keluar(); if (this.K.sorot === this.S) this.K.sorot = null; this.S = null; this.K.s.kepal?.(0); }
  // he himself, in a recording: hands something over, gets up. nanti: what comes after it
  peran(nama, o = {}) { const A = this.aku; if (this.mode !== 'siaga') this.masuk(); A.main(nama, { masuk: o.masuk || [.20, .24], laju: o.laju || 1 }); A.rebah = o.rebah ? 1 : 0; this.st = 'peran'; this.stT = 0; this.mau = null; this.peranN = o.nanti; }
  // somebody is busy with it, so nothing else may start
  get sibuk() { return this.on && this.damai !== 2; }
  berhenti() { if (!this.on && !this.L_.length) return; const K = this.K; if (this.mode === 'siaga') this.keluar(); this.on = false; this.damai = 0; if (K.folk) K.folk.ribut = null; for (const m of this.L_) { m.redup(); m.raga.hide(); m.jatuhan && (m.jatuhan.ada = 0); } this.L_ = []; if (K.sorot === this.S) K.sorot = null; this.S = null; this.lam = 0; this.kilat?.hide(); this.pita?.hide(); this.bay?.begin(); this.bay?.end(); K.s?.kepal?.(0); }
  // time: for everybody alike, him too. k: how slow, t: for how long
  pelan(k, t) { this.lamK = k; this.lam = t; this.lamT = t; }
  waktu(dt) { { const F = this.K.folk; if (F) F.ribut = this.sibuk ? Object.assign(this.ri_ ??= {}, { x: this.K.x, z: this.K.z }) : null; } let k = 1; if (this.lam > 0) { this.lam -= dt; k = lerp(1, this.lamK, smooth(0, .10, this.lam)); } this.K.lk = k; this.K.ldt = dt * k; return dt * k; }
  guncang(k) { this.K.guncang = Math.max(this.K.guncang || 0, k); }
  debu(x, z, k, th) { const K = this.K, y = K.T.soft(x, z); K.perc?.mulai(K.basah() ? 0 : 1, x - this.O.x, y + .02, z - this.O.z, th, k); }
  tapak(p, k, v) { this.snd.tapak?.(this.pan(p) + (k ? .2 : -.2), v * (p === this.aku ? 1 : .7), 0, this.K.game.wet); }
  pan(p) { const y = this.K.cy ?? this.K.yaw, dx = p.x - this.K.x, dz = p.z - this.K.z; return clamp((dx * Math.cos(y) + dz * Math.sin(y)) / 5, -.8, .8); }

  // ---- in and out of his stance. In between he runs on Stride like anywhere else
  masuk() { const K = this.K, A = this.aku, L = K.gerak.L; if (this.mode === 'siaga') return; const n = L.n, t = L.t; A.di(K.x, K.z, K.hd); L.n = n; L.t = t; A.y = K.y; A.baru = [.18, .22]; A.vx = Math.sin(K.hd) * K.v * .6; A.vz = -Math.cos(K.hd) * K.v * .6; A.pasang = 1; this.mode = 'siaga'; this.st = 'bebas'; K.run = K.sprint = false; K.wish = null; }
  keluar(th) { const K = this.K, A = this.aku; if (this.mode !== 'siaga') return; this.mode = 'lari'; this.pitaku && this.pita.lepas(this.pitaku); this.pitaku = null; this.st = 'bebas'; K.taruh(A.x, A.z); K.hd = A.hd; K.y = A.y; K.v = Math.hypot(A.lx || 0, A.lz || 0); if (th !== undefined) { K.hd = th; K.gerak.sambar(th, 'Run'); } else { K.a.reset(-K.hd); K.x0 = K.x; K.z0 = K.z; K.a.position.x = K.a.position.z = 0; K.a.position.y = K.y; K.gerak.baru = [.2, .24]; } }

  // ---- wishes: they wait a quarter of a second for their moment
  tekan(apa) { if (!this.on || this.mati || this.damai) return false; if (apa === 'tangkis') { this.tahanB = 1; this.tangkisT = 0; } this.mau = { apa, t: .28 }; return true; }
  lepasB(apa) { if (apa === 'tangkis') this.tahanB = 0; }

  // whom he means: the one he pushes the stick at, otherwise the one he was at, otherwise the nearest
  pilihT(i) {
    const K = this.K, A = this.aku, m = Math.hypot(i.x, i.y), th = Math.atan2(i.x, i.y) + K.yaw; let b = null, k = 1e9; for (const q of this.L_) { if (!q.hidup) continue; const dx = q.p.x - K.x, dz = q.p.z - K.z, d = Math.hypot(dx, dz); let s = d * (q.st === 'jatuh' ? 1.8 : q.st === 'oleng' ? .5 : 1); if (m > .5) s += 2.6 * Math.abs(wrap(Math.atan2(dx, -dz) - th)); if (q === this.target) s -= m > .5 ? .5 : 1.6; if (s < k) { k = s; b = q; } } if (b !== this.target && (this.gantiT || 0) <= 0) { this.target = b; this.gantiT = .35; } void A; return this.target?.hidup ? this.target : this.target = b;
  }
  // where to stand and which way to look so that the blow lands on him, and how much of that the blow itself has to make up for
  sasar(p, q, n, most) {
    const sc = p.sc, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01, th = Math.atan2(dx, -dz), a = jauhnya(p, n, p.t), X = a.r * sc, Z = a.f * sc, off = BADAN(n.j) * (q.sc || 1), hd = wrap(th - Math.atan2(X, Math.max(.3, Z)) * .35), sn = Math.sin(hd), cs = Math.cos(hd), tx = q.x - dx / d * off + (q.lx || 0) * .05, tz = q.z - dz / d * off + (q.lz || 0) * .05; let x = tx - (cs * X + sn * Z) - p.x, z = tz - (sn * X - cs * Z) - p.z; const l = Math.hypot(x, z); if (l > most) { x *= most / l; z *= most / l; } return { hd, x, z, sisa: Math.max(0, l - most) };
  }
  // how to get into this blow out of what he is in: at what moment of it, and whether in a mirror. terus: it is the next one of the same row
  sambung(p, n) { const e = this.jurus.dari[p.nd ? p.nd.id : p.kuda]?.find(q => q.n === n), m = !!e?.m !== !!(p.nd ? p.m : p.kd < 0); return e ? { n, t: e.t, m, b: e.b, terus: !!p.nd && p.nd.c === n.c && n.i === p.nd.i + 1 } : { n, t: Math.max(n.mulai, n.hit - .4), m: p.m, b: 1 }; }

  // ---- one picture
  langkah(dt, i) {
    const K = this.K, A = this.aku; this.t += dt; { const kt = 1 / Math.max(.1, K.lk || 1); A.kt = kt; for (const m of this.L_) m.p.kt = kt; } this.gantiT = (this.gantiT || 0) - dt; for (let n = this.tunggu.length - 1; n >= 0; n--) if ((this.tunggu[n].t -= dt) <= 0) { const f = this.tunggu[n].f; this.tunggu.splice(n, 1); f(); } if (this.komboT > 0 && (this.komboT -= dt) <= 0) this.kombo = 0; this.balasT = Math.max(0, this.balasT - dt); this.tangkisT += dt; if (!this.tahanB && this.st !== 'kena' && this.tangkisT > .9) this.seim = Math.min(100, this.seim + dt * 14); const T_ = this.pilihT(i); this.dT = T_ ? Math.hypot(T_.p.x - K.x, T_.p.z - K.z) : 99;
    if (!this.damai) this.wasit(dt); for (const m of this.L_) m.step(dt); this.L_ = this.L_.filter(m => { if (m.hilang) m.raga.hide(); return !m.hilang; }); this.kamera(dt, i); if (!this.damai) this.selesai(dt);
    if (this.damai === 1 && this.mode === 'lari') { K.run = false; K.go(dt, 0, 0); return true; }
    if (this.mode === 'lari') { if (K.gerak.on) { this.st = 'guling'; return false; } if (this.st === 'guling') this.st = 'bebas'; if (!this.damai && (this.mau && this.mau.apa !== 'hindar' || !i.lari && T_ && this.dT < 5.2 && !(K.udaraT > 0))) this.masuk(); else { if (this.mau) this.mau = null; return false; } }
    if (this.st === 'bebas' && i.lari && Math.hypot(i.x, i.y) > .5 && !this.mau) { this.keluar(K.arah()); return false; }
    this.perintah(dt, i); if (this.mode !== 'siaga') return K.gerak.on ? false : true; const x0 = A.x, z0 = A.z; A.langkah(dt); K.taruh(A.x, A.z); K.y = A.y; K.hd = A.hd; K.v = dt > 0 ? Math.min(9, Math.hypot(A.lx || 0, A.lz || 0)) : K.v; K.block(x0, z0, dt); A.x = K.x; A.z = K.z; K.T.atas = 0; return true;
  }
  // his own body, picture by picture: what he wants and whether he may already have it
  perintah(dt, i) {
    const K = this.K, A = this.aku, T_ = this.target, m = Math.hypot(i.x, i.y), arah = K.arah(), th = T_ ? Math.atan2(T_.p.x - A.x, -(T_.p.z - A.z)) : m > .15 ? arah : A.hd; this.stT += dt; A.lihat = T_ ? T_.p : null; A.lihatK = this.st === 'hindar' ? .3 : .8; A.jagaM = this.tahanB && (this.st === 'bebas' || this.st === 'tangkis') || this.tangkisT < .22 && this.st === 'bebas' ? 1 : 0; const w = this.mau; this.mR = { m, r: wrap(arah - th), th }; if (w && !(this.st === 'pukul' && A.nd && w.apa !== 'hindar' && w.apa !== 'tangkis' && A.t < A.nd.hit + A.nd.lepas) && (w.t -= dt) < 0) this.mau = null; /* what is tapped during a blow waits for the end of it */ if (this.mau && this.boleh(this.mau.apa)) { const a = this.mau.apa; this.mau = null; this.laku(a, i, m, arah, th); if (this.mode !== 'siaga') return; }
    A.wx = A.wz = 0; const c = A.c; switch (this.st) {
      case 'bebas': { A.mau = th; A.belok = 11; if (m > .12) { const v = (this.tahanB ? 1.15 : 2.35) * Math.min(1, m), maju = Math.cos(wrap(arah - th)), k = maju > 0 ? 1.15 : 1; A.wx = Math.sin(arah) * v * k; A.wz = -Math.cos(arah) * v * k; } break; }
      case 'pukul': {
        const n = A.nd, g = daya(n); if (T_ && T_ === this.sT && A.t < n.hit && T_.st !== 'elak') { /* and stays with him while it is on its way */ const ex = T_.p.x - this.sX, ez = T_.p.z - this.sZ, l = Math.hypot(ex, ez), k = l > 1e-5 ? Math.min(1, 5 * dt / l) : 0; A.x += ex * k; A.z += ez * k; if (A.incar) { A.incar.x += ex; A.incar.z += ez; } } if (T_) { this.sT = T_; this.sX = T_.p.x; this.sZ = T_.p.z; } if (A.t < n.hit - .05 && T_) A.mau = this.hdS ?? th;
        if (!this.ayun && A.t >= Math.max(n.tarik, n.hit - .20)) { this.ayun = 1; if (g.k > .7) this.pitaku = this.pita.mulai(this, g.k > 1.1 ? .10 : .055); this.snd.ayun?.(g.k, 0); if (g.k > 1.1) this.snd.erang?.(g.k * .5, 0); } if (this.pitaku) { const h = A.titik(A.sendi(), E1); this.pita.titik(this.pitaku, h.x - this.O.x, h.y - this.O.y, h.z - this.O.z); if (A.t > n.hit + .09) { this.pita.lepas(this.pitaku); this.pitaku = null; } }
        if (!this.sudah && A.t >= n.hit - .012) { this.sudah = 1; this.mendarat(n, g); A.laju = Math.min(A.laju, 1.08); } if (this.pam) { this.urut(dt); break; } if (A.t >= n.akhir || A.t > n.hit + n.lepas + .04 && m > .3 && !this.mau) { A.siaga(.28); this.st = 'bebas'; } break; }
      case 'hindar': if (A.t >= c.T - .03 || A.t > .36 && m > .3) { A.siaga(.22); this.st = 'bebas'; } break;
      case 'peran': A.mau = A.rebah ? A.hd : th; if (A.t >= c.T - .06) { A.rebah = 0; A.pasang = 1; const f = this.peranN; this.peranN = null; this.keluar(); f?.(); return; } break;
      case 'tangkis': A.mau = th; if (this.stT > .30 || m > .4 && this.stT > .16) this.st = 'bebas'; break;
      case 'kena': if (this.stT > this.lama) { if (A.c) A.siaga(.2); this.st = 'bebas'; } break;
      case 'oleng': if (this.stT > .95) { this.seim = 55; A.siaga(.24); this.st = 'bebas'; } break;
      case 'jatuh': { if (this.fase === 0 && A.t >= c.T) { this.fase = 1; this.stT = 0; } if (this.fase === 1 && !this.mati && (this.stT > .5 || m > .3 && this.stT > .12)) { this.fase = 2; A.main('bangunT', { masuk: [.18, .2], laju: 1.35 }); } if (this.fase === 2 && A.t >= A.c.T - .06) { A.rebah = 0; A.pasang = 1; A.siaga(.22); this.st = 'bebas'; } break; }
    }
  }
  // parry and dodge break off anything. Only somebody lying on his back has to get up first
  boleh(apa) {
    const A = this.aku, st = this.st; if (this.mati) return false; if (st === 'jatuh') return false; if (apa === 'hindar') return st !== 'hindar' || A.t > .24; if (apa === 'tangkis') return !(st === 'hindar' && A.t < .16); /* a blow: */ if (this.pam) return false; if (st === 'pukul') { const n = A.nd; if (!this.sudah || A.t < n.hit + .02) return false; if (this.calon?.apa !== apa) this.calon = { apa, e: this.pilihan(apa) }; return this.calon.e?.terus || A.t >= n.hit + n.lepas * .82; } if (st === 'hindar') return A.t > .20; if (st === 'tangkis') return this.stT > .05; if (st === 'kena') return this.stT > .26; if (st === 'oleng') return this.stT > .7; return true;
  }
  laku(a, i, m, arah, th) {
    const A = this.aku, K = this.K; if (this.pam && (a === 'hindar' || a === 'tangkis')) this.pam = null; if (this.pitaku) { this.pita.lepas(this.pitaku); this.pitaku = null; } this.calon = null; if (a === 'tangkis') { if (A.c) A.siaga(.09, .12, 2); this.st = 'bebas'; return; } if (a === 'hindar') { this.hindar(m > .25, arah, th); return; } this.pukul(a); void K;
  }

  // ---- out of the way. The second one straight after the first is a roll
  hindar(ada, arah, th) {
    const A = this.aku, K = this.K, T_ = this.target; K.napas = Math.max(0, K.napas - .07); K.nT = .35; if (this.st === 'hindar' && ada) { this.keluar(); K.inp.lari = 0; K.gerak.mulai('guling', arah, Math.random() < .5, .03); K.sound.guling?.(); this.st = 'guling'; this.elakT = K.game.t; return; }
    const r = ada ? wrap(arah - th) : Math.PI, a = Math.abs(r); let n, d = 1.85, lari = arah; if (!ada || a > 2.3) { n = 'hindarB'; d = 1.7; lari = ada ? arah : th + Math.PI; } else { n = r < 0 || a < .25 && Math.random() < .5 ? 'hindarKi' : 'hindarKa'; if (a < .7) lari = th + (n === 'hindarKi' ? -.75 : .75); } if (K.napas < .05) d *= .6;
    A.hd = A.hd; A.mau = th; A.main(n, { masuk: [.07, .09, 1.6], akar: 0, laju: 1.04, cermin: false, belok: 10, tarik: { x: Math.sin(lari) * d, z: -Math.cos(lari) * d, t: .36, p: 2.0 } }); A.kd = n === 'hindarB' ? 1 : A.kd; this.st = 'hindar'; this.stT = 0; this.elakT = K.game.t; this.sah = 0; A.jaga = 0; K.kam.hentak(-.04, 3.5, n === 'hindarKi' ? -.014 : n === 'hindarKa' ? .014 : 0); K.sound.desir?.(.7); this.debu(A.x, A.z, .7, lari + Math.PI); K.hemb0 = .9; void T_;
  }
  get kebal() { const A = this.aku; return this.mode === 'lari' ? !!this.K.gerak.kebal : this.st === 'hindar' && A.t > .015 && A.t < .32 || this.st === 'jatuh' || !!this.pam || this.mati; }

  // ---- a blow. Which one: one that what he is doing runs into of its own accord, that reaches as far as it has to, and that was not just there
  pilihan(a) {
    const A = this.aku, T_ = this.target, d = this.dT, { m, r } = this.mR, ber = this.st === 'pukul' && A.nd, L = this.jurus.dari[ber ? A.nd.id : A.kuda], m0 = !!(ber ? A.m : A.kd < 0), pilih_ = a === 'berat' ? BERAT : this.balasT > 0 ? BALAS : m > .3 && Math.abs(r) > 2.3 && d < 2.2 ? DORONG : null, kaki = a === 'tendang', m1 = A.m; let b = null, k = 1e9;
    for (const e of L) {
      const n = e.n, terus = ber && n.c === A.nd.c && n.i === A.nd.i + 1; if (n.s || (pilih_ ? !pilih_.has(n.id) : n.kaki !== kaki || n.c === 'dobrak' || n.b && !(d > 2.6))) continue; const lead = n.hit - (terus ? A.t : e.t), i = this.terakhir.indexOf(n.id); let s = e.b - (terus ? .08 : 0) + Math.random() * .07 + (i < 0 ? 0 : .24 - .035 * i) + .3 * Math.max(0, lead - (ber ? .55 : .42)); if (T_ && d < 6) { A.m = !!e.m !== m0; const f = jauhnya(A, n, terus ? A.t : e.t).f * A.sc + BADAN(n.j) - d; A.m = m1; s += .24 * Math.max(0, f - .15) + .16 * Math.max(0, -f - .45) + 1.5 * Math.max(0, -f - Math.min(d > 2.05 ? 2.4 : 1, .2 + 4.6 * lead / 1.2)); /* and never one that cannot get there */ } if (s < k) { k = s; b = { n, t: e.t, m: !!e.m !== m0, terus }; } }
    return b;
  }
  pukul(a) {
    const A = this.aku, T_ = this.target, d = this.dT; if (T_?.st === 'oleng' && d < 3.0) { this.akhiri(T_); return; } const e = this.calon?.apa === a && this.calon.e || this.pilihan(a), balas = this.balasT > 0; this.calon = null; if (!e) return; this.terakhir.unshift(e.n.id); if (this.terakhir.length > 6) this.terakhir.pop();
    this.mainkan(e, { dalam: balas ? .30 : a === 'berat' || e.n.b ? .46 : this.st === 'pukul' ? .34 : .28, most: balas ? 2.8 : d > 2.05 ? 2.4 : 1.0, th: this.mR.th }); this.bonus = balas ? 1.6 : 1; this.balasT = 0; void A;
  }
  // into it. dalam: how soon it ought to land. It never runs more than a third faster than somebody really did it
  mainkan(e, o) {
    const A = this.aku, T_ = this.target, n = e.n, g = daya(n), terus = e.terus && A.nd, laju = clamp((n.hit - (terus ? A.t : e.t)) / o.dalam, 1, 1.34); if (terus) A.terus(n, laju); else A.main(n, { dari: e.t, cermin: e.m, laju, masuk: this.st === 'pukul' ? [.13, .17] : [.10, .14], belok: 16 }); this.hdS = undefined; this.sT = T_; if (T_) { this.sX = T_.p.x; this.sZ = T_.p.z; }
    if (T_ && this.dT < 6) { const s = this.sasar(A, T_.p, n, Math.min(o.most, .2 + 4.6 * (n.hit - A.t) / laju)); this.hdS = A.mau = s.hd; A.tarik = { x: s.x, z: s.z, t: n.hit - .008, t0: A.t, u: 0 }; const j = T_.p.P.P[g.atas > .6 ? J.head : g.atas > .25 ? J.sp2 : J.sp0]; A.incar = { j: A.sendi(), t: n.hit, k: s.sisa > .35 ? 0 : .85, x: T_.p.x + j.x * T_.p.sc, y: T_.p.y + (j.y + (g.atas > .6 ? .03 : 0)) * T_.p.sc, z: T_.p.z + j.z * T_.p.sc }; if (!o.pam) T_.sikapi(n); } else A.mau = o.th ?? A.hd; this.st = 'pukul'; this.stT = 0; this.sudah = 0; this.ayun = 0; this.bonus = 1; if (this.pitaku) { this.pita.lepas(this.pitaku); this.pitaku = null; }
  }
  // the moment it arrives: who is there?
  mendarat(n, g) {
    const A = this.aku, w = A.m ? -1 : 1, h = A.titik(A.sendi(), E1), hx = h.x, hy = h.y, hz = h.z, lebar = LEBAR.has(n.c); let ada = 0; for (const m of this.L_) { if (!m.hidup || m.st === 'jatuh' && m.fase > 0) continue; const p = m.p, dx = p.x - A.x, dz = p.z - A.z, d = Math.hypot(dx, dz), f = Math.sin(A.hd) * dx / d - Math.cos(A.hd) * dz / d, near = Math.hypot(p.x - hx, p.z - hz); if (this.pam === m ? d > 2.6 : !(near < .50 || lebar && d < n.jauh + .45 && f > .35) || f < -.1) continue; /* the last blows find him whatever stands in between */ if (m.kebal > 0 || m.st === 'elak' && p.t < .32) { if (m === this.target) this.snd.ayun?.(.5, 0); continue; } ada++; this.kenaDia(m, n, g, w, dx / d, dz / d, hx, hy, hz, ada); } if (!ada && this.pam) { this.pam = null; this.st = 'bebas'; A.siaga(.24); }
  }
  kenaDia(m, n, g, w, dx, dz, hx, hy, hz, ke) {
    const A = this.aku, K = this.K, p = m.p, s = m.s, O = this.O, pam = this.pam === m, balas = this.bonus || 1, x = hx * .4 + (p.x - dx * .14) * .6, z = hz * .4 + (p.z - dz * .14) * .6, y = hy, th = Math.atan2(dx, -dz); this.kombo++; this.komboT = 2.2; if (m.st === 'tangkis' && !pam && g.k < 1.4) { /* on his arms */ m.hp -= g.l * .12; m.seim -= g.s * .75; p.kejut(dx, dz, g.k * .4, .3, 0); p.dorong(dx, dz, g.dor * .8 + .5); A.beku = p.beku = .045; p.getar = .6; if (++m.tahanN > 1 && m.balik !== 2) { m.balik = 2; m.lama = Math.min(m.lama, m.t + .16); } this.kilat.mulai(3, x - O.x, y - O.y, z - O.z, th, .7 * g.k); this.snd.blok?.(g.k, this.pan(p)); K.kam.hentak(-.02, 1, 0); if (m.seim > 0) return; } else {
      const l = g.l * balas * (pam ? this.pamN < this.pamL.length ? .8 : 4.2 : 1); m.hp -= l; m.seim -= g.s * (balas > 1 || g.k > 1.4 ? balas : .5); m.kena += .6 + g.k * .5; m.runtun++; const beku = (.018 + .052 * g.k * g.k) * (pam && this.pamN >= this.pamL.length ? 1.6 : 1); /* a light one is hardly felt, a heavy one is */ A.beku = beku; p.beku = beku * 1.15; p.getar = 1; this.kilat.mulai(0, x - O.x, y - O.y, z - O.z, th, .75 + .45 * g.k); this.snd.pukul?.(g.k, this.pan(p), g.atas); if (ke === 1) { K.kam.hentak(-.035 * g.k, 2.2 * g.k, .010 * g.k * (g.sisi * w || (Math.random() < .5 ? 1 : -1))); this.guncang(.22 + .30 * g.k); K.buzz?.(Math.round(8 + 14 * g.k)); } p.kejut(dx, dz, .22 + g.k * 1.0, g.atas, g.sisi * w); if (Math.random() < .35 * g.k) this.snd.erang?.(.5 + .3 * g.k, 1 + m.i, this.pan(p)); if (m.hp > 0 && (g.k > 1.1 || m.runtun > 2)) this.celoteh(['g4', 'g5'], m, .34); }
    p.lihatK = 0; p.redam = 1; const akhir = pam && this.pamN >= this.pamL.length; if (m.hp <= 0 && (!pam || akhir)) { this.tumbang(m, dx, dz, g, akhir); return; } if (pam) { if (akhir) { m.roboh(dx, dz, 1, { ...g, w }); m.seim = s.seim; } else { if (p.nama !== 'pusing') p.main('pusing', { masuk: [.12, .16, 1.5], dari: acak(0, 1.5) }); p.dorong(dx, dz, .5); } return; }
    p.dorong(dx, dz, (.8 + g.dor) * s.berat); if (m.seim <= 0 && m.st !== 'oleng') { this.lepas(m); m.ke('oleng'); m.seim = 0; p.main('pusing', { masuk: [.14, .18], dari: acak(0, 1) }); this.snd.oleng?.(this.pan(p)); this.pesan('oleng', m); return; }
    if (m.st === 'oleng') return; const bisa = g.k * balas > s.teguh || m.seim < s.seim * .3; if (m.st === 'serang' && (m.merah || g.k * balas < s.teguh + .85)) return; /* he goes through with it: a jab does not stop him any more, a good kick does */ if (!bisa) return; this.lepas(m); if (g.k > 1.4 && Math.random() < .55 * s.berat || g.dor > 2.9 && Math.random() < .35 * s.berat) { m.roboh(dx, dz, .5, { ...g, w }); return; } m.ke('kena'); m.lama = .22 + .20 * g.k; m.siap = Math.max(m.siap, .25); if (g.k > 1.12) p.main(Math.random() < .5 ? 'goyah' : 'terhempas', { masuk: [.07, .09, 1.7], cermin: w * (g.sisi || 1) < 0, laju: 1.15 }); else p.siaga(.16, .18, 1.5);
  }
  tumbang(m, dx, dz, g, akhir) { const sisa = this.L_.filter(q => q.hidup && q !== m).length; m.hp = 0; m.ko(dx, dz, .55 + .55 * g.k + (akhir ? .5 : 0)); this.pam = null; this.hp = Math.min(this.hpM, this.hp + 8); this.pelan(sisa ? .35 : .24, sisa ? .28 : 1.0); if (!sisa) { this.K.kam.hentak(-.08, -7, 0); this.akhir = .001; } this.snd.erang?.(1, 1 + m.i, this.pan(m.p)); if (sisa) { const q = this.L_.find(z => z.hidup && z !== m); this.nanti(.8, () => { if (q?.hidup && !this.mati) { this.celT = 0; this.celoteh(['g5', 'g6'], q, .8); } }); } this.pesan('ko', m); if (this.target === m) { this.target = null; this.gantiT = 0; } }

  // ---- the end of somebody who can no longer stand straight
  akhiri(m) { const A = this.aku; this.pam = m; this.lepas(m); this.pamL = pilih(PAMUNGKAS.filter(q => q !== this.pamL)); this.pamN = 0; this.giliran = null; this.jedaG = 1.4; m.kebal = 0; m.t = 0; this.target = m; this.gantiT = 2; this.urut(0, 1); this.K.kam.hentak(0, -4, 0); this.pesan('pamungkas', m); }
  urut(dt, dulu) {
    const A = this.aku, m = this.pam; if (!m) return; m.t = 0; m.p.mau = Math.atan2(A.x - m.p.x, -(A.z - m.p.z)); const habis = this.pamN >= this.pamL.length, n = habis ? null : this.jurus.n[this.pamL[this.pamN]], e = n && this.sambung(A, n);
    if (!dulu && !(this.sudah && A.t >= A.nd.hit + (e?.terus ? .03 : A.nd.lepas * .8))) { if (habis && !this.sudah && A.t > A.nd.hit - .11 && !this.pamS) { this.pamS = 1; this.pelan(.30, .46); } return; }
    if (habis) { if (A.t >= Math.min(A.nd.akhir, A.nd.hit + .55)) { this.pam = null; A.siaga(.3); this.st = 'bebas'; } return; } this.pamN++; this.pamS = 0; this.mainkan(e, { dalam: this.pamN >= this.pamL.length ? .44 : .30, most: 2.4, pam: 1 });
  }

  // ---- and what comes back at him
  kenaAku(m, q) {
    const A = this.aku, K = this.K, p = m.p, n = p.nd, g = daya(n), h = p.titik(p.sendi(), E1), hx = h.x, hy = h.y, hz = h.z, X = K.x, Z = K.z, dx = X - p.x, dz = Z - p.z, d = Math.hypot(dx, dz) || .01, ux = dx / d, uz = dz / d, w = p.m ? -1 : 1, O = this.O, near = Math.hypot(X - hx, Z - hz), kena = near < .60 && d < n.jauh * p.sc + BADAN(n.j) + .55; if (this.mati) return;
    if (this.kebal) { if ((near < 1.5 || d < 2.4) && !this.sah && (this.st === 'hindar' && A.t < .30 || this.mode === 'lari' && K.gerak.t < .30)) { /* only just */ this.sah = 1; this.balasT = 1.5; this.pelan(.22, .55); this.seim = Math.min(100, this.seim + 18); m.seim -= 12; K.napas = Math.min(1, K.napas + .2); this.snd.elak?.(); this.pesan('elak', m); this.K.kam.hentak(0, -5, 0); this.K.buzz?.(12); } return; }
    if (!kena) return; const x = hx * .5 + (X - ux * .2) * .5, y = hy, z = hz * .5 + (Z - uz * .2) * .5, th = Math.atan2(ux, -uz), hadap = this.mode === 'siaga' ? Math.abs(wrap(Math.atan2(-ux, uz) - A.hd)) < 1.9 : false;
    // turned aside
    if (hadap && this.tangkisT < .215 && !q.merah && this.st !== 'hindar') { this.tepis(m, q, g, x, y, z, w, ux, uz); return; }
    if (hadap && this.tahanB && !q.merah && (this.st === 'bebas' || this.st === 'tangkis')) { this.hp -= g.l * .14 * this.L.luka; this.seim -= g.s * .85; A.kejut(ux, uz, g.k * .4, .3, 0); A.dorong(ux, uz, g.dor * .7 + .5); A.beku = p.beku = .05; A.getar = .5; this.kilat.mulai(3, x - O.x, y - O.y, z - O.z, th, .8); this.snd.blok?.(g.k, 0); K.kam.hentak(-.03, 0, 0); this.guncang(.3); K.buzz?.(14); if (this.seim <= 0) this.olengkan(); return; }
    this.luka(m, q, g, x, y, z, w, ux, uz, th);
  }
  // what they shout while they are at it. Never two at a time, and not at every blow
  celoteh(L, m, p) { const t = performance.now(); if (!this.K.ucap || t < (this.celT || 0) || Math.random() > p) return; let id = L[Math.floor(Math.random() * L.length)]; if (id === this.celI && L.length > 1) id = L[(L.indexOf(id) + 1) % L.length]; this.celI = id; this.celT = t + 2400 + 2200 * Math.random(); this.K.ucap(id, m); }
  olengkan() { const A = this.aku; this.seim = 0; this.st = 'oleng'; this.stT = 0; this.tahanB = 0; if (this.mode !== 'siaga') this.masuk(); A.main('goyah', { masuk: [.08, .11, 1.5] }); this.snd.oleng?.(0); this.jedaG = Math.max(this.jedaG, .35); }
  luka(m, q, g, x, y, z, w, ux, uz, th) {
    const A = this.aku, K = this.K, O = this.O, p = m.p; if (this.mode !== 'siaga') { K.gerak.stop(); this.masuk(); } this.pam = null; if (this.pitaku) { this.pita.lepas(this.pitaku); this.pitaku = null; } this.hp -= g.l * this.L.luka; this.seim -= g.s * .7; if (this.kombo > 5) this.celT = 0; this.kombo = 0; this.nanti(.30, () => { if (m.hidup && !this.mati) this.celoteh(['g1', 'g2', 'g3'], m, .5); }); A.beku = .03 + .05 * g.k * g.k; p.beku = A.beku * .8; A.getar = 1; A.tahan = null; this.kilat.mulai(0, x - O.x, y - O.y, z - O.z, th, .7 + .4 * g.k); this.snd.pukul?.(g.k, 0, g.atas); this.snd.erang?.(.5 + .3 * g.k, 0); A.kejut(ux, uz, g.k, g.atas, g.sisi * w); K.kam.hentak(-.07 * g.k, 2.5, .022 * g.k * (g.sisi * w || 1)); this.guncang(.45 + .3 * g.k); K.buzz?.(Math.round(20 + 25 * g.k)); { const u = K.g.post?.uHurt; if (u) u.value = Math.max(u.value, .35 + .25 * g.k); } this.sakit = 1;
    if (this.hp <= 0) { this.hp = 0; this.kalah(m, ux, uz, g); return; } A.dorong(ux, uz, g.dor * .8); if (q.merah || g.k > 1.5) { A.hd = A.mau = Math.atan2(-ux, uz); A.main('terpental', { masuk: [.05, .06], akar: .7 }); A.rebah = 1; A.px = A.pz = 0; this.st = 'jatuh'; this.fase = 0; this.stT = 0; this.jedaG = 1.4; this.nanti(.42, () => { this.snd.jatuhan?.(1); this.debu(A.x, A.z, 1.2, A.hd); this.guncang(.5); }); return; } if (this.seim <= 0) { this.olengkan(); return; } this.st = 'kena'; this.stT = 0; this.lama = .24 + .14 * g.k; if (g.k > 1.12) A.main(Math.random() < .5 ? 'goyah' : 'terhempas', { masuk: [.07, .09, 1.7], cermin: w * (g.sisi || 1) < 0, laju: 1.25 }); else A.siaga(.16, .18, 1.5);
  }
  // his arm meets the blow halfway and takes it along, past him. Six ways, by where it comes from; then the other one stands open
  tepis(m, q, g, x, y, z, w, ux, uz) {
    const A = this.aku, K = this.K, p = m.p, O = this.O, sn = Math.sin(A.hd), cs = Math.cos(A.hd), rel = (x - A.x) * cs + (z - A.z) * sn, kaki = p.nd.kaki, kanan = rel > .03 || Math.abs(rel) <= .03 && w < 0, h = y - A.y, v = Math.floor(Math.random() * 3), s = kanan ? 1 : -1, t = V3(x - ux * .20, y, z - uz * .20); /* halfway along the other one's forearm, not on his own nose */ if (A.c) A.siaga(.07, .10, 2.4); const g_ = (r, u, f) => ({ gx: cs * r + sn * f, gy: u, gz: sn * r - cs * f }), a = kanan ? 1 : 0; let L, tw = 0, dip = 0, sam = 0;
    if (kaki || h < 1.0) { if (v === 0) { L = [{ w: a, x: t.x, y: t.y, z: t.z, ...g_(s * 1.6, -.9, -.4), siku: -.2 }, { w: 1 - a, x: A.x + sn * .22, y: A.y + 1.32, z: A.z - cs * .22, ...g_(0, 0, 0) }]; tw = -s * .5; sam = s * -1.3; dip = 1; } else { L = [0, 1].map(k => ({ w: k, x: t.x + cs * (k ? .06 : -.06), y: t.y + .02, z: t.z + sn * (k ? .06 : -.06), ...g_(s * 1.0, -1.2, 0), siku: -.1 })); tw = -s * .3; dip = 1.3; sam = v === 1 ? s * -.9 : 0; } }
    else if (v === 0) { L = [{ w: a, x: t.x, y: t.y, z: t.z, ...g_(s * 2.7, -.5, -.3) }, { w: 1 - a, x: A.x + sn * .20, y: A.y + 1.30, z: A.z - cs * .20, ...g_(0, 0, 0) }]; tw = s * .35; sam = -s * 1.0; } // from the inside out, with the near hand
    else if (v === 1) { L = [{ w: 1 - a, x: t.x, y: t.y, z: t.z, ...g_(s * 2.3, -.9, .3) }, { w: a, x: A.x + sn * .16 + cs * s * .12, y: A.y + 1.18, z: A.z - cs * .16 + sn * s * .12, ...g_(0, 0, 0) }]; tw = s * .75; sam = -s * 1.4; } // across, with the far one, and round to his side
    else { L = [0, 1].map(k => ({ w: k, x: t.x + cs * (k ? .07 : -.07), y: t.y + .05, z: t.z + sn * (k ? .07 : -.07), ...g_(s * 1.0, 1.7, .2), siku: -.5 })); tw = s * .2; dip = .7; sam = -s * .5; } // both, up and away
    A.tahan = { t: 0, T: .46, naik: .05, turun: .22, L }; if (!kaki) { const l = L[0], j = GAGANG_[p.sendi()]; if (j !== undefined) p.tahan = { t: 0, T: .32, naik: .05, turun: .18, L: [{ ...l, w: j, x: l.x + ux * .10, y: l.y - .02, z: l.z + uz * .10, siku: -.6 }] }; } /* and takes that arm along */ A.dada.v.y += tw * 17; A.runduk = Math.min(1, dip * .7); A.dorong((cs * sam + sn * .2) * 1.7, (sn * sam - cs * .2) * 1.7, 1); this.st = 'tangkis'; this.stT = 0; this.tangkisT = .5; this.seim = Math.min(100, this.seim + 14); this.balasT = 1.1; A.beku = .075; p.beku = .11; p.getar = .7; this.pelan(.30, .16); this.kilat.mulai(1, x - O.x, y - O.y, z - O.z, Math.atan2(cs * s, -sn * s), 1.0 + .2 * g.k); this.snd.tepis?.(g.k); K.kam.hentak(-.03, -3.5, .012 * s); this.guncang(.35); K.buzz?.(22); this.pesan('tangkis', m);
    m.seim -= 24 + 9 * g.k; m.redup(); p.kejut(cs * s * .8 - ux * .5, sn * s * .8 - uz * .5, 1.1, .5, s * -.8); p.dorong(cs * s * .6 - ux, sn * s * .6 - uz, .9); if (m.seim <= 0) { this.lepas(m); m.ke('oleng'); m.seim = 0; p.main('pusing', { masuk: [.12, .16], dari: acak(0, 1) }); this.pesan('oleng', m); } else if (m.n < m.pola.length - 1 && g.k < 1.1) { /* the next one of the row still comes */ m.sudah = 1; } else { this.lepas(m); m.ke('terbuka'); m.lama = .80; m.runtun = -2; p.main('goyah', { masuk: [.07, .10, 1.6], laju: 1.0, cermin: s < 0 }); }
  }
  kalah(m, ux, uz, g) { const A = this.aku; this.mati = 1; this.st = 'jatuh'; this.fase = 0; this.stT = 0; A.hd = A.mau = Math.atan2(-ux, uz); A.main('terpental', { masuk: [.05, .06], akar: .8 }); A.rebah = 1; this.pelan(.2, 1.3); this.akhir = -.001; this.nanti(.42, () => { this.snd.jatuhan?.(1.2); this.debu(A.x, A.z, 1.4, A.hd); this.guncang(.6); }); this.pesan('kalah', m); void g; }

  // ---- whose turn it is. Never two at once, never somebody behind the camera, and nobody kicks a man who is reeling
  lepas(m) { if (this.giliran === m) { this.giliran = null; this.jedaG = Math.max(this.jedaG, acak(.18, .55) * this.L.jeda); } }
  rebut(m) { if (this.giliran && this.giliran !== m || this.pam || this.mati) { m.siap = .1; m.ke('kitar'); return; } this.giliran = m; m.ambil(this.polaU(m, .5)); m.cepat = 1; if (m.d < 1.7) m.serang(); }
  polaU(m, dekat) { const L = m.s.pola.filter(q => q !== m.dulu && !(this.t < 7 && q[0][0] === '!')); void dekat; return m.dulu = pilih(L); }
  wasit(dt) { if (this.akhir || this.pam) return; this.jedaG -= dt; if (this.giliran && (!this.giliran.hidup || !this.giliran.sibuk)) this.giliran = null; if (this.giliran || this.jedaG > 0 || this.st === 'oleng' || this.st === 'jatuh') return; let b = null, k = 1e9; const y = this.K.ys ?? this.K.yaw; for (const m of this.L_) { if (m.st !== 'kitar' || m.siap > 0) continue; const a = Math.abs(wrap(Math.atan2(m.p.x - this.K.x, -(m.p.z - this.K.z)) - y)); if (a > 1.35) continue; const s = m.d + a * 1.2 + Math.random() * 2; if (s < k) { k = s; b = m; } } if (b) { this.giliran = b; b.ambil(this.polaU(b)); b.cepat = 0; } }
  // where each of them waits: spread out in front of him
  tempat(m) { const K = this.K, L = this.L_.filter(q => q.hidup), n = L.length, i = L.indexOf(m), T_ = this.target, y = K.ys ?? K.yaw; if (m === this.target || n < 2) { const th = Math.atan2(m.p.x - K.x, -(m.p.z - K.z)) + m.arah * .30; if (this.t % 5 < .02) m.arah = -m.arah; const r = m.s.r + .25 * Math.sin(this.t * .9 + m.i * 2); return this.v.set(K.x + Math.sin(th) * r, 0, K.z - Math.cos(th) * r); } const s = L.filter(q => q !== T_).indexOf(m), th = y + (s & 1 ? -1 : 1) * (.52 + .16 * Math.sin(this.t * .5 + m.i)) * (n > 2 ? 1 : (T_ ? Math.sign(wrap(Math.atan2(T_.p.x - K.x, -(T_.p.z - K.z)) - y)) || 1 : 1) * -1), r = m.s.r + 1.3; /* on the far side, seen from the eye, and never in front of the two who are at it */ void i; return this.v.set(K.x + Math.sin(th) * r, 0, K.z - Math.cos(th) * r); }

  // ---- the eye: over his shoulder, both of them in the picture
  kamera(dt, i) { const K = this.K, S = this.S, T_ = this.pam || this.target; if (!S) return; const ko = !T_ && this.L_[0] && !this.L_.some(m => m.hidup) ? this.L_[this.L_.length - 1] : null, q = T_ || ko; if (!q || this.mode === 'lari' && this.dT > 6.5) { if (K.sorot === S) K.sorot = null; return; } K.sorot = S; const e = 1 - Math.exp(-9 * dt); if (!S.ada) { S.x = q.p.x; S.z = q.p.z; S.ada = 1; } S.x += (q.p.x - S.x) * e; S.z += (q.p.z - S.z) * e; const d = Math.hypot(S.x - K.x, S.z - K.z), p = this.pam, usai = this.akhir > .9; if (this.damai) { /* only words: closer, and nearer to eye level */ const tg = smooth(1.1, .6, K.g.cam.aspect); S.sud = damp(S.sud, lerp(.62, .50, tg), 2.6, dt); S.dk = damp(S.dk, lerp(.9, .55, tg), 3, dt); S.bob = damp(S.bob, .55, 4, dt); S.rb = damp(S.rb || 0, 0, 3, dt); S.pit = -.09; return; } const tegak = smooth(1.1, .6, K.g.cam.aspect); /* a phone held upright sees only so much to the sides */ const rob = this.st === 'jatuh' && this.stT > .12 ? this.mati ? 1 : .55 : 0; /* he lies there: from higher up and further back, so that one sees him */ S.sud = damp(S.sud, p ? 1.1 : rob ? .34 : lerp(.95, lerp(.50, .36, tegak), smooth(1.2, 3.2, d)), 2.6, dt); S.dk = damp(S.dk, rob ? -.5 - .7 * rob : clamp((d - 1.4) * (usai ? .6 : lerp(.40, .62, tegak)), 0, 2.4) - (p ? 1.2 : usai ? .3 : lerp(.9, .62, tegak)), 3, dt); S.bob = damp(S.bob, rob ? -.02 - .26 * rob : .5, 4, dt); S.rb = damp(S.rb || 0, rob ? 1.05 + .15 * rob : 0, rob ? 5 : 3, dt); S.pit = p ? -.06 : -.17 - .26 * rob; void i; }

  selesai(dt) { if (!this.akhir) { if (!this.L_.some(m => m.hidup)) this.akhir = .001; return; } if (this.akhir > 0) { this.akhir += dt; if (this.akhir > 2.2 && !this.hasil) { this.hasil = 1; this.o.selesai?.(1); } } else { this.akhir -= dt; if (this.akhir < -2.6 && !this.hasil) { this.hasil = -1; this.o.selesai?.(0); } } }
  // up again after a defeat, for whoever only practises
  bangkit() { const A = this.aku; this.mati = 0; this.hp = this.hpM; this.seim = 100; this.akhir = 0; this.hasil = 0; this.st = 'jatuh'; this.fase = 1; this.stT = 1; void A; }
  // the last one standing has had enough
  kabur() { for (const m of this.L_) if (m.hidup) { m.lariTh = Math.atan2(m.p.x - this.K.x, -(m.p.z - this.K.z)); m.p.siaga(.2); m.ke('kabur'); m.p.baru = [.2, .2]; } }
  pesan(apa, m) { this.K.lagaUI?.(apa, m, this); }

  // ---- what he looks like: the stance goes into P, the way kaki.js wants it
  sikap(P, dt) { const K = this.K, A = this.aku, S = A.sikap(dt); P.copy(S); for (let j = 0; j < NJ; j++) { P.G[j].copy(S.G[j]); P.P[j].copy(S.P[j]); } P.p.x += K.x - K.x0; P.p.y += K.y; P.p.z += K.z - K.z0; P.run().write(K.s.v.value); }
  draw(dt) {
    if (!this.siap) return; const O = this.O, C = this.K.g.cam.position; if (!this.on) return; this.kilat.step(dt); this.pita.step(dt); const b = this.bay; b.begin(); for (const m of this.L_) { m.gambar(dt, O, C); const p = m.p; this.m.makeRotationY(-p.hd); this.m.scale(E1.set(.86, 1, .80)); this.m.setPosition(p.x - O.x, K_y(this.K, p) - O.y + .022, p.z - O.z); b.push(this.m.elements, [.43, .40, .36, m.st === 'ko' ? .55 : .42]); } b.end();
  }
}
const K_y = (K, p) => p.y ?? K.T.soft(p.x, p.z);
void bytes; void U;
