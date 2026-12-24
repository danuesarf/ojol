// Whistle, and the motorbike comes: along the nearest street, close to the kerb, and stops beside him with its tail out. How he gets on is his own affair (kaki.js: the leap).
import { clamp, damp, lerp, smooth } from './gfx.js';
import { foot } from './roam.js';
import { wrap } from './net.js';

const _o = {}, JAUH = 46, DEKAT = 7.5; // metres: how far he may stand from a street, and from where on the leap takes over
export class Panggil {
  constructor(kaki) { this.K = kaki; this.c = kaki.c; this.on = false; this.siul = 0; this.lagi = 0; this.angguk = this.miring = this.putar = 0; }
  reset() { this.on = false; this.siul = 0; this.angguk = this.miring = 0; }

  // where it would stop for him: on his side of the nearest street, just ahead of him, or nothing
  tempat() {
    const K = this.K, C = this.c, x = K.x, z = K.z; let b = null; for (const l of C.lines) { if (l.edge.tun || l.edge.priv && !this.dalam(l)) continue; const o = l.near(x, z, {}); if (o.s < l.a + 6 || o.s > l.b - 6) continue; const hw = l.edge.hw, tepi = Math.abs(o.d + hw), d = tepi + (o.d > 0 ? 3 : 0); if (Math.abs(o.d) > JAUH + hw) continue; if (!b || d < b.k) b = { k: d, l, s: o.s, d: o.d, hw }; }
    if (!b || b.k > JAUH) return null; const di = b.d > -b.hw - .2 && b.d < b.hw + .2; /* he stands in the street himself: then right beside him, on the kerb's side of him if there is room */ let d = -b.hw + .95; if (di) d = b.d - 1.35 > -b.hw + .7 ? b.d - 1.35 : b.d + 1.35; return { l: b.l, s: clamp(b.s - .5, b.l.a + 4, b.l.b - 4), d };
  }
  dalam(l) { const R = this.K.game.rider; return R.line === l || R.line === l.back; }

  // may he? Gives back why not
  bisa() { const K = this.K, P = K.park; if (this.on) { this.langsung = 1; return '-'; } /* asked again while it is on its way: he jumps on the moment it is there */ if (!P || P.kosong) return 'Belum punya motor.'; if (K.game.t < this.lagi) return '-'; const q = this.tempat(); if (!q) return 'Nggak ada jalan di dekat sini.'; const o = q.l.at(q.s, _o), x = o.x + Math.cos(o.th) * q.d, z = o.z + Math.sin(o.th) * q.d; if (Math.hypot(P.x - x, P.z - z) < 4) return `Motornya sudah di jalan paling dekat, ${Math.round(Math.hypot(P.x - K.x, P.z - K.z))} meter.`; this.q = q; return ''; }
  // antar: it is brought, he does not whistle
  mulai(antar) {
    const K = this.K, w = this.bisa(); if (w) { if (w !== '-') K.say?.(w); return false; } const q = this.q, l = q.l, G = K.game; this.siul = antar ? 0 : .72; if (!antar) K.sound.siul?.(); this.lagi = G.t + 5;
    // from how far: out of his sight if the street allows it. T: seconds under way, slowing down over the last third
    let D = clamp(q.s - l.a - 2, 6, 34); const C = K.g.cam, f = { x: -C.matrixWorld.elements[8], z: -C.matrixWorld.elements[10] }, lihat = D => { const o = l.at(q.s - D, _o), dx = o.x - C.position.x, dz = o.z - C.position.z, m = Math.hypot(dx, dz); return (dx * f.x + dz * f.z) / m > .55 && m < 60; }; if (lihat(D)) D = clamp(q.s - l.a - 2, 6, 52);
    this.on = true; this.t = -.35; this.D = D; this.T = clamp(D / 19, .9, 2.4); this.langsung = 0; this.s1 = q.s; this.l = l; this.d = q.d; this.v = 0; this.pg = 0; K.lepasMotor(); K.sound.datang?.(this.T + .35); return true;
  }
  // one picture further. Moves the bike he owns
  step(dt) {
    if (this.siul > 0) this.siul -= dt; const K = this.K; if (!this.on) { this.angguk = damp(this.angguk, 0, 7, dt); return; } this.t += dt; const P = K.park, u = clamp(this.t / this.T, 0, 1), p = 1.75, s = this.s1 - this.D * (1 - u) ** p, o = this.l.at(s, _o), v = this.t < 0 ? 0 : p * this.D / this.T * (1 - u) ** (p - 1), a = (v - this.v) / Math.max(dt, 1e-3); this.v = v; const rem = smooth(.62, .97, u), ekor = .34 * smooth(.70, .97, u) * (this.d < 0 ? 1 : -1); /* the tail comes round as it stops */
    P.x = o.x + Math.cos(o.th) * this.d; P.z = o.z + Math.sin(o.th) * this.d; P.hd = wrap(o.th + ekor); P.y = K.T.h(P.x, P.z); if (P.y < -.06) P.y = K.y < .05 ? -.02 : 0; this.putar += v * dt / .285; this.angguk = damp(this.angguk, clamp(-a * .006, -.02, .085) * (u < 1 ? 1 : 0), 9, dt); this.miring = -.10 * Math.sin(Math.PI * smooth(.55, 1, u)) * (this.d < 0 ? 1 : -1);
    if (!this.pg && rem > .25) { this.pg = 1; K.sound.ciit?.(.5); K.perc?.mulai(K.basah() ? 0 : 1, P.x - K.c.origin.x, P.y + .02, P.z - K.c.origin.z, P.hd, 1.2); }
    if (u >= 1) { this.on = false; this.v = 0; this.miring = 0; K.parkirBaru(this.l, this.s1, this.d, P.hd); K.sound.standar?.(1); K.sound.telolet_?.(); if (this.langsung && K.walking && K.dekat()) K.tekan(); }
  }
}
void lerp; void foot; void DEKAT;
