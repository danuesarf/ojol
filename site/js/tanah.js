// What covers the ground, cell by cell: street, water, paving, bare soil, building. Two bytes a cell for the whole town, and for the graphics chip only the stretch
// round the rider: a sheet of a thousand cells either way that wraps round, so that riding on only ever renews its far edge.
import { T } from './gfx.js';
import { LAND } from './ground.js';

export const CX = 3729.92 / 1536, CZ = 4875.49 / 2048, X0 = -2200.9, Z0 = -2564.48; // one cell in metres, and where the count begins
const N = 1024, STEP = 64, SOLID = 0x1000, H = N / 2;
// north of here everything is Gading Serpong and Alam Sutera (tools/utara_export.py says the same)
export const utara = (x, z) => z < -2190 || x > 930 && z < -1960;
const IU = Math.ceil((930 - X0) / CX - .5), JU = Math.ceil((-2190 - Z0) / CZ - .5), JV = Math.ceil((-1960 - Z0) / CZ - .5); // the same line in cells
// 1 street, 2 water, 4 paving, 8 bare soil, 16 building
const WHAT = new Uint8Array(8192); for (let v = 0; v < 8192; v++) { const b = v >> 8 & 15; WHAT[v] = ((v & 15) > 7 ? 1 : 0) | ((v >> 4 & 15) > 7 ? 2 : 0) | (b > 10 ? 4 : b > 4 ? 8 : 0) | (v & SOLID ? 16 : 0); }

export class Tanah {
  constructor() { this.P = [null, null]; this.px = null; this.ci = this.cj = 1e9; this.t = null; }
  // a picture of the ground (red street, green water, blue paving), read strip by strip so that it never lies there twice in full. k: 0 the south, 1 the north
  part(k, im, rect) {
    const w = im.width, h = im.height, d = new Uint16Array(w * h), S = 256, c = document.createElement('canvas'); c.width = w; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), q = v => (v + 8) / 17 | 0;
    for (let y = 0; y < h; y += S) { const n = Math.min(S, h - y); g.drawImage(im, 0, y, w, n, 0, 0, w, n); const a = g.getImageData(0, 0, w, n).data; for (let i = 0, o = y * w, e = w * n; i < e; i++) d[o + i] = q(a[i * 4]) | q(a[i * 4 + 1]) << 4 | q(a[i * 4 + 2]) << 8; } c.width = c.height = 1;
    return this.P[k] = { d, w, h, i: Math.round((rect[0] - X0) / CX), j: Math.round((rect[1] - Z0) / CZ) };
  }
  at(x, z) { const p = this.P[utara(x, z) ? 1 : 0]; if (!p) return 0; const i = Math.floor((x - X0) / CX) - p.i, j = Math.floor((z - Z0) / CZ) - p.j; return i < 0 || j < 0 || i >= p.w || j >= p.h ? 0 : WHAT[p.d[j * p.w + i]]; }
  // something was built here. l: flat list of corners x, z
  build(l) {
    const n = l.length; let z0 = 1e9, z1 = -1e9; for (let k = 1; k < n; k += 2) { z0 = Math.min(z0, l[k]); z1 = Math.max(z1, l[k]); } const a = Math.floor((z0 - Z0) / CZ), b = Math.floor((z1 - Z0) / CZ), X = this.X_ ??= [];
    for (let j = a; j <= b; j++) {
      const z = Math.min(z1 - .01, Math.max(z0 + .01, Z0 + (j + .5) * CZ)); X.length = 0; for (let k = 0; k < n; k += 2) { const m = (k + 2) % n, p = l[k + 1], q = l[m + 1]; if (p > z !== q > z) X.push(l[k] + (l[m] - l[k]) * (z - p) / (q - p)); } X.sort((p, q) => p - q);
      for (const P of this.P) { if (!P || j < P.j || j >= P.j + P.h) continue; const o = (j - P.j) * P.w - P.i; for (let k = 0; k + 1 < X.length; k += 2) { const i0 = Math.max(P.i, Math.ceil((X[k] - X0) / CX - 1)), i1 = Math.min(P.i + P.w - 1, Math.floor((X[k + 1] - X0) / CX)); for (let i = i0; i <= i1; i++) P.d[o + i] |= SOLID; } }
    }
  }
  box([x, z, w, d, deg]) { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), l = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) l.push(x + (c * u * w - s * v * d) / 2, z + (s * u * w + c * v * d) / 2); this.build(l); }

  // ---- the sheet for the chip
  sheet() {
    this.px = new Uint8Array(N * N * 4); const t = this.t = new T.DataTexture(this.px, N, N, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.unpackAlignment = 1; LAND.tLand.value = t; LAND.uLand.value.set(X0, Z0, 1 / (N * CX), 1 / (N * CZ));
  }
  // cells i0 up to i1, j0 up to j1, each to its place on the sheet
  ink(i0, i1, j0, j1) {
    const px = this.px, M = N - 1, run = (P, a, b, j) => { let o = ((j & M) * N) * 4; const q = P && j >= P.j && j < P.j + P.h, r = q ? (j - P.j) * P.w - P.i : 0; for (let i = a; i < b; i++) { const v = q && i >= P.i && i < P.i + P.w ? P.d[r + i] : 0, k = o + (i & M) * 4; px[k] = (v & 15) * 17; px[k + 1] = (v >> 4 & 15) * 17; px[k + 2] = (v >> 8 & 15) * 17; px[k + 3] = 255; } };
    const [S, U] = this.P; for (let j = j0; j < j1; j++) { if (j < JU) run(U, i0, i1, j); else if (j >= JV) run(S, i0, i1, j); else { const m = Math.min(i1, Math.max(i0, IU)); run(S, i0, m, j); run(U, m, i1, j); } }
  }
  // keep the middle of the sheet near him. all: at once, wherever he is. Otherwise one strip a time
  follow(x, z, gfx, all) {
    const i = Math.round((x - X0) / CX / STEP) * STEP, j = Math.round((z - Z0) / CZ / STEP) * STEP, di = i - this.ci, dj = j - this.cj; if (!di && !dj) return; if (all || Math.abs(di) > 256 || Math.abs(dj) > 256) { this.ci = i; this.cj = j; this.ink(i - H, i + H, j - H, j + H); this.t.needsUpdate = true; return; }
    if (di) { const s = Math.sign(di), a = s > 0 ? this.ci + H : this.ci - H - STEP; this.ci += s * STEP; this.ink(a, a + STEP, this.cj - H, this.cj + H); gfx.strip(this.t, a & N - 1, 0, STEP, N, N); }
    else { const s = Math.sign(dj), a = s > 0 ? this.cj + H : this.cj - H - STEP; this.cj += s * STEP; this.ink(this.ci - H, this.ci + H, a, a + STEP); gfx.strip(this.t, 0, a & N - 1, N, STEP, N); }
  }
}
