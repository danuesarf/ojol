// What happens to the picture after the town has been drawn: contact shadows, wet streets that mirror, sun rays, edges smoothed over time.
// Only shader texts in here. LIN: depth to metres, from two numbers of the projection. VPOS: a point seen by the camera, in its own space
const COMMON = /* glsl */`
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  float lin(float d){ return uPj.z/(d*2.-1.+uPj.w); }
  vec3 vpos(vec2 uv,float l){ return vec3((uv*2.-1.)*uPj.xy*l,-l); }`;

// how much of the open sky each spot sees within arm's reach (McGuire's scalable obscurance). Out: shade, distance in two bytes, 1
export const AO = /* glsl */`
  uniform sampler2D tD; uniform vec4 uPj; uniform vec2 uRes; uniform float uSeed; varying vec2 vUv; ${COMMON}
  vec2 S; vec2 sn(vec2 u){ return (floor(u*S)+.5)/S; } // always the middle of one point of the full picture: between two of them it is luck which one answers, and a flat road gets bands
  void main(){ S=vec2(textureSize(tD,0)); vec2 U0=sn(vUv);
    float d=texture2D(tD,U0).r; float l=lin(d); vec2 o=1./uRes; float key=clamp(l/120.,0.,1.)*255.; vec2 pk=vec2(floor(key)/255.,fract(key)); if(d>.99999||l>110.){ gl_FragColor=vec4(1.,pk,1.); return; }
    vec3 p=vpos(U0,l); vec2 A=sn(U0-vec2(o.x,0.)),B=sn(U0+vec2(o.x,0.)),C=sn(U0-vec2(0.,o.y)),F=sn(U0+vec2(0.,o.y)); float a=lin(texture2D(tD,A).r),b=lin(texture2D(tD,B).r),c=lin(texture2D(tD,C).r),f=lin(texture2D(tD,F).r);
    vec3 dx=abs(a-l)<abs(b-l)?p-vpos(A,a):vpos(B,b)-p,dy=abs(c-l)<abs(f-l)?p-vpos(C,c):vpos(F,f)-p; vec3 n=normalize(cross(dx,dy));
    float R=clamp(l*.16,.05,1.15),pr=min(R/(l*uPj.y)*.5*uRes.y,uRes.y*.16),rot=ign(gl_FragCoord.xy+uSeed*5.588)*6.2832,sum=0.; if(pr<1.2){ gl_FragColor=vec4(1.,pk,1.); return; }
    for(int i=0;i<AON;i++){ float t=(float(i)+.5)/float(AON),g=t*pr+1.,w=float(i)*2.39996+rot; vec2 uv=sn(U0+vec2(cos(w),sin(w))*g*o); float z=lin(texture2D(tD,uv).r); vec3 v=vpos(uv,z)-p; float vv=dot(v,v),vn=dot(v,n)-l*.0022-.002; float q=max(R*R-vv,0.); sum+=q*q*q*max(vn/(vv+.0004*R),0.); }
    float s=max(0.,1.-sum*5.6/(pow(R,6.)*float(AON))*R*.62); s=mix(s,1.,smoothstep(60.,105.,l)); gl_FragColor=vec4(s,pk,1.);
  }`;
// evens it out without letting it run across an edge
export const AOBLUR = /* glsl */`
  uniform sampler2D t; uniform vec2 px; varying vec2 vUv; float k(vec3 c){ return (c.g*255.+c.b)/255.*120.; }
  void main(){ vec3 c=texture2D(t,vUv).rgb; float z=k(c),s=c.r*.30,w=.30; for(int i=-3;i<4;i++){ if(i==0) continue; vec3 q=texture2D(t,vUv+px*float(i)).rgb; float g=(.22-.045*abs(float(i)))*max(0.,1.-abs(k(q)-z)*(9./(.4+z*.35))); s+=q.r*g; w+=g; } gl_FragColor=vec4(s/w,c.gb,1.); }`;

// a wet street as a mirror: follow the reflected ray across the picture until it runs into something.
// Out: what to add where the road had put the bare sky. The road says how well it mirrors in its alpha (1 = not at all, 0 = a puddle)
export const MIRROR = /* glsl */`
  uniform sampler2D tC,tD,tMacro; uniform mat4 uV2W; uniform vec4 uPj; uniform vec2 uRes; uniform vec3 uUp,uFogC,uMid,uZen,uFogS,uSunDir,uCam; uniform vec4 uFogP; uniform float uSeed,uTime; varying vec2 vUv; ${COMMON}
  vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 h=mix(uFogC,uFogS,pow(max(dot(d,uSunDir),0.),uFogP.z)*.9); return mix(h,mix(uMid,uZen,smoothstep(.10,.80,y)),smoothstep(-.01,.34,y)); }
  void main(){
    float a=texture2D(tC,vUv).a,k=1.-a; if(k<.03||a>1.){ gl_FragColor=vec4(0.); return; } float d=texture2D(tD,vUv).r,l=lin(d); if(l>120.){ gl_FragColor=vec4(0.); return; }
    vec3 p=vpos(vUv,l),v=normalize(p); vec3 wp=(uV2W*vec4(p,1.)).xyz; float j=ign(gl_FragCoord.xy+uSeed*5.588),rough=1.-smoothstep(.55,.95,k);
    vec2 w=(texture2D(tMacro,(wp.xz+uCam.xz)*.23+vec2(uTime*.013,0.)).rb-.5)*mix(.012,.05,rough); vec3 n=normalize(uUp+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz+uUp*0.);
    float nv=max(dot(n,-v),0.),F=(.02+.98*pow(1.-nv,5.))*mix(.42,1.,k); vec3 r=reflect(v,n); vec3 rw=mat3(uV2W)*r; rw.y=max(rw.y,.01); r+=uUp*rough*(j-.35)*.16; r=normalize(r);
    float t=.12+l*.012,st=t; vec2 uv=vUv; float hit=0.; for(int i=0;i<18;i++){ t+=st*(.75+.5*j); st*=1.27; vec3 q=p+r*t; if(q.z>-.15) break; uv=q.xy/(-q.z*uPj.xy)*.5+.5; if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.) break; float s=lin(texture2D(tD,uv).r); if(s<-q.z&&-q.z-s<max(1.1,st*1.6)&&s>1.6){ hit=1.; break; } }
    vec3 c=vec3(0.); if(hit>.5){ float b=t,e=t-st/1.27; for(int i=0;i<4;i++){ float m=(b+e)*.5; vec3 q=p+r*m; vec2 u2=q.xy/(-q.z*uPj.xy)*.5+.5; if(lin(texture2D(tD,u2).r)<-q.z){ b=m; uv=u2; } else e=m; } c=min(texture2D(tC,uv).rgb,vec3(24.)); hit*=smoothstep(0.,.09,uv.x)*smoothstep(1.,.91,uv.x)*smoothstep(1.,.90,uv.y); }
    vec3 o=(c-sky(rw))*hit*F*smoothstep(120.,60.,l); gl_FragColor=vec4(clamp(o,-8.,24.),1.);
  }`;
export const SOFT = /* glsl */`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec4 s=texture2D(t,vUv)*.36; s+=(texture2D(t,vUv+px*vec2(0.,1.3))+texture2D(t,vUv-px*vec2(0.,1.3)))*.17+(texture2D(t,vUv+px*vec2(1.3,.6))+texture2D(t,vUv-px*vec2(1.3,.6)))*.08+(texture2D(t,vUv+px*vec2(0.,3.))+texture2D(t,vUv-px*vec2(0.,3.)))*.07; gl_FragColor=s; }`;

// sun rays: the bright sky round the sun, smeared away from it in three rounds. What stands in between cuts the light into beams
export const RAYS = {
  mask: /* glsl */`uniform sampler2D tC,tD; uniform vec2 uSun,uAsp; varying vec2 vUv; void main(){ float z=texture2D(tD,vUv).r; vec3 c=min(texture2D(tC,vUv).rgb,vec3(6.)); vec2 q=(vUv-uSun)*uAsp; float f=exp(-dot(q,q)*3.2); gl_FragColor=vec4(c*step(.99999,z)*f*f,1.); }`,
  smear: /* glsl */`uniform sampler2D t; uniform vec2 uSun; uniform float uK; varying vec2 vUv; void main(){ vec2 d=(uSun-vUv)*uK; vec3 s=vec3(0.); float w=0.; for(int i=0;i<7;i++){ float g=1.-float(i)*.055; s+=texture2D(t,vUv+d*float(i)).rgb*g; w+=g; } gl_FragColor=vec4(s/w,1.); }`,
};

// every picture is drawn a fraction of a dot aside from the last one; laid over each other they give edges as smooth as many dots would.
// Where a spot was in the last picture follows from its distance, the speed it has in its alpha, and for the motorbike from how that moved
export const BLEND = /* glsl */`
  uniform sampler2D tC,tH,tD; uniform mat4 uInv,uPrev,uBikeD; uniform vec3 uFwd; uniform vec2 uRes,uJ; uniform float uDt,uNew; varying vec2 vUv;
  vec3 sq(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 un(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.002); }
  vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 cy(vec3 c){ float t=c.x-c.z; return vec3(t+c.y,c.x+c.z,t-c.y); }
  vec3 past(vec2 uv){ vec2 p=uv*uRes,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(c-1.)/uRes,b=(c+w2/w)/uRes,d=(c+2.)/uRes;
    vec4 s=vec4(sq(max(texture2D(tH,vec2(b.x,a.y)).rgb,0.)),1.)*(w.x*w0.y)+vec4(sq(max(texture2D(tH,vec2(a.x,b.y)).rgb,0.)),1.)*(w0.x*w.y)+vec4(sq(max(texture2D(tH,b).rgb,0.)),1.)*(w.x*w.y)+vec4(sq(max(texture2D(tH,vec2(d.x,b.y)).rgb,0.)),1.)*(w3.x*w.y)+vec4(sq(max(texture2D(tH,vec2(b.x,d.y)).rgb,0.)),1.)*(w.x*w3.y); return max(s.rgb/s.a,0.); }
  void main(){
    vec2 o=1./uRes; vec4 c0=texture2D(tC,vUv); vec3 c=yc(sq(c0.rgb)),lo=c,hi=c,m=c,s2=c*c;
    float z=texture2D(tD,vUv).r; vec2 zo=vec2(0.);
    for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ if(x==0&&y==0) continue; vec2 q=vec2(float(x),float(y))*o; vec3 e=yc(sq(texture2D(tC,vUv+q).rgb)); lo=min(lo,e); hi=max(hi,e); m+=e; s2+=e*e; if(x!=0&&y!=0){ float d=texture2D(tD,vUv+q).r; if(d<z){ z=d; zo=q; } } }
    m/=9.; vec3 sd=sqrt(max(s2/9.-m*m,0.)); lo=max(lo,m-sd*1.35); hi=min(hi,m+sd*1.35);
    float al=texture2D(tC,vUv+zo).a; bool own=al>6.; vec4 h=uInv*vec4(vec3(vUv+zo,z)*2.-1.,1.); vec3 wp=h.xyz/h.w,pp=own?(uBikeD*vec4(wp,1.)).xyz:wp-uFwd*(max(al-1.,0.)*10.*uDt); vec4 pc=uPrev*vec4(pp,1.); vec2 pu=pc.xy/pc.w*.5+.5-zo+uJ;
    float k=uNew; if(pc.w<.02||pu.x<0.||pu.x>1.||pu.y<0.||pu.y>1.) k=1.; vec3 r=c; if(k<.999){ vec3 g=yc(past(pu)); vec3 ce=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,dv=g-ce,av=abs(dv/ex); float mx=max(av.x,max(av.y,av.z)); if(mx>1.) g=ce+dv/mx; float px=length((pu-vUv)*uRes); k=mix(k,.16,smoothstep(2.,30.,px)); float dl=abs(c.x-g.x)/max(c.x,max(g.x,.12)); k*=mix(1.,.55,(1.-dl)*(1.-dl)); r=mix(g,c,k); }
    gl_FragColor=vec4(un(max(cy(r),0.)),c0.a);
  }`;

// puts contact shadows and mirrored street into the picture. Only what the sky lights is dimmed in corners: bright sunlit spots keep most of their light
export const MIX = /* glsl */`
  uniform sampler2D tC,tD,tA,tW; uniform vec2 uOn,uARes; uniform vec4 uPj; varying vec2 vUv; float lin(float d){ return uPj.z/(d*2.-1.+uPj.w); }
  void main(){ vec4 c=texture2D(tC,vUv);
    if(uOn.x>.5){ float l=min(lin(texture2D(tD,vUv).r),120.); vec2 p=vUv*uARes-.5,i=floor(p),f=p-i; float s=0.,w=0.; for(int k=0;k<4;k++){ vec2 o=vec2(float(k&1),float(k>>1)); vec3 a=texture2D(tA,(i+o+.5)/uARes).rgb; float z=(a.g*255.+a.b)/255.*120.,g=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y); g=(g+.02)/(.05+abs(z-l)/(.3+l*.08)); s+=a.r*g; w+=g; } s/=w; { float n=smoothstep(1.3,1.9,l)*smoothstep(15.,7.,l); s=mix(s,.46+.54*s,n); } /* somebody at arm's length: a fold in his shirt is no coal cellar */ float lum=dot(c.rgb,vec3(.3,.59,.11)); s=mix(s,1.,.45*smoothstep(.35,1.6,lum)); c.rgb*=mix(vec3(s),vec3(1.),vec3(.10,.05,.03)*(1.-s)); }
    if(uOn.y>.5&&c.a<1.) c.rgb=max(c.rgb+texture2D(tW,vUv).rgb,0.);
    gl_FragColor=c; }`;
