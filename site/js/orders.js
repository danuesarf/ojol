// The job itself: orders come in, you pick up, ride, set down, get paid and get judged.
import { clamp } from './gfx.js';
import { Guide } from './guide.js';
import { makePlaces } from './places.js';
import { rush } from './traffic.js';

const pick = a => a[Math.floor(Math.random() * a.length)], F = (a, b) => a + Math.random() * (b - a), r500 = x => Math.round(x / 500) * 500;
const WHO = ['Rani', 'Pak Hendra', 'Dewi', 'Bagas', 'Bu Lilis', 'Kevin', 'Sinta', 'Mas Yoga', 'Nadia', 'Citra', 'Fajar', 'Mbak Wulan', 'Koh Andre', 'Bu Siti', 'Rizky', 'Pak Dedi', 'Tasya', 'Bang Ucok', 'Ayu', 'Mas Bimo', 'Bu Endang', 'Gilang', 'Putri', 'Pak Slamet'];
const FOOD = { 'Ayam Geprek Bu Yati': '2 geprek level 5, es teh', 'Kopi Tiga Pagi': '3 kopi susu gula aren', 'Nasgor Pak Kumis': '2 nasi goreng gila', 'Martabak Legit': 'Martabak keju cokelat', 'Bakso Mas Kribo': '2 bakso urat, kuah dipisah', 'Seblak Nyonyor': 'Seblak ceker, pedas banget', 'Es Teh Kampul': '4 es teh jumbo', 'Sate Wak Dullah': 'Sate ayam 20 tusuk', 'Roti Bakar Edun': 'Roti bakar cokelat kacang', 'Soto Mbok Nah': '2 soto ayam, sambal banyak', 'Mie Ayam Tumini': '3 mie ayam bakso', 'Dimsum Gang Mawar': '2 porsi dimsum campur' };
const PARCEL = ['Berkas skripsi', 'Kue ulang tahun, jangan miring', 'Charger ketinggalan', 'Kotak sepatu', 'Kado, awas penyok', 'Paket dokumen', 'Tanaman hias', 'Kunci rumah'];
const HI = ['Atas nama saya ya, Bang.', 'Sesuai aplikasi ya, Bang.', 'Helmnya wangi, Bang. Mantap.', 'Santai aja, Bang. Yang penting sampai.', 'Agak cepat ya, Bang, saya telat nih.', 'Motornya legend, Bang.'];
const TALK = ['Udah lama narik, Bang?', 'BSD makin rame ya sekarang.', 'Dulu di sini masih kebun karet, Bang.', 'Panas banget ya, untung banyak pohon.', 'Rumah di sini harganya berapa ya, Bang?', 'Bang, kalau minggu di sini banyak yang gowes ya?', 'Saya mah tim ojol, parkir mahal.', 'Bangkunya lumayan empuk, Bang.', 'Eh itu yang jogging rajin amat.', 'Nanti berhentinya di depan aja ya.', 'Motornya bunyi klotok-klotok, aman kan Bang?', 'Abang orang mana aslinya?', 'Anginnya enak, jadi ngantuk.', 'Macetnya cuma pas jam pulang ya, Bang.', 'Saya lagi ngejar interview, doain ya Bang.'];
const REACT = { red: ['Bang! Itu merah!', 'Waduh, nerobos. Kena kamera nanti.'], brake: ['Aduh, ngeremnya kaget, Bang.', 'Pelan-pelan remnya, Bang.'], bump: ['Eh, nyundul itu, Bang!', 'Astaga, hati-hati, Bang.'], fast: ['Bang, pelan dikit, saya masih mau hidup.', 'Kencang amat, Bang. Ini bukan sirkuit.'], near: ['Tipis banget itu, Bang!', 'Serem ih, mepet.'], wait: ['Lama ya merahnya.', 'Isi TTS dulu apa, Bang.', 'Lampunya awet bener.'], crash: ['Aduh! Bang, saya nggak apa-apa. Abang gimana?'], rough: ['Aduh, pantat saya, Bang.', 'Jalannya rusak, pelan-pelan, Bang.'], people: ['Awas ada yang nyebrang, Bang!'], uturn: ['Nah, putar balik di sini bisa.'], rain: ['Hujan, Bang. Ada jas hujan?'], jerk: ['Aduh, kaget, Bang. Gasnya pelan-pelan.', 'Kejedot helm nih, Bang.'], oleng: ['Bang, motornya goyang!', 'Pelan, Bang, saya takut!'] };
const SAY = { 5: ['Abangnya ramah, bawanya halus.', 'Top! Sampai nggak kerasa.', 'Bintang lima pokoknya.', 'Aman, nyaman, wangi.'], 4: ['Oke, cuma ngeremnya agak kaget.', 'Lumayan, makasih Bang.', 'Baik. Motornya agak berisik.'], 3: ['Yah, lumayan lah.', 'Agak deg-degan di jalan.'], 2: ['Bikin jantungan.', 'Kurang hati-hati.'], 1: ['Saya turun gemeteran.', 'Kapok, Bang.'] };
export const RANK = [[0, 'Anak baru'], [5, 'Mitra andal'], [15, 'Jagoan BSD'], [35, 'Kapten aspal'], [70, 'Legenda BSD']];
// the workshop: what the day's takings can buy
export const SERVIS = { id: 'servis', n: 'Servis motor ringsek', d: 'Gas, rem, setang bengkok', p: 45000 };
export const SHOP = [{ id: 'rem', n: 'Kampas rem baru', d: 'Ngerem lebih pakem', p: 60000 }, { id: 'jok', n: 'Jok empuk', d: 'Penumpang lebih sabar', p: 80000 }, { id: 'karbu', n: 'Setel karburator', d: 'Tarikan lebih enteng', p: 90000 }, { id: 'ban', n: 'Ban dan komstir baru', d: 'Lebih anteng, nggak gampang oleng', p: 120000 }, { id: 'telolet', n: 'Klakson telolet', d: 'Jalan jadi pesta', p: 50000 }];

export class Orders {
  constructor(city, save, hook) { this.c = city; this.g = new Guide(city); this.P = makePlaces(city); this.hook = hook; this.d = Object.assign({ money: 0, trips: 0, stars: 0, today: 0, day: 1, have: [] }, save); this.state = 'off'; this.o = null; this.t = 0; this.talk = 9; this.last = null; this.free = null; this.on = !this.d.off; this.wait0 = 22; }
  get target() { return 60000 + 20000 * Math.min(6, this.d.day - 1); }
  get rate() { return this.d.trips ? this.d.stars / this.d.trips : 5; }
  get rank() { let r = RANK[0]; for (const q of RANK) if (this.d.trips >= q[0]) r = q; return r[1]; }
  has(id) { return this.d.have.includes(id); }
  goal() { return this.o ? this.state === 'jemput' ? this.o.from : this.state === 'antar' ? this.o.to : null : null; }
  start() { this.mk = null; this.state = this.on ? 'cari' : 'off'; this.t = 3.2; this.o = null; }
  // the switch in the app: off means no new orders. The one already taken is still ridden to the end
  sw(on) { this.on = on; this.d.off = on ? 0 : 1; if (!on) { if (this.state === 'tawar') this.skip(); if (this.state === 'cari') { this.state = 'off'; this.mk = null; } } else if (this.state === 'off') { this.state = 'cari'; this.t = F(1.5, 3); } }
  rest(t) { this.state = this.on ? 'cari' : 'off'; this.o = null; this.t = t; }
  // steer the route towards a spot; with nothing given, back to riding straight on
  aim(p, R) { p ? this.g.set(p.line, p.s) : this.g.set(null); this.c.relay(R.s); }
  // thinks up an order, one try a frame: working out the way there and back takes a moment
  *making(R) {
    const here = this.c.path.at(R.s, {}), far = p => Math.hypot(p.sx - here.x, p.sz - here.z), u = Math.random(), type = this.d.trips === 0 ? 'orang' : u < .52 ? 'orang' : u < .82 ? 'makanan' : 'paket', src = this.P.filter(p => type === 'makanan' ? p.kind === 'makan' : type === 'paket' ? /rumah|kantor|kampus|mal/.test(p.kind) : p.kind !== 'makan').filter(p => p !== this.last && far(p) > 90).sort((a, b) => far(a) - far(b)); let best = null;
    for (let i = 0; i < 40 && !best; i++) { if (i) yield; const a = src[Math.floor(Math.random() ** 1.4 * Math.min(src.length, 12 + i))]; if (!a) continue; const dst = this.P.filter(p => p !== a && Math.hypot(p.x - a.x, p.z - a.z) > 260 && (type === 'orang' ? p.kind !== 'makan' : /rumah|kantor|kampus|hotel/.test(p.kind))), b = pick(dst); if (!b) continue; const m = this.g.between(a, b); if (m < 480 || m > (this.d.trips < 2 ? 1150 : i < 18 ? 1800 : 2900)) continue; const save = this.g.goal; this.g.goal = { line: a.line, s: a.s }; this.g.solve(); const near = this.g.left(R.line ? R : { ...R, line: this.c.path.seg.find(g => g.edge && g.s1 > R.s)?.line || a.line, ls: 0 }); this.g.goal = save; if (save) this.g.solve(); if (near > (this.d.trips ? i < 14 ? 800 : i < 24 ? 1400 : 2600 : i < 24 ? 420 : 900)) continue; best = { type, from: a, to: b, m, near }; }
    if (!best) return null; const o = best, km = o.m / 1000; o.who = pick(WHO); o.item = type === 'makanan' ? FOOD[o.from.n] || 'Pesanan' : type === 'paket' ? pick(PARCEL) : `${Math.random() < .8 ? 1 : 1} penumpang`; o.fare = r500(Math.max(9000, 5500 + km * (type === 'orang' ? 3600 : 3200) + F(0, 1500))); o.cake = /miring|penyok/.test(o.item) ? 1.6 : 1; o.mood = 100; o.limit = Math.round((o.m / (6.6 - 1.7 * clamp(rush(this.hour ?? 9) - .3, 0, 1)) + 60) / 5) * 5; return o;
  }
  accept(R) { if (this.state !== 'tawar') return; this.state = 'jemput'; this.aim(this.o.from, R); this.hook('ambil', this.o); }
  skip() { if (this.state !== 'tawar') return; this.hook('lewat', this.o); this.rest(F(2.5, 5)); }
  cancel(R) { if (!this.o || this.state === 'tawar') return; this.rest(4); R.load = 0; this.aim(null, R); this.hook('batal'); }
  // something the customer felt
  feel(k, n, R) { const o = this.o; if (!o || this.state !== 'antar') return; const soft = this.has('jok') ? .7 : 1; o.mood = clamp(o.mood - n * soft * (o.cake || 1), 0, 100); if (o.type === 'orang' && REACT[k] && !(this.hush > 0)) { this.hush = 5; this.say(pick(REACT[k])); } void R; }
  say(t) { this.talk = F(11, 22); this.hook('chat', { who: this.o?.who || '', t }); }
  events(e, R) { const k = e.type; if (k === 'red') this.feel('red', 0, R); else if (k === 'bump' || k === 'rub') this.feel('bump', k === 'bump' ? 7 : 4, R); else if (k === 'crash') this.feel('crash', 38, R); else if (k === 'near') { if (e.gap < .3) this.feel('near', 2, R); } else if (k === 'slip') { const o = this.o; if (o && this.state === 'antar' && o.type !== 'orang') o.slip = Math.min(8, (o.slip || 0) + 1); } else if (k === 'snatch') this.feel('jerk', 2.5, R); else if (k === 'oleng') this.feel('oleng', 5, R); else if (k === 'rough') this.feel('rough', 6, R); else if (k === 'people') this.feel('people', 8, R); else if (k === 'flag') this.feel('red', 8, R); }
  // the green box at the kerb: how far along the wait is, 0..1, and what is wrong if nothing
  step(dt, R, game) {
    this.hush = (this.hush || 0) - dt; this.hour = game.hour; const st = this.state, G = this.goal(); R.halt = undefined; R.want = undefined; if (st === 'off' || game.mode !== 'ride') { if (game.mode !== 'ride') return; }
    if (st === 'cari') { if ((this.t -= dt) < 0) { const q = (this.mk ??= this.making(R)).next(); if (q.done) { this.mk = null; const o = q.value; if (!o) { this.t = 2; return; } this.o = o; this.state = 'tawar'; this.t = this.wait0; this.hook('tawar', o); } } }
    else if (st === 'tawar') { this.t -= dt; if (game.autopilot && this.t < this.wait0 - 3) this.accept(R); else if (this.t <= 0) this.skip(); }
    else if (st === 'selesai') { if ((this.t -= dt) < 0) { this.rest(F(2, 4)); this.hook('cari'); } }
    if (!G) return; const o = this.o; this.left = this.g.left(R); if (this.state === 'antar') { o.time = (o.time || 0) + dt; if (o.time > o.limit && !o.late) { o.late = 1; o.mood -= 14; this.hook('telat', o); } if (o.type === 'orang') { if ((this.talk -= dt) < 0) this.say(pick(TALK)); if (R.v > 18.6 && (this.fast = (this.fast || 0) + dt) > 2.2) { this.fast = -9; this.feel('fast', 6, R); } else if (R.v < 17) this.fast = Math.min(0, (this.fast || 0) + dt); } const dc = (R.acc || 0) < -5.4 && R.v > 3 ? (this.hard = (this.hard || 0) + dt) : (this.hard = 0); if (dc > .22) { this.hard = -2.5; this.feel('brake', 5, R); } if (Math.abs(R.lean) > .56) o.mood = Math.max(0, o.mood - dt * 2.2 * (o.cake || 1)); }
    // --- arriving
    const same = R.line === G.line, ds = same ? G.s - R.ls : 1e4; this.near = same && ds < 120 && ds > -14 ? ds : null; if (this.near !== null && ds > -8.4) { const at = R.d < -G.line.edge.hw + 2.7, k = at ? 0 : 7; R.halt = ds + k < 1 && !at ? undefined : Math.max(0, ds - .5 + k); R.want = -G.line.edge.hw + 1.6; if (at && R.halt < 1 && R.v < .3) R.halt = 0; } // not at the kerb yet: roll on through the box while moving over, and past it if there is no room
    const inBox = same && Math.abs(ds) < 9, left = R.d < -G.line.edge.hw + 3.0; this.box = inBox ? left ? 'pas' : 'kiri' : null; if (inBox && left && R.v < .45 && !R.crash) { o.w = (o.w || 0) + dt; const need = this.state === 'antar' ? 1.6 : o.type === 'orang' ? 2.4 : 3; this.wait = clamp(o.w / need, 0, 1); if (o.w >= need) { o.w = 0; this.wait = 0; this.state === 'jemput' ? this.board(R, game) : this.drop(R, game); } } else { this.wait = Math.max(0, (this.wait || 0) - dt * 2); o.w = Math.max(0, (o.w || 0) - dt); }
  }
  board(R, game) { const o = this.o; this.state = 'antar'; o.time = 0; R.load = o.type === 'orang' ? 1 : .3; this.aim(o.to, R); this.hook('naik', o); if (o.type === 'orang') this.say(pick(HI)); void game; }
  drop(R) {
    const o = this.o, m = o.mood; o.star = m >= 86 ? 5 : m >= 68 ? 4 : m >= 48 ? 3 : m >= 26 ? 2 : 1; o.tip = o.star === 5 ? (Math.random() < .85 ? r500(F(2000, 9000 + o.m)) : 0) : o.star === 4 ? (Math.random() < .5 ? r500(F(1000, 4000)) : 0) : 0; if (o.slip && !o.late) o.tip += 500 * o.slip; o.cut = r500(o.fare * .15); o.net = o.fare - o.cut + o.tip; o.quote = pick(SAY[o.star]); const d = this.d, r0 = this.rank; d.money += o.net; d.today += o.net; d.trips++; d.stars += o.star; o.goalHit = d.today >= this.target && !d.hit; if (o.goalHit) d.hit = 1; o.up = this.rank !== r0 ? this.rank : null;
    R.load = 0; this.last = o.to; this.state = 'selesai'; this.t = 6.5; this.near = this.box = null; this.wait = 0; this.aim(null, R); this.hook('selesai', o);
  }
  // an accident is paid for. sev: 1 a fall, 2 the emergency room, 3 nobody gets up from that. Returns the bill
  wreck(sev, R) {
    const d = this.d, o = this.o && (this.state === 'antar' || this.state === 'jemput') ? this.o : null, L = [], pay = (t, n) => { d.money = Math.max(Math.min(d.money, -150000), d.money - n); d.today = Math.max(0, d.today - n); L.push([t, -n]); }, debt = () => d.money < 0 && L.push(['Utang kamu', -d.money]);
    if (sev === 1) { pay('Obat merah sama perban', 15000); if (o) { o.mood = Math.max(0, o.mood - 45); L.push([o.type === 'orang' ? `${o.who} marah` : 'Barangnya penyok', 'bintang turun']); } debt(); return L; }
    if (o) { d.trips++; d.stars += 1; L.push([o.type === 'orang' ? `${o.who} ikut masuk IGD` : 'Order gagal', 'bintang 1']); this.rest(7); this.near = this.box = null; this.wait = 0; R.load = 0; this.aim(null, R); this.hook('gagal', o); } else if (this.state === 'tawar') { this.rest(7); this.hook('gagal'); }
    if (sev === 2) { pay('IGD, rontgen, jahitan', Math.max(75000, r500(d.money * .5))); d.rusak = 1; L.push(['Motor ringsek', 'gas dan rem payah']); L.push(['Hilang waktu', '3 jam']); debt(); }
    else { L.push(['Isi dompet', -Math.max(0, d.money)]); if (d.have.length) L.push(['Part motor', 'hancur semua']); L.push(['Hari kerja', 'balik ke hari 1']); d.money = Math.min(0, d.money); debt(); d.today = 0; d.day = 1; d.hit = 0; d.have = []; d.rusak = 0; }
    return L;
  }
  nextDay() { this.d.day++; this.d.today = 0; this.d.hit = 0; }
  buy(id) { if (id === 'servis') { if (!this.d.rusak || this.d.money < SERVIS.p) return false; this.d.money -= SERVIS.p; this.d.rusak = 0; return true; } const q = SHOP.find(s => s.id === id); if (!q || this.has(id) || this.d.money < q.p) return false; this.d.money -= q.p; this.d.have.push(id); return true; }
}
