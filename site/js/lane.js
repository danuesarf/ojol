// Widths and lanes, shared by everything that has to know where on the road it is. L: a road's look
import { lerp, smooth } from './gfx.js';
export const LANE = 3.75, HALF = 4.25, hwOf = L => L.hw || HALF; // lane width, half of one carriageway
export const rightEdge = L => hwOf(L) * (1 + 2 * L.dual) + 2 * L.med * L.dual; // outer asphalt edge on the right
// lanes going our way. uni: a one-way street with four of them, or three
export const lanesOf = L => L.uni ? L.uni === 3 ? 3 : 4 : L.dual < .5 ? 1 : hwOf(L) > 5 ? 3 : 2;
// middle of each of them, metres right of the carriageway's own middle
export const laneMids = L => L.uni === 3 ? [-3.55, 0, 3.55] : L.uni ? [-5, -1.67, 1.67, 5] : L.dual < .5 ? [-hwOf(L) * .46] : hwOf(L) > 5 ? [-3.45, -.05, 3.35] : [-1.95, 1.92];
// where the opposing traffic runs, as an offset from our centre line. n: 0 their slow lane (far side), up to their fast lane
export function oncoming(L, n) { const h = hwOf(L), mid = h + 2 * L.med * L.dual + L.dual * h; if (h > 5) return mid + [3.4, 0, -3.4][n] || mid; return lerp(1.82, mid + (n ? -1.875 : 1.875), smooth(.15, .95, L.dual)); }
export const concreteAt = (s, share) => { const k = Math.floor(s / 260), h = Math.abs(Math.sin(k * 127.1 + 3.3) * 43758.5453) % 1; return h < share ? 1 : 0; };
// ---- finding a way through. OB holds n others, five numbers each: metres ahead, metres across, half length, half width, speed
export const OB = new Float32Array(5 * 128);
export function other(n, ds, d, hl, hw, v) { if (n > 127) return n; const j = n * 5; OB[j] = ds; OB[j + 1] = d; OB[j + 2] = hl; OB[j + 3] = hw; OB[j + 4] = v; return n + 1; }
// The spot across the road that costs me least: not stuck behind somebody slow, not through anybody, not into the path of whoever comes up from behind,
// and no wandering about for nothing. me: d, v, v0 (would like to do), hl, hw. cl: room wanted on either side, wm / wh: what a metre sideways or away from home costs
export function thread(n, me, lo, hi, home, cl, far, wm, wh, out) {
  const { d, v, v0, hl, hw } = me, lat = 1.35; let best = 1e9; if (lo > hi) lo = hi = (lo + hi) / 2;
  const test = c => {
    const mv = Math.abs(c - d), sg = c > d ? 1 : -1; let k = mv * wm + Math.abs(c - home) * wh, lost = 0, g0 = 1e9, gv = v0;
    for (let i = 0, j = 0; i < n; i++, j += 5) {
      const ds = OB[j], od = OB[j + 1], L = OB[j + 2] + hl, w = OB[j + 3] + hw, u = OB[j + 4], side = Math.abs(od - c) - w, was = Math.abs(od - d) - w, sweep = (od - d) * sg > 0 && (od - c) * sg < w;
      if (ds > L) { const g = ds - L; if (side < cl) { if (g < far) { lost = Math.max(lost, Math.max(0, v0 - Math.max(0, u)) * (1 - g / far)); if (g < g0) { g0 = g; gv = u; } } } else if (sweep && mv > .3) { const t = (Math.abs(od - d) + w) / lat, need = .8 + Math.max(0, v - u) * t; if (g < need) k += 3 + (need - g) * .6; } if (side < .75 && side >= cl && g < v * 1.2) k += (.75 - side) * (.35 + Math.abs(v - u) * .10); }
      else if (ds > -L) { if (side < cl * .8 && !(mv < .05)) k += 60; else if (sweep) k += 60; else if (side < .75) k += (.75 - Math.max(0, side)) * (.6 + Math.abs(v - u) * .10); }
      else if (side < cl && was >= cl && -ds - L < 1 + Math.max(0, u - v) * 1.8) k += 14;
    }
    k += lost; if (k < best) { best = k; out.d = c; out.gap = g0; out.v = gv; }
  };
  test(clampTo(d, lo, hi)); test(clampTo(home, lo, hi)); for (let c = lo; c <= hi + 1e-6; c += .35) test(c); out.cost = best; return out;
}
const clampTo = (x, a, b) => x < a ? a : x > b ? b : x;
