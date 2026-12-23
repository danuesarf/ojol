// The city after dark, what the eye sees of a light: a halo round every lamp and every headlight, red trailing behind the brakes, and the beam each vehicle
// throws on the road ahead of it. What the street lamps do to the ground is painted on the sheet in shade.js. Two draws, and none at all by day.
import { DEV } from './device.js';
import { T, U, L_WORLD, smooth } from './gfx.js';
import { Batch, Loose } from './kit.js';
import { LAMP } from './shade.js';

const HALO = 130, BEAM = 40, FAR = 330;
const WARM = [1, .80, .50], WHITE = [1, .95, .86], BULB = [1, .80, .52], RED = [1, .085, .03];

export class Malam {
  constructor(game) {
    this.g = game; const gfx = game.g, quad = () => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); q.setAttribute('aE', new T.BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)); q.setIndex([0, 1, 3, 0, 3, 2]); return q; }, add = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
    const make = (m, cap, order) => { const B = DEV.safe ? new Loose(gfx, quad(), m, L_WORLD, ['iA', 'iB'], cap, null, 0) : new Batch(gfx, quad(), m, L_WORLD, ['iA', 'iB'], cap); B.mesh.renderOrder = order; return B; };
    // halos: always turned to the eye, and drawn a little nearer than they are, so that the lamp's own housing does not cut them in half. iA: where, how big. iB: colour, how much of a streak
    this.uA = { value: 1 }; this.halo = make(new T.ShaderMaterial({ ...add, uniforms: { uA: this.uA }, vertexShader: 'attribute vec2 aE; attribute vec4 iA,iB; varying vec2 vE; varying vec4 vC; uniform float uA; void main(){ vE=aE; vC=iB; vec4 v=viewMatrix*vec4(iA.xyz,1.); float l=length(v.xyz); vec4 p=projectionMatrix*vec4(v.xyz*(1.-min(1.1/l,.5)),1.); p.xy+=aE*iA.w*vec2((1.+iB.w)/uA,1.)*p.w; gl_Position=p; }', fragmentShader: 'varying vec2 vE; varying vec4 vC; void main(){ vec2 e=vE*vec2(1.+vC.w,1.); float r=length(e); if(max(abs(vE.x),abs(vE.y))>.999||r>1.&&vC.w<.01) discard; float g=(exp(-r*r*26.)*1.1+exp(-r*6.5)*.42)*smoothstep(1.,.35,r)+vC.w*.30*exp(-abs(e.y)*34.)*exp(-abs(e.x)*2.2)*smoothstep(1.,.5,abs(vE.x)); gl_FragColor=vec4(vC.rgb*g,1.); }' }), HALO, 60);
    // beams on the road. iA: where they start, which way. iB: half across, how long, how bright
    this.beam = make(new T.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5, vertexShader: 'attribute vec2 aE; attribute vec4 iA,iB; varying vec2 vE; varying float vC; void main(){ vE=vec2(aE.x,aE.y*.5+.5); vC=iB.z; float c=cos(iA.w),s=sin(iA.w); vec2 q=vec2(aE.x*iB.x,vE.y*iB.y); gl_Position=projectionMatrix*viewMatrix*vec4(iA.x+q.x*c+q.y*s,iA.y,iA.z+q.x*s-q.y*c,1.); }', fragmentShader: 'varying vec2 vE; varying float vC; void main(){ float v=vE.y,w=vE.x/(.26+.74*v); float a=smoothstep(0.,.09,v)*exp(-v*2.7)*exp(-w*w*3.4)*smoothstep(1.,.66,v)*smoothstep(1.,.8,abs(vE.x)); gl_FragColor=vec4(vec3(1.,.93,.80)*(a*vC),1.); }' }), BEAM, 53);
    this.posts = []; this.t = 9; this.I = new T.Matrix4().elements; this.a = [0, 0, 0, 0]; this.b = [0, 0, 0, 0];
  }
  put(B, x, y, z, w, p, q, r, s) { const a = this.a, b = this.b; a[0] = x; a[1] = y; a[2] = z; a[3] = w; b[0] = p; b[1] = q; b[2] = r; b[3] = s; if (DEV.safe) B.push(0, a, b); else B.push(this.I, a, b); }
  // the lamp posts in sight, looked up twice a second
  look(R) { const L = this.posts; L.length = 0; for (const t of this.g.city.tiles.values()) { if (Math.hypot(t.p.x - R.x, t.p.z - R.z) > FAR + 120) continue; for (const e of t.it) { const q = LAMP[e.t]; if (q?.k) L.push({ q, x: e.x, y: e.y || 0, z: e.z, s: Math.sin(e.r), c: Math.cos(e.r) }); } } }
  draw(R, dt, game) {
    const H = this.halo, P = this.beam, n = smooth(.10, .75, U.uNight.value); H.begin(); P.begin(); if (n < .01) { H.end(); P.end(); return; } if ((this.t += dt) > .5 || this.x0 === undefined || Math.hypot(R.x - this.x0, R.z - this.z0) > 60) { this.t = 0; this.x0 = R.x; this.z0 = R.z; this.look(R); }
    this.uA.value = game.g.cam.aspect; const V = game.g.cam.matrixWorld.elements, ex = V[12], ey = V[13], ez = V[14], fx = -V[8], fz = -V[10], wet = U.uWet.value, big = d => .011 + .62 / Math.max(4, d);
    for (const e of this.posts) { const dx = e.x - ex, dz = e.z - ez, d = Math.hypot(dx, dz); if (d > FAR || dx * fx + dz * fz < -4) continue; const q = e.q, k = n * q.k * (1 - .45 * d / FAR); for (const [o, h] of q.h) { const x = e.x + e.s * o, z = e.z + e.c * o; this.put(H, x, e.y + h, z, big(Math.hypot(x - ex, h - ey, z - ez)) * 1.5 * (.6 + .4 * q.k), WARM[0] * k, WARM[1] * k, WARM[2] * k, 0); } }
    const S = this.near ??= []; S.length = 0; for (const v of game.traffic.list) if (v.far < 300 && v.f > -26 && !v.hide && v.kind !== '-' && v.c !== 'bike') S.push(v); S.sort((a, b) => a.far - b.far);
    for (const v of S) {
      const d = Math.hypot(v.x - ex, v.z - ez), sn = Math.sin(v.th + v.yaw), cs = Math.cos(v.th + v.yaw), to = (sn * (ex - v.x) - cs * (ez - v.z)) / d, moto = v.c === 'moto', high = v.c === 'truck' || v.c === 'bus', off = v.loose && v.loose.t > 3 || v.stay > 1e6, on = off ? 0 : n, y = v.y + (moto ? .92 : high ? .95 : .68), L = v.len / 2, w = moto ? 0 : v.wid * .37, far = 1 - .5 * d / 300, led = v.seed < .62;
      if (to > -.05 && on) { const k = on * far * smooth(-.05, .55, to) * (moto ? .8 : 1), C = led ? WHITE : BULB, s = big(d) * 1.35, x = v.x + sn * L, z = v.z - cs * L; if (moto || d > 95) this.put(H, x, y, z, s * (moto ? 1 : 1.35), C[0] * k, C[1] * k, C[2] * k, d < 60 && wet > .3 ? .8 : .35); else for (const g of [-w, w]) this.put(H, x + cs * g, y, z + sn * g, s, C[0] * k, C[1] * k, C[2] * k, .35); }
      if (to < .05) { const k = (off ? .25 : 1) * n * far * smooth(.05, -.5, to) * (v.brake ? 1.5 : .62), s = big(d) * (v.brake ? 1.15 : .85), x = v.x - sn * L, z = v.z + cs * L; if (moto || d > 80) this.put(H, x, y - .08, z, s * (moto ? .9 : 1.25), RED[0] * k, RED[1] * k, RED[2] * k, 0); else for (const g of [-w, w]) this.put(H, x + cs * g, y, z + sn * g, s, RED[0] * k, RED[1] * k, RED[2] * k, 0); }
      if (on && d < 150) this.put(P, v.x + sn * L, v.y + .03, v.z - cs * L, v.th + v.yaw, moto ? 1.9 : 3.1, moto ? 12 : 18, on * smooth(150, 95, d) * (moto ? .22 : .32), 0);
    }
    H.end(); P.end();
  }
}
