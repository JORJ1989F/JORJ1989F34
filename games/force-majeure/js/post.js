// Force Majeure - the picture: HDR scene, funnels and ash columns, reflections, haze, sun shafts, bloom, film tone.
// Renders at any size up to and beyond 3840 x 2160.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { SKY_GLSL, CLOUD_GLSL } from './sky.js';

const VSQ = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tDepth;uniform mat4 uIP,uIV,uPM,uVM;vec3 vpos(vec2 q){float z=texture2D(tDepth,q).r;vec4 p=uIP*vec4(q*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}`;

export class Post {
  constructor(renderer, tex, U) {
    this.r = renderer; this.U = U; const H = THREE.HalfFloatType; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const rt = (t = H, f = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(4, 4, { type: t, format: f, depthBuffer: false }), B8 = THREE.UnsignedByteType;
    this.vol = rt(); this.ssr = rt(); this.ray = rt(); this.ao = rt(B8); this.ao2 = rt(B8); this.bl = Array.from({ length: 6 }, () => rt()); this.bu = Array.from({ length: 5 }, () => rt());
    this.eye = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: H, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.ei = 0; this.fresh = 3;
    const m = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VSQ, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    const V2 = () => ({ value: new THREE.Vector2() }), T = (v = null) => ({ value: v }), M4 = () => ({ value: new THREE.Matrix4() }); this.shared = { tDepth: { value: this.main.depthTexture }, uIP: M4(), uIV: M4(), uPM: M4(), uVM: M4(), uCam: { value: new THREE.Vector3() }, uTime: U.uTime };
    const S = this.shared, light = { uSunDir: U.uSunDir, uSunCol: U.uSunCol, uAmb: U.uAmb, uFogCol: U.uFogCol, uFogD: U.uFogD };
    this.mAO = m(`varying vec2 u;${DEPTH}uniform vec2 px;uniform float uAsp,uFoc;
void main(){float z=texture2D(tDepth,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}vec3 p=vpos(u);vec3 a=vpos(u+vec2(px.x,0.))-p,b=p-vpos(u-vec2(px.x,0.)),c=vpos(u+vec2(0.,px.y))-p,d=p-vpos(u-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dx,dy));
 float R=clamp(-p.z*.035,1.4,12.);float rs=min(R*uFoc/-p.z*.5,.14);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float o=0.;
 for(int i=0;i<14;i++){float f=(float(i)+j)/14.;float t=(float(i)+j)*2.39996;vec2 q=u+vec2(cos(t)/uAsp,sin(t))*rs*f;vec3 v=vpos(q)-p;float l=length(v);o+=max(0.,dot(v,n)/(l+.001)-.07)*(1.-smoothstep(R*.5,R*1.6,l));}
 o=1.-o/14.*2.5;gl_FragColor=vec4(clamp(mix(o,1.,smoothstep(700.,1800.,-p.z)),0.,1.),0.,0.,1.);}`, { ...S, px: V2(), uAsp: T(1), uFoc: T(1) });
    this.mBlur = m(`varying vec2 u;uniform sampler2D tA;${DEPTH}uniform vec2 px;void main(){float z=vpos(u).z,s=0.,w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 q=u+(vec2(x,y)+.5)*px;float k=exp(-abs(vpos(q).z-z)/(abs(z)*.02+.05));s+=texture2D(tA,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`, { ...S, tA: T(), px: V2() });
    // Mirror reflections on water and wet streets. The scene marks how shiny a surface is in its alpha: 1 is dull, 0 is water.
    // Writes the difference between what is really there and the open sky the surface already reflects.
    this.mSSR = m(`varying vec2 u;uniform sampler2D tA,tRip;${DEPTH}uniform vec3 uCam;uniform float uTime,uRain;${SKY_GLSL}
void main(){gl_FragColor=vec4(0.);float z=texture2D(tDepth,u).r;if(z>.99999)return;float k=1.-texture2D(tA,u).a;if(k<.03)return;vec3 p=vpos(u);vec3 w=(uIV*vec4(p,1.)).xyz;vec3 v=normalize(w-uCam);
 vec2 e=(texture2D(tRip,w.xz*.045+uTime*.012).rg-.5)+(texture2D(tRip,w.xz*.19-uTime*.03).rg-.5)*.6;float rough=k>.93?.16:.035+.05*uRain;rough*=1./(1.+length(p)*.004);vec3 n=normalize(vec3(e.x*rough,1.,e.y*rough));vec3 r=reflect(v,n);if(r.y<.004)r.y=.004;r=normalize(r);
 vec3 rv=(uVM*vec4(r,0.)).xyz;float t=.35+length(p)*.004,pt=0.;bool hit=false;vec2 q;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));t*=.7+.6*j;
 for(int i=0;i<34;i++){vec3 s=p+rv*t;if(s.z>-.05)break;vec4 c=uPM*vec4(s,1.);q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float d=vpos(q).z;if(d>s.z&&d-s.z<max(t*.16,1.1)){hit=true;break;}pt=t;t*=1.24;if(t>900.)break;}
 if(!hit)return;float a=pt,b=t;for(int i=0;i<5;i++){float h=(a+b)*.5;vec3 s=p+rv*h;vec4 c=uPM*vec4(s,1.);q=c.xy/c.w*.5+.5;if(vpos(q).z>s.z)b=h;else a=h;}
 vec4 hc=texture2D(tA,q);if(texture2D(tDepth,q).r>.99999||hc.a<.12)return;float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.);f=min(f*(k>.93?1.:1.25),.92);vec2 ed=smoothstep(0.,.10,q)*smoothstep(1.,.90,q);float fd=ed.x*ed.y*smoothstep(900.,400.,t);
 vec3 h=min(hc.rgb,vec3(14.));vec3 df=h-skyTex(r);gl_FragColor=vec4(max(df,-skyTex(r)*.8)*f*k*fd,1.);}`, { ...S, tA: T(this.main.texture), tRip: T(tex.ripple), tSky: U.tSky, uRain: U.uRain });
    // Up to six funnels, two rising columns and one blast cloud share a single ray march.
    this.vu = { ...S, ...light, tN3: T(tex.noise3), uT: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uTP: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uTC: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uP: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uPP: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uPC: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uFlashV: T(0), uSteps: T(40), uW: { value: new THREE.Vector4() }, uWC: { value: new THREE.Vector4() }, uWG: { value: new THREE.Vector3() } };
    this.mVol = m(/* glsl */`
precision highp sampler3D; varying vec2 u; ${DEPTH} uniform vec3 uCam,uSunDir,uSunCol,uAmb,uFogCol; uniform float uTime,uFogD,uFlashV,uSteps; uniform sampler3D tN3; uniform vec4 uT[6],uTP[6],uTC[6],uP[2],uPP[2],uPC[2],uW,uWC;uniform vec3 uWG;
// uT: x,z,radius,strength  uTP: ground y,height,lean,spin  uTC: colour, glow   uP: x,y,z,strength  uPP: age,height,width,cap  uPC: colour, glow
float fb(vec3 p){vec4 a=texture(tN3,p),b=texture(tN3,p*2.7+.31);return a.r*.60+b.r*.27+texture(tN3,p*6.3).g*.13;}
vec2 cyl(vec3 o,vec3 d,vec3 c,float r,float h){vec2 q=o.xz-c.xz;float a=dot(d.xz,d.xz),b=dot(q,d.xz),e=dot(q,q)-r*r,s=b*b-a*e;if(s<0.)return vec2(1.,-1.);s=sqrt(s);vec2 t=vec2(-b-s,-b+s)/max(a,1e-6);vec2 y=(vec2(c.y-8.,c.y+h)-o.y)/d.y;if(y.x>y.y)y=y.yx;return vec2(max(max(t.x,y.x),0.),min(t.y,y.y));}
void main(){
 float z=texture2D(tDepth,u).r;vec4 v4=uIP*vec4(u*2.-1.,z*2.-1.,1.);vec3 vp=v4.xyz/v4.w;vec3 wp=(uIV*vec4(vp,1.)).xyz;vec3 d=wp-uCam;float mx=length(d);d/=mx;if(z>.99999)mx=9000.;if(abs(d.y)<1e-4)d.y=1e-4;
 vec3 L=vec3(0.);float T=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(uTime*60.,64.)*5.588,vec2(.06711056,.00583715))));vec3 sunA=uSunCol,am=uAmb+uFlashV*vec3(.10,.11,.15);
 for(int i=0;i<6;i++){if(uT[i].w<=.004)continue;float R=uT[i].z,H=uTP[i].y,gy=uTP[i].x;float w=H>250.?max(R*8.,H*.95):max(R*5.,H*.3);vec2 b=cyl(uCam,d,vec3(uT[i].x,gy,uT[i].y),w,H*1.18);b.y=min(b.y,mx);if(b.y<=b.x)continue;
  float N=uSteps*1.8,mn=max(R*.25,1.2),st=mn,tt=b.x+j*mn;float den=1.9/max(R,3.)+.012;for(float k=0.;k<120.;k++){if(k>=N||T<.02||tt>b.y)break;vec3 p=uCam+d*tt;float h=(p.y-gy)/H;st=mn;if(h<-.02||h>1.18){tt+=max(mn,8.);continue;}
   float hh=clamp(h,0.,1.);vec2 c=uT[i].xy+vec2(sin(h*3.6+uTime*.55+float(i)),cos(h*2.9+uTime*.43+float(i)*2.))*(R*.9+H*.035)*hh*(.35+uTP[i].z);vec2 q=p.xz-c;float r=length(q);float RR=R*(.58+hh*.55)+H*.34*pow(hh,3.6);
   bool deck=h>.82;float gap=r-max(RR*1.75,max(h<.24?R*4.6+14.:0.,deck?w:0.));if(gap>0.){tt+=max(gap*.8,mn);continue;}st=deck?max(mn,w*.035):r>RR*1.75?mn*1.4:mn;tt+=st;float an=uTime*uTP[i].w/(1.+R*.02);float ca=cos(an),sa=sin(an);vec2 rq=mat2(ca,-sa,sa,ca)*q;float sw=atan(rq.y,rq.x);vec3 np=vec3(rq*(.55/max(R,8.))*.55,(p.y*.0042+sw*.159-uTime*.14));float n=clamp((fb(np)-.5)*1.6+.5,0.,1.);n=mix(n,texture(tN3,vec3(np.xz*2.6,np.y*1.4+sw*.32)).g,.30);
   float a=smoothstep(RR*1.10,RR*.58,r+(n-.52)*RR*.95)*uT[i].w;a*=mix(1.,.6,smoothstep(RR*.55,0.,r))*(.22+1.5*n);
   float dn=fb(vec3(q*.0052/(1.+R*.012),p.y*.006-uTime*.10+sw*.159));float sk=smoothstep(.24,.0,h)*smoothstep(R*4.4+14.,R*.6,r+(dn-.5)*R*5.)*uT[i].w*clamp((dn-.28)*2.4,0.,1.5);
   // The rotating cloud base the funnel hangs from
   float cb=0.;if(deck){float la=sw+log(max(r,4.))*1.5;float cn=fb(vec3(cos(la)*r*.0016,p.y*.0048,sin(la)*r*.0016)+vec3(0.,uTime*.01,0.));cb=smoothstep(.82+.10*(1.-cn)-.05*exp(-r/(RR*2.)),1.02,h)*smoothstep(1.18,1.04,h)*smoothstep(w,w*.35,r)*clamp((cn-.22)*2.2,0.,1.)*uT[i].w;n=mix(n,cn,cb);}
   float e=(a+sk*.7)*den+cb*.030;if(e<.0003)continue;vec2 nd=q/max(r,.01);float li=.34+.66*clamp(dot(nd,normalize(uSunDir.xz+.001))*.7+.38,0.,1.);{float hb=texture(tN3,vec3(sw*.3183+p.y*.0034-uTime*.30,p.y*.0021-uTime*.02,float(i)*.31+r/RR*.12)).r;li*=mix(.40+1.25*smoothstep(.30,.72,hb),.45+1.1*dn,clamp(sk*1.5+cb,0.,1.));}
   vec3 col=uTC[i].rgb*mix(vec3(1.),vec3(1.10,.94,.76),clamp(sk*2.,0.,1.)*step(uTC[i].w,.01));if(cb>.02)col=mix(col,vec3(.42,.44,.46),clamp(cb*2.,0.,1.));vec3 s=col*(sunA*li*.40+am*(.50+.75*h)*(.55+.9*n))+uTC[i].rgb*uTC[i].w*(1.2-h)*(n*n*n*2.6);float x=1.-exp(-e*st);float fg=1.-exp(-uFogD*.55*length(p-uCam));L+=T*x*mix(s,uFogCol,fg);T*=1.-x;}}
 for(int i=0;i<2;i++){if(uP[i].w<=.004)continue;float H=uPP[i].y,W=uPP[i].z,cap=uPP[i].w;vec3 o=uP[i].xyz;float Rm=max(W*2.6+H*.26,cap*1.35);vec2 b=cyl(uCam,d,o,Rm,H+cap*.75);b.y=min(b.y,mx);if(b.y<=b.x)continue;float N=uSteps*1.35,st=(b.y-b.x)/N;
  for(float k=0.;k<90.;k++){if(k>=N||T<.02)break;vec3 p=uCam+d*(b.x+(k+j)*st);vec3 q=p-o;float h=q.y/max(H,1.);if(h<-.05)continue;float r=length(q.xz);float R=W*(.8+.35*h)+H*.13*h;
   vec3 np=vec3(q.x,q.y-uTime*26.,q.z)*(.0052/(1.+R*.004));float n=fb(np);vec4 f2=texture(tN3,np*2.6+3.);float n2=f2.r*.6+f2.g*.4;float col=smoothstep(1.02,.94,h)*smoothstep(R*1.35,R*.55,r+(n-.55)*R*2.1);
   vec3 cq=vec3(q.x,(q.y-H)*1.9,q.z);float cr=length(vec2(length(cq.xz)-cap*.48,cq.y));float cp=cap>1.?smoothstep(cap*.62,cap*.30,min(cr,length(cq)*.95)+(n-.55)*cap*.85):0.;float a=max(col,cp)*uP[i].w;a=clamp((a-(1.-n2)*.34)*1.6,0.,1.);if(a<.01)continue;
   float n3=fb(np+uSunDir*.055);float li=clamp(.40+(n-n3)*6.5+.28*dot(normalize(q+vec3(0.,.01,0.)),uSunDir),.04,1.3);float e=a*(.05+1.6/max(R,24.))*2.6;float gl=max(uPC[i].w,0.)*exp(-max(q.y,0.)*.021)*smoothstep(.45,.9,n2+.12);
   vec3 s=uPC[i].rgb*(sunA*li*.42+am*(.35+.85*n))*(.28+1.2*n2)+vec3(5.,1.05,.12)*gl+vec3(.7,.8,1.2)*uFlashV*smoothstep(.6,.85,n2)*.9;float x=1.-exp(-e*st);float fg=1.-exp(-uFogD*.55*length(p-uCam));L+=T*x*mix(s,uFogCol,fg*.85);T*=1.-x;}}
 // A wall of dust rolling in, thousands of feet high   uW: heading x,z, front position, strength   uWC: colour, height
 if(uW.w>.004){float s0=dot(uCam.xz,uW.xy)-uW.z,ds=dot(d.xz,uW.xy);float k0=uW.w*max(smoothstep(-330.,-40.,s0),1.-smoothstep(-860.,-640.,s0));if(abs(ds)<1e-4)ds=1e-4;vec2 a=(vec2(-620.,150.)-s0)/ds;if(a.x>a.y)a=a.yx;vec2 y=(vec2(-4.,uWC.w*1.35)-uCam.y)/d.y;if(y.x>y.y)y=y.yx;vec2 b=vec2(max(max(a.x,y.x),0.),min(min(a.y,y.y),min(mx,4200.)));
  if(k0>.004&&b.y>b.x){float N=min(uSteps*1.1,44.),st=min((b.y-b.x)/N,26.);for(float k=0.;k<44.;k++){if(k>=N||T<.02)break;float tt=b.x+(k+j)*st*(1.+k*.05);if(tt>b.y)break;vec3 p=uCam+d*tt;float s=dot(p.xz,uW.xy)-uW.z,l=dot(p.xz,vec2(-uW.y,uW.x)),h=p.y/uWC.w;
    vec3 np=vec3(l,p.y*1.25-uTime*9.,s*.9+uTime*7.)*.00115;float n=fb(np),n2=texture(tN3,np*3.4+.4).r*.6+texture(tN3,np*8.1).g*.4;float bulge=95.*sin(clamp(h,0.,1.)*2.6);float sd=s-bulge+(n-.5)*330.+(n2-.5)*95.;float e=smoothstep(26.,-46.,sd)*smoothstep(1.28,.78,h+(n-.5)*.9);if(e<.01)continue;
    float n3=fb(np+vec3(dot(uSunDir.xz,vec2(-uW.y,uW.x)),uSunDir.y,dot(uSunDir.xz,uW.xy))*.05);float li=clamp(.46+(n-n3)*7.5+(n2-.5)*.7,.06,1.35);vec3 c=uWC.rgb*(sunA*li*.44+am*(.45+.5*n2+.35*h));c+=uWG*(pow(smoothstep(.34,.82,n2*.62+n*.42),2.)*2.6+.22)*(1.35-clamp(h,0.,1.));float x=1.-exp(-e*st*.045*k0);float fg=1.-exp(-uFogD*.30*tt);L+=T*x*mix(c,uFogCol,fg*.8);T*=1.-x;}}}
 gl_FragColor=vec4(L,1.-T);}`, this.vu);
    // Shafts of light: how much open sky lies between each pixel and the sun
    this.mRay = m(`varying vec2 u;uniform sampler2D tDepth,tA;uniform vec3 uS;uniform float uAsp;void main(){vec2 d=(uS.xy-u)/22.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 q=u+d*j;vec3 s=vec3(0.);float w=1.;for(int i=0;i<22;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(tDepth,q).r>.99999)s+=min(texture2D(tA,q).rgb,vec3(3.))*w;q+=d;w*=.955;}float r=length((u-uS.xy)*vec2(uAsp,1.));gl_FragColor=vec4(s/22.*uS.z*exp(-r*1.5),1.);}`, { tDepth: S.tDepth, tA: T(this.main.texture), uS: { value: new THREE.Vector3() }, uAsp: T(1) });
    this.mEye = m(`varying vec2 u;uniform sampler2D tA,tP;uniform float k;void main(){float s=0.,w=0.;for(int y=0;y<9;y++)for(int x=0;x<13;x++){vec2 q=(vec2(x,y)+.5)/vec2(13.,9.);vec3 c=min(texture2D(tA,q).rgb,vec3(6.));float g=1.6-length(q-.5);s+=log2(max(dot(c,vec3(.27,.67,.06)),.004))*g;w+=g;}float a=exp2(s/w);float p=texture2D(tP,vec2(.5)).r;gl_FragColor=vec4(mix(p,a,k),0.,0.,1.);}`, { tA: T(this.main.texture), tP: T(), k: T(1) });
    this.mDown = m(`varying vec2 u;uniform sampler2D tA;uniform vec2 px;uniform float k;vec3 g(vec2 o){vec3 c=texture2D(tA,u+o*px).rgb;return min(max(c,0.),vec3(40.));}void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*3.,l);}gl_FragColor=vec4(c,1.);}`, { tA: T(), px: V2(), k: T(0) });
    this.mUp = m(`varying vec2 u;uniform sampler2D tA,tB;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(tB,u+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(tA,u).rgb+c/16.*.85,1.);}`, { tA: T(), tB: T(), px: V2() });
    this.mFin = m(/* glsl */`precision highp sampler3D;varying vec2 u;uniform sampler2D tA,tV,tO,tB,tR,tY,tE;uniform vec4 uOn;uniform float uTime,uAsp,uExp,uRainL,uHurt,uFade,uWhite,uRainV,uSnowV,uSlant,uDarkS,uHz,uFogD,uCSh,uCrisp,uNt;uniform vec2 uRes,uVp;uniform vec4 uShockP;uniform vec3 uCam,uSunDir,uSunCol,uAmb,uFogCol;uniform sampler3D tN3;
${DEPTH}${SKY_GLSL}${CLOUD_GLSL}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// AgX film curve (after Troy Sobotka): bright colours roll off to white the way film does
vec3 film(vec3 v){const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 v=clamp((log2(max(a*v,1e-9))+12.47393)/16.5,0.,1.);vec3 x=v*v,y=x*x;v=15.5*y*x-40.14*y*v+31.96*y-6.868*x*v+.4298*x+.1191*v-.00232;v=pow(max(v,0.),vec3(1.46));float l=dot(v,vec3(.2126,.7152,.0722));return clamp(b*(l+1.32*(v-l)),0.,1.);}
void main(){vec2 q=u;float fogT=1.;
 if(uShockP.w>0.){vec2 e=(q-uShockP.xy)*vec2(uAsp,1.);float r=length(e);float w=smoothstep(.09,0.,abs(r-uShockP.z));q-=normalize(e+1e-4)/vec2(uAsp,1.)*w*uShockP.w*.035;}
 float lens=0.;if(uRainL>.05){for(int l=0;l<3;l++){float s=l==0?7.:l==1?15.:31.;vec2 g=u*vec2(uAsp,1.)*s;float cx=floor(g.x);g.y+=uTime*(.18+h2(vec2(cx,3.))*.55)*(l==0?1.:l==1?.22:.0);vec2 i=floor(g),f=fract(g)-.5;float r=h2(i+float(l)*31.);if(r<uRainL*.42){vec2 c=vec2(h2(i+1.)-.5,h2(i+2.)-.5)*.55;vec2 e=f-c;e.y*=l==0?.62:.85;float m=smoothstep(.15,.03,length(e));q-=e*m*(l==2?.012:.05);lens+=m*.12;}}}
 vec3 c=max(texture2D(tA,q).rgb,0.);float z=texture2D(tDepth,q).r;bool sky=z>.99999;vec3 vp=vpos(q);vec3 wp=(uIV*vec4(vp,1.)).xyz;vec3 d=wp-uCam;float D=length(d);d/=D;
 if(uOn.x>.5){float o=texture2D(tO,q).r;c*=mix(1.,o,.86);} if(uOn.w>.5){vec2 h=1.6/uRes;vec3 r=(texture2D(tR,q+vec2(h.x,h.y)).rgb+texture2D(tR,q+vec2(-h.x,h.y)).rgb+texture2D(tR,q+vec2(h.x,-h.y)).rgb+texture2D(tR,q-h).rgb)*.25;c=max(c+r,c*.12);}
 if(!sky){if(uCSh>.01){vec3 s=vec3(wp.x,0.,wp.z)+uSunDir*((1150.-wp.y)/max(uSunDir.y,.14));c*=1.-uCSh*smoothstep(.02,.42,cloudD(s,0.))*exp(-D*.00022);}
  // Haze that lies thicker near the ground, takes the sky's colour and glows toward the sun
  float rho=uFogD*.44,Hs=mix(170.,900.,clamp((uFogD-.0005)*900.,0.,1.)),y0=max(uCam.y,0.),dy=wp.y-uCam.y;float k=abs(dy)<.5?1.:(1.-exp(-dy/Hs))/(dy/Hs);float od=rho*D*exp(-y0/Hs)*clamp(k,0.,60.)*1.15+rho*D*.22+smoothstep(5200.,9400.,D)*3.5;
  if(uFogD>.0009){float n=texture(tN3,vec3(wp.xz*.0011+vec2(uTime*.006,0.),uTime*.004)).r;od*=.72+.56*n;}
  vec3 hs=skyTex(vec3(d.x,.022,d.z));float s=max(dot(d,uSunDir),0.);vec3 fc=mix(hs,uFogCol,clamp((uFogD-.0008)*500.,0.,.8))+uSunCol*(pow(s,10.)*.05+pow(s,60.)*.16)*(1.-uDarkS);c=mix(c,fc,1.-exp(-od));fogT=exp(-od*1.4);}
 if(sky&&d.y<.006)c=max(skyTex(normalize(vec3(d.x,.014,d.z))),0.);
 if(uOn.y>.5){vec2 h=uVp;vec4 v=texture2D(tV,q)*.28+(texture2D(tV,q+h)+texture2D(tV,q-h)+texture2D(tV,q+vec2(h.x,-h.y))+texture2D(tV,q+vec2(-h.x,h.y)))*.18;c=c*(1.-v.a)+max(v.rgb,0.);fogT*=1.-v.a;}
 // Rain in the distance: sheets that thicken with depth
 vec3 wl=uAmb*mix(1.10,.82,uDarkS)+uSunCol*.05;
 if(uRainV>.02){float far=smoothstep(12.,420.,sky?900.:D);vec2 g=vec2(u.x*uAsp+u.y*uSlant,u.y);float a=0.;for(int i=0;i<3;i++){float f=float(i),s=1.+f*1.1;vec2 m=vec2(g.x*(34.*s)+f*7.,g.y*(1.7*s)+uTime*(5.2-f*1.1));float n=texture(tN3,vec3(m*vec2(.31,.13),f*.31)).g;a+=smoothstep(.62,.95,n)*(.55-f*.12)*smoothstep(f*.24,f*.24+.3,far+.12);}
  float sh=texture(tN3,vec3(d.xz*.9+uTime*.01,uTime*.013)).r;c=mix(c,wl,clamp(a*.20*uRainV+far*uRainV*(.05+.34*smoothstep(.40,.76,sh)),0.,.66));}
 // Snow close to the lens: flakes smear along the way they are blown
 if(uSnowV>.02){vec2 w=vec2(uSlant*1.9,-1.);float sp=length(w);w/=sp;float a=0.;for(int i=0;i<6;i++){float f=float(i),s=8.+f*12.;vec2 e0=vec2(u.x*uAsp,u.y);vec2 g=vec2(dot(e0,vec2(w.y,-w.x)),dot(e0,w))*s;g.x+=sin(uTime*(.6+f*.1)+f*2.+g.y*.35)*.35/sp;g.y-=uTime*(1.1+s*.05)*sp;g.y+=h2(vec2(floor(g.x),f))*7.;float lg=1./(1.+(sp-1.)*1.5);vec2 g2=vec2(g.x,g.y*lg);vec2 i2=floor(g2),e=fract(g2)-.5;float r=h2(i2+f*17.);if(r<uSnowV*.80){vec2 o=(vec2(h2(i2+3.),h2(i2+5.))-.5)*.62;vec2 k=e-o;float l=length(k*vec2(1.,.92));float R0=mix(.045,.095,r*r);a+=smoothstep(R0,R0*.15,l)*(sky||D>f*16.?1.:0.)*(.70-f*.07)*(.45+.55*h2(i2+9.));}}
  float sh=texture(tN3,vec3(d.xz*.8-uTime*vec2(.05,.02)*sp,d.y*1.6+uTime*.07)).r;float far=smoothstep(10.,300.,sky?700.:D);c=mix(c,uAmb*1.55+uSunCol*.10,clamp(far*uSnowV*(.12+.42*smoothstep(.36,.72,sh)),0.,.72));fogT*=1.-far*uSnowV*.8;c=mix(c,uAmb*1.9+uSunCol*.22,clamp(a*.72,0.,.9));}
 if(uHz>.02){float n=texture(tN3,vec3(wp.xz*.006-vec2(uTime*.32,0.),uTime*.05)).r;float g=sky?0.:exp(-max(wp.y-2.,0.)*.09)*smoothstep(4.,60.,D);c=mix(c,mix(uFogCol,uAmb*1.9,.4),clamp(g*uHz*smoothstep(.40,.72,n),0.,.75));}
 if(uOn.z>.5){c+=texture2D(tY,q).rgb;c+=texture2D(tB,q).rgb*.075;}
 float ev=texture2D(tE,vec2(.5)).r;float ad=pow(.215/clamp(ev,.010,2.4),.64);c*=uExp*clamp(ad,.42,mix(3.1,2.1,uNt));c+=lens*wl*.12*uExp;
 if(uNt>.01){float l=dot(c,vec3(.25,.6,.15));c=mix(c,l*vec3(.74,.92,1.32),uNt*.72*(1.-smoothstep(.015,.16,l)));}
 vec2 k=(u-.5);c*=1.-dot(k,k)*.55;c=film(c);if(uCrisp>0.){vec2 px=1.2/uRes;vec3 n=texture2D(tA,q+vec2(px.x,0.)).rgb+texture2D(tA,q-vec2(px.x,0.)).rgb+texture2D(tA,q+vec2(0.,px.y)).rgb+texture2D(tA,q-vec2(0.,px.y)).rgb;float l0=dot(max(texture2D(tA,q).rgb,0.),vec3(.3,.6,.1)),l1=dot(max(n*.25,0.),vec3(.3,.6,.1));c*=1.+clamp((l0-l1)/(l1+.06),-.35,.35)*uCrisp*fogT*smoothstep(3.,.8,max(l0,l1));}
 c=mix(c,vec3(.42,.02,.0),uHurt*smoothstep(.25,.75,length(k*vec2(1.15,1.)))*.85);c=mix(c,vec3(1.,.98,.94),uWhite);float g=h2(u*uRes+fract(uTime)*91.)-.5;c+=g*.016*(1.-.7*dot(c,vec3(.33)));gl_FragColor=vec4(clamp(c,0.,1.)*(1.-uFade),1.);}`,
      { ...S, ...light, ...this.cloudU(U), tSky: U.tSky, tA: T(this.main.texture), tV: T(this.vol.texture), tO: T(this.ao2.texture), tB: T(this.bu[0].texture), tR: T(this.ssr.texture), tY: T(this.ray.texture), tE: T(), uOn: { value: new THREE.Vector4(1, 0, 1, 1) }, uAsp: T(1), uExp: T(1), uRainL: T(0), uHurt: T(0), uFade: T(0), uWhite: T(0), uRainV: T(0), uSnowV: T(0), uSlant: T(0), uDarkS: T(0), uHz: T(0), uCSh: T(0), uNt: T(0), uCrisp: T(.55), uRes: V2(), uVp: V2(), uShockP: { value: new THREE.Vector4() } });
    this.mFin.uniforms.tN3 = T(tex.noise3);
    // When the picture is drawn smaller than the screen, this pass enlarges it along its edges instead of blurring across them,
    // then puts back a little bite. The filter shape is after AMD's FSR 1.
    this.ldr = rt(B8); this.mBig = m(`varying vec2 u;uniform sampler2D tA;uniform vec2 uI;uniform float uK;
ivec2 L;vec3 F(ivec2 p){return texelFetch(tA,clamp(p,ivec2(0),L),0).rgb;}float Y(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec2 dr,st;vec4 S;void tap(vec3 c,vec2 o){vec2 v=vec2(dot(o,dr),dot(o,vec2(-dr.y,dr.x)))*st;float r=min(dot(v,v),4.),a=.4*r-1.,b=.25*r-1.,w=(1.5625*a*a-.5625)*b*b;S+=vec4(c,1.)*w;}
void main(){L=ivec2(uI)-1;vec2 P=u*uI-.5,b0=floor(P),t=P-b0;ivec2 i=ivec2(b0);
 vec3 f=F(i),g=F(i+ivec2(1,0)),j=F(i+ivec2(0,1)),k=F(i+ivec2(1,1)),b=F(i+ivec2(0,-1)),c=F(i+ivec2(1,-1)),e=F(i+ivec2(-1,0)),h=F(i+ivec2(2,0)),m=F(i+ivec2(-1,1)),l=F(i+ivec2(2,1)),n=F(i+ivec2(0,2)),o=F(i+ivec2(1,2));
 float yf=Y(f),yg=Y(g),yj=Y(j),yk=Y(k),yb=Y(b),yc=Y(c),ye=Y(e),yh=Y(h),ym=Y(m),yl=Y(l),yn=Y(n),yo=Y(o);
 vec2 d=mix(mix(vec2(yg-ye,yj-yb),vec2(yh-yf,yk-yc),t.x),mix(vec2(yk-ym,yn-yf),vec2(yl-yj,yo-yg),t.x),t.y);float s=length(d),hi=max(max(yf,yg),max(yj,yk)),lo=min(min(yf,yg),min(yj,yk));
 dr=s>.004?d/s:vec2(1.,0.);float ed=clamp((hi-lo)/(hi+.04)*1.6,0.,1.);ed*=ed;st=vec2(mix(1.,1.18,ed),mix(1.,.62,ed));S=vec4(0.);
 tap(f,-t);tap(g,vec2(1.,0.)-t);tap(j,vec2(0.,1.)-t);tap(k,vec2(1.,1.)-t);tap(b,vec2(0.,-1.)-t);tap(c,vec2(1.,-1.)-t);tap(e,vec2(-1.,0.)-t);tap(h,vec2(2.,0.)-t);tap(m,vec2(-1.,1.)-t);tap(l,vec2(2.,1.)-t);tap(n,vec2(0.,2.)-t);tap(o,vec2(1.,2.)-t);
 vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k)),q=S.rgb/S.w,av=mix(mix(f,g,t.x),mix(j,k,t.x),t.y);q+=(q-av)*uK;vec3 pd=(mx-mn)*.08;gl_FragColor=vec4(clamp(q,mn-pd,mx+pd),1.);}`, { tA: T(this.ldr.texture), uI: V2(), uK: T(.6) });
    this.opt = { ao: true, bloom: true, ssr: true, rays: true, volScale: .5, steps: 40 }; this._v = new THREE.Vector3();
  }
  cloudU(U) { return { uCover: U.uCover, uWd: U.uWd, uCType: U.uCType, uCDk: U.uCDk }; }
  // w,h is the inner picture. The canvas may be larger or smaller; the last pass stretches to fit.
  size(w, h, samples, cw = w) {
    const big = cw > w * 1.03; if (big !== this.big || big && (w !== this.w || h !== this.h)) { this.big = big; this.ldr.setSize(big ? w : 4, big ? h : 4); this.mBig.uniforms.uI.value.set(w, h); }
    if (samples !== undefined && samples !== this.main.samples) { this.main.samples = samples; this.main.dispose(); } if (w === this.w && h === this.h && samples === this.sm && this.vs === this.opt.volScale) return; this.w = w; this.h = h; this.sm = samples; this.vs = this.opt.volScale;
    this.main.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); for (const t of [this.ao, this.ao2, this.ssr]) t.setSize(a, b); this.ray.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); this.vol.setSize(Math.ceil(w * this.opt.volScale), Math.ceil(h * this.opt.volScale));
    let x = w, y = h; this.bl.forEach((t, i) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); if (i < 5) this.bu[i].setSize(x, y); }); this.mFin.uniforms.uAsp.value = w / h; this.mFin.uniforms.uRes.value.set(w, h); this.mFin.uniforms.uVp.value.set(1 / this.vol.width, 1 / this.vol.height);
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam, dt = .016) {
    const r = this.r, S = this.shared, o = this.opt, F = this.mFin.uniforms, U = this.U; r.setRenderTarget(this.main); r.render(scene, cam); S.uIP.value.copy(cam.projectionMatrixInverse); S.uIV.value.copy(cam.matrixWorld); S.uPM.value.copy(cam.projectionMatrix); S.uVM.value.copy(cam.matrixWorldInverse); S.uCam.value.copy(cam.position);
    F.uOn.value.x = o.ao ? 1 : 0; if (o.ao) { const u = this.mAO.uniforms; u.px.value.set(1 / this.w, 1 / this.h); u.uAsp.value = this.w / this.h; u.uFoc.value = cam.projectionMatrix.elements[5]; this.pass(this.mAO, this.ao); this.mBlur.uniforms.tA.value = this.ao.texture; this.mBlur.uniforms.px.value.set(2 / this.w, 2 / this.h); this.pass(this.mBlur, this.ao2); }
    F.uOn.value.w = o.ssr ? 1 : 0; if (o.ssr) this.pass(this.mSSR, this.ssr);
    const v = this.vu, any = v.uT.value.some(t => t.w > .004) || v.uP.value.some(t => t.w > .004) || v.uW.value.w > .004; F.uOn.value.y = any ? 1 : 0; if (any) { v.uSteps.value = o.steps; this.pass(this.mVol, this.vol); }
    const p = this._v.copy(U.uSunDir.value).multiplyScalar(5000).add(cam.position).project(cam), vis = o.rays && p.z < 1 && Math.abs(p.x) < 1.7 && Math.abs(p.y) < 1.7 ? 1 : 0, low = Math.max(0, 1 - Math.max(0, U.uSunDir.value.y) * 1.35); this.mRay.uniforms.uS.value.set(p.x * .5 + .5, p.y * .5 + .5, vis * (.10 + .30 * low) * (1 - U.uCDk.value) * (1 - U.uNight.value * .7)); this.mRay.uniforms.uAsp.value = this.w / this.h; this.pass(this.mRay, this.ray);
    const e = this.ei ^ 1; this.mEye.uniforms.tP.value = this.eye[this.ei].texture; this.mEye.uniforms.k.value = this.fresh > 0 ? 1 : 1 - Math.exp(-dt * 1.5); if (this.fresh > 0) this.fresh--; this.pass(this.mEye, this.eye[e]); this.ei = e; F.tE.value = this.eye[e].texture;
    F.uOn.value.z = o.bloom ? 1 : 0; if (o.bloom) { let src = this.main.texture, w = this.w, h = this.h; const d = this.mDown.uniforms; this.bl.forEach((t, i) => { d.tA.value = src; d.px.value.set(1 / w, 1 / h); d.k.value = i ? 0 : .85; this.pass(this.mDown, t); src = t.texture; w = t.width; h = t.height; }); const q = this.mUp.uniforms; let lo = this.bl[5]; for (let i = 4; i >= 0; i--) { q.tA.value = this.bl[i].texture; q.tB.value = lo.texture; q.px.value.set(1 / lo.width, 1 / lo.height); this.pass(this.mUp, this.bu[i]); lo = this.bu[i]; } }
    if (this.big) { this.pass(this.mFin, this.ldr); this.pass(this.mBig, null); } else this.pass(this.mFin, null);
  }
}
