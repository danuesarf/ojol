// Road deck, shoulders, median and the land either side: one shader, painted from (distance, offset) so markings stay sharp.
import { DEV } from './device.js';
import { T, U, V3, L_BACK, VERT_LIB, FRAG_LIB, clamp, lerp, smooth } from './gfx.js';
import { HALF, concreteAt } from './lane.js';
import { TUN } from './bsdmap.js';

// the open ramps of the tunnel are cut out of every sheet of ground: x ranges, half width, path z(x)
export const CUT = { a: [TUN.x0 + 5, TUN.lid[0]], b: [TUN.lid[1], TUN.x3 - 5], w: 5.1 }, gl = v => (Math.round(v * 1e4) / 1e4).toFixed(4);
const path = c => c.reduceRight((a, k) => a ? `${gl(k)}+u*(${a})` : gl(k), '');

export const CHUNK = 100, WRAP = 960; // WRAP: every texture and dash period divides this
export const SHOULDER = 5.25;

export const LAND = { tLand: { value: null }, uLand: { value: new T.Vector4(0, 0, 0, 0) } }; // red asphalt, green water, blue paving (half: bare soil); x0, z0, 1/w, 1/h
export function groundMaterial(t) {
  return new T.ShaderMaterial({
    name: 'ground', defines: DEV.safe ? { STREET: 1 } : {}, uniforms: { ...U, ...LAND, tAsp: { value: t.asphalt }, tAspN: { value: t.asphaltN }, tDirt: { value: t.dirt }, tDirtN: { value: t.dirtN }, tGrass: { value: t.grass } },
    vertexShader: VERT_LIB + /* glsl */`
      attribute vec3 aS; attribute vec4 aB,aD,aE; attribute vec4 aG; varying vec3 vN,vS; varying vec4 vB,vD,vE; varying vec4 vG;
      void main(){ vec4 p=modelMatrix*vec4(position,1.); vN=normal; vS=aS; if(aS.z>3.5) vS=vec3(aS.xy+vec2(modelMatrix[3].z,modelMatrix[3].x),2.); vB=aB; vD=aD; vE=aE; vG=aG; sun_coords(p.xyz,normal); gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.)); }`,
    // vB grass (in town: 1 + painted kerbs + 2 x kind of cycle lane),paddy,pave,wet   vD cos,sin,forest,sea   vE dual,concrete,fresh,solid line   vG hard shoulder (2 = city verge),dry season,lamps,half width
    fragmentShader: FRAG_LIB + /* glsl */`
      uniform sampler2D tAsp,tAspN,tDirt,tDirtN,tGrass,tMacro,tLand; uniform vec4 uLand; varying vec3 vN,vS; varying vec4 vB,vD,vE; varying vec4 vG;
      float ln(float x,float hw,float fw){ return clamp((hw-abs(x))/fw+.5,0.,1.)*min(1.,2.*hw/fw); }
      void land(float s,float o,vec3 mac,vec3 mb,float dist,inout vec3 c,inout float ro,inout vec2 nn,inout float wat){
        vec2 uv=vec2(o,s)*.25; vec3 dt=texture2D(tDirt,uv).rgb; vec3 dn=texture2D(tDirtN,uv).xyz; float n=(mac.r-.5)*2.+(mb.r-.5)*1.1;
        dt*=mix(vec3(.88,.86,.84),vec3(1.12,.86,.66),vG.y); c=dt*(.80+.42*mb.r); nn=(dn.xy*2.-1.); ro=.95; wat=0.;
        c*=1.-.16*exp(-sq((abs(o-3.3)-.78)/.27))*(.4+mb.r);
        // litter: fallen leaves gathered along the edge
        float lf=smoothstep(.60,.70,texture2D(tMacro,vec2(o,s)/1.9).r*texture2D(tMacro,vec2(s,o)/3.1+.2).r*2.2)*exp(-sq((o-2.6+n)/1.7)); c=mix(c,mix(vec3(.22,.105,.035),vec3(.36,.22,.075),mb.r),lf*.55*(.3+vG.y));
        vec3 gr=texture2D(tGrass,uv).rgb; gr*=mix(vec3(.86,1.,.80),vec3(1.38,1.16,.86),smoothstep(.35,.75,mac.r)); float gl=dot(gr,vec3(.35)); gr=mix(gr,vec3(1.62,1.22,.56)*gl*1.5,vG.y*smoothstep(.25,.62,mac.r+.25*mb.r)*.92); if(dist>60.) gr=mix(gr,mix(vec3(.105,.120,.040),vec3(.24,.185,.085),vG.y*.8)*(.55+1.1*mb.r),smoothstep(60.,170.,dist)*.6);
        float g=smoothstep(3.0,4.9,o+n*1.9)*min(vB.x,1.); c=mix(c,gr,g); nn*=1.-.6*g;
        c=mix(c,mix(vec3(.17,.105,.055),vec3(.10,.105,.035),mb.r)*(.55+1.1*dt.r),vD.z*smoothstep(2.8,6.,o+n));
        if(vG.x>1.5){ // city verge: gutter stone, a bed for the hedge, a footpath, then lawn. Kind 0 grey slabs, 1 stamped terracotta, 2 lawn only, 3 bare earth, 4 red pavers set back, 5 paved throughout, 6 slabs twice as wide
          float ty=floor(vG.x-1.5); bool bata=ty>.5&&ty<1.5,open=ty>1.5&&ty<3.5,back=ty>3.5&&ty<4.5,full=ty>4.5&&ty<5.5; float p0=open?99.:back?2.5:full?.3:1.35,p1=open?98.:bata?4.25:back?4.5:full?7.5:ty>5.5?5.9:3.35,l0=open||back?.26:p1;
          vec3 lt=texture2D(tGrass,uv).rgb; lt=mix(vec3(.112,.118,.040),lt,.66); vec3 lw=lt*mix(vec3(1.22,1.38,1.12),vec3(1.96,1.62,1.42),smoothstep(.38,.92,mac.r+.2*mb.r)*.85); lw=mix(lw,dt*vec3(.72,.60,.46),smoothstep(.74,1.0,mb.r+mac.r*.25)*.42); if(dist>60.) lw=mix(lw,vec3(.10,.125,.038)*(.6+1.*mb.r),smoothstep(60.,170.,dist)*.6);
          if(ty>2.5&&ty<3.5) lw=mix(lw,mix(dt*vec3(.74,.62,.52),vec3(.24,.17,.10)*(.5+.9*mb.r),lf*.8),.62+.34*smoothstep(.30,.62,mac.b+mb.r*.35));
          float w=max(fwidth(s),.004),wo=max(fwidth(o),.002); float jt=max((1.-smoothstep(.010,.010+w,abs(fract(s/1.2+.5)-.5)*1.2))*clamp(1.-w*2.,0.,1.),0.); float sg=hash(vec2(floor(s/1.2),2.)); vec3 sl=mix(vec3(.205,.195,.174),vec3(.290,.278,.252),sg*.55+mac.r*.45)*(.76+.46*mb.r); sl*=1.-.55*jt; sl*=1.-.34*smoothstep(.52,.86,mb.r*.55+mac.b*.9+sg*.15); sl=mix(sl,vec3(.085,.095,.045)*(.6+mb.r),.5*smoothstep(.30,.0,min(o-p0,p1-o))*smoothstep(.35,.7,mb.r)); sl*=.93+.14*dt.r/.5;
          if(bata||back||full){ float k=bata?.46:back?.21:.40; vec2 q=vec2(s/(k*2.),o/k); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float fq=clamp(1.-(fwidth(q.x)+fwidth(q.y))*1.6,0.,1.),h=mix(.5,hash(floor(q)),fq),j=smoothstep(.455,.49,max(f.x*1.02,f.y))*fq;
            sl=(bata?mix(vec3(.165,.075,.052),vec3(.285,.140,.095),h*.7+mac.r*.3):back?mix(vec3(.24,.105,.070),vec3(.36,.175,.120),h):mix(vec3(.29,.275,.25),vec3(.39,.37,.34),h))*(.74+.5*mb.r)*(1.-.45*j);
            if(bata){ float b=max(max(1.-smoothstep(.20,.20+wo,o-p0),1.-smoothstep(.20,.20+wo,p1-o)),(1.-smoothstep(.13,.13+w,abs(fract(s/6.)-.5)*6.))*clamp(1.-w*1.5,0.,1.)); sl=mix(sl,vec3(.43,.395,.34)*(.74+.4*mb.r),b); } }
          vec3 kb=vec3(.285,.268,.238)*(.62+.6*mb.r)*(.9+.2*hash(vec2(floor(s/1.),5.)))*(1.-.5*clamp(1.-smoothstep(.006,.006+w,abs(fract(s)-.5)),0.,1.)*clamp(1.-w*2.,0.,1.)); if(mod(max(0.,floor(vB.x-.5)),2.)>.5) kb=mix(kb,mix(vec3(.46,.455,.43),vec3(.035),step(.5,fract(s/2.)))*(.6+.55*mb.r),.88); vec3 bed=dt*vec3(.46,.37,.31);
          c=kb; c=mix(c,bed,clamp((o-.26)/wo+.5,0.,1.)); float sw=clamp((o-p0)/wo+.5,0.,1.)*clamp((p1-o)/wo+.5,0.,1.); c=mix(c,lw,clamp((o-l0)/wo+.5,0.,1.)); c=mix(c,sl,sw); nn*=1.-.85*max(sw,1.-smoothstep(.2,.3,o)); ro=mix(.95,.85,sw);
          if(uLand.z>0.){ vec3 lc=texture2D(tLand,(vW.xz-uLand.xy)*uLand.zw).rgb; float dp=max(smoothstep(.15,.5,vD.w),smoothstep(vB.y-.8,vB.y+.3,o+(mb.r-.5)*1.2)); lc.rb*=dp; float as_=smoothstep(.36,.60,lc.r+(mb.r-.5)*.08),wt=smoothstep(.42,.60,lc.g),pv=smoothstep(.60,.82,lc.b),bs=smoothstep(.22,.42,lc.b)*(1.-pv)*smoothstep(3.3,4.4,o);
            vec3 so_=mix(dt*vec3(1.05,.92,.80),lw,smoothstep(.45,.75,mac.r+mb.r*.3)*.6); c=mix(c,so_,bs); vec2 pb=vW.xz/.6; vec2 pj=abs(fract(pb)-.5); float pw=clamp(1.-fwidth(pb.x)*2.5,0.,1.); vec3 pc=mix(vec3(.30,.285,.262),vec3(.37,.352,.322),hash(floor(pb))*pw+mac.r*.5*(1.-.5*pw))*(.80+.36*mb.r); pc*=1.-.45*pw*smoothstep(.455,.49,max(pj.x,pj.y)); c=mix(c,pc,pv*smoothstep(3.2,3.6,o)); 
            vec3 sa=mix(texture2D(tAsp,vW.xz/3.,7.).rgb,texture2D(tAsp,vW.xz/3.).rgb,.5)*vec3(1.04,.985,.88)*(.80+.36*mac.r); c=mix(c,sa,as_); ro=mix(ro,.88,max(as_,pv)); nn*=1.-.7*max(as_,pv); c=mix(c,vec3(.035,.050,.036),wt); wat=wt; ro=mix(ro,.05,wt); } }
        else if(vG.x>.01&&o<3.2){ // hardened shoulder, pale and dusty, cast in bays
          float w=max(fwidth(s),.004); float hb=smoothstep(2.12,2.02,o+(mb.r-.5)*.22)*smoothstep(.0,.25,vG.x+(mac.r-.5)*.5-.12); vec2 id=vec2(floor(s/3.),0.); float h=hash(id+7.); float jt=1.-smoothstep(.012,.012+w,abs(fract(s/3.+.5)-.5)*3.);
          vec3 k=mix(vec3(.385,.310,.255),vec3(.500,.425,.360),mac.r*.6+h*.4)*(.80+.42*mb.r); k*=.93+.14*dt.r/.5; k=mix(k,dt*1.05,smoothstep(.50,.92,mb.r+smoothstep(1.2,2.1,o)*.3)*.55); k*=1.-.45*jt*clamp(1.-w*2.,0.,1.); k*=1.-.35*smoothstep(.55,.95,mac.b);
          c=mix(c,k,hb); ro=mix(ro,.82,hb); nn*=1.-.72*hb; }
        if(vB.z>.01&&o>1.5){ // town paving
          vec2 b=vec2(s/.42,(o-1.5)/.42); b.x+=.5*mod(floor(b.y),2.); vec2 id=floor(b); float w=fwidth(b.y)+fwidth(b.x); vec2 f=abs(fract(b)-.5); float j=smoothstep(.47,.49,max(f.x,f.y))*clamp(1.-w*3.,0.,1.);
          float hz=hash(id); vec3 pv=mix(vec3(.30,.275,.25),vec3(.35,.20,.15),step(.62,hash(vec2(floor(o/1.26),3.))))*(.72+.4*mix(hz,.5,clamp(w*2.,0.,1.))+.3*(mac.r-.5)); pv*=1.-.6*j; pv=mix(pv,dt*.7,smoothstep(.45,.9,mb.r)*.5);
          float e=smoothstep(1.5,1.56,o)*vB.z; float kb=smoothstep(1.86,1.80,o); pv=mix(pv,mix(vec3(.46),vec3(.035),step(.5,fract(s/2.)))*(.6+.5*mb.r),kb); c=mix(c,pv,e); nn*=1.-.85*e; ro=mix(ro,.82,e); }
        if(vG.x<1.5&&vB.y>.01&&o>8.){ // rice plots or fish ponds behind earth bunds
          vec2 sz=vec2(40.,24.); vec2 q=vec2(s,o-9.)/sz; q.y+=.18*sin(s*.0131+1.); vec2 id=floor(q),f=fract(q); vec2 e=min(f,1.-f)*sz; float bund=smoothstep(.75,.3,min(e.x,e.y)+(mb.r-.5)*.7);
          float h=hash(mod(id,vec2(24.,97.))+3.),h2=hash(mod(id,vec2(24.,97.))+9.);
          float fl=step(h,vB.w); vec3 rice=mix(vec3(.065,.135,.018),vec3(.125,.190,.028),h2); rice=mix(rice,vec3(.36,.27,.07),smoothstep(.70,.95,h2+vG.y*.3)); float tex=dot(texture2D(tGrass,uv).rgb,vec3(.33))*7.; rice*=(.52+.62*clamp(tex,0.,1.6))*(.8+.4*mac.r);
          float row=sin(o*21.)*.5+.5; rice*=mix(1.,.72+.42*row,clamp(1.-fwidth(o*21.)*.5,0.,1.));
          float sprout=fl*step(.45,h2)*(1.-smoothstep(.2,.9,vB.w)); vec3 pond=mix(vec3(.045,.042,.030),vec3(.06,.105,.02),sprout*.55*clamp(tex,0.,1.));
          float k=vB.y*smoothstep(8.6,9.6,o+n*.3); c=mix(c,mix(gr*.9,mix(rice,pond,fl),1.-bund),k); wat=fl*(1.-bund)*k*(1.-sprout*.35); nn*=1.-wat; }
        if(vG.x<1.5&&vD.w>.01&&vS.z<2.5&&vS.z>1.5){ float bh=smoothstep(9.,15.,o+n*2.)*vD.w; c=mix(c,vec3(.43,.36,.255)*(.7+.5*dt.r),bh); float sh=smoothstep(26.,31.,o+n*2.)*vD.w; c=mix(c,c*.5,sh); ro=mix(ro,.35,sh); }
      }
      void main(){
        if(abs(vG.w-4.4)>.03&&abs(vW.x+725.)<150.&&abs(vW.z-125.)<30.){ float u=(vW.x+725.)/160.; float z=vW.x<-725.?${path(TUN.zw)}:${path(TUN.ze)}; if(abs(vW.z-z)<${gl(CUT.w)}&&(vW.x>${gl(CUT.a[0])}&&vW.x<${gl(CUT.a[1])}||vW.x>${gl(CUT.b[0])}&&vW.x<${gl(CUT.b[1])})) discard; }
        vec3 Vd=cameraPosition-vW; float dist=length(Vd); Vd/=dist; vec3 N=normalize(vN),R=vec3(vD.x,0.,vD.y),F=vec3(vD.y,0.,-vD.x);
        float s=vS.x,d=vS.y,zone=vS.z; bool two=vE.x<.5,uni=two&&vE.x>.1,tri=uni&&vE.x>.25; float hw=vG.w; bool pad=zone>.1&&zone<.5,city=vG.x>1.5; float so=pad?-9.:zone>1.5?d:((two&&d>0.)?d:-d)-hw;
        bool jln=zone<.5&&city; float sm_=jln?s*.375:s; vec3 mac=texture2D(tMacro,vec2(d,sm_)/32.).rgb,mb=texture2D(tMacro,vec2(d,jln?s*.21875:s)/7.5+.37).rgb; /* on a street everything is drawn out along the way people drive */
        float nl=tri?3.:hw>5.?two?4.:3.:2.,fl_=city?max(0.,floor(vB.x-.5)):0.,sep=pad?0.:floor(fl_*.5+.01),zeb=pad?0.:mod(fl_,2.),ax2=abs(mod(d+hw-.475,(hw*2.-.95)/nl)-(hw-.475)/nl); vec3 c=vec3(.2); float ro=.9,wat=0.,ao=1.; vec2 nn=vec2(0.);
        if(zone>1.5) land(s,d,mac,mb,dist,c,ro,nn,wat);
        else if(zone>.5){ // kerb and median
          float bl=step(.5,fract(s/2.)); vec3 kb=mix(vec3(.50,.495,.465),vec3(.03),bl); if(city&&zeb<.5) kb=mix(vec3(.285,.268,.238),vec3(.190,.196,.150),vD.z*.75); kb=mix(kb,vec3(.21,.18,.145),smoothstep(.42,.75,mb.r+mac.r*.3)*(city?.4:.85)); kb*=.72+.4*mb.r; if(city){ float w=max(fwidth(s),.004); kb*=1.-.42*clamp(1.-smoothstep(.006,.006+w,abs(fract(s)-.5)),0.,1.)*clamp(1.-w*2.,0.,1.); } ao=mix(.55,1.,smoothstep(0.,.16,d));
          vec3 l; float r2; vec2 n2; float w2; land(s,d+6.,mac,mb,dist,l,r2,n2,w2); if(!city) l=mix(l,texture2D(tDirt,vec2(d,s)*.25).rgb*.62,smoothstep(.35,.7,mac.r));
          float in_=smoothstep(.36,.40,d); c=mix(kb,l,in_); ro=.86; nn=n2*in_; }
        else {
          vec3 me=mac,mf=mb; if(two&&d>0.){ me=texture2D(tMacro,vec2(-d,sm_)/32.).rgb; mf=texture2D(tMacro,vec2(-d,jln?s*.21875:s)/7.5+.37).rgb; } // mirrored, so the edge meets the far shoulder
          float hd=city?1.6:vG.x*.8; float n=((me.r-.5)*1.15+(mf.r-.5)*.75)*(1.-hd*.75); float edge=city?clamp(so/max(fwidth(so),.002)+.5,0.,1.):smoothstep(-.10,.42-.34*hd,so+n*.62);
          if(edge<.999){ vec2 uv=vec2(d,s)/3.; float sm=city?vD.z:0.; vec3 as=mix(texture2D(tAsp,uv,7.).rgb,texture2D(tAsp,uv).rgb,city?mix(.36,.24,sm):1.); vec3 an=texture2D(tAspN,uv).xyz; float x=abs(d),fr=vE.z; float lw=(hw*2.-.95)/nl; float ax=abs(mod(d+hw-.475,lw)-lw*.5);
            as*=mix(1.05,.86,fr)*(city?mix(vec3(1.37,1.28,1.10),vec3(1.12,1.12,1.11),sm):vec3(1.03,.985,.985)); as*=mix(city?.88+.24*mac.r:.80+.40*mac.r,.93+.14*mac.r,fr); float tr=pad?.25:exp(-sq((ax-.80)/.30)); as*=1.-.15*tr; as*=1.-(pad?.05:.18)*exp(-sq(ax/.30))*(.35+mb.r); as+=vec3(.022,.021,.020)*smoothstep(.58,.80,texture2D(tMacro,vec2(d*.42,s*.030)).r)*(.4+as.r*6.)*fr; // pale scuffs drawn out by traffic
            if(pad&&vB.w>.01) as=mix(as,(dot(as,vec3(.36))*.62+.105)*vec3(1.07,1.,.885)*(.86+.28*mac.r),vB.w); // the pale old surface of the roundabout
            float pt=mac.b*step(x,hw)*(1.-.75*fr)*(city?.22:1.); as=mix(as,as*mix(.52,.90,fr)+.004,pt*.8); as*=1.-(city?.40:.62)*mac.g*(1.-.7*pt)*(1.-.85*fr); if(jln&&!pad){ vec2 pi=vec2(floor((d+hw-.475)/lw),floor(s/40.)); float ph=hash(pi+floor(hw*4.+.5)); if(ph<.24){ float L_=2.4+8.*fract(ph*57.),u=fract(s/40.)*40.-1.-fract(ph*311.)*(37.-L_),e=min(min(u,L_-u),lw*.5-.14-ax),wf=max(max(fwidth(s),fwidth(d)),.004),in_=clamp(e/wf+.5,0.,1.); as*=mix(1.,ph<.15?.76+.06*mb.r:1.10,in_)*(1.-.30*(1.-smoothstep(.012,.03+wf,abs(e)))); } } /* patched where the road was opened up */
            ro=mix(.90,an.z,mix(.7,.30,fr))-.06*tr-.02*fr; nn=(an.xy*2.-1.)*(1.-.35*tr)*.9*(1.-.5*sm);
            if(vE.y>.5){ // rigid pavement: bays of five metres, tar in the joints
              vec2 id=vec2(floor(s/5.),floor(d/4.25)); float h=hash(id+1.),ws=max(fwidth(s),.004),wd=max(fwidth(d),.003); vec3 k=mix(vec3(.300,.268,.225),vec3(.400,.362,.308),h*.55+mac.r*.55)*(.84+.32*mb.r); if(city) k*=vec3(.70,.755,.83); k*=.90+.22*texture2D(tDirt,vec2(d,s)*.25).r; k*=1.-.26*tr*(.6+mb.r*.8); k*=1.-.22*exp(-sq(ax/.35));
              float j=max((1.-smoothstep(.016,.016+ws,abs(fract(s/5.+.5)-.5)*5.))*clamp(1.-ws*1.5,.12,1.),(1.-smoothstep(.014,.014+wd,abs(d-.02)))*.8); j*=.75+.5*mb.r; k*=1.-.72*j; k*=1.-(city?.42:.68)*mac.g; k=mix(k,as*.55,step(.55,mac.b)*step(.5,h)*(city?.30:.9)); k*=.97+.05*sin(s*157.)*clamp(1.-ws*60.,0.,1.); as=k; ro=.86-.08*tr; nn*=.35; }
            float fw=max(fwidth(d),.0015),fs=max(fwidth(s),.002); if(sep>.5){ float q=two?hw-abs(d):d+hw,in_=clamp((q-.32)/fw+.5,0.,1.)*clamp((1.62-q)/fw+.5,0.,1.),li=clamp((q-1.46)/fw+.5,0.,1.)*clamp((1.58-q)/fw+.5,0.,1.); vec3 ch=sep<1.5?vec3(.050,.170,.082):vec3(.030,.290,.300); float w_=.80-.5*smoothstep(.40,.78,mb.r*.7+mac.r*.4); if(sep>1.5&&sep<2.5) as=mix(as,ch*1.25,li*w_); else { as=mix(as,ch*(.72+.6*as.r*4.),in_*w_); as=mix(as,vec3(.55,.55,.52),li*.7*step(.35,fract(s/3.))); } } float wear=smoothstep(.28,.50,mb.r*.62+mac.r*.30+texture2D(tAsp,uv).r*.75); vec3 paint=vec3(.66,.65,.61); float m; float op=city?step(1.5,vE.w)-step(2.5,vE.w)+step(3.5,vE.w):0.,om=city?step(2.5,vE.w):0.;
            if(two&&!uni){ float ph=fract(s/8.)*8.; float da=clamp((1.5-abs(ph-2.))/fs+.5,0.,1.); da=mix(da,.375,clamp(fs/6.,0.,1.)); float cl=ln(d,.068,fw)*(city?da:max(da,vE.w)); m=max(ln(d+hw-.63,.062,fw),ln(d-hw+.63,.062,fw)*(1.-om)); if(!city) paint=mix(paint,vec3(.70,.335,.035),step(m,cl)); m=max(m,cl)*mix(.55,1.,wear); }
            else { float pd=sm>.5?8.:12.,ph=fract(s/pd)*pd; float da=clamp((sm>.5?1.5-abs(ph-2.):2.4-abs(ph-2.6))/fs+.5,0.,1.); da=mix(da,.4,clamp(fs/9.,0.,1.)); float yl=ln(d-hw+.53,.07,fw); paint=mix(paint,vec3(.64,.55,.35),sm*step(hw-1.,abs(d))); m=(uni&&!tri?max(ln(d,.065,fw),ln(abs(d)-lw,.065,fw)):ln(nl<2.5?d:abs(d)-lw*.5,.065,fw))*da+ln(d+hw-.57,.07,fw)*(1.-op)+yl*(1.-om); if(!city) paint=mix(paint,vec3(.66,.33,.04),yl); m=min(m,1.)*mix(.32,1.,wear); }
            if(pad||vE.w>4.5) m=0.; c=mix(as,paint*(.74+.40*mb.r),m*.95); if(sm>.01){ float lv=smoothstep(.60,.66,texture2D(tMacro,vec2(d,s)/.9).r*.62+texture2D(tMacro,vec2(s,d)/2.3+.3).b*.5)*smoothstep(-1.5,-.15,so)*sm; c=mix(c,mix(vec3(.26,.17,.05),vec3(.12,.075,.03),mb.r),lv*.8); ro=mix(ro,.95,lv); } nn*=1.-.6*m; ro=mix(ro,.62,m);
            vec3 du=mix(vec3(.205,.170,.125),vec3(.275,.195,.135),vG.y); float dus=.55*smoothstep(-1.2,.2,so+n*1.4); if(!two&&!pad) dus+=.38*(1.-om)*smoothstep(-.70,-.05,d-hw+n*.5); if(city) dus*=.45*(1.-op); c=mix(c,du,dus*(.30+.65*mf.r)*(1.-.45*fr)); if(!two&&!pad) ao=mix(1.,.6,smoothstep(-.30,0.,d-hw)*(1.-om)); if(city&&!pad) ao*=mix(1.,.65,smoothstep(-.25,0.,so)*(1.-op));
          }
          if(edge>.001){ vec3 l; float r2; vec2 n2; float w2; land(s,so,me,mf,dist,l,r2,n2,w2); c=mix(c,l,edge); ro=mix(ro,r2,edge); nn=mix(nn,n2,edge); ao*=1.-.21*edge*(1.-edge)*4.; }
        }
        float pudl=0.,wet=uWet*(1.-smoothstep(3.,8.,so)*.5); if(wet>.001){ float pud=smoothstep(.53,.72,mac.r*.75+mb.r*.32+(zone<.5?.12*exp(-sq((ax2-.8)/.35)):0.))*wet; pudl=pud; c*=1.-.58*wet; ro=mix(ro,mix(.34,.045,pud),wet); nn*=1.-.93*pud-.3*wet*(1.-pud); if(pud>.01){ vec2 rp=vW.xz*3.; float t=uTime*2.; vec2 id=floor(rp); float ph=fract(t+hash(id)); float rr=length(fract(rp)-.5); nn+=normalize(fract(rp)-.5+1e-4)*sin((rr-ph*.6)*42.)*smoothstep(.12,.0,abs(rr-ph*.6))*(1.-ph)*.10*pud*step(dist,24.); } }
        nn*=smoothstep(70.,16.,dist)*.55;
        if(wat>.01){ float t=uTime; vec2 q=vW.xz; nn=mix(nn,vec2(sin(q.x*1.7+t*1.1)+sin(q.y*2.3-t*.9+q.x),cos(q.y*1.9+t)+sin(q.x*2.9-t*1.3))*.012,wat); ro=mix(ro,.045,wat); }
        if(city&&zone<.5&&!pad&&so>0.&&so<.052){ N=normalize(R*(d<0.?1.:-1.)+vec3(0.,.35,0.)); c*=.82; } N=normalize(N-R*nn.x-F*nn.y);
        vec3 o=lit(c,N,Vd,ro,0.,ao,sunShadow());
        if(uNight>.001&&vG.z>.02&&dist>55.){ float x=zone>1.5?(two?(zone>2.5?d+.4:d+8.2):d+6.9):two?d-3.9:d-2.7,q=s-40.*floor(s/40.+.5),r2=q*q+x*x+79.; o+=c*uLampC*vG.z*smoothstep(55.,85.,dist)*smoothstep(.12,.75,8.9*inversesqrt(r2))*8.9*inversesqrt(r2)/(r2+34.); }
        float mir=wet>.001?wet*clamp(.40+.60*pudl,0.,1.)*(zone<.5?(city?smoothstep(.10,-.02,so):1.):(city?0.:.55)):0.; mir=max(mir,wat*.9); gl_FragColor=vec4(fog(o,-Vd,dist),1.-mir*.97*smoothstep(130.,70.,dist));
      }`,
  });
}

// cross-section heights shared with everything that has to stand on the ground. o: metres out from the asphalt edge; side -1 left, +1 right
export function landHeight(L, o, s, side, roadY) {
  const wob = Math.sin(s * .071 + side) * .5 + Math.sin(s * .023 + o * .11 + side * 2) * .5 + Math.sin(s * .19 + o * .31) * .22;
  if (L.city > .5) return .13 - smooth(9, 24, o) * .15 - smooth(26, 38, o) * .06; let h = -.10 + L.drop * smooth(5.4, 9.4, o) * (1 - L.wood); h += wob * .16 * smooth(4.5, 12, o) * (1 - L.paddy * .85) * (1 - L.pave);
  if (L.wood > .001) h += L.wood * (side < 0 ? .5 * smooth(5, 8, o) - Math.max(0, o - 13) * .24 + wob * 1.2 * smooth(8, 26, o) : .4 * smooth(5, 8, o) + Math.min(Math.max(0, o - 6.5) * .42, 26) + wob * 1.6 * smooth(8, 26, o));
  if (L.sea > .001 && side < 0) h = lerp(h, -(roadY + 1.8) * smooth(12, 40, o) - .5 * smooth(6, 14, o) + wob * .12, L.sea * smooth(5.4, 10, o));
  return h;
}

// the landscaped bank behind some footpaths
export const berm = o => smooth(5.25, 9, o) * (1 - smooth(12, 18, o));
export const bankAt = lim => smooth(9, 17, lim); // no bank where the strip beside the road is too narrow for one
const OUT = [SHOULDER, 6.6, 8.2, 10, 13, 18, 26, 38, 56, 85, 140, 260];

// o: { len, lim(s, side) } for pieces that are not a full tile or must stop short of a crossing road
export function buildGround(path, s0, origin, o = {}) { // o.gaps: [[distance, half length]] openings in the median
  const LEN = o.len || CHUNK, n0 = Math.max(3, Math.round(LEN / 5)), at = Array.from({ length: n0 + 1 }, (_, i) => s0 + LEN * i / n0), gapAt = v => o.gaps?.find(g => Math.abs(v - g[0]) < g[1]); for (const g of o.gaps || []) for (const e of [-g[1] - .02, -g[1] + .02, g[1] - .02, g[1] + .02]) if (g[0] + e > s0 + .01 && g[0] + e < s0 + LEN - .01) at.push(g[0] + e); for (const [q, k] of o.noses || []) for (const t of [.1, .32, .7, 1.2, 1.75, 2.3]) if (q + k * t > s0 + .01 && q + k * t < s0 + LEN - .01) at.push(q + k * t); if (o.split) for (const e of [o.split[0] - .02, o.split[0] + .02, o.split[1] - .02, o.split[1] + .02]) if (e > s0 + .01 && e < s0 + LEN - .01) at.push(e); for (const g of o.cuts || []) for (const e of [g.f0 - .02, g.f0 + .02, g.f1 - .02, g.f1 + .02]) if (e > s0 + .01 && e < s0 + LEN - .01) at.push(e); at.sort((a, b) => a - b); const rows = at.length - 1, p = [], n = [], S = [], B = [], D = [], E = [], Gg = [], ix = [], base = Math.floor(s0 / WRAP) * WRAP, L = {}, P = {};
  let nv = 0, conc = 0, solid = 0, H = HALF, cl = 0, cr = 0, opn = 0, spl = 0, mL = 0, mR = 0; const strips = []; // each strip: list of rows of vertex ids
  const KD = o.kinds || [0, 0, 0], add = (id, r, x, y, z, nx, ny, nz, s, d, zone, th) => { (strips[id] ??= [])[r] ??= []; strips[id][r].push(nv++); p.push(x, y, z); n.push(nx, ny, nz); S.push(s, d, zone); const lf = id === 0 || id === 3, cy_ = L.city > .5; B.push(L.grass, cy_ ? (o.deeps ? o.deeps[lf ? 0 : 1] : 0) : L.paddy, L.pave, L.wet); D.push(Math.cos(th), Math.sin(th), L.wood, cy_ ? (id === 1 ? 1 : (lf ? mL : mR) ? 1 : 0) : L.sea); const wo = id === 0 && cl || id === 2 && cr, go = (id === 0 || id === 2) && opn; E.push(L.dual + (L.uni === 3 ? .3 : L.uni ? .2 : 0), conc, L.fresh, L.polos ? 5 : wo ? go ? 4 : 2 : go || id === 0 && spl ? 3 : solid); Gg.push(L.hard > 1.5 ? L.hard + KD[id === 1 ? 1 : id === 0 || id === 3 ? 0 : 2] : L.hard, L.dry, L.lamp, H); };
  for (let r = 0; r <= rows; r++) {
    const s = at[r], open = gapAt(s); path.at(s, P); path.look(s, L); H = L.hw || HALF; const cy = L.city > .5, c = Math.cos(P.th), sn = Math.sin(P.th), ss = s - base, u = L.dual, m = L.med * u, W = H * u, dB = H + 2 * m + W; conc = concreteAt(s0 + LEN / 2, L.conc); solid = Math.abs(P.k) > 1 / 520 || Math.sin(Math.floor((s0 + 1) / 300) * 12.9898) * 43758.5453 % 1 > .30 ? 1 : 0;
    const put = (id, d, h, slope, coord, zone) => { const g = P.g, nx = -slope * c - g * sn, nz = -slope * sn + g * c, l = Math.hypot(nx, 1, nz); add(id, r, P.x + c * d - origin.x, P.y + h - origin.y, P.z + sn * d - origin.z, nx / l, 1 / l, nz / l, ss, coord, zone, P.th); };
    const wob = Math.sin(s * .37) * .025 + Math.sin(s * .91) * .015;
    opn = open ? 1 : 0; spl = o.split && s > o.split[0] && s < o.split[1] ? 1 : 0; const cut = q => cy && o.cuts?.some(g => g.side === q && s > g.f0 && s < g.f1); cl = cut(-1); cr = cut(1);
    const ml = mL = cy && o.mouth?.(s, -1), mr = mR = cy && o.mouth?.(s, 1), tight = q => u > .5 ? SHOULDER : clamp(Math.min(o.lim ? o.lim(s, q) : 99, P.k * q > 1e-5 ? .92 / Math.abs(P.k) - H : 99), .3, SHOULDER), lwL = tight(-1), lwR = tight(1), /* where another kerb or the inside of a bend is near, the verge ends there */ CC = [[SHOULDER, -.2], [2.6, -.2], [.05, -.10], [0, -.03]], CV = [[SHOULDER, .13], [2.6, .13], [.05, .13], [0, -.03]], CM = [[SHOULDER, .02], [2.6, -.02], [.05, -.03], [0, -.03]], DK = [[.32, .05], [.05, .05], [0, -.03]], V = o.deck ? DK : cl ? CC : cy ? ml ? CM : CV : [[SHOULDER, -.10], [2.6, -.075 + wob], [.35, -.055 + wob * .5], [0, -.03]]; // verge, from the outside in
    for (const [d, h] of [...V.map(([a, b]) => [-H - Math.min(a, lwL), b]), [0, 0], [H, -.03]]) put(0, d, h, 0, d, 0);
    const a = H, b = H + 2 * m, z = smooth(.25, .7, u), hh = h => lerp(-.09, h, z), rc = Math.min(m, 2.2), tip = m > .3 && !open ? (o.noses || []).reduce((w, [q, k]) => { const t = (s - q) * k; return t > -.001 && t < rc ? Math.max(w, rc - Math.sqrt(Math.max(0, rc * rc - (rc - t) ** 2))) : w; }, 0) : 0, c0 = Math.min(a + tip, (a + b) / 2 - .24), c1 = Math.max(b - tip, (a + b) / 2 + .24); // the ends of a median are rounded, asphalt fills the corners
    const kb = [[a, -.03, 0, -9, .25], [c0, -.03, 0, -9, .25], [c0, -.03, 0, -9, 1], [c0, hh(.16), .19, -9, 1], [c0 + .05 * z, hh(.19), .25, -.4, 1], [c0 + .2 * z, hh(.19), .40, 0, 1], [(a + b) / 2, hh(.25), .40 + (c1 - c0) / 2, 0, 1], [c1 - .2 * z, hh(.19), .40, 0, 1], [c1 - .05 * z, hh(.19), .25, .4, 1], [c1, hh(.16), .19, 9, 1], [c1, -.03, 0, 9, 1], [c1, -.03, 0, 9, .25], [b, -.03, 0, 9, .25]];
    for (const [d, h, co, sl, zn] of kb) open ? put(1, d, open[2] && d > a + .1 && d < b - .1 ? -.03 - open[2] : -.03, 0, d, .25) : zn < 1 ? put(1, d, h, 0, d, .25) : put(1, d, h, -sl, co, 1);
    for (const [l, h] of [[H, -.03], [0, 0], ...[...(o.deck ? DK : cr ? CC : cy ? mr ? CM : CV : V)].reverse().map(([a, b]) => [-H - Math.min(a, lwR), b])]) put(2, l >= -H ? dB - l * u : dB + W + (-l - H), h, 0, l, 0);
    if (!o.deck) for (const side of [-1, 1]) {
      const lim = Math.min(P.k * side > 1e-5 ? .82 / Math.abs(P.k) - 14 : 1e9, o.lim ? o.lim(s, side) : 1e9), lw = side < 0 ? lwL : lwR, col = (cy ? OUT.slice(0, 8) : OUT).map(o => Math.min(o, lw < SHOULDER ? lw + .004 : Math.max(lim, SHOULDER + .01))), mo = side < 0 ? ml : mr, bk = mo || !o.banks ? 0 : o.banks[side < 0 ? 0 : 1] * bankAt(lim), h = col.map(o => (side < 0 ? cl : cr) ? -.2 : landHeight(L, o, s, side, P.y) * (mo ? .15 : 1) + bk * berm(o));
      const order = side < 0 ? [...col.keys()].reverse() : [...col.keys()];
      for (const i of order) { const i0 = Math.max(0, i - 1), i1 = Math.min(col.length - 1, i + 1), sl = side * (h[i1] - h[i0]) / Math.max(.5, col[i1] - col[i0]); put(side < 0 ? 3 : 4, side < 0 ? -H - col[i] : dB + W + col[i], h[i], i === 0 ? 0 : sl, col[i], side < 0 ? 2 : 3); }
    }
  }
  for (const st of strips) if (st) for (let r = 0; r < rows; r++) for (let i = 0; i < st[r].length - 1; i++) { const a = st[r][i], b = st[r][i + 1], c = st[r + 1][i], d = st[r + 1][i + 1]; ix.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(), f = (k, arr, w) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(arr), w));
  f('position', p, 3); f('normal', n, 3); f('aS', S, 3); f('aB', B, 4); f('aD', D, 4); f('aE', E, 4); f('aG', Gg, 4); g.setIndex(ix); return g;
}

// Sea to the north, haze-coloured land everywhere else, out to the horizon
export function farPlane() {
  const g = new T.BufferGeometry(), R = 3300; g.setAttribute('position', new T.Float32BufferAttribute([-R, 0, -R, R, 0, -R, R, 0, R, -R, 0, R], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const u = { ...U, uSea: { value: 0 }, uAxis: { value: new T.Vector3(1, 0, 0) } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: VERT_LIB + 'void main(){ vec4 p=modelMatrix*vec4(position,1.); sun_coords(p.xyz,vec3(0.,1.,0.)); gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: FRAG_LIB + /* glsl */`uniform float uSea; uniform vec3 uAxis; uniform sampler2D tMacro;
      void main(){ vec3 Vd=cameraPosition-vW; float dist=length(Vd); Vd/=dist; float side=dot(vW-cameraPosition,uAxis); vec2 q=vW.xz;
        float sea=uSea*smoothstep(-12.,-26.,side); vec3 o;
        if(sea>.01){ float t=uTime; vec3 a=texture2D(tMacro,q/19.+t*.011).rgb,b=texture2D(tMacro,q.yx/7.3-t*.021).rgb; float fd=1./(1.+dist*.018); vec2 nn=(vec2(a.r,b.r)-.5)*1.25*fd+vec2(sin(q.x*.35+q.y*.1+t*1.1),cos(q.y*.28-t*.8))*.05*fd; vec3 N=normalize(vec3(nn.x,1.,nn.y));
          float fr=.02+.98*pow(1.-max(dot(N,Vd),0.),5.); vec3 r=reflect(-Vd,N); r.y=abs(r.y); vec3 body=mix(vec3(.020,.060,.062),vec3(.09,.145,.115),smoothstep(-70.,-28.,side))*(uAmbU*1.25+uSunCol*.10); vec3 H=normalize(uSunDir+Vd); float gl=pow(max(dot(N,H),0.),mix(700.,90.,clamp(dist/500.,0.,1.)));
          float foam=smoothstep(.62,.80,sin(side*.24+t*.7+a.r*5.)*.5+.5)*smoothstep(-52.,-30.,side)*smoothstep(.35,.6,b.r); o=mix(body,skyGrad(r),fr)+uSunCol*gl*1.6; o=mix(o,(uAmbU+uSunCol*.3)*.55,foam*.7); }
        else { vec3 m=texture2D(tMacro,q/190.).rgb; vec3 c=mix(vec3(.075,.095,.032),vec3(.19,.155,.070),m.r); o=lit(c,vec3(0.,1.,0.),Vd,1.,0.,1.,1.); }
        gl_FragColor=vec4(fog(o,-Vd,dist),1.); }` }));
  m.frustumCulled = false; m.renderOrder = 40; m.layers.enable(L_BACK); m.userData.u = u; return m;
}
