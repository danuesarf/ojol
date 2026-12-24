// One motorbike on credit: twelve instalments, each dearer than the last, and a clock that only an instalment pushes back. Every one paid makes the rider
// better; the clock or his own body ends it. Knows nothing of the page or the road, so it can be played through by a script as well (tools/sim.mjs).
import { CARDS, BIKES, JOBS, SWAP, RARE, sheet, open, cardOf } from './cards.js';

const r500 = x => Math.round(x / 500) * 500, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const LAST = 12, DUES = [12, 16, 22, 30, 40, 54, 72, 95, 125, 165, 215, 280].map(k => k * 1000), TEMPO = { start: 300, each: 180 }; // seconds before the first one, and what every one paid adds
export const dueOf = n => n < LAST ? DUES[n] : r500(DUES[LAST - 1] * 1.3 ** (n - LAST + 1));
const HURT = [0, 14, 34, 60], LOST = [0, 6, 18, 30], COST = [0, .06, .18, .32], BUY = [.42, .72, 1.3];
export const KARIER = { kredit: 0, lunas: 0, cicilan: 0, tamat: 0, jatuh: 0, lima: 0, trip: 0, makanan: 0, sultan: 0, selip: 0, omzet: 0, seen: [] };

export class Run {
  // s: a saved one, or { job } for a new one. karier: what the rider has done over all his runs. hook(what, data)
  constructor(s, karier, hook = () => { }, rnd = Math.random) {
    this.K = karier; this.hook = hook; this.rnd = rnd; if (s.v) this.s = s; else {
      const J = JOBS[s.job] || JOBS.baru; this.s = { v: 1, id: Math.floor(rnd() * 1e9).toString(36), job: JOBS[s.job] ? s.job : 'baru', n: 0, left: TEMPO.start, hp: 100, ny: 0, streak: 0, bike: 'bebek', cards: {}, d: { money: J.cash || 0, trips: 0, stars: 0, today: 0, day: 1, have: [] }, t: 0, km: 0, selip: 0, jatuh: 0, first: 0, rv: 0, done: null, phase: null }; for (const id of J.with || []) this.s.cards[id] = 1; this.calc(); this.s.hp = this.S.hp; this.up('kredit'); this.s.phase = this.deal('awal', J.free || 1);
    } this.calc(); this.warned = this.s.left < 30 ? 1 : 0;
  }
  calc() { this.S = sheet(this.s); this.s.hp = Math.min(this.s.hp, this.S.hp); this.hook('sheet'); }
  get due() { return r500(dueOf(this.s.n) * this.S.due); }
  get d() { return this.s.d; }
  get score() { return this.s.n * 1e8 + this.s.d.today; }
  // something worth remembering for all time; tells when it opens a new card or a new past
  up(k, n = 1) { const K = this.K, was = [...CARDS, ...Object.values(JOBS)].filter(q => q.lock && !open(q, K)); if (k === 'cicilan') K.cicilan = Math.max(K.cicilan, n); else K[k] = (K[k] || 0) + n; for (const q of was) if (open(q, K)) this.hook('buka', q); }

  // ---- the clock. busy: a customer is on his way, and even leasing lets him finish that
  step(dt, busy) {
    const s = this.s; if (s.done || s.phase) return; s.t += dt; if (s.ny > 0 && (this.cool = (this.cool ?? 20) - dt) < 0) { this.cool = 14; s.ny = Math.max(0, s.ny - 1); }
    const was = s.left; s.left = Math.max(busy ? -1e3 : -1, s.left - dt); if (s.left < 30 && !this.warned) { this.warned = 1; this.hook('mepet'); } if (s.left <= 0 && was > 0 && busy) this.hook('tunggu'); if (s.left <= 0 && !busy) { if (this.d.money >= this.due) this.pay(); else if (!s.nagih) { s.nagih = 1; this.hook('tagih'); } }
  }
  // the collectors leave him alone for that long
  beri(sec) { const s = this.s; s.left = sec; s.nagih = 0; this.warned = sec < 30 ? 1 : 0; }
  // enough in the wallet? Then this one is paid, there and then
  settle() { if (!this.s.done && !this.s.phase && this.d.money >= this.due) { this.pay(); return true; } return false; }
  pay() {
    const s = this.s, S = this.S, a = this.due, early = Math.max(0, s.left); s.d.money -= a; const back = S.back ? r500(a * S.back) : 0; s.d.money += back; s.n++; s.left = early + TEMPO.each + S.time; this.warned = 0; s.nagih = 0; s.first = 0; s.hp = Math.min(S.hp, s.hp + S.heal); this.up('lunas'); this.up('cicilan', s.n); if (s.n === LAST) { s.tamat = 1; this.up('tamat'); }
    s.phase = this.deal('lunas', 1); s.phase.paid = a; s.phase.back = back; s.phase.early = Math.round(early); if (SWAP[s.n]) s.phase.bikes = SWAP[s.n].slice(); this.hook('lunas', s.phase);
  }

  // ---- what lies on the table when he may choose
  roll(m, not = []) {
    const s = this.s, S = this.S, L = CARDS.filter(c => open(c, this.K) && (s.cards[c.id] || 0) < c.x && !not.includes(c.id) && s.n >= (c.from || 0)), W = c => c.r === 0 ? 1 : c.r === 1 ? .34 * (1 + S.luck) * clamp(.55 + s.n * .12, 0, 1.5) : .085 * (1 + S.luck) * clamp(s.n * .4, .4, 1.6), out = [];
    while (out.length < m && L.length) { let t = 0; for (const c of L) t += W(c); let u = this.rnd() * t, i = 0; while (i < L.length - 1 && (u -= W(L[i])) > 0) i++; out.push(L.splice(i, 1)[0].id); } return out;
  }
  deal(k, take) { const p = { k, take, picks: this.roll(this.S.picks), shop: null, rolls: 0 }; return p; }
  price(id) { return Math.max(1000, r500(BUY[cardOf(id).r] * this.due * this.S.shop)); }
  get heal() { return Math.max(1000, r500(.22 * this.due * this.S.shop)); }
  get again() { return Math.max(500, r500((.05 + .06 * (this.s.phase?.rolls || 0)) * this.due * this.S.shop)); }
  add(id) { const s = this.s, c = cardOf(id), hp0 = this.S.hp; s.cards[id] = (s.cards[id] || 0) + 1; if (!this.K.seen.includes(id)) this.K.seen.push(id); if (c.cash) s.d.money += r500(c.cash * this.due); this.calc(); if (this.S.hp > hp0) s.hp += this.S.hp - hp0; this.hook('kartu', c); }
  pick(id) { const p = this.s.phase; if (!p || p.take < 1 || !p.picks.includes(id)) return false; p.take--; p.got = [...(p.got || []), id]; this.add(id); p.picks = p.take ? this.roll(this.S.picks, p.got) : []; if (!p.take && p.k === 'lunas') this.stall(); return true; }
  swap(id) { const p = this.s.phase; if (!p?.bikes || (id && !p.bikes.includes(id))) return false; if (id) { const hp0 = this.S.hp; this.s.bike = id; this.calc(); if (this.S.hp > hp0) this.s.hp += this.S.hp - hp0; this.hook('motor', BIKES[id]); } p.bikes = null; return true; }
  // the workshop next door: three things for sale, a bandage, and another look for a little money
  stall() { const p = this.s.phase; p.shop = this.roll(3, p.got || []).map(id => ({ id })); p.med = 0; }
  buy(i) { const p = this.s.phase, q = p?.shop?.[i], c = q && this.price(q.id); if (!q || q.sold || this.d.money < c) return false; this.d.money -= c; q.sold = 1; this.add(q.id); return true; }
  patch() { const p = this.s.phase, c = this.heal; if (!p || this.d.money < c || this.s.hp >= this.S.hp) return false; this.d.money -= c; p.med = (p.med || 0) + 1; this.s.hp = Math.min(this.S.hp, this.s.hp + 35); return true; }
  reroll() { const p = this.s.phase, c = this.again; if (!p?.shop || this.d.money < c) return false; this.d.money -= c; p.rolls++; p.shop = this.roll(3, p.got || []).map(id => ({ id })); return true; }
  go() { const p = this.s.phase; if (!p || p.take || p.bikes) return false; this.s.phase = null; this.hook('jalan'); return true; }

  // ---- on the road
  nerve(k) { const s = this.s; if (k > 0) { s.ny = Math.min(this.S.nMax, s.ny + k * this.S.nGain); this.cool = 22; s.selip++; this.up('selip'); } else if (!this.S.nKeep) s.ny = Math.floor(s.ny / 2); }
  salute() { const s = this.s; s.ny = Math.min(this.S.nMax, s.ny + this.S.nGain); this.cool = 22; }
  get brave() { return this.s.ny * this.S.nStep; }
  star(o) { const s = this.s; if (o.star === 5) { s.streak++; this.up('lima'); if (this.S.healTrip) s.hp = Math.min(this.S.hp, s.hp + this.S.healTrip); if (o.tag === 'sultan') this.up('sultan'); } else s.streak = 0; this.up('trip'); if (o.type === 'makanan') this.up('makanan'); this.up('omzet', o.net); }
  // what an accident does to him. Returns the lines for the bill and whether that was it
  hurt(sev) {
    const s = this.s, S = this.S, L = []; s.jatuh++; s.ny = 0; s.streak = 0; this.up('jatuh'); let n = Math.round(HURT[sev] * S.dmg * (.9 + .2 * this.rnd())), why = ''; if (S.first && !s.first) { s.first = 1; n = 0; why = 'Jimatnya kerja'; } else if (S.cat && this.rnd() < S.cat) { n = 0; why = 'Kucing oren nyelametin'; }
    s.hp = Math.max(0, s.hp - n); L.push(why ? [why, 'nggak luka'] : ['Badan', `-${n}`]); const cost = Math.min(s.d.money, Math.max(1000, r500(COST[sev] * this.due * S.bill))); if (cost > 0) { s.d.money -= cost; L.push([sev > 1 ? 'IGD dan bengkel' : 'Obat merah sama perban', -cost]); } const t = Math.round(LOST[sev] * S.bill); s.left = Math.max(1, s.left - t); L.push(['Hilang waktu', `${t} detik`]);
    if (s.hp <= 0) { if (S.revive && !s.rv) { s.rv = 1; s.hp = Math.round(S.hp * .5); L.push(['Doa Ibu', 'kamu bangun lagi']); } else { L.push(['Badan habis', 'motor ditarik leasing']); return { L, dead: true }; } } return { L, dead: false };
  }
  over(why) { const s = this.s; if (s.done) return; s.done = { why, t: Math.round(s.t) }; s.phase = null; this.hook('tamat', s.done); }
}
void RARE;
