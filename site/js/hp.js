// The phone in the rider's hand. Taken off its clamp with a tap: the ojol app with whoever ordered, a map that folds away, and the switch that
// stops new orders. It covers the left of the dashboard, never the road, and the ride goes on underneath it, one hand on the bars.
import { U } from './gfx.js';
import { MapView } from './mapview.js';
import { rp, dist } from './phone.js';
import { clock, OPEN } from './clock.js';
import { TAG } from './feed.js';
import { BIKES } from './cards.js';

const $ = id => document.getElementById(id), put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }, two = n => String(Math.floor(n)).padStart(2, '0'), koma = n => n.toFixed(1).replace('.', ','), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; }, stars = n => { const p = h('p', 'stars'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', `Bintang ${n} dari 5`); for (let i = 1; i < 6; i++) p.append(h('i', i <= n ? 'on' : '')); return p; };
const TYPE = { orang: 'Antar orang', makanan: 'Antar makanan', paket: 'Kirim barang' }, MOOD = [[80, 'senyum terus'], [60, 'santai'], [40, 'mulai deg-degan'], [20, 'pegangan kencang'], [-1, 'kapok']];

// the button that winds the tape forward: two arrow heads, the word, and under it what it costs or why not
const cepat = b => { b ??= h('button', 'cepat'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14l9-7ZM12 5v14l9-7Z"/></svg><span><b>Percepat</b><small></small></span>'; return b; };
export class Hp {
  // o: game, orders, marks, land (picture), say, sound, buzz, store, act: { free(landmark), cancel(), sw(on) }
  constructor(o) {
    Object.assign(this, o); this.up = false; this.big = this.store.get('petaBesar', 1) ? true : false; this.key = ''; this.lines = []; this.t = 9; this.mt = 9; this.box = $('phone'); this.isi = $('isi'); this.map = new MapView($('mapC'), this.game.city, this.land, this.landU); this.land = this.landU = null; /* forty megabytes once unpacked, and nobody needs them again */ this.map.wake = () => this.size(true); this.map.moved = () => { $('mapM').hidden = this.map.follow; };
    cepat($('mapS').lastElementChild); $('hpX').onclick = $('nH').onclick = () => this.down(); $('nB').onclick = () => this.big ? this.size(false) : this.down(); $('nR').onclick = () => this.size(!this.big); $('mapT').onclick = () => this.size(!this.big); $('mapM').onclick = () => { this.map.follow = true; this.map.moved(); this.map.draw(); }; $('ring').onclick = () => this.size(false); $('onoff').onclick = () => { const on = !this.orders.on; this.orders.sw(on); this.act.sw(on); this.key = ''; this.paint(9); };
    this.pic = new Image(); this.pic.src = new URL('../assets/hand.webp', import.meta.url).href; // the hand, fetched before it is needed
    this.box.addEventListener('transitionend', e => { if (e.target === this.box && !this.up) this.box.hidden = true; });
  }
  // off the clamp and into the hand: it grows out of the spot where it sat, turning upright on the way
  lift(view) {
    if (this.up) { if (view) this.size(view === 'peta'); return; } this.up = true; const B = this.box, r = this.game.phoneRect?.(); document.body.classList.add('hp'); B.hidden = false; for (const p of $('toast').querySelectorAll('.big')) p.remove(); this.pose(r); void B.offsetWidth; B.classList.add('on'); B.style.transform = ''; this.hands(); this.sound.pop?.();
    const wait = this.orders.state === 'tawar'; this.size(view ? view === 'peta' : wait ? false : this.big, true); this.key = ''; this.map.open(this.game, this.orders, this.marks, e => this.pick(e)); this.paint(9); this.store.set('phone', 1);
  }
  down(now) { if (!this.up) return; this.up = false; const B = this.box; document.body.classList.remove('hp'); B.classList.remove('on'); this.map.close(); this.hands(); if (now) { B.hidden = true; return; } this.pose(this.game.phoneRect?.()); clearTimeout(this.ht); this.ht = setTimeout(() => { if (!this.up) B.hidden = true; }, 420); }
  toggle(view) { this.up ? this.down() : this.lift(view); }
  pose(r) { const B = this.box, w = B.offsetWidth, k = B.offsetHeight; if (!r || !w) return; const x = B.offsetLeft + w / 2, y = B.offsetTop + k / 2; B.style.transform = `translate(${(r.x + r.w / 2 - x).toFixed(1)}px,${(r.y + r.h / 2 - y).toFixed(1)}px) rotate(${(r.a - Math.PI / 2).toFixed(3)}rad) scale(${(r.w / k).toFixed(3)})`; }
  hands() { const c = this.game.ck; c.phoneG.visible = c.handL.visible = !this.up; this.game.rider.one = this.up ? 1 : 0; }
  // the map: over the whole screen of the phone, or folded to a strip above the app
  size(big, quiet) { this.big = big; if (!quiet) this.store.set('petaBesar', big ? 1 : 0); this.box.classList.toggle('peta', big); if (big) this.box.classList.remove('order', 'nota'); this.map.mini = !big; if (this.map.mini) { this.map.follow = true; this.map.sel = null; $('mapS').hidden = true; } $('mapM').hidden = true; put($('mapT').lastElementChild, big ? 'Kecilkan' : 'Besarkan'); if (this.up) { this.map.size(); this.map.reset(); this.map.draw(); this.key = ''; this.paint(9); } }
  pick(e) {
    const s = $('mapS'); if (!e || this.map.mini) { s.hidden = true; return; } s.hidden = false; put(s.querySelector('b'), e.n); const R = this.game.rider, G = this.orders.goal(), [, b, c] = s.children, m = dist(e.tuju ? this.orders.left || 0 : Math.hypot(e.x - R.x, e.z - R.z)); put(s.querySelector('span'), e.tuju ? `${m} lagi lewat jalan` : e.got ? `Sudah dikoleksi, ${m}` : `${m} dari kamu`); b.hidden = !!e.tuju; b.disabled = !!G; put(b, G ? 'Lagi ada order' : 'Arahkan'); b.onclick = () => { s.hidden = true; this.act.free(e); };
    c.hidden = !e.tuju && !!G; if (!c.hidden) this.harga(c, e.tuju ? null : e); c.onclick = () => { s.hidden = true; this.act.cepat(e.tuju ? null : e); };
  }
  // what it says on that button: free of charge when nothing is owed
  harga(b, e) { const p = this.act.plan(e), c = p.q?.cost, t = b.querySelector('small'); b.disabled = !!p.why; put(t, p.why || (c ? `waktu -${Math.floor(c / 60)}.${two(c % 60)}` : '')); t.hidden = !t.textContent; }
  chat(who, t) { this.lines.push([who, t]); if (this.lines.length > 3) this.lines.shift(); this.key = this.up ? '' : this.key; if (this.up) this.t = 9; }
  // called every frame while the phone is up
  paint(dt) {
    if (!this.up) return; if ((this.mt += dt) > (this.map.mini ? .22 : .12)) { this.mt = 0; const w = this.map.w; this.map.size(); if (!w && this.map.w) this.map.reset(); this.map.draw(); } if ((this.t += dt) < .14) return; this.t = 0;
    const q = this.orders, o = q.o, st = q.state, G = this.game, jam = two(G.hour) + '.' + two(G.hour % 1 * 60); put($('jam'), jam); { const n = Math.round((1 - .64 * U.uNight.value) * 20) / 20; if (n !== this.dim) this.box.style.setProperty('--dim', this.dim = n); } const S = $('onoff'); if (S.getAttribute('aria-checked') !== String(q.on)) S.setAttribute('aria-checked', q.on); this.box.classList.toggle('mati', !q.on && !o); this.box.classList.toggle('order', st === 'tawar' && !this.big); this.box.classList.toggle('nota', st === 'selesai' && !!o && !this.big);
    const key = [st, this.box.clientHeight, st === 'tawar' ? q.list.map(l => l.id).join() + (q.asking ? 'x' : '') : o?.who, q.on, q.free?.n, this.lines.length, this.lines.at(-1)?.[1]].join('|'); if (key !== this.key) { this.key = key; this.isi.replaceChildren(st === 'tawar' ? this.offer(q) : st === 'jemput' || st === 'antar' ? this.trip(o, st) : st === 'selesai' && o ? this.bill(o) : this.idle(q)); this.isi.scrollTop = 0; }
    const L = $('ring'), txt = !this.big ? '' : st === 'tawar' ? q.list.length > 1 ? `${q.list.length} order masuk` : `Order masuk ${rp(o.fare)}` : st === 'jemput' || st === 'antar' ? `${st === 'antar' ? 'Antar' : o.type === 'orang' ? 'Jemput' : 'Ambil'} ${o.type === 'orang' || st === 'antar' ? o.who : 'pesanan'}, ${dist(q.left || 0)}` : st === 'selesai' && o ? `${o.who} kasih bintang ${o.star}` : ''; L.hidden = !txt; put(L.firstElementChild, txt); L.classList.toggle('call', st === 'tawar'); this.live(q, o, st);
  }
  // the numbers that keep moving
  live(q, o, st) {
    const f = this.f; if (this.map.sel && !this.map.mini && (this.pt = (this.pt || 0) + 1) > 6) { this.pt = 0; this.pick(this.map.sel); } if (!f) return; if (f.cepat && (this.ct = (this.ct || 0) + 1) > 6) { this.ct = 0; this.harga(f.cepat, null); } if (st === 'tawar') { const now = clock.now(); for (const [l, bar] of f.bars || []) bar.style.transform = `scaleX(${clamp((OPEN - now + l.t0) / OPEN, 0, 1).toFixed(3)})`; }
    else if (st === 'jemput' || st === 'antar') { put(f.left, q.antar?.tuju() ? 'Jalan kaki' : q.box ? q.box === 'pas' ? 'Sampai, tunggu' : q.box === 'turun' ? 'Sampai, turun' : 'Minggir ke kiri' : q.left < 9000 ? `${dist(q.left || 0)} lagi` : ''); if (st === 'antar') { const s = Math.round(o.limit - (o.time || 0)); put(f.time, s >= 0 ? `Sisa ${Math.floor(s / 60)}.${two(s % 60)}` : `Telat ${Math.floor(-s / 60)}.${two(-s % 60)}`); f.time.classList.toggle('late', s < 0); if (f.mood) put(f.mood, MOOD.find(m => o.mood >= m[0])[1]); } }
    else if (f.bar) { const r = q.run; f.bar.style.transform = `scaleX(${clamp(r ? r.d.money / r.due : q.d.today / q.target, 0, 1)})`; if (r) { put(f.sisa, r.s.left > 0 ? `${Math.floor(r.s.left / 60)}.${two(r.s.left % 60)}` : 'habis'); put(f.uang, `${rp(r.d.money).slice(3)} dari ${rp(r.due).slice(3)}`); } if (f.dekat) this.near(f.dekat); if (f.jauh && q.free) put(f.jauh, dist(q.g.left(this.game.rider))); }
  }
  route(o, st) { const li = (p, t) => h('li', '', h('b', '', p.n, p.of || p.a ? h('i', '', p.of ? p.t : p.a) : null), h('span', '', t)); return h('ul', st === 'antar' ? 'rute to' : 'rute', st === 'antar' ? null : li(o.from, dist(o.near)), li(o.to, st === 'antar' ? '' : dist(o.m))); }
  // up to four at once: what it pays, who it is, how far there and how far with it. A touch takes it, if nobody was quicker
  offer(q) {
    const bars = [], R = this.game.rider, one = o => { const bar = h('i'), t = TAG[o.tag], b = h('button', `tw ${o.tag || ''}`, h('b', '', rp(o.fare)), t ? h('em', '', t.n) : o.ev ? h('em', '', 'Lagi ramai') : null, h('span', '', o.type === 'orang' ? o.who : o.type === 'makanan' ? o.from.n : o.item), h('span', '', `${dist(o.near)} ${o.type === 'orang' ? 'jemput' : 'ambil'}, ${dist(o.m)} antar${o.ktp && !q.S.satpam ? ', KTP' : ''}${o.karcis && !q.S.depan ? ', parkir' : ''}${q.antar?.siap && (o.j0 && !q.S.depan || o.j1) ? ', jalan kaki' : ''}`), h('div', 'clock', bar)); b.type = 'button'; b.disabled = !!q.asking; b.onclick = () => { q.accept(R, o); this.key = ''; this.paint(9); }; bars.push([o, bar]); return b; };
    const L = q.list.map(one), no = h('button', 'no', L.length > 1 ? 'Lewat semua' : 'Lewat'); no.type = 'button'; no.onclick = () => q.skip(); this.f = { bars }; return h('div', 'pg tawar', ...L, no);
  }
  // what to expect at the gate
  gerbang(p) { const S = this.orders.S, q = this.orders, kk = q.antar?.perlu(q.o, q.state === 'antar' ? 1 : 0); return kk && !p.gate ? h('p', 'ket', q.state === 'antar' ? `Turun dari motor, ${q.o.who} nunggu di dalam.` : 'Turun dari motor, ambil di depan pintunya.') : p.gate === 'ktp' ? h('p', 'ket', S.satpam ? 'Satpamnya sudah kenal kamu, langsung masuk.' : 'Masuk cluster: berhenti di palang, tukar KTP.') : p.gate === 'karcis' ? h('p', 'ket', 'Parkir pakai karcis, bayar Rp2.000 pas keluar.') : p.mal && !p.of ? h('p', 'ket', 'Tunggu di titik jemput ojol, jangan di lobi.') : null; }
  trip(o, st) {
    const f = this.f = { left: h('b', 'left'), time: st === 'antar' ? h('span', 'time') : null, mood: st === 'antar' && o.type === 'orang' ? h('span') : null }, x = h('button', 'plain', 'Batalkan'); x.type = 'button'; x.onclick = () => { if (x.dataset.y) { this.act.cancel(); return; } x.dataset.y = 1; put(x, 'Yakin? Ketuk lagi'); setTimeout(() => { delete x.dataset.y; put(x, 'Batalkan'); }, 2600); }; const c = f.cepat = cepat(); this.harga(c, null); c.onclick = () => this.act.cepat(null);
    return h('div', 'pg trip', h('p', 'row head', h('b', '', st === 'antar' ? `Antar ${o.type === 'orang' ? o.who : 'pesanan'}` : `${o.type === 'orang' ? 'Jemput' : 'Ambil pesanan'} ${o.type === 'orang' ? o.who : ''}`.trim()), f.left), this.route(o, st), h('p', 'row', h('span', '', o.type === 'orang' ? '1 penumpang' : o.item), h('b', '', rp(o.fare))), TAG[o.tag] ? h('p', 'ket', `${TAG[o.tag].n}: ${TAG[o.tag].d.toLowerCase()}`) : null, this.gerbang(st === 'antar' ? o.to : o.from), f.time && h('p', 'row', f.time, f.mood && h('span', 'mood', f.mood)), this.lines.length ? h('div', 'chat', ...this.lines.slice(-2).map(([w, t]) => h('p', '', t))) : null, this.orders.on ? null : h('p', 'ket', 'Habis ini nggak ada order baru.'), h('div', 'bawah', x, c));
  }
  bill(o) { this.f = null; const dl = h('dl'); for (const [a, b] of [['Ongkos', rp(o.fare)], ...(o.plus || []).map(([n, k]) => [n, `+${Math.round(k * 100)}%`]), ...(o.cut ? [['Potongan aplikasi', '-' + rp(o.cut).slice(3)]] : []), ...(o.tip ? [['Tip', '+' + rp(o.tip).slice(3)]] : []), ['Masuk dompet', rp(o.net)]]) dl.append(h('dt', '', a), h('dd', '', b)); return h('div', 'pg slip', h('h2', '', o.star >= 4 ? 'Sampai tujuan' : o.star === 3 ? 'Sampai, tapi...' : 'Aduh'), stars(o.star), h('blockquote', '', `${o.who}: ${o.quote}`), dl, o.up || o.goalHit ? h('p', 'more', [o.up && `Naik pangkat: ${o.up}`, o.goalHit && 'Target hari ini kelar!'].filter(Boolean).join('. ')) : null); }
  // the loan, when there is one: what is owed, how long there is, and who else is out there
  loan(q) {
    const r = q.run, s = r.s, bar = h('i'), row = (a, b) => { const e = h('b', '', b); return [h('p', 'row', h('span', '', a), e), e]; }, [u, uang] = row(`Cicilan ke-${s.n + 1}`, ''), [w, sisa] = row('Sisa waktu', ''), n = h('ul', 'mitra'); this.f = { bar, uang, sisa, dekat: n };
    return h('div', 'pg idle', this.tuju(q), q.on ? h('h2', 'cari', 'Cari order') : h('h2', '', 'Order dimatikan'), u, h('div', 'clock', bar), w, row('Motor', BIKES[s.bike].n)[0], row('Badan', `${Math.round(s.hp)} dari ${r.S.hp}`)[0], row('Bintang', q.d.trips ? `${koma(q.rate)} dari ${q.d.trips} trip` : 'Belum ada trip')[0], h('p', 'ket', 'Ojol di sekitar'), n);
  }
  // on his way to a spot of his own choosing
  tuju(q) { const F = q.free, f = this.f; if (!F) return null; const x = h('button', 'plain', 'Batal'), c = f.cepat = cepat(); x.type = 'button'; x.onclick = () => { this.act.bebas(); this.key = ''; this.paint(9); }; this.harga(c, null); c.onclick = () => this.act.cepat(null); f.jauh = h('b', 'left', dist(q.g.left(this.game.rider))); return h('div', 'tuju', h('p', 'row head', h('b', '', `Ke ${F.n}`), f.jauh), h('div', 'bawah', x, c)); }
  near(u) { const L = (this.peers?.() || []).slice(0, 4), key = L.map(p => p.n + Math.round(p.d / 30)).join(); if (u.key === key) return; u.key = key; u.replaceChildren(...(L.length ? L.map(p => h('li', '', p.n, h('span', '', dist(p.d)))) : [h('li', '', h('span', '', 'Lagi nggak ada yang dekat'))])); }
  idle(q) {
    if (q.run) return this.loan(q);
    const d = q.d, bar = h('i'), n = this.marks.have.size, row = (a, b) => h('p', 'row', h('span', '', a), h('b', '', b)); this.f = { bar };
    return h('div', 'pg idle', this.tuju(q), q.on ? h('h2', 'cari', 'Cari penumpang') : h('h2', '', 'Order dimatikan'), h('p', 'ket', q.on ? 'HP bunyi kalau ada yang pesan.' : 'Kamu bebas keliling. Nyalakan lagi kapan aja.'), row('Hari ini', `${rp(d.today).slice(3)} dari ${rp(q.target).slice(3)}`), h('div', 'clock', bar), row(d.money < 0 ? 'Utang' : 'Dompet', rp(Math.abs(d.money))), row('Bintang', d.trips ? `${koma(q.rate)} dari ${d.trips} trip` : 'Belum ada trip'), row('Landmark', `${n} dari ${this.marks.list.length}`), this.last ? h('p', 'ket', `Terakhir ${this.last.who}, bintang ${this.last.star}, ${rp(this.last.net)}`) : null);
  }
}
