// Force Majeure - the island: height field, erosion, surface state and the ground shader.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { DOM, HALF, HN, HS, HC, GX, GZ, BL, NBX, NBZ, RNG, clamp, lerp, smooth, noise2, fbm, polyDist } from './util.js';
import { MAP, VOLC, ROADS, setPeak } from './maps.js';

const box = (x, z, cx, cz, hx, hz, r) => {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};
export const townMask = (x, z) => smooth(46, 4, box(x, z, 180, 150, 252, 224, 20));

export class Terrain {
  constructor() {
    this.h = new Float32Array(HS * HS); this.h0 = null;
    this.state = new Uint8Array(HN * HN * 4); this.state2 = new Uint8Array(HN * HN * 4);
    this.region = new Uint8Array(HN * HN * 4);
    this.road = new Uint16Array(HN * HN * 2);
    this.generate();
    this.h0 = this.h.slice();
    const tex = (d, n, f, t, l) => {
      const x = new THREE.DataTexture(d, n, n, f, t);
      x.minFilter = x.magFilter = l ? THREE.LinearFilter : THREE.NearestFilter; x.needsUpdate = true; return x;
    };
    this.tHeight = tex(this.h, HS, THREE.RedFormat, THREE.FloatType, false);
    this.tState = tex(this.state, HN, THREE.RGBAFormat, THREE.UnsignedByteType, true);
    this.tState2 = tex(this.state2, HN, THREE.RGBAFormat, THREE.UnsignedByteType, true);
    this.tRegion = tex(this.region, HN, THREE.RGBAFormat, THREE.UnsignedByteType, true);
    this.tRoad = tex(this.road, HN, THREE.RGFormat, THREE.HalfFloatType, true);
    this.dirtyH = this.dirtyS = this.dirtyS2 = false; this.version = 0;
  }

  generate() {
    const h = this.h, coarse = new Float32Array(HS * HS), rock = new Float32Array(HS * HS), ice = MAP.ice ? new Float32Array(HS * HS) : null, M = MAP;
    for (let j = 0; j < HS; j++) for (let i = 0; i < HS; i++) {
      const x = i * HC - HALF, z = j * HC - HALF, k = j * HS + i, q = M.shape(x, z, townMask(x, z)), e = Math.max(Math.abs(x), Math.abs(z));
      h[k] = q[0]; coarse[k] = q[1]; rock[k] = M.id === 'island' ? q[2] : q[2] * smooth(HALF - 12, HALF - 90, e); if (ice) ice[k] = q[3];
    }
    this.erode(rock);
    let top = null; this.top = 0;
    // Smooth town plain, river, lake and roads are cut after erosion.
    const roads = ROADS.map(pts => {
      let s = pts.map(p => this.raw(p[0], p[1]));
      for (let n = 0; n < 40; n++) s = s.map((v, i) => i && i < s.length - 1 ? (s[i - 1] + v * 2 + s[i + 1]) / 4 : v);
      let acc = 0; const len = pts.map((p, i) => i ? acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0);
      return { pts, s, len };
    });
    for (let j = 0; j < HS; j++) for (let i = 0; i < HS; i++) {
      const x = i * HC - HALF, z = j * HC - HALF, k = j * HS + i, tm = townMask(x, z);
      const plain = lerp(M.plain[0], M.plain[1], smooth(250, -80, z));
      if (coarse[k] > 0) h[k] = lerp(h[k], plain, tm);
      let rd = 1e3, rs = 0, side = 1;
      if (tm < .999 || z < -40) for (const r of roads) {
        const q = polyDist(x, z, r.pts);
        if (q.d < rd) {
          rd = q.d; rs = q.s; side = q.side;
          if (q.d < 26) {
            let m = 0; while (m < r.len.length - 2 && r.len[m + 1] < q.s) m++;
            const ry = lerp(r.s[m], r.s[m + 1], clamp((q.s - r.len[m]) / (r.len[m + 1] - r.len[m] || 1)));
            h[k] = lerp(h[k], Math.max(ry, M.low - .2), smooth(22, 7, q.d) * (1 - tm));
          }
        }
      }
      const riv = M.creekPts ? polyDist(x, z, M.creekPts).d + noise2(x * .05, z * .05) * 3 : 1e3, lake = M.pond ? Math.hypot(x - M.pond[0], z - M.pond[1]) - M.pond[2] + noise2(x * .04, z * .04) * 9 : 1e3;
      const cut = Math.min(riv - (M.creekW || 13), lake);
      if (cut < 26 && h[k] > M.bed) { const bed = M.volc ? M.bed : Math.max(M.bed, h[k] - lerp(17, 5, smooth(16, 60, h[k]))); h[k] = lerp(h[k], bed, smooth(20, -5, cut)); }
      if (h[k] > this.top) { this.top = h[k]; if (Math.abs(x) < 640 && z > -700 && z < 300 && (!ice || ice[k] < .2)) top = [x, z]; }
      if (i < HN && j < HN) {
        const q = j * HN + i, L = coarse[k], hh = h[k], vd = Math.hypot(x - VOLC.x, z - VOLC.z);
        const farm = ice ? ice[k] : M.farm(x, z) * (1 - tm) * smooth(16, 26, cut) * smooth(M.low - .1, M.low + 1.4, hh);
        let f = M.wood(x, z, hh) * (1 - tm) * (ice ? 1 : 1 - farm * (M.id === 'plains' ? 0 : 1)) * smooth(9, 16, rd) * smooth(4, 16, cut);
        if (M.volc && vd < 90) f = 0;
        this.region.set([clamp(L / 80) * 255, farm * 255, clamp(f) * 255, smooth(6, 1.5, hh) * (1 - tm) * 255], q * 4);
        this.road[q * 2] = THREE.DataUtils.toHalfFloat(clamp(rd, 0, 60) * side); this.road[q * 2 + 1] = THREE.DataUtils.toHalfFloat(rs);
      }
    }
    if (top) setPeak(top[0], top[1]);
  }
  raw(x, z) { return this.h[clamp(Math.round((z + HALF) / HC), 0, HN) * HS + clamp(Math.round((x + HALF) / HC), 0, HN)]; }

  // Rain-drop erosion: tens of thousands of drops carve gullies and lay down fans.
  erode(mask) {
    const h = this.h, r = new RNG(21), S = 1 / 26, B = [];
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const w = Math.max(0, 2.4 - Math.hypot(x, y)); if (w) B.push([y * HS + x, w]); }
    const tot = B.reduce((s, b) => s + b[1], 0); B.forEach(b => b[1] /= tot);
    for (let n = 0; n < 62000; n++) {
      let x = r.r(8, HN - 8), y = r.r(8, HN - 8), dx = 0, dy = 0, sp = 1, wa = 1, sed = 0;
      if (mask[(y | 0) * HS + (x | 0)] < .3) continue;
      for (let life = 0; life < 42; life++) {
        const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * HS + i;
        const a = h[k] * S, b = h[k + 1] * S, c = h[k + HS] * S, d = h[k + HS + 1] * S;
        const gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, H = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
        dx = dx * .06 - gx * .94; dy = dy * .06 - gy * .94;
        const l = Math.hypot(dx, dy); if (l < 1e-7) break; dx /= l; dy /= l; x += dx; y += dy;
        if (x < 6 || y < 6 || x > HN - 6 || y > HN - 6) break;
        const i2 = x | 0, j2 = y | 0, u2 = x - i2, v2 = y - j2, q = j2 * HS + i2;
        const H2 = (h[q] * (1 - u2) * (1 - v2) + h[q + 1] * u2 * (1 - v2) + h[q + HS] * (1 - u2) * v2 + h[q + HS + 1] * u2 * v2) * S, dh = H2 - H;
        const cap = Math.max(-dh * sp * wa * 4.2, .008);
        if (sed > cap || dh > 0) {
          const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .3; sed -= dep; const e = dep / S;
          h[k] += e * (1 - u) * (1 - v); h[k + 1] += e * u * (1 - v); h[k + HS] += e * (1 - u) * v; h[k + HS + 1] += e * u * v;
        } else {
          const er = Math.min((cap - sed) * .32, -dh) * mask[k];
          for (const [o, w] of B) h[k + o] -= er * w / S; sed += er;
        }
        sp = Math.sqrt(Math.max(0, sp * sp - dh * 5)); wa *= .985; if (H2 * 26 < -1) break;
      }
    }
  }

  height(x, z) {
    const u = clamp((x + HALF) / HC, 0, HN - .001), v = clamp((z + HALF) / HC, 0, HN - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HS + i, h = this.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + HS] * (1 - a) + h[k + HS + 1] * a) * b;
  }
  height0(x, z) { const h = this.h; this.h = this.h0; const r = this.height(x, z); this.h = h; return r; }
  grad(x, z, out) {
    out.x = (this.height(x + 3, z) - this.height(x - 3, z)) / 6; out.z = (this.height(x, z + 3) - this.height(x, z - 3)) / 6; return out;
  }
  reg(x, z, c) { const i = clamp(((x + HALF) / HC) | 0, 0, HN - 1), j = clamp(((z + HALF) / HC) | 0, 0, HN - 1); return this.region[(j * HN + i) * 4 + c] / 255; }
  st(x, z, c, m = this.state) { const i = clamp(((x + HALF) / HC) | 0, 0, HN - 1), j = clamp(((z + HALF) / HC) | 0, 0, HN - 1); return m[(j * HN + i) * 4 + c] / 255; }

  each(x, z, r, fn) {
    const i0 = clamp(Math.floor((x - r + HALF) / HC), 0, HN), i1 = clamp(Math.ceil((x + r + HALF) / HC), 0, HN);
    const j0 = clamp(Math.floor((z - r + HALF) / HC), 0, HN), j1 = clamp(Math.ceil((z + r + HALF) / HC), 0, HN);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = i * HC - HALF, pz = j * HC - HALF, d = Math.hypot(px - x, pz - z); if (d <= r) fn(j * HS + i, d, px, pz, i, j);
    }
  }
  // Channels 0-3: scorch, heat, ash, mud. 4-7: snow, wet, crack, drought.
  paint(x, z, r, c, amt, rough = .5) {
    const m = c < 4 ? this.state : this.state2, o = c & 3;
    this.each(x, z, r, (k, d, px, pz, i, j) => {
      if (i >= HN || j >= HN) return;
      const f = clamp(1.25 * (1 - d / r) + rough * noise2(px * .11, pz * .11)), q = (j * HN + i) * 4 + o;
      m[q] = clamp(m[q] + amt * f * 255, 0, 255);
    });
    if (c < 4) this.dirtyS = true; else this.dirtyS2 = true;
  }
  set(i, j, c, v) { const m = c < 4 ? this.state : this.state2; m[(j * HN + i) * 4 + (c & 3)] = clamp(v * 255, 0, 255); if (c < 4) this.dirtyS = true; else this.dirtyS2 = true; }
  deform(x, z, r, fn) { this.each(x, z, r, (k, d, px, pz) => { this.h[k] = Math.max(-60, this.h[k] + fn(d, px, pz, this.h[k])); }); this.touch(); }
  crater(x, z, r, depth) {
    this.deform(x, z, r * 1.9, (d, px, pz) => {
      const t = d / r, n = 1 + noise2(px * .07, pz * .07) * .3;
      return t < 1 ? -depth * (1 - t * t) * n + depth * .24 * t * t * n : depth * .24 * n * Math.pow(Math.max(0, 1 - (t - 1) / .9), 2.2);
    });
    this.paint(x, z, r * 1.7, 3, .95, .35);
  }
  touch() { this.dirtyH = true; this.version++; }
  // Each of these is a megabyte for the graphics card, so they take turns instead of all going in one frame
  update() {
    const n = this.turn = ((this.turn || 0) + 1) % 4; if (this.dirtyH && !(n & 1)) { this.tHeight.needsUpdate = true; this.dirtyH = false; }
    if (this.dirtyS && n === 1) { this.tState.needsUpdate = true; this.dirtyS = false; }
    if (this.dirtyS2 && n === 3) { this.tState2.needsUpdate = true; this.dirtyS2 = false; }
  }
  // Let stretched values fade slowly: heat cools, dust settles.
  cool(dt) {
    const s = this.state, n = this._c = ((this._c || 0) + 1) % 4, a = n * HN * HN, b = (n + 1) * HN * HN; let any = false;
    this._acc = (this._acc || 0) + dt; if (n === 0) { this._k = this._acc; this._acc = 0; }
    const f = Math.exp(-(this._k || 0) * .045);
    for (let i = a + 1; i < b; i += 4) if (s[i]) { s[i] = s[i] * f - .35 * Math.random(); any = true; }
    if (any) this.dirtyS = true;
  }
  reset() { this.h.set(this.h0); this.state.fill(0); this.state2.fill(0); this.dirtyS = this.dirtyS2 = true; this.touch(); }
}

// Land beyond the playable square, out to the horizon, made from the same recipe so the join does not show
export function farGrid() {
  if (MAP.id === 'island') return null; const ax = [], n = 66; { const E = HALF - 12; let s = 24, v = E; const out = []; for (let i = 0; i < n; i++) { out.push(v); v += s; s *= 1.062; } for (let i = n - 1; i >= 0; i--) ax.push(-out[i]); for (let v = -E + 24; v < E - 12; v += 24) ax.push(v); ax.push(...out); }
  const N = ax.length, pos = new Float32Array(N * N * 3), reg = new Float32Array(N * N * 2), idx = [], E = HALF - 11;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ax[i], z = ax[j], k = j * N + i, m = Math.max(Math.abs(x), Math.abs(z)); pos[k * 3] = x; pos[k * 3 + 2] = z; if (m < E - 20) continue;
    const q = MAP.shape(x, z, 0); let y = q[0], c = 1e3; if (MAP.creekPts && m < 1900) { c = polyDist(x, z, MAP.creekPts).d - Math.max(MAP.creekW || 13, m * .022); if (c < 40 && y > MAP.bed) y = lerp(y, Math.max(MAP.bed, y - lerp(17, 5, smooth(16, 60, y))), smooth(34, 0, c) * smooth(1900, 1400, m)); }
    reg[k * 2] = MAP.ice ? q[3] : MAP.farm(x, z); reg[k * 2 + 1] = m < 2600 ? clamp(MAP.wood(x, z, y) * smooth(4, 30, c)) : clamp(fbm(x * .0016, z * .0016, 3) * 1.4 + .2) * (MAP.id === 'plains' ? .25 : MAP.id === 'arctic' ? 0 : MAP.id === 'desert' ? .3 : smooth(230, 150, y)); pos[k * 3 + 1] = m < E ? y - 2.5 : y;
  }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { if (Math.max(Math.abs(ax[i]), Math.abs(ax[i + 1])) < E && Math.max(Math.abs(ax[j]), Math.abs(ax[j + 1])) < E) continue; const a = j * N + i; idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aReg', new THREE.BufferAttribute(reg, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export const HEIGHT_GLSL = /* glsl */`
uniform highp sampler2D tHeight;
float terrainH(vec2 p){vec2 g=clamp((p/${DOM}.+.5)*${HN}.,0.,${HN - .01});ivec2 i=ivec2(g);vec2 f=fract(g);
 float a=texelFetch(tHeight,i,0).r,b=texelFetch(tHeight,i+ivec2(1,0),0).r,c=texelFetch(tHeight,i+ivec2(0,1),0).r,d=texelFetch(tHeight,i+ivec2(1,1),0).r;
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`;

const VERT_PARS = /* glsl */`
#ifdef FAR
attribute vec2 aReg; varying vec2 vReg;
#else
attribute vec3 iTile;
#endif
varying vec3 vWP; varying vec3 vWN; uniform vec4 uQuake; uniform float uTime;
${HEIGHT_GLSL}
float hT(ivec2 c){return texelFetch(tHeight,clamp(c,ivec2(0),ivec2(${HN})),0).r;}`;
const VERT_N = /* glsl */`
#ifdef FAR
vec3 objectNormal=normal; vWN=normal; vReg=aReg;
#else
vec2 wp=position.xz+iTile.xy; ivec2 tc=ivec2(floor((wp/${DOM}.+.5)*${HN}.+.5));
float hC=hT(tc);
vec3 wN=normalize(vec3(hT(tc-ivec2(1,0))-hT(tc+ivec2(1,0)),${2 * HC}.,hT(tc-ivec2(0,1))-hT(tc+ivec2(0,1))));
vec3 objectNormal=wN; vWN=wN;
#endif`;
const VERT_P = /* glsl */`
#ifdef FAR
vec3 transformed=position; vWP=transformed;
#else
float qd=length(wp-uQuake.xy); float qA=uQuake.w*smoothstep(uQuake.z,uQuake.z-60.,qd);
vec3 transformed=vec3(wp.x,hC+position.y+sin(qd*.11-uTime*9.)*qA*.32,wp.y); vWP=transformed;
#endif`;

const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
const fragPars = () => { const g = { grass: [[.032, .050, .015], [.108, .122, .042]], dry: [.185, .160, .080], dryAmt: .55, soil: [.115, .088, .055], rock: [[.075, .067, .056], [.27, .245, .205]], sand: [[.34, .26, .155], [.60, .49, .33]], forest: [[.040, .034, .018], [.095, .072, .038]], ...MAP.ground }, f = MAP.field || [74, 48, .3], cf = Math.cos(f[2]).toFixed(4), sf = Math.sin(f[2]).toFixed(4), V = MAP.volc || { x: 9e4, z: 9e4 }; return /* glsl */`
#ifdef FAR
varying vec2 vReg;
#endif
varying vec3 vWP; varying vec3 vWN;
uniform sampler2D tGrass,tRock,tSand,tAsphalt,tConcrete,tState,tState2,tRegion,tRoad,tBlocks;
uniform float uTime,uSnow,uWet,uNight,uPower,uDry; uniform vec4 uMark; uniform vec3 uMarkC;
vec2 dN; float gR; vec3 gE; float gSnow,gRf; uniform float uRain;
vec3 gX,gY; float gPx;
// A pattern at two sizes. Where one repeat is smaller than a pixel it can only read as its average, so just the average is fetched.
vec4 dt(sampler2D t,vec2 p,vec2 x,vec2 y,float s){const mat2 r=mat2(.8,.6,-.6,.8);vec4 b=textureGrad(t,r*p*s*.31+.37,r*x*s*.31,r*y*s*.31);return mix(gPx*s>1.1?textureLod(t,vec2(.5),20.):textureGrad(t,p*s,x*s,y*s),b,.4);}
vec4 det(sampler2D t,vec2 p,float s){return dt(t,p,gX.xz,gY.xz,s);}
// Rock wraps around steep ground. Only the sides that show are read.
vec4 rk(vec3 w,vec3 N,float sl,float s){vec4 a=vec4(0.);float k=smoothstep(.12,.3,sl),q=smoothstep(-.2,.2,abs(N.x)-abs(N.z));if(k<1.)a+=dt(tRock,w.xz,gX.xz,gY.xz,s)*(1.-k);if(k>0.){if(q<1.)a+=dt(tRock,w.xy,gX.xy,gY.xy,s)*k*(1.-q);if(q>0.)a+=dt(tRock,w.zy,gX.zy,gY.zy,s)*k*q;}return a;}
float ln(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
float bx(float v,float a,float b,float f){return smoothstep(a-f,a+f,v)*(1.-smoothstep(b-f,b+f,v));}
vec3 ground(){
 vec2 p=vWP.xz; float y=vWP.y; vec3 N=normalize(vWN); float slope=1.-N.y, dist=length(cameraPosition-vWP);
 float px=max(fwidth(p.x),fwidth(p.y))*1.1+.004; gX=dFdx(vWP);gY=dFdy(vWP);gPx=min(length(gX),length(gY));
 vec4 st=texture2D(tState,p/${DOM}.+.5), s2=texture2D(tState2,p/${DOM}.+.5), rg=texture2D(tRegion,p/${DOM}.+.5);
#ifdef FAR
 st=vec4(0.);s2=vec4(0.);rg=vec4(1.,vReg,0.);
#endif
 vec4 G=det(tGrass,p,.19), S=det(tSand,p,.23);
 vec4 R=.62*rk(vWP,N,slope,.045)+.38*rk(vWP,N,slope,.17); R.b=clamp((R.b-.5)*1.7+.5,0.,1.);R.a=clamp((R.a-.5)*1.5+.5,0.,1.);
 float m1=texture2D(tSand,p*.0037).b, m2=texture2D(tGrass,p*.013).b, m3=texture2D(tRock,p*.0021).b;
 // Grass and meadow
 vec3 c=mix(${v3(g.grass[0])},${v3(g.grass[1])},G.b*.8+m1*.55-.16);
 c=mix(c,${v3(g.dry)},smoothstep(.42,.78,m2*.7+m3*.4)*${g.dryAmt.toFixed(2)}); c=mix(c,${v3(g.soil)}*(.6+.7*S.b),smoothstep(.60,.78,texture2D(tRock,p*.0093).a*.6+S.a*.35)*.55);
 dN=(G.rg-.5)*1.5; gR=.93; gE=vec3(0.); float H=G.a;
 // Forest floor
 float ff=smoothstep(.25,.7,rg.b+(S.a-.5)*.5); c=mix(c,mix(${v3(g.forest[0])},${v3(g.forest[1])},S.b),ff*.75);
#ifdef FAR
 c=mix(c,mix(vec3(.018,.028,.012),vec3(.046,.062,.024),S.b*.7+m2*.4)*${MAP.id === 'desert' ? 'vec3(2.6,2.1,1.7)' : 'vec3(1.)'},ff*.9);
#endif
 // Farm fields
 ${MAP.ice ? `if(rg.g>.02){float cv=smoothstep(.30,.72,texture2D(tRock,p*vec2(.011,.020)).a*.6+R.a*.4);vec3 ic=mix(vec3(.10,.30,.42),mix(vec3(.36,.56,.66),vec3(.74,.82,.87),R.b),cv);ic=mix(ic,vec3(.20,.42,.54)*(.7+.6*R.b),smoothstep(.25,.7,slope)*.75);c=mix(c,ic,rg.g);gR=mix(gR,.28+.3*cv,rg.g);}` : ''}
 if(rg.g>.02&&${MAP.ice ? 'false' : 'true'}){vec2 q=mat2(${cf},${sf},-${sf},${cf})*(p+vec2(270.,-225.)); vec2 fs=vec2(${f[0]}.,${f[1]}.); vec2 id=floor(q/fs),fq=(fract(q/fs))*fs;
  float hh=fract(sin(dot(id,vec2(12.9,78.2)))*437.5); float al=hh>.5?q.x:q.y; float rw=.5+.5*sin(al*3.6); rw=mix(rw,.5,smoothstep(.25,1.2,px*3.6));
  vec3 fc=hh<.25?mix(vec3(.10,.062,.033),vec3(.17,.115,.066),rw):hh<.5?mix(vec3(.06,.052,.02),vec3(.085,.16,.028),rw):hh<.75?mix(vec3(.24,.175,.05),vec3(.44,.34,.12),rw*.6+G.b*.5):mix(vec3(.05,.05,.02),vec3(.115,.185,.045),rw);
  ${MAP.pivot ? `if(fract(hh*7.3)>.5){float cr=length(fq-fs*.5),R0=fs.x*.485;float rc=.5+.5*sin(cr*2.4);rc=mix(rc,.5,smoothstep(.25,1.2,px*2.4));vec3 gc=mix(mix(vec3(.050,.066,.020),vec3(.105,.140,.038),fract(hh*31.)),vec3(.24,.19,.075),step(.7,fract(hh*17.)))*(.8+.4*rc);float an=atan(fq.y-fs.y*.5,fq.x-fs.x*.5);gc*=1.-.18*smoothstep(.0,.6,fract(an/6.2832+hh*3.));fc=mix(gc,vec3(.200,.170,.100),smoothstep(R0-1.5,R0+1.5,cr));}` : ''}
  float ed=min(min(fq.x,fs.x-fq.x),min(fq.y,fs.y-fq.y)); float w=smoothstep(.25,.75,rg.g)*smoothstep(1.4,2.6,ed+G.a); c=mix(c,fc*(.75+.5*G.b),w); dN=mix(dN,(S.rg-.5)*1.6,w*.6);}
 // Beach and seabed
 float bch=${g.beach === 'shore' ? 'smoothstep(.72,.50,rg.r+(m1-.5)*.22)*(1.-step(8.,y))' : MAP.sea ? 'smoothstep(3.4,1.7,y+(m1-.5)*2.2)' : 'smoothstep(1.6,.4,y+(m1-.5)*1.2)'}*(1.-smoothstep(.2,.4,slope));
 ${g.marsh ? '{float mw=smoothstep(2.3,.9,y+(m2-.5)*1.4)*smoothstep(.7,.95,rg.r);c=mix(c,mix(vec3(.045,.050,.022),vec3(.120,.120,.052),G.b),mw*.85);c=mix(c,vec3(.040,.034,.024),smoothstep(.75,.25,y)*mw);gR=mix(gR,.35,smoothstep(.9,.2,y)*mw);}' : ''}
 c=mix(c,mix(${v3(g.sand[0])},${v3(g.sand[1])},S.b*.8+m1*.3),bch); dN=mix(dN,(S.rg-.5)*1.1,bch); gR=mix(gR,.88,bch);
 float sh=smoothstep(1.1,.25,y)*step(-3.,y); c*=1.-.48*sh; gR=mix(gR,.3,sh*.8);
 // Rock, darker and redder near the volcano
 float vd=length(p-vec2(${V.x}.,${V.z}.)); float sc=smoothstep(255.,120.,vd+(m1-.5)*90.);
 float wR=smoothstep(.17,.36,slope+(R.a-.5)*.24+sc*.20+(y<1.?-.1:0.)); wR=max(wR,sc*smoothstep(.2,.7,sc+R.a*.4));${MAP.ice ? 'wR*=1.-rg.g;' : ''}
 vec3 rc=mix(mix(${v3(g.rock[0])},${v3(g.rock[1])},R.b),mix(vec3(.024,.021,.021),mix(vec3(.13,.108,.095),vec3(.20,.082,.045),m2),R.b*.9),sc);
 c=mix(c,rc,wR); dN=mix(dN,(R.rg-.5)*3.6,wR); gR=mix(gR,.86,wR); H=mix(H,R.a,wR);
 // Sulphur crust around the crater
 c=mix(c,vec3(.40,.35,.13),smoothstep(60.,36.,vd)*smoothstep(.62,.95,R.b+m2*.35)*.5);
 float pave=0.;
 // Country roads
 vec2 rd=texture2D(tRoad,p/${DOM}.+.5).rg;
#ifndef FAR
 float nb;{ivec2 i=ivec2(floor((p/${DOM}.+.5)*${HN}.-.5));nb=min(min(abs(texelFetch(tRoad,i,0).r),abs(texelFetch(tRoad,i+ivec2(1,0),0).r)),min(abs(texelFetch(tRoad,i+ivec2(0,1),0).r),abs(texelFetch(tRoad,i+ivec2(1,1),0).r)));}
#else
 float nb=0.;
#endif
#ifdef FAR
 rd=vec2(60.,0.);{float a=p.x-${(MAP.hwy?.[0] ?? 1e6).toFixed(1)},b=p.y-${(MAP.hwy?.[1] ?? 1e6).toFixed(1)};if(dist<5200.)rd=abs(a)<abs(b)?vec2(a,p.y):vec2(b,p.x);}
#endif
 float ad=max(abs(rd.x),nb-2.4);
 vec2 tq=p-vec2(${GX}.,${GZ}.),tl=vec2(${NBX * BL}.,${NBZ * BL}.),to=max(max(-tq,tq-tl),0.); vec4 A=vec4(.5),C=vec4(.5); if((ad<9.||max(to.x,to.y)<7.6${MAP.quay ? '||(p.y>365.&&p.x>-60.&&p.x<446.)' : ''})&&y>-1.){A=det(tAsphalt,p,.17);C=det(tConcrete,p,.21);}
 if(ad<9.&&y>-1.){float a=1.-smoothstep(4.1,4.5,ad+(S.a-.5)*.5); float g=1.-smoothstep(5.2,7.4,ad+(S.a-.5)*1.6);
  c=mix(c,vec3(.20,.17,.125)*(.6+.8*S.b),g*(1.-a)); vec3 ac=mix(vec3(.030),vec3(.082),A.b);
  float yl=(ln(rd.x-.13,.055,px)+ln(rd.x+.13,.055,px))*step(ad,2.); float wl=ln(ad-3.75,.07,px);
  ac=mix(ac,vec3(.58,.40,.05),clamp(yl,0.,1.)*.8*smoothstep(.15,.5,A.b+.2)); ac=mix(ac,vec3(.62),wl*.75);
  c=mix(c,ac,a); dN=mix(dN,(A.rg-.5)*.8,a); gR=mix(gR,.82,a); pave=a;}
 // Street grid
 vec2 q=p-vec2(${GX}.,${GZ}.); vec2 lim=vec2(${NBX * BL}.,${NBZ * BL}.); vec2 ov=max(max(-q,q-lim),0.);
 if(max(ov.x,ov.y)<7.6&&y>-1.){
  vec2 li=clamp(floor(q/${BL}.+.5),vec2(0.),vec2(${NBX}.,${NBZ}.)); vec2 d=q-li*${BL}.; vec2 a=abs(d); float m=min(a.x,a.y);
  float road=1.-smoothstep(4.9-px,4.9+px,m), walk=bx(m,4.9,7.5,px); vec2 b=floor(q/${BL}.);
  float bt=texture2D(tBlocks,(b+.5)/vec2(${NBX}.,${NBZ}.)).r; if(b.x<0.||b.y<0.||b.x>=${NBX}.||b.y>=${NBZ}.)bt=0.;
  vec2 lp=q-b*${BL}.;
  // Lots: lawn, plaza or park
  if(bt>.4&&bt<.7){vec2 t=lp/3.; vec2 ft=abs(fract(t)-.5); float j=smoothstep(.485,.497,max(ft.x,ft.y)); float ch=mod(floor(t.x)+floor(t.y),2.);
   vec3 pc=mix(vec3(.165,.158,.148),vec3(.262,.250,.232),C.b)*(.88+.16*ch); pc*=.80+.34*texture2D(tSand,p*.019).b; pc*=1.-.5*j*smoothstep(.4,.05,px); c=mix(c,pc,step(7.5,m)); dN=mix(dN,(C.rg-.5)*.5,step(7.5,m)); gR=mix(gR,.62,step(7.5,m)); if(m>7.5)pave=1.;}
  else if(bt>.2&&bt<.4&&m>7.5){c=mix(vec3(.036,.062,.016),vec3(.092,.128,.036),G.b*.9+m1*.3)*(1.+.07*sign(sin(lp.x*2.1)))*mix(1.05,.72,m2); c=mix(c,vec3(.16,.135,.07),smoothstep(.5,.75,texture2D(tRock,p*.031).b)*.35);
   float dv=step(abs(mod(lp.x-7.5,11.25)-1.9),1.25)*step(min(lp.y,60.-lp.y),17.); c=mix(c,mix(vec3(.2),vec3(.31,.30,.28),C.b),dv); if(dv>.5){dN=(C.rg-.5)*.5;gR=.7;pave=1.;}}
  else if(bt>.7&&m>7.5){vec2 k=lp-30.; float pd=min(abs(length(k)-12.),min(abs(k.x-k.y)*.707,abs(k.x+k.y)*.707)); float pa=1.-smoothstep(1.2,1.35,pd); pa*=step(9.,length(k));
   c=mix(mix(vec3(.034,.064,.015),vec3(.088,.132,.034),G.b*.95),mix(vec3(.27,.22,.15),vec3(.42,.36,.26),S.b),pa); }
  // Road surface and paint
  vec3 ac=mix(vec3(.024,.025,.027),vec3(.078,.078,.08),A.b*.9+m2*.15); float wear=smoothstep(.1,.45,A.b+.12); {float oil=smoothstep(1.1,.0,abs(abs(a.x<a.y?d.x:d.y)-2.45))*.5; ac*=1.-.28*oil*texture2D(tSand,p*.05).b; ac=mix(ac,vec3(.020),smoothstep(.70,.80,texture2D(tRock,p*.063).b)*.55); float tar=smoothstep(.018,.0,abs(texture2D(tSand,p*.017).b-.5))*.6; ac=mix(ac,vec3(.012),tar);}
  bool xr=a.x<4.9, zr=a.y<4.9; float inter=step(a.x,4.9)*step(a.y,4.9);
  vec2 u=a.x<a.y?vec2(d.x,a.y):vec2(d.y,a.x); // across, distance to crossing
  float on=1.-inter; float past=smoothstep(9.8-px,9.8+px,u.y);
  float ctr=clamp(ln(abs(u.x)-.13,.055,px),0.,1.)*past; ac=mix(ac,vec3(.60,.41,.05),ctr*on*wear*.9);
  float bar=bx(u.y,5.7,8.5,px)*(1.-smoothstep(.32-px*.6,.32+px*.6,abs(fract(u.x/1.15+.5)-.5)*1.15)); ac=mix(ac,vec3(.66),bar*on*wear*.85*step(abs(u.x),4.4));
  float stp=bx(u.y,9.2,9.6,px)*step(0.,u.x*sign(a.x<a.y?-d.y:d.x)); ac=mix(ac,vec3(.66),stp*on*wear*.85);
  float dash=bx(fract(u.y/6.),.2,.7,px/6.); ac=mix(ac,vec3(.55),ln(abs(u.x)-2.55,.05,px)*0.*dash);
  float prk=bx(u.y,12.,30.,px); float ps=ln(fract((u.y-12.)/6.+.5)*6.-3.,.05,px)*bx(abs(u.x),3.2,4.8,px)*prk; ac=mix(ac,vec3(.55),ps*on*wear*.7);
  vec2 mh=mod(q+vec2(13.,29.),vec2(37.,41.))-18.; float mr=length(mh); ac=mix(ac,vec3(.035)+.03*step(.5,fract(mr*9.)),(1.-smoothstep(.36,.38,mr))*road);
  c=mix(c,ac,road); dN=mix(dN,(A.rg-.5)*.8,road); gR=mix(gR,.80-.12*A.b,road);
  float jt=ln(fract(u.y/1.5+.5)*1.5-.75,.02,px)*smoothstep(.12,.02,px); vec3 wc=mix(vec3(.20,.196,.188),vec3(.33,.322,.306),C.b)*(1.-.5*jt)*(.78+.34*texture2D(tSand,p*.023+.4).b); wc*=1.-.35*smoothstep(.66,.8,texture2D(tRock,p*.11).b);
  wc=mix(wc,vec3(.47,.46,.44),bx(m,4.9,5.2,px)); c=mix(c,wc,walk); dN=mix(dN,(C.rg-.5)*.5,walk); gR=mix(gR,.78,walk); pave=max(pave,max(road,walk)); if(max(road,walk)>.5)H=.5;
  // Street lamp pools
  if(uNight>.01){vec2 k=mod(q,${BL}.); vec2 xl=vec2(d.x,k.y),zl=vec2(d.y,k.x); vec2 e1=xl-vec2(6.2,15.),e2=xl-vec2(-6.2,45.),e3=zl-vec2(6.2,15.),e4=zl-vec2(-6.2,45.);
   float L=exp(-dot(e1,e1)*.016)+exp(-dot(e2,e2)*.016)+exp(-dot(e3,e3)*.016)+exp(-dot(e4,e4)*.016); gE+=c*vec3(1.,.62,.30)*L*2.6*uNight*uPower;}
 }
 // Harbour apron
 float hb=${MAP.quay ? `smoothstep(365.,367.,p.y)*step(-60.,p.x)*step(p.x,446.)*step(${(MAP.quay - 1.2).toFixed(1)},y)` : '0.'};
 if(hb>0.){vec2 t=p/6.; vec2 ft=abs(fract(t)-.5); float j=smoothstep(.485,.497,max(ft.x,ft.y)); vec3 hc=mix(vec3(.17,.165,.155),vec3(.30,.29,.27),C.b)*(1.-.45*j*smoothstep(.6,.1,px));
  hc=mix(hc,vec3(.62,.44,.05),ln(p.y-390.,.12,px)*.8); c=mix(c,hc,hb); dN=mix(dN,(C.rg-.5)*.6,hb); gR=mix(gR,.72,hb); pave=max(pave,hb);}
 // Damage and weather, in the order they pile up
 c=mix(c,vec3(.27,.20,.10)*(.5+G.b),clamp((s2.a+uDry)*(1.-pave)*(1.-bch)*.85,0.,1.));
 float mud=smoothstep(.12,.6,st.a+(S.a-.5)*.35); c=mix(c,mix(vec3(.052,.035,.021),vec3(.155,.108,.066),S.b*.8+R.b*.3),mud*.95); dN=mix(dN,(R.rg-.5)*1.9,mud); gR=mix(gR,.8,mud);
 float ck=smoothstep(.35,.75,s2.b+(R.a-.5)*.3); c=mix(c,vec3(.012,.010,.009),ck*.9);
 float bn=smoothstep(.1,.75,st.r+(G.a-.5)*.4); c=mix(c,mix(vec3(.010,.009,.008),vec3(.045,.041,.037),G.b),bn*.93); gR=mix(gR,.95,bn);
 float as=smoothstep(.08,.55,st.b+(S.a-.5)*.25)*smoothstep(.75,.35,slope); c=mix(c,vec3(.145,.140,.136)*(.7+.6*S.b),as*.95); dN=mix(dN,(S.rg-.5)*.7,as);
 float wt=clamp(max(uWet*(.55+.6*smoothstep(.6,.3,H)),s2.g),0.,1.)*step(0.,y); c*=1.-.45*wt; gR=mix(gR,.16+.3*H,wt*(.55+.4*pave)); dN*=1.-.55*wt*pave;
 // Puddles: water settles in the low spots, goes still and mirrors the street
 float pm=texture2D(tSand,p*.027).b*.62+texture2D(tRock,p*.009).b*.38+(slope>.02?-.4:0.); float pd=smoothstep(.62-.22*wt,.70-.20*wt,pm+(.5-H)*.16)*smoothstep(.25,.6,wt)*step(.6,y); c=mix(c,c*.55+vec3(.004,.004,.0035),pd); gR=mix(gR,.05,pd); dN*=1.-.94*pd;
 if(uRain>.05&&dist<150.&&wt>.2){for(int i=0;i<2;i++){vec2 q2=p*(i==0?1.7:2.9)+float(i)*3.7;vec2 id=floor(q2);vec2 h=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5);float ph=fract(uTime*(1.3+h.x*.7)+h.y);vec2 e=fract(q2)-.5-(h-.5)*.5;float r=length(e);dN+=e/(r+.001)*sin((r-ph*.42)*46.)*smoothstep(.09,.0,abs(r-ph*.42))*(1.-ph)*step(h.x,uRain)*mix(.10,.75,pd)*smoothstep(150.,60.,dist);}}
 gRf=wt*mix(.30,1.,pd)*mix(.30,1.,pave)*smoothstep(.10,.02,slope)*.9;
 float sn=max(uSnow,s2.r);${g.snowLine ? `sn=max(sn,smoothstep(${g.snowLine - 45}.,${g.snowLine + 45}.,y+(m1-.5)*70.+(R.a-.5)*30.)*.96);{float mr=texture2D(tRock,p*.0047).a*.55+texture2D(tRock,vWP.xy*.011).a*.45;float st0=smoothstep(${MAP.id === "alpine" ? ".36,.62" : ".28,.50"},slope+(mr-.5)*.42+(R.a-.5)*.16);sn*=1.-st0*.93;}` : ''} gSnow=smoothstep(.02,.42,sn*1.25-(1.-smoothstep(.62,.2,slope))*.6-(1.-H)*.18-.05)*step(.12,y+sn);
 gRf*=1.-gSnow; {float dr=texture2D(tSand,p*.031+vec2(m1*.2,0.)).b; float sp=step(.985,fract(sin(dot(floor(p*22.),vec2(12.9,78.2)))*43758.5))*smoothstep(60.,8.,dist); c=mix(c,vec3(.60,.64,.70)*(.80+.30*dr)+sp*.5,gSnow);} dN=mix(dN,(S.rg-.5)*.35,gSnow); gR=mix(gR,.62,gSnow);
 // Lava: glowing cracks under a cooling crust
 float ht=st.g; if(ht>.01){vec2 fl=N.xz*uTime*.9; float cr=texture2D(tRock,p*.06-fl*.05).a*.6+texture2D(tRock,p*.021-fl*.02).a*.5;
  float lv=smoothstep(.03,.16,ht+(R.a-.5)*.1); float tm=clamp(ht*1.42-smoothstep(.28,.72,cr)*1.12,0.,1.1);
  vec3 hot=vec3(1.,.13,.010)*pow(tm,1.35)*3.6+vec3(1.,.55,.12)*pow(max(tm-.55,0.),2.)*15.;
  gRf*=1.-lv; c=mix(c,vec3(.014,.012,.012),lv); gE=gE*(1.-lv)+hot*lv; gR=mix(gR,.55,lv); gSnow*=1.-lv; dN=mix(dN,(R.rg-.5)*2.4,lv);}
 dN*=1./(1.+dist*.0011);
 // Aim marker
 if(uMark.w>0.){float md=length(p-uMark.xy); float w=max(px*1.6,uMark.z*.010); float r=ln(md-uMark.z,w,px)+ln(md-uMark.z*.12,w,px)*.8; float an=atan(p.y-uMark.y,p.x-uMark.x)+uTime*.6;
  r+=ln(md-uMark.z*.86,w*.8,px)*step(.5,fract(an*12./6.2832)); gE+=uMarkC*clamp(r,0.,1.)*uMark.w*3.;}
 return c;
}`; };

export function terrainMesh(t, tex, U) {
  const T = 32, NT = HN / T, W = T * HC, group = new THREE.Group();
  const uni = {
    tHeight: { value: t.tHeight }, tState: { value: t.tState }, tState2: { value: t.tState2 }, tRegion: { value: t.tRegion }, tRoad: { value: t.tRoad },
    tBlocks: U.tBlocks, tGrass: { value: tex.grass }, tRock: { value: tex.rock }, tSand: { value: tex.sand }, tAsphalt: { value: tex.asphalt }, tConcrete: { value: tex.concrete },
    uTime: U.uTime, uSnow: U.uSnow, uWet: U.uWet, uNight: U.uNight, uPower: U.uPower, uDry: U.uDry, uRain: U.uRain, uMark: U.uMark, uMarkC: U.uMarkC, uQuake: U.uQuake
  };
  const PARS = fragPars(), mk = far => { const mat = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0 }); mat.customProgramCacheKey = () => 'ground' + MAP.id + far; if (far) mat.defines = { ...mat.defines, FAR: 1 };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <beginnormal_vertex>', VERT_N).replace('#include <begin_vertex>', VERT_P);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <map_fragment>', 'diffuseColor.rgb=ground();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR,.05,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(normalize(vWN)+vec3(dN.x,0.,dN.y)),0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;').replace('#include <opaque_fragment>', 'gl_FragColor=vec4(outgoingLight,1.-clamp(gRf,0.,.92));');
  }; return mat; }, mat = mk(false);
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dep.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', VERT_N + VERT_P);
  };
  const lods = [1, 2, 4].map(st => {
    const n = T / st, pos = [], idx = [], v = n + 1;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i * st * HC, 0, j * st * HC);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * v + i; idx.push(a, a + v, a + 1, a + 1, a + v, a + v + 1); }
    // Skirts hide the seams between detail levels.
    const edge = (f) => { for (let i = 0; i <= n; i++) { const [x, z] = f(i); pos.push(x * st * HC, 0, z * st * HC, x * st * HC, -5, z * st * HC); } };
    const base = pos.length / 3; edge(i => [i, 0]); edge(i => [i, n]); edge(i => [0, i]); edge(i => [n, i]);
    for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) { const a = base + e * (n + 1) * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(idx);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(NT * NT * 3), 3); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTile', at);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = true; m.customDepthMaterial = dep; m.renderOrder = 3 + st * .1; group.add(m); // after whatever stands on it, so hidden ground costs nothing
    return { g, at, m };
  });
  const fg = farGrid(); if (fg) { const m = new THREE.Mesh(fg, mk(true)); m.frustumCulled = false; m.receiveShadow = false; m.renderOrder = 4; group.add(m); }
  const fr = new THREE.Frustum(), M = new THREE.Matrix4(), bb = new THREE.Box3();
  group.userData.lod = (cam, near) => {
    fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const n = [0, 0, 0], L = [];
    for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
      const x = i * W - HALF, z = j * W - HALF; bb.min.set(x, -60, z); bb.max.set(x + W, Math.max(330, t.top + 40), z + W);
      const d = Math.hypot(Math.max(Math.abs(cam.position.x - x - W / 2) - W / 2, 0), Math.max(Math.abs(cam.position.z - z - W / 2) - W / 2, 0), Math.max(0, cam.position.y - 60) * .7);
      if (!fr.intersectsBox(bb) && d > 260) continue;
      L.push([d, x, z]);
    }
    L.sort((a, b) => a[0] - b[0]); for (const [d, x, z] of L) { const l = d < near ? 0 : d < near * 2.6 ? 1 : 2, a = lods[l].at.array, q = n[l]++ * 3; a[q] = x; a[q + 1] = z; } // nearest first
    lods.forEach((l, i) => { l.g.instanceCount = n[i]; l.m.visible = n[i] > 0; l.at.needsUpdate = true; });
  };
  return group;
}
