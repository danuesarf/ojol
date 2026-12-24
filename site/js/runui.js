// The paper side of a loan: the payment book with its stamp, the cards on the table, the workshop, the last page, the garage and the board. All of it stands still;
// on the road there is only one thin strip in the sky (time, money, body, nerve).
import { CARDS, BIKES, JOBS, RARE, cardOf, open } from './cards.js';
import { LAST, dueOf } from './run.js';
import { icon, tint } from './icons.js';
import { rp, dist } from './phone.js';

const $ = id => document.getElementById(id), put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }, two = n => String(Math.floor(n)).padStart(2, '0'), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; };
export const ribu = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace('.', ',') + 'jt' : (Math.round(n / 500) / 2).toString().replace('.', ',') + 'rb';
// a picture of the bike, from one sheet (assets/potret.webp, tools/film/potret.js)
export const foto = id => { const i = h('i', 'foto'); i.style.setProperty('--i', Math.max(0, Object.keys(BIKES).indexOf(id))); return i; };
const ke = n => `ke-${n}`, menit = s => s > 100 ? `${Math.round(s / 60)} menit` : `${Math.max(0, Math.round(s))} detik`;

export class RunUI {
  // o: store, sound, buzz, say, done(what): the page goes on with 'jalan' | 'lagi' | 'menu' | 'papan'
  constructor(o) { Object.assign(this, o); this.run = null; this.fresh = []; this.key = ''; }

  // ---- on the road
  hud(run, orders) {
    const s = run.s, due = run.due, m = s.d.money, busy = orders.state === 'antar', T = $('cT'), P = $('cicil'), t = Math.max(0, Math.ceil(s.left)), key = `${t}|${m}|${due}|${Math.round(s.hp)}|${s.ny}|${busy}|${s.left < 0}|${s.nagih ? this.info : ''}`; if (key === this.key) return; this.key = key; put(T, s.nagih ? 'Telat' : s.left < 0 ? 'Ditunggu' : `${Math.floor(t / 60)}:${two(t % 60)}`); P.classList.toggle('tagih', !!s.nagih); P.classList.toggle('mepet', s.left < 30); P.classList.toggle('cukup', m >= due); $('cB').style.transform = `scaleX(${clamp(m / due, 0, 1).toFixed(3)})`; put($('cM'), s.nagih && this.info ? this.info : m >= due ? 'Cukup buat cicilan' : `${ribu(m)} dari ${ribu(due)}`); const hp = Math.round(s.hp); put($('cH').lastElementChild, String(hp)); $('cH').classList.toggle('low', hp < 35); $('cN').hidden = s.ny < 1; put($('cN').lastElementChild, `+${Math.round(run.brave * 100)}%`);
  }

  // ---- pieces
  card(id, extra, act) { const c = cardOf(id), k = this.run?.s.cards[id] || 0, b = h(act ? 'button' : 'div', `kartu r${c.r}`, h('i', `ic ${tint(c.m)}`, icon(c.m)), h('span', '', h('b', '', c.n, c.r ? h('em', '', RARE[c.r]) : null, k && c.x > 1 ? h('small', '', `punya ${k}`) : null), c.d), extra || null); if (act) b.onclick = act; return b; }
  book(run, stamp) { const u = h('ol', 'buku'), n = run.s.n, big = n >= LAST; for (let i = 0; i < LAST; i++) { const li = h('li', i < n || big ? 'ok' : i === n ? 'now' : '', String(i + 1)); if (stamp && i === Math.min(n, LAST) - 1) li.classList.add('new'); u.append(li); } u.setAttribute('role', 'img'); u.setAttribute('aria-label', `${Math.min(n, LAST)} dari ${LAST} cicilan lunas`); return u; }

  // ---- the table after a payment, and at the very start
  table(run) {
    this.run = run; const p = run.s.phase, B = $('angsur'), body = B.querySelector('.body'), first = p.k === 'awal', n = run.s.n; const C = B.querySelector('.cap>div'); C.replaceChildren(); C.parentNode.classList.toggle('awal', first); $('capS').hidden = first; if (first) C.append(h('strong', '', 'Motor bebek, 12 kali cicilan'), h('span', '', `Yang pertama ${rp(run.due)}, waktunya ${menit(run.s.left)}. Nggak kebayar, motornya ditarik.`)); else C.append(h('strong', '', n > LAST ? `Cicilan ${ke(n)}` : n === LAST ? 'Motornya punya kamu' : `Cicilan ${ke(n)}`), h('span', '', `Dibayar ${rp(p.paid)}${p.back ? `, balik ${rp(p.back)}` : ''}. Sisa dompet ${rp(run.d.money)}`), this.book(run, p.fresh)); if (p.fresh) { const S = $('capS'); S.classList.remove('hit'); void S.offsetWidth; S.classList.add('hit'); } p.fresh = 0;
    const rich = !p.bikes && !p.take && run.d.money >= run.due, go = () => { const b = h('button', 'go', rich ? `Bayar sekalian cicilan ${ke(n + 1)}` : 'Jalan lagi'); if (rich) b.classList.add('sempit'); b.onclick = () => { if (!run.go()) return; if (rich) run.settle(); else this.done('jalan'); }; return b; }, kids = [];
    if (p.bikes) { const now = BIKES[run.s.bike]; kids.push(h('h3', '', 'Tukar tambah motor')); for (const id of p.bikes) { const q = BIKES[id], b = h('button', 'kartu motor', foto(id), h('span', '', h('b', '', q.n), q.d)); b.onclick = () => { run.swap(id); this.sound.cash?.(5); this.buzz(30); this.table(run); }; kids.push(b); } const k = h('button', 'plain', `Tetap pakai ${now.n}`); k.onclick = () => { run.swap(null); this.table(run); }; kids.push(k); }
    else if (p.take) { kids.push(h('h3', '', first ? p.take > 1 ? 'Pilih dua buat modal awal' : p.got ? 'Satu lagi' : 'Pilih satu buat modal awal' : 'Pilih satu, gratis')); for (const id of p.picks) kids.push(this.card(id, null, () => { if (!run.pick(id)) return; this.sound.found?.(); this.buzz(20); if (first && !run.s.phase.take) { if (run.go()) this.done('jalan'); return; } this.table(run); })); }
    else {
      const left = run.due - run.d.money; kids.push(h('h3', '', 'Bengkel Mang Udin'), h('p', 'ket', left > 0 ? `Cicilan ${ke(n + 1)} ${rp(run.due)}, ${menit(run.s.left)} lagi. Masih kurang ${rp(left)}.` : `Cicilan ${ke(n + 1)} ${rp(run.due)} sudah ada di dompet.`));
      (p.shop || []).forEach((q, i) => { const c = run.price(q.id), t = h('button', 'beli', q.sold ? 'Terpasang' : ribu(c)); t.disabled = !!q.sold || run.d.money < c; t.onclick = () => { if (run.buy(i)) { this.sound.cash?.(4); this.buzz(20); this.table(run); } }; kids.push(this.card(q.id, t)); });
      const m = h('button', 'beli', ribu(run.heal)); m.disabled = run.d.money < run.heal || run.s.hp >= run.S.hp; m.onclick = () => { if (run.patch()) { this.sound.pop?.(); this.table(run); } }; kids.push(h('div', 'kartu', h('i', 'ic m', icon('obat')), h('span', '', h('b', '', 'Obat merah'), `Badan +35. Sekarang ${Math.round(run.s.hp)} dari ${run.S.hp}`), m)); const r = h('button', 'plain', `Lihat barang lain, ${ribu(run.again)}`); r.disabled = run.d.money < run.again; r.onclick = () => { if (run.reroll()) { this.sound.pop?.(); this.table(run); } }; kids.push(r, go());
    }
    body.replaceChildren(...kids); body.scrollTop = 0; B.hidden = false; const f = body.querySelector('button:not(:disabled)'); if (matchMedia('(pointer:fine)').matches) f?.focus({ preventScroll: true });
  }

  // ---- the last page
  // kaki: he stands there without a bike and may simply walk on
  over(run, rank, kaki) {
    this.run = run; const s = run.s, K = run.K, w = s.done.why, B = $('over'), n = s.n, best = this.store.get('rekor', null), rec = !best || n > best.n || n === best.n && s.d.today > best.om; if (rec && n) this.store.set('rekor', { n, om: s.d.today }); B.className = `post ${w}`;
    const C = B.querySelector('.cap>div'); C.replaceChildren(h('strong', '', w === 'leasing' ? 'Motor ditarik leasing' : w === 'rs' ? kaki ? 'Badan habis, motor ditarik' : 'Masuk rumah sakit' : n >= LAST ? 'BPKB di tangan' : 'Kreditnya diserahkan'), h('span', '', w === 'leasing' ? `Cicilan ${ke(n + 1)} kurang ${rp(run.due - run.d.money)}` : w === 'rs' ? `Jatuh ${s.jatuh} kali, badannya nyerah` : n >= LAST ? 'Motornya lunas. Selamat!' : 'Motornya kamu balikin sendiri'), this.book(run));
    const dl = h('dl', 'rapor'), row = (a, b, c) => dl.append(h('dt', '', a), h('dd', c || '', b)); row('Cicilan lunas', rec && n ? `${n}, rekor baru` : best ? `${n}, rekor ${best.n}` : String(n), rec && n ? 'gold' : ''); row('Uang masuk', rp(s.d.today)); row('Trip', s.d.trips ? `${s.d.trips}, bintang ${(s.d.stars / s.d.trips).toFixed(1).replace('.', ',')}` : 'belum ada'); row('Lama narik', `${Math.max(1, Math.round(s.t / 60))} menit, ${s.km.toFixed(1).replace('.', ',')} km`); row('Nyelip', `${s.selip} kali`); if (rank) row('Papan hari ini', `nomor ${rank}`, rank < 4 ? 'gold' : '');
    const ids = Object.keys(s.cards), deck = h('p', 'dek', ...ids.map(id => { const c = cardOf(id), i = h('i', `ic ${tint(c.m)} r${c.r}`, icon(c.m)); i.title = c.n; return i; })), a = h('button', 'go', kaki ? 'Lanjut jalan kaki' : 'Kredit lagi'), b = h('button', 'plain', 'Papan ojol'), m = h('button', 'plain', 'Ke menu'); a.onclick = () => this.done(kaki ? 'kaki' : 'lagi'); b.onclick = () => this.done('papan'); m.onclick = () => this.done('menu');
    const neu = this.fresh.splice(0), un = neu.length ? h('div', 'baru', h('h3', '', 'Kebuka'), ...neu.map(q => h('p', '', h('b', '', q.n), ` ${q.d}`))) : null; B.querySelector('.body').replaceChildren(dl, ...(ids.length ? [deck] : []), ...(un ? [un] : []), a, h('div', 'pair', b, m)); B.hidden = false; void K;
  }

  // ---- who you were, and everything there is to find
  garage(karier, job, pickJob) {
    const B = $('garasi'), body = B.querySelector('.body'), prog = q => { const [k, n] = q.lock, v = Math.min(n, karier[k] || 0); return `${q.lock[2]}. Sudah ${v}`; }, L = [h('h3', '', 'Dulunya kamu')], J = h('div', 'kerja'); J.setAttribute('role', 'radiogroup'); J.setAttribute('aria-label', 'Dulunya kamu');
    for (const [id, q] of Object.entries(JOBS)) { const ok = open(q, karier), b = h('button', `kartu${ok ? '' : ' kunci'}`, h('i', `ic ${ok ? 'h' : 'x'}`, icon(ok ? 'orang' : 'gembok')), h('span', '', h('b', '', q.n), ok ? q.d : prog(q))); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === job); b.disabled = !ok; b.onclick = () => { pickJob(id); this.garage(karier, id, pickJob); }; J.append(b); } L.push(J, h('h3', '', 'Motor'), h('div', 'rak', ...Object.entries(BIKES).map(([id, q]) => { const ok = q.st <= (karier.cicilan || 0), e = h('div', ok ? '' : 'belum', foto(id), h('b', '', q.n), h('span', '', q.st ? `Sesudah cicilan ke-${q.st}` : 'Motor pertama')); return e; })));
    const got = CARDS.filter(c => karier.seen.includes(c.id)).length; L.push(h('h3', '', `Kartu, ${got} dari ${CARDS.length} pernah dipakai`)); for (const c of [...CARDS].sort((a, b) => (karier.seen.includes(b.id) - karier.seen.includes(a.id)) || a.r - b.r)) { const ok = open(c, karier), s = karier.seen.includes(c.id); L.push(h('div', `kartu kecil r${c.r}${ok ? s ? '' : ' belum' : ' kunci'}`, h('i', `ic ${ok ? tint(c.m) : 'x'}`, icon(ok ? c.m : 'gembok')), h('span', '', h('b', '', ok ? c.n : 'Terkunci'), ok ? c.d : prog(c)))); }
    body.replaceChildren(...L); B.hidden = false;
  }

  // rows: { n: name, c: instalments, o: money, me, live }
  board(tabs, now, pick) { const B = $('papan'), T = B.querySelector('.pick'), L = $('daftar'); T.replaceChildren(...tabs.map(([id, n]) => { const b = h('button', '', n); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === now); b.onclick = () => pick(id); return b; })); B.hidden = false; return rows => L.replaceChildren(...(rows.length ? rows.map((r, i) => h('li', r.me ? 'aku' : '', h('b', '', String(r.i ?? i + 1)), h('span', '', r.n, r.live ? h('em', '', 'lagi narik') : null), h('span', 'c', `${r.c} cicilan`), h('span', 'o', ribu(r.o)))) : [h('li', 'kosong', 'Belum ada yang nyetor. Jadi yang pertama.')])); }
}
void dist; void dueOf;
