// The rider as others see him: a figure of its own with twenty-two joints, in a jacket cut, sewn and painted by tools/orang/ojolku.py. The walking comes from Stride (vendor/langkah.js, MIT), fetched the first time it is wanted.
import { ruas, NR, lipatan } from './naung.js';
import { T, L_WORLD, uberMaterial, depthMaterial, tex, texArray } from './gfx.js';
import { DEV } from './device.js';
import { Batch, VA } from './kit.js';

const DIR = new URL('../assets/', import.meta.url).href, C0 = [0, 0, 0, 0], NO = [-1, -1, -1, -1], ID = new T.Matrix4();
let get = null; // all of it, fetched once
export const bytes = s => { const r = atob(s), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; };
export const pic = async (f, small) => { const b = await (await fetch(DIR + f)).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; try { const i = await createImageBitmap(b, o); return small ? await createImageBitmap(i, { resizeWidth: i.width >> 1, resizeHeight: i.height >> 1, resizeQuality: 'medium', ...o }) : i; } catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };
const json = f => fetch(DIR + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
export const ambil = () => get ??= Promise.all([json('ojolku.json'), json('langkah.json'), import('../vendor/langkah.js'), pic('ojolku_a.webp', DEV.safe || DEV.lite), pic('ojolku_r.webp', DEV.safe || DEV.lite), pic('ojolku_b.webp', DEV.safe || DEV.lite), pic('kain.webp')]).catch(e => { get = null; throw e; });
let kd = null; export const kainDet = i => kd ??= { value: texArray(i, { aniso: 4 }) }; // weaves, grains and pores, one for everybody
export const NJ = 22;
// joints as the skeleton counts them, seen from behind: left is -x here
export const JN = { hip: 0, sp0: 1, sp1: 2, sp2: 3, neck: 4, head: 5, colL: 6, armL: 7, foreL: 8, handL: 9, upL: 10, legL: 11, footL: 12, toeL: 13, colR: 14, armR: 15, foreR: 16, handR: 17, upR: 18, legR: 19, footR: 20, toeR: 21 };
export const UP = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20];

// a figure as tools/orang packs it: places and normals, the sheet, three joints a corner, what it is made of and how loose it hangs. Two levels of detail out of the same corners
export function bentuk(k) {
  const P = new Uint16Array(bytes(k.p).buffer), Q = new Int8Array(bytes(k.q).buffer), U = new Uint16Array(bytes(k.u).buffer), Jn = bytes(k.j), Wt = bytes(k.w), X = bytes(k.x), F = k.f ? bytes(k.f) : null, n = k.n, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), aC = new Uint8Array(n * 4).fill(255), aM = new Uint8Array(n * 4), aX = new Uint8Array(n * 4), aJ = new Uint8Array(n * 4), Dl = k.d ? new Int8Array(bytes(k.d).buffer) : null, aD = Dl ? new Int8Array(n * 4) : null, xs = k.d ? 3 : 2;
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = k.lo[c] + P[i * 3 + c] / 65535 * (k.hi[c] - k.lo[c]); nor[i * 4 + c] = Q[i * 3 + c]; } aM[i * 4] = X[i * xs + 1]; if (F) aM[i * 4 + 3] = F[i]; if (Dl) { aM[i * 4 + 2] = X[i * xs + 2]; for (let c = 0; c < 3; c++) aD[i * 4 + c] = Dl[i * 3 + c]; } aX[i * 4] = X[i * xs]; aX[i * 4 + 3] = Jn[i * 3]; aJ[i * 4] = Jn[i * 3 + 1]; aJ[i * 4 + 1] = Jn[i * 3 + 2]; aJ[i * 4 + 2] = Wt[i * 2]; aJ[i * 4 + 3] = Wt[i * 2 + 1]; }
  const jadi = (at, I) => { const g = new T.BufferGeometry(); for (const a in at) g.setAttribute(a, at[a]); g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.4); return g; };
  const at = { position: new T.BufferAttribute(pos, 3), normal: new T.BufferAttribute(nor, 4, true), uv: new T.BufferAttribute(U, 2, true), aC: new T.BufferAttribute(aC, 4, true), aM: new T.BufferAttribute(aM, 4), aX: new T.BufferAttribute(aX, 4), aJ: new T.BufferAttribute(aJ, 4), ...(aD ? { aD: new T.BufferAttribute(aD, 4, true) } : {}) }, I = [k.i, k.l, ...(k.m ? [k.m] : [])].map(q => new T.BufferAttribute(new Uint16Array(bytes(q).buffer), 1)), out = I.map(q => jadi(at, q));
  if (k.kk) { /* the same with his hands closed */ const K = new Uint16Array(bytes(k.kk).buffer), p = new Uint16Array(bytes(k.kp).buffer), q = new Int8Array(bytes(k.kq).buffer), P2 = pos.slice(), N2 = nor.slice(); for (let i = 0; i < K.length; i++) for (let c = 0; c < 3; c++) { P2[K[i] * 3 + c] = k.lo[c] + p[i * 3 + c] / 65535 * (k.hi[c] - k.lo[c]); N2[K[i] * 4 + c] = q[i * 3 + c]; } const a2 = { ...at, position: new T.BufferAttribute(P2, 3), normal: new T.BufferAttribute(N2, 4, true) }; out.kepal = I.map(q => jadi(a2, q)); } return out;
}
// how he walks: loose in the hips, the shoulders rolling against them, his weight over one shoe and then the other. As big as a tired rider's walk, a little over what a gait lab measures
export const GAYA = { sway: .75, walkRoll: .62, twist: .2, fluidity: .5, relax: .6, swagger: .3, expression: .6 };
export class Sosok {
  constructor(gfx, [mesh, motion, lib, ia, ir, ib, ik]) {
    this.g = gfx; this.v = { value: new Float32Array(NJ * 12) }; this.lk = mesh.lk; const lipat = mesh.lk ? { b: tex(ib, { clamp: true, aniso: 2 }), kain: kainDet(ik), ks: mesh.ks, dm: mesh.dm, lk: this.lp = { value: new Float32Array(24) } } : null, mat = this.mat = uberMaterial({ name: 'ojol', vehicle: true, rig: this.v, orang: { ...(this.o = { a: tex(ia, { srgb: true, clamp: true, aniso: 8 }), r: tex(ir, { clamp: true, aniso: 4 }), topeng: 1, ...(lipat ? { lipat } : {}) }), kilau: this.kl = { value: new T.Vector4() }, kp: this.kp = { value: new Float32Array(NR * 8) } } }), dep = depthMaterial({ rig: this.v, lipat }); { const G = bentuk(mesh), n = DEV.lite && DEV.ram <= 4 ? 1 : 0; this.G = G[n]; this.B2 = [G[n], ...(G.kepal ? [G.kepal[n]] : [])].map(g => { const b = new Batch(gfx, g, mat, L_WORLD, VA, 1, dep); b.R = 1e4; return b; }); this.b = this.B2[0]; }
    this.S = lib.buat(motion, { handling: .55, style: GAYA }); this.lib = lib; this.raw = new Float32Array(NJ * 12); this.rest = this.S.rest.map(([x, y, z]) => new T.Vector3(-x, y, -z)); this.A = [.1, .5, .15, .3]; this.B = [.05, .3, .1, .5]; this.m = new T.Matrix4(); this.still();
  }
  // joints where they stand in the mould
  still() { const v = this.v.value; v.fill(0); for (let i = 0; i < NJ; i++) v[i * 12] = v[i * 12 + 5] = v[i * 12 + 10] = 1; }
  // from the walker's space (forward +z, left +x) to ours (forward -z, left -x)
  walk(out = this.v.value) { const r = this.S.rows(this.raw); for (let i = 0; i < r.length; i += 12) { out[i] = r[i]; out[i + 1] = -r[i + 1]; out[i + 2] = r[i + 2]; out[i + 3] = -r[i + 3]; out[i + 4] = -r[i + 4]; out[i + 5] = r[i + 5]; out[i + 6] = -r[i + 6]; out[i + 7] = r[i + 7]; out[i + 8] = r[i + 8]; out[i + 9] = -r[i + 9]; out[i + 10] = r[i + 10]; out[i + 11] = -r[i + 11]; } return out; }
  colour(coat, lid) { for (let i = 0; i < 3; i++) { this.A[i] = coat[i]; this.B[i] = lid[i]; } }
  // his hands: open, or closed to fists
  kepal(on) { const b = this.B2[on ? 1 : 0] || this.B2[0]; if (b === this.b) return; this.hide(); this.b = b; }
  get meshes() { return this.B2.map(b => b.mesh); }
  draw(m) { const b = this.b; ruas(this.v.value, this.rest, this.kp.value); if (this.lk) lipatan(this.v.value, this.lk, this.lp.value); b.begin(); b.push(m.elements, this.A, this.B, C0, NO); b.mark(); b.end(); }
  hide() { this.b.begin(); this.b.end(); }
}
void ID;
