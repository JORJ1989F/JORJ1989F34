// Force Majeure - sky, clouds, sun and moon, and the weather that every disaster leans on.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { clamp, lerp, damp, smooth } from './util.js';

// The sky is painted into a half-dome texture (more detail near the horizon), then reused for reflections.
export const SKY_GLSL = /* glsl */`
uniform sampler2D tSky;
vec3 skyTex(vec3 d){return texture2D(tSky,vec2(atan(d.z,d.x)*.1591549,sqrt(clamp(d.y,0.,1.))*.996+.002)).rgb;}`;

// Sun height in degrees, then linear colours: zenith, horizon, sun, ambient, sun strength.
const KEYS = [
  [-18, [.0035, .006, .016], [.010, .015, .030], [.36, .48, .78], [.018, .026, .050], .55],
  [-6, [.012, .022, .070], [.10, .070, .10], [.40, .48, .75], [.035, .042, .080], .45],
  [-1, [.050, .080, .21], [.62, .26, .14], [1., .34, .12], [.10, .10, .15], .5],
  [4, [.10, .17, .38], [1.05, .52, .24], [1., .46, .17], [.17, .17, .22], 2.4],
  [13, [.12, .25, .56], [.86, .70, .52], [1., .72, .44], [.22, .25, .32], 3.5],
  [35, [.095, .245, .62], [.52, .68, .86], [1., .92, .80], [.25, .31, .40], 4.1],
  [65, [.080, .225, .62], [.48, .66, .88], [1., .96, .89], [.27, .34, .43], 4.3]
];
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

export class Sky {
  constructor(renderer, scene, tex, U) {
    this.r = renderer; this.scene = scene; this.U = U;
    this.hour = 17.6; this.flash = 0; this.auroraT = 0;
    this.base = () => ({ cover: .42, dark: 0, fog: 1, rain: 0, snow: 0, ash: 0, dust: 0, wind: 5, dir: this.windDir, tint: [1, 1, 1], tintK: 0, aurora: 0, waves: .32, star: 0 });
    this.windDir = .6; this.w = this.base();
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false };
    this.rt = [0, 1].map(() => new THREE.WebGLRenderTarget(U.skyRes, U.skyRes / 2, opt)); this.cur = 0;
    U.tSky.value = this.rt[0].texture;
    const V3 = THREE.Vector3;
    this.uni = {
      tN3: { value: tex.noise3 }, uTime: U.uTime, uSunDir: { value: new V3(0, 1, 0) }, uSunC: { value: new V3() }, uZen: { value: new V3() }, uHor: { value: new V3() }, uAm: { value: new V3() },
      uCover: { value: .4 }, uDark: { value: 0 }, uFlash: { value: 0 }, uTint: { value: new V3(1, 1, 1) }, uTintK: { value: 0 }, uWd: { value: new THREE.Vector2() }, uAur: { value: 0 }, uNite: { value: 0 }, uGlow: { value: new THREE.Vector4() }
    };
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.paint = new THREE.ShaderMaterial({
      uniforms: this.uni, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
varying vec2 u; uniform highp sampler3D tN3; uniform float uTime,uCover,uDark,uFlash,uTintK,uAur,uNite; uniform vec3 uSunDir,uSunC,uZen,uHor,uAm,uTint; uniform vec2 uWd; uniform vec4 uGlow;
float cd(vec3 p,float lod){float h=(p.y-900.)/950.;if(h<0.||h>1.)return 0.;vec3 q=vec3(p.x,p.y*1.5,p.z)*.00023+vec3(uWd.x,0.,uWd.y);float n=texture(tN3,q).r*.72+texture(tN3,q*3.1+vec3(.3)).r*.28;
 if(lod<.5)n-=texture(tN3,q*9.7).g*.13;float pr=smoothstep(0.,.13,h)*smoothstep(1.,mix(.35,.75,uCover),h);return clamp((n*pr-mix(.74,.20,uCover))*4.6,0.,1.);}
void main(){
 float a=u.x*6.2831853;float y=u.y*u.y;float c=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*c,y,sin(a)*c);
 vec3 col=mix(uHor,uZen,pow(smoothstep(0.,.62,y),.52)); float s=max(dot(d,uSunDir),0.); float low=1.-smoothstep(0.,.5,abs(uSunDir.y));
 col+=uSunC*(pow(s,6.)*.05+pow(s,48.)*.13+pow(s,420.)*.35)*(1.-uDark)*(.6+low);
 col=mix(col,uHor*mix(.55,.8,low),uDark*.75*smoothstep(1.,.0,y));
 if(uNite>.01){vec3 q=d*240.;vec3 i=floor(q);float r=fract(sin(dot(i,vec3(12.98,78.2,37.7)))*43758.5);vec3 f=fract(q)-.5;col+=vec3(.8,.9,1.)*step(.9925,r)*smoothstep(.35,.0,length(f))*uNite*(.3+1.5*fract(r*917.))*smoothstep(.02,.25,y);
  float mw=texture(tN3,d*1.3).r;float band=exp(-pow(dot(d,normalize(vec3(.4,.35,.8)))*3.2,2.));col+=vec3(.020,.021,.032)*band*mw*uNite;}
 if(uAur>.01){vec3 au=vec3(0.);float aj=fract(sin(dot(u,vec2(127.1,311.7))*571.)*43758.5);for(int i=0;i<24;i++){float h=.8+(float(i)+aj)*.042;vec2 p=d.xz/max(y,.06)*h;float n=texture(tN3,vec3(p.x*.11,uTime*.008,p.y*.11)).r+texture(tN3,vec3(p.x*.37,uTime*.02,p.y*.05)).g*.4;float b=smoothstep(.075,.0,abs(n-.78));au+=mix(vec3(.06,1.,.38),vec3(.75,.10,.8),float(i)/23.)*b*exp(-float(i)*.07);}col+=au*uAur*.075*smoothstep(.02,.2,y);}
 float T=1.;vec3 L=vec3(0.);
 if(y>.012){float t0=900./y,t1=1850./y;t1=min(t1,t0+5200.);float st=(t1-t0)/26.;float j=fract(sin(dot(u,vec2(12.9898,78.233))*913.)*43758.5);float ph=mix(.55,2.6,pow(s,9.));
  for(int i=0;i<26;i++){if(T<.02)break;vec3 p=d*(t0+(float(i)+j)*st);float e=cd(p,0.);if(e>.005){float l=cd(p+uSunDir*110.,1.)+cd(p+uSunDir*300.,1.)*1.4;float be=exp(-l*2.3)*.95+.05;float h=(p.y-900.)/950.;
    vec3 k=uSunC*be*ph*.30*(1.-uDark*.93)+uAm*(.45+.9*h)*mix(1.35,.50,uDark);k=mix(k,k*uTint*1.5,uTintK);k+=vec3(.75,.82,1.)*uFlash*(.35+texture(tN3,p*.0004).r)*.9;
    k+=uGlow.rgb*uGlow.a*pow(max(dot(normalize(vec3(d.x,.12,d.z)),normalize(vec3(-230.,45.,-310.))),0.),3.)*(1.-h);
    float x=1.-exp(-e*st*.0062);L+=T*x*k;T*=1.-x;}}
  float fd=smoothstep(.012,.14,y);T=mix(1.,T,fd);L*=fd;}
 col=col*T+L;col=mix(col,col*uTint,uTintK*.8);col+=vec3(.5,.56,.7)*uFlash*.10;
 gl_FragColor=vec4(max(col,0.),1.);}`
    });
    this.env = new THREE.ShaderMaterial({
      uniforms: { tSky: U.tSky, uG: { value: new V3() } }, vertexShader: vs, depthTest: false, depthWrite: false,
      fragmentShader: `varying vec2 u;uniform vec3 uG;${SKY_GLSL}void main(){float a=(u.x-.5)*6.2831853,e=(u.y-.5)*3.14159265;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));vec3 s=skyTex(vec3(d.x,max(d.y,.01),d.z));gl_FragColor=vec4(min(mix(uG,s,smoothstep(-.03,.03,d.y)),vec3(12.)),1.);}`
    });
    this.eq = new THREE.WebGLRenderTarget(256, 128, { type: THREE.HalfFloatType, depthBuffer: false });
    this.eq.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.pm = new THREE.PMREMGenerator(renderer); this.envRT = null; this.envT = 9;
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs.add(this.q);

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { tSky: U.tSky, uSunDir: this.uni.uSunDir, uSunC: this.uni.uSunC, uDark: this.uni.uDark, uCover: this.uni.uCover, uNite: this.uni.uNite, uFogCol: U.uFogCol, uHz: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}',
      fragmentShader: `varying vec3 d;uniform vec3 uSunDir,uSunC,uFogCol;uniform float uDark,uCover,uNite,uHz;${SKY_GLSL}
void main(){vec3 v=normalize(d);vec3 c=skyTex(v);float s=dot(v,uSunDir);float vis=(1.-uDark)*(1.-smoothstep(.55,.95,uCover)*.9);
 if(uNite<.5)c+=uSunC*smoothstep(.99985,.99993,s)*22.*vis;else{float m=smoothstep(.99962,.99967,s);vec3 n=cross(v,uSunDir)*40.;c+=vec3(.85,.9,1.)*m*(1.1+.5*sin(n.x*9.+sin(n.y*7.)*2.))*vis;c+=vec3(.2,.25,.4)*pow(max(s,0.),900.)*.35*vis;}
 c=mix(c,uFogCol,max(smoothstep(.045,-.01,v.y)*.85,uHz*smoothstep(.75,.0,v.y)));gl_FragColor=vec4(c,1.);}`
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .35;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, .6);
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, .0004);
  }
  setShadow(res) { const s = this.sun.shadow; s.mapSize.set(res, res); if (s.map) { s.map.dispose(); s.map = null; } this.sun.castShadow = res > 0; }

  // `want` is the strongest request from all running disasters.
  update(dt, want, focus, dist, frame) {
    const U = this.U, w = this.w, k = 1.1;
    for (const f of ['cover', 'dark', 'fog', 'rain', 'snow', 'ash', 'dust', 'wind', 'tintK', 'aurora', 'waves', 'star']) w[f] = damp(w[f], want[f], f === 'fog' || f === 'cover' ? .55 : k, dt);
    if (want.tintK > .01) w.tint = mix3(w.tint, want.tint, 1 - Math.exp(-2 * dt));
    let dd = want.dir - w.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); w.dir += dd * (1 - Math.exp(-1.6 * dt));
    // Sun path
    const e = Math.sin((this.hour - 6) / 12 * Math.PI) * 63, az = lerp(.35, Math.PI - .35, (this.hour - 6) / 12) + .5;
    let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]));
    let zen = mix3(A[1], B[1], t), hor = mix3(A[2], B[2], t), sc = mix3(A[3], B[3], t), am = mix3(A[4], B[4], t), si = lerp(A[5], B[5], t);
    const night = smooth(1, -9, e), moon = e < -3; this.night = night;
    const el = (moon ? 38 : Math.max(e, 2.2)) * Math.PI / 180, a2 = moon ? az + 2.4 : az, dir = this.uni.uSunDir.value;
    dir.set(Math.cos(a2) * Math.cos(el), Math.sin(el), Math.sin(a2) * Math.cos(el)).normalize();
    const d = w.dark, gr = [.21, .235, .25].map(v => v * lerp(1, .05, night) * (e < 6 ? lerp(.45, 1, clamp((e + 6) / 12)) : 1));
    zen = mix3(zen, gr.map(v => v * .42), d * .9); hor = mix3(hor, gr, d * .82); am = mix3(am, gr.map(v => v * .62), d * .7);
    const tk = w.tintK; if (tk > .01) { const m = c => c.map((v, q) => lerp(v, (c[0] + c[1] + c[2]) / 3 * w.tint[q], tk * .75)); hor = m(hor); am = m(am); zen = m(zen); }
    const sv = si * (1 - d * .94) * lerp(1, .55, smooth(.6, 1, w.cover));
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 5.5);
    const fl = this.flash * (.6 + .4 * Math.sin(U.uTime.value * 90));
    const u = this.uni; u.uZen.value.fromArray(zen); u.uHor.value.fromArray(hor); u.uAm.value.fromArray(am); u.uSunC.value.fromArray(sc).multiplyScalar(si);
    u.uCover.value = w.cover; u.uDark.value = d; u.uFlash.value = fl; u.uTint.value.fromArray(w.tint); u.uTintK.value = tk; u.uAur.value = w.aurora * (.25 + .75 * night); u.uNite.value = night * (1 - d);
    u.uWd.value.x += Math.cos(w.dir) * -w.wind * dt * .00035; u.uWd.value.y += Math.sin(w.dir) * -w.wind * dt * .00035;
    U.uSunDir.value.copy(dir); U.uSunCol.value.fromArray(sc).multiplyScalar(sv); U.uAmb.value.fromArray(am).addScalar(fl * .55);
    const fc = mix3(hor, am, .25).map((v, q) => v * .92 + [.5, .55, .65][q] * fl * .12); if (w.dust > .01) { const L = (fc[0] + fc[1] + fc[2]) / 3; fc.forEach((v, q) => fc[q] = lerp(v, L * [1.35, .92, .55][q], w.dust * .9)); }
    if (w.ash > .01) fc.forEach((v, q) => fc[q] = v * (1 - w.ash * .52)); U.uFogCol.value.fromArray(fc); U.uFogD.value = .00036 * Math.pow(w.fog, 1.25);
    U.uNight.value = smooth(8, -3, e) * 1 + d * .55 * (1 - night) * smooth(30, 0, e) + smooth(.7, 1, d) * .3; U.uNight.value = clamp(U.uNight.value);
    U.uRain.value = w.rain; U.uWind.value.set(Math.cos(w.dir) * w.wind, 0, Math.sin(w.dir) * w.wind); U.uWaveA.value = w.waves;
    this.dome.material.uniforms.uHz.value = clamp((w.fog - 2) * .16);
    this.scene.fog.color.setRGB(fc[0], fc[1], fc[2]); this.scene.fog.density = U.uFogD.value;
    // Lights
    this.sun.color.setRGB(...sc); this.sun.intensity = sv * 1.05 + fl * 2.2; this.hemi.color.setRGB(...am); this.hemi.groundColor.setRGB(am[0] * .42, am[1] * .38, am[2] * .30); this.hemi.intensity = 1.7 + fl * 3;
    const ext = clamp(dist * .95, 70, 860), tx = ext * 2 / (this.sun.shadow.mapSize.x || 1024);
    const s = this.sun, q = new THREE.Vector3().copy(focus); s.position.copy(dir).multiplyScalar(1500); s.target.position.set(0, 0, 0); s.updateMatrixWorld(); s.target.updateMatrixWorld();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize(), up = new THREE.Vector3().crossVectors(dir, right);
    const a = Math.round(q.dot(right) / tx) * tx, b = Math.round(q.dot(up) / tx) * tx, c = q.dot(dir);
    q.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(dir, c); s.target.position.copy(q); s.position.copy(q).addScaledVector(dir, 1300);
    const cam = s.shadow.camera; if (cam.right !== ext) { cam.left = cam.bottom = -ext; cam.right = cam.top = ext; cam.near = 60; cam.far = 2700; cam.updateProjectionMatrix(); s.shadow.normalBias = clamp(ext / 700, .06, .9); }

    // Repaint the sky every other frame, refresh reflections now and then.
    if (frame % 2 === 0 || frame < 4 || fl > 0) { this.cur ^= 1; this.q.material = this.paint; this.r.setRenderTarget(this.rt[this.cur]); this.r.render(this.qs, this.qc); U.tSky.value = this.rt[this.cur].texture; }
    this.envT += dt; if (this.envT > (frame < 8 ? 0 : 1.6)) {
      this.envT = 0; const e2 = this.env.uniforms.uG.value; e2.fromArray(am).multiplyScalar(.30).addScaledVector(U.uSunCol.value, .035);
      this.q.material = this.env; this.r.setRenderTarget(this.eq); this.r.render(this.qs, this.qc); this.r.setRenderTarget(null);
      this.envRT = this.pm.fromEquirectangular(this.eq.texture, this.envRT); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = .85;
    }
    this.r.setRenderTarget(null);
  }
}
