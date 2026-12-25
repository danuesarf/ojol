import { U } from './gfx.js';
// a light on somebody: for a moment all over him when he is hit, along the edge of him as long as nothing can touch him, or when one blow more is enough
const CAHAYA = { kena: [.34, .31, .22, .04, .09], kenaB: [.55, .47, .30, .06, .12], sakit: [.95, .07, .03, .05, .22], warp: [1.1, 2.4, .8, .30, .30], warpA: [.5, 1.5, 2.9, .30, .30], bangun: [.55, 1.5, .5, 0, .45] };
export const nyala = (p, k) => { p.kl = CAHAYA[k]; p.klT = 0; };
// what of it there is now, into u; r, g, b: along the edge as long as it lasts
export const terang = (p, u, dt, r = 0, g = 0, b = 0) => { const q = p.kl; let k = 0, a = 0; if (q) { p.klT += dt; k = 1 - p.klT / q[4]; if (k <= 0) { p.kl = null; k = 0; } else { k *= k; a = q[3]; } } u.set(r + (q ? q[0] * k : 0), g + (q ? q[1] * k : 0), b + (q ? q[2] * k : 0), a * Math.min(1, k * 2)); };

// ---- the light a fight throws on the street and on people. There is one: whatever burns brightest has it
export class Suluh {
  constructor() { this.P = { x: 0, y: 0, z: 0, h: 0 }; this.C = [0, 0, 0]; this.k = 0; this.mau = 0; this.laju = 6; this.M = null; }
  // where (in the scene), how tall it stands, colour, how strong; laju: how fast it gets there. It stays until padam()
  nyala(x, y, z, h, warna, kuat, laju = 7) { const P = this.P; P.x = x; P.y = y; P.z = z; P.h = h; this.W = warna; this.mau = kuat; this.laju = laju; }
  padam(laju = 3) { this.mau = 0; this.laju = laju; }
  tick(dt, gelap = 0) { this.k += (this.mau - this.k) * (1 - Math.exp(-this.laju * dt)); const on = this.k > .004, P = this.P, W = this.W || [1, 1, 1], C = U.uSiC.value; if (!on) { if (this.on) { this.on = 0; C.set(0, 0, 0, 0); } return; } this.on = 1; const a = this.k * (.55 + U.uAmbU.value.y * 2.4); for (let i = 0; i < 3; i++) this.C[i] += (W[i] - this.C[i]) * Math.min(1, dt * 14); U.uSi.value.set(P.x, P.y, P.z, P.h); C.set(this.C[0] * a, this.C[1] * a, this.C[2] * a, 1 / Math.max(.2, 1 - gelap * .9)); }
  habis() { this.k = this.mau = 0; this.on = 0; U.uSiC.value.set(0, 0, 0, 0); }
}

