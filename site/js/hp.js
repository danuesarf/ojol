// The phone in the rider's hand. Taken off its clamp with a tap: the ojol app with whoever ordered, a map that folds away, and the switch that
// stops new orders. It covers the left of the dashboard, never the road, and the ride goes on underneath it, one hand on the bars.
import { U } from './gfx.js';
import { MapView } from './mapview.js';
import { rp, dist } from './phone.js';

const $ = id => document.getElementById(id), put = (e, t) => { if (e && e.textContent !== t) e.textContent = t; }, two = n => String(Math.floor(n)).padStart(2, '0'), koma = n => n.toFixed(1).replace('.', ','), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return e; }, stars = n => { const p = h('p', 'stars'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', `Bintang ${n} dari 5`); for (let i = 1; i < 6; i++) p.append(h('i', i <= n ? 'on' : '')); return p; };
const TYPE = { orang: 'Antar orang', makanan: 'Antar makanan', paket: 'Kirim barang' }, MOOD = [[80, 'senyum terus'], [60, 'santai'], [40, 'mulai deg-degan'], [20, 'pegangan kencang'], [-1, 'kapok']];

export class Hp {
  // o: game, orders, marks, land (picture), say, sound, buzz, store, act: { free(landmark), cancel(), sw(on) }
  constructor(o) {
    Object.assign(this, o); this.up = false; this.big = this.store.get('petaBesar', 1) ? true : false; this.key = ''; this.lines = []; this.t = 9; this.mt = 9; this.box = $('phone'); this.isi = $('isi'); this.map = new MapView($('mapC'), this.game.city, this.land); this.map.wake = () => this.size(true); this.map.moved = () => { $('mapM').hidden = this.map.follow; };
    $('hpX').onclick = $('nH').onclick = () => this.down(); $('nB').onclick = () => this.big ? this.size(false) : this.down(); $('nR').onclick = () => this.size(!this.big); $('mapT').onclick = () => this.size(!this.big); $('mapM').onclick = () => { this.map.follow = true; this.map.moved(); this.map.draw(); }; $('ring').onclick = () => this.size(false); $('onoff').onclick = () => { const on = !this.orders.on; this.orders.sw(on); this.act.sw(on); this.key = ''; this.paint(9); };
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
    const s = $('mapS'); if (!e || this.map.mini) { s.hidden = true; return; } s.hidden = false; put(s.querySelector('b'), e.n); const R = this.game.rider, busy = !!this.orders.goal(), b = s.lastElementChild; put(s.querySelector('span'), e.got ? 'Sudah dikoleksi' : `${dist(Math.hypot(e.x - R.x, e.z - R.z))} dari kamu`); b.hidden = e.got; b.disabled = busy; put(b, busy ? 'Lagi ada order' : 'Arahkan'); b.onclick = () => { s.hidden = true; this.act.free(e); };
  }
  chat(who, t) { this.lines.push([who, t]); if (this.lines.length > 3) this.lines.shift(); this.key = this.up ? '' : this.key; if (this.up) this.t = 9; }
  // called every frame while the phone is up
  paint(dt) {
    if (!this.up) return; if ((this.mt += dt) > (this.map.mini ? .22 : .12)) { this.mt = 0; const w = this.map.w; this.map.size(); if (!w && this.map.w) this.map.reset(); this.map.draw(); } if ((this.t += dt) < .14) return; this.t = 0;
    const q = this.orders, o = q.o, st = q.state, G = this.game, jam = two(G.hour) + '.' + two(G.hour % 1 * 60); put($('jam'), jam); { const n = Math.round((1 - .64 * U.uNight.value) * 20) / 20; if (n !== this.dim) this.box.style.setProperty('--dim', this.dim = n); } const S = $('onoff'); if (S.getAttribute('aria-checked') !== String(q.on)) S.setAttribute('aria-checked', q.on); this.box.classList.toggle('mati', !q.on && !o); this.box.classList.toggle('order', st === 'tawar' && !this.big); this.box.classList.toggle('nota', st === 'selesai' && !!o && !this.big);
    const key = [st, this.box.clientHeight, o?.who, q.on, this.lines.length, this.lines.at(-1)?.[1]].join('|'); if (key !== this.key) { this.key = key; this.isi.replaceChildren(st === 'tawar' ? this.offer(o) : st === 'jemput' || st === 'antar' ? this.trip(o, st) : st === 'selesai' && o ? this.bill(o) : this.idle(q)); this.isi.scrollTop = 0; }
    const L = $('ring'), txt = !this.big ? '' : st === 'tawar' ? `Order masuk ${rp(o.fare)}` : st === 'jemput' || st === 'antar' ? `${st === 'antar' ? 'Antar' : o.type === 'orang' ? 'Jemput' : 'Ambil'} ${o.type === 'orang' || st === 'antar' ? o.who : 'pesanan'}, ${dist(q.left || 0)}` : st === 'selesai' && o ? `${o.who} kasih bintang ${o.star}` : ''; L.hidden = !txt; put(L.firstElementChild, txt); L.classList.toggle('call', st === 'tawar'); this.live(q, o, st);
  }
  // the numbers that keep moving
  live(q, o, st) {
    const f = this.f; if (!f) return; if (st === 'tawar') f.bar.style.transform = `scaleX(${clamp(q.t / q.wait0, 0, 1)})`;
    else if (st === 'jemput' || st === 'antar') { put(f.left, q.box ? q.box === 'pas' ? 'Sampai, tunggu' : 'Minggir ke kiri' : q.left < 9000 ? `${dist(q.left || 0)} lagi` : ''); if (st === 'antar') { const s = Math.round(o.limit - (o.time || 0)); put(f.time, s >= 0 ? `Sisa ${Math.floor(s / 60)}.${two(s % 60)}` : `Telat ${Math.floor(-s / 60)}.${two(-s % 60)}`); f.time.classList.toggle('late', s < 0); if (f.mood) put(f.mood, MOOD.find(m => o.mood >= m[0])[1]); } }
    else if (f.bar) f.bar.style.transform = `scaleX(${clamp(q.d.today / q.target, 0, 1)})`;
  }
  route(o, st) { const li = (p, t) => h('li', '', h('b', '', p), h('span', '', t)); return h('ul', st === 'antar' ? 'rute to' : 'rute', st === 'antar' ? null : li(o.from.n, dist(o.near)), li(o.to.n, st === 'antar' ? '' : dist(o.m))); }
  offer(o) {
    const no = h('button', 'no', 'Lewat'), yes = h('button', 'yes', 'Ambil'), bar = h('i'); no.type = yes.type = 'button'; no.onclick = () => this.orders.skip(); yes.onclick = () => { this.orders.accept(this.game.rider); this.key = ''; this.paint(9); }; this.f = { bar };
    return h('div', 'pg tawar', h('p', 'row', h('b', '', TYPE[o.type]), h('span', '', o.who)), h('p', 'fare', rp(o.fare)), this.route(o), h('p', 'ket', o.type === 'orang' ? '1 penumpang' : o.item), h('div', 'clock', bar), h('div', 'two', no, yes));
  }
  trip(o, st) {
    const f = this.f = { left: h('b', 'left'), time: st === 'antar' ? h('span', 'time') : null, mood: st === 'antar' && o.type === 'orang' ? h('span') : null }, x = h('button', 'plain', 'Batalkan order'); x.type = 'button'; x.onclick = () => { if (x.dataset.y) { this.act.cancel(); return; } x.dataset.y = 1; put(x, 'Yakin? Ketuk sekali lagi'); setTimeout(() => { delete x.dataset.y; put(x, 'Batalkan order'); }, 2600); };
    return h('div', 'pg trip', h('p', 'row head', h('b', '', st === 'antar' ? `Antar ${o.type === 'orang' ? o.who : 'pesanan'}` : `${o.type === 'orang' ? 'Jemput' : 'Ambil pesanan'} ${o.type === 'orang' ? o.who : ''}`.trim()), f.left), this.route(o, st), h('p', 'row', h('span', '', o.type === 'orang' ? '1 penumpang' : o.item), h('b', '', rp(o.fare))), f.time && h('p', 'row', f.time, f.mood && h('span', 'mood', f.mood)), this.lines.length ? h('div', 'chat', ...this.lines.slice(-2).map(([w, t]) => h('p', '', t))) : null, this.orders.on ? null : h('p', 'ket', 'Habis ini nggak ada order baru.'), x);
  }
  bill(o) { this.f = null; const dl = h('dl'); for (const [a, b] of [['Ongkos', rp(o.fare)], ['Potongan aplikasi', '-' + rp(o.cut).slice(3)], ...(o.tip ? [['Tip', '+' + rp(o.tip).slice(3)]] : []), ['Masuk dompet', rp(o.net)]]) dl.append(h('dt', '', a), h('dd', '', b)); return h('div', 'pg slip', h('h2', '', o.star >= 4 ? 'Sampai tujuan' : o.star === 3 ? 'Sampai, tapi...' : 'Aduh'), stars(o.star), h('blockquote', '', `${o.who}: ${o.quote}`), dl, o.up || o.goalHit ? h('p', 'more', [o.up && `Naik pangkat: ${o.up}`, o.goalHit && 'Target hari ini kelar!'].filter(Boolean).join('. ')) : null); }
  idle(q) {
    const d = q.d, bar = h('i'), n = this.marks.have.size, row = (a, b) => h('p', 'row', h('span', '', a), h('b', '', b)); this.f = { bar };
    return h('div', 'pg idle', q.on ? h('h2', 'cari', 'Cari penumpang') : h('h2', '', 'Order dimatikan'), h('p', 'ket', q.on ? 'HP bunyi kalau ada yang pesan.' : 'Kamu bebas keliling. Nyalakan lagi kapan aja.'), row('Hari ini', `${rp(d.today).slice(3)} dari ${rp(q.target).slice(3)}`), h('div', 'clock', bar), row(d.money < 0 ? 'Utang' : 'Dompet', rp(Math.abs(d.money))), row('Bintang', d.trips ? `${koma(q.rate)} dari ${d.trips} trip` : 'Belum ada trip'), row('Landmark', `${n} dari ${this.marks.list.length}`), this.last ? h('p', 'ket', `Terakhir ${this.last.who}, bintang ${this.last.star}, ${rp(this.last.net)}`) : null);
  }
}
