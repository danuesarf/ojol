// a light on somebody: for a moment all over him when he is hit, along the edge of him as long as nothing can touch him, or when one blow more is enough
const CAHAYA = { kena: [.34, .31, .22, .04, .09], kenaB: [.55, .47, .30, .06, .12], sakit: [.95, .07, .03, .05, .22], warp: [1.1, 2.4, .8, .30, .30], bangun: [.55, 1.5, .5, 0, .45] };
export const nyala = (p, k) => { p.kl = CAHAYA[k]; p.klT = 0; };
// what of it there is now, into u; r, g, b: along the edge as long as it lasts
export const terang = (p, u, dt, r = 0, g = 0, b = 0) => { const q = p.kl; let k = 0, a = 0; if (q) { p.klT += dt; k = 1 - p.klT / q[4]; if (k <= 0) { p.kl = null; k = 0; } else { k *= k; a = q[3]; } } u.set(r + (q ? q[0] * k : 0), g + (q ? q[1] * k : 0), b + (q ? q[2] * k : 0), a * Math.min(1, k * 2)); };
