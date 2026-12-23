// What a rider can become: the cards he picks when an instalment is paid, the motorbike he trades up to, who he was before, and what opens up with time.
// Every card only turns numbers in one sheet (S); the ride, the orders and the till read that sheet and know nothing of cards.
export const base = () => ({
  tune: 1, top: 1, heat: 1, pads: 1, wet: 0, firm: 0, steer: 1, slim: 0, soft: 1, jolt: 1, light: 1, horn: 0, brong: 0, kerb: 0, // the bike
  fare: 1, orang: 1, makanan: 1, paket: 1, rain: 0, night: 0, rush: 0, far: 0, near: 0, streak: 0, convoy: 0, cut: .15, tip: 1, tipMin: 0, mood: 1, mood0: 0, limit: 1, // what a trip pays
  nMax: 10, nStep: .04, nGain: 1, nKeep: 0, // nerve: every close pass makes the next fares better
  hp: 100, heal: 8, healTrip: 0, dmg: 1, first: 0, revive: 0, cat: 0, bill: 1, kopi: 0, // the body
  offers: 3, reach: 1, lock: 0, second: 0, sultan: 1, satpam: 0, depan: 0, // the phone, and whom he knows: guards who wave him through, shops that carry it out to the road
  time: 0, due: 1, back: 0, shop: 1, picks: 3, luck: 0, // leasing, workshop, luck
});
const pc = x => Math.round(x * 100);
// r: 0 biasa, 1 langka, 2 sakti. x: how many times it can be taken. from: not before this many instalments. f(S, k): k of them in hand
export const CARDS = [
  { id: 'busi', m: 'busi', r: 0, x: 3, n: 'Busi Iridium', d: 'Tarikan +12%', f: (S, k) => { S.tune *= 1 + .12 * k; } },
  { id: 'karbu', m: 'mesin', r: 1, x: 1, n: 'Karbu PE 28', d: 'Tarikan +30%, tapi mesin cepat panas', f: S => { S.tune *= 1.3; S.heat *= 1.5; } },
  { id: 'gir', m: 'gir', r: 0, x: 2, n: 'Gir Racing', d: 'Kecepatan puncak +12%, tarikan +4%', f: (S, k) => { S.top *= 1 + .12 * k; S.tune *= 1 + .04 * k; } },
  { id: 'oli', m: 'oli', r: 0, x: 1, n: 'Oli Mahal', d: 'Digeber lama pun mesin susah panas', f: S => { S.heat *= .3; S.tune *= 1.05; } },
  { id: 'kampas', m: 'rem', r: 0, x: 2, n: 'Kampas Rem Baru', d: 'Rem +20%', f: (S, k) => { S.pads *= 1 + .2 * k; } },
  { id: 'cakram', m: 'rem', r: 1, x: 1, n: 'Rem Cakram Dobel', d: 'Rem +45%, pas hujan tetap pakem', f: S => { S.pads *= 1.45; S.wet = Math.max(S.wet, .7); } },
  { id: 'komstir', m: 'ban', r: 0, x: 2, n: 'Komstir Baru', d: 'Motor anteng, susah oleng', f: (S, k) => { S.firm += 2.6 * k; } },
  { id: 'banhujan', m: 'hujan', r: 0, x: 1, n: 'Ban Hujan', d: 'Jalan basah rasanya kering, ongkos pas hujan +30%', f: S => { S.wet = 1; S.rain += .3; } },
  { id: 'spion', m: 'spion', r: 0, x: 1, n: 'Spion Lipat', d: 'Motor jadi ramping, nyelip lebih gampang', f: S => { S.slim += .11; } },
  { id: 'besi', m: 'badan', r: 0, x: 2, n: 'Besi Pelindung', d: 'Tahan senggolan 30% lebih keras', f: (S, k) => { S.soft *= 1 + .3 * k; } },
  { id: 'sok', m: 'sok', r: 0, x: 1, n: 'Sok Empuk', d: 'Polisi tidur dan jalan rusak nggak kerasa', f: S => { S.jolt *= .2; } },
  { id: 'telolet', m: 'klakson', r: 1, x: 1, n: 'Klakson Telolet', d: 'Sekali pencet, jalan di depan kebuka', f: S => { S.horn = 1; } },
  { id: 'brong', m: 'knalpot', r: 1, x: 1, n: 'Knalpot Brong', d: 'Tarikan +18% dan orang minggir sendiri. Penumpang agak kesal', f: S => { S.tune *= 1.18; S.brong = 1; S.mood0 += 10; } },
  { id: 'lampu', m: 'lampu', r: 0, x: 1, n: 'Lampu LED', d: 'Malam jadi terang, ongkos malam +35%', f: S => { S.light *= 1.9; S.night += .35; } },

  { id: 'helm', m: 'helm', r: 0, x: 2, n: 'Helm Full Face', d: 'Luka berkurang 20%', f: (S, k) => { S.dmg *= .8 ** k; } },
  { id: 'jaket', m: 'jaket', r: 0, x: 2, n: 'Jaket Tebal', d: 'Badan maksimal +25', f: (S, k) => { S.hp += 25 * k; } },
  { id: 'balsem', m: 'hati', r: 0, x: 2, n: 'Balsem', d: 'Tiap cicilan lunas, badan +12', f: (S, k) => { S.heal += 12 * k; } },
  { id: 'kerokan', m: 'hati', r: 0, x: 1, n: 'Kerokan', d: 'Tiap dapat bintang 5, badan +5', f: S => { S.healTrip += 5; } },
  { id: 'bpjs', m: 'kartu', r: 1, x: 1, n: 'BPJS Aktif', d: 'Biaya dan waktu habis kecelakaan tinggal separuh', f: S => { S.bill *= .5; } },
  { id: 'jimat', m: 'jimat', r: 1, x: 1, n: 'Jimat di Setang', d: 'Jatuh pertama tiap cicilan nggak bikin luka', f: S => { S.first = 1; } },
  { id: 'kopi', m: 'kopi', r: 1, x: 1, n: 'Kopi Sachet', d: 'Waktu melambat sebentar kalau mau nabrak', f: S => { S.kopi = 1; }, lock: ['lunas', 8, 'Bayar 8 cicilan, dijumlah dari semua kredit'] },
  { id: 'kucing', m: 'kucing', r: 2, x: 1, n: 'Kucing Oren', d: 'Nebeng di motor. Satu dari dua kecelakaan nggak bikin luka', f: S => { S.cat = .5; }, lock: ['jatuh', 15, 'Kecelakaan 15 kali'] },
  { id: 'doa', m: 'doa', r: 2, x: 1, n: 'Doa Ibu', d: 'Sekali aja: badan habis, kamu tetap bangun lagi', f: S => { S.revive = 1; } },

  { id: 'gacor', m: 'hp', r: 1, x: 1, n: 'Akun Gacor', d: 'Tawaran di HP +1, jangkauan +45%, ongkos +8%', f: S => { S.offers++; S.reach *= 1.45; S.fare *= 1.08; } },
  { id: 'prior', m: 'hp', r: 0, x: 1, n: 'Akun Prioritas', d: 'Order di HP kamu lebih susah direbut ojol lain', f: S => { S.lock = 12; } },
  { id: 'tas', m: 'tas', r: 1, x: 1, n: 'Tas Jumbo', d: 'Antar makanan dan barang sering dapat titipan kedua, ongkosnya nambah', f: S => { S.second = .7; } },
  { id: 'wangi', m: 'helm', r: 0, x: 2, n: 'Helm Wangi', d: 'Tip +50%', f: (S, k) => { S.tip *= 1 + .5 * k; } },
  { id: 'jok', m: 'jok', r: 0, x: 1, n: 'Jok Empuk', d: 'Penumpang 40% lebih sabar', f: S => { S.mood *= .6; } },
  { id: 'receh', m: 'uang', r: 0, x: 1, n: 'Siap Kembalian', d: 'Tip selalu ada, paling sedikit seperempat ongkos', f: S => { S.tipMin = .25; } },
  { id: 'potong', m: 'gunting', r: 1, x: 1, n: 'Bebas Potongan', d: 'Potongan aplikasi 15% hilang', f: S => { S.cut = 0; } },
  { id: 'nego', m: 'uang', r: 0, x: 3, n: 'Jago Nego', d: 'Semua ongkos +12%', f: (S, k) => { S.fare *= 1 + .12 * k; } },
  { id: 'jauh', m: 'jalan', r: 0, x: 1, n: 'Spesialis Jauh', d: 'Antar lebih dari 1 km, ongkos +50%', f: S => { S.far += .5; } },
  { id: 'dekat', m: 'jalan', r: 0, x: 1, n: 'Raja Dekat', d: 'Antar kurang dari 1 km, ongkos +20%', f: S => { S.near += .2; } },
  { id: 'jas', m: 'hujan', r: 0, x: 1, n: 'Jas Hujan', d: 'Hujan malah rezeki: ongkosnya dobel', f: S => { S.rain += .85; } },
  { id: 'begadang', m: 'malam', r: 0, x: 1, n: 'Begadang', d: 'Ongkos malam +75%', f: S => { S.night += .75; } },
  { id: 'macet', m: 'jalan', r: 0, x: 1, n: 'Raja Macet', d: 'Ongkos jam sibuk +45%', f: S => { S.rush += .45; } },
  { id: 'panas', m: 'tas', r: 0, x: 1, n: 'Tas Makanan Panas', d: 'Ongkos antar makanan +60%', f: S => { S.makanan *= 1.6; } },
  { id: 'kilat', m: 'tas', r: 0, x: 1, n: 'Kurir Kilat', d: 'Ongkos kirim barang +50%', f: S => { S.paket *= 1.5; } },
  { id: 'rapi', m: 'jaket', r: 0, x: 1, n: 'Jaket Disetrika', d: 'Ongkos antar orang +30%', f: S => { S.orang *= 1.3; } },
  { id: 'ramah', m: 'bintang', r: 1, x: 1, n: 'Muka Ramah', d: 'Tiap bintang 5 beruntun, ongkos +6%. Paling banyak +60%', f: S => { S.streak = .06; } },
  { id: 'sultan', m: 'mahkota', r: 2, x: 1, n: 'Langganan Sultan', d: 'Order sultan empat kali lebih sering', f: S => { S.sultan = 4; }, lock: ['sultan', 3, 'Antar 3 order sultan sampai bintang 5'] },
  { id: 'satpam', m: 'orang', r: 1, x: 1, n: 'Kenal Semua Satpam', d: 'Masuk keluar cluster tanpa tukar KTP. Palang dibuka dari jauh', f: S => { S.satpam = 1; } },
  { id: 'depan', m: 'tas', r: 1, x: 1, n: 'Titip di Depan', d: 'Pesanan dari ruko dan mal diantar ke pinggir jalan. Nggak usah masuk parkiran', f: S => { S.depan = 1; } },
  { id: 'tikus', m: 'jam', r: 0, x: 1, n: 'Hafal Jalan Tikus', d: 'Waktu janji ke pelanggan +40%', f: S => { S.limit *= 1.4; } },

  { id: 'kenal', m: 'jam', r: 0, x: 2, n: 'Kenal Orang Leasing', d: 'Tiap cicilan dapat waktu +20 detik', f: (S, k) => { S.time += 20 * k; } },
  { id: 'arisan', m: 'uang', r: 1, x: 1, n: 'Arisan RT', d: 'Seperlima uang cicilan balik lagi ke kamu', f: S => { S.back = .2; } },
  { id: 'pinjol', m: 'pinjol', r: 1, x: 1, from: 2, n: 'Pinjol Cepat Cair', d: 'Langsung dapat uang dua kali cicilan. Cicilan berikutnya +12% terus', f: S => { S.due *= 1.12; }, cash: 2 },
  { id: 'nekat', m: 'api', r: 1, x: 1, n: 'Modal Nekat', d: 'Semua ongkos +25%, badan maksimal turun 35', f: S => { S.fare *= 1.25; S.hp -= 35; } },
  { id: 'mental', m: 'api', r: 1, x: 1, n: 'Mental Baja', d: 'Nyali naik dua kali lebih cepat, bisa sampai 16', f: S => { S.nMax += 6; S.nGain *= 2; } },
  { id: 'cuek', m: 'api', r: 0, x: 1, n: 'Muka Tembok', d: 'Kesenggol nggak bikin nyali turun', f: S => { S.nKeep = 1; } },
  { id: 'udin', m: 'kunci', r: 0, x: 1, n: 'Kenalan Mang Udin', d: 'Harga di bengkel turun 35%', f: S => { S.shop *= .65; } },
  { id: 'hoki', m: 'dadu', r: 1, x: 1, n: 'Lagi Hoki', d: 'Pilihan kartu jadi 4, yang langka lebih sering keluar', f: S => { S.picks++; S.luck += .8; }, lock: ['kredit', 5, 'Ambil 5 kali kredit'] },
  { id: 'komun', m: 'orang', r: 1, x: 1, n: 'Stiker Komunitas', d: 'Tiap ada ojol lain di dekat kamu, ongkos +8%. Paling banyak +40%', f: S => { S.convoy = .08; }, lock: ['cicilan', 4, 'Sampai cicilan ke-4 dalam satu kredit'] },
];
export const cardOf = id => CARDS.find(c => c.id === id);
export const RARE = ['Biasa', 'Langka', 'Sakti'];

// the motorbikes. st: after how many instalments it is offered, c: whether it has no gears, k: what the others see (traffic.js), col: paint
export const BIKES = {
  bebek: { n: 'Bebek Warisan', d: 'Tua, bunyi, tapi nggak rewel', st: 0, f: () => { } },
  matic: { n: 'Matic Irit', st: 3, cvt: 1, d: 'Lincah dan ramping. Nyali naik lebih cepat', f: S => { S.tune *= 1.25; S.top *= 1.08; S.slim += .06; S.steer *= 1.14; S.firm += 1.5; S.nGain *= 1.5; } },
  retro: { n: 'Matic Retro', st: 3, cvt: 1, d: 'Penumpang suka banget. Tip dobel, joknya empuk', f: S => { S.tune *= 1.2; S.top *= 1.05; S.firm += 1.5; S.tip *= 2; S.mood *= .75; } },
  maxi: { n: 'Matic Bongsor', st: 6, cvt: 1, d: 'Kencang, anteng, tahan banting', f: S => { S.tune *= 1.5; S.top *= 1.26; S.firm += 5; S.dmg *= .75; S.soft *= 1.2; S.slim -= .05; S.pads *= 1.15; S.jolt *= .6; } },
  trail: { n: 'Trail', st: 6, d: 'Lubang, polisi tidur, trotoar: lewat semua', f: S => { S.tune *= 1.55; S.top *= 1.18; S.firm += 4; S.jolt = 0; S.kerb = 1; S.steer *= 1.12; S.pads *= 1.1; } },
  sport: { n: 'Sport 250', st: 9, d: 'Paling kencang se-BSD, remnya juga', f: S => { S.tune *= 2.1; S.top *= 1.5; S.firm += 8; S.pads *= 1.35; S.nMax += 4; S.nGain *= 1.3; } },
  listrik: { n: 'Motor Listrik', st: 9, cvt: 1, d: 'Tarikan instan, nggak bisa panas, semua ongkos +30%', f: S => { S.tune *= 2.1; S.top *= 1.24; S.firm += 6; S.pads *= 1.2; S.heat = 0; S.fare *= 1.3; } },
};
export const SWAP = { 3: ['matic', 'retro'], 6: ['maxi', 'trail'], 9: ['sport', 'listrik'] };

// who he was before he put the jacket on
export const JOBS = {
  baru: { n: 'Anak Baru', d: 'Belum punya apa-apa, tapi dapat dua kartu di awal', free: 2, f: () => { } },
  balap: { n: 'Mantan Pembalap', d: 'Tarikan +15%, badan maksimal turun 25', f: S => { S.tune *= 1.15; S.top *= 1.06; S.hp -= 25; }, lock: ['cicilan', 3, 'Sampai cicilan ke-3 dalam satu kredit'] },
  bapak: { n: 'Bapak Dua Anak', d: 'Badan +30, penumpang lebih sabar, tarikan turun 6%', f: S => { S.hp += 30; S.mood *= .7; S.tune *= .94; }, lock: ['lima', 20, 'Kumpulkan 20 kali bintang 5'] },
  kos: { n: 'Anak Kos', d: 'Ongkos antar makanan +50%, antar orang turun 15%', f: S => { S.makanan *= 1.5; S.orang *= .85; }, lock: ['makanan', 15, 'Antar makanan 15 kali'] },
  preman: { n: 'Preman Pensiun', d: 'Mulai dengan Telolet dan Besi Pelindung, tapi jarang ada yang kasih tip', with: ['telolet', 'besi'], f: S => { S.tip *= .4; }, lock: ['jatuh', 8, 'Kecelakaan 8 kali'] },
  gabut: { n: 'Sultan Gabut', d: 'Mulai dengan Rp90.000, cicilannya 25% lebih mahal', cash: 90000, f: S => { S.due *= 1.25; }, lock: ['tamat', 1, 'Lunasi satu motor sampai cicilan ke-12'] },
};

// all numbers together: the bike, the past, the cards
export function sheet(s) { const S = base(); BIKES[s.bike].f(S); JOBS[s.job].f(S); for (const c of CARDS) { const k = s.cards[c.id]; if (k) c.f(S, k); } S.hp = Math.max(20, S.hp); S.cvt = BIKES[s.bike].cvt || 0; return S; }
export const open = (q, karier) => !q.lock || (karier[q.lock[0]] || 0) >= q.lock[1];
void pc;
