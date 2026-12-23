// The job itself: orders hang in the air, you take one, pick up, ride, set down, get paid and get judged.
import { clamp } from './gfx.js';
import { Guide } from './guide.js';
import { makePlaces } from './places.js';
import { Feed, TAG } from './feed.js';
import { base } from './cards.js';
import { clock, OPEN, CROWD, hourAt, rainAt, eventAt, slotAt } from './clock.js';
import { rush } from './traffic.js';

const pick = a => a[Math.floor(Math.random() * a.length)], F = (a, b) => a + Math.random() * (b - a), r500 = x => Math.round(x / 500) * 500;
const HI = ['Atas nama saya ya, Bang.', 'Sesuai aplikasi ya, Bang.', 'Helmnya wangi, Bang. Mantap.', 'Santai aja, Bang. Yang penting sampai.', 'Agak cepat ya, Bang, saya telat nih.', 'Motornya legend, Bang.'];
const TALK = ['Udah lama narik, Bang?', 'BSD makin rame ya sekarang.', 'Dulu di sini masih kebun karet, Bang.', 'Panas banget ya, untung banyak pohon.', 'Rumah di sini harganya berapa ya, Bang?', 'Bang, kalau minggu di sini banyak yang gowes ya?', 'Saya mah tim ojol, parkir mahal.', 'Bangkunya lumayan empuk, Bang.', 'Eh itu yang jogging rajin amat.', 'Nanti berhentinya di depan aja ya.', 'Motornya bunyi klotok-klotok, aman kan Bang?', 'Abang orang mana aslinya?', 'Anginnya enak, jadi ngantuk.', 'Macetnya cuma pas jam pulang ya, Bang.', 'Saya lagi ngejar interview, doain ya Bang.'];
const REACT = { red: ['Bang! Itu merah!', 'Waduh, nerobos. Kena kamera nanti.'], brake: ['Aduh, ngeremnya kaget, Bang.', 'Pelan-pelan remnya, Bang.'], bump: ['Eh, nyundul itu, Bang!', 'Astaga, hati-hati, Bang.'], fast: ['Bang, pelan dikit, saya masih mau hidup.', 'Kencang amat, Bang. Ini bukan sirkuit.'], near: ['Tipis banget itu, Bang!', 'Serem ih, mepet.'], wait: ['Lama ya merahnya.', 'Isi TTS dulu apa, Bang.', 'Lampunya awet bener.'], crash: ['Aduh! Bang, saya nggak apa-apa. Abang gimana?'], rough: ['Aduh, pantat saya, Bang.', 'Jalannya rusak, pelan-pelan, Bang.'], people: ['Awas ada yang nyebrang, Bang!'], uturn: ['Nah, putar balik di sini bisa.'], rain: ['Hujan, Bang. Ada jas hujan?'], jerk: ['Aduh, kaget, Bang. Gasnya pelan-pelan.', 'Kejedot helm nih, Bang.'], oleng: ['Bang, motornya goyang!', 'Pelan, Bang, saya takut!'] };
const SAY = { 5: ['Abangnya ramah, bawanya halus.', 'Top! Sampai nggak kerasa.', 'Bintang lima pokoknya.', 'Aman, nyaman, wangi.'], 4: ['Oke, cuma ngeremnya agak kaget.', 'Lumayan, makasih Bang.', 'Baik. Motornya agak berisik.'], 3: ['Yah, lumayan lah.', 'Agak deg-degan di jalan.'], 2: ['Bikin jantungan.', 'Kurang hati-hati.'], 1: ['Saya turun gemeteran.', 'Kapok, Bang.'] };
export const RANK = [[0, 'Anak baru'], [5, 'Mitra andal'], [15, 'Jagoan BSD'], [35, 'Kapten aspal'], [70, 'Legenda BSD']];
// the workshop: what the day's takings can buy
export const SERVIS = { id: 'servis', n: 'Servis motor ringsek', d: 'Gas, rem, setang bengkok', p: 45000 };
export const SHOP = [{ id: 'rem', n: 'Kampas rem baru', d: 'Ngerem lebih pakem', p: 60000 }, { id: 'jok', n: 'Jok empuk', d: 'Penumpang lebih sabar', p: 80000 }, { id: 'karbu', n: 'Setel karburator', d: 'Tarikan lebih enteng', p: 90000 }, { id: 'ban', n: 'Ban dan komstir baru', d: 'Lebih anteng, nggak gampang oleng', p: 120000 }, { id: 'telolet', n: 'Klakson telolet', d: 'Jalan jadi pesta', p: 50000 }];

export class Orders {
  constructor(city, save, hook) { this.c = city; this.g = new Guide(city); this.P = makePlaces(city); this.feed = new Feed(this.P, this.g); this.hook = hook; this.own = this.d = Object.assign({ money: 0, trips: 0, stars: 0, today: 0, day: 1, have: [] }, save); this.S = base(); this.run = null; this.state = 'off'; this.o = null; this.t = 0; this.talk = 9; this.last = null; this.free = null; this.on = !this.d.off; this.wait0 = OPEN; this.list = []; this.gone = new Map(); this.bots = CROWD - 1; this.claim = null; }
  get target() { return 60000 + 20000 * Math.min(6, this.d.day - 1); }
  get rate() { return this.d.trips ? this.d.stars / this.d.trips : 5; }
  get rank() { let r = RANK[0]; for (const q of RANK) if (this.d.trips >= q[0]) r = q; return r[1]; }
  has(id) { return this.d.have.includes(id); }
  goal() { return this.o ? this.state === 'jemput' ? this.o.from : this.state === 'antar' ? this.o.to : null : null; }
  start(run = null) { this.run = run; this.d = run ? run.d : this.own; if (run) this.on = true; else this.on = !this.d.off; this.list = []; this.asking = null; this.state = this.on ? 'cari' : 'off'; this.t = 2.4; this.o = null; }
  // the switch in the app: off means no new orders. The one already taken is still ridden to the end
  sw(on) { this.on = on; if (!this.run) this.d.off = on ? 0 : 1; if (!on) { if (this.state === 'tawar') this.skip(); if (this.state === 'cari') this.state = 'off'; } else if (this.state === 'off') { this.state = 'cari'; this.t = F(.6, 1.4); } }
  rest(t) { this.state = this.on ? 'cari' : 'off'; this.o = null; this.list = []; this.asking = null; this.t = t; }
  // steer the route towards a spot; with nothing given, back to riding straight on
  aim(p, R) { p ? this.g.set(p.line, p.s) : this.g.set(null); this.c.relay(R.s); }
  // what this rider would get for it, with everything he has learned and bolted on
  price(o, now = clock.now()) {
    const S = this.S, h = hourAt(now), wet = rainAt(now) > .35, dark = h > 18.8 || h < 5, busy = rush(h) > 1.08, tag = TAG[o.tag], e = o.ev, km = o.m / 1000; let k = S.fare * S[o.type] * (tag?.pay || 1) * (e?.mul || 1) * (o.m > 1000 ? 1 + S.far : 1 + S.near); if (wet) k *= 1.2 + S.rain; if (dark) k *= 1.1 + S.night; if (busy) k *= 1.1 + S.rush; return r500((7500 + km * (o.type === 'orang' ? 6800 : 6200)) * k);
  }
  // the ones he can get at from here: read off the clock, a few times a second
  scan(R) {
    const now = clock.now(), L = this.list, S = this.S; for (const [id, t] of this.gone) if (now - t > 90) this.gone.delete(id);
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i], a = now - o.t0, by = o.by && a > o.by.at + S.lock ? o.by.who : null; if (a > OPEN - .4 || by !== null) { L.splice(i, 1); this.gone.set(o.id, now); if (by !== null) this.hook('keduluan', { o, who: by }); } }
    const more = [], easy = this.run && this.d.trips < 2 && (this.dry = (this.dry || 0) + 1) < 40; /* the first two are close by and simple */ this.P.forEach((p, i) => { const crow = Math.hypot(p.sx - R.x, p.sz - R.z), reach = (this.run ? 720 : 900) * S.reach; if (crow > reach || crow < 26 || p === this.last && this.lastT > now) return; const k = slotAt(i, now), o = this.feed.make(i, k); if (!o || this.gone.has(o.id) || L.some(q => q.id === o.id)) return; const a = now - o.t0, by = this.feed.snatch(i, k, this.bots); if (a > OPEN - 9 || by && a > by.at + S.lock - 2) return; const near = this.g.left(R, this.feed.sol[i]); if (near > (easy ? 520 : reach * 1.25) || easy && (o.m > 850 || o.tag)) return; const q = { ...o, near, by }; if (!q.tag && q.v > 1 - .028 * S.sultan) q.tag = 'sultan'; q.fare = this.price(q, now); q.w = q.fare / (near + q.m + 160); more.push(q); });
    more.sort((a, b) => b.w - a.w); for (const o of more) { if (L.length >= S.offers) break; L.push(o); if (this.state === 'cari') { this.state = 'tawar'; this.o = L[0]; this.hook('tawar', o); } else this.hook('tambah', o); }
    if (this.state === 'tawar') { if (!L.length) { this.rest(1); this.hook('habis'); } else { this.o = L[0]; this.t = OPEN - (now - L[0].t0); } }
  }
  accept(R, o = this.list[0]) { if (this.state !== 'tawar' || !o || this.asking || !this.list.includes(o)) return; if (!this.claim) { this.take(o, R); return; } this.asking = o; this.claim(o.id, who => { if (this.asking !== o) return; this.asking = null; if (this.state !== 'tawar') return; if (who) { this.gone.set(o.id, clock.now()); this.list = this.list.filter(q => q !== o); this.hook('keduluan', { o, who }); if (!this.list.length) this.rest(1); } else this.take(o, R); }); }
  // somebody else has it
  taken(id, who) { this.gone.set(id, clock.now()); const o = this.list.find(q => q.id === id); if (!o || o === this.asking) return; this.list = this.list.filter(q => q !== o); this.hook('keduluan', { o, who }); if (this.state !== 'tawar') return; if (this.list.length) this.o = this.list[0]; else { this.rest(1); this.hook('habis'); } }
  take(o, R) { this.gone.set(o.id, clock.now()); this.list = []; this.o = o; o.mood = 100 - this.S.mood0; o.limit = Math.round((o.m / (6.6 - 1.7 * clamp(rush(this.hour ?? 9) - .3, 0, 1)) + 60) * this.S.limit * (TAG[o.tag]?.limit || 1) / 5) * 5; this.state = 'jemput'; this.aim(o.from, R); this.hook('ambil', o); }
  skip(o) { if (this.state !== 'tawar') return; const now = clock.now(); for (const q of o ? [o] : this.list) this.gone.set(q.id, now); this.list = o ? this.list.filter(q => q !== o) : []; if (this.list.length) { this.o = this.list[0]; return; } this.hook('lewat', this.o); this.rest(F(1, 2.2)); }
  cancel(R) { if (!this.o || this.state === 'tawar') return; this.rest(3); R.load = 0; this.aim(null, R); this.hook('batal'); }
  // something the customer felt
  feel(k, n, R) { const o = this.o; if (!o || this.state !== 'antar') return; const S = this.S, tag = TAG[o.tag]; if (o.tag === 'buru' && /near|fast/.test(k)) n = -3; if (k === 'rough') n *= S.jolt; if (n > 0) n *= S.mood * (tag?.mood || 1) * (o.cake || 1); o.mood = clamp(o.mood - n, 0, 100); if (o.type === 'orang' && o.tag !== 'kunti' && o.tag !== 'buru' && REACT[k] && !(this.hush > 0) && (n > .5 || k === 'red')) { this.hush = 5; this.say(pick(REACT[k])); } void R; }
  say(t) { this.talk = F(11, 22); this.hook('chat', { who: this.o?.who || '', t }); }
  events(e, R) { const k = e.type; if (k === 'red') this.feel('red', 0, R); else if (k === 'bump' || k === 'rub') this.feel('bump', k === 'bump' ? 7 : 4, R); else if (k === 'crash') this.feel('crash', 38, R); else if (k === 'near') { if (e.gap < .3) this.feel('near', 2, R); } else if (k === 'slip') { const o = this.o; if (o && this.state === 'antar') { if (o.type !== 'orang') o.slip = Math.min(8, (o.slip || 0) + 1); if (o.tag === 'buru') this.feel('near', 0, R); } } else if (k === 'snatch') this.feel('jerk', 2.5, R); else if (k === 'oleng') this.feel('oleng', 5, R); else if (k === 'rough') this.feel('rough', 6, R); else if (k === 'people') this.feel('people', 8, R); else if (k === 'flag') this.feel('red', 8, R); }
  // the green box at the kerb: how far along the wait is, 0..1, and what is wrong if nothing
  step(dt, R, game) {
    this.hush = (this.hush || 0) - dt; this.hour = game.hour; const st = this.state, G = this.goal(); R.halt = undefined; R.want = undefined; if (st === 'off' || game.mode !== 'ride') { if (game.mode !== 'ride') return; }
    if (st === 'cari') { if ((this.t -= dt) < 0) { this.t = .4; this.scan(R); } }
    else if (st === 'tawar') { this.t -= dt; if ((this.scT = (this.scT || 0) - dt) < 0) { this.scT = .35; this.scan(R); } if (game.autopilot && this.state === 'tawar' && clock.now() - this.o.t0 > 1 && (this.think = (this.think || 0) + dt) > 2.6) { this.think = 0; this.accept(R); } }
    else if (st === 'selesai') { if ((this.t -= dt) < 0) { this.rest(this.run ? .5 : F(1.5, 3)); this.hook('cari'); } }
    if (!G) return; const o = this.o, tag = TAG[o.tag]; this.left = this.g.left(R); if (this.state === 'antar') { o.time = (o.time || 0) + dt; if (o.time > o.limit && !o.late) { o.late = 1; o.mood -= 14; this.hook('telat', o); }
      if (o.type === 'orang') { if (o.tag !== 'kunti' && (this.talk -= dt) < 0) this.say(pick(TALK)); if (o.tag === 'buru') o.mood = clamp(o.mood + dt * (R.v > 14 ? 2 : R.v < 7 ? -1.1 : 0), 0, 100); else if (o.tag === 'mabuk') { if (R.v > 12.8) o.mood = Math.max(0, o.mood - dt * 2.4 * this.S.mood); } else if (R.v > 18.6 && (this.fast = (this.fast || 0) + dt) > 2.2) { this.fast = -9; this.feel('fast', 6, R); } else if (R.v < 17) this.fast = Math.min(0, (this.fast || 0) + dt); }
      const dc = (R.acc || 0) < -5.4 && R.v > 3 ? (this.hard = (this.hard || 0) + dt) : (this.hard = 0); if (dc > .22) { this.hard = -2.5; this.feel('brake', 5, R); } if (Math.abs(R.lean) > (tag?.lean ? .44 : .56)) o.mood = Math.max(0, o.mood - dt * 2.2 * (o.cake || 1) * (tag?.lean || 1) * this.S.mood); if (o.tag === 'kunti' && o.time > 9 && this.left < o.m * .45 && R.v > 3) { this.vanish(R); return; } }
    // --- arriving
    const same = R.line === G.line, ds = same ? G.s - R.ls : 1e4; this.near = same && ds < 120 && ds > -14 ? ds : null; if (this.near !== null && ds > -8.4) { const at = R.d < -G.line.edge.hw + 2.7, k = at ? 0 : 7; R.halt = ds + k < 1 && !at ? undefined : Math.max(0, ds - .5 + k); R.want = -G.line.edge.hw + 1.6; if (at && R.halt < 1 && R.v < .3) R.halt = 0; } // not at the kerb yet: roll on through the box while moving over, and past it if there is no room
    const inBox = same && Math.abs(ds) < 9, left = R.d < -G.line.edge.hw + 3.0; this.box = inBox ? left ? 'pas' : 'kiri' : null; if (inBox && left && R.v < .45 && !R.crash) { o.w = (o.w || 0) + dt; const need = this.state === 'antar' ? 1.2 : o.type === 'orang' ? 1.8 : 2; this.wait = clamp(o.w / need, 0, 1); if (o.w >= need) { o.w = 0; this.wait = 0; this.state === 'jemput' ? this.board(R, game) : this.drop(R, game); } } else { this.wait = Math.max(0, (this.wait || 0) - dt * 2); o.w = Math.max(0, (o.w || 0) - dt); }
  }
  board(R, game) { const o = this.o; this.state = 'antar'; o.time = 0; R.load = o.type === 'orang' ? 1 : TAG[o.tag]?.load || .3; this.aim(o.to, R); this.hook('naik', o); if (o.type === 'orang') this.say(o.tag === 'kunti' ? '...' : o.tag === 'buru' ? 'Ngebut, Bang! Telat nih!' : o.tag === 'mabuk' ? 'Pelan-pelan ya, Bang. Saya gampang mual.' : pick(HI)); void game; }
  // half way there the seat behind him is empty. What she leaves there is the question
  vanish(R) { const o = this.o; o.mood = 100; o.star = 5; o.ghost = 1; o.fare = o.luck < .55 ? o.fare * 3 : 0; o.quote = o.fare ? 'Di jok ada amplop, isinya duit beneran.' : 'Di jok cuma ada segenggam daun kering.'; this.hook('hilang', o); this.cash(o, R, 0); }
  drop(R) {
    const o = this.o, S = this.S, m = o.mood; o.star = m >= 86 ? 5 : m >= 68 ? 4 : m >= 48 ? 3 : m >= 26 ? 2 : 1; if (o.tag === 'darurat' && o.late) { o.fare = 0; o.star = Math.min(o.star, 2); } let tip = o.star === 5 ? (Math.random() < .85 ? F(.12, .55) : 0) : o.star === 4 ? (Math.random() < .5 ? F(.08, .25) : 0) : 0; tip = o.fare * Math.max(tip * S.tip * (eventAt(clock.now())?.tip || 1), o.star > 3 ? S.tipMin : 0); if (o.slip && !o.late) tip += 500 * o.slip; o.quote = pick(SAY[o.star]); this.cash(o, R, r500(tip));
  }
  cash(o, R, tip) {
    const S = this.S, run = this.run, d = this.d, r0 = this.rank; o.tip = tip; o.plus = []; let k = 0; if (run) { if (run.brave > 0) { o.plus.push(['Nyali', run.brave]); k += run.brave; } const st = Math.min(.6, S.streak * run.s.streak); if (st > 0) { o.plus.push([`${run.s.streak} bintang 5 beruntun`, st]); k += st; } } const mates = Math.min(.4, S.convoy * (this.mates?.() || 0)); if (mates > 0) { o.plus.push(['Konvoi', mates]); k += mates; } o.bonus = r500(o.fare * k); o.cut = r500((o.fare + o.bonus) * S.cut); o.net = o.fare + o.bonus - o.cut + o.tip; d.money += o.net; d.today += o.net; d.trips++; d.stars += o.star; o.goalHit = !run && d.today >= this.target && !d.hit; if (o.goalHit) d.hit = 1; o.up = !run && this.rank !== r0 ? this.rank : null; run?.star(o);
    this.near = this.box = null; this.wait = 0; const two = o.type !== 'orang' && !o.second && S.second && Math.random() < S.second ? this.another(o) : null; if (two) { this.o = two; this.state = 'antar'; this.aim(two.to, R); this.hook('titipan', { o, two }); return; }
    R.load = 0; this.last = o.to; this.lastT = clock.now() + 60; this.state = 'selesai'; this.t = run ? 3.4 : 6; this.aim(null, R); this.hook('selesai', o);
  }
  // a second parcel for somebody round the corner
  another(o) { const i = this.P.indexOf(o.to), D = this.feed.row(i), L = this.P.map((p, j) => j).filter(j => D[j] > 220 && D[j] < 900 && /rumah|kantor|kampus|hotel|toko/.test(this.P[j].kind)); if (!L.length) return null; const j = pick(L), m = D[j]; return { ...o, second: 1, from: o.to, to: this.P[j], m, who: pick(['Tetangganya', 'Adiknya', 'Temannya', 'Bu RT']), mood: 100 - this.S.mood0, time: 0, late: 0, slip: 0, fare: r500(o.fare * (.55 + .4 * m / 900)), limit: Math.round((m / 6.2 + 55) * this.S.limit) }; }
  // an accident is paid for. sev: 1 a fall, 2 the emergency room, 3 nobody gets up from that. Returns the bill
  wreck(sev, R) {
    const lose = o => { if (o) { this.d.trips++; this.d.stars += 1; this.rest(5); this.near = this.box = null; this.wait = 0; R.load = 0; this.aim(null, R); this.hook('gagal', o); } else if (this.state === 'tawar') { this.rest(5); this.hook('gagal'); } };
    if (this.run) { const o = this.o && (this.state === 'antar' || this.state === 'jemput') ? this.o : null, q = this.run.hurt(sev), L = q.L; if (sev === 1 && !q.dead) { if (o) { o.mood = Math.max(0, o.mood - 45); L.push([o.type === 'orang' ? `${o.who} marah` : 'Barangnya penyok', 'bintang turun']); } } else { if (o) L.push([o.type === 'orang' ? `${o.who} ikut masuk IGD` : 'Order gagal', 'bintang 1']); lose(o); } L.dead = q.dead; return L; }
    const d = this.d, o = this.o && (this.state === 'antar' || this.state === 'jemput') ? this.o : null, L = [], pay = (t, n) => { d.money = Math.max(Math.min(d.money, -150000), d.money - n); d.today = Math.max(0, d.today - n); L.push([t, -n]); }, debt = () => d.money < 0 && L.push(['Utang kamu', -d.money]);
    if (sev === 1) { pay('Obat merah sama perban', 15000); if (o) { o.mood = Math.max(0, o.mood - 45); L.push([o.type === 'orang' ? `${o.who} marah` : 'Barangnya penyok', 'bintang turun']); } debt(); return L; }
    if (o) L.push([o.type === 'orang' ? `${o.who} ikut masuk IGD` : 'Order gagal', 'bintang 1']); lose(o);
    if (sev === 2) { pay('IGD, rontgen, jahitan', Math.max(75000, r500(d.money * .5))); d.rusak = 1; L.push(['Motor ringsek', 'gas dan rem payah']); debt(); }
    else { L.push(['Isi dompet', -Math.max(0, d.money)]); if (d.have.length) L.push(['Part motor', 'hancur semua']); L.push(['Hari kerja', 'balik ke hari 1']); d.money = Math.min(0, d.money); debt(); d.today = 0; d.day = 1; d.hit = 0; d.have = []; d.rusak = 0; }
    return L;
  }
  nextDay() { this.d.day++; this.d.today = 0; this.d.hit = 0; }
  buy(id) { if (id === 'servis') { if (!this.d.rusak || this.d.money < SERVIS.p) return false; this.d.money -= SERVIS.p; this.d.rusak = 0; return true; } const q = SHOP.find(s => s.id === id); if (!q || this.has(id) || this.d.money < q.p) return false; this.d.money -= q.p; this.d.have.push(id); return true; }
}
