// The rider as others see him: a figure of its own with twenty-two joints. The walking comes from Stride (vendor/langkah.js, MIT), fetched the first time it is wanted.
import { T, L_WORLD, uberMaterial, depthMaterial } from './gfx.js';
import { Batch, VA } from './kit.js';
import { unpack, merge } from './bikes.js';

const DIR = new URL('../assets/', import.meta.url).href, C0 = [0, 0, 0, 0], NO = [-1, -1, -1, -1], ID = new T.Matrix4();
let get = null; // both halves, fetched once
export const ambil = () => get ??= Promise.all([fetch(DIR + 'ojol.json').then(r => { if (!r.ok) throw new Error('ojol ' + r.status); return r.json(); }), fetch(DIR + 'langkah.json').then(r => { if (!r.ok) throw new Error('langkah ' + r.status); return r.json(); }), import('../vendor/langkah.js')]).catch(e => { get = null; throw e; });
export const NJ = 22;
// joints as the skeleton counts them, seen from behind: left is -x here
export const JN = { hip: 0, sp0: 1, sp1: 2, sp2: 3, neck: 4, head: 5, colL: 6, armL: 7, foreL: 8, handL: 9, upL: 10, legL: 11, footL: 12, toeL: 13, colR: 14, armR: 15, foreR: 16, handR: 17, upR: 18, legR: 19, footR: 20, toeR: 21 };
export const UP = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20];

const geo = k => { const u = unpack(k), bytes = s => { const r = atob(s), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }, b = bytes(k.b), X = u.attr.aX[0]; for (let i = 0; i < u.n; i++) X[i * 4 + 3] = b[i]; const g = merge([u]); g.setAttribute('aJ', new T.BufferAttribute(bytes(k.j), 4, false)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.3); return g; };
// how he walks: loose in the hips, the shoulders rolling against them, his weight over one shoe and then the other. As big as a tired rider's walk, a little over what a gait lab measures
export const GAYA = { sway: .75, walkRoll: .62, twist: .2, fluidity: .5, relax: .6, swagger: .3, expression: .6 };
export class Sosok {
  constructor(gfx, [mesh, motion, lib]) {
    this.g = gfx; this.v = { value: new Float32Array(NJ * 12) }; const mat = this.mat = uberMaterial({ name: 'ojol', vehicle: true, rig: this.v }), dep = depthMaterial({ rig: this.v }); this.b = new Batch(gfx, geo(mesh.near), mat, L_WORLD, VA, 1, dep); this.b.R = 1e4;
    this.S = lib.buat(motion, { handling: .55, style: GAYA }); this.lib = lib; this.raw = new Float32Array(NJ * 12); this.rest = this.S.rest.map(([x, y, z]) => new T.Vector3(-x, y, -z)); this.A = [.1, .5, .15, .3]; this.B = [.05, .3, .1, .5]; this.m = new T.Matrix4(); this.still();
  }
  // joints where they stand in the mould
  still() { const v = this.v.value; v.fill(0); for (let i = 0; i < NJ; i++) v[i * 12] = v[i * 12 + 5] = v[i * 12 + 10] = 1; }
  // from the walker's space (forward +z, left +x) to ours (forward -z, left -x)
  walk(out = this.v.value) { const r = this.S.rows(this.raw); for (let i = 0; i < r.length; i += 12) { out[i] = r[i]; out[i + 1] = -r[i + 1]; out[i + 2] = r[i + 2]; out[i + 3] = -r[i + 3]; out[i + 4] = -r[i + 4]; out[i + 5] = r[i + 5]; out[i + 6] = -r[i + 6]; out[i + 7] = r[i + 7]; out[i + 8] = r[i + 8]; out[i + 9] = -r[i + 9]; out[i + 10] = r[i + 10]; out[i + 11] = -r[i + 11]; } return out; }
  colour(coat, lid) { for (let i = 0; i < 3; i++) { this.A[i] = coat[i]; this.B[i] = lid[i]; } }
  draw(m) { const b = this.b; b.begin(); b.push(m.elements, this.A, this.B, C0, NO); b.mark(); b.end(); }
  hide() { this.b.begin(); this.b.end(); }
}
void ID;
