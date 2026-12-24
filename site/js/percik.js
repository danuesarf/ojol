// What feet and shoulders throw up, and the air that streams past somebody who runs flat out. Nothing here is written to the chip twice: every burst is the same handful of cards, and where each of
// them flies is worked out from when and where it began. Works in safe drawing as well.
import { T, U, V3, FRAG_LIB, clamp, damp } from './gfx.js';

const over = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }, VAR = 'varying vec3 vW; varying vec3 vS0,vS1;';
const quads = (n, f) => { const e = [], s = [], ix = []; for (let i = 0; i < n; i++) { const a = f(i); for (let k = 0; k < 4; k++) { e.push(k & 1 ? 1 : -1, k >> 1 ? 1 : -1, a[4]); s.push(a[0], a[1], a[2], a[3]); } ix.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(e), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(s), 4)); g.setIndex(ix); g.boundingSphere = new T.Sphere(V3(), 1e4); return g; };

// jenis: 0 water off a wet road, 1 dust off a dry one, 2 grass and earth, 3 sparks
export class Percik {
  constructor(gfx, most = 6) {
    let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, g = quads(54, i => [r(), r(), r(), r(), i < 40 ? 0 : i < 52 ? 1 : 2]); this.L = [];
    for (let i = 0; i < most; i++) {
      const u = { ...U, uO: { value: new T.Vector4() }, uD: { value: new T.Vector4() }, uT: { value: 9 } }, m = new T.Mesh(g, new T.ShaderMaterial({ name: 'percikan', ...over, uniforms: u, vertexShader: `attribute vec4 aS; uniform vec4 uO,uD; uniform float uT; ${VAR} varying vec4 vE; varying vec2 vK;
        void main(){ float k=uD.z,j=uD.w,t=uT,a=0.; vec2 f=uD.xy,r=vec2(-f.y,f.x); vec3 p=uO.xyz; vE=vec4(position.xy,aS.w,position.z); vec3 to=uO.xyz-cameraPosition; float px=length(to)*.0017;
          if(position.z<.5){ float an=6.2831*aS.x,q=sqrt(k),sp=(.9+3.1*aS.y*aS.y)*q,up=(1.+3.*aS.z)*q,life=(.24+.30*aS.w)*(j>1.5&&j<2.5?1.35:1.); vec2 d=f*(.45+cos(an)*.95)+r*sin(an)*1.2; vec3 v0=vec3(d.x*sp,up,d.y*sp),c=p+vec3(d.x,0.,d.y)*.09+v0*t*(1.-.45*t)-vec3(0.,4.9*t*t,0.),v=v0-vec3(0.,9.8*t,0.); vec3 n=normalize(v+1e-4),w=normalize(cross(n,c-cameraPosition));
            float wd=max(j<.5?.0032+.0034*aS.w:.004+.005*aS.w,px),ln=j<.5?.012+length(v)*.012:j>2.5?.05:.009+.012*aS.y; if(j>1.5&&j<2.5){ float s=t*(9.+20.*aS.x)+aS.y*6.; n=vec3(cos(s),sin(s),sin(s*.7)); w=normalize(cross(n,c-cameraPosition)); wd*=1.1; ln*=1.7; }
            p=c+w*position.x*wd+n*position.y*ln; a=step(t,life)*step(uO.y-.02,c.y)*smoothstep(life,life*.55,t)*step(aS.x*.92+.08*aS.z,.35+k*.6); }
          else if(position.z<1.5){ float life=(j<.5?.34:.62)*(.7+.6*aS.w),u=clamp(t/life,0.,1.),an=6.2831*aS.x; vec2 d=f*(cos(an)*.8-.1)+r*sin(an); float g=mix(.07,j<.5?.30:.42,sqrt(u))*(.6+.8*aS.y)*sqrt(k); vec3 c=p+vec3(d.x,0.,d.y)*(.10+1.1*aS.z*(1.-exp(-t*5.)))*sqrt(k)+vec3(0.,.05+g*.45+.16*u*aS.w,0.); vec3 z=normalize(c-cameraPosition),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z); p=c+(x*position.x+y*position.y)*g; a=(1.-u)*(1.-u)*smoothstep(0.,.12,u)*min(1.,.4+k*.6)*(j>2.5?0.:1.); }
          else { float s=aS.w>.5?1.:.62,u=clamp(t/.55/s,0.,1.),g=mix(.05,.62*s,sqrt(u))*sqrt(k); p+=vec3(position.x*g,.012,position.y*g); a=(1.-u)*(1.-u)*step(j,.5)*min(1.,k); }
          vK=vec2(a,j); vW=p; vS0=vec3(0.); vS1=vec3(0.); gl_Position=a>.003?projectionMatrix*viewMatrix*vec4(p,1.):vec4(0.,0.,-9.,1.); }`,
        fragmentShader: FRAG_LIB + `varying vec4 vE; varying vec2 vK; float n2_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
        void main(){ vec3 li=uAmbU*1.05+uAmbH*.35+uSunCol*.24+lampLight(vec3(0.,1.,0.))*.9; float j=vK.y,a=vK.x; vec3 c;
          if(vE.w<.5){ if(j<.5){ float e=1.-dot(vE.xy,vE.xy); a*=smoothstep(0.,.5,e)*.78; c=li*mix(1.,2.1,smoothstep(.1,1.,vE.y*.5+.5)*vE.z)+uSunCol*.25*step(.8,vE.z); } else if(j>2.5){ a*=(1.-abs(vE.x))*smoothstep(-1.,.8,vE.y); gl_FragColor=vec4(mix(vec3(1.,.35,.06),vec3(1.,.9,.62),vE.z)*a*(4.+uAmbU.g*9.),0.); return; } else { a*=step(max(abs(vE.x),abs(vE.y)),.92)*.9; c=(j<1.5?vec3(.10,.085,.065):mix(vec3(.05,.085,.018),vec3(.11,.075,.04),step(.55,vE.z)))*li; } }
          else if(vE.w<1.5){ float r=length(vE.xy),n=n2_(vE.xy*2.1+vE.z*31.)*.6+n2_(vE.xy*4.7-vE.z*17.)*.4; a*=smoothstep(1.,.1,r+(.5-n)*.75)*(j<.5?.30:j<1.5?.26:.16); c=j<.5?li*.95:mix(vec3(.36,.31,.25),vec3(.27,.22,.15),step(1.5,j))*li*1.05; }
          else { float r=length(vE.xy),w=smoothstep(.55,.90,r)*smoothstep(1.,.90,r)*(.35+.65*n2_(vE.xy*3.4+vE.z*9.)); a*=w*.20; c=li; }
          if(a<.004) discard; gl_FragColor=vec4(c*a,a); }` })); m.frustumCulled = false; m.renderOrder = 63; m.visible = false; gfx.scene.add(m); this.L.push({ m, u, t: 9 });
    } this.i = 0;
  }
  get meshes() { return this.L.map(q => q.m); }
  // k: how hard, 1 is a shoulder at a run
  mulai(jenis, x, y, z, th, k = 1) { const q = this.L[this.i = (this.i + 1) % this.L.length]; q.t = 0; q.u.uO.value.set(x, y, z, Math.random()); q.u.uD.value.set(Math.sin(th), -Math.cos(th), k, jenis); q.u.uT.value = 0; q.m.visible = true; }
  step(dt) { for (const q of this.L) if (q.m.visible) { q.t += dt; q.u.uT.value = q.t; if (q.t > .95) q.m.visible = false; } }
  hide() { for (const q of this.L) q.m.visible = false; }
}

// Ribbons of air round whoever dashes: they come from ahead, bend round him and trail off behind
export class Hembus {
  constructor(gfx) {
    const N = 22, M = 16, p = [], s = [], ix = []; let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const a = [i / N + r() * .03, r(), r(), r()], o = p.length / 3; for (let j = 0; j <= M; j++) for (const e of [-1, 1]) { p.push(j / M, e, i / N); s.push(...a); } for (let j = 0; j < M; j++) { const b = o + j * 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aS', new T.BufferAttribute(new Float32Array(s), 4)); g.setIndex(ix); g.boundingSphere = new T.Sphere(V3(), 1e4);
    this.u = { ...U, uO: { value: new T.Vector4() }, uD: { value: new T.Vector4() }, uP: { value: 0 } }; this.m = new T.Mesh(g, new T.ShaderMaterial({ name: 'angin', ...over, uniforms: this.u, vertexShader: `attribute vec4 aS; uniform vec4 uO,uD; uniform float uP; ${VAR} varying vec3 vE;
      vec3 di(float d,vec2 f,vec2 r){ float a=6.2831*aS.x+.55*sin(d*1.15+aS.y*9.)+d*.10,o=(.50+.85*aS.z)*(1.+.30*exp(-d*d*1.1)),h=.98+sin(a)*o*.80; vec2 q=f*d+r*cos(a)*o; return uO.xyz+vec3(q.x,max(h,.05),q.y); }
      void main(){ vec2 f=uD.xy,r=vec2(-f.y,f.x); float u=fract(aS.y+uP*(.75+.5*aS.w)),l=.75+1.15*aS.w,d=mix(1.5,-3.9,u)+position.x*l; vec3 p=di(d,f,r),n=normalize(di(d+.04,f,r)-p),w=normalize(cross(n,p-cameraPosition)); float far=length(p-cameraPosition),e=sin(3.1416*position.x),wd=max(.0030+.0045*aS.z,far*.0011)*e; p+=w*position.y*wd;
        float a=e*smoothstep(0.,.14,u)*smoothstep(1.,.70,u)*step(position.z,uD.z*1.05)*min(1.,uD.z*1.4)*smoothstep(.45,1.1,far); vE=vec3(position.y,a,aS.w); vW=p; vS0=vec3(0.); vS1=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: FRAG_LIB + 'varying vec3 vE; void main(){ float a=(1.-vE.x*vE.x)*vE.y*(.20+.22*vE.z); if(a<.004) discard; vec3 c=uAmbU*1.55+uAmbH*.4+uSunCol*.16+lampLight(vec3(0.,1.,0.))*.8; gl_FragColor=vec4(c*a,a); }' })); this.m.frustumCulled = false; this.m.renderOrder = 64; this.m.visible = false; gfx.scene.add(this.m); this.k = 0; this.p = 0;
  }
  // mau: how much of it, 0 to 1 and a bit more in a dash. v: how fast he goes
  step(dt, x, y, z, th, mau, v) { this.k = damp(this.k, mau, mau > this.k ? 11 : 3.6, dt); const on = this.k > .02; if (this.m.visible !== on) this.m.visible = on; if (!on) return; this.p = (this.p + dt * (.55 + v * .115)) % 1000; this.u.uP.value = this.p; this.u.uO.value.set(x, y, z, 0); this.u.uD.value.set(Math.sin(th), -Math.cos(th), clamp(this.k, 0, 1.2), 0); }
}
