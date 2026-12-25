// His own way of fighting. The spare helmet hangs from his fist by its strap; he throws himself behind it, over the shoulder, back from the other side, up under somebody's chin. And when somebody is too far
// off, or in the air, he throws it, comes apart into light, is there where it is, has it by the strap again and goes round with it and down. Nothing of this pretends to be real.
// These are methods of Laga (laga.js), kept apart because there are many of them. How the helmet swings is in bandul.js, how the moves were posed in tools/orang/jurushelm.py, what one sees of it in cahaya.js.
import { V3, clamp, lerp, smooth } from './gfx.js';
import { wrap } from './net.js';
import { JN as J } from './sosok.js';
import { JARI, keluar } from './bandul.js';
import { nyala } from './nyala.js';
import { uWar } from './cahaya.js';

const NN = V3(), P1 = V3(), P2 = V3(), D = V3(), acak = (a, b) => a + Math.random() * (b - a);
// what each of them does: from his body, from his balance, how heavy, how far it sends him. naik: up into the air with him, bumi: and down on the ground
// (one swing is one hit; as long as everything used to stand still for a tenth of a second at every blow the helmet often counted twice, and these numbers were smaller)
export const DAYA_H = {
  gebuk: { l: 28, s: 38, k: 1.38, dor: 1.6 }, sapu: { l: 18, s: 26, k: 1.24, dor: 1.9 }, angkat: { l: 27, s: 44, k: 1.5, dor: 2.7, naik: 5.6 }, gasing: { l: 13, s: 17, k: 1.08, dor: 1.4 }, gasingU: { l: 12, s: 15, k: 1.02, dor: .2, naik: 3.0, tahan: .86 }, banting: { l: 74, s: 112, k: 1.9, dor: 2.2, bumi: 1 }, lontar: { l: 16, s: 30, k: 1.28, dor: .7 },
};
// by when he has to stand where he means to stand: until then he is on his way there, both feet off the ground
const SAMPAI = { gebuk: .14, sapu: .20, angkat: .12, gasing: .80, banting: .44, lontar: .20, jemput: .82 }, URUT = [['gebuk', 'sapu'], ['sapu', 'gebuk'], ['angkat'], ['gasing'], ['banting']];

const K_ = (G, w) => G.bintang.mulai(1, w.x - G.O.x, w.y - G.O.y, w.z - G.O.z, w.hd, .7);
export const HELM = {
  // ---- which one is next: a row that builds up, blow by blow, and ends with the sky or the ground
  rantai(a) {
    const N = this.jurus.n, A = this.aku, T_ = this.target, d = this.dT, ber = this.st === 'pukul' && A.nd?.s === 4, th = ber || this.t - (this.tH_ ?? -9) < .6 ? this.tahap || 0 : 0; let n;
    if (a === 'berat') n = ber && A.nd.c === 'gasing' ? 'banting' : 'gasing'; else if (T_ && (this.balasT > 0 || d > 2.9 && d < 13 && T_.st !== 'jatuh' || T_.st === 'melayang' && !this.cukup(T_))) n = 'lontar'; else if (T_?.st === 'jatuh' && !T_.cungkilN && !T_.mabuk && T_.t > .02) n = 'angkat'; else { const L = URUT[Math.min(th, 4)]; n = L[0] === this.akhirH && L.length > 1 ? L[1] : L.length > 1 && !th && Math.random() < .4 ? L[1] : L[0]; }
    return { n: N[n + '.0'], t: 0, m: false, terus: false, b: 0, th: n === 'lontar' || n === 'banting' ? 0 : th + 1 };
  },
  cukup(m) { return (m.udaraN || 0) > 1 || !!m.mabuk; },
  // into it. The way there is one quick leap, and it is over before he strikes
  mainkanH(e, o) {
    this.bumi_ = 0;
    const A = this.aku, T_ = this.target, n = e.n, c = n.c; this.tahap = e.th ?? 0; this.akhirH = c; this.tH_ = this.t + n.hitA; const laju = o.laju || 1.08; if (this.sabitku) { this.sabit.lepas(this.sabitku); this.sabitku = null; } A.main(n, { dari: 0, cermin: false, laju, masuk: this.st === 'pukul' ? [.08, .11, 2] : [.07, .10, 2], belok: 20 }); A.lom = null;
    if (T_ && this.dT < 6 && c !== 'lontar') { const s = this.sasar(A, T_.p, n, 2.6), l = Math.hypot(s.x, s.z); this.hdS = A.mau = s.hd; const t1 = SAMPAI[c] || .15; A.tarik = { x: s.x, z: s.z, t: t1, t0: 0, u: 0, p: c === 'gasing' ? 0 : 1.7 }; if (l > .22 && t1 < .5) { A.lom = { t0: 0, t1, h: clamp(.03 + .05 * l, .03, .12) }; if (l > .55) { this.debu(A.x, A.z, .5 + .4 * l, Math.atan2(-s.x, s.z)); if (l > .9) this.bayang(.13, .06); this.snd.desir?.(.7); } } if (!o.pam && T_.st !== 'melayang') T_.sikapi(n); } else { this.hdS = undefined; A.mau = T_ ? Math.atan2(T_.p.x - A.x, -(T_.p.z - A.z)) : o.th ?? A.hd; }
    this.st = 'pukul'; this.stT = 0; this.sudah = 0; this.ayun = 0; this.bonus = 1; this.hj = 0; this.nKena = 0; A.incar = null; for (const m of this.L_) m.tH = 9;
  },
  // where that hit is meant to land: on him if he is anywhere near, otherwise in the air where he would be
  tujuH(h, T_, o) {
    const A = this.aku, sn = Math.sin(A.hd), cs = Math.cos(A.hd), s = A.sc, dasar = A.y - A.ap; o.x = A.x + (cs * h.x - sn * h.z) * s; o.z = A.z + (sn * h.x + cs * h.z) * s; o.y = dasar + h.y * s; if (T_?.hidup) { const p = T_.p, j = p.P.P[T_.st === 'melayang' ? J.sp1 : h.y > 1.25 ? J.head : h.y > .9 ? J.sp2 : J.sp0], x = p.x + j.x * p.sc, y = p.y + j.y * p.sc + (h.y > 1.25 ? .06 : 0), z = p.z + j.z * p.sc; if (Math.hypot(x - o.x, z - o.z) < 1.15) { o.x = x; o.z = z; o.y = h.y < .5 ? dasar + (T_.st === 'melayang' ? .2 : .5) : y; } } return o;
  },
  // ---- kicks, with the helmet flying along at the end of his arm. Never the same one twice running
  tendangH() { const N = this.jurus.n, d = this.dT, T_ = this.target, u = T_?.st === 'melayang'; let L = u ? ['sabitB', 'putarT'] : d > 2.1 ? ['lutut', 'lutut', 'dorongK'] : this.balasT > 0 ? ['putarT', 'lutut'] : ['dorongK', 'sabitB', 'putarT', 'gunting', 'sabitB', 'lutut']; L = L.filter(k => !(this.kakiH || []).includes(k)); const k = L.length ? L[Math.floor(Math.random() * L.length)] : 'sabitB'; return { n: N[k + '.0'], t: 0, m: false, terus: false, b: 0 }; },
  mainkanK(e, o) {
    const A = this.aku, T_ = this.target, n = e.n, d = this.dT; this.kakiH = [n.c, ...(this.kakiH || [])].slice(0, 2); this.tahap = Math.min(3, (this.tahap || 0) + 1); this.tH_ = this.t + .3; A.main(n, { dari: 0, cermin: false, laju: 1.10, masuk: this.st === 'pukul' ? [.08, .11, 2] : [.07, .10, 2], belok: 20 }); A.lom = null; this.hdS = undefined; this.sT = T_; if (T_) { this.sX = T_.p.x; this.sZ = T_.p.z; }
    if (T_ && d < 6) { const s = this.sasar(A, T_.p, n, 2.6), l = Math.hypot(s.x, s.z), t1 = n.c === 'lutut' ? n.hit - .02 : Math.max(.10, n.hit - .11); this.hdS = A.mau = s.hd; A.tarik = { x: s.x, z: s.z, t: t1, t0: 0, u: 0, p: 1.6 }; if (l > .22 && n.c !== 'lutut') A.lom = { t0: 0, t1, h: clamp(.03 + .05 * l, .03, .12) }; if (l > .55) { this.debu(A.x, A.z, .5 + .4 * l, Math.atan2(-s.x, s.z)); if (l > .9) this.bayang(.13, .06); }
      const p = T_.p, h = n.y > 1.25 ? J.head : n.y > .95 ? J.sp2 : n.y > .5 ? J.sp0 : J.legL, j = p.P.P[T_.st === 'melayang' ? J.sp1 : h]; A.incar = n.j === 19 ? null : { j: 21, t: n.hit, k: s.sisa > .35 ? 0 : .8, x: p.x + j.x * p.sc, y: p.y + j.y * p.sc, z: p.z + j.z * p.sc }; if (!o.pam && T_.st !== 'melayang') T_.sikapi(n); } else A.mau = o.th ?? A.hd;
    this.st = 'pukul'; this.stT = 0; this.sudah = 0; this.ayun = 0; this.bonus = 1; if (this.pitaku) { this.pita.lepas(this.pitaku); this.pitaku = null; }
  },
  // how somebody takes it: by where it got him, how hard, and from which side. Gives back for how long it has him
  reaksi(p, g, w, dx, dz, laju = 1.04) {
    const f = Math.sin(p.hd) * dx - Math.cos(p.hd) * dz, si = (g.sisi || 0) * w; let n; if (f > .45) n = 'kenaL'; else { p.hd = p.mau = wrap(p.hd + clamp(wrap(Math.atan2(-dx, dz) - p.hd), -.7, .7)); n = g.k > 1.46 ? 'kenaB' : g.atas < .5 ? 'kenaP' : Math.abs(si) > .42 ? 'kenaS' : 'kenaM'; } p.main(n, { masuk: [.022, .03, 4], cermin: n === 'kenaS' ? si < 0 : Math.random() < .5, laju, belok: 1.5 }); p.baru = null; p.L.t = 1e9; /* no going over into it: the very next picture is the worst of it, and that is the one that stands still */ return p.k[n].T / laju;
  },
  // while it is on its way
  helmJalan(dt, m) {
    this.dtH = dt; { /* room to swing in: chest to chest nothing lands */ const T_ = this.target, A = this.aku; if (T_?.hidup && !A.nd.ud && !A.ap && !T_.p.rebah) { const dx = A.x - T_.p.x, dz = A.z - T_.p.z, d = Math.hypot(dx, dz) || .01; if (d < .80) { const e = (.80 - d) * (1 - Math.exp(-13 * dt)) / d; A.x += dx * e; A.z += dz * e; } } }
    const A = this.aku, n = A.nd, H = n.H, T_ = this.target; if (n.c === 'lontar') { if (A.t >= n.hit && !this.sudah) { this.sudah = 1; this.lepasH(); } return; }
    if (n.c === 'angkat' && !this.hj && A.t > .16 && T_?.st === 'jatuh' && this.dT < 2.4) { this.susulan(H[0]); this.hj = 1; } /* he lies there: it goes under him where it is lowest */
    { const B = A.sj?.B, h = H.length - 1; if (n.ud && B && this.hj < H.length && A.t > n.hitA - .16 && T_?.st === 'melayang' && B.v.y < -5 && B.c.y < T_.p.y + 1.22 * T_.p.sc && Math.hypot(B.c.x - T_.p.x, B.c.z - T_.p.z) < 1.25) { const p = T_.p, k = p.P.P[J.sp1]; P2.set(lerp(p.x + k.x * p.sc, B.c.x, .4), p.y + k.y * p.sc + .16, lerp(p.z + k.z * p.sc, B.c.z, .4)); this.hantam(T_, H[h], P2, B.v); this.hj = H.length; } }
    let j = this.hj; while (j < H.length && A.t > H[j].t + .05) { this.susulan(H[j]); this.hj = ++j; } if (j >= H.length - 1 && A.t >= n.hitA - .02) this.sudah = 1;
    const sisa = j < H.length ? (H[j].t - A.t) / A.laju : 0; if (sisa > 0) A.tuju = Object.assign(this.tujuH(H[j], T_, this.tj ??= {}), { s: sisa, k: H[j].k }); else A.tuju = null;
    const nyala = H.some(h => A.t > h.t - .20 && A.t < h.t + .12); if (nyala && !this.sabitku) { this.sabitku = this.sabit.mulai(this); this.snd.ayun?.(1.3, 0); if (DAYA_H[n.c]?.k > 1.4) this.snd.erang?.(.7, 0); } else if (!nyala && this.sabitku) { this.sabit.lepas(this.sabitku); this.sabitku = null; }
    if (T_ && T_ === this.kejarM && A.t < (H[0].t || n.hit) && T_.hidup) { const dx = T_.p.x - this.kejarX, dz = T_.p.z - this.kejarZ, l = Math.hypot(dx, dz); if (l > 1e-4 && l < .4 && this.K.T.d(A.x + dx, A.z + dz) > .2) { A.x += dx; A.z += dz; } } this.kejarM = T_; if (T_) { this.kejarX = T_.p.x; this.kejarZ = T_.p.z; }
    if (T_ && A.t < n.hit - .05 && this.hdS !== undefined) A.mau = this.hdS; if (n.ud) this.udaraJemput(T_);
    // he hits the ground himself
    if (!this.bumi_ && H[H.length - 1].d !== undefined || n.c === 'banting') { const q = n.hitA; if (A.t >= q && !this.bumi_) { this.bumi_ = 1; this.hentakBumi(1); } }
    if (this.pam) { if (!this.pam.hidup) this.pam = null; else { this.urut(dt); return; } } if (A.t >= n.akhir || A.t > n.usai + .06 && m > .3 && !this.mau) { A.siaga(.26); A.lom = null; this.st = 'bebas'; }
  },
  hentakBumi(k) { const A = this.aku, B = A.sj?.B, x = B ? B.c.x : A.x + Math.sin(A.hd) * .7, z = B ? B.c.z : A.z - Math.cos(A.hd) * .7, g = this.K.T.h(x, z), O = this.O; this.bintang.mulai(2, x - O.x, g + .18 - O.y, z - O.z, A.hd, 1.0 * k, g - O.y); this.debu(x, z, 2.0 * k, A.hd); this.debu(x, z, 1.6 * k, A.hd + 2.4); this.guncang(.85 * k); this.K.kam.hentak(-.16 * k, 5, .012); this.snd.jatuhan?.(1.3, 0); this.snd.barang?.('plastik', 1, 0, 2.2); this.K.buzz?.(40); },
  // the helmet itself runs into somebody. That is what counts, and how fast it was going then
  sentuhH(q, v) {
    const A = this.aku, n = A.nd, aktif = n?.H && this.st === 'pukul' && n.H.some(h => A.t > h.t - .15 && A.t < h.t + .13); for (const m of this.L_) {
      const p = m.p; if (!m.hidup || !m.kaps || Math.abs(q.x - p.x) > 1.7 || Math.abs(q.z - p.z) > 1.7) continue; for (const b of m.kaps) {
        const e = keluar(q, b, NN); if (e >= JARI) continue; const sp = v.length(), vn = v.dot(NN); if (aktif && sp > 5) { if ((m.tH ?? 9) > .17 && !(m.kebal > 0) && !(m.st === 'jatuh' && m.fase > 0)) { const h = n.H.reduce((a, c) => Math.abs(c.t - A.t) < Math.abs(a.t - A.t) ? c : a); this.hantam(m, h, P1.copy(q).addScaledVector(NN, -JARI * .85), v); } if (n.c === 'gebuk' || n.c === 'banting') { q.addScaledVector(NN, JARI - e); if (vn < 0) v.addScaledVector(NN, -1.5 * vn); v.multiplyScalar(.62); v.y += 1.4; return true; } v.multiplyScalar(.988); return false; } // it goes right through, dragging him along
        q.addScaledVector(NN, JARI - e); if (vn < 0) v.addScaledVector(NN, -1.4 * vn); return true;
      }
    } return false;
  },
  // it ought to have landed by now, and he is right there: then it has
  susulan(h) { const A = this.aku; if (!A.sj?.B) return; const T_ = this.tujuH(h, null, {}), bumi = DAYA_H[h.d || A.nd.c]?.bumi; for (const m of this.L_) { if (!m.hidup || (m.tH ?? 9) < .20 || m.kebal > 0 && !(m.st === 'jatuh' && !m.cungkilN) || m.st === 'elak' || m.st === 'jatuh' && (m.fase > 0 || m.cungkilN) && (m.cungkilN || A.nd.c !== 'angkat')) continue; const p = m.p, c = p.P.P[J.sp1], x = p.x + c.x * p.sc, y = p.y + c.y * p.sc, z = p.z + c.z * p.sc; if (Math.hypot(x - T_.x, z - T_.z) > (bumi ? 1.35 : .72) || Math.abs(y - T_.y) > 1.5) continue; D.copy(A.sj.B.v); if (D.length() < 6) D.set(Math.sin(A.hd) * 12, 0, -Math.cos(A.hd) * 12); P2.set(lerp(x, A.x, .18), clamp(T_.y, p.y + .3, p.y + 1.6), lerp(z, A.z, .18)); this.hantam(m, h, P2, D); } },
  hantam(m, h, q, v) {
    const A = this.aku, p = m.p, g0 = DAYA_H[h.d || A.nd.c] || DAYA_H.sapu, sp = v.length(), dx = p.x - A.x, dz = p.z - A.z, d = Math.hypot(dx, dz) || .01, vh = Math.hypot(v.x, v.z); let ux = dx / d, uz = dz / d; if (vh > 2) { ux += v.x / vh * .75; uz += v.z / vh * .75; } const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const f = clamp(sp / 15, .86, 1.18), y = (q.y - p.y) / p.sc, g = { ...g0, l: g0.l * f, s: g0.s * f, k: g0.k * f, sisi: clamp((v.x * Math.cos(p.hd) + v.z * Math.sin(p.hd)) / Math.max(5, sp) * 1.3, -1, 1), atas: y > 1.28 ? 1 : y > 1.08 ? .7 : y > .88 ? .35 : 0 };
    m.tH = 0; this.nKena = (this.nKena || 0) + 1; this.sjK = A.sj || this.wp?.q; this.kenaDia(m, A.nd, g, 1, ux, uz, q.x, q.y, q.z, this.nKena); this.sjK = null;
  },

  // ---- thrown, and after it
  lepasH() {
    const A = this.aku, K = this.K, q = A.sj, T_ = this.target, O = this.O; if (!q?.B) return; const B = q.B; uWar.value.w = 0; A.sj = null; A.tuju = null; q.st = 'luncur'; const w = this.wp = { f: 1, t: 0, q, T_: T_?.hidup ? T_ : null, x: 0, y: 0, z: 0, x0: B.c.x, y0: B.c.y, z0: B.c.z, hd: A.hd, gaib: 0, put: 0 }; if (w.T_) this.incarH(w); else { let l = 7; while (l > 1.2 && K.T.d(A.x + Math.sin(A.hd) * l, A.z - Math.cos(A.hd) * l) < .5) l -= .4; w.x = A.x + Math.sin(A.hd) * l; w.z = A.z - Math.cos(A.hd) * l; w.y = K.T.h(w.x, w.z) + 1.7; }
    this.snd.ayun?.(1.5, 0); this.snd.lempar?.(); this.sabitku = this.sabit.mulai(this); K.kam.hentak(-.02, 3, 0); this.bintang.mulai(3, B.c.x - O.x, B.c.y - O.y, B.c.z - O.z, A.hd, .42);
  },
  incarH(w) { const p = w.T_.p, j = p.P.P[J.sp2]; w.x = p.x + j.x * p.sc; w.y = p.y + j.y * p.sc; w.z = p.z + j.z * p.sc; },
  // it flies, hits, and jumps up over him
  langkahWarp(dt) {
    const w = this.wp; if (!w || dt <= 0) return; if (w.tri) { this.langkahTri(dt, w); return; } const q = w.q, B = q.B, c = B.c, A = this.aku; w.t += dt; w.put += dt; const kejar = (v, tiba) => { D.set(w.x - c.x, w.y - c.y, w.z - c.z); const l = D.length(), s = v * dt; B.v.copy(D).multiplyScalar(v / Math.max(l, 1e-3)); if (s >= l - tiba) { c.set(w.x, w.y, w.z).addScaledVector(D, -tiba / Math.max(l, 1e-3)); return true; } c.addScaledVector(D, s / l); return false; };
    if (w.f === 1) { if (w.T_?.hidup) this.incarH(w); const n = Math.max(1, Math.ceil(dt / .008)); let kena = false; for (let i = 0; i < n && !kena; i++) { const s = dt; dt = s / n; kena = kejar(31, w.T_ ? .24 : .02); dt = s; const k = B.J.pop(), up = .20; k.h.copy(c); k.h.y -= up; k.c.copy(c); k.c.y += up; B.J.unshift(k); B.nj++; } const a = w.put * 34; B.u.set(Math.sin(w.hd) * Math.cos(a), Math.sin(a), -Math.cos(w.hd) * Math.cos(a));
      if (kena) { w.f = 2; w.t = 0; this.sabit.lepas(this.sabitku); this.sabitku = null; if (w.T_?.hidup && !(w.T_.kebal > 0) && w.T_.st !== 'elak') { w.T_.tH = 9; this.nKena = 0; this.hantam(w.T_, { d: 'lontar' }, c, D.copy(B.v)); if (w.T_.st !== 'melayang' && w.T_.hidup && w.T_.st !== 'tangkis' && !w.T_.bos) w.T_.layang?.({ k: 1, naik: 4.4, dor: .2 }, Math.sin(w.hd), -Math.cos(w.hd)); } w.x0 = c.x; w.y0 = c.y; w.z0 = c.z; const g = this.K.T.h(c.x, c.z); w.x = c.x - Math.sin(w.hd) * (w.T_ ? .30 : 0); w.z = c.z + Math.cos(w.hd) * (w.T_ ? .30 : 0); w.y = Math.max(g + 2.05, Math.min(g + 2.75, c.y + 1.0)); } }
    else if (w.f === 2) { const u = clamp(w.t / .13, 0, 1), e = 1 - (1 - u) ** 2.4; c.set(lerp(w.x0, w.x, e), lerp(w.y0, w.y, e), lerp(w.z0, w.z, e)); const a = w.put * 20; B.u.set(Math.cos(w.hd) * Math.sin(a), Math.cos(a), Math.sin(w.hd) * Math.sin(a)); B.v.set(0, 1, 0); }
    q.a.copy(c).addScaledVector(B.u, -.162); q.b.copy(c).addScaledVector(B.u, .125); q.C.copy(c).addScaledVector(B.u, -.42); q.va.set(0, 0, 0); q.vb.set(0, 0, 0);
    if (!w.gaib && w.put > .055) this.sirna(w); if (w.f === 2 && w.gaib && w.t > .085 && w.put > .17) this.muncul(w);
  },
  // his own shape stays behind for a moment. lama: how long, padat: how solid
  bayang(lama, padat = .2, warna = 0) { const K = this.K, O = this.O; this.hantu?.cap(K.s.v.value, K.x0 - O.x, -O.y, K.z0 - O.z, lama, padat, warna, K.gaib ? null : this.aku); },
  sirna(w) { const A = this.aku, K = this.K, O = this.O, P = A.P.P; w.gaib = 1; K.gaib = 1; this.bayang(.17, .10, .4); this.serpih.mulai(P, A.x - O.x, A.y - O.y, A.z - O.z, w.x - O.x, w.y - O.y + (w.f === 1 ? .9 : 0), w.z - O.z, .20); this.bintang.mulai(3, A.x - O.x, A.y + 1.1 - O.y, A.z - O.z, A.hd, .60); this.snd.sirna?.(); K.kam.hentak(0, 9, 0); K.buzz?.(10); this.st = 'warp'; },
  // there he is, one hand on the strap
  muncul(w) {
    const A = this.aku, K = this.K, O = this.O, q = w.q, B = q.B, n = this.jurus.n['jemput.0'], g = n.g0, T_ = w.T_?.hidup ? w.T_ : null, hd = w.hd, sn = Math.sin(hd), cs = Math.cos(hd), hx = B.c.x, hy = B.c.y + .28, hz = B.c.z; let x = hx - (cs * g[0] - sn * g[2]) * A.sc, z = hz - (sn * g[0] + cs * g[2]) * A.sc; this.wp = null; const y = K.T.soft(x, z); A.x = x; A.z = z; A.hd = A.mau = hd; A.px = A.pz = A.vx = A.vz = 0; A.pasang = 1; A.L.n = 0; A.L.t = 1e9; A.main(n, { dari: 0, cermin: false, laju: 1.10, masuk: [.01, .01], belok: 4 }); A.baru = null; A.lom = null; this.apJ = A.ap = clamp(hy - y - g[1] * A.sc, -.7, 1.4); A.y = y + A.ap; K.taruh(A.x, A.z); K.y = A.y; K.hd = hd; K.gaib = 0; A.sj = q; q.st = 'tangan'; P1.set(hx, hy, hz); B.L = .30; B.tangkap(P1, B.c, D.set(0, 1.5, 0));
    this.udT = T_; this.udB = T_ ? 1 : 0;
    this.st = 'pukul'; this.stT = 0; this.sudah = 0; this.hj = 0; this.nKena = 0; this.bumi_ = 0; this.tahap = 0; nyala(A, 'warp'); this.tH_ = this.t + n.hitA; for (const m of this.L_) m.tH = 9; this.baruM = 2; this.bintang.mulai(3, hx - O.x, hy - O.y, hz - O.z, hd, .65); this.snd.muncul?.(); this.pelan(.30, .13); K.kam.hentak(-.03, -6, .02); K.buzz?.(18);
  },
  // as high as the helmet was, and down from there in time for the ground
  udaraJemput() {
    const A = this.aku, n = A.nd, T_ = this.udT, dt = this.dtH || 0; A.ap = (this.apJ || 0) * (1 - smooth(.10, n.hitA - .14, A.t)); if (!T_?.hidup || A.t > n.hitA) return;
    let dx = A.x - T_.p.x, dz = A.z - T_.p.z, d = Math.hypot(dx, dz); if (d < .05) { dx = -Math.sin(A.hd); dz = Math.cos(A.hd); d = 1; } if (d > 3.4) return; const mau = lerp(1.0, .86, smooth(n.hitA - .26, n.hitA - .02, A.t)), e = (mau - d) * (1 - Math.exp(-(A.t < .10 ? 26 : 15) * dt)); A.x += dx / d * e; A.z += dz / d * e; A.mau = Math.atan2(-dx, dz); A.belok = 9;
  },
  // called once a picture, after every body stands as it will be seen
  cahayaH(dt) { const O = this.O, B = this.aku.sj?.B || this.wp?.q.B; if (this.sabitku && B) this.sabit.ikut(this.sabitku, B, O, this.wp ? 0 : this.aku.nd?.b ? .34 : .24); if (this.baruM && !--this.baruM) { const A = this.aku; this.bayang(.13, .12, .5); this.serpih.mulai(A.P.P, A.x - O.x, A.y - O.y, A.z - O.z, A.x - O.x - Math.sin(A.hd) * 1.6, A.y + 1.9 - O.y, A.z - O.z + Math.cos(A.hd) * 1.6, .20, 1); } { const d1 = Math.min(.05, dt / Math.max(.35, this.K.lk || 1)); this.sabit.step(dt); this.bintang.step(d1); this.hantu.step(dt); this.serpih.step(dt); } },
  // ---- the long one, thrown: it flies like what it is, stays in whatever it hits, and there he is with both hands on it and tears it up out of him
  lemparP(th) { const A = this.aku; this.calon = null; A.main('lemparT', { masuk: [.07, .10, 1.8], laju: 1.5, belok: 18, cermin: false }); A.mau = th; this.st = 'lempar'; this.stT = 0; },
  lepasP() {
    const A = this.aku, K = this.K, q = A.sj, T_ = this.target, S = this.skA; if (!q || !S) return; A.sj = null; q.st = 'gaib'; q.gaib = 1; const w = this.wp = { tri: 1, f: 1, t: 0, put: 0, q, T_: T_?.hidup ? T_ : null, c: A.gC.clone(), D: A.gD.clone(), hd: T_?.hidup ? Math.atan2(T_.p.x - A.x, -(T_.p.z - A.z)) : A.hd, x: 0, y: 0, z: 0, gaib: 0 }; if (w.T_) this.incarH(w); else { let l = 7; while (l > 1.2 && K.T.d(A.x + Math.sin(A.hd) * l, A.z - Math.cos(A.hd) * l) < .5) l -= .4; w.x = A.x + Math.sin(A.hd) * l; w.z = A.z - Math.cos(A.hd) * l; w.y = K.T.h(w.x, w.z) + .7; }
    uWar.value.w = 1; S.lemparan = w; S.bunyi('lempar'); S.tetes(w.c.x, w.c.y, w.c.z, .4, { v: [2, 6] }); K.kam.hentak(-.03, 4, 0); this.snd.ayun?.(1.5, 0);
  },
  langkahTri(dt, w) {
    w.t += dt; w.put += dt; const c = w.c; if (w.f === 1) {
      if (w.T_?.hidup) this.incarH(w); D.set(w.x - c.x, w.y - c.y, w.z - c.z); const l = D.length(), s = 38 * dt; w.D.copy(D).divideScalar(Math.max(l, 1e-3)); if (s < l - .55) c.addScaledVector(w.D, s); else { c.set(w.x, w.y, w.z).addScaledVector(w.D, -.55); w.f = 2; w.t = 0; const m = w.T_, S = this.skA, ux = Math.sin(w.hd), uz = -Math.cos(w.hd); S.cipratan('sayap', w.x, w.y - 1.1, w.z, w.hd, .75, { laju: 1.7, vx: ux * 3, vz: uz * 3 }); S.tetes(w.x, w.y, w.z, .8, { arah: w.hd, busur: 2.2, v: [2, 9], up: [0, 4] }); S.bunyi('cipak'); this.guncang(.45); K_(this, w); if (m?.hidup && !(m.kebal > 0) && m.st !== 'elak') { this.nKena = 0; this.sjK = w.q; this.kenaDia(m, null, { l: 24 * (w.q.kuat || 1), s: 38, k: 1.35, sisi: 0, atas: .5, dor: .5 }, 1, ux, uz, w.x, w.y, w.z, 1); this.sjK = null; } } }
    if (!w.gaib && w.put > .05) this.sirna(w); if (w.f === 2 && w.gaib && w.t > .06 && w.put > .16) this.munculTri(w);
  },
  munculTri(w) {
    const A = this.aku, K = this.K, O = this.O, q = w.q, S = this.skA, m = w.T_?.hidup ? w.T_ : null, hd = w.hd, r = m ? 1.35 : .5; let x = w.x - Math.sin(hd) * r, z = w.z + Math.cos(hd) * r; if (m) { x = m.p.x - Math.sin(hd) * r; z = m.p.z + Math.cos(hd) * r; } this.wp = null; S.lemparan = null; const y = K.T.soft(x, z); A.x = x; A.z = z; A.hd = A.mau = hd; A.px = A.pz = A.vx = A.vz = 0; A.pasang = 1; A.L.n = 0; A.L.t = 1e9; A.lom = null; A.ap = 0; A.y = y; K.taruh(x, z); K.y = y; K.hd = hd; K.gaib = 0; A.sj = q; q.st = 'tangan'; q.gaib = 0; q.simp = 0; for (const p of this.L_) p.tH = 9; this.st = 'bebas'; this.stT = 0; if (m) this.target = m; const n = this.jurus.n[m ? 'tri4.0' : 'tri3.0']; this.calon = { apa: 'pukul', e: { n, t: Math.max(n.mulai, n.hit - .19), m: 0 } }; this.pukul('pukul'); A.baru = [.01, .01]; nyala(A, 'warpA'); this.baruM = 2; this.bintang.mulai(3, w.x - O.x, w.y - O.y, w.z - O.z, hd, .6); S.tetes(w.c.x, w.c.y, w.c.z, .6, { v: [.5, 4] }); this.snd.muncul?.(); this.pelan(.32, .12); K.kam.hentak(-.03, -6, .02); K.buzz?.(18);
  },
  // wherever he was with it: it is in his hand again
  pulangH() { const w = this.wp; if (!w) return; this.wp = null; this.K.gaib = 0; this.aku.sj = w.q; w.q.st = 'tangan'; w.q.gaib = 0; if (this.skA) this.skA.lemparan = null; if (w.q.B) w.q.B.ada = 0; if (this.sabitku) { this.sabit.lepas(this.sabitku); this.sabitku = null; } },
};
void wrap; void acak; void P2;
