// Renderer, shared lighting model, two shadow cascades, and the camera look (motion blur, bloom, film curve).
import { NAUNGV, NAUNGF } from './naung.js';
import * as T from '../vendor/three.min.js';
import { DEV, glAttrs, safeMips } from './device.js';
import { AO, AOBLUR, MIRROR, SOFT, RAYS, MIX, BLEND } from './passes.js';
export { T };

export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Layers: what each pass sees
export const L_WORLD = 0, L_COCKPIT = 1, L_CAST = 2, L_BACK = 3, L_CASTB = 4, L_CASTF = 5; // what lies ahead, the bike, shadow casters, what the mirrors see

export const NLAMP = 4; // lamps worked out one by one, close by. All others are read off the painted sheet
const v = x => ({ value: x });
// One set of uniforms, shared by reference by every material
export const U = {
  uTime: v(0), uSunDir: v(V3(-.35, .4, .85).normalize()), uSunCol: v(V3(3, 2.8, 2.4)),
  uZen: v(V3()), uMid: v(V3()), uGnd: v(V3()), uAmbU: v(V3()), uAmbH: v(V3()), uAmbD: v(V3()), uAmbS: v(V3()),
  uFogC: v(V3()), uFogS: v(V3()), uFogP: v(new T.Vector4(.0016, 0, 5, 1)),
  uSh0: v(null), uSh1: v(null), uShM0: v(new T.Matrix4()), uShM1: v(new T.Matrix4()), uShP: v(new T.Vector4(1 / 2048, 1 / 2048, .02, .07)),
  uSh2: v(null), uShM2: v(new T.Matrix4()), uShF: v(new T.Vector4(0, 1 / 1024, .5, 0)), // the wide map for trees and houses far off: on, one dot, push along the normal
  uLihat: v(new T.Vector4()), // whom the eye follows on foot: leaves between the two make way
  uStr: v(new T.Vector4(0, -1, 12, 1)), uStO: v(new T.Vector4(0, 0, 0, 0)), // the street round the rider: its direction, how far off the trees stand, how leafy / a point in its middle, height of the road, built up
  uHead: v(new T.Vector4(0, 1, 0, 0)), uHeadD: v(new T.Vector4(0, 0, -1, 0)),
  uLampP: v(Array.from({ length: NLAMP }, () => new T.Vector4(0, -999, 0, 0))), uLampC: v(V3()),
  uSi: v(new T.Vector4(0, -99, 0, 0)), uSiC: v(new T.Vector4()), // the light that a fight brings along: x, foot, z, how tall / its colour, and how much more of it the street gets than people do (0: none)
  uNight: v(0), uLarut: v(.5), uWet: v(0), uShA: v(new T.Vector4(0, 0, 1, 0)), uShB: v(new T.Vector4(0, 0, 0, 0)), // shade under a bridge: x, z, cos, sin / half length, half width, top, strength
  tDet: v(null), tDetN: v(null), tMacro: v(null), uFlap: v(0), // how hard the wind pulls at sleeves and trousers
  uMor: v(new T.Vector4(16, 49, 55, 76)), // between these distances plants thin out, and grass sinks away
  tShade: v(null), tNoi: v(null), uShd: v(new T.Vector4(0, 0, 1 / 230, 0)), // shade of trees and buildings from above: its middle, one over its width, whether there is one yet
  uDith: v(new T.Vector2(0, 0)), // where leaves cover a dot in part: this picture's own pattern, and whether pictures are blended over time at all
  uSink: v(new T.Vector2(690, 800)), // from here to there scenery comes up out of the ground
  uDir: v(new T.Vector4(0, 1, 0, 0)), // the plain picture for frail graphics chips: on, exposure
  uTk: v(new T.Vector4(1, 1, 1, 1)), uScr: v(new T.Vector4(1, 1, 0, 1)), uScq: v(new T.Vector4()), // safe drawing, straight to the screen: one over its size, fade, exposure / where the head was hit, how badly, the pulse
};

export const VERT_LIB = /* glsl */`
uniform vec2 uSink; varying vec3 vW;
float sink(vec3 p){ vec2 q=p.xz-cameraPosition.xz; return smoothstep(uSink.x,uSink.y,length(q))*16.; } // scenery rises out of the haze instead of popping in
#ifdef SAFE
void sun_coords(vec3 p, vec3 n){ vW=p; }
#else
uniform mat4 uShM0,uShM1; uniform vec4 uShP; varying vec3 vS0; varying vec3 vS1;
void sun_coords(vec3 p, vec3 n){ vW=p; vS0=(uShM0*vec4(p+n*uShP.z,1.)).xyz; vS1=(uShM1*vec4(p+n*uShP.w,1.)).xyz; }
#endif
`;

export const FRAG_LIB = /* glsl */`
uniform vec3 uSunDir,uSunCol,uZen,uMid,uGnd,uAmbU,uAmbH,uAmbD,uAmbS,uFogC,uFogS; uniform vec4 uFogP;
#ifndef SAFE
uniform highp sampler2DShadow uSh0; uniform highp sampler2DShadow uSh1; uniform vec4 uShP; varying vec3 vS0; varying vec3 vS1;
#endif
uniform vec4 uSi,uSiC; uniform vec4 uHead,uHeadD; uniform vec4 uLampP[${NLAMP}]; uniform vec3 uLampC; uniform float uNight,uLarut,uWet,uTime; uniform vec4 uShA,uShB,uDir;
varying vec3 vW;
float sq(float x){return x*x;}
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 horizon(vec3 d){ return mix(uFogC,uFogS,pow(max(dot(d,uSunDir),0.),uFogP.z)*.9); }
vec3 skyGrad(vec3 d){ float y=max(d.y,0.); return mix(horizon(d),mix(uMid,uZen,smoothstep(.10,.80,y)),smoothstep(-.01,.34,y)); }
vec3 envRefl(vec3 r,float ro){ float k=.012+ro*.6; return mix(uGnd,skyGrad(normalize(vec3(r.x,max(r.y,0.)+ro*.3,r.z))),smoothstep(-k,k,r.y)); }
#ifdef STREET
// what stands along the street, for anything that shines: trees and houses on both sides, worked out where the ray meets them, so that they slide along a car as it moves
uniform vec4 uStr,uStO; float n1(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(hash(vec2(i,7.)),hash(vec2(i+1.,7.)),f); }
vec3 street(vec3 r,float ro){
  vec3 o=envRefl(r,ro); vec2 F=uStr.xy,R=vec2(-F.y,F.x); float a=dot(r.xz,R),sd=a<0.?-1.:1.; vec2 q=vW.xz-uStO.xy; float t=max(uStr.z-sd*dot(q,R),1.5)/max(abs(a),.02),al=dot(q,F)+dot(r.xz,F)*t+sd*311.,h=vW.y-uStO.z+r.y*t; if(t>160.) h*=1.+(t-160.)*.05;
  float n=n1(al*.115)*.62+n1(al*.43)*.38,H=mix(3.4+7.*n,7.+9.*hash(vec2(floor(al/23.),3.)),step(uStr.w,hash(vec2(floor(al/23.),9.)))),w=.35+ro*t*.9+t*.012,m=smoothstep(H+w,H-w,h)*smoothstep(-.4-w,.1,h);
  float leaf=n1(al*1.9+h*1.3)*.5+n1(al*.9-h*2.1)*.5; vec3 g=mix(vec3(.030,.048,.013),vec3(.075,.105,.028),leaf)*(uAmbU*1.3+uSunCol*(.18+.34*step(0.,sd*dot(uSunDir.xz,-R)))); g*=mix(.55,1.,smoothstep(0.,2.5,h)); m*=1.-.55*smoothstep(1.,1.6,h)*smoothstep(3.6,2.6,h)*step(.4,uStr.w);
  g=mix(g,horizon(vec3(r.x,0.,r.z)),1.-exp(-pow(min(t,300.)*uFogP.x,1.25))); o=mix(o,g,m);
  if(uNight>.02){ float x=(fract(al/34.)-.5)*34.,l=exp(-x*x*.9/(1.+ro*20.))*exp(-sq(h-8.4)*2.2/(1.+ro*20.))/(1.+ro*14.); o+=vec3(1.,.72,.42)*l*uNight*9.*smoothstep(150.,40.,t); float wn=step(.72,hash(floor(vec2(al/2.6,h/3.1))+sd))*smoothstep(1.,2.,h)*smoothstep(H,H-1.,h)*step(uStr.w,hash(vec2(floor(al/23.),9.))); o+=vec3(1.,.70,.38)*wn*uNight*.8; }
  if(r.y<0.){ float tg=(vW.y-uStO.z)/max(-r.y,.02); vec3 rd=vec3(.105,.100,.092)*(uAmbU+uSunCol*max(uSunDir.y,0.)*.62); rd=mix(rd,horizon(vec3(r.x,0.,r.z)),1.-exp(-pow(min(tg,300.)*uFogP.x,1.25))); float kk=.01+ro*.35; o=mix(rd*mix(.35,1.,smoothstep(.2,1.6,tg)),o,smoothstep(-kk,kk*.4,r.y)); }
  return o; }
#endif
vec3 ambient(vec3 n){ float u=n.y*.5+.5; vec3 a=mix(mix(uAmbD,uAmbH,smoothstep(0.,.55,u)),uAmbU,smoothstep(.4,1.,u)); return a+uAmbS*sq(max(dot(n,uSunDir)*.5+.5,0.)); }
uniform sampler2D tShade,tNoi; uniform vec4 uShd;
// shade of trees and buildings off the painted sheet, with ragged edges as leaves make them
float shade_(vec3 p){ if(uShd.w<.5) return 1.; vec2 q=(p.xz-uSunDir.xz/max(uSunDir.y,.16)*p.y-uShd.xy)*uShd.z+.5,e=abs(q-.5); float m=max(e.x,e.y); if(m>.498) return 1.; vec2 s=texture2D(tShade,q).rg; float n=texture2D(tNoi,p.xz*.29).r*.62+texture2D(tNoi,p.xz*.97+.3).r*.38,up=smoothstep(7.,3.,p.y),t=smoothstep(.26,.60,s.r+(n-.5)*.80)*up;
#ifndef PROP
  t=max(t,smoothstep(.36,.64,s.g)*up);
#endif
  return 1.-t*.93*smoothstep(.498,.44,m); }
#ifdef SAFE
float sunShadow(){ return shade_(vW); }
#else
float shTap(highp sampler2DShadow m,vec3 c,float t){ c.z=min(c.z,.9999);
  return (texture(m,c+vec3(-t*.95,-t*.35,0.))+texture(m,c+vec3(t*.35,-t*.95,0.))+texture(m,c+vec3(t*.95,t*.35,0.))+texture(m,c+vec3(-t*.35,t*.95,0.)))*.25; }
float shNear(vec3 c){ c.z=min(c.z,.9999); float a=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec2 r=vec2(cos(a),sin(a))*uShP.x*2.1; vec2 q=vec2(-r.y,r.x)*.62;
  return (texture(uSh0,c+vec3(r,0.))+texture(uSh0,c+vec3(-r,0.))+texture(uSh0,c+vec3(q,0.))+texture(uSh0,c+vec3(-q,0.))+texture(uSh0,c+vec3((r+q)*.42,0.))+texture(uSh0,c-vec3((r+q)*.42,0.)))/6.; }
float sunShadow(){ if(uDir.x>.5) return 1.;
  vec2 p=abs(vS1.xy-.5); float e=smoothstep(.42,.49,max(p.x,p.y)),s=e<1.?shTap(uSh1,vS1,uShP.y):1.; if(e>0.){ s=mix(s,shade_(vW),e); }
  vec2 q=abs(vS0.xy-.5); float w=smoothstep(.44,.495,max(q.x,q.y)); if(w<1.) s*=mix(shNear(vS0),1.,w);
  return s; }
#endif
float gloom(vec3 p){ if(uShB.w<.01) return 1.; vec2 q=p.xz-uShA.xy; vec2 r=abs(vec2(q.x*uShA.z+q.y*uShA.w,-q.x*uShA.w+q.y*uShA.z)); return 1.-uShB.w*smoothstep(uShB.x+7.,uShB.x-7.,r.x)*smoothstep(uShB.y+5.,uShB.y-9.,r.y)*step(p.y,uShB.z); }
vec3 lampLight(vec3 N){
  vec3 o=vec3(0.);
  if(uLampC.x>.001){ float s=0.,far=uShd.w>.5?smoothstep(15.,32.,distance(vW,cameraPosition)):0.;
    if(far<.999) for(int i=0;i<${NLAMP};i++){ vec3 d=uLampP[i].xyz-vW; float r2=dot(d,d); float il=inversesqrt(r2); s+=uLampP[i].w*max(dot(N,d*il)*.85+.15,0.)*smoothstep(.12,.75,d.y*il)/(r2+34.); }
    if(far>.001){ vec2 q=(vW.xz-uShd.xy)*uShd.z+.5,e=abs(q-.5); float m=max(e.x,e.y); if(m<.498) s=mix(s,texture2D(tShade,q).b*.0167*smoothstep(.498,.43,m)*(.42+.58*max(N.y,0.))*smoothstep(10.5,7.,vW.y)*smoothstep(-2.5,-.4,vW.y),far); else s*=1.-far; }
    o+=uLampC*s; }
  if(uHead.w>.001){ vec3 d=vW-uHead.xyz; float r2=dot(d,d); d*=inversesqrt(r2); float c=dot(d,uHeadD.xyz);
    float cone=smoothstep(.90,.992,c)+.16*smoothstep(.55,.95,c); cone*=smoothstep(.10+uHeadD.w*.25,-.02+uHeadD.w*.05,d.y);
    o+=vec3(1.,.84,.58)*uHead.w*cone*(max(dot(N,-d),0.)*.45+.25)*mix(.45,1.,smoothstep(9.,320.,r2))/(1.+r2*.012); }
  return o; }
// from the nearest place on an upright line, and from the middle of it
vec3 siLight(vec3 N){ vec2 q=uSi.xz-vW.xz; vec3 a=vec3(q.x,clamp(vW.y,uSi.y,uSi.y+uSi.w)-vW.y,q.y),b=vec3(q.x,uSi.y+uSi.w*.5-vW.y,q.y); float r=dot(a,a)+.12,s=dot(b,b)+.12,f=(max(dot(N,a)*inversesqrt(r),0.)*.85+.15)/(1.+r*.085)+(max(dot(N,b)*inversesqrt(s),0.)*.85+.15)/(1.+s*.085);
#ifndef NAUNG
  f*=uSiC.w;
#endif
  return uSiC.rgb*f*.5*smoothstep(520.,60.,r); }
// albedo, normal, view, roughness, metalness, occlusion, shadow
vec3 env_(vec3 R,float ro){
#ifdef STREET
  if(ro<.42) return street(R,ro);
#endif
  return envRefl(R,ro); }
vec3 lit(vec3 alb,vec3 N,vec3 Vd,float ro,float me,float ao,float sh){
  ro=clamp(ro,.05,1.); ao*=gloom(vW); vec3 L=uSunDir; float nl=max(dot(N,L),0.),nv=max(dot(N,Vd),.03);
  vec3 F0=mix(vec3(.04),alb,me),dif=alb*(1.-me);
  vec3 H=normalize(L+Vd); float nh=max(dot(N,H),0.),lh=max(dot(L,H),.1); float a=ro*ro,a2=a*a; float d=nh*nh*(a2-1.)+1.;
  vec3 spec=F0*min(a2/(d*d*lh*lh*(ro*4.+2.)),40.);
  vec3 o=(dif+spec)*uSunCol*nl*sh;
  vec4 r=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a4+r.zw;
  float so=clamp(ao*(.55+.45*nv)+ao*ao-.35,0.,1.); vec3 R=reflect(-Vd,N);
  o+=dif*ambient(N)*ao+env_(R,ro)*(F0*ab.x+ab.y)*so*mix(.62,1.,sh*.5+.5);
  if(uNight>.001) o+=(dif+F0*.35*(1.-ro))*lampLight(N)*(ao*.5+.5);
  if(uSiC.w>.001) o+=(dif+F0*.8*(1.-ro))*siLight(N)*(ao*.6+.4);
  return o; }
#ifdef STREET
// car paint: colour, a little metal flake, and a clear coat on top that mirrors the street
vec3 coat(vec3 alb,vec3 N,vec3 Vd,float ao,float sh,float fl){
  float nv=max(dot(N,Vd),0.),F=.055+.945*pow(1.-nv,5.),g=gloom(vW); vec3 L=uSunDir,H=normalize(L+Vd),R=reflect(-Vd,N); float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.);
  vec3 o=alb*(uSunCol*nl*sh*(1.-.3*fl)+ambient(N)*ao*g)+alb*fl*(uSunCol*sh*nl*pow(nh,12.)*1.5+envRefl(R,.55)*.5*ao*g); if(uNight>.001) o+=alb*lampLight(N)*(ao*.5+.5); if(uSiC.w>.001) o+=alb*siLight(N);
  return o*(1.-F)+street(R,.02)*F*clamp(ao*1.3-.12,0.,1.)*g+uSunCol*sh*min(pow(nh,2400.)*90.+pow(nh,220.)*1.1,40.)*step(.001,nl)*(.4+F); }
#endif
vec3 fog(vec3 c,vec3 rd,float dist){ float f=1.-exp(-pow(dist*uFogP.x,1.25)); return mix(c,horizon(rd),f*uFogP.w); }
`;

// Alpha of the HDR target carries motion: 1 = parked, 1+v/10 = moving along the road at v m/s, 20 = bolted to the bike
export const ALPHA_BIKE = '20.0';

// ------------------------------------------------------------------ bending people: a neutral figure in, a pose out
// aX.w: bone * 16 + share of the parent. iC: gait, phase, extra. Gaits: 0 stand, 1 walk, 2 jog, 3 wave, 4 walk with a hand out to the traffic, 5 flag, 6 ride a bicycle, 7 sit, 8 dig, 9 talk on the phone, 10 hold something out or take it, 11 salute
export const BONES = /* glsl */`
vec3 P_,N_; float E_;
void rX(vec3 c,float a){ float s=sin(a),k=cos(a); vec3 p=P_-c; P_=vec3(p.x,p.y*k-p.z*s,p.y*s+p.z*k)+c; N_=vec3(N_.x,N_.y*k-N_.z*s,N_.y*s+N_.z*k); }
void rZ(vec3 c,float a){ float s=sin(a),k=cos(a); vec3 p=P_-c; P_=vec3(p.x*k-p.y*s,p.x*s+p.y*k,p.z)+c; N_=vec3(N_.x*k-N_.y*s,N_.x*s+N_.y*k,N_.z); }
void rY(vec3 c,float a){ float s=sin(a),k=cos(a); vec3 p=P_-c; P_=vec3(p.x*k+p.z*s,p.y,p.z*k-p.x*s)+c; N_=vec3(N_.x*k+N_.z*s,N_.y,N_.z*k-N_.x*s); }
void limb(vec3 p,vec3 n,float b,float sd,vec4 q,float abd,float lean,vec2 hd){ P_=p; N_=n; float odd=step(.5,mod(b,2.));
  if(b>1.5&&b<5.5){ if(odd>.5) rX(vec3(sd*.096,.48,-.004),-q.y); rX(vec3(sd*.09,.88,0.),q.x); return; }
  if(b>5.5){ if(odd>.5){ rX(vec3(sd*.236,1.095,.012),q.w); if(E_!=0.) rZ(vec3(sd*.236,1.095,.012),sd*E_); } rX(vec3(sd*.178,1.355,0.),q.z); rZ(vec3(sd*.178,1.355,0.),sd*abd); }
  else if(b>.5){ rY(vec3(0.,1.46,.005),hd.x); rX(vec3(0.,1.46,.005),hd.y); }
  rX(vec3(0.,.93,0.),-lean); }
void pose(inout vec3 p,inout vec3 n,float code,vec4 g){
  float b=floor(code/16.+.001),w=(code-b*16.)/15.,ph=g.y,ex=g.z,k=g.x;
  if(b>9.5){ vec3 c=b<10.5?vec3(0.,.335,-.60):b<11.5?vec3(0.,.335,.39):vec3(0.,.27,-.02); P_=p; N_=n; if(b<12.5) rX(c,b<11.5?-ph*2.6:-ph); p=P_; n=N_; return; }
  float sd=(b>1.5&&b<3.5)||(b>5.5&&b<7.5)?-1.:1.,f=ph+(sd>0.?3.14159:0.),s=sin(f),c=cos(f),abd=0.,lean=0.,bob=0.; vec4 q=vec4(0.,.02,.05*s,.18); vec2 hd=vec2(0.); E_=0.;
  if(k<.5||k>8.5){ hd.x=.45*sin(ph*.23+ex*9.); lean=.025*sin(ph*.41); if(k>8.5&&k<9.5&&sd>0.) q.zw=vec2(.55,2.35); if(k>9.5){ hd=vec2(0.,.10); lean=k<10.5?.07:-.02; if(sd>0.){ if(k<10.5){ q.zw=vec2(1.22,.30); abd=-.10; } else { q.zw=vec2(.42,.12); abd=1.22; E_=2.62; } } } }
  else if(k<1.5||(k>3.5&&k<4.5)){ q=vec4(.40*s+.03,.10+.88*max(0.,c)*max(0.,c)+.10*max(0.,-s),-.34*s,.26+.16*max(0.,-s)); lean=.03; bob=-.030*abs(sin(ph)); if(k>3.&&sd*ex>0.) { abd=1.18+.06*sin(ph*2.); q.zw=vec2(.12,.10); } if(k>3.) hd.x=-ex*.8; }
  else if(k<2.5){ q=vec4(.14+.62*s,.32+1.30*max(0.,c)*max(0.,c)+.2*max(0.,-s),-.70*s,1.50); lean=.13; bob=.055*abs(cos(ph))-.05; }
  else if(k<3.5){ hd.x=-ex*.4; if(sd>0.) { q.zw=vec2(.25,.2); abd=2.35+.28*sin(ph*3.); } }
  else if(k<5.5){ if(sd>0.) { q.zw=vec2(1.05+.55*sin(ph*1.3),.25); abd=.25; } }
  else if(k<6.5){ float a=.40,z=.40; vec3 H=vec3(0.,.95,.17),F=vec3(0.,.27+.17*cos(f)+.075,-.02-.17*s+.03); vec2 D=vec2(H.z-F.z,H.y-F.y); float d=min(length(D),.795); q.x=atan(D.x,D.y)+acos(clamp(d/(2.*a),-1.,1.)); q.y=3.14159-acos(clamp((2.*a*a-d*d)/(2.*a*a),-1.,1.)); q.zw=vec2(1.60,.10); lean=.82; abd=.02; hd=vec2(.10*sin(ph*.19+ex*9.),.62); (void)z; }
  else if(k<7.5){ q=vec4(1.50,1.46,.42,.95); hd.x=.4*sin(ph*.3+ex*9.); }
  else { float t=sin(ph*1.6+ex*6.); q=vec4(.25*sd+.2,.35,1.0+.35*t,.35); lean=.55+.22*t; hd.y=.15; }
  vec3 p0=p,n0=n; limb(p0,n0,b,sd,q,abd,lean,hd); vec3 a1=P_,m1=N_; if(w>.01){ limb(p0,n0,b>2.5&&mod(b,2.)>.5?b-1.:0.,sd,q,abd,lean,hd); a1=mix(a1,P_,w); m1=mix(m1,N_,w); }
  p=a1; n=normalize(m1); p.y+=bob; if(k>5.5&&k<6.5) p+=vec3(0.,.07,.17); if(k>6.5&&k<7.5) p+=vec3(0.,-.36,0.); }
`.replace('(void)z;', '');

// ------------------------------------------------------------------ bodywork after a blow: sheet metal creases and loses its paint, glass goes white and falls in
// uHitA, uHitB: middle and reach of the two dents in the car's own space. uHitD: which way it was pushed, w 1 for a windscreen. uGore: where somebody struck it, and how much of him stayed
export const WRECK = /* glsl */`
varying vec3 vL; uniform vec4 uHitA,uHitB,uHitD,uGore;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
float fold(vec2 p){ return 1.-abs(vn(p)*2.-1.); }
vec3 cells(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,h=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)); float q=hash(i+g); vec2 o=g+vec2(q,fract(q*57.31))*.9-f; float d=dot(o,o); if(d<a){ b=a; a=d; h=q; } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),h); }
float crease(vec2 u,float k){ vec2 q=u+.10*vec2(vn(u*9.),vn(u*9.+31.)); float a=fold(q*vec2(2.7,3.9)+7.),b=fold(q*vec2(7.3,10.1)+3.); return (a*a*a*.046+b*b*.015+fold(q*23.+13.)*.0030)*k; }
void wreck(inout vec3 alb,inout float ro,inout float me,inout vec3 N,inout vec3 em){
  bool sd=abs(uHitD.x)>.5; vec2 u=sd?vec2(vL.z+.55*vL.x,vL.y+.8*vL.x):vec2(vL.x+.55*vL.z,vL.y+.8*vL.z),c0=sd?vec2(uHitB.z+.55*uHitB.x,uHitB.y+.8*uHitB.x):vec2(uHitB.x+.55*uHitB.z,uHitB.y+.8*uHitB.z);
  float r=min(length(vL-uHitA.xyz)/uHitA.w,length(vL-uHitB.xyz)/uHitB.w),k=smoothstep(1.30,.30,r); vec3 X=dFdx(vW),Y=dFdy(vW); vec3 r1=cross(Y,N),r2=cross(N,X); float D=dot(X,r1),n1=vn(u*9.),n2=vn(u*31.);
  if(kz_>19.5&&kz_<20.5){
    if(uHitD.w>.5){ vec2 p=u-c0; float R=length(p),an=atan(p.y,p.x),t=an*3.3423+.30*vn(vec2(R*7.,an*2.)),a=abs(fract(t)-.5)*.2992*R,b=abs(fract(R*7.5+.55*vn(vec2(an*2.4,5.)))-.5)/7.5,w=.0016+fwidth(R)*.7; float l=max(smoothstep(w*2.,w*.4,a)*smoothstep(1.7,.3,R),smoothstep(w*2.,w*.4,b)*step(.42,hash(vec2(floor(t),floor(R*7.5+.3))))*smoothstep(.95,.2,R)); vec3 c=cells(u*46.); float in_=smoothstep(.24,.08,R+.10*(n1-.5)); l=max(l,in_*(.45+.55*smoothstep(.2,.05,c.y-c.x)));
      alb=mix(alb,vec3(.66,.72,.70),l*.92); ro=mix(ro,.35,l); N=normalize(N+(vec3(c.z,fract(c.z*17.3),fract(c.z*91.7))-.5)*.5*in_); }
    else { vec3 c=cells(u*36.); float fw=fwidth(u.x)*36.+fwidth(u.y)*36.,fd=clamp(1.6-fw*.8,0.,1.),e=mix(.40,1.-smoothstep(.03,.17,c.y-c.x),fd); float j=r-(.50+.62*(n1-.5)+.22*(n2-.5)+.10*(c.z-.5)),hole=smoothstep(.015,-.015,j);
      alb=mix(vec3(.10,.125,.12),vec3(.70,.77,.75),e*.72+.14*n1); alb=mix(alb,vec3(.86,.92,.90),smoothstep(.07,.0,j)*.6); alb=mix(alb,vec3(.004),hole); ro=mix(.14+.25*e,1.,hole); me=0.; N=normalize(N+(vec3(c.z,fract(c.z*17.3),fract(c.z*91.7))-.5)*.42*fd*(1.-hole)); }
  } else if(k>.002){
    vec2 q=u+.10*vec2(n1,vn(u*9.+31.)); float f1=fold(q*vec2(2.7,3.9)+7.),f2=fold(q*vec2(7.3,10.1)+3.),h=crease(u,k); N=normalize(abs(D)*N-sign(D)*((crease(u+dFdx(u),k)-h)*r1+(crease(u+dFdy(u),k)-h)*r2)*1.15);
    float st=vn(sd?vec2(u.x*2.1,u.y*46.):vec2(u.x*44.,u.y*2.3)),chip=smoothstep(.80,.93,f2*.72+n2*.36)*smoothstep(.15,.6,k),scr=smoothstep(.66,.80,st*.72+k*.34)*smoothstep(.25,.75,k),bare=max(chip,scr); float steel=step(.50,vn(u*15.+3.));
    alb=mix(alb,mix(vec3(.23,.23,.22),vec3(.36,.355,.35),steel),bare); me=mix(me,steel*.85,bare); ro=mix(ro,mix(.75,.38,steel),bare); float dk=smoothstep(.45,.0,f1)*k; alb*=1.-.55*dk; ro=mix(ro,.85,dk*.7); float rb=smoothstep(.62,.78,vn(u*vec2(5.,3.)+n2*.4)*.7+k*.28)*k; alb=mix(alb,vec3(.018),rb*.72); ro=mix(ro,.9,rb*.7); em*=1.-k;
  }
  if(uGore.w>.004){ vec3 d=vL-uGore.xyz; vec2 g=sd?d.zy:d.xy; float R=length(d*vec3(1.,.82,1.)),n=vn(u*11.)*.62+vn(u*29.+9.)*.38,s=smoothstep(.02,.09,n*.74+.10-R*1.45); vec2 cc=u*15.; float hh=hash(floor(cc)+5.); s=max(s,smoothstep(.05+.24*hh,.02+.16*hh,length(fract(cc)-.5+(vec2(hh,fract(hh*7.7))-.5)*.4))*step(.60,hh)*smoothstep(.78,.12,R));
    float cx=(sd?vL.z:vL.x)*27.+.35*sin(vL.y*21.),id=floor(cx),hd=hash(vec2(id,3.)),len=uGore.w*(.10+.85*hd*hd),dy=.05*n-d.y; s=max(s,step(.40,hd)*smoothstep(.36,.20,abs(fract(cx)-.5)*(1.4-.4*smoothstep(len-.05,len,dy)))*step(0.,dy)*smoothstep(len,len-.012,dy)*smoothstep(.30,.12,abs(g.x)+.05*n)); s*=min(1.,uGore.w*4.);
    if(r<.42&&kz_>19.5&&kz_<20.5&&uHitD.w<.5) s*=.25; alb=mix(alb,vec3(.115,.0035,.0035)*(.55+.9*n),s*.96); ro=mix(ro,.17,s); me*=1.-s; em*=1.-s*.8; }
}`;

// the face of a car's wheel, drawn: 0 five double spokes, 1 ten thin ones, 2 seven that fork, 3 six broad ones, 4 a pressed cover, 5 nearly closed
const RIMF = /* glsl */`
void rim_(inout vec3 alb,inout float ro,inout float me,inout vec3 N,inout float ao,vec2 ks){ vec2 q=vUv.xy/.64; float r=length(q),k=ks.x,n=k<.5?5.:k<1.5?10.:k<2.5?7.:k<3.5?6.:k<4.5?9.:5.,fw=max(fwidth(q.x),fwidth(q.y))*.9+.002,c=atan(q.y,q.x)*n/6.2831853,f=(fract(c)-.5)*6.2831853/n*r,h,d,m,av;
  if(k<.5){ d=abs(abs(f)-mix(.05,.15,r)); h=.058; av=.34; } else if(k<1.5){ d=abs(f); h=.040+.022*r; av=.42; } else if(k<2.5){ d=abs(abs(f)-.17*smoothstep(.40,1.,r)); h=.058; av=.42; } else if(k<3.5){ d=abs(f); h=.155-.02*r; av=.62; } else if(k<4.5){ d=.10-length(vec2(f,(r-.76)*.8)); h=0.; av=.86; d=d; } else { d=.052-max(abs(f-.10*sin(r*4.2)),abs(r-.62)-.24); h=0.; av=.85; }
  m=smoothstep(h+fw,h-fw,d); m=max(m,max(smoothstep(.25+fw,.25-fw,r),smoothstep(.885-fw,.885+fw,r))); float b=smoothstep(3.,15.,ks.y)*step(.25,r)*step(r,.885); float e=smoothstep(h*.35,h,d)*step(.5,h*9.)*m; m=mix(m,av,b); e*=1.-b;
  float cap=smoothstep(.11+fw,.11-fw,r),nut=smoothstep(.026+fw,.026-fw,length(vec2((fract(atan(q.y,q.x)*5./6.2831853)-.5)*6.2831853/5.*r,r-.175))); vec3 gap=vec3(.006)+.075*smoothstep(.30,.34,r)*smoothstep(.80,.76,r);
  alb=mix(gap,alb*(1.-.45*e),m); alb=mix(alb,vec3(.02),max(cap*.9,nut*.8)); me=mix(.15,.62,m)*(1.-cap*.8); ro=mix(.62,.27+.2*e,m); ao*=mix(.45,1.,m); }
// and of a motorbike's: 10 five cast spokes that fork, 11 three broad ones, 12 wire. Between them one sees through, until they spin too fast
void jari_(inout vec3 alb,inout float ro,inout float me,inout float ao,vec2 ks){ vec2 q=vUv.xy/.73; float r=length(q),a=atan(q.y,q.x)/6.2831853,k=ks.x,fw=max(fwidth(q.x),fwidth(q.y))*.8+.002,m,av,sp=smoothstep(2.5,9.,ks.y);
  if(k>11.5){ float s=max(.009,fw*.6); vec2 d=abs(fract(vec2(a*14.+r*.55,a*14.-r*.55))-.5)/14.*6.2831853*r; m=max(smoothstep(s+fw,s,d.x),smoothstep(s+fw,s,d.y)); av=.12; } else { float n=k<10.5?5.:3.,f=(fract(a*n)-.5)/n*6.2831853*r,h=k<10.5?.060-.012*r:.082-.01*r,d=abs(abs(f)-(k<10.5?.13:.21)*smoothstep(.32,1.,r)); m=smoothstep(h+fw,h-fw,d); av=.38; }
  m=max(m,max(smoothstep(.19+fw,.19-fw,r),smoothstep(.93-fw,.93+fw,r))); if(sp<.5&&m<.45) discard; m=mix(max(m,.6),max(av,max(step(.93,r),step(r,.19))),sp); alb=mix(vec3(.010),alb,m); me*=m; ro=mix(.75,ro,m); ao*=mix(.6,1.,m); }
`;

// ------------------------------------------------------------------ the car bank: corners looked up in a picture, windows and lamps drawn from distances to their edges
const HULLV = /* glsl */`
uniform highp sampler2D tCarV; uniform vec2 uCarT; // rows for each type, the row with the tables
vec4 cf_(int x,int y){ return texelFetch(tCarV,ivec2(x,y),0); }
varying vec4 vI; varying vec4 vH; varying vec3 vL,vLd;
#ifndef SOLID
vec4 aC,aM,aX; vec3 pH_,nH_; vec2 uH_;
void hull_(float ty){ int id=int(position.x+.5),y=int(ty+.5)*int(uCarT.x+.5)+(id>>10),x=(id&1023)*2; vec4 a=cf_(x,y),b=cf_(x+1,y); pH_=a.xyz; float hi=floor(a.w/4096.); vec2 o=vec2(hi,a.w-hi*4096.)/2047.5-1.; vec3 n=vec3(o.x,1.-abs(o.x)-abs(o.y),o.y);
  if(n.y<0.) n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.); nH_=normalize(n); uH_=b.xy; int m=int(b.z+.5)*3,r=int(uCarT.y+.5); aC=cf_(m,r); aM=cf_(m+1,r); aX=cf_(m+2,r); aC.a=b.w; }
#define position pH_
#define normal nH_
#define uv uH_
#endif
`, HULLF = /* glsl */`
uniform sampler2DArray tCar; uniform highp sampler2D tCarV; uniform vec2 uCarT; varying vec4 vI; varying vec4 vH; varying vec3 vLd,vL;
// what shows through a window: seats, the driver, and daylight in the windows across. film: how dark the glass is
vec3 cabin_(vec3 rd,float film){ int t=int(vUv.z+.5),r=int(uCarT.y+.5); vec4 a=texelFetch(tCarV,ivec2(768+t*2,r),0),b=texelFetch(tCarV,ivec2(769+t*2,r),0); vec3 p=vL,d=normalize(vLd); d.x+=d.x==0.?1e-4:0.; d.z+=abs(d.z)<1e-4?1e-4:0.; d.y+=abs(d.y)<1e-4?1e-4:0.;
  float e=min(min(((d.x>0.?a.y:-a.y)-p.x)/d.x,((d.z>0.?b.y:b.z)-p.z)/d.z),((d.y>0.?a.w:a.z-.55)-p.y)/d.y); vec3 h=p+d*max(e,0.); float see=smoothstep(a.z+.0,a.z+.08,h.y)*smoothstep(a.w-.02,a.w-.12,h.y),k=0.; vec3 o=(uAmbH*.045+uAmbU*.02)*mix(.5,1.6,smoothstep(a.w-.9,a.w-.2,h.y));
  for(int i=0;i<3;i++){ if(float(i)>b.w-.5) break; float q=(a.x+.84*float(i)-p.z)/d.z; if(q<.03||q>e) continue; vec3 s=p+d*q; float x=abs(abs(s.x)-.37),y=s.y-a.z,c=smoothstep(.015,-.015,length(max(vec2(x-.15,y+.03),0.))-.09)+smoothstep(.012,-.012,length(max(vec2(x-.065,abs(y-.135)-.035),0.))-.05); k=max(k,min(c,1.)); if(i==0){ vec2 u=vec2(s.x-.37,y-.17); float m=smoothstep(1.06,.94,length(u/vec2(.088,.122))),w=smoothstep(.02,-.02,y-.03+abs(u.x)*.35)*smoothstep(.25,.21,abs(u.x)); if(d.z>0.){ o=mix(o,vec3(.16,.09,.06)*uAmbH,m*.8); o=mix(o,(.25+.5*vec3(hash(vec2(vE.w,1.)),hash(vec2(vE.w,2.)),hash(vec2(vE.w,3.))))*uAmbH*.35,w*.8); k*=1.-max(m,w); see*=1.-max(m,w); } else k=max(k,max(m,w)); } }
  vec3 out_=horizon(rd)*.55; return mix(mix(o,out_,see),(uAmbH*.03+uAmbU*.01),k)*film; }
// trim: 0 plastic, 1 gloss black, 2 chrome, 3 grille, 4 black paint -> shade of grey, rough, metal
vec3 trim_(float id,vec2 q,float w){
  if(id>4.5) return vec3(-1.,.3,0.); if(id<.5) return vec3(.020,.62,0.); if(id<1.5) return vec3(.0055,.07,0.); if(id<2.5) return vec3(.52,.15,1.); if(id>3.5) return vec3(.007,.12,0.);
  float k=vH.x<.5?abs(fract(q.y/.030)-.5)*2.:vH.x<1.5?max(abs(fract((q.x+q.y)/.036)-.5),abs(fract((q.x-q.y)/.036)-.5))*2.:vH.x<2.5?abs(fract(q.x/.026)-.5)*2.:max(abs(fract(q.x/.052)-.5),abs(fract(q.y/.024)-.5))*2.; float f=clamp(w/.018,0.,1.),b=mix(smoothstep(.52,.74,k),.38,f); return vec3(mix(.0025,.055,b),mix(.7,.22,b),b*.55); }
// which piece lies here, at four spots around the dot: next to each other when close, spread over what the dot covers when far
vec4 at_(ivec3 t,vec2 g,vec2 f,float w,out vec2 fw){ float n=w/.0088; if(n<1.1){ fw=smoothstep(.12,.88,f); return vec4(texelFetch(tCar,t,0).a,texelFetch(tCar,t+ivec3(1,0,0),0).a,texelFetch(tCar,t+ivec3(0,1,0),0).a,texelFetch(tCar,t+ivec3(1,1,0),0).a); } fw=vec2(.5); vec2 o=vec2(.27,.23)*min(n,9.); ivec2 hi=ivec2(639,271); return vec4(texelFetch(tCar,ivec3(clamp(ivec2(g+.5+o*vec2(-1.,-1.)),ivec2(0),hi),t.z),0).a,texelFetch(tCar,ivec3(clamp(ivec2(g+.5+o*vec2(1.,-1.)),ivec2(0),hi),t.z),0).a,texelFetch(tCar,ivec3(clamp(ivec2(g+.5+o*vec2(-1.,1.)),ivec2(0),hi),t.z),0).a,texelFetch(tCar,ivec3(clamp(ivec2(g+.5+o),ivec2(0),hi),t.z),0).a); }
// lamps: 0 the dark house of a headlamp, 1 lens, 2 white line, 3 tail, 4 brakes only, 5 indicator, 6 reversing, 7 reflector -> colour, metal; the light it gives
vec4 lamp_(float id,vec2 q,float d,float w,out vec3 l){ float on=vI.x,br=vI.y,am=vL.x<0.?vI.z:vI.w; l=vec3(0.); float loop=mix(.45,smoothstep(.0045,.0075,d)*smoothstep(.0185,.0145,d),smoothstep(.02,.004,w)),pr=mix(.5,abs(fract(q.x/.016)-.5)+abs(fract(q.y/.016)-.5),smoothstep(.008,.002,w));
  if(id<.5) return vec4(vec3(.030,.032,.036)+smoothstep(.35,.5,abs(fract(q.x/.024)-.5))*smoothstep(.006,.002,w)*.05,.25);
  if(id<1.5){ l=vec3(1.,.93,.80)*(10.*on+.05); return vec4(vec3(.62,.66,.70),.35); }
  if(id<2.5){ l=vec3(.92,.97,1.)*(.55+3.2*on); return vec4(.72,.74,.76,0.); }
  if(id<3.5){ l=vec3(1.,.022,.010)*(on*(.55+3.4*loop)+br*(5.+7.*loop)); return vec4(mix(vec3(.17,.005,.005),vec3(.55,.018,.014),loop*.75+.25*pr),0.); }
  if(id<4.5){ l=vec3(1.,.022,.010)*br*11.; return vec4(.13,.004,.004,0.); }
  if(id<5.5){ l=vec3(1.,.40,.02)*am*8.; return vec4(mix(vec3(.30,.105,.012),vec3(.52,.20,.025),pr),0.); }
  if(id<6.5) return vec4(mix(vec3(.34,.35,.36),vec3(.62,.63,.64),pr),0.);
  return vec4(mix(vec3(.17,.004,.004),vec3(.46,.012,.010),pr),0.); }
// what the sheet says about this dot. returns how much of it is bare paint
float skin_(inout vec3 alb,inout float ro,inout float me,inout vec3 em,out float gl){
  vec2 m=vH.yz,q=vUv.xy*m,dx=dFdx(q),dy=dFdy(q); float w=sqrt(max(dot(dx,dx),dot(dy,dy))),e=clamp(w*.62,.0009,.04)/.04; vec4 s=texture(tCar,vUv)*2.0079-1.0079; vec3 k=clamp(.5+.5*s.rgb/e,0.,1.); gl=0.;
  float bare=(1.-k.r)*(1.-k.g)*(1.-k.b); if(bare>.995) return 1.; vec2 g=clamp(vUv.xy*vec2(640.,272.)-.5,vec2(0.),vec2(638.,270.)); ivec3 t=ivec3(ivec2(g),int(vUv.z+.5)); vec2 f=fract(g); vec3 a=vec3(0.); float r=.3,mt=0.;
  vec2 fw; if(k.g>.004){ vec4 id=mod(floor(at_(t,g,f,w,fw)*63.75+.5),8.); vec3 o=trim_(id.x,q,w); if(any(notEqual(id.xyz,id.yzw))) o=mix(mix(o,trim_(id.y,q,w),fw.x),mix(trim_(id.z,q,w),trim_(id.w,q,w),fw.x),fw.y); a=o.x<0.?alb*.72:vec3(o.x); r=o.y; mt=o.z; }
  // glass, nearly black from outside, with the paler band of the film along the top of it
  if(k.r>.004){ float in_=clamp(s.r*.04/.03,0.,1.); a=mix(a,mix(vec3(.004),vec3(.0045,.0065,.0065),in_),k.r); r=mix(r,.05,k.r); mt*=1.-k.r; gl=k.r; { float fl=fract(vE.w*5.3); em+=k.r*cabin_(normalize(vW-cameraPosition),vUv.x<vH.w?.42:.10+.26*fl*fl); } }
  if(k.b>.004){ vec4 id=floor(at_(t,g,f,w,fw)*7.96875+.03); float d=s.b*.04; vec3 l; vec4 c=lamp_(id.x,q,d,w,l); if(any(notEqual(id.xyz,id.yzw))){ vec3 lb,lc,ld; vec4 cb=lamp_(id.y,q,d,w,lb),cc=lamp_(id.z,q,d,w,lc),cd=lamp_(id.w,q,d,w,ld); c=mix(mix(c,cb,fw.x),mix(cc,cd,fw.x),fw.y); l=mix(mix(l,lb,fw.x),mix(lc,ld,fw.x),fw.y); }
    a=mix(a,c.rgb*mix(.35,1.,smoothstep(0.,.0035,d)),k.b); r=mix(r,.07,k.b); mt=mix(mt,c.a,k.b); em=mix(em,l,k.b); gl*=1.-k.b; }
  alb=a; ro=r; me=mt; return bare; }
`;

// ------------------------------------------------------------------ a figure with a real skeleton: twenty-two joints, up to three of them on a corner (aX.w; aJ: two more joints, their weights)
export const RIG = /* glsl */`
      #ifdef LIPAT
        attribute vec4 aD; uniform vec4 uLk[6]; uniform float uDm; float lk_(float j){ int i=int(j+.5); return uLk[i/4][i-(i/4)*4]; }
      #endif
      attribute vec4 aJ; uniform vec4 uRg[66];
      vec3 rg_(int i,vec4 v){ return vec3(dot(uRg[i],v),dot(uRg[i+1],v),dot(uRg[i+2],v)); }
      void rig_(inout vec4 p,inout vec3 n){ int a=int(aX.w+.5)*3,b=int(aJ.x+.5)*3,c=int(aJ.y+.5)*3; float u=aJ.z/255.,w=aJ.w/255.,k=1.-u-w; vec4 p0=p,n0=vec4(n,0.); p.xyz=rg_(a,p0)*k; n=rg_(a,n0)*k; if(u>.002){ p.xyz+=rg_(b,p0)*u; n+=rg_(b,n0)*u; } if(w>.002){ p.xyz+=rg_(c,p0)*w; n+=rg_(c,n0)*w; } }
      #ifdef LIPAT
        float lipat_(inout vec4 p){ float u=aJ.z/255.,w=aJ.w/255.,k=clamp(lk_(aX.w)*(1.-u-w)+lk_(aJ.x)*u+lk_(aJ.y)*w,0.,1.); p.xyz+=aD.xyz*(uDm*k); return k; }
      #endif
`;

// ------------------------------------------------------------------ "uber" material: everything built from vertex data
export function uberMaterial(o = {}) {
  return new T.ShaderMaterial({
    name: o.name || 'uber', side: o.side ?? (o.orang?.lipat ? T.DoubleSide : T.FrontSide), defines: { ...(o.vehicle ? { VEH: 1 } : {}), ...((o.vehicle && !o.prop && !o.body && !o.orang) || o.cockpit ? { STREET: 1 } : {}), ...(o.orang ? { ORANG: 1 } : {}), ...(o.orang?.topeng ? { TOPENG: 1 } : {}), ...(o.orang?.pudar ? { PUDAR: 1 } : {}), ...(o.orang?.kilau ? { KILAU: 1 } : {}), ...(o.orang?.kp ? { NAUNG: 1 } : {}), ...(o.orang?.lipat ? { LIPAT: 1 } : {}), ...(o.prop ? { PROP: 1 } : {}), ...(o.tall ? { TALL: 1 } : {}), ...(o.cockpit ? { COCK: 1 } : {}), ...(o.dust ? { DUST: 1 } : {}), ...(o.body ? { BODY: 1 } : {}), ...(o.wreck ? { WRECK: 1 } : {}), ...(o.legs ? { LEGS: 1 } : {}), ...(o.skin ? { SKIN: 1 } : {}), ...(o.rig ? { RIG: 1 } : {}), ...(o.hull ? { HULL: 1 } : {}), ...(o.solid ? { SOLID: 1 } : {}) },
    uniforms: { ...U, ...(o.hull ? { tCarV: v(o.hull.tex), uCarT: v(new T.Vector2(o.hull.rows, o.hull.table)), tCar: v(o.hull.sheet) } : {}), tAtlas: o.atlas || v(null), ...(o.hull ? {} : { uRect: o.rects || v([new T.Vector4()]) }), uNrm: v(o.normal ?? 1), uLit: v(1), ...(o.wreck ? { uHitA: v(new T.Vector4(0, 0, 0, 1)), uHitB: v(new T.Vector4(0, 0, 0, 1)), uHitD: v(new T.Vector4(0, 0, 1, 0)), uGore: v(new T.Vector4()), uShat: v(0) } : {}), ...(o.legs ? { uLeg: v(new Float32Array(72)) } : {}), ...(o.skin ? { uBn: v(new Float32Array(120)) } : {}), ...(o.rig ? { uRg: o.rig } : {}), ...(o.orang ? { tOA: v(o.orang.a), tOR: v(o.orang.r), ...(o.orang.topeng ? { uLuka: v(0) } : {}), ...(o.orang.pudar ? { uPudar: v(0) } : {}), ...(o.orang.kilau ? { uKilau: o.orang.kilau } : {}), ...(o.orang.kp ? { uKp: o.orang.kp } : {}), ...(o.orang.lipat ? { tOB: v(o.orang.lipat.b), tKn: o.orang.lipat.kain, uKs: v(o.orang.lipat.ks), uLk: o.orang.lipat.lk, uDm: v(o.orang.lipat.dm) } : {}) } : {}) },
    vertexShader: VERT_LIB + /* glsl */`
      ${o.hull && !o.solid ? '' : 'attribute vec4 aC; attribute vec4 aM; attribute vec4 aX;'}
      ${o.hull ? HULLV : ''}
      #ifdef VEH
        attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;
      #endif
      ${o.hull ? '' : `uniform vec4 uRect[${o.nrect || 1}];`} uniform float uNight,uTime,uFlap;
      #ifdef TOPENG
        uniform float uLuka;
      #endif
      varying vec3 vN; varying vec4 vC; varying vec4 vM; varying vec4 vE; varying vec3 vUv; varying vec2 vK;
      #ifdef COCK
        varying vec3 vO,vOn;
      #endif
      #if defined(WRECK) && !defined(HULL)
        varying vec3 vL;
      #endif
      #ifdef LEGS
        attribute vec3 aL; uniform vec4 uLeg[18];
        vec3 lg_(int i,vec4 v){ return vec3(dot(uLeg[i],v),dot(uLeg[i+1],v),dot(uLeg[i+2],v)); }
      #endif
      #ifdef SKIN
        uniform vec4 uBn[30];
        vec3 bn_(int i,vec4 v){ return vec3(dot(uBn[i],v),dot(uBn[i+1],v),dot(uBn[i+2],v)); }
      #endif
      ${o.rig ? RIG : ''}
      ${o.orang?.kp ? NAUNGV : ''}
      ${o.body ? BONES : ''}
      void main(){
        #if defined(HULL) && !defined(SOLID)
          hull_(iD.w);
        #endif
        vec4 p=vec4(position,1.); vec3 n=normal;
        #ifdef LEGS
          { int b_=int(aL.x+.5)*9; vec4 p0=p,n0=vec4(n,0.); if(aL.z>.5){ p.xyz=lg_(b_+6,p0); n=lg_(b_+6,n0); } else { p.xyz=mix(lg_(b_,p0),lg_(b_+3,p0),aL.y); n=mix(lg_(b_,n0),lg_(b_+3,n0),aL.y); } }
        #endif
        #ifdef SKIN
          { int b_=int(aX.w/16.+.001),q_=0; float w_=(aX.w-float(b_)*16.)/15.; if(b_>9) b_=0; if(b_>2&&b_-(b_/2)*2==1) q_=b_-1; vec4 p0=p,n0=vec4(n,0.); p.xyz=bn_(b_*3,p0); n=bn_(b_*3,n0); if(w_>.01){ p.xyz=mix(p.xyz,bn_(q_*3,p0),w_); n=mix(n,bn_(q_*3,n0),w_); } }
        #endif
        #ifdef RIG
          #ifdef TOPENG
            if(uFlap>.01&&aM.w>.5) p.xyz+=n*(aM.w/255.*uFlap*(.0040+.0085*(sin(position.y*37.+position.x*19.-uTime*31.)*.6+sin(position.y*59.-position.x*31.+position.z*23.-uTime*47.)*.4)));
          #endif
          float lp_=0.;
          #ifdef LIPAT
            lp_=lipat_(p);
          #endif
          rig_(p,n);
        #endif
        #ifdef NAUNG
          vB=vec4(naung_(p.xyz,normalize(n),uSunDir),step(3.5,aX.x)*step(aX.x,4.5),lp_);
        #endif
        #ifdef BODY
          { vec3 q_=p.xyz,n_=n; pose(q_,n_,aX.w,iC); p.xyz=q_; n=n_; }
        #endif
        #if defined(WRECK) || defined(HULL)
          vL=position;
        #endif
        #ifdef COCK
          vO=position; vOn=normal;
          if(abs(aM.z-4.)<.5&&uFlap>.01){ float sl=step(aC.b,aC.g); p.xyz+=n*(sin(position.x*64.+position.z*47.-uTime*58.)*.55+sin(position.y*83.+position.z*31.+uTime*41.)*.45)*mix(.0014,.0062,sl)*uFlap; }
        #endif
        #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
        #endif
        #ifndef USE_INSTANCING
          vec4 ey_=modelViewMatrix*p; // nine kilometres from the middle of the map a float is too coarse for what is an arm's length away: this goes straight to the camera
        #endif
        p=modelMatrix*p; n=normalize(mat3(modelMatrix)*n);
        vec3 c=aC.rgb*aC.rgb; float sp=0.; vec3 e=vec3(0.); float kd=floor(aX.y+.5); vK=vec2(0.);
        #ifdef TOPENG
          if(uLuka>.01){ vec3 q_=position; float ax_=abs(q_.x); /* where he scrapes along: elbows, knees, hands, shoulder */ float w_=max(max(smoothstep(.17,.03,distance(vec2(ax_,q_.y),vec2(.30,1.17))),smoothstep(.18,.04,distance(vec2(ax_,q_.y),vec2(.14,.52)))),max(smoothstep(.15,.03,distance(vec2(ax_,q_.y),vec2(.43,.90))),smoothstep(.20,.05,distance(q_,vec3(-.20,1.40,.02))))); vK.y=uLuka*(.30+w_); }
        #endif
        #if defined(VEH) && defined(STREET)
          #ifdef HULL
            if(aM.w>.5) vK.x=-1.;
          #else
            if(aX.x>1.5&&aX.x<2.5&&aM.x<80.) vK.x=-1.; // lacquered
          #endif
        #endif
        #ifdef VEH
          if(aX.x>2.5)
            #ifdef ORANG
              c*=aX.x>3.5?mix(vec3(.96,.91,.86),vec3(1.26,1.29,1.32),iC.z):iD.rgb; // 4: skin, no two people the same brown
            #elif defined(BODY)
              c*=iD.rgb;
            #else
              c*=mix(iA.rgb,iB.rgb,.5);
            #endif
          else if(aX.x>1.5) c*=iB.rgb; else if(aX.x>.5) c*=iA.rgb;
          #ifdef BODY
            if(aX.x<.5&&aM.z<.5&&aC.r>.52&&aC.r>aC.b*1.2) c*=mix(vec3(.74,.70,.66),vec3(1.22,1.25,1.30),iC.z); // no two people the same brown
          #endif
          sp=iA.w;
          #ifdef PROP
            float on=iC.x*smoothstep(.30,.55,uNight);
          #else
            float on=iC.x;
          #endif
          if(kd==1.) { e=vec3(1.,.93,.8)*9.*on;
          #ifdef PROP
            e*=smoothstep(.10,.30,uNight);
          #endif
          } else if(kd==2.) e=vec3(1.,.03,.015)*(on*1.6+iC.y*7.); else if(kd==3.) e=vec3(1.,.03,.015)*iC.y*7.;
          else if(kd==4.) e=vec3(1.,.42,.02)*iC.z*8.; else if(kd==5.) e=vec3(1.,.34,.02)*iC.w*8.;
          else if(kd==24.||kd==25.) e=vec3(iB.xy,0.); else if(kd==6.) {
          #ifdef PROP
            float q_=floor(aX.w/64.),w_=aX.w-q_*64.,h_=fract(iB.w*7.31+w_*.137); e=vec3(w_>29.5?.95:w_>10.5?.58+.42*h_:h_,q_<.5?.6:q_-1.,on); // which room, how high up in it, any light at all: the rest is worked out dot by dot
          #else
            e=vec3(1.,.74,.42)*on*.55*step(.35,fract(iB.w*7.31+mod(aX.w,64.)*.137));
          #endif
          } else if(kd==27.) e=vec3(on); else if(kd==8.) e=c*on*4.; else if(kd==14.) e=c*5.; else if(kd==9.) e=vec3(1.,.8,.55)*on*1.6;
          #ifdef HULL
          vI=iC; { vec4 t_=cf_(512+int(iD.w+.5),int(uCarT.y+.5)); vH=vec4(t_.w,t_.x,t_.y,cf_(769+int(iD.w+.5)*2,int(uCarT.y+.5)).x); if(aX.x>.5&&uv.y>.678) vH.yz=vec2(t_.z,2.9); } vLd=(p.xyz-cameraPosition)*mat3(modelMatrix)*mat3(instanceMatrix);
          if(kd==23.){ if(iD.z<.5) p.xyz=vec3(0.,-90.,0.); e=vec3(1.,.95,.8)*uNight*2.2; }
          if(aX.z>.5){ float id=aX.z<1.5?iD.x:iD.y; vec4 r=cf_(int(max(id,0.)+.5),int(uCarT.y+.5)+1); vUv=vec3(r.xy+uv*r.zw,0.); vK.x=1.; if(id<-.5) vK.x=2.; } else if(kd==22.) vUv=vec3(uv,iD.w); else
          #else
          if(aX.z>.5){ float id=aX.z<1.5?iD.x:aX.z<2.5?iD.y:aX.z<3.5?iD.z:iD.w; vec4 r=uRect[int(id+.5)]; vUv=vec3(r.xy+uv*r.zw,0.); vK.x=1.; if(id<-.5) vK.x=2.; } else
          #endif
        #else
          if(kd==8.||kd==14.) e=c*4.; else if(kd==9.) e=vec3(1.,.8,.55)*1.6*uNight; else if(kd==28.) e=c*vec3(1.,.80,.55)*uNight*mix(1.15,.22,clamp(position.y/3.2,0.,1.)); // lit from below by lamps in the grass
          if(aX.z>.5){ vec4 r=uRect[int(aX.w+.5)]; vUv=vec3(r.xy+uv*r.zw,0.); vK.x=1.; } else
        #endif
        #ifdef BODY
          vUv=vec3(uv*2.3,aM.z); // cloth is woven finer than what lies on the seats
        #else
          vUv=vec3(uv,aM.z);
        #endif
        #ifdef DUST
          vK.y=smoothstep(1.5,.15,position.y);
          #if defined(USE_INSTANCING) && defined(STREET)
            if(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz)<.6) vK.y=.20;
          #endif
        #endif
        vC=vec4(c,aC.a); vM=vec4(aM.x/255.,aM.y/255.,kd,sp); vE=vec4(e,0.); vN=n;
        #ifdef COCK
          vE.w=aM.w;
        #endif
        #ifdef VEH
          vE.w=iB.w;
        #endif
        #if defined(PROP) && !defined(TALL)
          p.y-=sink(p.xyz);
        #endif
        sun_coords(p.xyz,n);
        #if defined(USE_INSTANCING) || defined(PROP)
          gl_Position=projectionMatrix*viewMatrix*p;
        #else
          gl_Position=projectionMatrix*ey_;
        #endif
      }`,
    fragmentShader: FRAG_LIB + /* glsl */`
      precision highp sampler2DArray;
      uniform sampler2DArray tDet,tDetN; uniform sampler2D tAtlas,tMacro; uniform float uNrm;
      #ifdef ORANG
        uniform sampler2D tOA,tOR;
      #endif
      #ifdef LIPAT
        uniform sampler2D tOB; uniform sampler2DArray tKn; uniform float uKs;
      #endif
      #ifdef PUDAR
        uniform float uPudar;
        #endif
        #ifdef KILAU
        uniform vec4 uKilau;
      #endif
      varying vec3 vN; varying vec4 vC; varying vec4 vM; varying vec4 vE; varying vec3 vUv; varying vec2 vK;
      ${o.orang?.kp ? NAUNGF : ''}
      #ifdef COCK
        varying vec3 vO,vOn; uniform mat4 modelMatrix;
      #endif
      ${o.hull ? HULLF : o.vehicle && !o.prop && !o.body ? RIMF : ''}
      ${o.wreck ? 'float kz_; uniform float uShat;' + (o.hull ? WRECK.replace('varying vec3 vL;', '') : WRECK) : ''}
      void main(){
        vec3 Vd=cameraPosition-vW; float dist=length(Vd); Vd/=dist;
        vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
        vec3 alb=vC.rgb; float ro=vM.x,me=vM.y; vec3 gEmit=vec3(0.);
        vec3 ev_=vE.rgb; float ao_=vC.a;
        #ifdef HULL
          float bare_=1.,kaca_=0.; vec3 pa_=vC.rgb; float pr_=vM.x;
        #endif
        if(vK.x>.5){ if(vK.x>1.5) discard; vec4 pt=texture(tAtlas,vUv.xy); vec3 g0=texture(tDet,vec3(vUv.xy*vec2(5.,9.),0.)).rgb*2.; alb=mix(alb*g0*g0,pt.rgb,pt.a); if(vM.z>15.5&&vM.z<16.5) gEmit=pt.rgb*2.6;
          else if(vM.z>26.5&&vM.z<27.5){ gEmit=alb*vE.r*.80; ev_=vec3(0.); } // a box of light with a name on it
          #ifdef PROP
            else if(uNight>.02&&uHead.w>.001){ vec3 h_=vW-uHead.xyz; float l_=length(h_); gEmit=pt.rgb*pt.a*(uNight*.34*smoothstep(.80,.97,dot(h_/l_,uHeadD.xyz))*smoothstep(190.,60.,l_)*smoothstep(.15,.6,abs(dot(N,Vd)))); }
          #endif
        }
        #ifdef ORANG
        else {
          #ifdef PUDAR
            if(uPudar>.01&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<uPudar) discard; /* he stands in front of the eye: only dots of him are left */
          #endif
          #ifdef TOPENG
            vec4 cl_=texture(tOA,vUv.xy); alb=cl_.rgb*mix(vec3(1.),alb,clamp(cl_.a*2.-1.,0.,1.)); if(vK.y>.01){ float n_=texture(tDet,vec3(vUv.xy*7.,6.)).r+.6*texture(tDet,vec3(vUv.yx*17.,0.)).r-.8; float bl=smoothstep(.42,.62,vK.y*.95+n_*.75-.02); vec3 kt=mix(alb,alb*vec3(.60,.52,.44)+vec3(.012,.010,.008),min(1.,vK.y*1.6)*.55); alb=mix(kt,vec3(.150,.0045,.0035),bl*.93); ro=mix(min(1.,ro+.15*vK.y),.30,bl); }
          #else
            alb*=texture(tOA,vUv.xy).rgb;
          #endif
          vec3 tr=texture(tOR,vUv.xy).xyz;
          #ifdef LIPAT
            float lp_=0.;
            #ifdef NAUNG
              lp_=vB.w;
            #endif
            vec4 tb=texture(tOB,vUv.xy); tr=clamp(tr+(tb.xyz*2.-1.)*vec3(lp_,lp_,lp_),0.,1.); ro=max(.04,tb.a); ao_*=(.12+.88*tr.z)*(gl_FrontFacing?1.:.30); vec2 kn_=vec2(0.); if(vUv.z>.5&&dist<6.){ vec4 kn=texture(tKn,vec3(vUv.xy*uKs,vUv.z-1.)); float kk=smoothstep(6.,2.5,dist); kn_=(kn.xy*2.-1.)*kk; ro=clamp(ro+(kn.z-.5)*.5*kk,.05,1.); alb*=1.+(kn.a-.5)*1.1*kk; }
          #else
            ao_*=.62+.38*sqrt(tr.z);
          #endif
          if(dist<26.){ vec2 nx=(tr.xy*2.-1.)*smoothstep(26.,12.,dist);
          #ifdef LIPAT
            nx+=kn_*.8;
          #endif
          vec3 p1=dFdx(vW),p2=dFdy(vW); vec2 d1=dFdx(vUv.xy),d2=dFdy(vUv.xy); vec3 c2=cross(p2,N),c1=cross(N,p1),tt=c2*d1.x+c1*d2.x,bb=c2*d1.y+c1*d2.y; float im=inversesqrt(max(max(dot(tt,tt),dot(bb,bb)),1e-20)); N=normalize(N*sqrt(max(.04,1.-dot(nx,nx)))+(tt*nx.x+bb*nx.y)*im); } }
        #else
        #ifdef HULL
        else if(vM.z>21.5&&vM.z<22.5){ bare_=skin_(alb,ro,me,gEmit,kaca_); }
        #endif
        #if defined(VEH) && defined(STREET) && !defined(HULL)
        else if(vM.z>23.5&&vM.z<24.5){ rim_(alb,ro,me,N,ao_,vE.xy); ev_=vec3(0.); }
        else if(vM.z>24.5&&vM.z<25.5){ jari_(alb,ro,me,ao_,vE.xy); ev_=vec3(0.); }
        #endif
        #ifdef COCK
        else if(vUv.x>5000.){ vec3 an=pow(abs(normalize(vOn)),vec3(4.)); an/=an.x+an.y+an.z; vec3 q=vO*vUv.y; vec3 ux=vec3(q.z,-q.y,vUv.z),uy=vec3(q.x,q.z,vUv.z),uz=vec3(q.x,-q.y,vUv.z);
          vec3 dt=(texture(tDet,ux).rgb*an.x+texture(tDet,uy).rgb*an.y+texture(tDet,uz).rgb*an.z)*2.; alb*=dt*dt; vec3 a=texture(tDetN,ux).xyz,b=texture(tDetN,uy).xyz,c=texture(tDetN,uz).xyz; ro=clamp(ro+(a.z*an.x+b.z*an.y+c.z*an.z-.6)*.35,.05,1.);
          a=a*2.-1.; b=b*2.-1.; c=c*2.-1.; N=normalize(N+mat3(modelMatrix)*(vec3(0.,-a.y,a.x)*an.x+vec3(b.x,0.,b.y)*an.y+vec3(c.x,-c.y,0.)*an.z)*uNrm); }
        #endif
        #ifdef PROP
        else if(vM.z>10.5&&vM.z<13.5){ vec2 q=vUv.xy/.42,fw=max(fwidth(q),1e-3); vec3 g=texture(tDet,vec3(vUv.xy*.6,6.)).rgb*2.; vec3 wall=alb*mix(vec3(1.),g,.5);
          if(vM.z>12.5){ float r=abs(fract(q.x/.42)-.5)*2.; float k=clamp(1.-fw.x*3.,0.,1.); alb=wall*(1.-.42*k*smoothstep(.55,.95,r)); ro=.55; float j=step(fract(q.y/6.),.012*(1.+fw.y)); alb*=1.-.4*j; }
          else { bool gl=vM.z>11.5; vec2 cell=gl?vec2(1.55,3.9):vec2(3.5,3.15); vec2 c=q/cell,id=floor(c),f=fract(c),w=fw/cell; float h=hash(id+floor(vE.w*97.)),fade=clamp(1.4-max(w.x,w.y)*1.6,0.,1.); vec2 lo=gl?vec2(.035,.30):vec2(.14,.30),hi=gl?vec2(.965,.985):vec2(.86,.92);
            vec2 a=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f)); float win=a.x*a.y; float cur=step(.55,h)*step(f.x,.3+.5*fract(h*7.)); vec3 glass=gl?vec3(.035,.055,.065)*(.8+.4*h):mix(vec3(.030,.038,.045),vec3(.33,.31,.27),cur*.55*step(.5,f.x+h*.5));
            float bal=gl?0.:step(.45,fract(id.x*.5))*0.+(1.-smoothstep(.27,.27+w.y,f.y))*step(.06,f.x)*step(f.x,.94); vec3 fac=wall*(gl?mix(.55,.9,step(.02,f.y)):1.); fac=mix(fac,wall*.62,bal*.55*step(.12,f.y)); fac*=1.-.35*(1.-smoothstep(.0,.05+w.y,f.y));
            float avg=gl?.62:.44; float ww=mix(avg,win,fade); alb=mix(fac,glass,ww); ro=mix(.8,.10,ww*fade); me=0.; float lit_=step(uLarut*.6+(gl?.344:.404),fract(h*13.7+vE.w))*win*smoothstep(.30,.55,uNight); alb=mix(alb,vec3(0.),lit_*.5); gEmit=mix(vec3(1.,.72,.40),vec3(.85,.92,1.),step(.6,fract(h*31.)))*lit_*(gl?.55:.75); } }
        #endif
        else {
          #ifdef PROP
            if(vM.z>5.5&&vM.z<6.5){ float h=vE.x,v=clamp(vE.y,0.,1.); ev_=vE.z>.01?step(uLarut,h)*vE.z*mix(vec3(1.,.74,.44),vec3(.80,.92,1.),step(.46,fract(h*17.31)))*(fract(h*41.7)>.66?.26:mix(.16,.78,v*v)):vec3(0.); }
          #endif
          float lac=vK.x<-.5?1.:0.; vec3 dt=texture(tDet,vUv).rgb*2.;
          #ifdef BODY
            dt=mix(vec3(1.),dt,.34);
          #endif
          alb*=mix(dt*dt,vec3(1.),lac*.85);
          if(dist<45.&&lac<.5){ vec3 nt=texture(tDetN,vUv).xyz; vec2 nx=(nt.xy*2.-1.)*uNrm; ro=clamp(ro+(nt.z-.6)*.35,.05,1.);
            #ifdef BODY
              nx*=.24;
            #endif
            vec3 p1=dFdx(vW),p2=dFdy(vW); vec2 d1=dFdx(vUv.xy),d2=dFdy(vUv.xy); vec3 c2=cross(p2,N),c1=cross(N,p1);
            vec3 tt=c2*d1.x+c1*d2.x,bb=c2*d1.y+c1*d2.y; float im=inversesqrt(max(max(dot(tt,tt),dot(bb,bb)),1e-14));
            N=normalize(N+(tt*nx.x+bb*nx.y)*im*smoothstep(45.,18.,dist)); }
        }
        #endif
        #ifdef COCK
          if(vE.w>.5){ // the rider's own jacket and gloves, as others see them on him. vE.w: 1 sleeve on the hand, 2 forearm, 4 skin of the hand
            vec3 dd_=clamp(alb/max(vC.rgb,vec3(1e-3)),0.,2.2); float g_=dd_.g;
            if(vE.w<2.5){ float s_=vE.w<1.5?vO.z-.118:vO.z,f_=fwidth(s_)+1e-5; float cu_=smoothstep(.016+f_,.016-f_,s_),hi_=smoothstep(.148+f_,.148-f_,s_),pi_=smoothstep(.0048+f_,.0048-f_,abs(s_-.1535)); vec2 q_=vE.w<1.5?vec2(abs(vO.x)-.012,vO.y-.0325):vO.xy; float rb_=.5+.5*sin(atan(q_.y,q_.x)*40.);
              alb=mix(alb,vec3(.0125,.0135,.0150)*g_,hi_); alb=mix(alb,vec3(.78,.80,.77)*mix(1.,g_,.4),pi_); alb=mix(alb,vec3(.0095)*(.45+1.1*rb_),cu_); ro=mix(ro,.62,hi_*(1.-cu_)); ao_*=1.-.45*smoothstep(.010,.0,abs(s_-.017))-.25*smoothstep(.006,.0,abs(s_-.1475)); }
            else { float f_=fwidth(vO.z)+1e-5,k_=smoothstep(-.034-f_,-.034+f_,vO.z); float j_=smoothstep(.0035,.0,abs(vO.z+.031)),pd_=smoothstep(.022,.012,abs(vO.z+.006))*smoothstep(.2,.7,N.y); alb=mix(alb,mix(vec3(.0125,.0130,.0145),vec3(.030,.033,.037),pd_)*(1.-.5*j_)*mix(1.,g_,.5),k_); ro=mix(ro,.58-.14*pd_,k_); }
          }
        #endif
        #ifdef WRECK
          kz_=vM.z;
          #ifdef HULL
            if(kaca_>.5&&uShat>.5&&(abs(uHitD.x)>.5?vL.x*uHitD.x<0.&&abs(vL.z-uHitA.z)<.9:uHitD.w>.5?vUv.x<vH.w:vUv.x>.86)) kz_=20.;
          #endif
          wreck(alb,ro,me,N,gEmit);
        #endif
        #ifdef DUST
          float du=vK.y*(.35+.65*texture2D(tMacro,vUv.xy*.31+vW.y*.11).r)*.34; alb=mix(alb,vec3(.30,.245,.18),du*(1.-me*.5)); ro=mix(ro,.9,du);
        #endif
        ro=mix(ro,ro*.55,uWet*.7);
        vec3 c;
        #ifdef HULL
          if(vK.x<-.5){ float sh_=sunShadow(); c=vec3(0.);
            #ifdef DUST
              pa_=mix(pa_,vec3(.30,.245,.18),du*.8);
            #endif
            #ifdef WRECK
              if(bare_>.5) pa_=alb;
            #endif
            if(bare_>.004) c+=bare_*coat(pa_,N,Vd,vC.a,sh_,step(.45,fract(vE.w*7.3))*.7*smoothstep(.95,.5,min(pa_.r,min(pa_.g,pa_.b)))); if(bare_<.996) c+=(1.-bare_)*lit(alb,N,Vd,ro,me,vC.a,sh_); } else
        #endif
        #if defined(VEH) && defined(STREET) && !defined(HULL)
          if(vK.x<-.5&&me<.3) c=coat(alb,N,Vd,vC.a,sunShadow()*1.,step(.45,fract(vE.w*7.3))*.7*smoothstep(.95,.5,min(alb.r,min(alb.g,alb.b)))*(1.-smoothstep(.2,.5,ro))); else
        #endif
        #ifdef NAUNG
          { float s_=sunShadow()*vB.x;
          #ifdef LIPAT
            s_*=clamp(abs(dot(N,uSunDir))+2.*ao_*ao_-.55,0.,1.)*(gl_FrontFacing?1.:.25); /* a fold too narrow for the sun to get into */
          #endif
          ao_*=vB.y; c=lit(alb,N,Vd,ro,me,ao_,s_)+tokoh_(alb,N,Vd,ro,ao_,s_); }
        #else
        c=lit(alb,N,Vd,ro,me,ao_,sunShadow());
        #endif
        c+=ev_+gEmit;
        #ifdef KILAU
          c+=uKilau.rgb*mix(pow(1.-min(1.,abs(dot(N,Vd))),3.),1.,uKilau.a); /* a light round the edge of him, or all over him */
        #endif
        c=fog(c,-Vd,dist);
        #if defined(COCK) || defined(MILIK)
          gl_FragColor=vec4(c,${ALPHA_BIKE});
        #else
          gl_FragColor=vec4(c,1.+vM.w*.1);
        #endif
      }`,
  });
}

// ------------------------------------------------------------------ depth-only materials for the shadow passes
export function depthMaterial(o = {}) {
  return new T.ShaderMaterial({
    name: 'depth', colorWrite: false, side: o.side ?? T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4,
    uniforms: o.map ? { map: o.map, uTime: U.uTime } : o.hull ? { tCarV: v(o.hull.tex), uCarT: v(new T.Vector2(o.hull.rows, o.hull.table)) } : o.rig ? { uRg: o.rig, ...(o.lipat ? { uLk: o.lipat.lk, uDm: v(o.lipat.dm) } : {}) } : {}, defines: o.lipat ? { LIPAT: 1 } : {},
    vertexShader: /* glsl */`varying vec2 vU; ${o.rig ? 'attribute vec4 aX;' + RIG : ''} ${o.head || ''} ${o.hull ? 'attribute vec4 iD;' + HULLV : ''} void main(){ ${o.hull ? 'hull_(iD.w); vI=vH=vec4(0.); vL=vLd=vec3(0.);' : ''} vec4 p=vec4(position,1.); vU=uv; ${o.rig ? 'vec3 n_=normal; ' + (o.lipat ? 'lipat_(p); ' : '') + 'rig_(p,n_);' : ''} ${o.body || ''}
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`,
    fragmentShader: o.map ? `uniform sampler2D map; varying vec2 vU; void main(){ if(texture2D(map,vU).a<.45) discard; gl_FragColor=vec4(1.); }` : `void main(){ gl_FragColor=vec4(1.); }`,
  });
}

// ------------------------------------------------------------------ full-screen passes
const tri = new T.BufferGeometry();
tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.boundingSphere = new T.Sphere(V3(), 10);
const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new T.Scene(), fsMesh = new T.Mesh(tri);
fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const FSV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
// from light to screen: ACES fit, then saturation in display space
const FILM = `vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c*.80; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c; c=pow(clamp(c,0.,1.),vec3(1./2.2)); float l=dot(c,vec3(.2126,.7152,.0722)); return max(l+1.06*(c-l),0.); }`;
// the plain picture is finished by each surface itself instead of by a pass of its own afterwards. Light that is added on top has to go easier there
function adopt(m) {
  if (!m?.isShaderMaterial || m.colorWrite === false || m.plain) return; m.plain = true; const c = m.blending === T.CustomBlending, k = c && m.blendDst === T.OneFactor ? 2 : c && m.blendSrc === T.OneFactor ? 1 : 0, f = m.fragmentShader, n = f.search(/void\s+main\s*\(\s*\)\s*\{/); if (n < 0) return;
  m.fragmentShader = f.slice(0, n) + f.slice(n).replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main_(){') + `\n${/uniform[^;]*\buDir\b/.test(f) ? '' : 'uniform vec4 uDir;'} ${FILM}\nvoid main(){ main_(); if(uDir.x>.5){ vec3 c=max(gl_FragColor.rgb,0.)*uDir.y; gl_FragColor.rgb=${k === 2 ? 'aces(c)*.55' : k === 1 ? 'gl_FragColor.a>.004?aces(c/gl_FragColor.a)*gl_FragColor.a:aces(c)*.55' : 'aces(c)'}; } }`;
  m.uniforms.uDir = U.uDir; m.needsUpdate = true;
}
// safe drawing has no pass afterwards at all: every surface darkens its own corners, fades by itself and goes grey when the rider is hurt
const SHOW = `uniform vec4 uScr,uScq; ${FILM}
vec3 show_(vec3 c){ c=aces(max(c,0.)*uScr.w); vec2 q=gl_FragCoord.xy*uScr.xy-.5; c*=1.-dot(q,q)*.34;
  if(uScq.z>.002){ float g_=dot(c,vec3(.30,.59,.11)),red=smoothstep(.04,.22,c.r-max(c.g,c.b)); c=mix(c,vec3(g_)*vec3(1.03,.97,.95),uScq.z*.86*(1.-red*.85)); vec2 h=q-uScq.xy; float e=dot(h,h)*2.; c*=1.-smoothstep(.16-.10*uScq.w,.62-.18*uScq.z,e)*min(1.,uScq.z*1.25); c=mix(c,c*vec3(1.15,.62,.58)+vec3(.035,0.,0.),uScq.w*.8*smoothstep(.10,.6,e)); }
  return mix(c,vec3(.012,.014,.018),uScr.z); }`;
function adoptSafe(m) {
  if (!m?.isShaderMaterial || m.plain) return; m.plain = true; const c = m.blending === T.CustomBlending, k = c && m.blendDst === T.OneFactor ? 2 : c && m.blendSrc === T.OneFactor ? 1 : 0, f = m.fragmentShader, n = f.search(/void\s+main\s*\(\s*\)\s*\{/); if (n < 0) return; const thin = 'aces(max(gl_FragColor.rgb,0.)*uScr.w)*.55*(1.-uScr.z)';
  m.fragmentShader = f.slice(0, n) + f.slice(n).replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main_(){') + `\n${SHOW}\nvoid main(){ main_(); ${k === 2 ? `gl_FragColor.rgb=${thin};` : k === 1 ? `float a=gl_FragColor.a; gl_FragColor.rgb=a>.004?show_(gl_FragColor.rgb/a)*a:${thin};` : `gl_FragColor=vec4(show_(gl_FragColor.rgb)+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.012,${m.transparent ? 'gl_FragColor.a' : '1.'});`} }`;
  m.defines = { ...m.defines, SAFE: 1 }; m.uniforms.uScr = U.uScr; m.uniforms.uScq = U.uScq; m.needsUpdate = true;
}
const fsMat = (frag, uniforms, extra) => new T.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });

// Paints what was drawn out of sight onto a plain canvas, one picture late, so that nobody has to wait for the chip. now: this very picture, waiting or not
class Easel {
  constructor(gl, canvas) { this.gl = gl; this.cv = canvas; this.g = canvas.getContext('2d', { alpha: false, willReadFrequently: true }); this.reset(); } // stored upside down, stood upright by css
  reset() { this.b = [null, null]; this.k = 0; this.w = this.h = 0; this.due = false; }
  show(w, h, now) {
    const gl = this.gl, P = gl.PIXEL_PACK_BUFFER; if (gl.isContextLost()) return; if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.due = false; this.im = new ImageData(w, h); this.to = new Uint8Array(this.im.data.buffer); for (let i = 0; i < 2; i++) { this.b[i] ??= gl.createBuffer(); gl.bindBuffer(P, this.b[i]); gl.bufferData(P, w * h * 4, gl.STREAM_READ); } }
    gl.bindBuffer(P, this.b[this.k]); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); this.k ^= 1; if (now || this.due) { if (!now) gl.bindBuffer(P, this.b[this.k]); gl.getBufferSubData(P, 0, this.to); } gl.bindBuffer(P, null);
    if (now || this.due) { if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.g.putImageData(this.im, 0, 0); } this.due = true;
  }
}

class Cascade {
  constructor(half, back, fwd, layer) {
    this.half = half; this.back = back; this.size = 0;
    this.cam = new T.OrthographicCamera(-half, half, half, -half, 0, back + fwd); this.cam.layers.set(layer);
    this.m = new T.Matrix4();
  }
  resize(size) {
    if (size === this.size) return; this.size = size; this.blank = false; this.rt?.dispose();
    const dt = new T.DepthTexture(size, size, T.UnsignedIntType); dt.compareFunction = T.LessEqualCompare; dt.minFilter = dt.magFilter = T.LinearFilter;
    this.rt = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, depthTexture: dt, depthBuffer: true, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  }
  span(half) { if (half !== this.half) { this.half = half; const c = this.cam; c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); } }
  aim(center, sun) {
    const c = this.cam, x = V3(), y = V3(), z = sun;
    x.crossVectors(Math.abs(z.y) > .98 ? V3(0, 0, 1) : V3(0, 1, 0), z).normalize(); y.crossVectors(z, x);
    const tx = 2 * this.half / this.size, a = Math.round(center.dot(x) / tx) * tx, b = Math.round(center.dot(y) / tx) * tx, d = center.dot(z);
    c.position.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, d + this.back);
    c.matrixAutoUpdate = false; c.matrix.makeBasis(x, y, z).setPosition(c.position); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
}

export class Gfx {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas: DEV.gl?.canvas || canvas, context: DEV.gl || null, ...glAttrs }); if (DEV.android) this.mips = safeMips(r.getContext()); if (DEV.copy) this.easel = new Easel(r.getContext(), canvas); r.setClearColor(0, 1);
    r.autoClear = false; r.info.autoReset = false; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = false;
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new T.PerspectiveCamera(80, 1, .1, 3600); this.cam.layers.enable(L_COCKPIT);
    this.mirCam = new T.PerspectiveCamera(34, 2.6, .5, 900); this.mirCam.layers.set(L_BACK);
    this.loose = []; this.near = new Cascade(4, 14, 14, L_CASTB); this.far = new Cascade(58, 190, 150, L_CAST); this.wide = new Cascade(270, 420, 420, L_CASTF); this.wideAt = V3(1e9, 0, 0); this.wideS = V3();
    this.casters = [];
    this.q = { dpr: 2, msaa: 4, sh0: 2048, sh1: 2048, blur: 14, bloom: true, mirW: 512, mirEvery: 1 };
    this.prevVP = new T.Matrix4(); this.prevBike = new T.Matrix4(); this.vp = new T.Matrix4();
    this.bike = new T.Matrix4(); this.fwd = V3(0, 0, -1); this.frame = 0; this.cut = true;
    this.W = this.H = 0; this.hk = 0; this.tick = 0;
    this.aoM = [8, 12].map(n => fsMat(AO.replace(/AON/g, String(n)), { tD: v(null), uPj: this.pj = v(new T.Vector4()), uRes: v(new T.Vector2()), uSeed: v(0) })); this.aoM[0].uniforms.uPj = this.aoM[1].uniforms.uPj; this.aoB = fsMat(AOBLUR, { t: v(null), px: v(new T.Vector2()) });
    this.wetM = fsMat(MIRROR, { tC: v(null), tD: v(null), tMacro: U.tMacro, uV2W: v(new T.Matrix4()), uPj: this.pj, uRes: v(new T.Vector2()), uUp: v(V3()), uCam: v(V3()), uFogC: U.uFogC, uFogS: U.uFogS, uMid: U.uMid, uZen: U.uZen, uSunDir: U.uSunDir, uFogP: U.uFogP, uSeed: v(0), uTime: U.uTime }); this.softM = fsMat(SOFT, { t: v(null), px: v(new T.Vector2()) });
    this.rayM = { mask: fsMat(RAYS.mask, { tC: v(null), tD: v(null), uSun: this.sunAt = v(new T.Vector2()), uAsp: v(new T.Vector2(1, 1)) }), smear: fsMat(RAYS.smear, { t: v(null), uSun: this.sunAt, uK: v(0) }) };
    this.mixM = fsMat(MIX, { tC: v(null), tD: v(null), tA: v(null), tW: v(null), uOn: v(new T.Vector2()), uARes: v(new T.Vector2()), uPj: this.pj });
    this.blendM = fsMat(BLEND, { tC: v(null), tH: v(null), tD: v(null), uInv: v(new T.Matrix4()), uPrev: v(new T.Matrix4()), uBikeD: v(new T.Matrix4()), uFwd: v(this.fwd), uRes: v(new T.Vector2()), uJ: v(new T.Vector2()), uDt: v(1 / 60), uNew: v(1) });
    this.bloomM = {
      pre: fsMat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*px; vec3 c=min(texture2D(t,vUv+o).rgb,vec3(60.)); float k=1./(1.+max(c.r,max(c.g,c.b))); s+=c*k; w+=k; } s/=w; float l=max(s.r,max(s.g,s.b)); gl_FragColor=vec4(s*smoothstep(1.1,3.2,l),1.); }`, { t: v(null), px: v(new T.Vector2()) }),
      down: fsMat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 s=texture2D(t,vUv).rgb*4.; s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(s/8.,1.); }`, { t: v(null), px: v(new T.Vector2()) }),
      up: fsMat(`uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv; void main(){ vec3 s=(texture2D(t,vUv+vec2(px.x,px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv-px).rgb)*2.; s+=texture2D(t,vUv+vec2(px.x*2.,0.)).rgb+texture2D(t,vUv-vec2(px.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y*2.)).rgb+texture2D(t,vUv-vec2(0.,px.y*2.)).rgb; gl_FragColor=vec4(s/12.*k,1.); }`, { t: v(null), px: v(new T.Vector2()), k: v(1) }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true }),
    };
    this.post = { tC: v(null), tD: v(null), tB: v(null), uInv: v(new T.Matrix4()), uPrev: v(new T.Matrix4()), uPrevO: v(new T.Matrix4()), uBikeD: v(new T.Matrix4()), uFwd: v(this.fwd), uMB: v(new T.Vector4(1, 1 / 60, .11, 0)), uRes: v(new T.Vector2()), uSeed: v(0), uExpo: v(1), uBloom: v(.05), uFade: v(0), uSpd: v(0), uHurt: v(0), uPulse: v(0), uHurtC: v(new T.Vector2()), uTint: v(V3(1, 1, 1)), uSat: v(1.06), uCon: v(.0), uRain: v(0), uTime: U.uTime, tMacro: U.tMacro, uSharp: v(0), uFx: v(0), tR: v(null), uRay: v(V3()), uCool: v(V3()), uWarm: v(V3()), uLift: v(0) };
    this.makeFinal();
    this.plainMat = fsMat(`uniform sampler2D tC; uniform vec2 uRes,uHurtC; uniform float uSeed,uFade,uHurt,uPulse,uRain,uTime; varying vec2 vUv; const vec3 LU=vec3(.299,.587,.114);
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec2 uv=vUv;
        if(uRain>.001){ vec2 g=vUv*vec2(uRes.x/uRes.y,1.)*7.; vec2 id=floor(g); float r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),t=fract(uTime*(.18+.25*r)+r*9.); vec2 f=fract(g)-.5-vec2(sin(r*40.)*.25,(.25-t*.5)*step(.6,r)); float q=.10+.16*fract(r*17.); uv-=f*smoothstep(q,q*.4,length(f*vec2(1.,.8)))*step(1.-uRain*.62,fract(r*5.3))*smoothstep(1.,.75,t)*.20; }
        vec2 o=1./uRes; vec3 m=texture2D(tC,uv).rgb; float a=dot(texture2D(tC,uv-o).rgb,LU),b=dot(texture2D(tC,uv+vec2(o.x,-o.y)).rgb,LU),c=dot(texture2D(tC,uv+vec2(-o.x,o.y)).rgb,LU),d=dot(texture2D(tC,uv+o).rgb,LU),e=dot(m,LU),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d))); vec3 col=m;
        if(hi-lo>max(.035,hi*.10)){ vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078)),-8.,8.)*o; vec3 p=.5*(texture2D(tC,uv-g/6.).rgb+texture2D(tC,uv+g/6.).rgb),q=p*.5+.25*(texture2D(tC,uv-g*.5).rgb+texture2D(tC,uv+g*.5).rgb); float l=dot(q,LU); col=l<lo||l>hi?p:q; }
        vec2 q=vUv-.5; col*=1.-dot(q,q)*.34;
        if(uHurt>.002){ float g_=dot(col,vec3(.30,.59,.11)),red=smoothstep(.04,.22,col.r-max(col.g,col.b)); col=mix(col,vec3(g_)*vec3(1.03,.97,.95),uHurt*.86*(1.-red*.85)); vec2 qh=q-uHurtC; float ed=dot(qh,qh)*2.; col*=1.-smoothstep(.16-.10*uPulse,.62-.18*uHurt,ed)*min(1.,uHurt*1.25); col=mix(col,col*vec3(1.15,.62,.58)+vec3(.035,0.,0.),uPulse*.8*smoothstep(.10,.6,ed)); }
        col+=(ign(gl_FragCoord.xy*1.37+uSeed*17.13)-.5)*.014; gl_FragColor=vec4(mix(col,vec3(.012,.014,.018),uFade),1.); }`, this.post);
  }

  // on Android it is built once and for all: a driver asked for a new program in the middle of a ride may take seconds over it, or fall over
  makeFinal() {
    if (DEV.android && this.finalMat) return; this.finalMat?.dispose();
    this.finalMat = fsMat(/* glsl */`
      uniform sampler2D tC,tD,tB,tR,tMacro; uniform mat4 uInv,uPrev,uPrevO,uBikeD; uniform vec3 uFwd,uTint,uRay,uCool,uWarm; uniform vec4 uMB; uniform vec2 uRes; uniform float uSeed,uExpo,uBloom,uFade,uSat,uCon,uRain,uTime,uSpd,uHurt,uPulse; uniform vec2 uHurtC; uniform float uSharp,uFx,uLift; varying vec2 vUv;
      const int NS=${DEV.android ? 6 : this.q.blur};
      vec3 film(vec3 c){ // ACES fit, then saturation and contrast in display space
        c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c*.80; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;
        c=pow(clamp(c,0.,1.),vec3(1./2.2)); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+uSat*(c-l),0.); c=mix(c,c*c*(3.-2.*c),uCon); l=clamp(l,0.,1.); return max(c+uCool*(1.-l)*(1.-l)+uWarm*l*l*(1.-l*.4)+uLift*(1.-l)*(1.-l)*(1.-l),0.); } // cool in the shade, warm in the light, black not quite black: how a camera sees a bright day
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      vec3 tm(vec2 p){ vec3 c=min(texture2D(tC,p).rgb,vec3(60.)); return c/(1.+c); }
      void main(){
        vec2 uv=vUv;
        #ifdef RAIN
          if(uRain>.001){ // drops sliding on the visor bend the view
            vec2 g=vUv*vec2(uRes.x/uRes.y,1.)*7.; vec2 o=vec2(0.);
            for(int k=0;k<2;k++){ float kk=float(k); vec2 q=g*(1.+kk*1.3)+kk*7.7; vec2 id=floor(q); float r=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5); float t=fract(uTime*(.18+.25*r)+r*9.); vec2 f=fract(q)-.5-vec2(sin(r*40.)*.25,(.25-t*.5)*step(.6,r)); float rr=.10+.16*fract(r*17.); float m=smoothstep(rr,rr*.4,length(f*vec2(1.,.8)))*step(1.-uRain*.62,fract(r*5.3))*smoothstep(1.,.75,t); o+=f*m; }
            uv-=o*.20; }
        #endif
        vec4 c0=texture2D(tC,uv); float z=texture2D(tD,uv).r; bool own=c0.a>6.;
        vec4 h=uInv*vec4(vec3(uv,z)*2.-1.,1.); vec3 wp=h.xyz/h.w;
        vec3 pp=own?(uBikeD*vec4(wp,1.)).xyz:wp-uFwd*((c0.a-1.)*10.*uMB.y);
        vec4 pc=(own?uPrevO:uPrev)*vec4(pp,1.); vec2 ve=pc.w>.01?(uv-(pc.xy/pc.w*.5+.5))*uMB.x:vec2(0.); if(!own){ vec2 rc=uv-vec2(.5,.56); ve+=rc*dot(rc,rc)*uSpd; } // the edges of the view stream past
        vec2 asp=vec2(uRes.x/uRes.y,1.); float L=length(ve*asp); if(L>uMB.z) ve*=uMB.z/L;
        vec3 col=c0.rgb; float px=min(L,uMB.z)*uRes.y;
        if(px>1.2){ float w=1.; float j=ign(gl_FragCoord.xy+uSeed*5.588238)-.5; int n=px<14.?NS/2:NS;
          for(int i=0;i<n;i++){ vec4 s=texture2D(tC,uv+ve*((float(i)+.5+j)/float(n)-.5)); float k=((s.a>6.)==own)?1.:0.; col+=min(s.rgb,vec3(24.))*k; w+=k; }
          col/=w; }
        #ifdef FXAA
          if(uFx>.5&&px<4.){ vec2 o=1./uRes; vec3 lu=vec3(.299,.587,.114),m=col/(1.+col); float a=dot(tm(uv-o),lu),b=dot(tm(uv+vec2(o.x,-o.y)),lu),c=dot(tm(uv+vec2(-o.x,o.y)),lu),d=dot(tm(uv+o),lu),e=dot(m,lu),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
            if(hi-lo>max(.022,hi*.085)){ vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078)),-8.,8.)*o; vec3 p=.5*(tm(uv-g/6.)+tm(uv+g/6.)),q=p*.5+.25*(tm(uv-g*.5)+tm(uv+g*.5)); float l=dot(q,lu); vec3 r=l<lo||l>hi?p:q; r=mix(m,r,smoothstep(4.,2.,px)); col=r/(1.-min(r,vec3(.985))); } }
        #endif
        #ifdef SHARP
          float sk=SHARP*(1.-smoothstep(1.,3.5,px)); if(sk>.01&&!own){ // crisper edges when drawn small and stretched to the screen
            vec2 o=1./uRes; vec3 a=texture2D(tC,uv+vec2(o.x,0.)).rgb,b=texture2D(tC,uv-vec2(o.x,0.)).rgb,c=texture2D(tC,uv+vec2(0.,o.y)).rgb,d=texture2D(tC,uv-vec2(0.,o.y)).rgb; a/=1.+a; b/=1.+b; c/=1.+c; d/=1.+d; vec3 e=col/(1.+col),lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));
            e=clamp(e+(e-(a+b+c+d)*.25)*sk,min(lo,e)*.94,min(max(hi,e)*1.04,vec3(.985))); col=e/(1.-e); }
        #endif
        col+=texture2D(tB,uv).rgb*uBloom; if(uRay.x>.002) col+=texture2D(tR,uv).rgb*uRay;
        vec2 q=vUv-.5; float vg=1.-dot(q,q)*.30; col*=uExpo*uTint*vg*vg*1.03;
        col=film(col);
        if(uHurt>.002){ // the world drains away: grey first, then dark from the edges in, red with every beat
          float g_=dot(col,vec3(.30,.59,.11)),red=smoothstep(.04,.22,col.r-max(col.g,col.b)); col=mix(col,vec3(g_)*vec3(1.03,.97,.95),uHurt*.86*(1.-red*.85)); vec2 qh=q-uHurtC; float ed=dot(qh,qh)*2.; col*=1.-smoothstep(.16-.10*uPulse,.62-.18*uHurt,ed)*min(1.,uHurt*1.25); col=mix(col,col*vec3(1.15,.62,.58)+vec3(.035,0.,0.),uPulse*.8*smoothstep(.10,.6,ed)); }
        float gr=ign(gl_FragCoord.xy*1.37+uSeed*17.13)+ign(gl_FragCoord.yx*.73+uSeed*31.7)-1.; col+=gr*.018*(1.-.5*dot(col,vec3(.33)));
        gl_FragColor=vec4(mix(col,vec3(.012,.014,.018),uFade),1.);
      }`, this.post, { defines: DEV.android ? { RAIN: 1, SHARP: 'uSharp', FXAA: 1 } : { ...(this.rain ? { RAIN: 1 } : {}), SHARP: 'uSharp', ...(this.q.fxaa ? { FXAA: 1 } : {}) } });
  }

  setQuality(q) { const old = this.q, b = this.q.blur, m = this.q.msaa, k = this.q.sharp, f = this.q.fxaa, p = this.q.plain; this.q = { ...this.q, plain: 0, taa: 0, ao: 0, ssr: 0, rays: 0, sh2: 0, ...q }; if (['taa', 'ao', 'ssr', 'rays'].some(x => !this.q[x] !== !old[x])) this.W = 0; this.post.uSharp.value = q.sharp || 0; this.post.uFx.value = q.fxaa ? 1 : 0; if (!!p !== !!this.q.plain) this.W = 0; U.uDir.value.x = this.q.plain ? 1 : 0; if (q.blur && q.blur !== b || q.fxaa !== f) this.makeFinal(); void k; if (q.msaa !== undefined && q.msaa !== m) this.W = 0; }
  setRain(on) { if (!!this.rain !== on) { this.rain = on; this.makeFinal(); } }

  resize(cssW, cssH, scale) {
    const W = Math.max(2, Math.round(cssW * scale)), H = Math.max(2, Math.round(cssH * scale)); if (DEV.safe) { if (W !== this.W || H !== this.H) { this.W = W; this.H = H; this.cut = true; this.r.setPixelRatio(1); this.r.setSize(W, H, false); } return; }
    const plain = this.q.plain; this.near.resize(plain ? 8 : this.q.sh0); this.far.resize(plain ? 8 : this.q.sh1); this.wide.resize(plain || !this.q.sh2 ? 8 : this.q.sh2); this.wideAt.x = 1e9;
    if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.cut = true;
    this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    this.main?.dispose(); this.mir?.dispose(); (this.bl || []).forEach(b => b.dispose()); for (const t of this.extra || []) t.dispose(); this.extra = []; this.hist = this.comp = this.ao = this.wetT = this.ray = null; if (plain) { this.main = new T.WebGLRenderTarget(W, H, { samples: this.q.msaa || 0, type: T.UnsignedByteType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace, depthBuffer: true, stencilBuffer: false }); this.mir = null; this.bl = []; return; }
    const hf = { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace };
    const dt = new T.DepthTexture(W, H, T.UnsignedIntType); dt.minFilter = dt.magFilter = T.NearestFilter;
    this.main = new T.WebGLRenderTarget(W, H, { ...hf, samples: this.q.msaa, depthTexture: dt });
    this.mir = new T.WebGLRenderTarget(this.q.mirW, Math.round(this.q.mirW / 2.6), { ...hf, generateMipmaps: false });
    { const q = this.q, add = (w, h, o) => { const t = new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { ...hf, depthBuffer: false, ...o }); this.extra.push(t); return t; }, w2 = W + 1 >> 1, h2 = H + 1 >> 1; if (q.taa) this.hist = [add(W, H), add(W, H)]; if (q.ao || q.ssr) this.comp = add(W, H); if (q.ao) this.ao = [0, 1].map(() => add(w2, h2, { type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter })); if (q.ssr) this.wetT = [add(w2, h2), add(w2, h2)]; if (q.rays) this.ray = [add(W + 3 >> 2, H + 3 >> 2), add(W + 3 >> 2, H + 3 >> 2)]; }
    this.bl = []; let w = W >> 1, h = H >> 1; for (let i = 0; i < 5; i++) { this.bl.push(new T.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { ...hf, depthBuffer: false })); w >>= 1; h >>= 1; }
  }

  // register a mesh that throws a shadow; it keeps its own material in the colour passes
  cast(mesh, mat, only, bike) { if (DEV.safe) { if (only) { mesh.layers.disableAll(); if (mesh.sack) mesh.sack.idle = true; } return mesh; } mesh.layers.enable(bike ? L_CASTB : L_CAST); if (only) mesh.layers.disable(L_WORLD); this.casters.push({ mesh, mat, col: mesh.material }); return mesh; }
  // big things that stand far off: trees, houses. Only seen by the wide map
  castFar(mesh, mat) { if (DEV.safe) return mesh; mesh.layers.enable(L_CASTF); const c = this.casters.find(c => c.mesh === mesh); if (c) c.wide = true; else this.casters.push({ mesh, mat, col: mesh.material, wide: true, only: true }); return mesh; }

  // point both shadow maps: long evening shadows stretch the near one
  aimSun(bike, ahead) { const S = U.uSunDir.value, h = Math.hypot(S.x, S.z), len = Math.min(16, 1.75 * h / Math.max(.05, S.y)), half = Math.round((1.9 + len * .5) * 2) / 2; this.near.span(half); this.near.aim(V3(-S.x / h * len * .5, .8, -S.z / h * len * .5).add(bike), S); this.far.aim(ahead, S); if (this.q.sh2 && (this.wideAt.distanceTo(ahead) > 26 || this.wideS.dot(S) < .99995)) { this.wideAt.copy(ahead); this.wideS.copy(S); this.wide.aim(V3().copy(ahead).addScaledVector(this.fwd, 120), S); this.wideDue = true; } }

  // build every shader and hand over every picture while the loading screen is still up, so that nothing stalls on the road
  async warm(tick) {
    this.scene.traverse(o => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) (DEV.safe ? adoptSafe : adopt)(m); });
    if (DEV.android) return this.warmSlow(tick); const r = this.r, seen = new Set(), pics = m => { for (const k in m?.uniforms || {}) { const t = m.uniforms[k].value; if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && !seen.has(t)) { seen.add(t); r.initTexture(t); } } }; this.scene.traverse(o => { if (o.isMesh) pics(o.material); }); const build = async t => { r.setRenderTarget(t); try { await Promise.race([r.compileAsync(this.scene, this.cam), new Promise(f => setTimeout(f, 9000))]); } catch { } };
    await build(this.main); for (const c of this.casters) { c.col = c.mesh.material; c.mesh.material = c.mat; } await build(this.near.rt); for (const c of this.casters) c.mesh.material = c.col; r.setRenderTarget(null);
  }

  // the same, one thing at a time and with room to breathe in between: a phone's driver asked to build forty shaders at once may not survive it
  async warmSlow(tick) {
    const r = this.r, gl = r.getContext(), rest = (ms = 0) => new Promise(f => setTimeout(f, ms)), seen = new Set(), pics = [], kinds = new Map(); this.scene.traverse(o => { const m = o.material; if (!o.isMesh || !m) return; for (const k in m.uniforms || {}) { const t = m.uniforms[k].value; if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && !seen.has(t)) { seen.add(t); pics.push(t); } } const k = m.uuid + (o.isInstancedMesh ? 'i' : ''); if (!kinds.has(k)) kinds.set(k, o); });
    for (const t of pics) { if (gl.isContextLost()) return; r.initTexture(t); gl.flush(); await rest(4); } const one = async (o, t) => { if (gl.isContextLost()) return; r.setRenderTarget(t); try { await Promise.race([r.compileAsync(o, this.cam, this.scene), rest(6000)]); } catch { } r.setRenderTarget(null); };
    const all = [...kinds.values()], two = DEV.lv ? 1 : 2; for (let i = 0; i < all.length; i += two) { await Promise.all(all.slice(i, i + two).map(o => one(o, DEV.safe ? null : this.main))); tick?.(i / all.length * (DEV.safe ? .6 : 1)); } const dk = new Map(); for (const c of this.casters) { const k = c.mat.name + (c.mat.uniforms?.map ? 'm' : '') + c.mat.vertexShader.length + (c.mesh.isInstancedMesh ? 'i' : ''); if (!dk.has(k)) dk.set(k, c); } if (DEV.safe) await this.touch(k => tick?.(.6 + .4 * k)); for (const c of dk.values()) { const m = c.mesh.material; c.mesh.material = c.mat; await one(c.mesh, this.near.rt); c.mesh.material = m; }
  }
  // Every model is shown to the chip once before anybody rides, a few at a time and too small to see. What it meets for the first time in the middle of a ride costs that phone a
  // stumble, and the pictures it lost for good while drawing the safe way were all lost within two minutes of setting out
  async touch(tick) {
    const r = this.r, gl = r.getContext(), box = new T.Scene(), done = new Set(), L = []; this.scene.traverse(o => { if (o.isMesh && o.geometry && !Array.isArray(o.material) && !done.has(o.geometry)) { done.add(o.geometry); L.push(o); } }); r.setRenderTarget(null);
    for (let i = 0; i < L.length; i++) { if (gl.isContextLost()) return; const g = L[i].geometry, n = g.instanceCount, m = new T.Mesh(g, L[i].material); m.frustumCulled = false; m.scale.setScalar(1e-6); m.position.set(0, -500, 0); m.layers.mask = this.cam.layers.mask; if (g.isInstancedBufferGeometry) g.instanceCount = 1; box.add(m); try { r.render(box, this.cam); } catch (e) { console.warn(e); } box.remove(m); if (g.isInstancedBufferGeometry) g.instanceCount = n; if (i % 8 === 7) { gl.flush(); tick?.(i / L.length); await new Promise(f => setTimeout(f, 5)); } }
  }
  // the same for whatever joins in later than the rest: its shader built, and shown to the chip once where that matters, before anybody needs to see it
  async late(L) {
    const r = this.r, gl = r.getContext(); for (const m of L) (DEV.safe ? adoptSafe : adopt)(m.material); const one = async (m, t) => { if (gl.isContextLost()) return; let p; r.setRenderTarget(t); try { p = r.compileAsync(m, this.cam, this.scene); } catch { } r.setRenderTarget(null); try { await Promise.race([p, new Promise(f => setTimeout(f, 6000))]); } catch { } };
    for (const m of L) await one(m, DEV.safe ? null : this.main); if (DEV.safe) { for (const o of L) { if (gl.isContextLost()) return; await new Promise(f => { const q = { o, f }; (this.antre ??= []).push(q); setTimeout(() => { const i = this.antre.indexOf(q); if (i >= 0) { this.antre.splice(i, 1); this.sekali(o); f(); } }, 600); }); } return; }
    for (const c of this.casters) if (L.includes(c.mesh) && c.mesh.material !== c.mat) { const m = c.mesh.material; c.mesh.material = c.mat; const p = one(c.mesh, this.near.rt); c.mesh.material = m; await p; }
  }
  // One model, too small to be seen. Always as the last thing of a picture that has just been drawn: on its own it would push an empty canvas onto the screen until the next picture is there
  sekali(o) { const r = this.r, box = this.box_ ??= new T.Scene(), g = o.geometry, n = g.instanceCount, m = new T.Mesh(g, o.material); m.frustumCulled = false; m.scale.setScalar(1e-6); m.position.set(0, -500, 0); m.layers.mask = this.cam.layers.mask; if (g.isInstancedBufferGeometry) g.instanceCount = 1; box.add(m); r.autoClear = false; try { r.render(box, this.cam); } catch (e) { console.warn(e); } box.remove(m); if (g.isInstancedBufferGeometry) g.instanceCount = n; }
  // only the piece of a drawn sheet that is new goes to the chip, not the whole of it
  patch(t, x, y, w, h) {
    const r = this.r, p = r.properties.get(t), gl = r.getContext(); if (!p.__webglTexture || p.__version !== t.version || gl.isContextLost()) { t.needsUpdate = true; return; } const d = t.image.getContext('2d').getImageData(x, y, w, h); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, d);
  }
  // the same for a sheet worked out number by number: columns x on, w wide, rows y on, h high, out of one that is n dots wide
  strip(t, x, y, w, h, n) {
    const r = this.r, p = r.properties.get(t), gl = r.getContext(), a = t.image.data; if (!p.__webglTexture || p.__version !== t.version || gl.isContextLost()) { t.needsUpdate = true; return; } let d; if (w === n) d = a.subarray(y * n * 4, (y + h) * n * 4); else { d = this.strip_?.length === w * h * 4 ? this.strip_ : this.strip_ = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) d.set(a.subarray(((y + j) * n + x) * 4, ((y + j) * n + x + w) * 4), j * w * 4); }
    r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
  }
  // after the picture was lost: everything drawn into has to be made again
  again() { this.mips?.reset(); this.easel?.reset(); this.W = this.H = 0; this.near.size = this.far.size = 0; this.cut = true; this.r.setRenderTarget(null); }

  fs(mat, target) { fsMesh.material = mat; this.r.setRenderTarget(target); this.r.render(fsScene, fsCam); }

  // which copies are in sight at all, worked out here so that the chip never hears of the others
  look() { const e = this.vp.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse).elements, F = this.fr ??= new Float32Array(23), put = (i, s, k) => { const x = e[3] + s * e[k], y = e[7] + s * e[4 + k], z = e[11] + s * e[8 + k], w = e[15] + s * e[12 + k], l = Math.hypot(x, y, z) || 1; F[i] = x / l; F[i + 1] = y / l; F[i + 2] = z / l; F[i + 3] = w / l; }; put(0, 1, 0); put(4, -1, 0); put(8, 1, 1); put(12, -1, 1); put(16, 1, 2); { const w = this.cam.matrixWorld.elements; F[20] = w[12]; F[21] = w[13]; F[22] = w[14]; } const S = this.sacks ??= { a: new Float32Array(131072), b: new Float32Array(65536), n: 0, v: 0, c: 0 }; S.n = S.v = S.c = 0; for (const b of this.loose) b.sift(F, S); }
  safe() {
    const r = this.r, P = this.post, t = U.uScq.value; U.uScr.value.set(1 / this.W, 1 / this.H, P.uFade.value, P.uExpo.value * 1.03); t.set(P.uHurtC.value.x, P.uHurtC.value.y, P.uHurt.value, P.uPulse.value); this.scene.updateMatrixWorld(); this.cam.updateMatrixWorld(); this.look();
    r.setRenderTarget(null); r.clear(true, true, false); r.render(this.scene, this.cam); for (let i = 0; i < 2 && this.antre?.length; i++) { const q = this.antre.shift(); this.sekali(q.o); q.f(); } this.easel?.show(this.W, this.H, this.cut); this.prevVP.copy(this.vp); this.prevBike.copy(this.bike); this.cut = false; this.frame++;
  }
  render(dt) {
    if (DEV.safe) { this.r.info.reset(); this.safe(); return; }
    const r = this.r, U_ = U; r.info.reset(); for (const k in this.rings) this.rings[k].flush();
    if (this.q.plain) { for (const c of [this.near, this.far]) if (!c.blank) { c.blank = true; r.setRenderTarget(c.rt); r.clear(true, true, false); } U_.uSh0.value = this.near.rt.depthTexture; U_.uSh1.value = this.far.rt.depthTexture; const P = this.post; U_.uDir.value.y = P.uExpo.value * 1.03; r.setRenderTarget(this.main); r.clear(true, true, false); r.render(this.scene, this.cam); P.tC.value = this.main.texture; P.uRes.value.set(this.W, this.H); P.uSeed.value = this.frame % 64; this.fs(this.plainMat, null); this.vp.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.prevVP.copy(this.vp); this.prevBike.copy(this.bike); this.cut = false; this.frame++; return; }
    // shadows
    const cam = this.cam, Q = this.q, P = this.post, now = this.cut; for (const c of this.casters) { const m = c.mesh; c.col = m.material; m.material = c.mat; if (m.nearCount !== undefined) { c.n = m.count; m.count = c.only ? 0 : m.nearCount; } }
    for (const [i, c] of [[0, this.near], [1, this.far]]) {
      if (i === 1 && Q.farEvery > 1 && this.frame % Q.farEvery && !this.cut) continue;
      r.setRenderTarget(c.rt); r.clear(true, true, false); r.render(this.scene, c.cam);
      U_[i ? 'uShM1' : 'uShM0'].value.copy(c.m); U_[i ? 'uSh1' : 'uSh0'].value = c.rt.depthTexture;
    }
    if (Q.sh2 && (this.wideDue || this.wide.blank !== false)) { this.wideDue = false; this.wide.blank = false; for (const c of this.casters) if (c.wide && c.mesh.nearCount !== undefined) c.mesh.count = c.n; const w = this.wide; r.setRenderTarget(w.rt); r.clear(true, true, false); r.render(this.scene, w.cam); U_.uShM2.value.copy(w.m); U_.uShF.value.set(1, 1.1 / w.size, 2.2 * 2 * w.half / w.size, 0); } if (!Q.sh2) U_.uShF.value.x = 0; U_.uSh2.value = this.wide.rt.depthTexture;
    for (const c of this.casters) { c.mesh.material = c.col; if (c.mesh.nearCount !== undefined) c.mesh.count = c.n; }
    U_.uShP.value.set(1 / this.near.size, 1 / this.far.size, 1.6 * 2 * this.near.half / this.near.size, 1.4 * 2 * this.far.half / this.far.size);
    // what the mirrors see
    if (!this.away && this.frame % Q.mirEvery === 0 || this.cut) { r.setRenderTarget(this.mir); r.clear(true, true, false); r.render(this.scene, this.mirCam); }
    // the view. With smoothing over time every picture is drawn a little aside from the last
    const W = this.W, H = this.H, D = this.main.depthTexture, pe = cam.projectionMatrix.elements, B = this.blendM.uniforms, seed = this.frame % 64; this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let jx = 0, jy = 0; if (this.hist) { const k = this.tick++ % 8 + 1, hal = (i, b) => { let f = 1, q = 0; while (i > 0) { f /= b; q += f * (i % b); i = Math.floor(i / b); } return q; }; jx = hal(k, 2) - .5; jy = hal(k, 3) - .5; pe[8] -= 2 * jx / W; pe[9] -= 2 * jy / H; }
    U_.uDith.value.set(seed, this.hist ? 1 : 0); r.setRenderTarget(this.main); r.clear(true, true, false); r.render(this.scene, cam); U_.uDith.value.y = 0; this.pj.value.set(1 / pe[0], 1 / pe[5], pe[14], pe[10]);
    const vpj = this.vpj ??= new T.Matrix4(); vpj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (jx || jy) { pe[8] += 2 * jx / W; pe[9] += 2 * jy / H; }
    if (this.cut) { this.prevVP.copy(this.vp); this.prevBike.copy(this.bike); } const inv = P.uInv.value.copy(vpj).invert(), bd = P.uBikeD.value.copy(this.bike).invert().premultiply(this.prevBike); let C = this.main.texture;
    // where things meet: contact shadows. And the wet street as a mirror
    const wet = this.wetT && (U_.uWet.value > .02 || this.puddles); if (this.ao) { const m = this.aoM[Q.ao > 8 ? 1 : 0], u = m.uniforms, [a, b] = this.ao; u.tD.value = D; u.uRes.value.set(a.width, a.height); u.uSeed.value = this.hist ? seed : 0; this.fs(m, a); const x = this.aoB.uniforms; x.t.value = a.texture; x.px.value.set(1 / a.width, 0); this.fs(this.aoB, b); x.t.value = b.texture; x.px.value.set(0, 1 / a.height); this.fs(this.aoB, a); }
    if (wet) { const u = this.wetM.uniforms, [a, b] = this.wetT; u.tC.value = C; u.tD.value = D; u.uV2W.value.copy(cam.matrixWorld); u.uRes.value.set(a.width, a.height); u.uUp.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); u.uCam.value.copy(this.org || V3()); u.uSeed.value = this.hist ? seed : 0; this.fs(this.wetM, a); this.softM.uniforms.t.value = a.texture; this.softM.uniforms.px.value.set(1 / a.width, 1 / a.height); this.fs(this.softM, b); }
    if (this.comp) { const u = this.mixM.uniforms; u.tC.value = C; u.tD.value = D; u.tA.value = this.ao ? this.ao[0].texture : null; u.tW.value = wet ? this.wetT[1].texture : null; u.uOn.value.set(this.ao ? 1 : 0, wet ? 1 : 0); if (this.ao) u.uARes.value.set(this.ao[0].width, this.ao[0].height); this.fs(this.mixM, this.comp); C = this.comp.texture; }
    if (this.hist) { const h = this.hist[this.hk], o = this.hist[this.hk ^= 1]; B.tC.value = C; B.tH.value = h.texture; B.tD.value = D; B.uInv.value.copy(inv); B.uPrev.value.copy(this.prevVP); B.uBikeD.value.copy(bd); B.uRes.value.set(W, H); B.uJ.value.set(jx / W, jy / H); B.uDt.value = dt; B.uNew.value = this.cut || this.fresh ? 1 : .075; this.fs(this.blendM, o); this.fresh = false; C = o.texture; }
    // sun rays, only while the sun is in front
    let ray = 0; if (this.ray) { const s = this.v4 ??= new T.Vector4(), S = U_.uSunDir.value, f = -(cam.matrixWorld.elements[8] * S.x + cam.matrixWorld.elements[9] * S.y + cam.matrixWorld.elements[10] * S.z); if (f > .12) { s.set(S.x * 1e4 + cam.position.x, S.y * 1e4 + cam.position.y, S.z * 1e4 + cam.position.z, 1).applyMatrix4(this.vp); this.sunAt.value.set(s.x / s.w * .5 + .5, s.y / s.w * .5 + .5); const q = this.sunAt.value, out = Math.max(0, Math.abs(q.x - .5) - .5, Math.abs(q.y - .5) - .5); ray = smooth(.12, .4, f) * smooth(.9, .15, out) * (this.beams ?? 1); }
      if (ray > .01) { const [a, b] = this.ray, m = this.rayM.mask, k = this.rayM.smear, u = m.uniforms; u.tC.value = C; u.tD.value = D; u.uAsp.value.set(Math.min(1.6, W / H * 1.4), 1.4); this.fs(m, a); for (const [x, y, z] of [[a, b, .115], [b, a, .034], [a, b, .010]]) { k.uniforms.t.value = x.texture; k.uniforms.uK.value = z; this.fs(k, y); } P.tR.value = b.texture; } else P.tR.value = null; }
    // bloom
    const b = this.bl, M = this.bloomM;
    if (Q.bloom) {
      M.pre.uniforms.t.value = C; M.pre.uniforms.px.value.set(1 / W, 1 / H); this.fs(M.pre, b[0]);
      for (let i = 1; i < b.length; i++) { M.down.uniforms.t.value = b[i - 1].texture; M.down.uniforms.px.value.set(1 / b[i - 1].width, 1 / b[i - 1].height); this.fs(M.down, b[i]); }
      for (let i = b.length - 1; i > 0; i--) { M.up.uniforms.t.value = b[i].texture; M.up.uniforms.px.value.set(.5 / b[i].width, .5 / b[i].height); M.up.uniforms.k.value = 1.05; this.fs(M.up, b[i - 1]); }
    }
    // film
    this.cut = false; P.tC.value = C; P.tD.value = D; P.tB.value = Q.bloom ? b[0].texture : null; P.uBloom.value = Q.bloom ? this.glow ?? .05 : 0; P.uRay.value.copy(U_.uSunCol.value).multiplyScalar(ray * .30);
    { const q = this.pq ??= new T.Quaternion(), p = this.pp ??= V3(), n = this.nq ??= new T.Quaternion(), m = this.pm ??= new T.Matrix4(), one = this.o1 ??= V3(1, 1, 1); n.setFromRotationMatrix(cam.matrixWorld); if (now) { q.copy(n); p.copy(cam.position); } q.slerp(n, .72); m.compose(p, q, one).invert(); P.uPrev.value.multiplyMatrices(cam.projectionMatrix, m); q.copy(n); p.setFromMatrixPosition(cam.matrixWorld); } P.uPrevO.value.copy(this.prevVP); P.uMB.value.x = clamp(this.shutter / Math.max(dt, 1e-3), 0, 3); P.uMB.value.y = dt; P.uRes.value.set(W, H); P.uSeed.value = seed;
    this.fs(this.finalMat, null); this.easel?.show(W, H, now);
    this.prevVP.copy(this.vp); this.prevBike.copy(this.bike); this.frame++;
  }
  shutter = 1 / 70;
}

// ------------------------------------------------------------------ loading helpers
// a picture at half its size, for phones with little memory
export async function half(img) { if (!DEV.lite) return img; try { return await createImageBitmap(img, { resizeWidth: img.width >> 1, resizeHeight: img.height >> 1, resizeQuality: 'medium', premultiplyAlpha: 'none' }); } catch { return img; } }
export async function loadImage(url) { const i = new Image(); i.decoding = 'async'; i.src = url; await i.decode(); return i; }
export function tex(img, o = {}) {
  const t = new T.Texture(img); t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = o.aniso ?? 8; t.generateMipmaps = o.mips ?? true;
  t.minFilter = t.generateMipmaps ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; t.flipY = o.flip ?? false; t.premultiplyAlpha = false; t.needsUpdate = true; return t;
}
// a vertical strip of square tiles becomes a texture array
export function texArray(img, o = {}) {
  const s = img.width, n = Math.round(img.height / s), c = document.createElement('canvas'); c.width = s; c.height = s; const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(s * s * 4 * n);
  for (let i = 0; i < n; i++) { g.drawImage(img, 0, -i * s); d.set(g.getImageData(0, 0, s, s).data, i * s * s * 4); }
  const t = new T.DataArrayTexture(d, s, s, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = o.aniso ?? 4; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t;
}
