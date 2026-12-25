// What a blow looks like in the air: a burst where it lands, sparks where it is turned aside, a glint before one that cannot be, and the streak a fast fist or foot leaves behind.
// Nothing is written to the chip twice: every burst is the same handful of cards and a few numbers. Works in safe drawing as well.
import { T, U, V3, FRAG_LIB } from './gfx.js';

const over = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, VAR = 'varying vec3 vW; varying vec3 vS0,vS1;', SAMA = 'vW=p; vS0=vec3(0.); vS1=vec3(0.);';

// jenis: 0 a blow that lands, 1 one that is parried, 2 the glint before one that cannot be parried, 3 one that is caught on the arms, 4 a small glint: now
export class Kilat {
  constructor(gfx, most = 6) {
    let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, e = [], s = [], ix = []; for (let i = 0; i < 40; i++) { const a = i < 14 ? [(i + r() * .8) / 14, r(), r(), r(), 0] : i < 15 ? [0, 0, 0, 0, 1] : i < 16 ? [0, 0, 0, 0, 2] : i < 38 ? [r(), r(), r(), r(), 3] : [i - 38, 0, 0, 0, 4]; for (let k = 0; k < 4; k++) { e.push(k & 1 ? 1 : -1, k >> 1 ? 1 : -1, a[4]); s.push(a[0], a[1], a[2], a[3]); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(e), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(s), 4)); g.setIndex(ix); g.boundingSphere = new T.Sphere(V3(), 1e4); this.L = []; this.i = 0;
    for (let i = 0; i < most; i++) {
      const u = { ...U, uO: { value: new T.Vector4() }, uD: { value: new T.Vector4() }, uT: { value: 9 } }, m = new T.Mesh(g, new T.ShaderMaterial({ name: 'kilat', ...over, uniforms: u, vertexShader: `attribute vec4 aS; uniform vec4 uO,uD; uniform float uT; ${VAR} varying vec4 vE; varying vec2 vK;
        void main(){ float k=uD.z,j=uD.w,t=uT,a=0.,b=position.z; vec3 o=uO.xyz,z=normalize(o-cameraPosition),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z),p=o; float px=length(o-cameraPosition)*.0016,hit=step(j,1.5),par=step(.5,j)*step(j,1.5),gl=max(step(1.5,j)*step(j,2.5),step(3.5,j));
          if(b<.5){ float life=(.11+.08*aS.w)*mix(1.,1.35,par),u=clamp(t/life,0.,1.),an=6.2831*(aS.x+uO.w),R=k*(.16+.44*aS.y*aS.y)*mix(1.,1.2,par),r1=R*(1.-pow(1.-u,3.)),r0=r1*u*u*.94+.01*k,l=position.y*.5+.5,wd=max(k*(.006+.013*aS.z)*(1.-u*u),px)*(1.-l*.85); vec3 d=x*cos(an)+y*sin(an)*.9; p=o+d*mix(r0,r1,l)+(y*cos(an)-x*sin(an))*position.x*wd; a=(1.-u*u)*hit*step(aS.w,.55+.5*k); }
          else if(b<1.5){ float life=gl>.5?(j>3.?.20:.36):j>2.5?.12:.17+.05*par,u=clamp(t/life,0.,1.),R=k*(gl>.5?.22*sin(3.1416*min(1.,u*1.3+.12)):.20+.14*u); p=o+(x*position.x+y*position.y)*R; a=gl>.5?sin(3.1416*min(1.,u+.1)):(1.-u)*(1.-u); }
          else if(b<2.5){ float life=.15+.08*par,u=clamp(t/life,0.,1.),R=k*mix(.05,j>2.5?.24:.34+.26*par,1.-pow(1.-u,2.2)); p=o+(x*position.x+y*position.y)*R; a=0.; }
          else if(b<3.5){ float life=.18+.34*aS.w,an=6.2831*aS.x; vec2 f=uD.xy,s=vec2(-f.y,f.x); vec3 v0=vec3(f.x*(1.1+cos(an)*2.3)+s.x*sin(an)*2.6,.5+3.6*aS.z,f.y*(1.1+cos(an)*2.3)+s.y*sin(an)*2.6)*(.6+.9*aS.y)*sqrt(k),c=o+v0*t*(1.-.5*t)-vec3(0.,4.9*t*t,0.),v=v0-vec3(0.,9.8*t,0.),n=normalize(v+1e-4),w=normalize(cross(n,c-cameraPosition)); p=c+w*position.x*max(.0045,px)+n*position.y*(.016+length(v)*.010); a=step(t,life)*smoothstep(life,life*.4,t)*par; }
          else { float life=j>3.?.20:.36,u=clamp(t/life,0.,1.),e=sin(3.1416*min(1.,u*1.25+.08)),h=aS.x; p=o+(h<.5?x*position.y*.62+y*position.x*.018:y*position.y*.40+x*position.x*.018)*k*e; a=e*gl; }
          vE=vec4(position.xy,b,aS.w); vK=vec2(a,j); ${SAMA} p+=normalize(cameraPosition-p)*.16*step(b,2.6); gl_Position=a>.003?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`,
        fragmentShader: FRAG_LIB + `varying vec4 vE; varying vec2 vK;
        void main(){ float b=vE.z,j=vK.y,a=vK.x; vec3 c=j<.5?vec3(1.,.90,.72):j<1.5?vec3(1.,.72,.30):j<2.5?vec3(1.,.07,.03):j<3.5?vec3(.86,.92,1.):vec3(.80,.93,1.);
          if(b<.5){ a*=(1.-vE.x*vE.x); c=mix(c,vec3(1.),.55*(1.-abs(vE.y))); } else if(b<1.5){ float r=length(vE.xy); a*=smoothstep(1.,.0,r); a*=a*a*1.5; c=mix(c,vec3(1.),smoothstep(.45,.0,r)*(j>1.5&&j<2.5?.30:.8)); } else if(b<2.5){ float r=length(vE.xy); a*=smoothstep(.35,.86,r)*smoothstep(1.,.86,r); } else if(b<3.5){ a*=(1.-abs(vE.x))*smoothstep(-1.,.8,vE.y); c=mix(vec3(1.,.36,.07),vec3(1.,.92,.66),vE.w); } else { a*=(1.-vE.x*vE.x)*(1.-abs(vE.y)); a*=1.6; c=mix(c,vec3(1.,.85,.78),(1.-abs(vE.y))*(j>1.5&&j<2.5?.16:.45)); }
          float kuat=j>1.5&&j<2.5?1.5+uAmbU.g*3.4:2.6+uAmbU.g*7.;
          if(a<.004) discard;
          #ifdef SAFE
            a=min(1.,a*1.25); if(j>.5) kuat*=j<1.5?.42:j<2.5?.62:.8; gl_FragColor=vec4(c*a*kuat,a);
          #else
            gl_FragColor=vec4(c*a*kuat,a*(j>1.5&&j<2.5?.45:.12));
          #endif
        }` })); m.frustumCulled = false; m.renderOrder = 66; m.visible = false; gfx.scene.add(m); this.L.push({ m, u, t: 9 });
    }
  }
  get meshes() { return this.L.map(q => q.m); }
  // x, y, z: where, seen from the middle of the picture's world. th: which way the sparks fly. k: how hard, 1 is a good punch
  mulai(jenis, x, y, z, th, k = 1) { const q = this.L[this.i = (this.i + 1) % this.L.length]; q.t = 0; q.u.uO.value.set(x, y, z, Math.random()); q.u.uD.value.set(Math.sin(th), -Math.cos(th), k, jenis); q.u.uT.value = 0; q.m.visible = true; }
  step(dt) { for (const q of this.L) if (q.m.visible) { q.t += dt; q.u.uT.value = q.t; if (q.t > .7) q.m.visible = false; } }
  hide() { for (const q of this.L) q.m.visible = false; }
}

// The streak behind a fist. It goes through the last nine places that were told, the newest first
const N = 9;
export class Pita {
  constructor(gfx, most = 4) {
    const M = 26, p = [], ix = []; for (let j = 0; j <= M; j++) for (const e of [-1, 1]) p.push(j / M, e, 0); for (let j = 0; j < M; j++) { const b = j * 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.boundingSphere = new T.Sphere(V3(), 1e4); this.L = [];
    for (let i = 0; i < most; i++) { const P = Array.from({ length: N }, () => new T.Vector4()), u = { ...U, uP: { value: P }, uW: { value: new T.Vector4(.05, 0, 0, 0) } }, m = new T.Mesh(g, new T.ShaderMaterial({ name: 'pita', ...over, uniforms: u, vertexShader: `uniform vec4 uP[${N}],uW; ${VAR} varying vec3 vE;
      vec4 di(float s){ float u=clamp(s,0.,.9999)*${(N - 1).toFixed(1)}; int i=int(u); float f=u-float(i); vec4 b=uP[i],c=uP[i+1],a=i>0?uP[i-1]:b*2.-c,d=i<${N - 2}?uP[i+2]:c*2.-b; return .5*((2.*b)+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); }
      void main(){ float s=position.x; vec4 q=di(s),r=di(min(1.,s+.02)); vec3 p=q.xyz,n=r.xyz-p; float l=length(n); n=l>1e-5?n/l:vec3(0.,1.,0.); vec3 w=normalize(cross(n,p-cameraPosition)); float far=length(p-cameraPosition),wd=max(uW.x*(1.-s*.75)*smoothstep(0.,.06,s),far*.0012); p+=w*position.y*wd; vE=vec3(position.y,(1.-s)*(1.-s)*smoothstep(0.,.10,s)*uW.y*smoothstep(.3,1.1,far)*step(1e-5,l),s); ${SAMA} gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: FRAG_LIB + `uniform vec4 uW; varying vec3 vE; void main(){ float e=1.-vE.x*vE.x,a=e*vE.y; if(a<.004) discard; vec3 c=(uAmbU*1.7+uAmbH*.5+uSunCol*.3+lampLight(vec3(0.,1.,0.))*1.1); c=uW.z<0.?vec3(.22,.74,1.)*(1.5+uAmbU.g*3.6):mix(c,vec3(1.,.16,.07)*(1.+uAmbU.g*3.),uW.z); 
      #ifdef SAFE
        gl_FragColor=vec4(c*a*.52,a*.40);
      #else
        gl_FragColor=vec4(c*a*.34,a*.20);
      #endif
      }` })); m.frustumCulled = false; m.renderOrder = 65; m.visible = false; gfx.scene.add(m); this.L.push({ m, P, u, w: null, n: 0, k: 0 }); }
  }
  get meshes() { return this.L.map(q => q.m); }
  // whoever wants one gets the same one until it has faded. merah: red, for what cannot be parried
  mulai(siapa, lebar, merah = 0) { const q = this.L.find(l => l.w === siapa) || this.L.find(l => !l.w) || this.L[0]; q.w = siapa; q.n = 0; q.k = 0; q.hidup = 1; q.u.uW.value.set(lebar, 0, merah, 0); return q; }
  titik(q, x, y, z) { const P = q.P; if (!q.n) for (const p of P) p.set(x, y, z, 0); else { for (let i = N - 1; i > 0; i--) P[i].copy(P[i - 1]); P[0].set(x, y, z, 0); } q.n++; }
  lepas(q) { if (q) q.hidup = 0; }
  // the streak runs dry: every place in it moves up to the newest
  step(dt, O0) { for (const q of this.L) { if (!q.w) continue; q.k += ((q.hidup ? 1 : 0) - q.k) * (1 - Math.exp(-dt * (q.hidup ? 40 : 16))); if (!q.hidup && dt > 0) for (let i = 1; i < N; i++) q.P[i].lerp(q.P[i - 1], 1 - Math.exp(-dt * 22)); q.u.uW.value.y = q.k; q.m.visible = q.k > .02 && q.n > 2; if (!q.hidup && q.k < .02) { q.w = null; q.m.visible = false; } } void O0; }
  hide() { for (const q of this.L) { q.w = null; q.m.visible = false; } }
}
