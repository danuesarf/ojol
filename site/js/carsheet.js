// Draws the windows, lamps and trim of a car on the sheet that is wrapped round it, as distances to their edges: r glass, g trim, b lamps
// (128 = the edge, one step = R/127 metres), a: which trim (0..7) and which lamp (0..7) lies nearest, four apart.
import { SHEET, mix } from './hull.js';
const { w: W, h: TALL, side: SIDE, top: TOP, R, Y } = SHEET, N = W * TALL, { min, max, abs, sqrt, floor, ceil, hypot, round, sin, cos, PI } = Math;
const tmp = new Float32Array(N), D = [0, 1, 2].map(() => new Float32Array(N)), best = [0, 1].map(() => new Float32Array(N)), ID = [0, 1].map(() => new Uint8Array(N));

// corners turned round
function soften(P, r) {
  if (!(r > .001)) return P; const o = [], n = P.length; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n], ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1], la = hypot(ax, ay), lb = hypot(bx, by); if (la < 1e-5 || lb < 1e-5) continue; const c = (ax * bx + ay * by) / la / lb; if (c < -.995) { o.push(p); continue; } const t = min(r * sqrt((1 + c) / max(1e-4, 1 - c)), la * .48, lb * .48), p0 = [p[0] + ax / la * t, p[1] + ay / la * t], p1 = [p[0] + bx / lb * t, p[1] + by / lb * t]; for (let k = 0; k <= 4; k++) { const s = k / 4, q = 1 - s, w = 1.1; const d = q * q + 2 * q * s * w * .8 + s * s; o.push([(q * q * p0[0] + 2 * q * s * w * .8 * p[0] + s * s * p1[0]) / d, (q * q * p0[1] + 2 * q * s * w * .8 * p[1] + s * s * p1[1]) / d]); } } return o;
}
// a drawn point -> metres along the outline and up; from above: metres back and out
export function place(H, p) {
  const [k, a, b] = p, F = H.c.n; if (k === 'n') return a <= 0 ? [-.4, b] : a >= H.c.L ? [H.St + .4, b] : [H.Sz(F(a)), b]; if (k === 'v') return H.at('v', F(a), b); if (k === 't') return [a, b];
  if (k === 'wx') { const o = [0, 0, 0, 0]; H.B(1, b, o); return H.at('w', a * (o[0] + H.q.r[0] * .35), b); }
  if (a === 9) return [k === 'f' ? H.S0 - H.lf * .12 : H.St - H.cxr - H.lr * .88, b];
  const q = H.at(k, a, b); if (a === 0) q[0] += k === 'f' || k === 'w' ? -.4 : .4; return q;
}

// a headlamp seen close: a dark house, one to three lenses in it and a white line along its edge
function headlamp(P, r, style) {
  const X = P.map(p => p[0]), a = min(...X), b = max(...X), cut = x => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if (p[0] > x !== q[0] > x) o.push(p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])); } return o.length > 1 ? [min(...o), max(...o)] : null; }, out = [{ c: 'l', id: 0, P, r }], w = b - a, m = cut((a + b) / 2), h = m ? m[1] - m[0] : .05, n = h > .11 ? 1 : max(1, min(3, round(w / .13)));
  const L = [], k = 9; for (let i = 0; i <= k; i++) { const x = mix(a + .012, b - .012, i / k), c = cut(x); if (c && c[1] - c[0] > .024) L.push(style === 1 ? [x, c[0] + .007, c[0] + .017] : [x, c[1] - .017, c[1] - .007]); } if (L.length > 2) out.push({ c: 'l', id: 2, P: [...L.map(q => [q[0], q[1]]), ...L.reverse().map(q => [q[0], q[2]])], r: .002 });
  for (let i = 0; i < n; i++) { const x = mix(a, b, (i + .75) / (n + .5)), c = cut(x); if (!c) continue; const y = (c[0] + c[1]) / 2 + (style === 1 ? .004 : -.004), q = min(.050, (c[1] - c[0]) * .5 - .013); if (q > .010) out.push({ c: 'l', id: 1, P: Array.from({ length: 14 }, (_, j) => [x + cos(j / 7 * PI) * q * 1.12, y + sin(j / 7 * PI) * q]), r: 0 }); } return out;
}
export function sheet(H, shapes, style = 0) {
  shapes = shapes.flatMap(s => s.c === 'l' && s.id === 1 && !s.P ? headlamp(s.p.map(p => place(H, p)), s.r, style) : [s]);
  for (const d of D) d.fill(-R); for (const b of best) b.fill(-1); for (const i of ID) i.fill(0);
  const mx = H.St / W, my = Y / SIDE, tx = H.c.L / W, ty = H.hw / (TOP - 4);
  for (const s of shapes) {
    const ch = s.c === 'g' ? 0 : s.c === 't' ? 1 : 2, grow = s.grow || 0, far = R + grow + .012, up = s.p?.[0]?.[0] === 't', sx = up ? tx : mx, sy = up ? ty : my, r0 = up ? SIDE : 0, r1 = up ? TALL : SIDE, d = D[ch], id = ch ? ID[ch - 1] : null, bs = ch ? best[ch - 1] : null;
    const put = (i, v) => { if (v > d[i]) d[i] = v; if (id) { if (v > 0) { id[i] = s.id; bs[i] = 9; } else if (bs[i] < 9 && v > bs[i]) { bs[i] = v; id[i] = s.id; } } };
    if (s.ring) { const w2 = s.ring / 2, zs = Float64Array.from({ length: W }, (_, i) => H.zS((i + .5) * mx)), far2 = H.ar + s.ring + R; for (const w of H.zw) for (let i = 0; i < W; i++) { const dz = zs[i] - w; if (abs(dz) > far2) continue; for (let j = 0, y = my / 2 - H.cy; y < far2; j++, y += my) { const v = w2 - abs(sqrt(dz * dz + y * y) - H.ar - w2); if (v > -R) put(j * W + i, v); } } continue; }
    const P = soften(s.P || s.p.map(p => place(H, p)), s.r); const n = P.length; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    const I0 = max(0, floor((x0 - far) / sx)), I1 = min(W - 1, ceil((x1 + far) / sx)), J0 = max(r0, r0 + floor((y0 - far) / sy)), J1 = min(r1 - 1, r0 + ceil((y1 + far) / sy)); if (I1 < I0 || J1 < J0) continue; for (let j = J0; j <= J1; j++) tmp.fill(1e6, j * W + I0, j * W + I1 + 1);
    // how near is the edge: only looked into close to it
    for (let k = 0; k < n; k++) { const [ax, ay] = P[k], [bx, by] = P[(k + 1) % n], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-12, i0 = max(I0, floor((min(ax, bx) - far) / sx)), i1 = min(I1, ceil((max(ax, bx) + far) / sx)), j0 = max(J0, r0 + floor((min(ay, by) - far) / sy)), j1 = min(J1, r0 + ceil((max(ay, by) + far) / sy)); for (let j = j0; j <= j1; j++) { const y = (j - r0 + .5) * sy - ay; for (let i = i0, o = j * W + i0; i <= i1; i++, o++) { const x = (i + .5) * sx - ax; let t = (x * ex + y * ey) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = x - ex * t, w = y - ey * t, q = u * u + w * w; if (q < tmp[o]) tmp[o] = q; } } }
    // inside or outside, line by line
    for (let j = J0; j <= J1; j++) { const y = (j - r0 + .5) * sy, X = []; for (let k = 0; k < n; k++) { const [ax, ay] = P[k], [bx, by] = P[(k + 1) % n]; if (ay > y !== by > y) X.push(ax + (bx - ax) * (y - ay) / (by - ay)); } X.sort((a, b) => a - b); let q = 0; for (let i = I0, o = j * W + I0; i <= I1; i++, o++) { const x = (i + .5) * sx; while (q < X.length && X[q] < x) q++; const e = min(far, sqrt(tmp[o])), v = (q & 1 ? e : -e) + grow; if (v > -R) put(o, v); } }
  }
  const out = new Uint8ClampedArray(N * 4), [a, b, c] = D, [t, l] = ID, k = 127 / R; for (let i = 0, o = 0; i < N; i++, o += 4) { out[o] = 128 + a[i] * k; out[o + 1] = 128 + b[i] * k; out[o + 2] = 128 + c[i] * k; out[o + 3] = (t[i] + l[i] * 8) * 4; } return out;
}
