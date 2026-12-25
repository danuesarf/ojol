// Fire out of the sky. A disc goes in front of the sun, falls into itself, and what is left of it comes down as a beam: gold, then blue, then violet, and at the end half a sun stands in the street.
// Everything is painted by formula out of two small pictures (assets/api.webp: tongues of flame stirred by a real current, and the threads between them; retak.webp: cracks). See tools/api
import { T, U, V3, FRAG_LIB, clamp, lerp, smooth, tex } from './gfx.js';
import { pic } from './sosok.js';
import { DEV } from './device.js';
import { PRE, VAR, KUAT, JAUH, jala, bentuk, URUT } from './sihir.js';

// from the outermost tongue to the white inside
export const RAMP = { emas: [[.34, .030, .002], [1, .17, .010], [1, .46, .045], [1, .84, .42]], biru: [[.010, .022, .32], [.022, .16, 1], [.09, .50, 1], [.62, .92, 1]], ungu: [[.14, .008, .30], [.34, .030, .95], [.66, .19, 1], [1, .74, 1]] };
let G_ = null; export const bahanApi = () => G_ ??= Promise.all([pic('api.webp'), pic('retak.webp'), pic('asap.webp')]).then(([a, r, s]) => ({ api: tex(a), retak: tex(r, { clamp: true }), asap: tex(s) })).catch(e => { G_ = null; throw e; });
const HEMAT = DEV.safe || DEV.lite, SAMA = 'vW=p; vS0=vec3(0.); vS1=vec3(0.);', v4 = (a = 0, b = 0, c = 0, d = 0) => ({ value: new T.Vector4(a, b, c, d) });
// uG: the four colours of it. bara: which of them, for something this hot. keluar: that colour, covering this much of what is behind it
export const LIB = `uniform sampler2D tApi; uniform vec3 uG[4],uG2[4]; vec3 bara(float h){ h=clamp(h,0.,1.); vec3 c=mix(uG[0],uG[1],smoothstep(0.,.40,h)); c=mix(c,uG[2],smoothstep(.36,.72,h)); return mix(c,uG[3],smoothstep(.70,1.,h)); } vec3 bara2(float h){ h=clamp(h,0.,1.); vec3 c=mix(uG2[0],uG2[1],smoothstep(0.,.40,h)); c=mix(c,uG2[2],smoothstep(.36,.72,h)); return mix(c,uG2[3],smoothstep(.70,1.,h)); } void keluar(vec3 c,float a){ a=clamp(a,0.,1.); if(a<.012) discard; gl_FragColor=vec4(c*a,a); } vec3 api(vec2 q){ return texture2D(tApi,q).rgb; }`;
export const warna = (u, a, b = a) => { for (let i = 0; i < 4; i++) { u.uG.value[i].set(...a[i]); u.uG2.value[i].set(...b[i]); } }, seragam = (A, o = {}) => ({ tApi: { value: A.api }, uG: { value: [0, 1, 2, 3].map(() => V3()) }, uG2: { value: [0, 1, 2, 3].map(() => V3()) }, uO: v4(), uT: v4(), uK: v4(), ...o }), campur = (a, b, k) => a.map((q, i) => q.map((x, j) => lerp(x, b[i][j], k)));
const petak = (nx, ny) => { const p = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(i / nx * 2 - 1, j / ny, 0); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const b = j * (nx + 1) + i, c = b + nx + 1; ix.push(b, b + 1, c + 1, b, c + 1, c); } return bentuk({ position: [p, 3] }, ix); };

// ---------------------------------------------------------------- the beam. It stands upright and always turns to whoever looks; uK: half width, height, how much below the ground, -
const TEGAK = `uniform vec4 uO,uT,uK; ${VAR} varying vec2 vE; void main(){ vec3 z=cameraPosition-uO.xyz; z.y=0.; z=normalize(z+vec3(1e-4,0.,0.)); vec3 x=normalize(cross(vec3(0.,1.,0.),z)); vE=vec2(position.x*uK.x,position.y*uK.y-uK.z); vec3 p=uO.xyz+x*vE.x+vec3(0.,vE.y,0.)+z*uK.w; ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
// uT: time, how wide it is open (0..1), how high up it still is (the head of it, in metres), how much of the second colour
const F_SINAR = LIB + `uniform vec4 uO,uT,uK; varying vec2 vE; void main(){ float t=uT.x,x=vE.x,y=vE.y,b=uT.y; if(y<uT.z) discard; ${KUAT}
    vec3 g=api(vec2(x*.115+.13*sin(y*.21-t*1.7),y*.052+t*1.15)); vec2 d=g.rg-.5; vec3 f=api(vec2(x*.21+d.x*.22+.31,y*.083+t*1.9+d.y*.12)),h=api(vec2(x*.47-d.y*.20,y*.150+t*2.9+d.x*.10));
    float kaki=exp(-max(y,0.)*.62),R=b*(.86+.70*kaki)*(1.+.9*d.x),e=abs(x+.10*sin(y*.9-t*17.)*b)/max(R,.02),isi=smoothstep(1.30,.10,e),lid=smoothstep(.42,.86,f.r*.50+f.g*.42+isi*.62-.34*e)*smoothstep(1.75,.9,e),ur=smoothstep(.25,.95,h.b)*smoothstep(1.45,.35,e);
    float c=x-.045*sin(y*1.9-t*31.)*b-.02*sin(y*5.+t*47.),inti=exp(-pow(abs(c)/(.080*b+.004),1.7)),sela=exp(-abs(x)/(.26*b+.01));
    float pn=lid*(.30+.42*isi*(.45+1.1*(f.g-.25)))+ur*.26+sela*.34+inti; vec3 k=mix(bara(pn),bara2(pn),uT.w*smoothstep(.45,.75,g.g+.25*e-.12));
    float a=max(max(lid*(.80+.2*isi),ur*.75*lid+ur*.25),max(inti,sela*.75)); float mk=smoothstep(uT.z,uT.z+1.2,y); a*=uT.z>0.?mk:1.; keluar(k*kuat*(.16+.36*pn*pn+1.3*inti+.26*ur),a); }`;
// the crown where it goes into the ground: tongues that are thrown outwards and up. uT: time, how big, how hot it still is, second colour
const F_MAHKOTA = LIB + `uniform vec4 uO,uT,uK; varying vec2 vE; void main(){ float t=uT.x,s=max(uT.y,.01); vec2 p=vec2(vE.x,max(vE.y,0.)*1.18)/s; float r=length(p),th=atan(p.y,p.x); ${KUAT} vec3 g=api(vec2(th*.31,r*.17-t*.85)); vec2 d=g.rg-.5; vec3 f=api(vec2(th*.62+d.x*.20+.2,r*.30-t*1.55+d.y*.2)),h=api(vec2(th*.95+d.y*.2,r*.42-t*2.2));
    float up=.72+.45*pow(abs(sin(th)),1.4),R=(.78+.95*g.r)*up,e=r/R,isi=smoothstep(1.,.05,e),lid=smoothstep(.40,.82,f.r*.55+f.g*.35+isi*.60-.42*e)*smoothstep(1.55,.85,e),ur=smoothstep(.3,.95,h.b)*smoothstep(1.3,.4,e); float pn=(lid*(.26+.58*isi)+ur*.26*lid+.60*exp(-r*3.0))*uT.z; vec3 k=mix(bara(pn),bara2(pn),uT.w*smoothstep(.35,.7,g.g+.2*e)); keluar(k*kuat*(.17+.34*pn*pn+1.0*exp(-r*r*7.)*uT.z),max(lid*(.62+.38*isi),exp(-r*r*5.))*smoothstep(0.,.25,uT.z)*smoothstep(-.02,.10,vE.y+.06)); }`;
// ---------------------------------------------------------------- the ground under it: scorched, split, the splits glowing, its light on the street; later a bowl of embers that goes cold
// uT: time, how far out the cracks have got (0..1), how hot they are, how much light falls on the street round it. uK: radius, the bowl (0..1), how scorched, how wet
const F_TANAH = LIB + `uniform sampler2D tRetak; uniform vec4 uO,uT,uK; varying vec2 vE; void main(){ float R=uK.x,r=length(vE)/R,t=uT.x; ${KUAT} float cs=cos(uO.w),sn=sin(uO.w); vec2 q=mat2(cs,-sn,sn,cs)*vE/R; vec3 k=texture2D(tRetak,q*.5+.5).rgb; float n=texture2D(tNoi,vW.xz*.23).r*.6+texture2D(tNoi,vW.xz*.71+.4).r*.4; vec3 g=api(q*.55+.02*t);
    float ada=smoothstep(uT.y+.03,uT.y-.10,k.r)*step(r,1.),pa=uT.z*(1.-.55*k.r)*(.82+.18*sin(t*13.+k.r*30.)),gr=k.g*ada,ha=k.b*ada*(1.-smoothstep(.75,1.,r));
    float gos=uK.z*smoothstep(1.,.25,r+(n-.5)*.7)*(.55+.45*smoothstep(.35,.65,n)); vec3 c=vec3(.012,.010,.009)*(uAmbU*1.2+uSunCol*.5+.1); float a=gos*.86;
    float mk=uK.y*smoothstep(.40,.26,r+(n-.5)*.10),lv=smoothstep(.35,.95,g.b*.9+(1.-abs(g.r*2.-1.))*.42+.30*uT.z); vec3 lava=bara(uT.z*(.30+.75*lv)*(1.1-.9*r))*kuat*uT.z*(.10+.75*lv*lv); c=mix(c,lava+vec3(.010),mk); a=max(a,mk*.96);
    float br=clamp(gr*1.25,0.,1.); vec3 rk=bara(clamp(pa*(.45+.75*gr),0.,1.))*kuat*pa*(.35+1.25*gr*gr); c=mix(c,rk,br); a=max(a,br*smoothstep(.02,.55,pa)); vec3 gl=bara(.36+.30*pa)*kuat*ha*ha*pa*.42; c+=gl/max(a,.25); a=max(a,min(1.,ha*ha*pa*.85));
    vec2 l=normalize(cameraPosition.xz-uO.xz); vec2 w=vW.xz-uO.xz; float al=dot(w,l),pr=abs(w.x*l.y-w.y*l.x),alur=exp(-pr*pr/(.10+.05*max(al,0.)))*smoothstep(-.4,.5,al)*exp(-max(al,0.)/(R*.30))*(.45+.9*n)*uK.w; float kol=exp(-length(w)/(R*.17))*.85+exp(-length(w)/(R*.42))*.22; vec3 cah=bara(.52)*kuat*uT.w*(kol*.55+alur*.85); float ac=clamp(uT.w*(kol*.62+alur*.70),0.,1.)*smoothstep(1.25,.8,r); c=(c*a+cah*(1.-a*.5))/max(a+ac*(1.-a),.02); a=a+ac*(1.-a); keluar(c,a); }`;
const DATAR = `uniform vec4 uO,uT,uK; ${VAR} varying vec2 vE; void main(){ vE=position.xz*uK.x*1.25; vec3 p=uO.xyz+vec3(vE.x,.028,vE.y); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export class Tanah {
  constructor(g, A) { const G = bentuk({ position: [[-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3] }, [0, 2, 1, 0, 3, 2]); this.u = seragam(A, { tRetak: { value: A.retak } }); this.m = jala(g, 'tanahApi', G, this.u, DATAR, F_TANAH, 56.5); }
  get meshes() { return [this.m]; }
  taruh(x, y, z, putar, t, sampai, panas, cahaya, R, mangkuk, gosong, basah, w) { const u = this.u; u.uO.value.set(x, y, z, putar); u.uT.value.set(t, sampai, panas, cahaya); u.uK.value.set(R, mangkuk, gosong, basah); warna(u, w); this.m.visible = panas > .01 || gosong > .01 || cahaya > .01; }
  habis() { this.m.visible = false; }
}
export class Sinar {
  constructor(g, A) { this.u = seragam(A); this.m = jala(g, 'sinarApi', petak(1, 14), this.u, TEGAK, F_SINAR, 63); this.uM = seragam(A); this.k = jala(g, 'mahkotaApi', petak(1, 2), this.uM, TEGAK, F_MAHKOTA, 64); }
  get meshes() { return [this.m, this.k]; }
  // x, y, z: where it stands; t: time; buka: how wide open; kepala: how high its lower end still is; panas: the crown; w, w2: colours, camp: how much of the second
  taruh(x, y, z, t, buka, kepala, panas, w, w2 = w, camp = 0, besar = 1) { const u = this.u, m = this.uM; u.uO.value.set(x, y, z, 0); u.uT.value.set(t, buka * besar, kepala, camp); u.uK.value.set(2.9 * besar, 34, .25, 0); warna(u, w, w2); this.m.visible = buka > .01; m.uO.value.set(x, y, z, 0); m.uT.value.set(t, 1.55 * besar * (.55 + .45 * panas), panas, camp); m.uK.value.set(3.9 * besar, 3.3 * besar, .10, .12); warna(m, w, w2); this.k.visible = panas > .02 && kepala <= .5; }
  habis() { this.m.visible = this.k.visible = false; }
}

// ---------------------------------------------------------------- jets out of the ground, one after the other. uT: time, how far through its life (0..1), size; every one of them a card of its own
const F_SEMBUR = LIB + `uniform vec4 uO,uT,uK; varying vec2 vE; void main(){ float t=uT.x+uO.w,u=uT.y; vec2 p=vE/uT.z; float y=max(p.y,0.); ${KUAT} float top=2.35*(1.-exp(-u*6.5)),bw=2.5*smoothstep(.30,1.,u)-.35; vec3 g=api(vec2(p.x*.55+uO.w,y*.36-t*1.35)); vec3 f=api(vec2(p.x*1.25+(g.r-.5)*.42+uO.w*2.,y*.74-t*2.4+(g.g-.5)*.2));
    float w=(.24+.36*smoothstep(0.,1.5,y))*(.55+.95*g.r)*(1.-.35*u),e=abs(p.x+(g.g-.5)*.34*y)/w,lid=smoothstep(.44,.86,f.r*.50+f.g*.40+.60*(1.-e)-.42*smoothstep(top-1.1,top,y))*smoothstep(1.35,.6,e)*smoothstep(top,top-.35,y)*smoothstep(bw-.35,bw+.25,y+.25*g.b); float h=clamp(lid*(.34+.70*(1.-min(e,1.)))*(1.05-.55*u)+.30*exp(-y*3.)*(1.-u)*lid,0.,1.); keluar(bara(h)*kuat*(.16+.66*h*h),lid*.95*smoothstep(-.02,.06,p.y+.05)); }`;
export class Mahkota {
  constructor(g, A, n) { const G = petak(1, 2); this.L = Array.from({ length: n }, () => { const u = seragam(A); warna(u, RAMP.emas); return { u, m: jala(g, 'semburApi', G, u, TEGAK, F_SEMBUR, 64), t: 9, umur: 1 }; }); }
  get meshes() { return this.L.map(q => q.m); }
  mulai(x, y, z, besar, umur = .6) { const q = this.L.find(q => q.t >= q.umur) || this.L.reduce((a, b) => a.t > b.t ? a : b); Object.assign(q, { x, y, z, besar, umur, t: 0, a: Math.random() * 7 }); return q; }
  tick(dt) { for (const q of this.L) q.t += dt; }
  rupa(O, t) { for (const q of this.L) { const on = q.m.visible = q.t < q.umur; if (!on) continue; const u = q.u; u.uO.value.set(q.x - O.x, q.y - O.y, q.z - O.z, q.a); u.uT.value.set(t, q.t / q.umur, q.besar, 0); u.uK.value.set(.95 * q.besar, 2.7 * q.besar, .10, .08); } }
  habis() { for (const q of this.L) { q.t = 9; q.m.visible = false; } }
}

// ---------------------------------------------------------------- arcs of fire that stand on the edge of the sun and fall back into it. p: seen from its middle, in its own radius; a: where on the edge, w, h: how wide, how high
const BUSUR = `float busur(vec2 p,float a,float w,float h,float t){ vec2 n=vec2(cos(a),sin(a)),s=vec2(-n.y,n.x); vec2 q=vec2(dot(p,s),dot(p,n)-.94); if(q.y<-.05||q.y>h*1.5||abs(q.x)>w*1.6) return 0.; vec2 g=texture2D(tApi,q*.22+vec2(a*.37+t*.03,-t*.05)).rg-.5; q+=g*.055*vec2(1.,1.3)*smoothstep(0.,.2,q.y); vec2 e=q/vec2(w*(1.+.30*q.y/h),h); float f=length(e),k=min(w,h),l=.017/(.017+abs(f-1.)*k),m=.007/(.007+abs(f-1.13+.05*sin(e.x*2.6+t*.7))*k),i=.006/(.006+abs(f-.90+.04*sin(e.x*3.1-t*.5+2.))*k); return (l*l*1.25+m*m*.65+i*i*.5)*smoothstep(-.04,.05,q.y); }`;
// what the face of a sun looks like. q: where on it, returns 0..1
const MUKA = `float muka(vec2 q,float t){ vec3 a=api(q*.31+vec2(t*.012,-t*.016)); vec3 b=api(q*.62+(a.rg-.5)*.16+vec2(-t*.03,t*.022)); vec3 c=api(q*1.35+(b.rg-.5)*.10+t*.02); return clamp(a.r*.34+b.g*.38+c.b*.30+.12*b.b,0.,1.); }`;

// ---------------------------------------------------------------- half a sun in the street. uT: time, how hot (1..0), how much of it is gone (0..1), how long its flames are; uK: radius
const F_KUBAH = LIB + MUKA + `uniform vec4 uO,uT,uK; varying vec3 vN; void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float t=uT.x,P=uT.y,nv=max(dot(N,V),0.); ${KUAT} vec3 w=abs(N); w=pow(w,vec3(3.)); w/=w.x+w.y+w.z; float m=muka(N.zy*1.25+vec2(0.,-t*.10),t)*w.x+muka(N.xy*1.25+vec2(.3,-t*.10),t)*w.z+muka(N.xz*1.25+.6,t)*w.y;
    float ko=mix(1.6,.75,P),h=clamp((m-.5)*ko+mix(.36,.86,P)+.10*nv,0.,1.05)*mix(.62,1.,P); float hl=uT.z; vec3 g=api(N.xy*.5+N.zx*.37+t*.02); float ln=g.r*.55+g.g*.45+.22*(1.-N.y); if(hl>.001&&ln<hl*1.3) discard; float tepi=hl>.001?smoothstep(hl*1.3+.10,hl*1.3,ln):0.; float rim=pow(1.-nv,2.2);
    vec3 c=bara(h+.35*tepi)*kuat*(.14+.75*h*h*h+.5*tepi)+uG[1]*rim*kuat*.55*(.4+.6*P); gl_FragColor=vec4(c,1.); }`;
const V_KUBAH = `uniform vec4 uO,uT,uK; ${VAR} varying vec3 vN; void main(){ vN=position; vec3 p=uO.xyz+position*uK.x*(1.+.012*sin(position.x*9.+uT.x*7.)*sin(position.y*7.-uT.x*5.)); p.y=max(p.y,uO.y-.2); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const HADAP = `uniform vec4 uO,uT,uK; ${VAR} varying vec2 vE; void main(){ vec3 z=normalize(cameraPosition-uO.xyz),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x); vE=position.xy*vec2(1.,2.)-vec2(0.,1.); vE*=uK.y; vec3 p=uO.xyz+(x*vE.x+y*vE.y)*uK.x; ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const F_KORONA = LIB + BUSUR + `uniform vec4 uO,uT,uK; varying vec2 vE; void main(){ float t=uT.x,P=uT.y,r=length(vE),th=atan(vE.y,vE.x),d=r-.96; ${KUAT} if(d<0.) discard; vec3 g=api(vec2(th*.4775,d*.20-t*.20)),f=api(vec2(th*.955+(g.r-.5)*.16,d*.40-t*.46+(g.g-.5)*.12)); float L=(.20+.62*g.r*g.r)*uT.w,e=d/max(L,.01),lid=smoothstep(.40,.84,f.g*.52+f.r*.34+.62*(1.-e))*smoothstep(1.35,.7,e),ur=smoothstep(.25,.9,f.b)*smoothstep(1.7,.2,e)*.55,gl=exp(-d*5.5)*.55+exp(-d*1.9)*.20;
    float b=busur(vE,2.62,.20,.44,t)+busur(vE,.86,.13,.52,t+3.)+busur(vE,1.55,.20,.26,t+7.); b*=uT.w*uT.w; float h=(lid*(.42+.55*(1.-min(e,1.)))+ur*.4)*mix(.6,1.,P); float a=max(max(lid,ur),max(gl*mix(.5,1.,P),min(b,1.)))*(1.-uT.z); vec3 c=bara(h)*(.17+.42*h*h)+uG[1]*gl*.30; c=mix(c,uG[2]*.55+uG[3]*.75*smoothstep(.5,1.1,b),min(b,1.)); keluar(c*kuat,a); }`;
export class Kubah {
  constructor(g, A) { const N = 22, M = 56, p = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * 1.72, b = j / M * Math.PI * 2; p.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } this.u = seragam(A); this.m = jala(g, 'kubah', bentuk({ position: [p, 3] }, ix), this.u, V_KUBAH, F_KUBAH, 63.6, { transparent: true, depthWrite: true, side: T.FrontSide }); this.uK = seragam(A); this.k = jala(g, 'korona', petak(1, 1), this.uK, HADAP, F_KORONA, 63.2); }
  get meshes() { return [this.m, this.k]; }
  taruh(x, y, z, t, R, panas, larut, lidah, w) { for (const u of [this.u, this.uK]) { u.uO.value.set(x, y, z, 0); u.uT.value.set(t, panas, larut, lidah); u.uK.value.set(R, 2.1, 0, 0); warna(u, w); } this.m.visible = larut < .99 && R > .02; this.k.visible = this.m.visible && lidah > .02; }
  habis() { this.m.visible = this.k.visible = false; }
}

// ---------------------------------------------------------------- the eclipse itself, far away in the sky. One card; uT: time, how far from full (x of the disc), how big, haze. When: see TOTAL, RUNTUH, JATUH (s)
export const TOTAL = 1.0, RUNTUH = 1.72, JATUH = 2.30;
const F_LANGIT = LIB + BUSUR + MUKA + `uniform vec4 uO,uT,uK; varying vec2 vE; uniform sampler2D tAsap; float awan(vec2 q){ vec3 a=texture2D(tAsap,q).rgb; ${HEMAT ? 'return a.r*.80+a.g*.20;' : 'vec3 b=texture2D(tAsap,q*2.7+a.rg*.04).rgb; return a.r*.70+b.r*.20+b.g*.10;'} } float kotak(vec2 p,vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }
  void main(){ float t=uT.x; ${KUAT} float tm=smoothstep(0.,.30,t),zoom=1.+.42*smoothstep(${(TOTAL - .15).toFixed(2)},${RUNTUH.toFixed(2)},t),rt=smoothstep(${RUNTUH.toFixed(2)},${(JATUH - .10).toFixed(2)},t),akhir=smoothstep(${(JATUH - .12).toFixed(2)},${JATUH.toFixed(2)},t); vec2 p=vE/zoom; float r=length(p),th=atan(p.y,p.x);
    float mj=smoothstep(-.05,1.,t/${TOTAL.toFixed(2)}); vec2 c=vec2(-2.15,.30)*(1.-mj)*(1.-mj*.35); float Rd=1.045*(1.-rt),rd=length(p-c); vec3 col=vec3(0.); float a=0.;
    vec2 cq=vE*vec2(.105,.135)+vec2(.13+t*.010,.31),cd=normalize(vE+1e-4)*.022; float c1=awan(cq),c2=awan(cq-cd),dk=exp(-length(vE)*.40),tb=smoothstep(.22,.80,c1),rl=clamp((c1-c2)*2.6+.42,0.,1.),nyl=tm*(1.-akhir*.8); vec3 cw=mix(vec3(.030,.016,.016),vec3(.55,.155,.050),clamp(dk*1.5*rl,0.,1.)); cw+=vec3(1.,.46,.15)*dk*dk*(.25+1.1*rl*rl)*.75; cw+=vec3(.9,.28,.07)*exp(-r*1.5)*.30; col=cw*nyl*.62; a=clamp((.30+.70*tb)*(.20+1.5*dk),0.,.97)*smoothstep(4.3,2.2,length(vE))*tm;
    float R1=mix(1.,.0,rt),d=r-R1*.985; float pt=th+rt*(2.6/(r+.45)-.9)+rt*t*2.; vec3 g=api(vec2(pt*.4775,r*.17+(rt>.01?t*.55:-t*.13))),f=api(vec2(pt*.955+(g.r-.5)*.16,r*.36+(rt>.01?t*.9:-t*.30)+(g.g-.5)*.12)); float L=mix(.24+.62*g.r*g.r,2.1*(1.-.75*akhir),rt),e=max(d,0.)/L,lid=smoothstep(.40,.86,f.g*.52+f.r*.34+.62*(1.-e)-.16*rt)*smoothstep(1.3,.6,e)*step(0.,d),ur=smoothstep(.3,.95,f.b)*smoothstep(1.8,.2,e)*step(0.,d)*.6,gl=(exp(-max(d,0.)*6.)*.8+exp(-max(d,0.)*2.)*.28)*step(0.,d);
    float bs=(busur(p,2.72,.26,.56,t)+busur(p,.80,.15,.62,t+3.)${HEMAT ? '' : '+busur(p,4.35,.16,.34,t+5.)+busur(p,5.6,.20,.30,t+8.)+busur(p,1.75,.24,.26,t+9.)'})*smoothstep(.55,1.15,t)*(1.-rt); float h=(lid*(.44+.56*(1.-min(e,1.)))+ur*.42); float k1=max(max(lid,ur),max(gl,min(bs,1.)))*tm*(1.-akhir); vec3 kc=bara(h)*(.18+.62*h*h)+uG[2]*gl*.55; kc=mix(kc,uG[2]*.55+uG[3]*.75*smoothstep(.5,1.1,bs),min(bs,1.)); col=mix(col,kc,k1); a=max(a,k1);
    { float m=step(r,1.)*(1.-smoothstep(.0,.03,rt)); if(m>.5){ float s=sqrt(max(1.-r*r,0.)); vec2 q=p/(.55+.45*s); float pl=muka(q*.95,t); float hh=clamp((pl-.5)*1.75+.66-.12*(1.-s),0.,1.); col=mix(col,bara(hh)*(.16+.62*hh*hh)+vec3(1.,.50,.10)*pow(1.-s,3.)*.35,tm); a=max(a,tm); } }
    { float hit=smoothstep(Rd+.012,Rd-.004,rd)*step(.004,Rd); float q=rd/max(Rd,.01),isi=smoothstep(${(TOTAL + .30).toFixed(2)},${(RUNTUH + .25).toFixed(2)},t); vec3 dl=vec3(.004,.003,.005)+vec3(1.,.13,.03)*exp(-q*q*mix(9.,1.6,rt))*isi*(.35+1.6*rt)+vec3(1.,.90,.72)*(exp(-pow(rd*17.,2.))*3.+exp(-rd*9.)*.25)*isi; dl+=vec3(1.,.40,.10)*smoothstep(.93,1.,q)*.10*tm; col=mix(col,dl,hit); a=max(a,hit*tm); }
    if(rt>.5){ float sp=exp(-pow(r*mix(17.,9.,rt),2.))+.35*exp(-r*7.); float si=smoothstep(.016,0.,abs(p.y))*smoothstep(1.3,0.,abs(p.x))+smoothstep(.016,0.,abs(p.x))*smoothstep(1.0,0.,abs(p.y)); sp+=si*.8*smoothstep(.8,1.,rt); sp*=smoothstep(.5,.9,rt)*(1.-smoothstep(${JATUH.toFixed(2)},${(JATUH + .12).toFixed(2)},t)); col=mix(col,vec3(1.,.86,.62)*2.4,min(sp,1.)); a=max(a,min(sp,1.)); }
    { /* what is left of whoever tried before: a ring of dark pieces round it */ float ca=cos(-.38),sa=sin(-.38); vec2 q=mat2(ca,-sa,sa,ca)*p*vec2(1.,1.42); float al=atan(q.y,q.x)-t*.05,N_=46.,id=floor(al/6.28319*N_),fr=fract(al/6.28319*N_)-.5; float h1=hash(vec2(id,3.)),h2=hash(vec2(id,7.)),rr=1.90+.20*(h1-.5); vec2 u=vec2((length(q)-rr),fr*6.28319/N_*rr); float an=h2*6.3; u=mat2(cos(an),-sin(an),sin(an),cos(an))*u; float b=min(kotak(u,vec2(.030+.060*h1,.028+.060*h2)),h1>.82?min(kotak(u,vec2(.21,.026)),kotak(u-vec2(.10,0.),vec2(.030,.10))):9.); float blk=smoothstep(.010,-.004,b)*step(.16,h2)*tm*(1.-akhir); float dp=step(1.01,r)+step(0.,q.y*0.+1.)*0.; vec3 bc=vec3(.008,.005,.006)+vec3(1.,.34,.07)*.035*exp(-max(r-1.,0.)*1.6); col=mix(col,bc,blk*max(dp,step(q.y,0.))); a=max(a,blk*max(dp,step(q.y,0.))); }
    keluar(col*kuat,a); }`;
export class Langit {
  constructor(g, A) { this.u = seragam(A, { tAsap: { value: A.asap } }); this.m = jala(g, 'gerhana', petak(1, 1), this.u, HADAP, F_LANGIT, 52.2); }
  get meshes() { return [this.m]; }
  // from where one looks (the camera), which way it hangs (heading, height above the horizon in radians), how big (radians), time
  taruh(C, th, naik, besar, t, w) { const u = this.u, D = 320, c = Math.cos(naik); u.uO.value.set(C.x + Math.sin(th) * c * D, C.y + Math.sin(naik) * D, C.z - Math.cos(th) * c * D, 0); u.uT.value.set(t, 0, 0, 0); u.uK.value.set(Math.tan(besar) * D, 4.4, 0, 0); warna(u, w); this.m.visible = t >= 0 && t < JATUH + .14; }
  habis() { this.m.visible = false; }
}
void clamp; void smooth; void campur; void JAUH; void PRE; void URUT; void FRAG_LIB; void U;
