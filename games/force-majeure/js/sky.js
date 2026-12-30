// Force Majeure - air, clouds, sun, moon and stars, and the weather that every disaster leans on.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { MAP } from './maps.js';
import { clamp, lerp, damp, smooth } from './util.js';

// The sky is painted into a half-dome texture (more detail near the horizon), then reused for haze and reflections.
// Alpha keeps how clear the view is, so the sun and stars hide behind cloud.
export const SKY_GLSL = /* glsl */`
uniform sampler2D tSky;
vec3 skyTex(vec3 d){return texture2D(tSky,vec2(atan(d.z,d.x)*.1591549,sqrt(clamp(d.y,0.,1.))*.992+.004)).rgb;}
float skyClear(vec3 d){return texture2D(tSky,vec2(atan(d.z,d.x)*.1591549,sqrt(clamp(d.y,0.,1.))*.992+.004)).a;}`;

// Cloud thickness at a point in the world. The same clouds cast the shadows that drift over the island.
// uCType: 0 fair-weather heaps, 1 deep storm cloud. Needs sampler3D tN3.
export const CLOUD_GLSL = /* glsl */`
uniform float uCover,uCType,uCDk; uniform vec2 uWd;
float cloudD(vec3 p,float fine){float B=mix(950.,640.,uCType),T=mix(1050.,2100.,uCType),h=(p.y-B)/T;if(h<0.||h>1.)return 0.;
 vec3 q=vec3(p.x+uWd.x,p.y*1.1,p.z+uWd.y)*.000172;float wide=texture(tN3,vec3(q.x*.23+.1,.42,q.z*.23)).a;float base=texture(tN3,q).r*.70+texture(tN3,q*2.7+.17).r*.30;
 float cv=clamp(uCover+(wide-.5)*1.1*(1.-uCover),0.,1.);float pr=smoothstep(0.,.06,h)*mix(smoothstep(1.,.10,h),smoothstep(1.,.5,h),uCType);float d=clamp((base-mix(.80,.10,cv)-(1.-pr)*.55)*2.9,0.,1.);
 if(fine>.5&&d>0.){vec4 f=texture(tN3,q*9.1);float g=f.g*.62+f.b*.38;d=clamp(d-(1.-g)*.42*(1.-d*.8),0.,1.);}return d;}`;

// Sun height in degrees, then linear colours: zenith, horizon, sun, ambient, sun strength.
const KEYS = [
  [-18, [.0035, .006, .016], [.010, .015, .030], [.36, .48, .78], [.014, .021, .042], .42],
  [-6, [.012, .022, .070], [.09, .065, .095], [.40, .48, .75], [.030, .037, .072], .36],
  [-1, [.050, .080, .20], [.52, .25, .15], [1., .34, .12], [.095, .095, .14], .5],
  [4, [.10, .16, .34], [.92, .52, .28], [1., .47, .18], [.16, .165, .21], 2.5],
  [13, [.11, .21, .45], [.74, .64, .52], [1., .71, .44], [.20, .235, .30], 3.7],
  [35, [.085, .20, .48], [.46, .57, .70], [1., .91, .79], [.225, .28, .36], 4.4],
  [65, [.070, .18, .47], [.42, .54, .70], [1., .95, .88], [.24, .30, .385], 4.7]
];
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);

// Soft shadow edges need 16 looks at the shadow map, but only at the edges. Six looks first: if they agree, the point is plainly lit or plainly shaded and the rest are skipped.
{ const S = THREE.ShaderChunk, a = '\tuv -= f * texelSize;', k = S.shadowmap_pars_fragment, i = k.indexOf(a), j = k.indexOf('shadow = (', i); if (i > 0 && j > 0) { const T = (x, y) => `texture2DCompare( shadowMap, uv + vec2( ${x}, ${y} ), shadowCoord.z )`; S.shadowmap_pars_fragment = k.slice(0, j) + `float q6 = ${T('0.', '0.')} + ${T('dx', 'dy')} + ${T('-dx', '-dy')} + ${T('2.*dx', '-dy')} + ${T('-dx', '2.*dy')} + ${T('2.*dx', '2.*dy')};\nif ( q6 < .5 ) shadow = 0.; else if ( q6 > 5.5 ) shadow = 1.; else ` + k.slice(j); } }

export class Sky {
  constructor(renderer, scene, tex, U) {
    this.r = renderer; this.scene = scene; this.U = U;
    this.hour = 17.6; this.flash = 0; this.fdir = new THREE.Vector3(0, 1, 0);
    this.base = () => ({ cover: .40, dark: 0, type: 0, fog: 1, rain: 0, snow: 0, ash: 0, dust: 0, wind: 5, dir: this.windDir, tint: [1, 1, 1], tintK: 0, aurora: 0, waves: .32, haze: 0, night: 0, vac: 0, ...MAP.air });
    this.windDir = .6; this.w = this.base(); this.shadowTick = 0; this.lastF = new THREE.Vector3(1e6, 0, 0);
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false };
    this.rt = [0, 1].map(() => new THREE.WebGLRenderTarget(U.skyRes, U.skyRes / 2, opt)); this.cur = 0; this.air = new THREE.WebGLRenderTarget(192, 96, opt); this.airH = -99; this.paints = 0;
    U.tSky.value = this.rt[0].texture;
    const V3 = THREE.Vector3;
    this.uni = {
      tN3: { value: tex.noise3 }, tAir: { value: this.air.texture }, tPrev: { value: null }, uBlend: { value: 1 }, uSeed: { value: 0 }, uTime: U.uTime, uSunDir: { value: new V3(0, 1, 0) }, uSunC: { value: new V3() }, uZen: { value: new V3() }, uHor: { value: new V3() }, uAm: { value: new V3() },
      uCover: U.uCover, uCType: U.uCType, uCDk: U.uCDk, uWd: U.uWd, uFlash: { value: 0 }, uFdir: { value: this.fdir }, uTint: { value: new V3(1, 1, 1) }, uTintK: { value: 0 }, uAur: { value: 0 }, uNite: { value: 0 }, uVac: { value: 0 }, uStar: { value: 0 }, uMoon: { value: 1 }, uOrb: { value: new THREE.Vector4(0, 1, 0, 0) }, uOrbK: { value: new THREE.Vector4() }, uOrbC: { value: new V3(1, 1, 1) }, uGlow: { value: new THREE.Vector4() }
    };
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
    // Sunlight scattered by air and dust, worked out along each line of sight. Gives true blues, haze and sunsets.
    this.airM = new THREE.ShaderMaterial({
      uniforms: { s: this.uni.uSunDir }, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`varying vec2 u;uniform vec3 s;
vec2 rs(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
void main(){float a=u.x*6.2831853,v=max(u.y-.004,0.)/.992,y=v*v,c=sqrt(max(0.,1.-y*y));vec3 d=normalize(vec3(cos(a)*c,y+.004,sin(a)*c)),o=vec3(0.,6371400.,0.);float R=6471000.,L=rs(o,d,R).y/20.;vec3 kr=vec3(5.5e-6,13.0e-6,22.4e-6);float km=16e-6,dr=0.,dm=0.;vec3 tr=vec3(0.),tm=vec3(0.);
 for(int i=0;i<20;i++){vec3 p=o+d*(float(i)+.5)*L;float h=length(p)-6371000.,hr=exp(-h/8000.)*L,hm=exp(-h/1200.)*L;dr+=hr;dm+=hm;float l=rs(p,s,R).y/8.,lr=0.,lm=0.;bool lit=true;for(int k=0;k<8;k++){vec3 q=p+s*(float(k)+.5)*l;float g=length(q)-6371000.;if(g<0.)lit=false;lr+=exp(-g/8000.)*l;lm+=exp(-g/1200.)*l;}if(lit){vec3 t=exp(-(kr*(dr+lr)+km*1.1*(dm+lm)));tr+=t*hr;tm+=t*hm;}}
 float m=dot(d,s),m2=m*m,g=.76,pr=.0596831*(1.+m2),pm=.1193662*((1.-g*g)*(m2+1.))/(pow(1.+g*g-2.*m*g,1.5)*(2.+g*g));gl_FragColor=vec4(22.*(pr*kr*tr+min(pm,1.1)*km*tm),1.);}`
    });
    this.paint = new THREE.ShaderMaterial({
      uniforms: this.uni, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
varying vec2 u; uniform highp sampler3D tN3; uniform sampler2D tAir,tPrev; uniform float uTime,uFlash,uTintK,uAur,uNite,uBlend,uSeed,uVac; uniform vec3 uSunDir,uSunC,uZen,uHor,uAm,uTint,uFdir; uniform vec4 uGlow; ${CLOUD_GLSL}
void main(){
 float a=u.x*6.2831853,v=max(u.y-.004,0.)/.992,y=v*v,c=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*c,y,sin(a)*c); float s=max(dot(d,uSunDir),0.);
 vec3 key=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.52)),col=mix(texture2D(tAir,u).rgb*.62,key,mix(.22,1.,uNite)); col+=uSunC*pow(s,180.)*.10*(1.-uCDk);
 col=mix(col,uHor*.72,uCDk*.8*smoothstep(1.,.0,y));
 col*=1.-uVac*.985;
 if(uNite>.01){float mw=texture(tN3,d*1.3).r,bn=exp(-pow(dot(d,normalize(vec3(.4,.35,.8)))*3.2,2.));col+=vec3(.017,.018,.028)*bn*smoothstep(.3,.8,mw)*uNite;}
 if(uAur>.01){vec3 au=vec3(0.);float aj=fract(sin(dot(u,vec2(127.1,311.7))*571.+uSeed)*43758.5);for(int i=0;i<24;i++){float h=.8+(float(i)+aj)*.042;vec2 p=d.xz/max(y,.06)*h;float n=texture(tN3,vec3(p.x*.11,uTime*.008,p.y*.11)).r+texture(tN3,vec3(p.x*.37,uTime*.02,p.y*.05)).g*.4;float b=smoothstep(.085,.0,abs(n-.70));au+=mix(vec3(.05,.9,.34),vec3(.62,.10,.72),float(i)/23.)*b*exp(-float(i)*.07);}col+=au*uAur*.062*smoothstep(.02,.2,y);}
 float T=1.,fl=uFlash*(exp((dot(d,uFdir)-1.)*7.)*3.2+.10);vec3 L=vec3(0.);
 if(y>.010){float B=mix(950.,640.,uCType),TT=mix(1050.,2100.,uCType),t0=B/y,t1=min((B+TT)/y,t0+7500.),N=28.,st=(t1-t0)/N,j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588,vec2(.06711056,.00583715))));
  float ph=mix(.62,2.9,pow(s,7.))+pow(s,40.)*3.;vec3 sun=uSunC*ph*.33*(1.-uCDk*.90);
  for(float i=0.;i<28.;i++){if(T<.015)break;vec3 p=d*(t0+(i+j)*st);float e=cloudD(p,1.);if(e>.004){float o=0.;o+=cloudD(p+uSunDir*55.,1.)*55.;o+=cloudD(p+uSunDir*150.,0.)*110.;o+=cloudD(p+uSunDir*330.,0.)*220.;o+=cloudD(p+uSunDir*700.,0.)*420.;o*=.016;float h=(p.y-B)/TT;
    float be=max(exp(-o),.62*exp(-o*.24))*mix(1.-exp(-e*5.),1.,.45);vec3 am=mix(uHor*.30+uAm*.30,uZen*.35+uAm*1.05,smoothstep(0.,.75,h))*mix(1.12,.42+.46*(1.-e),uCDk);vec3 k=sun*be+am;k=mix(k,k*uTint*1.4,uTintK*.8);k+=vec3(.72,.82,1.)*fl*(.25+.9*(1.-e));
    k+=uGlow.rgb*uGlow.a*pow(max(dot(normalize(vec3(d.x,.12,d.z)),normalize(vec3(-230.,45.,-310.))),0.),3.)*(1.-h);float x=1.-exp(-e*st*.0135);float far=exp(-(t0+i*st)*.000060);L+=T*x*mix(mix(uHor,uAm,.3),k,far);T*=1.-x;}}
  // Low, ragged scud under storm cloud
  if(uCDk>.25){vec2 sp=d.xz/(y+.035)*.075;float n=texture(tN3,vec3(sp+uWd*.00026,uTime*.006)).r,n2=texture(tN3,vec3(sp*3.1+uWd*.0006,.4)).g;float sc=smoothstep(.55,.86,n*.72+n2*.36)*smoothstep(.02,.14,y)*(uCDk-.25)*.95;L=mix(L,(uAm*.62+uHor*.16)*(.62+.5*n2)*(1.-T*.3)+vec3(.72,.82,1.)*fl*.3,sc*(1.-T*.4));T*=1.-sc;}
  float fd=smoothstep(.008,.075,y);T=mix(1.,T,fd);L*=fd;}
 col=col*T+L;col=mix(col,col*uTint,uTintK*.7);col+=vec3(.5,.58,.75)*fl*.035; vec4 now=vec4(max(col,0.),T);
 gl_FragColor=uBlend>.99?now:mix(texture2D(tPrev,u),now,uBlend);}`
    });
    this.env = new THREE.ShaderMaterial({
      uniforms: { tSky: U.tSky, uG: { value: new V3() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 u;uniform vec3 uG;${SKY_GLSL}void main(){float a=(u.x-.5)*6.2831853,e=(u.y-.5)*3.14159265;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));vec3 s=skyTex(vec3(d.x,max(d.y,.01),d.z));gl_FragColor=vec4(min(mix(uG,s,smoothstep(-.03,.03,d.y)),vec3(8.)),1.);}`
    });
    this.eq = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, depthBuffer: false });
    this.eq.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.pm = new THREE.PMREMGenerator(renderer); this.envRT = null; this.envT = 9;
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs.add(this.q);

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { tSky: U.tSky, uSunDir: this.uni.uSunDir, uSunC: this.uni.uSunC, uDark: U.uCDk, uNite: this.uni.uNite, uStar: this.uni.uStar, uMoon: this.uni.uMoon, uOrb: this.uni.uOrb, uOrbK: this.uni.uOrbK, uOrbC: this.uni.uOrbC, tN3: this.uni.tN3, uTime: U.uTime },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}',
      fragmentShader: `precision highp sampler3D;varying vec3 d;uniform vec3 uSunDir,uSunC,uOrbC;uniform float uDark,uNite,uTime,uStar,uMoon;uniform vec4 uOrb,uOrbK;uniform sampler3D tN3;${SKY_GLSL}
// A visitor in the sky. uOrb: direction, angular radius. uOrbK: kind, strength, heat, turn. uOrbC: colour
// Kinds: 1 moon, 2 broken moon, 3 bare rock, 4 planet, 5 gas giant, 6 ringed giant, 7 star, 8 black hole, 9 comet
float n3(vec3 p){vec4 a=texture(tN3,p);return a.r*.6+a.g*.4;}
float crater(vec3 p){vec3 i=floor(p),f=fract(p);float m=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),q=i+g;vec3 h=fract(sin(vec3(dot(q,vec3(127.1,311.7,74.7)),dot(q,vec3(269.5,183.3,246.1)),dot(q,vec3(113.5,271.9,124.6))))*43758.5453);float r=length(g+h-f),R=.16+.34*h.x*h.y;m+=smoothstep(R*1.25,R,r)*smoothstep(R*.62,R*.95,r)*.7-smoothstep(R*.9,R*.3,r)*.42;}return m;}
vec4 world(vec2 q,vec3 X,vec3 Y,vec3 Z,int k,float heat,float turn){float r=length(q);vec3 n=vec3(q,sqrt(max(0.,1.-r*r))),N=normalize(X*n.x+Y*n.y-Z*n.z);float ct=cos(turn),st=sin(turn);vec3 s=vec3(n.x*ct+n.z*st,n.y,n.z*ct-n.x*st);float w=fwidth(r),al=smoothstep(1.+w,1.-w,r);
 float li=smoothstep(-.05,.55,dot(N,uSunDir))*.96+.018,rl=dot(N,uSunDir);vec3 c;
 if(k<=3){float m=n3(s*.42+.2),f=n3(s*1.7+.6),cr=crater(s*3.1)*.6+crater(s*7.3+4.)*.45+crater(s*17.+9.)*.3;c=mix(vec3(.20,.195,.19),vec3(.50,.485,.46),smoothstep(.36,.62,m))*(.70+.6*f);c*=1.+cr*.9;if(k==3)c*=uOrbC;}
 else if(k==4){float h=n3(s*.46+uOrbC*3.)*.7+n3(s*1.5)*.3,cl=n3(s*vec3(.7,1.1,.7)+vec3(uTime*.002,0.,.3)),lat=abs(s.y);vec3 land=mix(vec3(.20,.17,.09),vec3(.33,.27,.17),n3(s*3.));c=mix(vec3(.018,.055,.12),land,smoothstep(.485,.515,h));c=mix(c,vec3(.75,.80,.85),smoothstep(.74,.86,lat+n3(s*2.)*.12));c*=uOrbC;c=mix(c,vec3(.80,.82,.85),smoothstep(.50,.72,cl)*.8);float rim=pow(1.-n.z,3.);c+=vec3(.25,.45,.9)*uOrbC*rim*.9;}
 else{float t=n3(vec3(s.x*.6,s.y*1.6,s.z*.6)+.2)*.16,b=n3(vec3(.3,s.y*1.35+t,.7)),b2=n3(vec3(.1,s.y*4.2+t*2.2,.4));c=mix(vec3(.46,.32,.20),vec3(.86,.76,.60),smoothstep(.3,.68,b));c=mix(c,vec3(.62,.36,.20),smoothstep(.55,.75,b2)*.6);vec2 g=vec2(atan(s.x,s.z)*1.1-.4,(s.y+.32)*3.2);float sp=smoothstep(.62,.30,length(g)+n3(s*3.)*.2);c=mix(c,vec3(.68,.24,.13),sp*.85);c*=uOrbC;c*=1.-.35*pow(1.-n.z,2.);}
 vec3 o=c*uSunC*li*.36+c*vec3(.012,.014,.02);
 if(heat>.01){float cr=1.-abs(n3(s*1.1+.4)*2.-1.),c2=1.-abs(n3(s*3.4)*2.-1.);float g=smoothstep(.965-heat*.10,1.,cr)+smoothstep(.975-heat*.06,1.,c2)*.6;o=mix(o,o*.3,heat*.4);o+=vec3(5.,1.0,.12)*g*heat*1.4+vec3(.9,.10,.02)*heat*heat*.35;}
 return vec4(o,al);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void main(){vec3 v=normalize(d);int ok=int(uOrbK.x+.5);float R=uOrb.w,on=uOrbK.y;vec3 Z=uOrb.xyz,X=normalize(cross(vec3(0.,1.,0.),Z)),Y=cross(Z,X);float cz=dot(v,Z);vec2 q=vec2(dot(v,X),dot(v,Y))/max(sin(min(R,1.4)),1e-4);if(cz<.02||on<.003)q=vec2(1e3);float r=length(q);
 vec3 c;float cl;if(ok==8&&r<14.){vec3 b=normalize(v-(X*q.x+Y*q.y)/max(r,.01)*sin(min(R,1.4))*1.9/max(r,.9)*on);c=skyTex(b);cl=skyClear(b);v=b;}else{c=skyTex(v);cl=skyClear(v);}cl*=cl;float s=dot(v,uSunDir);
 if(uStar>.02){vec3 q=v*210.,i=floor(q),r=h3(i),f=fract(q)-.5-(r-.5)*.6;float m=pow(r.x,26.)*5.;c+=mix(vec3(1.,.82,.62),vec3(.66,.8,1.),r.y)*m*smoothstep(.16,.0,length(f))*uStar*cl*smoothstep(.0,.22,v.y)*(.75+.25*sin(uTime*(3.+r.z*5.)+r.y*40.));}
 if(uNite<.5)c+=uSunC*(smoothstep(.99984,.99992,s)*26.+pow(max(s,0.),2600.)*2.2)*cl*(1.-uDark);else{float m=smoothstep(.99958,.99964,s);vec3 n=cross(v,uSunDir)*46.;float mr=.72+.28*sin(n.x*2.1+1.+sin(n.y*2.7+n.z)*1.4)*cos(n.z*2.3+n.x);c+=vec3(.88,.90,.95)*m*1.5*mr*cl*uMoon;c+=vec3(.2,.25,.4)*pow(max(s,0.),700.)*.28*cl*uMoon;}

 if(r<900.){float vis=on*mix(.10,1.,cl)*smoothstep(-.005,.12,d.y/length(d)),t=uTime;vec3 air=c;
  if(ok>=1&&ok<=6){vec2 p=q;if(ok==2){float jg=(n3(vec3(q*.10,.1))-.5)*1.5+(n3(vec3(q*.34,.6))-.5)*.34,ln=q.x*.80+q.y*.45+jg-.22,sd=sign(ln);p=q-vec2(.80,.45)*sd*.11;float gap=smoothstep(.10,.075,abs(ln)),bite=smoothstep(.40,.36,length(q-vec2(-.78,.60))+(n3(vec3(q*.3,.4))-.5)*.4);vec4 o=world(p,X,Y,Z,1,0.,uOrbK.w);o.rgb+=vec3(5.,1.1,.14)*smoothstep(.34,.09,abs(ln))*(.25+1.2*smoothstep(.45,.7,n3(vec3(q*.7,.3))))*.8;o.a*=(1.-gap)*(1.-bite);
    float ch=0.;for(int i=0;i<26;i++){float fi=float(i);vec3 h=h3(vec3(fi,3.,7.));vec2 cpos=vec2(cos(h.x*6.283),sin(h.x*6.283)*.55)*(1.08+h.y*1.5)+vec2(t*.004*(h.z-.5),0.);float cr=.02+.085*h.z*h.z;vec2 e=q-cpos;ch=max(ch,smoothstep(cr,cr*.6,length(e)+(n3(vec3(e*9.,fi*.13))-.5)*cr*1.3)*(.4+.6*h.x));}o.rgb=mix(o.rgb,uSunC*.10*vec3(.9,.87,.82),ch*(1.-o.a));o.a=max(o.a,ch);c=mix(c,o.rgb+air*.45,o.a*vis);}
   else{if(ok==6){float ca=.94,sa=.34;vec2 g=mat2(ca,-sa,sa,ca)*q;float rr=length(vec2(g.x,g.y*4.2)),band=smoothstep(1.35,1.42,rr)*smoothstep(2.5,2.42,rr);float dn=(.35+.65*n3(vec3(rr*1.9,.2,.6)))*(1.-smoothstep(.02,.0,abs(rr-2.02))*.9);float sh=1.-.85*smoothstep(1.05,.9,length(q-vec2(.4,-.1)))*step(0.,g.y);vec4 o=world(q,X,Y,Z,5,uOrbK.z,uOrbK.w);float front=step(g.y,0.);c=mix(c,o.rgb+air*.4,o.a*vis);float ra=band*dn*vis*.9*max(front,1.-o.a);c=mix(c,uOrbC*vec3(.92,.82,.66)*uSunC*.22*sh+air*.35,ra);}
    else{vec4 o=world(q,X,Y,Z,ok,uOrbK.z,uOrbK.w);c=mix(c,o.rgb+air*(ok==4?.35:.45),o.a*vis);if(ok==4||ok==5)c+=vec3(.22,.36,.6)*uOrbC*exp(-max(r-1.,0.)*22.)*(1.-o.a)*vis*.35*uSunC.g*.25;}}}
  else if(ok==7){float g=n3(vec3(q*1.6,t*.03))*.6+n3(vec3(q*4.6,t*.07))*.4,lim=sqrt(max(0.,1.-r*r)),ds=smoothstep(1.02,.97,r+(n3(vec3(atan(q.y,q.x)*.9,t*.05,.3))-.5)*.05);vec3 sf=uOrbC*(.75+1.7*lim)*(.55+.95*smoothstep(.25,.8,g));c=mix(c,sf,ds*min(1.,vis*1.6));float h=max(r-1.,0.);c+=uOrbC*(exp(-h*3.4)*.75+exp(-h*.8)*.17+.010/(.05+h*h*.05))*(1.-ds)*vis*(.75+.5*n3(vec3(atan(q.y,q.x)*1.4,r*.22-t*.05,.5)));}
  else if(ok==8){float dk=smoothstep(1.03,.97,r);vec2 g=mat2(.966,-.259,.259,.966)*q;float a=atan(g.y*5.,g.x);float re=length(vec2(g.x,g.y*5.2));float sw=n3(vec3(cos(a+t*.35/(.4+re*.2))*re*.22,sin(a+t*.35/(.4+re*.2))*re*.22,.4))*.75+.4;float dsk=smoothstep(1.55,2.0,re)*exp(-max(re-1.9,0.)*.55)*sw,dop=1.+.75*(g.x/max(re,.1));float arc=exp(-pow((r-1.42)*5.2,2.))*(.55+.65*sw)*smoothstep(-.55,.4,g.y+.35),ring=exp(-pow((r-1.09)*24.,2.));vec3 hot=mix(vec3(1.,.34,.07),vec3(1.,.85,.62),clamp(1.8/max(re,1.)+dop*.12-.35,0.,1.))*uOrbC;float bh=step(g.y,0.);c*=1.-dk*on;c+=hot*(arc*2.6*(1.-dk)+ring*2.2)*vis*dop;c+=hot*dsk*4.6*dop*vis*mix(1.-dk,1.,bh);c+=hot*.03/(.2+r*r*.12)*vis*(1.-dk);}
  else if(ok==9){vec2 td=normalize(vec2(-dot(uSunDir,X),-dot(uSunDir,Y))+vec2(.01,.35));float al=dot(q,td),pe=dot(q,vec2(-td.y,td.x));float w=.55+max(al,0.)*.16,k1=step(0.,al)*exp(-pow(pe/w,2.))*exp(-al*.022)*(.45+.8*n3(vec3(al*.05-t*.07,pe*.35/w,.3)));float w2=.35+max(al,0.)*.05,p2=pe-al*al*.0022,k2=step(0.,al)*exp(-pow(p2/w2,2.))*exp(-al*.014)*.8;c+=(uOrbC*k1*1.2+vec3(.35,.6,1.2)*k2*.7)*vis;c+=(uOrbC*exp(-r*.62)*1.4+vec3(1.)*exp(-r*r*3.)*9.)*vis;}
 }
 gl_FragColor=vec4(max(c,0.),1.);}`
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 9; /* drawn last, only where nothing else is */ scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .35;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, .6);
    scene.add(this.sun, this.sun.target, this.hemi);
    renderer.shadowMap.autoUpdate = false;
  }
  setShadow(res) { const s = this.sun.shadow; res = Math.min(res, this.r.capabilities.maxTextureSize); if (s.mapSize.x === res && s.map) return; s.mapSize.set(res, res); if (s.map) { s.map.dispose(); s.map = null; } this.sun.castShadow = res > 0; this.r.shadowMap.needsUpdate = true; }
  strikeAt(x, y, z, k) { this.flash = Math.max(this.flash, k); const c = this.cam; this.fdir.set(x - (c ? c.x : 0), Math.max(220, y + 260), z - (c ? c.z : 0)).normalize(); }
  draw(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }

  // `want` is the strongest request from all running disasters.
  update(dt, want, focus, dist, frame, cam) {
    const U = this.U, w = this.w, k = 1.1; this.cam = cam;
    for (const f of ['cover', 'dark', 'type', 'fog', 'rain', 'snow', 'ash', 'dust', 'wind', 'tintK', 'aurora', 'waves', 'haze', 'night', 'vac']) w[f] = damp(w[f], want[f], f === 'fog' || f === 'cover' || f === 'type' ? .55 : k, dt);
    if (want.tintK > .01) w.tint = mix3(w.tint, want.tint, 1 - Math.exp(-2 * dt));
    let dd = want.dir - w.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); w.dir += dd * (1 - Math.exp(-1.6 * dt));
    // Sun path
    const e0 = Math.sin((this.hour - 6) / 12 * Math.PI) * (MAP.sunTop || 63), e = lerp(e0, Math.min(e0, -16), smooth(0, 1, w.night)), az = lerp(.35, Math.PI - .35, (this.hour - 6) / 12) + .5;
    let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]));
    let zen = mix3(A[1], B[1], t), hor = mix3(A[2], B[2], t), sc = mix3(A[3], B[3], t), am = mix3(A[4], B[4], t), si = lerp(A[5], B[5], t);
    const night = smooth(1, -9, e), moon = e < -3; this.night = night;
    const el = (moon ? 38 : Math.max(e, 2.2)) * Math.PI / 180, a2 = moon ? az + 2.4 : az, dir = this.uni.uSunDir.value;
    dir.set(Math.cos(a2) * Math.cos(el), Math.sin(el), Math.sin(a2) * Math.cos(el)).normalize();
    const d = w.dark, gr = [.185, .205, .222].map(v => v * lerp(1, .055, night) * (e < 6 ? lerp(.45, 1, clamp((e + 6) / 12)) : 1));
    zen = mix3(zen, gr.map(v => v * .46), d * .9); hor = mix3(hor, gr, d * .85); am = mix3(am, gr.map(v => v * .70), d * .7);
    const tk = w.tintK; if (tk > .01) { const m = c => c.map((v, q) => lerp(v, (c[0] + c[1] + c[2]) / 3 * w.tint[q], tk * .75)); hor = m(hor); am = m(am); zen = m(zen); }
    const sv = si * (1 - d * .95) * lerp(1, .5, smooth(.6, 1, w.cover));
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 5.5);
    const fl = this.flash * (.55 + .45 * Math.sin(U.uTime.value * 90));
    const u = this.uni; u.uZen.value.fromArray(zen); u.uHor.value.fromArray(hor); u.uAm.value.fromArray(am); u.uSunC.value.fromArray(sc).multiplyScalar(si);
    U.uCover.value = w.cover; U.uCDk.value = d; U.uCType.value = Math.max(w.type, d * .85); u.uFlash.value = fl; u.uTint.value.fromArray(w.tint); u.uTintK.value = tk; u.uAur.value = w.aurora * (.25 + .75 * night); u.uNite.value = night * (1 - d); u.uVac.value = w.vac; u.uStar.value = Math.max(night * (1 - d), smooth(.35, .9, w.vac) * (1 - d)); u.uMoon.value = 1 - w.night;
    U.uWd.value.x = (U.uWd.value.x - Math.cos(w.dir) * (6 + w.wind * 1.4) * dt) % 5814000; U.uWd.value.y = (U.uWd.value.y - Math.sin(w.dir) * (6 + w.wind * 1.4) * dt) % 5814000;
    U.uSunDir.value.copy(dir); U.uSunCol.value.fromArray(sc).multiplyScalar(sv); U.uAmb.value.fromArray(am).addScalar(fl * .32);
    const fc = mix3(hor, am, .25).map((v, q) => v * .92 + [.5, .55, .65][q] * fl * .08); if (w.dust > .01) { const L = (fc[0] + fc[1] + fc[2]) / 3; fc.forEach((v, q) => fc[q] = lerp(v, L * [1.32, .93, .58][q], w.dust * .9)); }
    if (w.ash > .01) fc.forEach((v, q) => fc[q] = v * (1 - w.ash * .52)); U.uFogCol.value.fromArray(fc); U.uFogD.value = .00036 * Math.pow(w.fog, 1.25);
    U.uNight.value = clamp(smooth(8, -3, e) + d * .55 * (1 - night) * smooth(30, 0, e) + smooth(.7, 1, d) * .35);
    U.uRain.value = w.rain; U.uWind.value.set(Math.cos(w.dir) * w.wind, 0, Math.sin(w.dir) * w.wind); U.uWaveA.value = w.waves;
    // Lights
    this.sun.color.setRGB(...sc); this.sun.intensity = sv + fl * 1.8; this.hemi.color.setRGB(...am); this.hemi.groundColor.setRGB(am[0] * .42, am[1] * .37, am[2] * .28); this.hemi.intensity = 1.45 + fl * 2;
    const ext = clamp(dist * .95, 70, 860), s = this.sun; this.ext = ext;
    // The shadow map is redrawn every other frame, or at once when the view jumps
    if (this.shadowTick-- <= 0 || Math.abs(ext - (this.lastExt || 0)) > ext * .12 || _q.copy(focus).distanceTo(this.lastF) > ext * .12) {
      this.shadowTick = 1; this.lastExt = ext; this.lastF.copy(focus); const tx = ext * 2 / (s.shadow.mapSize.x || 1024); _r.crossVectors(_y, dir).normalize(); _u.crossVectors(dir, _r); _q.copy(focus);
      const a = Math.round(_q.dot(_r) / tx) * tx, b = Math.round(_q.dot(_u) / tx) * tx, c = _q.dot(dir); _q.copy(_r).multiplyScalar(a).addScaledVector(_u, b).addScaledVector(dir, c); s.target.position.copy(_q); s.position.copy(_q).addScaledVector(dir, 1300); s.updateMatrixWorld(); s.target.updateMatrixWorld();
      const o = s.shadow.camera; if (o.right !== ext) { o.left = o.bottom = -ext; o.right = o.top = ext; o.near = 60; o.far = 2700; o.updateProjectionMatrix(); s.shadow.normalBias = clamp(ext / 700, .06, .9); } this.r.shadowMap.needsUpdate = true;
    }
    // The air changes slowly. Clouds are repainted every other frame and blended with the last few, which hides the grain.
    if (Math.abs(this.airH - e) > .25) { this.airH = e; this.draw(this.airM, this.air); this.paints = 0; }
    const still = this.still && this.paints >= 8 && fl < .02 && !this.wasFl; // clouds hold still in a very quick film
    if (!still && (frame % 2 === 0 || this.paints < 6 || fl > 0)) { u.tPrev.value = this.rt[this.cur].texture; this.cur ^= 1; u.uSeed.value = (u.uSeed.value + 1) % 64; u.uBlend.value = this.paints < 1 ? 1 : this.paints < 6 ? 1 / (this.paints + 1) : fl > .02 || this.wasFl ? .7 : .13; this.wasFl = fl > .02; this.paints++; this.draw(this.paint, this.rt[this.cur]); U.tSky.value = this.rt[this.cur].texture; }
    this.envT += dt; if (this.still ? this.paints === 7 : this.envT > (frame < 8 ? 0 : 1.6)) {
      this.envT = 0; this.env.uniforms.uG.value.fromArray(am).multiplyScalar(.34).addScaledVector(U.uSunCol.value, .030);
      this.draw(this.env, this.eq); this.r.setRenderTarget(null);
      this.envRT = this.pm.fromEquirectangular(this.eq.texture, this.envRT); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = .85;
    }
    this.r.setRenderTarget(null);
  }
}
