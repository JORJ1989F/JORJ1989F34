// Force Majeure - shallow-water simulation plus the ocean surface shader.
// Water really flows: it runs up beaches, fills streets, pushes cars and drains back to sea.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { view } from './cull.js';
import { DOM, HALF, HN, HS, SN, SC, clamp, smooth } from './util.js';
import { HEIGHT_GLSL } from './terrain.js';
import { SKY_GLSL } from './sky.js';

const N = SN, NN = N * N, G = 9.81, RATE = 2.3;
const DRAG = Float64Array.from({ length: 2400 }, (_, i) => ((i + .5) / 8) ** (-7 / 3)); // bed friction by depth, looked up for deep water

export class Water {
  constructor(terrain) {
    this.t = terrain;
    this.b = new Float32Array(NN); this.h = new Float32Array(NN); this.qx = new Float32Array(NN); this.qz = new Float32Array(NN);
    this.K = new Float32Array(NN); this.foam = new Float32Array(NN); this.u = new Float32Array(NN); this.v = new Float32Array(NN);
    this.blocked = new Uint8Array(NN); this.tx = [0, 1].map(() => { const t = new THREE.DataTexture(new Float32Array(NN * 4), N, N, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; return t; }); this.cur = 0; this.tex = this.tx[0]; this.half = false; this.acc = 0; this.sd = 0; this.blend = 1;
    this.level = 0; this.target = 0; this.waves = []; this.active = false; this.idle = 0; this.sources = []; this.rain = 0; this.maxLand = 0; this.energy = 0;
    this.bedVersion = -1; this.reset();
  }
  bed() {
    const t = this.t; this.bedVersion = t.version;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const q = (j * 2 + 1) * HS + i * 2 + 1; this.b[j * N + i] = t.h[q] + (this.blocked[j * N + i] ? 40 : 0);
    }
  }
  reset() {
    this.bed(); this.level = this.target = 0; this.waves.length = 0; this.sources.length = 0; this.rain = 0; this.active = false; this.maxLand = 0;
    for (let k = 0; k < NN; k++) { this.h[k] = Math.max(0, -this.b[k]); this.qx[k] = this.qz[k] = this.foam[k] = this.u[k] = this.v[k] = 0; }
    // Low ground away from the sea stays dry.
    this.half = false; this.acc = 0; this.blend = 1; this.pack(true);
  }
  wake() { this.active = true; this.idle = 0; }
  // A long wave from outside the map. dir is its heading.
  addWave(o) { this.waves.push({ dx: o.dx, dz: o.dz, s: -(o.start || 1350), A: o.amp, w: o.width || 70, n: o.crests || 3, tr: o.trough ?? .4, t: 0 }); this.wake(); }
  static shape(w, x, z) {
    const xi = (x * w.dx + z * w.dz - w.s) / w.w; let y = -w.tr * Math.exp(-((xi - 2.4) ** 2) / 1.7), a = 1;
    for (let i = 0; i < w.n; i++) { y += a * Math.exp(-((xi + i * 3.4) ** 2)); a *= .62; }
    return y * w.A;
  }
  far(x, z) { let y = this.level; for (const w of this.waves) y += Water.shape(w, x, z); return y; }
  splash(x, z, r, dh) {
    this.wake();
    const c = (x + HALF) / SC, d = (z + HALF) / SC, R = r / SC;
    for (let j = Math.max(1, d - R | 0); j <= Math.min(N - 2, d + R); j++) for (let i = Math.max(1, c - R | 0); i <= Math.min(N - 2, c + R); i++) {
      const e = Math.hypot(i + .5 - c, j + .5 - d) / R; if (e >= 1) continue; const k = j * N + i; if (this.h[k] < .3 && dh < 0) continue;
      this.h[k] = Math.max(0, this.h[k] + dh * (1 - e * e)); this.foam[k] = Math.max(this.foam[k], 1 - e * .5);
    }
  }
  idx(x, z) { return clamp((z + HALF) / SC | 0, 0, N - 1) * N + clamp((x + HALF) / SC | 0, 0, N - 1); }
  depth(x, z) { return this.h[this.idx(x, z)]; }
  surface(x, z) { const k = this.idx(x, z); return this.h[k] > .06 ? this.b[k] + this.h[k] : -999; }
  update(dt) {
    this.level += clamp(this.target - this.level, -dt * .30, dt * .30);
    if (Math.abs(this.level) > .02 || this.sources.length || this.rain > .02 || this.waves.length) this.wake();
    if (!this.active) { if (this.half) this.finish(); if (this.bedVersion !== this.t.version) this.bed(); return; }
    // At a good frame rate each step is shared between two frames, and the surface shown glides from one step to the next.
    this.acc += dt; if (this.half) this.finish(); else if (dt <= .034) { if (this.bedVersion !== this.t.version) this.bed(); this.sd = clamp((this.acc + dt) * RATE, 0, .16); this.acc = -dt; this.push(this.sd); this.flow(this.sd); this.half = true; } else { if (this.bedVersion !== this.t.version) this.bed(); this.sd = clamp(this.acc * RATE, 0, .16); this.acc = 0; this.push(this.sd); this.flow(this.sd); this.finish(true); }
    this.blend = this.half ? 1 : dt <= .034 ? .5 : 1; // how far between the last two steps the surface is shown
    if (!this.waves.length && Math.abs(this.level) < .02 && !this.sources.length && this.rain < .02 && this.energy < .02 && this.maxLand < .1) this.idle += dt; else this.idle = 0;
    if (this.idle > 4) this.active = false;
  }
  finish(both) { this.half = false; this.settle(this.sd); this.pack(both); if (both) this.acc = 0; }
  // Waves, bursting rivers and rain on the hills
  push(sd) {
    for (const w of this.waves) { w.s += 20.6 * sd; w.t += sd; } this.waves = this.waves.filter(w => w.s < 1500 + w.w * w.n * 3.4); const { b, h, blocked } = this;
    for (const s of this.sources) {
      const c = (s.x + HALF) / SC | 0, d = (s.z + HALF) / SC | 0, R = Math.ceil(s.r / SC);
      for (let j = Math.max(1, d - R); j <= Math.min(N - 2, d + R); j++) for (let i = Math.max(1, c - R); i <= Math.min(N - 2, c + R); i++) if (!blocked[j * N + i]) h[j * N + i] += s.rate * sd;
    }
    if (this.rain > .02) { const a = this.rain * sd * .012; for (let k = 0; k < NN; k++) if (b[k] > 0 && !blocked[k]) h[k] += a; }
  }
  // First half of a step: how much water crosses each edge, and never more than a cell holds
  flow(dt) {
    const { b, h, qx, qz, K } = this, gd = G * dt / SC, fs = G * .0011 * dt, fl = G * .0052 * dt, c = dt / SC;
    for (let j = 0; j < N - 1; j++) {
      const s = j * N, e = s + N - 1; let bk = b[s], hk = h[s], ql = 0;
      for (let k = s; k < e; k++) {
        const bm = b[k + 1], hm = h[k + 1], n = k + N, bn = b[n], hn = h[n]; let x = 0, z = 0;
        if (hk > .015 || hm > .015 || hn > .015) {
          const Hk = bk + hk, fr = bk > .8 ? fl : fs, H = bm + hm, d = (Hk > H ? Hk : H) - (bk > bm ? bk : bm);
          if (d > .015) { x = qx[k] + gd * d * (Hk - H); const a = x < 0 ? -x : x; if (a > 1e-4) x /= 1 + fr * a * (d < 6 ? 1 / (d * d * Math.cbrt(d)) : DRAG[d * 8 | 0] || 0); const l = d * 24; if (x > l) x = l; else if (x < -l) x = -l; }
          const Hn = bn + hn, g = (Hk > Hn ? Hk : Hn) - (bk > bn ? bk : bn);
          if (g > .015) { z = qz[k] + gd * g * (Hk - Hn); const a = z < 0 ? -z : z; if (a > 1e-4) z /= 1 + fr * a * (g < 6 ? 1 / (g * g * Math.cbrt(g)) : DRAG[g * 8 | 0] || 0); const l = g * 24; if (z > l) z = l; else if (z < -l) z = -l; }
        }
        qx[k] = x; qz[k] = z;
        if (j > 0 && k > s) { const u = qz[k - N], o = ((x > 0 ? x : 0) + (z > 0 ? z : 0) - (ql < 0 ? ql : 0) - (u < 0 ? u : 0)) * c; K[k] = o > hk ? hk / o : 1; }
        ql = x; bk = bm; hk = hm;
      }
      if (j > 0) { const k = e, u = qz[k - N], o = ((qx[k] > 0 ? qx[k] : 0) + (qz[k] > 0 ? qz[k] : 0) - (ql < 0 ? ql : 0) - (u < 0 ? u : 0)) * c; K[k] = o > h[k] ? h[k] / o : 1; }
    }
    { const s = (N - 1) * N; for (let k = s + 1; k < s + N; k++) { const l = qx[k - 1], u = qz[k - N], o = ((qx[k] > 0 ? qx[k] : 0) + (qz[k] > 0 ? qz[k] : 0) - (l < 0 ? l : 0) - (u < 0 ? u : 0)) * c; K[k] = o > h[k] ? h[k] / o : 1; } }
  }
  // Second half: move it, then work out speed and foam
  settle(dt) {
    const { b, h, qx, qz, K, foam, u: Us, v: Vs, blocked } = this, c = dt / SC, idt = 1 / dt, dec = Math.exp(-dt * .85), GI = 1 / G; let en = 0, ml = 0;
    for (let j = 1; j < N - 1; j++) {
      let k = j * N + 1, l = qx[k - 1], Kl = K[k - 1], Kk = K[k];
      for (const e = j * N + N - 1; k < e; k++) {
        const Kr = K[k + 1], h0 = h[k]; let r = qx[k], d = qz[k], u = qz[k - N]; const l0 = r;
        if (r === 0 && l === 0 && d === 0 && u === 0) { Us[k] = Vs[k] = 0; const f = foam[k]; if (f > 0) foam[k] = f < .002 ? 0 : f * dec; if (h0 > ml && b[k] > 1.2 && !blocked[k]) ml = h0; l = l0; Kl = Kk; Kk = Kr; continue; }
        r *= r > 0 ? Kk : Kr; const L = l * (l > 0 ? Kl : Kk); d *= d > 0 ? Kk : K[k + N]; u *= u > 0 ? K[k - N] : Kk;
        let v = h0 + c * (L + u - r - d); if (v < 0) v = 0; h[k] = v;
        const Di = v > .25 ? 1 / v : 4, U = (r + L) * .5 * Di, V = (d + u) * .5 * Di; Us[k] = U; Vs[k] = V;
        const sp = U * U + V * V, br = (v - h0) * idt; let f = foam[k] * dec; if (v > .04) { const x = (sp * GI * Di - .62) * .55 + (br > 1.6 ? (br - 1.6) * .22 : 0); if (x > 0) f += x * dt * 1.6; } foam[k] = f > .85 ? .85 : f;
        if (sp * v > en) en = sp * v; if (v > ml && b[k] > 1.2 && !blocked[k]) ml = v; l = l0; Kl = Kk; Kk = Kr;
      }
    }
    this.energy = en; this.maxLand = ml; if (!(en < 1e7) || !(ml < 400)) { this.level = 0; this.waves.length = this.sources.length = 0; this.rain = 0; for (let k = 0; k < NN; k++) { h[k] = Math.max(0, -b[k]); qx[k] = qz[k] = foam[k] = this.u[k] = this.v[k] = 0; } this.energy = this.maxLand = 0; }
    // Open edges follow the far ocean.
    const calm = !this.waves.length, lv = this.level; for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) {
      const k = q === 0 ? r * N + i : q === 1 ? (N - 1 - r) * N + i : q === 2 ? i * N + r : i * N + N - 1 - r; if (b[k] > -1) continue; if (calm) { h[k] = Math.max(0, lv - b[k]); continue; } const x = (k % N + .5) * SC - HALF, z = ((k / N | 0) + .5) * SC - HALF; h[k] = Math.max(0, this.far(x, z) - b[k]);
    }
  }
  // Writes the surface for the graphics card. Two textures take turns, so the last step stays available to blend from.
  pack(both) {
    const { b, h, foam, u: Us, v: Vs } = this; this.cur ^= 1; const t = this.tx[this.cur], data = t.image.data;
    for (let j = 0; j < N; j++) for (let i = 0, k = j * N, q = k * 4; i < N; i++, k++, q += 4) {
      const hk = h[k]; let e = -60; if (hk > .03) { e = b[k] + hk; const u = Us[k], v = Vs[k]; data[q + 2] = Math.min(1, (u !== 0 || v !== 0 ? Math.sqrt(u * u + v * v) * .09 : 0) + (b[k] > 1 ? .45 : 0)); }
      else { data[q + 2] = 0; if (i > 0 && j > 0 && i < N - 1 && j < N - 1) { if (h[k - 1] > .03 || h[k + 1] > .03 || h[k - N] > .03 || h[k + N] > .03 || h[k - N - 1] > .03 || h[k - N + 1] > .03 || h[k + N - 1] > .03 || h[k + N + 1] > .03) { let s = 0, n = 0; for (let y = -N; y <= N; y += N) for (let x = -1; x < 2; x++) { const m = k + y + x; if (h[m] > .03) { s += b[m] + h[m]; n++; } } e = s / n; } } }
      data[q] = e; data[q + 1] = foam[k]; data[q + 3] = hk;
    }
    t.needsUpdate = true; this.tex = t; if (both) { const o = this.tx[this.cur ^ 1]; o.image.data.set(data); o.needsUpdate = true; }
  }
}

const WAVES = /* glsl */`
uniform vec4 uTsA[4]; uniform vec4 uTsB[4]; uniform float uTime,uSea,uWaveA; uniform vec3 uWind; uniform highp sampler2D tWater,tWasW;uniform float uStepW;
float farSea(vec2 p){float y=uSea;for(int i=0;i<4;i++){if(uTsA[i].w==0.)continue;float x=(dot(p,uTsA[i].xy)-uTsA[i].z)/uTsB[i].x;float e=-uTsB[i].z*exp(-(x-2.4)*(x-2.4)/1.7),a=1.;
 for(int k=0;k<6;k++){if(float(k)>=uTsB[i].y)break;float q=x+float(k)*3.4;e+=a*exp(-q*q);a*=.62;}y+=e*uTsA[i].w;}return y;}
vec4 wTex(vec2 p){vec2 g=clamp((p/${DOM}.+.5)*${SN}.-.5,0.,${SN - 1.01});ivec2 i=ivec2(g);vec2 f=fract(g);
 vec4 a=mix(mix(texelFetch(tWater,i,0),texelFetch(tWater,i+ivec2(1,0),0),f.x),mix(texelFetch(tWater,i+ivec2(0,1),0),texelFetch(tWater,i+ivec2(1,1),0),f.x),f.y);if(uStepW<.99){vec4 b=mix(mix(texelFetch(tWasW,i,0),texelFetch(tWasW,i+ivec2(1,0),0),f.x),mix(texelFetch(tWasW,i+ivec2(0,1),0),texelFetch(tWasW,i+ivec2(1,1),0),f.x),f.y);if(b.x>-30.&&a.x>-30.)a=mix(b,a,uStepW);}return a;}
float inDom(vec2 p){vec2 a=abs(p);return 1.-smoothstep(${HALF - 24}.,${HALF - 9}.,max(a.x,a.y));}`;

const VS = /* glsl */`
${WAVES} ${HEIGHT_GLSL}
varying vec3 vW; varying vec3 vN; varying vec4 vS; varying float vCrest;
float gx(float s){float a=abs(s);float t=max(a-.72,0.)/.28;return sign(s)*(min(a/.72,1.)*${HALF}.+t*300.+t*t*t*8800.);}
void main(){
 vec2 p=vec2(gx(position.x),gx(position.z)); float k=inDom(p); vec4 s=vec4(farSea(p),0.,0.,44.);
 if(k>0.)s=mix(s,wTex(p),k);
 float dep=k>0.?s.a:44.; float at=smoothstep(.4,14.,dep)*(1.-.75*smoothstep(1500.,6000.,length(p)));
 vec3 o=vec3(p.x,s.r,p.y); vec3 n=vec3(0.,1.,0.); float wd=atan(uWind.z,uWind.x+.0001); float cr=0.;
 for(int i=0;i<9;i++){float f=float(i);float a=wd+(fract(sin(f*12.98+1.)*437.5)-.5)*(1.1+f*.16);vec2 d=vec2(cos(a),sin(a));float L=128.*pow(.69,f);float w=6.2832/L;float A=uWaveA*.82*pow(.70,f)*at;
  float ph=w*dot(d,p)-sqrt(9.8*w)*uTime*1.15+f*2.1;float q=.82;o.xz-=d*q*A*sin(ph);o.y+=A*cos(ph);n.xz+=d*w*A*sin(ph);n.y-=q*w*A*cos(ph)*.5;cr+=cos(ph)*pow(.74,f)*.86;}
 float e=6.; vec2 g=vec2(0.); if(k>.5)g=vec2(wTex(p-vec2(e,0.)).r-wTex(p+vec2(e,0.)).r,wTex(p-vec2(0.,e)).r-wTex(p+vec2(0.,e)).r)/(2.*e); else g=vec2(farSea(p-vec2(e,0.))-farSea(p+vec2(e,0.)),farSea(p-vec2(0.,e))-farSea(p+vec2(0.,e)))/(2.*e);
 n.xz+=clamp(g,-1.2,1.2)*step(.03,s.a);
 vW=o; vN=normalize(n); vS=s; vCrest=cr*at; gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);
}`;
const FS = /* glsl */`
${HEIGHT_GLSL} ${SKY_GLSL}
varying vec3 vW; varying vec3 vN; varying vec4 vS; varying float vCrest;
uniform sampler2D tRip,tSand,tRock; uniform vec3 uSunDir,uSunCol,uAmb,uFogCol,uBloom; uniform float uFogD,uTime,uFreeze,uRain,uWaveA,uWindS; uniform vec2 uWindN; uniform vec4 uMark; uniform vec3 uMarkC;
// Ripples run across the wind: long crests, short from front to back
vec2 rip(vec2 p,float s,vec2 o,vec2 d){vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x))*.52);vec2 n=texture2D(tRip,q*s+o).rg-.5;n.y*=.52;return n.x*d+n.y*vec2(-d.y,d.x);}
// Plates of drifting ice: distance to the nearest crack, and a number for each plate
vec4 floes(vec2 x,float k){vec2 n=floor(x),f=fract(x),mg,mr;float md=8.,id=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),h=fract(sin(vec2(dot(n+g,vec2(127.1,311.7)),dot(n+g,vec2(269.5,183.3))))*43758.5453);vec2 r=g+h*.9-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=fract(h.x*17.3+h.y*5.1);}}
 md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),h=fract(sin(vec2(dot(n+g,vec2(127.1,311.7)),dot(n+g,vec2(269.5,183.3))))*43758.5453);vec2 r=g+h*.9-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return vec4(md,id,0.,0.);}
void main(){
 vec2 p=vW.xz; bool dom=max(abs(p.x),abs(p.y))<${HALF}.; float bed=dom?terrainH(p):-44.; float dep=vW.y-bed; if(dep<.015)discard;
 vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
 float t=uTime; vec2 da=dot(uWindN,uWindN)>.5?uWindN:vec2(.8,.6),db=normalize(da+vec2(-da.y,da.x)*.45),dc=normalize(da-vec2(-da.y,da.x)*.6);vec2 w1=rip(p,.019,vec2(-t*.012,.0),da),w2=rip(p,.049,vec2(-t*.022,.3),db),w3=rip(p,.14,vec2(-t*.05,.6),dc),w4=rip(p,.0058,vec2(-t*.004,.1),dc);
 float cho=.55+uWaveA*.35; vec2 dn=(w1*1.05+w2*.75+w3*.55*smoothstep(420.,40.,dist)+w4*1.1)*cho*(.75+.5*texture2D(tRip,p*.0023+t*.0011).b); dn*=mix(1.,.12,uFreeze)*(1.-smoothstep(300.,5000.,dist)*.6)*smoothstep(.0,.5,dep);
 if(uRain>.05&&dist<220.){vec2 q=p*1.6;vec2 i=floor(q);float r=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);float a=fract(t*1.6+r);vec2 c=fract(q)-.5;float d=length(c);dn+=normalize(c+.001)*sin((d-a*.5)*40.)*smoothstep(.12,.0,abs(d-a*.5))*(1.-a)*.8*uRain*step(r,uRain);}
 vec3 N=normalize(vN+vec3(dn.x,0.,dn.y)); if(dot(N,V)<.02)N=normalize(N+V*(.03-dot(N,V)));
 float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); F=min(F,.9);
 vec3 R=reflect(-V,N); R.y=abs(R.y)+.015+.13*smoothstep(150.,3500.,dist); R=normalize(R); vec3 sky=skyTex(R);
 float mud=smoothstep(.25,.75,vS.b); float shal=exp(-dep*.13);
 vec3 light=uSunCol*max(uSunDir.y,.0)*.55+uAmb;
 vec3 body=mix(vec3(.0035,.0175,.0285),vec3(.026,.108,.100),shal); body=mix(body,vec3(.105,.080,.052)*(.8+.4*texture2D(tRip,p*.02).b),mud); body=mix(body,uBloom,step(.001,uBloom.r+uBloom.g+uBloom.b)*.75);
 body+=vec3(.012,.085,.070)*pow(max(vCrest,0.)*.3,2.)*(1.-mud)*(.25+max(dot(V,-uSunDir)*.5+.5,0.));
 body*=light*1.25; vec3 c=mix(body,sky,F);
 vec3 H=normalize(V+uSunDir); float nh=max(dot(N,H),0.); float sp=pow(nh,1100.)*11.+pow(nh,160.)*.42; c+=uSunCol*sp*step(0.,uSunDir.y)*(1.-uFreeze*.7);
 float fn=texture2D(tRip,p*.034+w1*.16+t*.006).b*.62+texture2D(tRip,p*.12-w2*.1-t*.012).a*.34+texture2D(tRip,p*.41+t*.02).b*.16;
 float ed=(1.-smoothstep(.0,1.1+uWaveA*.8,dep+sin(t*.9+p.x*.05+p.y*.043)*.35))*.75*(1.-smoothstep(.18,.42,vS.b)*.88); float cap=smoothstep(1.5,3.4,vCrest*min(uWaveA,2.2))*.9;
 float f0=clamp(vS.g*1.25*(dom?1.:0.)+ed+cap,0.,1.); float fm=smoothstep(.98-f0*.78,1.18-f0*.62,fn+.06)*smoothstep(.04,.30,f0); fm*=smoothstep(.02,.14,dep);
 if(uWindS>16.){vec2 ws=vec2(dot(p,uWindN),dot(p,vec2(-uWindN.y,uWindN.x)));float sk=texture2D(tRip,ws*vec2(.0045,.052)+vec2(-t*.05,0.)).b*.6+texture2D(tRip,ws*vec2(.013,.17)+vec2(-t*.11,0.)).b*.4;fm=max(fm,smoothstep(.56,.74,sk)*smoothstep(16.,48.,uWindS)*.55*smoothstep(1.,6.,dep));}
 vec3 fc=mix(vec3(.46,.50,.52),vec3(.26,.21,.155),mud*.85)*light*(.55+.6*fn); c=mix(c,fc,fm*.93);
 float al=clamp(1.-exp(-dep*(mix(.33,1.9,mud)))+F*.8+fm,0.,1.); al=max(al,smoothstep(5.,30.,dep));
 if(uFreeze>.01){vec4 vo=floes(p*.036+w4*.8,uFreeze);float sz=smoothstep(.02,.07,vo.x-(1.-uFreeze)*.10);float ice=max(sz*step(vo.y,uFreeze*1.55),smoothstep(.8,1.,uFreeze)*.96);{vec4 v2=floes(p*.15+w4*3.+9.,uFreeze);ice=max(ice,smoothstep(.05,.12,v2.x)*step(v2.y,uFreeze*.9)*.85);}float ck=texture2D(tRock,p*.018).a;vec3 ic=mix(vec3(.34,.50,.58),mix(vec3(.62,.70,.75),vec3(.80,.85,.90),texture2D(tSand,p*.05).b),smoothstep(.03,.16,vo.x+.02))*(.86+.24*fract(vo.y*7.3))*light*.92;ic*=.88+.16*ck;c=mix(c,mix(ic,sky,F*.4),ice*.93);al=mix(al,1.,ice);}
 if(uMark.w>0.){float md=length(p-uMark.xy),px=fwidth(md)*1.5;c+=uMarkC*(1.-smoothstep(px,px*2.,abs(md-uMark.z)))*uMark.w*2.;}
 al=max(al,smoothstep(500.,2200.,dist));
 gl_FragColor=vec4(c,al);
}`;

export function waterMesh(water, terrain, tex, U) {
  const M = 400, pos = new Float32Array((M + 1) ** 2 * 3), idx = new Uint32Array(M * M * 6);
  let n = 0; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) { pos[n++] = i / M * 2 - 1; pos[n++] = 0; pos[n++] = j / M * 2 - 1; }
  const W = 20, Q = M / W, per = Q * Q * 6; n = 0; for (let tj = 0; tj < W; tj++) for (let ti = 0; ti < W; ti++) for (let j = tj * Q; j < (tj + 1) * Q; j++) for (let i = ti * Q; i < (ti + 1) * Q; i++) { const a = j * (M + 1) + i; idx[n++] = a; idx[n++] = a + M + 1; idx[n++] = a + 1; idx[n++] = a + 1; idx[n++] = a + M + 1; idx[n++] = a + M + 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const A = [0, 1, 2, 3].map(() => new THREE.Vector4()), B = [0, 1, 2, 3].map(() => new THREE.Vector4(1, 0, 0, 0));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor, // alpha 0 marks a mirror for the reflection pass
    uniforms: {
      tHeight: { value: terrain.tHeight }, tWater: { value: water.tex }, tWasW: { value: water.tex }, uStepW: { value: 1 }, tRip: { value: tex.ripple }, tSand: { value: tex.sand }, tRock: { value: tex.rock }, tSky: U.tSky,
      uTsA: { value: A }, uTsB: { value: B }, uTime: U.uTime, uSea: { value: 0 }, uWaveA: U.uWaveA, uWind: U.uWind, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uAmb: U.uAmb,
      uFogCol: U.uFogCol, uFogD: U.uFogD, uFreeze: U.uFreeze, uRain: U.uRain, uMark: U.uMark, uMarkC: U.uMarkC, uBloom: U.uBloom, uWindS: { value: 0 }, uWindN: { value: new THREE.Vector2(1, 0) }
    }
  }), m = new THREE.Mesh(g, [mat]);
  // The sea is cut into 400 patches. Those out of view, and those over dry land, are not drawn at all.
  const gx = s => { const a = Math.abs(s), t = Math.max(a - .72, 0) / .28; return Math.sign(s) * (Math.min(a / .72, 1) * HALF + t * 300 + t * t * t * 8800); }, box = [], wet = new Uint8Array(W * W).fill(1); for (let k = 0; k < W; k++) box.push([gx(k / W * 2 - 1), gx((k + 1) / W * 2 - 1)]); let seenV = -1, wetV = -1, tick = 0;
  const dry = () => { const c = v => (v + HALF) / SC; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const [x0, x1] = box[i], [z0, z1] = box[j]; let on = 0; if (x0 < -HALF + 30 || z0 < -HALF + 30 || x1 > HALF - 30 || z1 > HALF - 30) on = 1; else { const a = Math.max(0, Math.floor(c(x0)) - 2), b = Math.min(N - 1, Math.ceil(c(x1)) + 2), e = Math.max(0, Math.floor(c(z0)) - 2), f = Math.min(N - 1, Math.ceil(c(z1)) + 2); for (let y = e; y <= f && !on; y++) for (let x = a; x <= b; x++) if (water.h[y * N + x] > .03) { on = 1; break; } } if (wet[j * W + i] !== on) { wet[j * W + i] = on; seenV = -1; } } };
  const cull = () => {
    if (tick++ % 10 === 0 && (water.active || wetV !== water.bedVersion || tick < 40)) { wetV = water.bedVersion; dry(); } if (seenV === view.v) return; seenV = view.v; g.clearGroups(); let from = -1; const end = k => { if (from >= 0) g.addGroup(from * per, (k - from) * per, 0); from = -1; };
    const P = view.p; for (let k = 0; k < W * W; k++) { const [x0, x1] = box[k % W], [z0, z1] = box[k / W | 0]; let on = wet[k]; if (on) for (let q = 0; q < 16; q += 4) if (P[q] * (P[q] > 0 ? x1 : x0) + P[q + 1] * (P[q + 1] > 0 ? 260 : -70) + P[q + 2] * (P[q + 2] > 0 ? z1 : z0) + P[q + 3] < 0) { on = 0; break; } if (on && from < 0) from = k; else if (!on) end(k); if (k % W === W - 1) end(k + 1); } m.visible = g.groups.length > 0;
  };
  m.frustumCulled = false; m.renderOrder = 1;
  m.userData.sync = () => {
    cull(); mat.uniforms.tWater.value = water.tex; mat.uniforms.tWasW.value = water.tx[water.cur ^ 1]; mat.uniforms.uStepW.value = water.blend; mat.uniforms.uSea.value = water.level; const wv = U.uWind.value, ws = Math.hypot(wv.x, wv.z) || 1; mat.uniforms.uWindS.value = ws; mat.uniforms.uWindN.value.set(wv.x / ws, wv.z / ws);
    const lag = 20.6 * water.sd * (water.half ? 1 : 1 - water.blend); for (let i = 0; i < 4; i++) { const w = water.waves[i]; if (w) { A[i].set(w.dx, w.dz, w.s - lag, w.A); B[i].set(w.w, w.n, w.tr, 0); } else A[i].w = 0; }
  };
  return m;
}
