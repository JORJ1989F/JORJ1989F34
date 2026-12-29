// Force Majeure - building surfaces: windows with real rooms behind them, brick, siding, shingles, damage and soot.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { SKY_GLSL } from './sky.js';

// Styles: 0 glass tower, 1 concrete tower, 2 brick block with shops, 3 house siding, 4 warehouse, 5 rooftop machinery,
// 6 container, 7 shingle roof, 8 metal roof, 9 balcony hotel, 10 barn, 11 plain concrete, 12 painted steel
export const FLOOR = { 0: 3.6, 1: 3.4, 2: 3.5, 3: 2.9, 4: 8, 9: 3.2, 10: 5 };

const VP = /* glsl */`
attribute vec3 aOrg,aSize,aDim; attribute vec4 aInfo; varying vec3 vB,vDim,vLN,vLV,vTv,vUv3; varying vec4 vInf; uniform vec4 uQuake; uniform float uTime;`;
const FP = /* glsl */`
varying vec3 vB,vDim,vLN,vLV,vTv,vUv3; varying vec4 vInf; uniform sampler2D tConcrete,tBrick,tShingle,tRock; uniform float uNight,uPower,uSnow,uWet,uTime,uAshG;
vec2 fN; float fR,fM,gGl,gF0; vec3 fE,gTi; uniform vec3 uAmb,uSunCol,uSunDir; ${SKY_GLSL}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float bd(float v,float a,float b,float w){return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
// Traces the view ray into a box room and shades what it lands on.
vec3 room(vec3 o,vec3 r,vec3 sz,float id,out float lit){
 vec3 t=(vec3(r.x>0.?sz.x:0.,r.y>0.?sz.y:0.,sz.z)-o)/r; float m=min(t.x,min(t.y,t.z)); vec3 p=o+r*m; float a=fract(id*17.3),b=fract(id*31.7);
 vec3 wall=mix(vec3(.55,.50,.43),mix(vec3(.38,.46,.50),vec3(.60,.42,.34),a),b*.7); vec3 c;
 if(m==t.y)c=r.y>0.?vec3(.62)+vec3(1.4)*step(abs(p.x/sz.x-.5),.12)*step(.3,fract(p.z*.5)):mix(vec3(.16,.11,.07),vec3(.22,.22,.23),step(.5,a))*(.8+.2*step(.5,fract(p.x*1.5)));
 else if(m==t.z){c=wall*.8;float dr=step(abs(p.x/sz.x-.25-.5*a),.13)*step(p.y,2.1);c=mix(c,vec3(.10,.07,.05),dr*step(.4,b));float pc=step(abs(p.x/sz.x-.7+.4*a),.12)*step(abs(p.y-1.6),.3);c=mix(c,vec3(.2+.5*a,.3,.6-.4*a),pc);}
 else c=wall*.62;
 float fu=step(p.y,.55+.65*fract(id*7.7))*step(abs(p.x/sz.x-.5),.33)*step(1.2,p.z); c=mix(c,vec3(.10,.09,.09)+.18*vec3(a,b,fract(a+b)),fu*.8);
 lit=exp(-p.z*.12); return c*mix(1.,.45,p.z/sz.z);}
vec3 facade(vec3 tint){
 vec3 an=abs(vLN); float st=floor(vInf.x+.5),sd=vInf.y,dmg=vInf.z,burn=vInf.w; fN=vec2(0.); fR=.85; fM=0.; fE=vec3(0.); gGl=0.; gF0=.04; gTi=vec3(1.); vec3 c=tint;
 bool sx=an.x>an.z; vec2 uv=sx?vec2(vB.z,vB.y):vec2(vB.x,vB.y); float W=sx?vDim.z:vDim.x; bool top=an.y>.5; float px=max(fwidth(uv.x),fwidth(uv.y))*.75+.0008;
 float edgeN=sx?min(vB.x,vDim.x-vB.x):min(vB.z,vDim.z-vB.z); bool ext=edgeN<.12||(st>4.5&&st<8.5)||st>9.5;
 if(st>6.5&&st<8.5){ // pitched roofs
  if(an.y>.2){vec2 r=vec2(vB.x,length(vec2(vB.y,vB.z-vDim.z*.5)));if(st<7.5){vec4 s=texture2D(tShingle,r*vec2(.145,.21));c=tint*(.55+.75*s.b);fN=(s.rg-.5)*1.4;fR=.92;}else{float s=fract(r.x/.45);c=tint*(.8+.2*texture2D(tConcrete,r*.1).b);fN.x=(smoothstep(.0,.1,s)-smoothstep(.12,.22,s)-.0)*.5*smoothstep(.2,.05,px);fR=.45;fM=.45;}}
  else{vec4 k=texture2D(tConcrete,uv*.2);float b=fract(uv.y/.18);c=mix(vec3(.74,.72,.68),tint,.12)*(.8+.3*k.b);fN.y=(b-.5)*.5*smoothstep(.12,.03,px);}
  c*=mix(1.,.05+.1*texture2D(tRock,uv*.1).b,burn); return c;}
 if(top||!ext){
  if(!ext||(top&&(vLN.y<0.||(st<9.6&&vB.y<vDim.y-.3)))){ // torn-open insides
   vec4 k=texture2D(tConcrete,(top?vB.xz:uv)*.17); const float fh=3.4; float f=fract(vB.y/fh); c=mix(vec3(.17,.16,.15),vec3(.36,.34,.31),k.b); if(!top){c=mix(c,vec3(.44,.39,.31)*(.6+.6*k.b),bd(f,.12,.88,.01)*step(.4,h1(floor(vec3(uv*.29,sd)))));c*=.55;} fN=(k.rg-.5)*1.4; fR=.95; }
  else{vec4 k=texture2D(tConcrete,vB.xz*.12); vec2 e=min(vB.xz,vDim.xz-vB.xz); float m=min(e.x,e.y);
   if(st<4.5||st>8.5&&st<9.5){c=mix(vec3(.10,.10,.105),vec3(.27,.265,.255),k.b+.25*h1(vec3(floor(vB.xz/6.),sd)));c=mix(c,vec3(.055),smoothstep(.58,.74,texture2D(tRock,vB.xz*.045+sd).b)*.55);c*=.72+.5*texture2D(tRock,vB.xz*.021+sd*2.).b;c=mix(c,tint*.7,1.-smoothstep(.45,.5,m));c*=1.-.5*bd(m,.5,1.1,.12);}
   else c=tint*(.7+.4*k.b); fN=(k.rg-.5)*.7; fR=.9;}
  c*=mix(1.,.10,burn); return c;}
 float fh,ww,x0,x1,y0,y1,gl=.0; vec3 frame=vec3(.06); vec4 k;
 if(st<.5){fh=3.6;ww=1.55;x0=.035;x1=.965;y0=.17;y1=.985;k=texture2D(tConcrete,uv*.1);c=tint*.62*(.8+.3*k.b);fR=.30;fM=.55;gl=1.;}
 else if(st<1.5){fh=3.4;ww=3.1;x0=.2;x1=.8;y0=.26;y1=.82;k=texture2D(tConcrete,uv*.14);c=tint*(.62+.5*k.b);fN=(k.rg-.5)*.7;float fl=fract(uv.y/fh);c*=1.-.3*bd(fl,-.1,.03,.01);}
 else if(st<2.5){fh=3.5;ww=2.7;x0=.24;x1=.76;y0=.24;y1=.80;k=texture2D(tBrick,uv*vec2(.26,.29));c=mix(tint*(.45+.85*k.b),vec3(.42,.40,.37),step(.9,k.b)*.6);fN=(k.rg-.5)*1.1;float f=fract(uv.y/fh);c=mix(c,vec3(.40,.375,.335),bd(f,.80,.87,.008)*bd(fract(uv.x/(W/max(1.,floor(W/ww+.5)))),.19,.81,.01));}
 else if(st<3.5){fh=2.9;ww=2.9;x0=.31;x1=.69;y0=.30;y1=.80;k=texture2D(tConcrete,uv*.3);float b=fract(uv.y/.19);c=tint*(.78+.3*k.b)*mix(1.,.68,smoothstep(.10,.0,b)*smoothstep(.1,.02,px));fN.y=(.5-b)*.35*smoothstep(.09,.02,px);frame=vec3(.72);}
 else if(st<4.5){fh=8.;ww=6.4;x0=.12;x1=.88;y0=.70;y1=.83;k=texture2D(tConcrete,uv*.1);float r=sin(uv.x*17.);c=tint*(.72+.35*k.b);fN.x=r*.33*smoothstep(.16,.03,px);fR=.5;fM=.35;}
 else if(st<5.5){float b=fract(uv.y/.16);c=tint*(.5+.5*smoothstep(.1,.5,b));fN.y=(b-.5)*.8*smoothstep(.08,.02,px);fR=.55;fM=.5;return c*mix(1.,.1,burn);}
 else if(st<6.5){float r=sin(uv.x*20.);k=texture2D(tConcrete,uv*.2+sd);c=tint*(.72+.4*k.b);c=mix(c,vec3(.16,.07,.03),smoothstep(.62,.8,k.a*.4+k.b*.6)*.7);fN.x=r*.5*smoothstep(.12,.02,px);fR=.55;fM=.25;return c*mix(1.,.1,burn);}
 else if(st<9.5){fh=3.2;ww=3.6;x0=.06;x1=.94;y0=.06;y1=.88;k=texture2D(tConcrete,uv*.12);c=tint*(.75+.35*k.b);}
 else if(st<10.5){float b=fract(uv.x/.3);k=texture2D(tConcrete,uv*vec2(.4,.06));c=tint*(.45+.8*k.b)*mix(.45,1.,smoothstep(0.,.08,b));fR=.95;float dr=step(abs(uv.x-W*.5),1.9)*step(uv.y,3.8)*step(sx?0.:1.,0.);c=mix(c,tint*.35,dr);return c*mix(1.,.08,burn);}
 else{k=texture2D(tConcrete,uv*.14);c=tint*(.65+.5*k.b);fN=(k.rg-.5)*(st<11.5?.8:.2);if(st>11.5){fR=.45;fM=.3;}return c*mix(1.,.12,burn);}
 c*=mix(.72,1.,smoothstep(-.5,3.5,uv.y)); c*=1.-.22*smoothstep(.45,.75,texture2D(tRock,vec2(uv.x*.05,uv.y*.013)+sd).b)*step(.5,st);
 float n=max(1.,floor(W/ww+.5)),cw=W/n; float fl=floor(uv.y/fh); vec2 f=vec2(fract(uv.x/cw),uv.y/fh-fl); vec2 cell=vec2(floor(uv.x/cw),fl); float id=h1(vec3(cell+.5,sd*91.+(sx?3.:7.)+step(.0,sx?vLN.x:vLN.z)*13.));
 vec2 pf=vec2(px/cw,px/fh)*1.3; bool shop=st>1.5&&st<2.5&&fl<.5; bool door=false;
 if(shop){x0=.06;x1=.94;y0=.12;y1=.74;frame=vec3(.03);}
 if(st>2.5&&st<3.5&&fl<.5&&cell.x==floor(n*.5)&&!sx){door=true;x0=.36;x1=.64;y0=.0;y1=.72;}
 if(st>3.5&&st<4.5&&uv.y<5.&&mod(cell.x,2.)<.5){float d=bd(f.x,.14,.86,pf.x)*step(uv.y,4.6);float s=fract(uv.y/.35);c=mix(c,vec3(.42,.41,.38)*(.75+.3*s),d);return c*mix(1.,.1,burn);}
 if(uv.y<0.||uv.y>vDim.y-.05)return c*mix(1.,.12,burn);
 // The line of sight, in the wall's own directions: along, up, inward. Windows sit back from the wall, so their sides show.
 vec3 r=normalize(vec3(dot(vLV,sx?vec3(0,0,1):vec3(1,0,0)),vLV.y,max(-dot(vLV,vLN),.05))); float dp=st<.5?.05:st<1.5?.24:st<2.5?(shop?.45:.20):st<3.5?.10:st<4.5?.12:1.1;
 float win=bd(f.x,x0,x1,pf.x)*bd(f.y,y0,y1,pf.y); vec2 mv=clamp(r.xy/r.z,-3.,3.)*dp*smoothstep(.30,.05,px/ww*1.6); vec2 g2=f+mv/vec2(cw,fh); float inn=bd(g2.x,x0,x1,pf.x)*bd(g2.y,y0,y1,pf.y);
 float mx=.055/cw,my=.055/fh; float gls=win*bd(g2.x,x0+mx,x1-mx,pf.x)*bd(g2.y,y0+my,y1-my,pf.y);
 if(st>.5&&st<3.5&&!shop&&!door){gls*=1.-(1.-smoothstep(.022/cw,.022/cw+pf.x*2.,abs(g2.x-.5)))*.9; gls*=1.-(1.-smoothstep(.018/fh,.018/fh+pf.y*2.,abs(g2.y-(y0+y1)*.5)))*.9;}
 if(st>8.5)gls*=1.-(1.-smoothstep(.026/cw,.026/cw+pf.x*2.,abs(fract(g2.x*3.)-.5)*.333))*.8;
 // Rain streaks and grime under each sill
 {float un=bd(f.x,x0-.02,x1+.02,.03)*smoothstep(y0,y0-.02,f.y)*smoothstep(y0-.42,y0,f.y);float sk=texture2D(tRock,vec2(uv.x*.9,uv.y*.035)+sd).b;c*=1.-un*sk*.42*step(.5,st);c*=1.-.30*smoothstep(.52,.80,texture2D(tRock,vec2(uv.x*.21,uv.y*.022)+sd*3.).b)*step(.5,st);}
 vec3 wall=c; c=mix(c,mix(wall*(st>8.5?.34:.52)*(g2.y>y1?.55:1.),frame,inn),win); fN*=1.-win;
 float rec=st<.5?0.:smoothstep(y1-.16,y1-.02,g2.y)*.55+.18; float lintel=smoothstep(y1,y1-.10,f.y); f=clamp(g2,vec2(x0,y0),vec2(x1,y1));
 if(door){c=mix(c,mix(vec3(.17,.04,.03),vec3(.035,.07,.10),fract(sd*37.))*(.8+.4*step(.5,fract(f.y*4.))),win);return c*mix(1.,.1,burn);}
 float broke=step(id,dmg*1.25-.1); float lf;
 float far=smoothstep(.10,.42,px/ww*1.6); vec3 rm=room(vec3(f.x*cw,f.y*fh,0.),r,vec3(cw,fh,st>8.5?3.8:4.8),id,lf); rm=mix(rm,vec3(.20,.19,.18),far*.8);
 float cu=step(.45,fract(id*53.)); float drop=mix(y1,y0,pow(fract(id*23.),1.6)*.95); vec3 cl=mix(vec3(.52,.49,.43),vec3(.40,.43,.46),fract(id*7.)); bool bl=fract(id*91.)>.5; rm=mix(rm,cl*(bl?.72+.28*sin(f.y*fh*78.)*smoothstep(.03,.008,px):.7+.3*sin(f.x*cw*28.)),cu*smoothstep(drop-.01,drop+.01,f.y)*(shop?0.:1.));
 float on=step(h1(vec3(cell.yx,sd*7.+4.)),shop?.70:st<.5?.40:.34)*step(h1(vec3(sd*511.,2.,3.)),uPower)*(1.-broke)*step(dmg,.55)*uNight; float dim=.35+.65*fract(id*71.); vec3 warm=mix(mix(vec3(1.,.56,.24),vec3(1.,.70,.40),fract(id*5.)),vec3(.74,.88,1.),step(.62,fract(id*11.))*(st<1.5?1.:.25));
 vec3 g=rm*mix(.17,.12,gl)*(1.-rec); g=mix(g,vec3(.010),broke*.85); c=mix(c,g,gls); fR=mix(fR,mix(.06,.9,broke),gls); fM=mix(fM,0.,gls); gGl=gls*(1.-broke); gTi=mix(vec3(1.),tint*1.7+.12,gl); gF0=mix(.055,.20,gl);
 fE+=rm*warm*on*lf*dim*gls*(shop?1.9:1.35)*mix(1.,.6,far); fN+=(vec2(h1(vec3(cell,sd)),h1(vec3(cell,sd+4.)))-.5)*mix(.012,.030,gl)*gGl;
 if(shop){float an2=bd(uv.y/fh,.79,.95,pf.y);float sid=floor(cell.x*.5)+sd*13.;vec3 sg=mix(vec3(.035,.04,.045),vec3(.16,.035,.028),step(.62,fract(sid*.37)));sg=mix(sg,vec3(.04,.075,.06),step(.8,fract(sid*.71)));vec2 lt=vec2(uv.x*2.6,(uv.y/fh-.79)/.16);float ch=step(.32,h1(vec3(floor(lt.x),floor(sid),2.)))*step(.16,fract(lt.x))*step(fract(lt.x),.84)*bd(lt.y,.30,.70,.06);ch*=step(.25,fract(lt.x*.5+h1(vec3(floor(lt.x),1.,1.))))*step(.12,abs(fract(uv.x/(2.*cw))-.5)*-1.+.5);c=mix(c,sg*(.7+.5*k.b),an2);c=mix(c,vec3(.62,.60,.55),an2*ch*.8);fE+=mix(vec3(1.,.72,.42),vec3(.8,.9,1.),step(.5,fract(sid*.53)))*an2*ch*uNight*step(h1(vec3(sd*511.,2.,3.)),uPower)*1.5*(1.-step(.5,dmg))*step(.4,fract(sid*.91));}
 // Rooms on fire glow from inside
 if(burn>.02&&burn<.97){float fl2=texture2D(tRock,vec2(uv.x*.13+uTime*.07,uv.y*.09-uTime*.46)).a;float hot=smoothstep(.02,.22,burn)*(1.-smoothstep(.62,.97,burn))*step(h1(vec3(cell,sd+9.)),burn*2.6+.12);fE+=(vec3(1.9,.42,.045)+vec3(2.6,1.35,.35)*smoothstep(.50,.80,fl2))*smoothstep(.30,.75,fl2+.12)*hot*win*2.1;gGl*=1.-hot;c=mix(c,vec3(.015),win*hot);c*=1.-.8*hot*smoothstep(y1-.05,y1+.3,uv.y/fh-fl)*(1.-win);}
 // Red beacons are added by the sky; here damage bites in
 float rk=texture2D(tRock,uv*.09+sd).a; float rl=texture2D(tRock,uv*.021+sd*3.).b; float bite=smoothstep(.74-dmg*.30,.79-dmg*.30,rl*.62+rk*.38)*step(.05,dmg); float cr=(1.-smoothstep(.04+.09*dmg,.10+.13*dmg,rk))*step(.08,dmg); c=mix(c,(st>2.5&&st<3.5?vec3(.27,.20,.13):vec3(.20,.185,.17))*(.45+.8*rk),bite*(1.-gls*.6)); c=mix(c,vec3(.030,.028,.026),cr*.85*(1.-gls*.5)); fE*=1.-bite; fM*=1.-bite; fR=mix(fR,.95,bite);
 float so=burn*(.6+.6*rk); c=mix(c,vec3(.012,.011,.010),clamp(so,0.,.95)); fE*=1.-min(1.,burn*1.6);
 return c;}`;

export function facadeMaterial(tex, U) {
  const uni = { tConcrete: { value: tex.concrete }, tBrick: { value: tex.brick }, tShingle: { value: tex.shingle }, tRock: { value: tex.rock }, uNight: U.uNight, uPower: U.uPower, uSnow: U.uSnow, uWet: U.uWet, uTime: U.uTime, uQuake: U.uQuake, uAshG: U.uAshG, tSky: U.tSky, uAmb: U.uAmb, uSunCol: U.uSunCol, uSunDir: U.uSunDir };
  // Standing buildings sway: the higher the floor, the further it moves.
  const place = `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
 { vec3 bp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float qd=length(bp.xz-uQuake.xy); float A=uQuake.w*smoothstep(uQuake.z,uQuake.z-60.,qd); if(A>.001&&aInfo.x<9.6&&aOrg.y>-90.){float hh=max(vB.y,0.);float ph=aInfo.y*40.;float s=sin(uTime*(3.1+aInfo.y*2.4)+ph)*pow(hh,1.15)*.0042;mvPosition.x+=s*A*cos(ph);mvPosition.z+=s*A*sin(ph);mvPosition.y+=sin(qd*.11-uTime*9.)*A*.3;} }
 mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`;
  const vary = `#include <begin_vertex>
 vB=aOrg+(position+.5)*aSize; vDim=aDim; vLN=normal; vInf=aInfo; mat3 iM=mat3(instanceMatrix); vec3 v0=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition; vLV=vec3(dot(iM[0],v0)/length(iM[0]),dot(iM[1],v0)/length(iM[1]),dot(iM[2],v0)/length(iM[2]));
 vec3 lt=abs(normal.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.); vec3 lu=abs(normal.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.); vTv=mat3(viewMatrix)*(iM*lt/length(iM*lt)); vUv3=mat3(viewMatrix)*(iM*lu/length(iM*lu));`;
  const mat = new THREE.MeshStandardMaterial({ roughness: .8 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', vary).replace('#include <project_vertex>', place);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FP)
      .replace('#include <color_fragment>', `diffuseColor.rgb=facade(vColor.rgb);
 {float up=vLN.y*step(.5,vInf.x+1.);float sn=smoothstep(.15,.7,up)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.64,.70),clamp(sn*1.4,0.,1.));fR=mix(fR,.7,sn);fE*=1.-sn;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.145,.14),smoothstep(.2,.8,up)*uAshG);
 fR=mix(fR,fR*.45,uWet*.8*step(.5,up+.55));diffuseColor.rgb*=1.-.25*uWet*step(.3,fR);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(fR,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fM;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(vTv*fN.x+vUv3*fN.y));').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=fE;
 if(gGl>.01){vec3 wn=inverseTransformDirection(normal,viewMatrix),wv=inverseTransformDirection(-normalize(vViewPosition),viewMatrix),rr=reflect(wv,wn);float az=atan(rr.z,rr.x)*7.;float hg=.05+.26*h1(vec3(floor(az*1.7),3.,floor(vInf.y*9.)))*h1(vec3(floor(az*.6),5.,1.));float city=1.-smoothstep(hg-.006,hg+.006,rr.y);
 vec3 sk=skyTex(vec3(rr.x,abs(rr.y)+.012,rr.z)); vec3 cc=(uAmb*.42+uSunCol*.045)*(.55+.6*h1(vec3(floor(az*1.7),floor(rr.y*70.),2.)))*mix(1.,.6,smoothstep(0.,-.25,rr.y)); float f5=gF0+(1.-gF0)*pow(1.-max(dot(-wv,wn),0.),5.);
 totalEmissiveRadiance+=mix(sk,cc,city)*gTi*f5*gGl; totalEmissiveRadiance+=uSunCol*gTi*pow(max(dot(rr,uSunDir),0.),1400.)*7.*gGl*(1.-city);}`);
  };
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dep.onBeforeCompile = s => {
    s.uniforms.uQuake = U.uQuake; s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=aOrg+(position+.5)*aSize;').replace('#include <project_vertex>', place);
  };
  return { mat, dep };
}
