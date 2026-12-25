// The instalment is late, so they come: first on motorbikes from behind, then on foot, beside his own. He can give them something, hand the bike over, ask for their papers, or hit them (laga.js).
// He never starts over from nothing: what goes is the bike and everything he had learned. He himself walks on, and may order another one (main.js).
import { clamp, damp, lerp, smooth } from './gfx.js';
import { wrap } from './net.js';
import { OPEN } from './kaki.js';
import { KIND } from './mates.js';
import { OWN } from './own.js';
import { NAMA } from './lagaui.js';
import { rp } from './phone.js';

const _o = {}, _p = {}, acak = (a, b) => a + Math.random() * (b - a), pilih = L => L[Math.floor(Math.random() * L.length)], r500 = x => Math.round(x / 500) * 500, lin = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(x => x ** 2.2);
const HITAM = lin(0x1b1c1f), COKLAT = lin(0x4a1c18), TIM = n => n < 2 ? ['matel1'] : n < 5 ? ['matel1', 'matel2'] : ['matel1', 'matel2', 'matel3'], WAKTU = { menang: 90, uang: 75, surat: 45 };

// ---------------------------------------------------------------- one of their motorbikes, or his own on its way out
class Motor {
  // o: kind, who, cat (paint), x, z, th
  constructor(T, o) {
    this.T = T; const tr = this.tr = T.game.traffic, R = T.game.rider, v = this.v = tr.add(R.line || OPEN, R.line ? R.ls : 0, { kind: o.kind, d: 0, v: 0, look: o.look ?? 9100 }); this.isi = o.who; v.who = o.who; v.ojol = 0; v.A = HITAM; v.H = COKLAT; v.B = lin(o.cat ?? 0x17181b); v.T = lin(0x9a9da1); v.D = [-1, v.D?.[1] ?? -1, -1, -1]; v.ghost = 1; v.fix = 1; v.ext = { n: '', step: (q, dt) => this.step(q, dt) };
    this.st = 'diam'; this.x = o.x ?? 0; this.z = o.z ?? 0; this.th = o.th ?? 0; this.y = 0; this.gap = o.gap ?? 55; this.lat = this.latM = 0; this.vv = o.v ?? 0; this.yaw = 0; this.t = 0; v.x = this.x; v.z = this.z;
  }
  get ada() { return this.tr.list.includes(this.v); }
  buang() { const i = this.tr.list.indexOf(this.v); if (i >= 0) this.tr.list.splice(i, 1); this.st = 'habis'; }
  // stands there without anybody on it
  parkir(x, z, th, y = 0) { this.st = 'diam'; this.x = x; this.z = z; this.th = th; this.y = y; this.v.who = ''; this.v.mute = 1; this.v.ghost = 0; this.v.lean = .13; return this; }
  // away, down the street
  cabut(l, tunda = 0, isi = this.isi) { const o = l.near(this.x, this.z, {}); this.l = l; this.s = clamp(o.s, l.a + 1, l.b - 2); this.d = o.d; this.dy = wrap(this.th - l.at(this.s, _o).th); this.tunda = tunda; this.st = 'cabut'; this.t = 0; this.vv = 0; this.v.who = isi; this.v.mute = 0; this.v.ghost = 1; return this; }
  step(v, dt) {
    const was = v.v, x0 = this.x, z0 = this.z, th0 = this.th; let laju = 0; this.t += dt;
    if (this.st === 'kejar') { const p = this.T.posisi(this.gap, _p), dl = (this.latM - this.lat) * (1 - Math.exp(-dt * 2.6)); this.lat += dl; laju = Math.max(0, this.vv); this.x = p.x + Math.cos(p.th) * this.lat; this.z = p.z + Math.sin(p.th) * this.lat; this.y = p.y; this.th = p.th + this.yaw + clamp(dl / Math.max(.004, laju * dt), -.35, .35); v.lean = damp(v.lean, clamp(wrap(this.th - th0) / Math.max(dt, 1e-3) * laju / 9.8, -.6, .6), 7, dt); }
    else if (this.st === 'cabut' && this.t > this.tunda) { const u = this.t - this.tunda, l = this.l, hw = l.edge.hw; this.vv = laju = Math.min(12.5, this.vv + (2.0 + u * .6) * dt); this.s += laju * dt; this.d = damp(this.d, -hw + (hw > 5 ? 2.4 : 1.7), .8, dt * Math.min(1, laju / 3)); this.dy = damp(this.dy, 0, laju * .55, dt); const o = l.at(Math.min(this.s, l.b), _o); this.x = o.x + Math.cos(o.th) * this.d; this.z = o.z + Math.sin(o.th) * this.d; this.y = 0; this.th = o.th + this.dy; v.lean = damp(v.lean, 0, 5, dt); if (this.s > l.b - 1.5 || v.far > 190) { this.buang(); return; } }
    v.x = this.x; v.z = this.z; v.y = this.y; v.th = this.th; v.v = laju; v.dv = 0; v.yaw = 0; v.g_ = 0; v.spin += laju * dt; v.acc = damp(v.acc, dt > 0 ? clamp((laju - was) / dt, -7, 4) : 0, 6, dt); v.brake = this.st === 'kejar' && laju < was - .02 ? 1 : 0; v.next = null; v.stay = 0; const R = this.T.game.rider, l = this.l || R.line; if (l && !l.arc) { const q = l.near(this.x, this.z, this.q ??= {}); v.line = l; v.s = clamp(q.s, 0, l.len); v.d = q.d; } else { v.line = OPEN; v.s = v.d = 0; } void x0; void z0;
  }
}

// ---------------------------------------------------------------- the visit
export class Tagih {
  // o: game, kaki, orders, sound, shouts, say, buzz, store, run(), ui() -> LagaUI, lega(sec, text), habis(uang), hud()
  constructor(o) { Object.assign(this, o); this.st = ''; this.B = []; this.J = []; this.lolosN = 0; this.info = ''; this.t = 0; this.L = []; }
  get on() { return this.st !== ''; }
  // his hands are off the bars: they have him
  get pegang() { return this.st === 'cegat' || this.st === 'gelap'; }
  get laga() { return this.kaki.laga; }
  // everything the scene needs, long before it is needed
  siapkan() { if (this.sp) return; this.sp = 1; const K = this.kaki; K.load().then(async () => { for (let i = 0; i < 400 && !K.laga; i++) await new Promise(f => setTimeout(f, 250)); await K.laga?.load(); await K.laga?.bekal(); }).catch(() => { }); this.shouts.load2(); }

  // ---- the way he came, so that they can follow it
  catat() { const R = this.game.rider, J = this.J, l = J[J.length - 1]; if (this.kaki.on) return; const d = l ? Math.hypot(R.x - l.x, R.z - l.z) : 0; if (l && d > 25) J.length = 0; if (l && J.length && d < .9) return; J.push({ x: R.x, z: R.z, y: R.y || 0, th: l && J.length ? Math.atan2(R.x - l.x, l.z - R.z) : R.hd, s: l && J.length ? l.s + d : 0 }); if (J.length > 190) J.splice(0, 40); }
  // g: metres behind him, or ahead of him if it is less than nothing
  posisi(g, o) {
    const R = this.game.rider, J = this.J, l = J[J.length - 1], K = this.kaki, X = K.on && K.park ? K.park.x : R.x, Z = K.on && K.park ? K.park.z : R.z, H = K.on && K.park ? K.park.hd : R.hd; if (g <= 0 || !l) { const L = R.line; if (L && !L.arc && !K.on && R.ls - g < L.b - 1 && R.ls - g > L.a) { L.at(R.ls - g, _o); o.x = _o.x + Math.cos(_o.th) * R.d; o.z = _o.z + Math.sin(_o.th) * R.d; o.th = _o.th; o.y = R.y || 0; } else { o.x = X - Math.sin(H) * g; o.z = Z + Math.cos(H) * g; o.th = H; o.y = R.y || 0; } return o; }
    const e = Math.hypot(X - l.x, Z - l.z); if (g < e) { const k = g / e; o.x = lerp(X, l.x, k); o.z = lerp(Z, l.z, k); o.y = l.y; o.th = H; return o; } const s = l.s + e - g; let i = J.length - 2; while (i > 0 && J[i].s > s) i--; const a = J[Math.max(0, i)], b = J[Math.min(J.length - 1, i + 1)], u = a.s < b.s ? (s - a.s) / (b.s - a.s) : 0; o.th = b.s > a.s ? Math.atan2(b.x - a.x, a.z - b.z) : a.th; o.x = a.x + (b.x - a.x) * u; o.z = a.z + (b.z - a.z) * u; o.y = a.y; return o;
  }

  // ---- begins
  mulai() { if (this.on) return; this.siapkan(); this.st = 'sepi'; this.balikT = .6; this.t = 0; this.info = 'Jatuh tempo'; }
  // over and done with. pulang: whoever is on a bike rides off, otherwise it is simply gone
  batal(pulang = 1) { if (!this.on) return; const l = this.game.rider.line; for (const b of this.B) if (pulang && l && !l.arc && b.ada && b.st !== 'cabut') { if (b.st === 'kejar') { b.st = 'diam'; } b.cabut(l, .1); } else if (b.st !== 'cabut') b.buang(); if (this.st === 'gelap') this.game.fadeT = 0; const U = this.ui(); if (U && this.tanya_) { U.tutup(); this.tanya_ = 0; } if (this.laga?.damai || this.laga?.on) this.laga.berhenti(); this.st = ''; this.info = ''; this.lolosN = 0; this.adegan(); }
  datang() {
    const R = this.game.rider, run = this.run(), n = run.s.n; this.J.length > 3 || this.catat(); this.st = 'kejar'; this.t = 0; this.vT = 1.2; this.tT = 2.4; this.dekat = 0; this.siapa = TIM(n + (run.s.matel || 0)); this.B = this.B.filter(b => b.ada && b.st === 'cabut'); const g = 52; this.L = [new Motor(this, { kind: 'maticSport', who: this.siapa.length > 1 ? 'berdua' : 'mas', cat: 0x141518, look: 9101, gap: g, v: Math.max(9, R.v + 5) })]; if (this.siapa.length > 2) this.L.push(new Motor(this, { kind: 'maxi', who: 'mas', cat: 0x26282b, look: 9138, gap: g + 8, v: Math.max(9, R.v + 5) })); for (const b of this.L) { b.st = 'kejar'; this.B.push(b); }
    if (!this.lolosN) { this.say(this.kaki.on ? 'Jatuh tempo! Matel nyari motormu.' : 'Jatuh tempo! Matel ngejar kamu.', 'bad', 3600); if (!this.kaki.on && !this.store.get('matel1', 0)) { this.store.set('matel1', 1); this.nanti(3.9, () => this.st === 'kejar' && this.say('Ngebut biar lolos, atau berhenti dan hadapi.', 'big', 3800)); } this.buzz([80, 60, 80, 60, 200]); this.sound.bahaya?.(); } else this.say('Matel nemu kamu lagi!', 'bad', 3000);
  }
  // what one of them calls out, or he himself (m: nothing)
  kata(id, m, tulis = 1) { const t = this.shouts.kata(id), K = this.kaki; let o = { dua: 1, f: .5, g: 0, seed: .43 }; if (m instanceof Motor) o = { dua: 1, f: m.v.f, g: m.v.g, seed: .43 }; else if (m) { const y = K.ys ?? K.yaw, dx = m.p.x - K.x, dz = m.p.z - K.z; o = { dua: 1, f: dx * Math.sin(y) - dz * Math.cos(y), g: dx * Math.cos(y) + dz * Math.sin(y), seed: .43 }; } this.sound.shout?.(o, id); if (tulis && t) this.say(`${m ? m instanceof Motor ? 'Matel' : NAMA[m.jenis] : 'Kamu'}: ${t}`, 'talk', 1300 + t.length * 42); return t; }
  nanti(t, f) { (this.N ??= []).push({ t, f }); }

  // ---- every picture while he is out there
  // hands off the bars, eyes on them: what is pressed otherwise is not in the picture
  adegan() { const a = this.st === 'gelap' || this.st === 'bicara' || this.st === 'tarik' || this.st === 'laga' && this.laga.damai ? 1 : 0; if (a !== this.ad_) { this.ad_ = a; document.body.classList.toggle('adegan', !!a); } }
  step(dt) {
    this.adegan(); this.catat(); for (const b of this.B) if (b.st === 'habis' || !b.ada) b.mati = 1; this.B = this.B.filter(b => !b.mati); if (!this.on) return; this.t += dt; if (this.N) { for (const q of this.N.splice(0)) if ((q.t -= dt) <= 0) q.f(); else this.N.push(q); } const G = this.game, K = this.kaki; if (G.cepat?.on || G.gerbang?.hand) return;
    switch (this.st) {
      case 'sepi': if ((this.balikT -= dt) <= 0) this.datang(); break;
      case 'kejar': this.kejar(dt); break;
      case 'cegat': this.cegat(dt); break;
      case 'gelap': if (!K.on) G.rider.v = 0; if (G.fade > .97 && this.t > .35) this.susun(); break;
      case 'bicara': K.tahan = 0; break;
      case 'laga': if (this.ajari && !this.laga.damai) { const U = this.ui(), t = this.t, i = t < 4.5 ? 0 : t < 10 ? 1 : t < 15.5 ? 2 : 3; if (U && this.ajarN !== i) { this.ajarN = i; U.ajar(['Ketuk Pukul dan Tendang berkali-kali', 'Tangannya berkilat putih? Ketuk Tangkis', 'Kilat merah? Ketuk Hindar', ''][i]); if (i === 3) this.ajari = 0; } } if ((this.ramai = (this.ramai ?? 4) - dt) < 0) { this.ramai = acak(5, 9); const a = pilih((K.folk?.list || []).filter(q => q.nonton)); if (a) { const y = K.ys ?? K.yaw, dx = a.x - K.x, dz = a.z - K.z; this.sound.shout?.({ dua: 1, f: dx * Math.sin(y) - dz * Math.cos(y), g: dx * Math.cos(y) + dz * Math.sin(y), seed: .4 }, /wanita|hijab|lariW/.test(a.k) ? pilih(['o1', 'o3']) : 'o2'); } } break; // whoever stands around
      case 'usai': if (!this.laga?.on && this.t > .6 || this.t > 24) { for (const b of this.L) if (b.ada && b.st === 'diam') b.cabut(this.q.l, .2 + acak(0, .6)); if (this.laga?.on && K.on) this.laga.berhenti(); this.st = ''; this.info = ''; } break;
      case 'tarik': this.tarikan(dt); break;
    }
  }
  kejar(dt) {
    const G = this.game, R = G.rider, K = this.kaki, run = this.run(), b = this.L[0], n = run.s.n, antar = this.orders.state === 'antar', dalam = !!R.line?.edge.priv, most = 17 + n + 1.5 * this.lolosN; if (!b?.ada) { this.st = 'sepi'; this.balikT = 3; return; }
    let mau = Math.min(most, R.v + clamp(b.gap * .20, 2.4, 9)); if (antar) mau = R.v + clamp((b.gap - 13) * .45, -6, 8); /* with somebody on the back they only follow */ if (dalam) { mau = b.gap < 26 ? 0 : Math.min(mau, 6); if (!this.dalamT) { this.dalamT = 1; this.say('Matel nggak boleh masuk cluster. Mereka nunggu di luar.', '', 3200); } } else this.dalamT = 0; b.vv = damp(b.vv, Math.max(0, mau), mau > b.vv ? 1.5 : 3, dt); b.gap = Math.max(-.6, b.gap + ((K.on ? 0 : Math.max(0, R.v)) - b.vv) * dt); if (this.L[1]) { const c = this.L[1]; c.vv = b.vv; c.gap = b.gap + 5.5 + Math.sin(this.t * .7) * 1.4; }
    // past him on the side where there is room, and round whatever drives there
    const hw = R.line?.edge.hw ?? 4, sisi = R.d + 1.7 > hw - .5 ? -1 : 1; this.L.forEach((q, i) => { let m = q.gap < 11 ? 1.6 * sisi * (i ? -1 : 1) : .5 * Math.sin(this.t * .8 + i * 2); const sn = Math.sin(q.th), cs = Math.cos(q.th); for (const v of G.traffic.list) { if (v.ext || v.off_ || v.toll || v.far > 70) continue; const dx = v.x - q.x, dz = v.z - q.z, f = dx * sn - dz * cs, r = dx * cs + dz * sn; if (f < -1 || f > v.len / 2 + 4 + q.vv * .55 || Math.abs(r) > v.wid / 2 + .75) continue; m = q.lat + (r > 0 ? r - v.wid / 2 - .85 : r + v.wid / 2 + .85); break; } q.latM = clamp(m, -3.4, 3.4); });
    if ((this.vT -= dt) < 0 && b.gap < 46) { this.vT = acak(3.2, 5.2); const L = b.gap > 26 ? ['a2', 'a1', 'a4'] : ['a1', 'a3', 'a5', 'a4']; let id = pilih(L); if (id === this.idA) id = pilih(L); this.idA = id; this.kata(id, pilih(this.L), b.gap < 30 ? 1 : 0); } if ((this.tT -= dt) < 0 && b.gap < 30) { this.tT = acak(1.6, 3.4); this.sound.toot?.(b.v, .5, false); }
    this.info = dalam ? 'Matel di gerbang' : antar ? 'Matel ngikutin' : `Matel ${Math.max(1, Math.round(b.gap))} m`;
    if (b.gap > 104 && this.t > 5 && !K.on) { this.lolosN++; for (const q of this.L) q.buang(); this.st = 'sepi'; this.balikT = acak(34, 46); this.info = 'Lolos dulu'; run.nerve(1); this.say('Lolos! Matel kehilangan jejak.', 'gold', 3000); this.kata(pilih(['e1', 'e2']), { p: { x: R.x - Math.sin(R.hd) * 26, z: R.z + Math.cos(R.hd) * 26 }, jenis: 'matel1' }, 0); this.sound.found?.(); return; }
    const l = K.on ? K.park?.line : R.line, s = K.on ? K.park?.ls : R.ls, bisa = l && !l.arc && !l.edge.tun && s > l.a + 5 && s < l.b - 9 && !(R.y < -.4); this.dekat = b.gap < 1.4 && !antar && !dalam && bisa && (!K.on || K.walking && !K.panggil?.on && !(K.tahan > 0) && Math.hypot(K.x - K.park.x, K.z - K.park.z) < 10) ? this.dekat + dt : 0; this.jaga = K.on && b.gap < 3; if (this.jaga) this.info = 'Matel di motormu'; if (this.dekat > .22) this.hadang();
  }
  // across his bows
  hadang() { const R = this.game.rider; this.st = 'cegat'; this.t = 0; this.v0 = Math.max(0, R.v); this.cit = 0; this.kata(pilih(['a5', 'a1']), this.L[0], 0); this.buzz([30, 40, 90]); if (this.kaki.on) this.t = 1.0; }
  cegat() {
    const R = this.game.rider, u = this.t, b = this.L[0], c = this.L[1]; if (!this.kaki.on) R.v = Math.min(R.v, this.v0 * (1 - smooth(0, 1.35, u))); b.vv = u < 1.2 ? Math.max(R.v, 1) + 6 * (1 - smooth(.5, 1.2, u)) : 0; b.gap = lerp(1.4, -5.8, smooth(0, 1.15, u)); b.latM = lerp(1.6, -.1, smooth(.45, 1.15, u)) * (b.lat < 0 ? -1 : 1); b.yaw = -.85 * smooth(.6, 1.2, u) * (b.lat < 0 ? -1 : 1); if (c) { c.gap = lerp(6, 3.0, smooth(0, 1.2, u)); c.vv = R.v; c.latM = -.7; } if (!this.cit && u > .62) { this.cit = 1; this.sound.ciit?.(.9); this.buzz([60, 30, 60]); }
    if (u > (this.kaki.on ? 1.3 : 1.9)) { this.st = 'gelap'; this.t = 0; this.game.fadeT = 1; }
  }
  // what the bars do meanwhile
  kendali(i) { i.gas = 0; i.back = 0; i.steer *= .3; i.brake = .75; }

  // ---- in the dark everybody is put where he belongs: the bikes at the kerb, the men on the verge
  cari(l, s0) {
    const T_ = this.kaki.T, hw = l.edge.hw; let b = null; const at = (s, d, o = {}) => { l.at(s, _o); o.x = _o.x + Math.cos(_o.th) * d; o.z = _o.z + Math.sin(_o.th) * d; o.th = _o.th; return o; }, m0 = at(clamp(s0 + 4, l.a + 3, l.b - 3), -hw - 2); T_.sure(m0.x, m0.z); const n = this.siapa.length;
    for (let s = Math.max(l.a + 5, s0 - 5); s < Math.min(l.b - 8, s0 + 15); s += 1) for (const a of [1.5, 2.2, 3.0, 3.8]) for (const w of [1, -1]) {
      const P = [[0, 0], [2.5 * w, -.1], [2.9 * w, -2.0], [3.6 * w, .9]].slice(0, n + 1).map(([f, d]) => at(s + f, -hw - a + d * (d > 0 ? Math.min(1, (a - .8) / 1.0) : 1))); let k = 9; for (const q of P) k = Math.min(k, T_.d(q.x, q.z)); let r = 0; for (let i = 0; i < 8; i++) { const c = P[0], e = P[1], x = (c.x + e.x) / 2 + Math.cos(i * .785) * 2.6, z = (c.z + e.z) / 2 + Math.sin(i * .785) * 2.6; r += Math.min(1.2, T_.d(x, z)); } const nilai = Math.min(k, 1.1) + r * .07 + (w > 0 ? .12 : 0) - Math.abs(s - s0 - 2) * .012 - (a > 3 ? .1 : 0); if (!b || nilai > b.nilai) b = { nilai, k, l, s, a, w, P };
    }
    if (!b) return null; b.motor = at(b.s - .4, -hw + .74); b.B = [at(b.s + (b.w > 0 ? 5.0 : 3.4), -hw + 1.25), at(b.s - 3.4, -hw + .95)]; return b;
  }
  susun() {
    const K = this.kaki, G = this.game, R = G.rider, run = this.run(); if (!K.siap) { K.build(); if (!K.siap) { K.load(); if (this.t < 9) return; this.gagal(); return; } } const L = K.laga; if (!L.siap) { L.build(); if (!L.siap) { L.load(); if (this.t < 9) return; this.gagal(); return; } } if (!L.matang && this.t < 3) return; /* the shaders are still being worked out: a moment longer in the dark */
    const l = K.on ? K.park?.line || R.line : R.line, s0 = K.on ? K.park?.ls ?? R.ls : R.ls, q = l && this.cari(l, s0); if (!q) { this.gagal(); return; } this.q = q; this.tenang?.(); if (!K.on) K.start(1); if (!K.on) { this.gagal(); return; } R.v = 0; K.gerak.stop(); K.st = 'jalan'; K.t = K.k = K.lt = 1; K.panggil.reset(); K.lepasMotor(); K.parkirBaru(q.l, q.s - .4, -q.l.edge.hw + .74, q.motor.th); K.park.kosong = 0;
    const p = q.P[0], e = q.P[1], hd = Math.atan2(e.x - p.x, p.z - e.z); this.berdiri(p.x, p.z, hd); const S = run.S, di = q.P.slice(1).map(m => ({ x: m.x, z: m.z, hd: Math.atan2(p.x - m.x, m.z - p.z) })); run.s.matel = (run.s.matel || 0) + 1; L.mulai({ siapa: this.siapa, level: clamp(run.s.n < 2 ? 0 : run.s.n < 5 ? 1 : run.s.n < 9 ? 2 : 3, 0, 3), hpM: S.hp, hp: Math.max(S.hp * .45, run.s.hp), damai: 1, di, sisi: q.w, selesai: w => this.hasil(w) }); L.L_[0].bicara('berdiri', .01); if (L.L_[1]) L.L_[1].bicara('pinggang', .01); if (L.L_[2]) L.L_[2].bicara('lipat', .01);
    this.L.forEach((b, i) => { const c = q.B[i]; b.parkir(c.x, c.z, c.th + (i ? .12 : -.45)); }); this.st = 'bicara'; this.t = 0; this.info = 'Ditagih'; G.g.cut = true; G.fadeT = 0; K.yaw = hd + .5 * q.w; this.sound.standar?.(1);
    this.nanti(.55, () => { L.L_[0]?.bicara('ngomong'); this.kata('b1', L.L_[0]); }); this.nanti(2.3, () => { if (this.st === 'bicara' && !this.tanya_) return; this.kata('b2', L.L_[0]); }); this.nanti(1.9, () => this.tanya());
  }
  // he stands there and looks that way
  berdiri(x, z, hd) { const K = this.kaki; K.T.sure(x, z); K.taruh(x, z); K.hd = K.yaw = hd; K.a.reset(-hd); K.x0 = x; K.z0 = z; K.a.position.x = K.a.position.z = 0; K.y = K.a.position.y = K.T.soft(x, z); K.v = 0; K.ys = undefined; K.fx = 0; K.pitch = -.12; }
  // no room, or nothing arrived over the net: then it goes the short way
  gagal() { this.game.fadeT = 0; for (const b of this.L) b.buang(); this.st = ''; this.info = ''; this.adegan(); this.habis(0); }

  // ---- what he says to it
  get uang() { const run = this.run(); return r500(Math.max(run.due * .4, 2000)); }
  tanya(lagi) {
    if (this.st !== 'bicara') return; const U = this.ui(), run = this.run(), u = this.uang, L = [['lawan', 'Lawan', 1]]; if (!lagi && run.d.money >= u) L.push(['uang', `Kasih ${rp(u)}`]); if (!run.s.surat && !lagi) L.push(['surat', 'Tanya suratnya']); L.push(['serah', 'Serahin motor']); U.pilih = k => this.pilih(k); this.tanya_ = 1; U.tanya(`Cicilan ke-${run.s.n + 1} telat`, `Tagihan ${rp(run.due)}, dompetmu ${rp(Math.max(0, run.d.money))}. ${lagi ? 'Suratnya asli.' : 'Mau gimana?'}`, L);
  }
  pilih(k) {
    this.tanya_ = 0; const L = this.laga, m = L.L_[0], run = this.run(); this.N = []; if (this.st !== 'bicara') return;
    if (k === 'lawan') { this.st = 'laga'; this.kata('f1'); this.nanti(.75, () => { const b = L.L_[Math.min(2, L.L_.length - 1)]; this.kata(b.jenis === 'matel3' ? 'f3' : 'f2', L.L_[0], 0); L.L_.forEach((q, i) => q.isyarat(i ? 'tantang' : 'marah', 1.25)); }); this.nanti(1.35, () => { L.ribut(); this.t = 0; this.ramai = acak(3, 6); this.ajari = !this.store.get('latihan', 0) && !this.store.get('laga1', 0); this.store.set('laga1', 1); }); return; }
    if (k === 'uang') { const u = this.uang; run.d.money -= u; L.peran('kasih'); this.nanti(.45, () => { this.sound.cash?.(3); m?.isyarat('kasih'); }); this.nanti(1.5, () => { this.kata('p1', L.L_[0]); this.lega(WAKTU.uang, `Dibayar ${rp(u)}. Kamu dapat ${WAKTU.uang} detik.`); this.pulang(0); }); return; }
    if (k === 'surat') { run.s.surat = 1; this.kata('s1'); const palsu = Math.random() < .5; this.nanti(1.5, () => { if (palsu) { m?.isyarat('bingung'); this.kata('s2', m); } else { m?.isyarat('kasih'); this.kata('s3', m); } }); this.nanti(palsu ? 4.2 : 3.6, () => { if (palsu) { this.lega(WAKTU.surat, `Nggak ada suratnya, mereka mundur. ${WAKTU.surat} detik lagi.`); this.pulang(0); } else this.tanya(1); }); return; }
    if (k === 'serah') { this.kata('h1'); L.peran('kasih'); this.nanti(1.5, () => { m?.isyarat('kasih'); this.kata('h2', m); }); this.nanti(3.4, () => this.tarik(0)); }
  }

  // ---- they go. lari: in a hurry
  pulang(lari) {
    const L = this.laga, K = this.kaki; this.st = 'usai'; this.t = 0; L.reda(); K.tahan = 0; let n = 0; const naik = b => () => { b.isiN = (b.isiN || 0) + 1; }; L.L_.forEach((m, i) => { const b = this.L[i > 1 ? 1 : 0] || this.L[0], go = q => q.pergi(b.x + Math.cos(b.th) * .5, b.z + Math.sin(b.th) * .5, lari, naik(b)); if (m.st === 'ko') L.nanti(1.1 + n++ * .7, () => m.bangun(q => go(q))); else go(m); });
    const tunggu = () => { if (this.st !== 'usai') return; if (L.on && L.L_.some(m => m.st !== 'bicara')) { this.nanti(.3, tunggu); return; } for (const b of this.L) if (b.ada && b.st === 'diam') b.cabut(this.q.l, acak(.1, .7)); this.nanti(1.2, () => { if (L.on && L.damai === 2) L.berhenti(); this.st = ''; this.info = ''; }); }; this.nanti(.6, tunggu);
  }
  hasil(w) {
    const L = this.laga, run = this.run(); if (this.st !== 'laga') return; run.s.hp = Math.max(8, Math.min(run.S.hp, Math.round(L.hp + (w ? 20 : 0))));
    if (w) { this.kata(L.L_.length > 1 ? 'w2' : 'w1', L.L_[0]); this.lega(WAKTU.menang, `Matel kapok. Kamu dapat ${WAKTU.menang} detik.`); run.K.matel = (run.K.matel || 0) + 1; this.nanti(2.2, () => this.kata('w3')); this.pulang(1); } else { const m = L.L_.find(q => q.hidup); this.kata('l1', m); this.nanti(1.1, () => this.kata('l2', m)); this.nanti(2.0, () => this.tarik(1)); }
  }

  // ---- the bike goes. kalah: he is lying on the ground
  tarik(kalah) { this.st = 'tarik'; this.t = 0; this.kalah = kalah; this.babak = 0; this.game.fadeT = 1; }
  tarikan() {
    const G = this.game, K = this.kaki, L = this.laga, run = this.run(), q = this.q;
    if (this.babak === 0 && G.fade > .97) { this.babak = 1; this.t = 0; const my = OWN[G.bike], P = K.park; for (const m of L.L_) { m.redup(); m.raga.hide(); } L.L_ = []; const punya = new Motor(this, { kind: KIND[G.bike] || KIND.bebek, who: 'mas', cat: my ? my[1] : 0x6e1512, look: 9177, x: P.x, z: P.z, th: P.hd }); this.B.push(punya); this.punya = punya; const px = this.kalah ? L.aku.x : K.x, pz = this.kalah ? L.aku.z : K.z; K.yaw = Math.atan2(P.x - px, pz - P.z) + .12; K.ys = undefined; K.pitch = -.20; K.sorot = this.lihat = { x: P.x, z: P.z, laga: 1, sud: .20, dk: this.kalah ? -.9 : -.3, bob: 0, pit: this.kalah ? -.24 : -.16, rb: this.kalah ? .9 : 0 }; K.lepasMotor(); P.kosong = 1; punya.cabut(q.l, .5); this.L.forEach((b, i) => b.ada && b.cabut(q.l, i ? .1 : .9, i ? 'mas' : 'berdua')); L.damai = 1; L.akhir = 0; if (!this.kalah) L.reda(); this.uangSisa = this.kalah ? Math.min(5000, r500(Math.max(0, run.d.money) * .15)) : r500(Math.max(0, run.d.money) * .5); G.g.cut = true; G.fadeT = 0; }
    if (this.lihat && this.babak > 0) { const S = this.lihat, m = this.punya; if (this.t > 3.0 || !m.ada || K.sorot !== S) { if (K.sorot === S) K.sorot = null; this.lihat = null; } else { S.x = m.x; S.z = m.z; if (this.babak > 1) S.rb = Math.max(0, S.rb - .02); } } /* he sees it go */
    if (this.babak === 1 && this.t > (this.kalah ? 1.9 : 1.2)) { this.babak = 2; if (this.kalah) { L.mati = 0; L.peran('bangunT', { rebah: 1, laju: .8, masuk: [.12, .14], nanti: () => { L.reda(); } }); } }
    else if (this.babak === 2 && this.t > (this.kalah ? 4.1 : 2.8)) { this.babak = 3; if (L.on) L.berhenti(); K.s?.kepal?.(0); this.st = ''; this.info = ''; this.adegan(); this.habis(this.uangSisa); }
  }
}
