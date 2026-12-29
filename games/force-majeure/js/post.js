// Force Majeure - the picture: HDR scene, volumetric funnels and ash columns, ambient shading, bloom, film tone.
// Renders at any size up to and beyond 3840 x 2160.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { VOLC } from './util.js';

const VSQ = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tDepth;uniform mat4 uIP,uIV;vec3 vpos(vec2 q){float z=texture2D(tDepth,q).r;vec4 p=uIP*vec4(q*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}`;

export class Post {
  constructor(renderer, tex, U) {
    this.r = renderer; this.U = U; const H = THREE.HalfFloatType; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const rt = (t = H, f = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(4, 4, { type: t, format: f, depthBuffer: false });
    this.vol = rt(); this.ao = rt(THREE.UnsignedByteType); this.ao2 = rt(THREE.UnsignedByteType); this.bl = Array.from({ length: 6 }, () => rt()); this.bu = Array.from({ length: 5 }, () => rt());
    const m = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VSQ, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null }), M4 = () => ({ value: new THREE.Matrix4() }); this.shared = { tDepth: { value: this.main.depthTexture }, uIP: M4(), uIV: M4(), uCam: { value: new THREE.Vector3() }, uTime: U.uTime };
    const S = this.shared;
    this.mAO = m(`varying vec2 u;${DEPTH}uniform vec2 px;uniform float uAsp,uFoc;
void main(){float z=texture2D(tDepth,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}vec3 p=vpos(u);vec3 a=vpos(u+vec2(px.x,0.))-p,b=p-vpos(u-vec2(px.x,0.)),c=vpos(u+vec2(0.,px.y))-p,d=p-vpos(u-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dx,dy));
 float R=clamp(-p.z*.03,1.6,9.);float rs=R*uFoc/-p.z*.5;rs=min(rs,.12);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float o=0.;
 for(int i=0;i<12;i++){float f=(float(i)+j)/12.;float t=(float(i)+j)*2.39996;vec2 q=u+vec2(cos(t)/uAsp,sin(t))*rs*sqrt(f);vec3 v=vpos(q)-p;float l=length(v);o+=max(0.,dot(v,n)/(l+.001)-.08)*(1.-smoothstep(R*.6,R*1.6,l));}
 o=1.-o/12.*2.1;gl_FragColor=vec4(clamp(mix(o,1.,smoothstep(700.,1800.,-p.z)),0.,1.),0.,0.,1.);}`, { ...S, px: V2(), uAsp: { value: 1 }, uFoc: { value: 1 } });
    this.mBlur = m(`varying vec2 u;uniform sampler2D tA;${DEPTH}uniform vec2 px;void main(){float z=vpos(u).z,s=0.,w=0.;for(int y=-2;y<=1;y++)for(int x=-2;x<=1;x++){vec2 q=u+(vec2(x,y)+.5)*px;float k=exp(-abs(vpos(q).z-z)/(abs(z)*.02+.05));s+=texture2D(tA,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`, { ...S, tA: T(), px: V2() });
    // Up to six funnels, two rising columns and one blast cloud share a single ray march.
    this.vu = { ...S, tN3: { value: tex.noise3 }, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uAmb: U.uAmb, uFogCol: U.uFogCol, uFogD: U.uFogD, uT: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uTP: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uTC: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uP: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uPP: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uPC: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uFlashV: { value: 0 }, uSteps: { value: 40 } };
    this.mVol = m(/* glsl */`
precision highp sampler3D; varying vec2 u; ${DEPTH} uniform vec3 uCam,uSunDir,uSunCol,uAmb,uFogCol; uniform float uTime,uFogD,uFlashV,uSteps; uniform sampler3D tN3; uniform vec4 uT[6],uTP[6],uTC[6],uP[2],uPP[2],uPC[2];
// uT: x,z,radius,strength  uTP: ground y,height,lean,spin  uTC: colour, glow   uP: x,y,z,strength  uPP: age,height,width,cap  uPC: colour, glow
float fb(vec3 p){return texture(tN3,p).r*.62+texture(tN3,p*2.7+.31).r*.27+texture(tN3,p*6.3).g*.14;}
vec2 cyl(vec3 o,vec3 d,vec3 c,float r,float h){vec2 q=o.xz-c.xz;float a=dot(d.xz,d.xz),b=dot(q,d.xz),e=dot(q,q)-r*r,s=b*b-a*e;if(s<0.)return vec2(1.,-1.);s=sqrt(s);vec2 t=vec2(-b-s,-b+s)/max(a,1e-6);vec2 y=(vec2(c.y-8.,c.y+h)-o.y)/d.y;if(y.x>y.y)y=y.yx;return vec2(max(max(t.x,y.x),0.),min(t.y,y.y));}
void main(){
 float z=texture2D(tDepth,u).r;vec4 v4=uIP*vec4(u*2.-1.,z*2.-1.,1.);vec3 vp=v4.xyz/v4.w;vec3 wp=(uIV*vec4(vp,1.)).xyz;vec3 d=wp-uCam;float mx=length(d);d/=mx;if(z>.99999)mx=9000.;if(abs(d.y)<1e-4)d.y=1e-4;
 vec3 L=vec3(0.);float T=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(uTime*60.,64.)*5.588,vec2(.06711056,.00583715))));vec3 sunA=uSunCol,am=uAmb+uFlashV*vec3(.10,.11,.15);
 for(int i=0;i<6;i++){if(uT[i].w<=.004)continue;float R=uT[i].z,H=uTP[i].y,gy=uTP[i].x;float w=max(R*7.,H*.42);vec2 b=cyl(uCam,d,vec3(uT[i].x,gy,uT[i].y),w,H*1.18);b.y=min(b.y,mx);if(b.y<=b.x)continue;
  float N=uSteps*1.7,mn=max(R*.27,1.3),st=mn,tt=b.x+j*mn;float den=1.9/max(R,3.)+.012;for(float k=0.;k<96.;k++){if(k>=N||T<.02||tt>b.y)break;vec3 p=uCam+d*tt;float h=(p.y-gy)/H;st=mn;if(h<-.02||h>1.18){tt+=max(mn,8.);continue;}
   float hh=clamp(h,0.,1.);vec2 c=uT[i].xy+vec2(sin(h*3.6+uTime*.55+float(i)),cos(h*2.9+uTime*.43+float(i)*2.))*(R*.9+H*.035)*hh*(.35+uTP[i].z);vec2 q=p.xz-c;float r=length(q);float RR=R*(.62+hh*.55)+H*.30*pow(hh,3.4);
   float gap=r-max(RR*1.75,max(h<.22?R*4.2+12.:0.,h>.84?w:0.));if(gap>0.){tt+=max(gap*.8,mn);continue;}st=h>.84?max(mn,w*.05):r>RR*1.75?mn*1.5:mn;tt+=st;float an=uTime*uTP[i].w/(1.+R*.02);float ca=cos(an),sa=sin(an);vec2 rq=mat2(ca,-sa,sa,ca)*q;float sw=atan(rq.y,rq.x);vec3 np=vec3(rq*(.55/max(R,8.))*.55,(p.y*.0042+sw*.159-uTime*.14));float n=clamp((fb(np)-.5)*1.7+.5,0.,1.);n=mix(n,texture(tN3,vec3(np.xz*2.6,np.y*1.4+sw*.32)).g,.28);
   float a=smoothstep(RR*1.12,RR*.50,r+(n-.52)*RR*1.05)*uT[i].w;a*=mix(1.,.55,smoothstep(RR*.55,0.,r))*(.18+1.55*n);
   float sk=smoothstep(.20,.0,h)*smoothstep(R*4.2+12.,R*.7,r+(n-.5)*R*3.2)*uT[i].w*(.35+n);float cb=smoothstep(.84,1.,h)*smoothstep(1.18,1.02,h)*smoothstep(w,w*.25,r+(n-.5)*w*.6)*uT[i].w*.55;
   float e=(a+sk*.75+cb*.6)*den;if(e<.0004)continue;vec2 nd=q/max(r,.01);float li=.42+.58*clamp(dot(nd,normalize(uSunDir.xz+.001))*.75+.35,0.,1.);li*=.36+1.15*n;{float hb=texture(tN3,vec3(sw*.3183+p.y*.0034-uTime*.30,p.y*.0021-uTime*.02,float(i)*.31+r/RR*.12)).r;li*=.34+1.5*smoothstep(.34,.74,hb)*(1.-sk*.7);}vec3 col=uTC[i].rgb*mix(vec3(1.),vec3(1.15,.92,.70),clamp(sk*2.,0.,1.)*step(uTC[i].w,.01));vec3 s=col*(sunA*li*.40+am*(.65+.55*h))+uTC[i].rgb*uTC[i].w*(1.2-h)*(n*n*n*2.6);float x=1.-exp(-e*st);float fg=1.-exp(-uFogD*uFogD*pow(length(p-uCam),2.));L+=T*x*mix(s,uFogCol,fg);T*=1.-x;}}
 for(int i=0;i<2;i++){if(uP[i].w<=.004)continue;float H=uPP[i].y,W=uPP[i].z,cap=uPP[i].w;vec3 o=uP[i].xyz;float Rm=max(W*2.6+H*.26,cap*1.35);vec2 b=cyl(uCam,d,o,Rm,H+cap*.75);b.y=min(b.y,mx);if(b.y<=b.x)continue;float N=uSteps*1.25,st=(b.y-b.x)/N;
  for(float k=0.;k<80.;k++){if(k>=N||T<.02)break;vec3 p=uCam+d*(b.x+(k+j)*st);vec3 q=p-o;float h=q.y/max(H,1.);if(h<-.05)continue;float r=length(q.xz);float R=W*(.8+.35*h)+H*.13*h;
   vec3 np=vec3(q.x,q.y-uTime*26.,q.z)*(.0062/(1.+R*.004));float n=fb(np);float n2=fb(np*2.3+3.);float col=smoothstep(1.02,.94,h)*smoothstep(R*1.35,R*.55,r+(n-.55)*R*1.9);
   vec3 cq=vec3(q.x,(q.y-H)*1.9,q.z);float cr=length(vec2(length(cq.xz)-cap*.48,cq.y));float cp=cap>1.?smoothstep(cap*.62,cap*.30,min(cr,length(cq)*.95)+(n-.55)*cap*.75):0.;float a=max(col,cp)*uP[i].w;if(a<.01)continue;a*=.35+n2;
   float n3=fb(np+uSunDir*.045);float li=clamp(.45+(n-n3)*5.5+.25*dot(normalize(q+vec3(0.,.01,0.)),uSunDir),.05,1.25);float e=a*(.05+1.6/max(R,24.))*2.3;float gl=max(uPC[i].w,0.)*exp(-max(q.y,0.)*.021)*smoothstep(.45,.9,n2+.12);
   vec3 s=uPC[i].rgb*(sunA*li*.40+am*(.40+.75*n))*(.30+1.15*n2)+vec3(5.,1.05,.12)*gl+vec3(.7,.8,1.2)*uFlashV*smoothstep(.6,.85,n2)*.9;float x=1.-exp(-e*st);float fg=1.-exp(-uFogD*uFogD*pow(length(p-uCam),2.));L+=T*x*mix(s,uFogCol,fg*.85);T*=1.-x;}}
 gl_FragColor=vec4(L,1.-T);}`, this.vu);
    this.mDown = m(`varying vec2 u;uniform sampler2D tA;uniform vec2 px;uniform float k;vec3 g(vec2 o){vec3 c=texture2D(tA,u+o*px).rgb;return min(c,vec3(40.));}void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625;if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*3.,l);}gl_FragColor=vec4(c,1.);}`, { tA: T(), px: V2(), k: { value: 0 } });
    this.mUp = m(`varying vec2 u;uniform sampler2D tA,tB;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture2D(tB,u+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(texture2D(tA,u).rgb+c/16.*.85,1.);}`, { tA: T(), tB: T(), px: V2() });
    this.mFin = m(/* glsl */`varying vec2 u;uniform sampler2D tA,tV,tO,tB;uniform vec4 uOn;uniform float uTime,uAsp,uExp,uRainL,uHurt,uFade,uWhite,uHeatW;uniform vec2 uRes;uniform vec4 uShockP;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec2 q=u;
 if(uShockP.w>0.){vec2 e=(q-uShockP.xy)*vec2(uAsp,1.);float r=length(e);float w=smoothstep(.09,0.,abs(r-uShockP.z));q-=normalize(e+1e-4)/vec2(uAsp,1.)*w*uShockP.w*.035;}
 if(uRainL>.05){for(int l=0;l<2;l++){float s=l==0?9.:17.;vec2 g=u*vec2(uAsp,1.)*s;float cx=floor(g.x);g.y+=uTime*(.25+h2(vec2(cx,3.))*.6)*(l==0?1.:.25);vec2 i=floor(g),f=fract(g)-.5;float r=h2(i+float(l)*31.);if(r<uRainL*.45){vec2 c=vec2(h2(i+1.)-.5,h2(i+2.)-.5)*.5;vec2 e=f-c;e.y*=.75;float m=smoothstep(.17,.02,length(e));q+=e*m*.09;}}}
 vec3 c=texture2D(tA,q).rgb;if(uOn.x>.5){float o=texture2D(tO,q).r;c*=mix(1.,o,.82);}
 if(uOn.y>.5){vec4 v=texture2D(tV,q);c=c*(1.-v.a)+v.rgb;}
 if(uOn.z>.5)c+=texture2D(tB,q).rgb*.085;
 c*=uExp;vec2 k=(u-.5);c*=1.-dot(k,k)*.62;c=aces(c*1.45);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);
 c=mix(c,vec3(.55,.02,.0),uHurt*smoothstep(.25,.75,length(k*vec2(1.15,1.)))*.85);c=mix(c,vec3(1.,.98,.94),uWhite);c+=(h2(u*uRes+fract(uTime)*91.)-.5)*.016;gl_FragColor=vec4(c*(1.-uFade),1.);}`,
      { tA: { value: this.main.texture }, tV: { value: this.vol.texture }, tO: { value: this.ao2.texture }, tB: { value: this.bu[0].texture }, uOn: { value: new THREE.Vector4(1, 0, 1, 0) }, uTime: U.uTime, uAsp: { value: 1 }, uExp: { value: 1 }, uRainL: { value: 0 }, uHurt: { value: 0 }, uFade: { value: 0 }, uWhite: { value: 0 }, uHeatW: { value: 0 }, uRes: V2(), uShockP: { value: new THREE.Vector4() } });
    this.opt = { ao: true, bloom: true, volScale: .5, steps: 40 };
  }
  size(w, h, samples) {
    this.w = w; this.h = h; if (samples !== undefined && samples !== this.main.samples) { this.main.samples = samples; this.main.dispose(); } this.main.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.ao.setSize(a, b); this.ao2.setSize(a, b); this.vol.setSize(Math.ceil(w * this.opt.volScale), Math.ceil(h * this.opt.volScale));
    let x = w, y = h; this.bl.forEach((t, i) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); if (i < 5) this.bu[i].setSize(x, y); }); this.mFin.uniforms.uAsp.value = w / h; this.mFin.uniforms.uRes.value.set(w, h);
  }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r, S = this.shared, o = this.opt, F = this.mFin.uniforms; r.setRenderTarget(this.main); r.render(scene, cam); S.uIP.value.copy(cam.projectionMatrixInverse); S.uIV.value.copy(cam.matrixWorld); S.uCam.value.copy(cam.position);
    F.uOn.value.x = o.ao ? 1 : 0; if (o.ao) { const u = this.mAO.uniforms; u.px.value.set(1 / this.w, 1 / this.h); u.uAsp.value = this.w / this.h; u.uFoc.value = cam.projectionMatrix.elements[5]; this.pass(this.mAO, this.ao); this.mBlur.uniforms.tA.value = this.ao.texture; this.mBlur.uniforms.px.value.set(2 / this.w, 2 / this.h); this.pass(this.mBlur, this.ao2); }
    const v = this.vu, any = v.uT.value.some(t => t.w > .004) || v.uP.value.some(t => t.w > .004); F.uOn.value.y = any ? 1 : 0; if (any) { v.uSteps.value = o.steps; this.pass(this.mVol, this.vol); }
    F.uOn.value.z = o.bloom ? 1 : 0; if (o.bloom) { let src = this.main.texture, w = this.w, h = this.h; const d = this.mDown.uniforms; this.bl.forEach((t, i) => { d.tA.value = src; d.px.value.set(1 / w, 1 / h); d.k.value = i ? 0 : .75; this.pass(this.mDown, t); src = t.texture; w = t.width; h = t.height; }); const q = this.mUp.uniforms; let low = this.bl[5]; for (let i = 4; i >= 0; i--) { q.tA.value = this.bl[i].texture; q.tB.value = low.texture; q.px.value.set(1 / low.width, 1 / low.height); this.pass(this.mUp, this.bu[i]); low = this.bu[i]; } }
    this.pass(this.mFin, null);
  }
}
