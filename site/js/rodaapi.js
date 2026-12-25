// The disc when it is hot: tongues of fire swept back round its rim, and the way it came, burning
import { T, V3, smooth } from './gfx.js';
import { VAR, KUAT, jala, bentuk } from './sihir.js';
import { RAMP, LIB, seragam, warna } from './api.js';
import { JEJAK } from './cakra.js';

const SAMA = 'vW=p; vS0=vec3(0.); vS1=vec3(0.);', v4 = (a = 0, b = 0, c = 0, d = 0) => ({ value: new T.Vector4(a, b, c, d) });
const roda_ = (() => { let g = null; return () => { if (g) return g; const M = 72, E = 5, p = [], ix = []; for (let j = 0; j <= M; j++) for (let e = 0; e <= E; e++) p.push(j / M, e / E, 0); for (let j = 0; j < M; j++) for (let e = 0; e < E; e++) { const b = j * (E + 1) + e, c = b + E + 1; ix.push(b, c, c + 1, b, c + 1, b + 1); } return g = bentuk({ position: [p, 3] }, ix); }; })();
const pita_ = (() => { let g = null; return () => { if (g) return g; const p = [], ix = []; for (let j = 0; j < JEJAK; j++) for (const s of [-1, 0, 1]) p.push(j, s, 0); for (let j = 0; j < JEJAK - 1; j++) for (const s of [0, 1]) { const b = j * 3 + s, c = b + 3; ix.push(b, c, c + 1, b, c + 1, b + 1); } return g = bentuk({ position: [p, 3] }, ix); }; })();
// uO: middle, heat; uT: time, how far it has turned, radius, how fast it turns (0..1); uN: axle, uA: one spoke
const V_RODA = `uniform vec4 uO,uT; uniform vec3 uN,uA; ${VAR} varying vec3 vE; void main(){ float a=position.x*6.28318530718,s=position.y,R=uT.z,r=R*(.52+(.50+.62*uO.w)*s); vec3 B=cross(uN,uA); vec3 p=uO.xyz+(uA*cos(a)+B*sin(a))*r+uN*R*.13*s*s*sin(a*5.+uT.x*23.)*uT.w; vE=vec3(position.x,s,r/R); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const F_RODA = LIB + `uniform vec4 uO,uT; varying vec3 vE; void main(){ float t=uT.x,s=vE.y,H=uO.w; ${KUAT} float th=vE.x-uT.y*.159155*.35+s*s*.17*(.4+uT.w); vec3 g=api(vec2(th*2.,s*.34-t*.55)),f=api(vec2(th*5.+(g.r-.5)*.30,s*.62-t*1.25+(g.g-.5)*.16)); float L=.16+.84*H*(.30+.95*g.r*g.r),e=s/max(L,.02),lid=smoothstep(.42,.84,f.g*.50+f.r*.36+.60*(1.-e))*smoothstep(1.25,.55,e),ur=smoothstep(.35,.95,f.b)*smoothstep(1.5,.2,e)*.55,dl=smoothstep(.0,.10,s),gl=exp(-s*7.)*.42;
    float h=(lid*(.40+.60*(1.-min(e,1.)))+ur*.40)*(.45+.60*H); keluar(bara(h)*kuat*(.15+.60*h*h)+uG[1]*gl*kuat*.30*H,(max(lid*.92,max(ur,gl*.8)))*dl*smoothstep(.03,.30,H)); }`;
const V_PITA = `uniform vec4 uP[${JEJAK}],uB[${JEJAK}]; uniform vec4 uT; ${VAR} varying vec4 vE; void main(){ int i=int(position.x+.5); vec4 q=uP[i],b=uB[i]; vec3 p=q.xyz+b.xyz*position.y; vE=vec4(position.x/${(JEJAK - 1).toFixed(1)},position.y,b.w,q.w); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const F_PITA = LIB + `uniform vec4 uT; varying vec4 vE; void main(){ float t=uT.x,u=vE.x,v=abs(vE.y),K=vE.w; if(K<.02) discard; ${KUAT} vec3 g=api(vec2(vE.y*.22+.3,vE.z*.24+t*.16)),f=api(vec2(vE.y*.46+(g.r-.5)*.24,vE.z*.52+t*.34+(g.g-.5)*.16)); float n=f.r*.42+f.g*.40+g.r*.18,tp=smoothstep(.55,.97,v),k=1.-u; float isi=smoothstep(.36+.62*u,.70+.42*u,n+.22*k+.20*tp),pg=(.26+.74*tp)*isi*smoothstep(1.,.80,v+(1.-n)*.10); float ur=smoothstep(.45,.95,f.b)*k*.6; float h=clamp((.30+.55*k*k+.32*tp*k)*(.55+.75*n)*K,0.,1.); float a=max(pg*(.30+.70*k),ur*(.3+.7*tp))*K*smoothstep(0.,.05,u+.02); keluar(bara(h)*kuat*(.16+.62*h*h),a*.92); }`;
export class NyalaCakra {
  constructor(g, A) { this.u = seragam(A, { uN: { value: V3(0, 0, 1) }, uA: { value: V3(1, 0, 0) } }); this.m = jala(g, 'rodaApi', roda_(), this.u, V_RODA, F_RODA, 65); this.uP = seragam(A, { uP: { value: Array.from({ length: JEJAK }, () => new T.Vector4()) }, uB: { value: Array.from({ length: JEJAK }, () => new T.Vector4()) } }); this.p = jala(g, 'pitaApi', pita_(), this.uP, V_PITA, F_PITA, 64.5); warna(this.u, RAMP.emas); warna(this.uP, RAMP.emas); }
  get meshes() { return [this.m, this.p]; }
  // c: the disc, sc: how big he is, O: where the scene has its middle, w: colours
  taruh(c, sc, O, t, w) {
    const u = this.u; if (w) { warna(u, w); warna(this.uP, w); } u.uO.value.set(c.C.x - O.x, c.C.y - O.y, c.C.z - O.z, c.panas); u.uT.value.set(t, c.sudut, c.besar * sc * .80, smooth(4, 32, c.w)); u.uN.value.copy(c.N); u.uA.value.copy(c.A); /* the flames go round on their own */ this.m.visible = c.panas > .04;
    let ada = 0; const P = this.uP.uP.value, B = this.uP.uB.value; if (c.nL > 2) for (let i = 0; i < JEJAK; i++) { const q = c.L[Math.min(i, c.nL - 1)]; P[i].set(q.x - O.x, q.y - O.y, q.z - O.z, i < c.nL - 1 ? q.k : 0); B[i].set(q.bx, q.by, q.bz, q.l % 64); ada = Math.max(ada, q.k); } P[0].x = c.C.x - O.x; P[0].y = c.C.y - O.y; P[0].z = c.C.z - O.z; this.uP.uT.value.set(t, 0, 0, 0); this.p.visible = ada > .03;
  }
  habis() { this.m.visible = this.p.visible = false; }
}
