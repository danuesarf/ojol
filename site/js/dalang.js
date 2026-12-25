// The Dalang Gerhana, who has the sun. He sits in the road with his legs crossed and the disc behind his head, and gets up without a hand on the ground. He holds nothing: his hands lead the disc the way they lead the figures of a shadow play, and at the
// end of his play he covers the sun itself. What that is made of: surya.js; the moves: tools/orang/cakraan.py
import { U, damp, lerp } from './gfx.js';
import { Jawara } from './jawara.js';
import { lega } from './saktidasar.js';
import { MERAH } from './sakti.js';
import { TURUN, SURYA, LINGKAR } from './surya.js';
import { TOTAL } from './api.js';

const KUNCI = .46; // so long before it comes down it stops following him
export class Dalang extends Jawara {
  jauhSakti = 6.4; lamaP = 1.72;
  constructor(G, jenis, i) {
    super(G, jenis, i); const S = this.sk, p_ = () => this.p; S.o = { ...this.umum(S),
      kembali: () => { if (this.hidup && !p_().sj) { this.pus.st = 'tangan'; p_().sj = this.pus; } },
      keluar: q => { G.pesan(q.lepas === 1 ? 'lolos' : 'jatuh', this); if (q.lepas === 1) { G.nanti(.22, () => { if (G.bidik && G.st === 'bos') G.bidik.lepas(); }); return; } const k = S.kolom, hd = Math.atan2(q.ox, -q.oz), th = lega(G, k.x + q.ox * 1.4, k.z + q.oz * 1.4, hd + 2.0, 9.6); G.bk_.mulai([{ T: 1.30, pel: 2, p: [[.6, -9.2, .70], [.4, -8.7, .95]], l: [[.0, 0, 1.9], [.0, 0, 1.6]], f: [60, 57], r: [.04, .0] }], { x: k.x + q.ox * 1.4, y: k.y, z: k.z + q.oz * 1.4, hd: th + Math.PI }); }, darat: () => { G.jedaG = 1.3; },
      hantam: k => { this.sakti = 0; G.lepas(this); G.jedaG = 2.6; /* now he has nothing in his hands but that */ G.pilar = { x: k.x, z: k.z, r: 1.3 }; G.dekatM = 5.6; G.dongak = .06; },
      // the last of it stands still for a moment before it falls together: time to get away from it
      tegang: k => { S.cincin(1, k.x, k.z, { r: [0, 4.4], umur: .88, terang: 1.15, warna: MERAH, a: .85 }); S.bunyi('tegang', k); }, ombak: (m, ux, uz) => G.terjang(this, { l: 19, s: 45, k: 1.5, ux, uz, dor: 6.4, jatuh: 1 }), semburan: (m, ux, uz) => G.terjang(this, { l: 12, s: 30, k: 1.2, ux, uz, dor: 3.2, jatuh: 1 }),
    };
    S.kejar = () => G.mati || S.L.some(q => !q.m && !q.lepas) ? null : G.aku;
  }
  mulai(x, z, hd) { super.mulai(x, z, hd); const S = this.sk; this.sk.pasang(this.p, this.pus, () => [null]); S.gelapD = lerp(.26, .08, U.uNight.value); S.bab = 0; this.lebarP = 0; this.G.sakL.push(S); return this; }
  // ---- he sits there. Two fingers move, his head comes up, and then the rest of him
  adegan() {
    const p = this.p, G = this.G, S = this.sk; p.main('cakM', { masuk: [.01, .01] }); p.baru = null; p.L.t = 1e9; this.kit.layar.redup(S.gelapD + .12, 9); G.bk_.mulai([
      { T: .84, p: [[1.15, 2.15, .24], [.90, 1.95, .30]], l: [[.10, .0, .62], [.06, 0, .60]], f: [42, 39], r: [-.03, .0] }, { T: .42, p: [[-.22, 1.02, .76], [-.18, .90, .82]], l: [[.02, .05, .78], [.01, .05, .86]], f: [38, 35] },
      { T: 1.48, p: [[-1.35, 2.70, .20], [-1.20, 3.10, .34]], l: [[.0, .0, .85], [.0, 0, 1.75]], f: [54, 56], r: [.05, .02] }, { T: 1.70, p: [[1.7, 3.5, .60], [1.1, 4.5, .95]], l: [[0, 0, 1.25], [0, 0, 1.30]], f: [54, 50], pel: 2 }], { x: p.x, y: p.y, z: p.z, hd: p.hd }, { film: 1 });
  }
  tampil(dt) {
    const G = this.G, S = this.sk, p = this.p, a = this.tM, b = this.tM = a + dt, kini = q => a < q && b >= q; p.mau = p.hd; if (kini(.02)) S.bara(p.x, p.y, p.z, .5, { r: [.5, 2.4], v: [-.2, .2], up: [.3, 1.1], g: -.3, seret: .2, pusar: .5, umur: 1.6, jeda: 1.4, terus: 2.4, sz: [.003, .008] }); if (kini(.85)) { S.bunyi('gong', p, .6); S.cincin(3, p.x, p.z, { r: [0, 4], umur: 1.8, warna: [[1, .66, .28], [1, .9, .7]], a: .45 }); }
    if (kini(1.12)) { S.bunyi('naik'); S.bara(p.x, p.y, p.z, 1, { r: [.3, 1.5], v: [-.4, .3], up: [1.5, 5], g: -1, seret: .4, pusar: 2.2, umur: 1.0, jeda: .7, terus: .9 }); G.debu(p.x, p.z, .8, p.hd); S.hangus(p.x, p.z, 2.0, .55, 5, { laju: 1.4 }); }
    if (kini(2.56)) { S.cincin(0, p.x, p.z, { r: [.2, 4.2], lebar: 1.2, tinggi: .26, umur: .55, warna: LINGKAR, terang: .17, a: .9 }); S.bara(p.x, p.y, p.z, .8, { r: [.1, .5], v: [2, 7], up: [1, 4] }); G.guncang(.65); G.debu(p.x, p.z, 1.3, p.hd); G.snd.jatuhan?.(1.1); G.K.buzz?.(30); }
    if (kini(2.78)) { G.pesan('bos', this); p.main('cak1', { masuk: [.12, .16], dari: .10, laju: .92 }); } for (const [q, n] of [[2.78 + .22, 'cak1.0'], [2.78 + .54, 'cak1.1'], [2.78 + .91, 'cak1.2']]) if (kini(q)) S.mendarat(G.jurus.n[n]); if (p.c && p.nama === 'cak1' && p.t >= p.c.T - .06) p.siaga(.3); if (b > 4.44 || G.ronta && b > .5) this.mulaiLah();
  }
  mulaiLah() { const S = this.sk; this.kit.layar.redup(S.gelapD, 1.5); super.mulaiLah(); }

  // ---- the big one
  bidikP(lama) { return [{ T: lama + .02, p: [[1.45, 3.3, .40], [1.0, 2.7, .52]], l: [[-.10, 0, 1.15], [-.12, 0, 1.95]], f: [58, 60], r: [-.05, .0] }]; }
  lompat() {
    const G = this.G, A = G.aku, p = this.p, S = this.sk; this.ke('lompat'); this.sakti = 2; this.tj = { x: A.x, z: A.z }; S.lompat(this.tj); this.tanda = null; const th = Math.atan2(p.x - A.x, -(p.z - A.z)); const lebar = G.K.g.cam.aspect > 1; this.besarL = lebar ? .115 : .125; S.arahL = { hd: th, naik: lebar ? .30 : .37, besar: this.besarL, siap: 0 }; S.pandang = () => S.arahL.hd; if (!(this.pernah === 1 && G.mode === 'siaga')) { const e = G.K.g.cam.matrixWorld.elements; S.arahL.hd = Math.atan2(-e[8], e[10]); } G.snd.bahaya?.(); G.dongak = .11;
    if (this.pernah === 1 && G.mode === 'siaga' && G.st !== 'jatuh') { /* once one sees all of it: him, and then what he has done to the sky */ G.st = 'bos'; G.stT = 0; G.ronta = 0; S.arahL.besar = .20; const sn = Math.sin(th), cs = Math.cos(th), hd = lega(G, A.x, A.z, th + Math.PI, 3.4) + Math.PI, naik = 12; G.peranBos = () => { A.wx = A.wz = 0; A.mau = th; A.lihatK = 0; }; void sn; void cs;
      G.bk_.mulai([{ T: .50, p: lebar ? [[2.0, 3.9, .34], [1.7, 3.6, .28]] : [[1.2, 2.7, .30], [1.0, 2.5, .24]], l: [[0, 0, 1.2], [.0, 0, 2.2]], f: [62, 66], r: [-.06, -.02] }, { T: .94, p: lebar ? [[1.75, -3.2, .50], [1.55, -2.8, .40]] : [[.75, -2.9, .42], [.55, -2.5, .34]], l: [[.0, naik, 1 + naik * Math.tan(S.arahL.naik - .13)], [.0, naik, 1 + naik * Math.tan(S.arahL.naik - .07)]], f: [64, 58], pel: 1.6, awal: () => { this.pk = 1; } }], c => this.pk ? Object.assign(c, { x: A.x, y: A.y, z: A.z, hd }) : Object.assign(c, { x: p.x, y: p.y, z: p.z, hd: p.hd }), { film: 1, usai: () => { this.pk = 0; if (G.st === 'bos' && !S.L.length) { G.st = 'bebas'; G.peranBos = null; } } }); this.pk = 0; }
  }
  // the player hangs in it: seen from low down, past the one who holds it there
  dapat(k) {
    const G = this.G, p = this.p; G.pesan('terjebak', this); const hd = Math.atan2(k.x - p.x, -(k.z - p.z)), d = Math.hypot(k.x - p.x, k.z - p.z), th = lega(G, k.x, k.z, hd + Math.PI, Math.min(d, 5) + 2.6); G.bk_.mulai([{ T: .55, p: [[1.9, -3.0, .34], [1.6, -3.6, .46]], l: [[0, 0, 1.5], [0, 0, 2.0]], f: [60, 66], r: [.07, .03], pel: 2 }, { T: 9, lama: 2.4, p: [[1.4, -(Math.min(d, 5) + 2.4), .55], [1.0, -(Math.min(d, 5) + 1.7), .70]], l: [[0, 0, 2.6], [0, 0, 2.2]], f: [64, 60], r: [-.03, 0] }], { x: k.x, y: k.y, z: k.z, hd: th + Math.PI });
  }
  ledak() { const G = this.G, S = this.sk, A = G.aku, p = this.p, dx = A.x - p.x, dz = A.z - p.z, d = Math.hypot(dx, dz) || .01; S.cincin(0, p.x, p.z, { r: [.4, 4.8], lebar: 1.5, tinggi: .40, umur: .46, warna: LINGKAR, terang: .17, a: .95 }); S.bara(p.x, p.y + .2, p.z, 1, { r: [.4, 1], v: [3, 9], up: [2, 6] }); S.hangus(p.x, p.z, 2.4, .8, 3); G.guncang(.55); S.bunyi('hentak'); if (d < 2.7) G.terjang(this, { l: 6, s: 22, k: 1.05, ux: dx / d, uz: dz / d, dor: 5.5, jatuh: 0 }); }
  mendarat(n) { this.sk.bab = this.bab; this.sk.mendarat(n); }

  // ---- picture by picture
  aksi(dt) {
    const G = this.G, p = this.p, A = G.aku, S = this.sk, th = Math.atan2(A.x - p.x, -(A.z - p.z));
    switch (this.st) {
      case 'mundur': p.mau = th; p.belok = 8; if (!p.c || p.t >= p.c.T - .05 || p.t > .46) this.panggil(); break;
      case 'panggil': p.mau = th; p.belok = 2.4; if (S.f === 'siap') this.lompat(); break;
      case 'lompat': {
        const t = this.tj, l = p.laju || 1, sisa = (TURUN - p.t) / l; if (S.f === 'lompat') { if (!this.tanda && S.ts > TOTAL * .55) { this.tanda = S.cincin(1, A.x, A.z, { r: [0, 1.75], umur: sisa + .04, terang: 1.3, warna: MERAH }); G.snd.bahaya?.(); } if (sisa > KUNCI && !G.mati) { t.x = damp(t.x, A.x + (A.lx || 0) * .16, 9, dt); t.z = damp(t.z, A.z + (A.lz || 0) * .16, 9, dt); } if (this.tanda) { const o = this.tanda.u.uO.value; o.x = t.x - G.O.x; o.y = S.tanah(t.x, t.z) - G.O.y; o.z = t.z - G.O.z; } if (S.arahL && !G.bidik) S.arahL.besar = damp(S.arahL.besar, this.besarL, 5, dt); }
        else { this.ke('kuasai'); G.dongak = .06; } break; }
      // he leads the beam with one arm, and does not move from the spot
      case 'kuasai': { const k = S.kolom; if (k) { p.mau = Math.atan2(k.x - p.x, -(k.z - p.z)); p.belok = 5; } if (p.nama === 'cakL' && p.t > 3.2) p.t = 3.2; if (!k || k.t > SURYA + .70 || p.nama !== 'cakL') { p.siaga(.34); this.ke('kitar'); this.siap = .5; } break; }
      case 'muncul': this.tampil(dt); break;
    }
  }
}
