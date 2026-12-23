// Every order in town. What a place comes up with, for whom, and where it has to go follows from the clock alone, so everybody sees the same ones hanging in the air.
import { dice, hourAt, eventAt, slotStart, orderId, comes, snatch } from './clock.js';

const of = (a, u) => a[Math.min(a.length - 1, Math.floor(u * a.length))], sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (h, a, b) => sm(a - .8, a + .4, h) * (1 - sm(b - .4, b + .8, h));
const WHO = ['Rani', 'Pak Hendra', 'Dewi', 'Bagas', 'Bu Lilis', 'Kevin', 'Sinta', 'Mas Yoga', 'Nadia', 'Citra', 'Fajar', 'Mbak Wulan', 'Koh Andre', 'Bu Siti', 'Rizky', 'Pak Dedi', 'Tasya', 'Bang Ucok', 'Ayu', 'Mas Bimo', 'Bu Endang', 'Gilang', 'Putri', 'Pak Slamet', 'Ce Mei', 'Bu Ratna', 'Dimas', 'Mbak Tini', 'Pak RT', 'Oma Lies', 'Reza', 'Salsa'];
const FOOD = { 'Ayam Geprek Bu Yati': '2 geprek level 5, es teh', 'Kopi Tiga Pagi': '3 kopi susu gula aren', 'Nasgor Pak Kumis': '2 nasi goreng gila', 'Martabak Legit': 'Martabak keju cokelat', 'Bakso Mas Kribo': '2 bakso urat, kuah dipisah', 'Seblak Nyonyor': 'Seblak ceker, pedas banget', 'Es Teh Kampul': '4 es teh jumbo', 'Sate Wak Dullah': 'Sate ayam 20 tusuk', 'Roti Bakar Edun': 'Roti bakar cokelat kacang', 'Soto Mbok Nah': '2 soto ayam, sambal banyak', 'Mie Ayam Tumini': '3 mie ayam bakso', 'Dimsum Gang Mawar': '2 porsi dimsum campur', 'Warteg Bahagia': 'Nasi warteg tiga bungkus', 'Pecel Lele Cak Kus': '3 pecel lele, sambal dobel', 'Nasi Padang Uda Man': '2 nasi rendang', 'Nasi Uduk Mpok Ati': '4 nasi uduk semur', 'Ketoprak Mang Dudung': '2 ketoprak pedas', 'Bubur Ayam Pak Min': '2 bubur ayam, jangan diaduk', 'Gorengan Mbah Tris': 'Gorengan campur 20 biji', 'Batagor Kang Ujang': '3 batagor, bumbu dipisah', 'Pempek Cek Nona': 'Pempek campur, kuah cuko', 'Ayam Bakar Mas Pur': '2 ayam bakar madu', 'Es Dawet Bu Jum': '4 es dawet', 'Warung Kopi Bang Edi': '3 kopi tubruk panas', 'Rawon Bu Sri': '2 rawon, kuah penuh', 'Nasi Goreng Tek Tek': '2 nasi goreng kampung', 'Mie Aceh Bang Teuku': 'Mie aceh kuah', 'Gudeg Yu Narti': '2 gudeg komplit' };
const PARCEL = ['Berkas skripsi', 'Kue ulang tahun, jangan miring', 'Charger ketinggalan', 'Kotak sepatu', 'Kado, awas penyok', 'Paket dokumen', 'Tanaman hias', 'Kunci rumah', 'Baju laundry', 'Mainan anak'], HEAVY = ['Galon dua biji', 'Kulkas mini', 'Karung beras 25 kilo', 'Kipas angin sama dusnya', 'Aki mobil'], WET = /kuah|soto|seblak|es teh|dawet|kopi|bubur/i;
// orders with something about them. pay: times the fare, the rest: how the customer takes it (orders.js)
export const TAG = {
  sultan: { n: 'Sultan', d: 'Bayar tiga kali lipat, tapi rewel', pay: 3, mood: 1.6 },
  darurat: { n: 'Darurat', d: 'Bayar dobel. Telat, nggak dibayar', pay: 2, limit: .74 },
  kuah: { n: 'Awas tumpah', d: 'Jangan miring-miring', pay: 1.3, lean: 2.4 },
  berat: { n: 'Berat', d: 'Motor jadi lemot', pay: 1.45, load: 1.7 },
  buru: { n: 'Minta ngebut', d: 'Makin kencang makin senang', pay: 1.35 },
  mabuk: { n: 'Mabuk darat', d: 'Minta pelan dan halus', pay: 1.35, mood: 1.4 },
  kunti: { n: 'Sendirian', d: 'Penumpangnya diam aja', pay: 1.2 },
};
// how likely a place is to come up with something, by the hour
const WANT = { makan: h => .42 + .42 * bump(h, 11, 13.4) + .46 * bump(h, 17.8, 21) + .15 * bump(h, 6.5, 9), kantor: h => .16 + .30 * bump(h, 11.4, 13.4) + .6 * bump(h, 16.4, 19.5), kampus: h => .14 + .5 * bump(h, 11.5, 17), mal: h => .1 + .6 * bump(h, 11, 21.6), kafe: h => .12 + .5 * bump(h, 10, 22.5), acara: h => .1 + .4 * bump(h, 14, 22), hotel: h => .3 + .2 * bump(h, 7, 22), taman: h => .1 + .4 * bump(h, 6, 9) + .4 * bump(h, 15.5, 18.2), rumah: h => .26 + .42 * bump(h, 6, 9) + .16 * bump(h, 9, 21), toko: h => .08 + .46 * bump(h, 8.5, 21.5), halte: h => .12 + .42 * bump(h, 6, 9) + .42 * bump(h, 16.2, 19.6) };

export class Feed {
  constructor(P, guide) { this.P = P; this.g = guide; this.sol = P.map(p => guide.sol(p.line, p.s, 1)); this.D = P.map(() => null); this.memo = new Map(); this.at = P.map(p => [p.x, p.z]); this.spot = {}; for (const p of P) this.spot[p.n] ??= p; }
  // metres by road from one place to every other
  row(i) { return this.D[i] ??= this.P.map((q, j) => j === i ? 0 : Math.round(this.g.walk(this.P[i].line, this.P[i].s, this.sol[j]))); }
  busy(p, h, e) { let w = (WANT[p.kind] || WANT.rumah)(h); if (e?.more) w *= e.more; if (e && this.hit(e, p)) w = Math.max(w * 1.5, .8); return Math.min(.96, w); }
  // does what is going on in town touch this place
  hit(e, p) { if (e.kind) return p.kind === e.kind; if (e.near) { const q = this.spot[e.near]; return !!q && Math.hypot(q.x - p.x, q.z - p.z) < e.r; } return false; }
  // what place i has on its beat k, or nothing
  make(i, k) {
    const id = orderId(i, k); if (this.memo.has(id)) return this.memo.get(id); if (this.memo.size > 900) this.memo.clear(); const p = this.P[i], t0 = slotStart(i, k), h = hourAt(t0), e = eventAt(t0), u = n => dice(k, i, n); let o = null;
    if (comes(i, k, this.busy(p, h, e))) {
      const type = p.kind === 'makan' ? 'makanan' : /rumah|kantor|kampus|mal|toko/.test(p.kind) && u(61) > (p.kind === 'toko' ? .42 : .66) ? 'paket' : 'orang', door = type === 'orang' ? q => q.kind !== 'makan' : q => /rumah|kantor|kampus|hotel|toko/.test(q.kind), D = this.row(i), far = u(62), [lo, hi] = far < .70 ? [230, 680] : far < .9 ? [650, 1250] : [1250, 2700], L = []; this.P.forEach((q, j) => { if (j !== i && D[j] >= lo && D[j] <= hi && door(q)) L.push(j); }); if (!L.length) this.P.forEach((q, j) => { if (j !== i && D[j] > 220 && D[j] < 2400 && door(q)) L.push(j); });
      if (L.length) {
        const j = of(L, u(63)), v = u(66), w = u(67); let who = of(WHO, u(64)), item = type === 'makanan' ? FOOD[p.n.replace(/ \d+$/, '')] || 'Pesanan makanan' : type === 'paket' ? of(PARCEL, u(65)) : '1 penumpang', tag = v < .07 ? 'darurat' : ''; if (!tag) { if (type === 'makanan') tag = WET.test(item) && w < .5 ? 'kuah' : ''; else if (type === 'paket') { if (w < .22) { tag = 'berat'; item = of(HEAVY, u(65)); } } else tag = (h > 22 || h < 4) && /taman|halte|rumah/.test(p.kind) && w > .84 ? 'kunti' : w < .11 ? 'buru' : w < .22 ? 'mabuk' : ''; } if (tag === 'kunti') who = 'Mbak Kun';
        o = { id, i, k, t0, type, from: p, to: this.P[j], m: D[j], who, item, tag, v, cake: /miring|penyok/.test(item) ? 1.6 : 1, luck: u(68), ev: e && (e.type === type || this.hit(e, p)) ? e : null };
      }
    } this.memo.set(id, o); return o;
  }
  snatch(i, k, bots) { return snatch(i, k, bots); }
}
