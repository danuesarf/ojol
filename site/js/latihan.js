// Practice: an open lawn beside Grand Boulevard, somebody who wants his motorbike, and as many goes as one likes. The first time one thing is explained at a time
import { ambil } from './sosok.js';
import { ambilJurus } from './jurus.js';
import { ambilLaga } from './laga.js';
import { PUSAKA, TAJAM } from './tas.js';

const SIAPA = [['matel1'], ['matel1', 'matel2'], ['matel1', 'matel2', 'matel3']], TINGKAT = ['santai', 'biasa', 'galak', 'brutal'], pilih = L => L[Math.floor(Math.random() * L.length)];
// the champions one can call out, and what one ought to know about them
const BOS = [['jawara_air', 'Pawang Hujan', 'air', ['Lingkaran merah artinya minggir dulu.', 'Pukulin dia pas lagi manggil air, jurusnya gagal.', 'Kalau keangkat air, ketuk tombol terus biar lepas.', 'Pas airnya pecah, ngelak. Ombaknya nggak bisa ditangkis.']],
  ['jawara_surya', 'Dalang Gerhana', 'surya', ['Pas mataharinya ketutup, lari dari lingkaran merahnya.', 'Sinarnya ngejar kamu, tapi pelan. Lari terus jangan berhenti.', 'Pukulin dia pas cakranya lagi naik, jurusnya gagal.', 'Sinar ungu itu yang terakhir. Habis itu meledak, menjauh atau ngelak.', 'Cakranya bisa ditangkis, nanti dia kepental.']]];
const BAB = [
  ['Ketuk Pukul dan Tendang berkali-kali buat kombo', 'Klik kiri mukul, klik kanan nendang', (l, G) => G.kombo >= 4],
  ['Begitu tangannya berkilat putih, ketuk Tangkis', 'Begitu tangannya berkilat putih, tekan E buat nangkis', l => l.n.tangkis >= 2],
  ['Kilat merah nggak bisa ditangkis. Ketuk Hindar', 'Kilat merah nggak bisa ditangkis. Tekan Spasi buat ngehindar', l => l.n.elak >= 1 || l.lama > 16],
  ['Garis kuningnya penuh berarti dia oleng. Pukul buat ngabisin', 'Garis kuningnya penuh berarti dia oleng. Pukul buat ngabisin', l => l.n.pamungkas >= 1],
];
// and with a second weapon in the bag, the first time
const BAB2 = [
  [n => `Ketuk ${n} buat ganti senjata, di tengah kombo juga bisa`, () => 'Tekan R buat ganti senjata, di tengah kombo juga bisa', l => l.n.ganti >= 1],
  [() => 'Hajar terus sampai lingkaran Sakti penuh', () => 'Hajar terus sampai lingkaran G penuh', (l, G) => G.tenaga >= 100],
  [() => 'Penuh! Ketuk Sakti', () => 'Penuh! Tekan G', l => l.n.saktiku >= 1],
];
export class Latihan {
  // o: game, kaki, ui(), touch(), store, say, sound, keluar()
  constructor(o) { Object.assign(this, o); this.on = false; }
  // everything it needs, before anything on the screen changes
  async siap() { await Promise.all([ambil(), ambilJurus(), ambilLaga()]); await this.kaki.load(); this.kaki.build(); await this.kaki.laga.load(); this.kaki.laga.build(); }
  // there he stands, off the bike already. lawan: one of the champions, straight away
  mulai(lawan) {
    const K = this.kaki, G = this.game, R = G.rider, T_ = K.T; this.on = true; this.lv = this.store.get('latihLv', 1); this.jumlah = 0; K.start(); if (!K.on) return false; K.st = 'jalan'; K.t = 1; K.k = 1; K.lt = 1; T_.sure(K.x, K.z); let b = null, k = -1; for (let i = 0; i < 900; i++) { const a = i * 2.399, r = 2 + Math.sqrt(i) * .62, x = R.x + Math.sin(a) * r, z = R.z + Math.cos(a) * r; let d = 9; for (let q = 0; q < 8; q++) d = Math.min(d, T_.d(x + Math.cos(q * .785) * 2.6, z + Math.sin(q * .785) * 2.6)); d = Math.min(d, 2.6) - (T_.h(x, z) < .05 ? 1.2 : 0) + Math.min(r, 15) * .05; if (d > k) { k = d; b = [x, z]; } } if (b) { K.hd = K.yaw = Math.atan2(b[0] - R.x, R.z - b[1]); K.taruh(b[0], b[1]); K.ys = undefined; K.fx = 0; T_.sure(K.x, K.z); }
    this.bab = this.store.get('latihan', 0) ? -1 : 0; this.lama = 0; this.n = { tangkis: 0, elak: 0, pamungkas: 0, ganti: 0, saktiku: 0 }; this.bab2 = 0; G.g.cut = true; this.pasang(); this.langsung = BOS.findIndex(b => b[0] === lawan); if (this.langsung >= 0) { this.bab = -1; this.mauMenu = 0; this.jumlah = -1; this.kaki.laga.berhenti(); } else if (this.bab >= 0) this.ronde(0, 0, 3); else this.menu(); return true;
  }
  // whom one is up against
  menu() { this.kaki.laga.berhenti(); this.jumlah = -1; this.mauMenu = 1; }
  async ronde(j, lv, tebal = 1) { const L = this.kaki.laga, U = this.ui(); this.jumlah = j; this.lv_ = lv; L.berhenti(); if (this.kaki.tas?.p && !L.sk?.['aku_' + this.kaki.tas.p]) { this.muat = 1; U?.tanya(`Nyiapin ${PUSAKA[this.kaki.tas.p].nama}`, '', []); try { await L.senjata(); } catch (e) { console.error(e); } this.muat = 0; U?.tutup(); if (!this.on) return; } L.mulai({ siapa: SIAPA[j], level: lv, hpM: 100, tebal, selesai: w => this.usai(w) }); }
  // one of the champions: he is fetched first, and that may take a while
  async bos(i) {
    const [k, n] = BOS[i], U = this.ui(), L = this.kaki.laga; if (this.muat) return; this.jumlah = 'b' + i; this.muat = 1; L.berhenti(); const tunggu = u => U.tanya(`Manggil ${n}`, `${Math.round(u * 100)}%`, []); tunggu(0); try { const m = await import('./jawara.js'); await m.siapkan(L, k, u => { if (this.on) tunggu(u); }); await L.senjata(); } catch (e) { console.error(e); this.muat = 0; if (this.on) U.tanya('Gagal dimuat', 'Cek internetnya, terus coba lagi.', [['b' + i, 'Coba lagi', 1], ['p', 'Pilih lawan'], ['x', 'Selesai']]); return; }
    this.muat = 0; U.tutup(); if (!this.on) return; const lv = this.lvB = this.store.get('latihBos', 1); this.lv_ = lv; L.mulai({ siapa: [k], level: lv, hpM: 160, benda: 0, jauh: 6.5, selesai: w => this.usaiBos(i, w) }); L.L_[0].masukLah();
  }
  usaiBos(i, w) { const U = this.ui(), [, n, u, tips] = BOS[i], T = this.kaki.tas, P = PUSAKA[u]; if (!this.on) return; if (w && T?.mustika(u) && T.lv(u) < TAJAM) { if (this.lv_ < 3) this.store.set('latihBos', this.lv_ + 1); const lv = T.lv(u); U.tanya(`${n} tumbang!`, lv ? `Kamu dapat ${P.mustika}. ${P.nama}mu bisa diasah jadi tajam ${lv + 1}.` : `Kamu dapat ${P.mustika}. Tuker ke empu, jadi ${P.nama} lengkap sama semua jurusnya.`, [['t' + i, lv ? `Asah ${P.nama}` : `Tuker jadi ${P.nama}`, 1], ['b' + i, 'Lawan lagi'], ['x', 'Selesai']], { foto: u }); return; } if (w) { const naik = this.lv_ < 3; if (naik) this.store.set('latihBos', this.lv_ + 1); U.tanya(`${n} tumbang!`, naik ? `Lawan lagi? Kali ini dia mainnya ${TINGKAT[this.lv_ + 1]}.` : 'Nggak ada yang lebih brutal dari ini.', [['b' + i, 'Lawan lagi', 1], ['p', 'Pilih lawan'], ['x', 'Selesai']]); } else U.tanya('Kamu tumbang', pilih(tips), [['b' + i, 'Coba lagi', 1], ['s' + i, 'Lebih santai'], ['p', 'Pilih lawan'], ['x', 'Selesai']]); }
  pasang() { const U = this.ui(); if (!U) return; U.bila = a => { if (a in this.n) this.n[a]++; }; U.pilih = k => this.pilih(k); }
  usai(w) {
    const U = this.ui(); if (!this.on) return; if (this.bab >= 0) { this.bab = -1; this.store.set('latihan', 1); U.ajar(''); } if (w && this.lv_ >= this.lv && this.lv < 3 && this.jumlah > 0) { this.lv = Math.min(3, this.lv_ + 1); this.store.set('latihLv', this.lv); }
    if (w) U.tanya('Menang!', `Lawan berikutnya mainnya ${TINGKAT[this.lv]}.`, [[Math.min(2, this.jumlah + 1), ['Lawan dua', 'Lawan tiga sama bosnya', 'Lawan tiga lagi'][this.jumlah], 1], ['p', 'Pilih lawan'], ['x', 'Selesai']]); else U.tanya('Kamu tumbang', 'Jangan mukul terus. Tunggu kilat putih, tangkis, baru balas.', [[this.jumlah, 'Coba lagi', 1], ['m', 'Lebih santai'], ['x', 'Selesai']]);
  }
  // the smith at work: what he has won becomes the weapon, or makes the one he has keener
  tuker(i) { const U = this.ui(), [, , u] = BOS[i], T = this.kaki.tas, P = PUSAKA[u], lv = T.tuker(u); if (!lv) { this.menu(); return; } this.sound?.found?.(); this.kaki.buzz?.([20, 40, 60]); U.tanya(lv > 1 ? `${P.nama} tajam ${lv}` : `${P.nama} jadi milikmu`, lv > 1 ? 'Pukulannya makin sakit.' : 'Semua jurusnya kebuka:', [['c', 'Coba sekarang', 1], ['b' + i, `Lawan ${P.siapa} lagi`], ['x', 'Selesai']], { foto: P.id, ...(lv > 1 ? {} : { cara: P.id }) }); }
  pilih(k) { if (k === 'x') { this.keluar(); return; } if (k[0] === 't') { this.tuker(+k[1]); return; } if (k === 'c') { this.ronde(1, this.lv); return; } if (k === 'p') { this.menu(); return; } if (k[0] === 'b') { this.bos(+k[1]); return; } if (k[0] === 's') { this.store.set('latihBos', Math.max(0, this.lv_ - 1)); this.bos(+k[1]); return; } if (k === 'm') { this.lv = Math.max(0, this.lv - 1); this.store.set('latihLv', this.lv); k = Math.min(1, this.jumlah); } this.ronde(k, this.lv); }
  frame(dt) { if (!this.on) return; const U = this.ui(); if (U && !U.bila) this.pasang(); if (U && this.langsung >= 0) { const i = this.langsung; this.langsung = -1; this.bos(i); } if (this.mauMenu && U) { this.mauMenu = 0; const T = this.kaki.tas; U.tanya('Mau lawan siapa?', T?.p ? `Kamu bawa helm sama ${PUSAKA[T.p].nama.toLowerCase()}.` : '', [...BOS.map((b, i) => ['b' + i, 'Bos: ' + b[1], 1]), [0, 'Satu matel'], [2, 'Tiga matel'], ['x', 'Kembali']]); } if (this.bab < 0) { this.ajarTas(U); return; } this.lama += dt; const q = BAB[this.bab]; if (!q) { this.bab = -1; this.store.set('latihan', 1); U?.ajar(''); this.kaki.laga.L_.forEach(m => { m.s = { ...m.s }; }); return; } U?.ajar(q[this.touch() ? 0 : 1]); if (q[2](this, this.kaki.laga)) { this.bab++; this.lama = 0; } }
  // what one does with the other weapon
  ajarTas(U) { const G = this.kaki.laga, T = this.kaki.tas; if (!U || !T?.p || !G.on || !G.skA || G.st === 'bos' || this.jumlah < 0 || typeof this.jumlah === 'string' || this.bab2 < 0) return; if (!this.bab2) { if (this.store.get('ajarTas', 0)) { this.bab2 = -1; return; } this.bab2 = 1; this.n.ganti = this.n.saktiku = 0; G.tenaga = Math.max(G.tenaga, 55); } const q = BAB2[this.bab2 - 1]; if (!q || G.akhir) { if (!q) this.store.set('ajarTas', 1); this.bab2 = q ? 0 : -1; U.ajar(''); return; } U.ajar(q[this.touch() ? 0 : 1](PUSAKA[T.p].nama)); if (q[2](this, G)) this.bab2++; }
  stop() { if (!this.on) return; this.on = false; const U = this.ui(); if (U) { U.tutup(); U.ajar(''); U.bila = null; } }
}
