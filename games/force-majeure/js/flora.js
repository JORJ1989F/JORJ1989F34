// Force Majeure - forests, palms, street trees and grass that bend, snap, burn and fly.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { DOM, HALF, HN, HC, GX, GZ, BL, NBX, NBZ, RNG, TAU, clamp, noise2, rnd } from './util.js';
import { MAP } from './maps.js';
import { join, mat4 } from './bodies.js';
import { pack, share, shades, seen } from './cull.js';
import { townMask, HEIGHT_GLSL } from './terrain.js';

const WIND = /* glsl */`
uniform vec3 uWind; uniform vec4 uTor[6]; uniform float uTime;
vec3 windF(vec3 p){vec3 w=uWind*(.75+.35*sin(uTime*1.7+p.x*.021+p.z*.017)+.2*sin(uTime*4.1+p.x*.09));
 for(int i=0;i<6;i++){if(uTor[i].w==0.)continue;vec2 d=p.xz-uTor[i].xy;float r=max(length(d),1.),R=uTor[i].z;float v=uTor[i].w*(r<R?r/R:pow(R/r,.8));w.xz+=(vec2(-d.y,d.x)-d*.45)/r*v;}return w;}`;

export class Flora {
  constructor(ctx, tex, blockKind, q) {
    this.ctx = ctx; this.q = q; this.T = ctx.terrain; this.group = new THREE.Group(); const R = new RNG(515), T = this.T, list = this.t = [];
    const add = (x, z, k, s) => list.push({ x, z, k, s, a: R.r(0, TAU), hue: R.next(), st: 0, burn: 0, ang: 0, dx: 1, dz: 0, w: 0, id: list.length, strip: 0 });
    // 0 broadleaf, 1 pine, 2 palm
    let tries = 0; const C = MAP.trees, want = Math.round(q.trees * C.n), top = MAP.id === 'alpine' ? 1.5 : .95; while (list.length < want && tries++ < 200000) {
      const x = MAP.volc ? R.r(-690, 640) : R.r(-760, 760), z = MAP.volc ? R.r(-690, 640) : R.r(-760, 760), d = T.reg(x, z, 2); if (R.next() > d * 1.15 - .05) continue; const h = T.height(x, z), g = T.grad(x, z, {}); if (Math.hypot(g.x, g.z) > top) continue;
      const pn = C.pine(h, x, z), k = R.next() < pn ? 1 : R.chance(C.palm(h)) ? 2 : 0; add(x, z, k, k === 1 ? R.r(MAP.id === 'desert' ? .3 : .7, MAP.id === 'desert' ? .75 : 1.35) : k === 2 ? R.r(.75, 1.2) : R.r(C.s[0], C.s[1]));
    }
    if (C.shore) for (let i = 0; i < (MAP.volc ? 420 : 900); i++) { const x = MAP.volc ? R.r(-480, 480) : R.r(-750, 750), z = R.r(150, 460), h = T.height(x, z); if (h > (MAP.volc ? 2.2 : 1.9) && h < 5.6 && townMask(x, z) < .1 && T.reg(x, z, 1) < .1 && R.chance(.6)) add(x, z, 2, R.r(.75, 1.2)); }
    if (MAP.volc) for (let i = 0; i < 260; i++) { const x = R.r(434, 480), z = R.r(-70, 345), h = T.height(x, z); if (h > 2 && noise2(x * .02, z * .02) > -.15) add(x, z, x > 456 || R.chance(.3) ? 2 : 0, R.r(.5, 1)); }
    if (C.quay) for (let x = GX - 4; x < GX + 440; x += 11) { add(x, 365.8, 2, R.r(.95, 1.15)); }
    for (let j = 0; j < NBZ; j++) for (let i = 0; i < NBX; i++) {
      const k = blockKind[j * NBX + i], cx = GX + (i + .5) * BL, cz = GZ + (j + .5) * BL;
      const st = C.street, yard = st === 2 ? .8 : 1; if (st < 0) continue;
      if (k === 'park') for (let n = 0; n < 34; n++) { const a = R.r(0, TAU), r = R.r(14.5, 27), x = cx + clamp(Math.cos(a) * r, -21, 21), z = cz + clamp(Math.sin(a) * r, -21, 21); if (Math.min(Math.abs(x - cx - z + cz), Math.abs(x - cx + z - cz)) > 3) add(x, z, st === 1 ? 1 : R.chance(.8) ? 0 : st === 2 ? 2 : 1, R.r(.7, 1.1) * yard); }
      if (k === 'house') { for (let n = 0; n < 9; n++) add(cx + R.r(-21, 21), cz + R.r(-6.5, 6.5), st === 1 ? (R.chance(.6) ? 1 : 0) : R.chance(.85) ? 0 : st === 2 ? 2 : 1, R.r(.42, .72) * yard); for (const s of [-1, 1]) for (let n = 0; n < 4; n++) if (R.chance(.6)) add(cx - 12 + n * 11.25 + .6, cz + s * 21.6, st, st === 2 ? R.r(.8, 1.05) : R.r(.35, .5)); }
      if (k === 'tower' || k === 'mid' || k === 'shop') for (const s of [-1, 1]) for (const m of [-1, 1]) for (const e of [9, 20]) { add(cx + s * 23.6, cz + m * e, st, st === 2 ? R.r(.85, 1.1) : st === 1 ? R.r(.3, .42) : R.r(.34, .46)); }
      if (k === 'hotel') for (const s of [-1, 1]) for (let n = 0; n < 5; n++) add(cx - 20 + n * 10, cz + s * 19, st || 2, st === 1 ? R.r(.35, .5) : R.r(.7, .95));
    }
    this.n = list.length; this.mx = new Float32Array(this.n * 16); this.inf = new Float32Array(this.n * 4);
    this.build(tex); this.grid(); this.buildGrass(tex); this.reset();
  }
  grid() { this.cell = new Map(); for (const t of this.t) { const k = this.key(t.x, t.z); let a = this.cell.get(k); if (!a) this.cell.set(k, a = []); a.push(t); } }
  key(x, z) { return ((z + HALF) >> 3) * 200 + ((x + HALF) >> 3); }
  near(x, z, r, fn) { const a = (x - r + HALF) >> 3, b = (x + r + HALF) >> 3, c = (z - r + HALF) >> 3, d = (z + r + HALF) >> 3; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const l = this.cell.get(j * 200 + i); if (l) for (const t of l) { const e = Math.hypot(t.x - x, t.z - z); if (e <= r) fn(t, e); } } }

  build(tex) {
    const C0 = MAP.trees, R = new RNG(31), card = (qx, qy, w, h, m, cy = 0) => { const g = new THREE.PlaneGeometry(w, h).translate(0, cy, 0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, qx * .5 + uv.getX(i) * .5, (1 - qy) * .5 + uv.getY(i) * .5); return { g, m, part: 1 }; };
    const trunk = (h, r0, r1, bend = 0, s = 7) => { const g = new THREE.CylinderGeometry(r1, r0, h, s, bend ? (s > 5 ? 7 : 3) : s > 5 ? 2 : 1, true).translate(0, h / 2, 0); if (bend) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) + bend * t * t); } } return { g, m: mat4(), part: 0 }; };
    const round = g => { const p = g.attributes.position, n = g.attributes.normal, a = g.attributes.aPart, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) if (a.getX(i) > .5) { v.set(p.getX(i), (p.getY(i) - g.userData.c) * 1.1, p.getZ(i)).normalize(); v.y = v.y * .8 + .35; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
    const broad = (n, sz) => { const P = [trunk(4.6, .34, .2, 0, n > 20 ? 7 : 4)]; for (let i = 0; i < (n > 20 ? 4 : 0); i++) P.push({ g: new THREE.CylinderGeometry(.06, .16, 3.4, 5).translate(0, 1.7, 0), m: mat4(0, 3.4, 0, 1, 1, 1, Math.cos(i * 1.7) * .7, 0, Math.sin(i * 1.7) * .7), part: 0 }); for (let i = 0; i < n; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), k = R.r(.62, .95); P.push(card(0, 0, sz, sz, mat4(Math.cos(a) * r * 3 * k, 6.6 + y * 2.5 * k, Math.sin(a) * r * 3 * k, 1, 1, 1, R.r(-.7, .7), R.r(0, TAU), R.r(0, TAU)))); } const g = join(P); g.userData.c = 6; return round(g); };
    const pine = (L, n) => { const P = [trunk(11.5, .28, .05, 0, L > 6 ? 7 : 4)]; for (let i = 0; i < L; i++) { const t = i / (L - 1), y = 2 + t * 9.2, w = 3.1 * (1 - t) ** .85 + .55; for (let k = 0; k < n; k++) { const a = k / n * TAU + i * 1.1 + R.r(-.2, .2); P.push(card(1, 0, w * .95, w * 1.12, new THREE.Matrix4().multiplyMatrices(mat4(0, y, 0, 1, 1, 1, 0, a, 0), mat4(0, 0, 0, 1, 1, 1, 1.72 + R.r(-.12, .12), 0, 0)), w * .56)); } } P.push(card(1, 0, 1.2, 2, mat4(0, 11.4, 0)), card(1, 0, 1.2, 2, mat4(0, 11.4, 0, 1, 1, 1, 0, 1.57, 0))); const g = join(P); g.userData.c = 3; return round(g); };
    const palm = (n, seg) => { const P = [trunk(8.6, .24, .14, 1.1, seg > 3 ? 8 : 4)]; for (let i = 0; i < n; i++) { const a = i / n * TAU + R.r(-.15, .15), up = i % 2 ? .62 : .22, L = 4.3, w = 1.5, g = new THREE.PlaneGeometry(w, L, 2, seg).translate(0, L / 2, 0), p = g.attributes.position, uv = g.attributes.uv; for (let q = 0; q < p.count; q++) { const s = p.getY(q) / L, ang = up - s * 1.55, x = p.getX(q); let y = 0, z = 0; for (let e = 0; e < 8; e++) { const b = up - (e / 8) * s * 1.55; y += Math.sin(b) * s * L / 8; z += Math.cos(b) * s * L / 8; } p.setXYZ(q, x, y - Math.abs(x) * .55 * Math.cos(ang), z); uv.setXY(q, uv.getX(q) * .5, uv.getY(q) * .5); } g.computeVertexNormals(); P.push({ g, m: new THREE.Matrix4().multiplyMatrices(mat4(1.1, 8.55, 0), mat4(0, 0, 0, 1, 1, 1, 0, a, 0)), part: 1 }); } const g = join(P); g.userData.c = 5; return round(g); };
    const far = [broad(10, 4.1), pine(5, 3), palm(7, 2)], near = [broad(46, 2.5), pine(11, 6), palm(15, 5)]; this.ht = [9, 13, 10];
    const uni = { uWind: this.ctx.U.uWind, uTor: this.ctx.U.uTor, uTime: this.ctx.U.uTime, uSnow: this.ctx.U.uSnow, uAshG: this.ctx.U.uAshG, uDry: this.ctx.U.uDry, uQuake: this.ctx.U.uQuake, uFlex: { value: 1 }, tFol: { value: tex.foliage } };
    const VP = `attribute float aPart;attribute vec4 aT;varying vec4 vT;varying float vPt;varying vec2 vU;varying float vHt;varying float vAlt;uniform float uFlex;uniform vec4 uQuake;${WIND}`;
    const VM = `#include <project_vertex>`, bend = `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
 {vT=aT;vPt=aPart;vU=uv;vec3 bp=instanceMatrix[3].xyz;float h=position.y;vHt=h;vAlt=bp.y;if(aT.z<.5){vec3 w=windF(bp);float s=length(w);float k=aT.w>1.5?.0062:.0024;vec3 o=w*min(s,95.)/max(s,.01)*k*pow(h,1.45)*(.9+.25*sin(uTime*(2.+s*.05)+bp.x));float m=length(o);o*=min(1.,h*.72/max(m,.01));o.y-=dot(o,o)/(h+1.)*.5;if(aPart>.5)o+=vec3(sin(uTime*5.+position.x*3.+bp.z),cos(uTime*4.3+position.z*3.),sin(uTime*6.1+position.y*2.))*.012*min(s,45.)*(aT.w>1.5?1.3:.6);float qd=length(bp.xz-uQuake.xy);o.x+=sin(uTime*9.+bp.x)*h*.02*uQuake.w*step(qd,uQuake.z);mvPosition.xyz+=o;}}
 mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`;
    const hue = (C0.hue || [1, 1, 1]).map(v => v.toFixed(2)).join(','), SL = MAP.ground?.snowLine, snowA = SL ? `max(uSnow,smoothstep(${SL - 45}.,${SL + 45}.,vAlt+(hu-.5)*50.)*.95)` : 'uSnow';
    const cut = `vec4 lf=texture2D(tFol,vU);float la=lf.a;if(vPt>.5){float gone=vT.x>.45?smoothstep(.45,1.,vT.x)*1.1:0.;gone=max(gone,vT.y*1.05);if(la<.42||fract(sin(dot(floor(vU*22.)+floor(vHt*3.),vec2(12.9,78.2)))*437.)<gone)discard;}`;
    const mk = () => {
      const m = new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'leaf' + MAP.id;
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace(VM, bend);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying float vPt;varying vec2 vU;varying float vHt;varying float vAlt;uniform sampler2D tFol;uniform float uSnow,uAshG,uDry;uniform vec3 uSunL;float trans;')
          .replace('#include <color_fragment>', `${cut} vec3 vh=fract(vT.w+vec3(0.,.37,.71));float hu=fract(vT.w*17.31);trans=0.;
 if(vPt>.5){vec3 c=lf.rgb/max(lf.a,.3);c*=mix(vec3(.40,.43,.36),vec3(.70,.64,.44),hu); c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),.22); c*=mix(.34,1.08,smoothstep(2.2,8.6,vHt+(1.-abs(vNormal.y))*.8))*(.72+.5*fract(sin(dot(floor(vU*9.),vec2(5.3,9.7)))*71.));c=mix(c,vec3(.32,.20,.055)*(.5+c.g*2.6),clamp(uDry*.85,0.,1.));c=mix(c,vec3(.016,.014,.012),smoothstep(.12,.5,vT.x));float sn=${snowA};c=mix(c,vec3(.58,.62,.68),sn*smoothstep(.1,.7,vNormal.y*.5+.5)*.85);c=mix(c,vec3(.17,.165,.16),uAshG*.75);c*=vec3(${hue});diffuseColor.rgb=c;trans=1.-smoothstep(.1,.4,vT.x);}
 else diffuseColor.rgb=mix(vec3(.115,.085,.06)*(.7+.5*fract(sin(floor(vHt*7.)*12.9)*437.)),vec3(.010),smoothstep(.1,.5,vT.x));`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vPt>.5)normal=normalize(vNormal);')
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
 if(vPt>.5){float bl=pow(clamp(dot(-geometryViewDir,directionalLights[0].direction)*.5+.5,0.,1.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.2,.45)*directionalLights[0].color*bl*.10*trans;}
#endif`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.22,.03)*smoothstep(.1,.4,vT.x)*smoothstep(.85,.5,vT.x)*fract(sin(dot(floor(vU*60.),vec2(3.1,7.7)))*91.)*1.6;');
      };
      const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
      d.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace(VM, bend); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying float vPt;varying vec2 vU;varying float vHt;uniform sampler2D tFol;').replace('#include <map_fragment>', cut); };
      return [m, d];
    };
    const [mat, dep] = mk();
    // Three versions of every tree in one geometry. Shadows use the next lighter one: their edges are soft anyway.
    const light = [broad(5, 5.2), pine(4, 2), palm(6, 1)], base = [0, 1, 2].map(k => pack([near[k], far[k], light[k]]));
    this.im = [0, 1, 2].map(l => base.map(b => {
      const at = b.userData.at, cap = l ? this.n : Math.min(this.n, this.q.nearTrees), g = share(b, at[l], at[Math.min(2, l + 1)]), a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aT', a); g.deleteAttribute('color');
      const m = shades(new THREE.InstancedMesh(g, mat, cap)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.renderOrder = 1 + l * .1; m.userData = { a, cap }; this.group.add(m); return m;
    })); this.kd = Uint8Array.from(this.t, t => t.k); this.cd = new Float32Array(6);
  }

  // Grass blades follow the camera and fade out with distance.
  buildGrass(tex) {
    const n = MAP.leaf === 0 ? 0 : this.q.grass; if (!n) return; const gt = (MAP.id === 'desert' ? [2.9, 2.0, 1.5] : MAP.id === 'plains' ? [1.7, 1.35, 1.0] : [1, 1, 1]).map(v => v.toFixed(2)).join(','), sl = MAP.ground?.snowLine ? MAP.ground.snowLine - 20 : 165; const P = join([0, 1.05, 2.1].map(a => { const c = new THREE.PlaneGeometry(1.1, .8).translate(0, .38, 0), uv = c.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, .5 + uv.getX(i) * .5, uv.getY(i) * .5); return { g: c, m: mat4(0, 0, 0, 1, 1, 1, 0, a, 0) }; }));
    
    const U = this.ctx.U, gm = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { tHeight: { value: this.T.tHeight }, tState: { value: this.T.tState }, tRegion: { value: this.T.tRegion }, tRoad: { value: this.T.tRoad }, tFol: { value: tex.foliage }, tGrass: { value: tex.grass }, tWater: { value: this.ctx.water.tex }, uWind: U.uWind, uTor: U.uTor, uTime: U.uTime, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uAmb: U.uAmb, uFogCol: U.uFogCol, uFogD: U.uFogD, uSnow: U.uSnow, uDry: U.uDry },
      vertexShader: `attribute vec4 aR;varying vec2 u;varying float h,f,b;varying vec3 w;uniform sampler2D tState,tRegion,tRoad;uniform float uSnow;${WIND}${HEIGHT_GLSL}
void main(){float B=110.;vec2 c=cameraPosition.xz;vec2 p=aR.xy*B;p=c+mod(p-c+B*.5,B)-B*.5;vec2 t=p/${DOM}.+.5;float y=terrainH(p);vec4 rg=texture2D(tRegion,t),st=texture2D(tState,t);float rd=abs(texture2D(tRoad,t).r);
 vec2 q=p-vec2(${GX}.,${GZ}.);bool town=q.x>-8.&&q.y>-8.&&q.x<${NBX * BL + 8}.&&q.y<${NBZ * BL + 8}.;vec2 e=vec2(terrainH(p+vec2(2.,0.))-y,terrainH(p+vec2(0.,2.))-y)/2.;float ok=step(${(MAP.low - .9).toFixed(1)},y)*step(length(e),.55)*step(6.,rd)*step(rg.g,.3)*(town?0.:1.)*step(st.a,.2)*step(st.b,.3)*step(st.g,.02)*step(uSnow,.6)*step(y,${sl.toFixed(1)})*(1.-step(363.,p.y)*step(-62.,p.x)*step(p.x,448.)*${MAP.quay ? '1.' : '0.'});
 float d=distance(cameraPosition,vec3(p.x,y,p.y));ok*=1.-smoothstep(34.,55.,d+aR.z*8.);b=st.r;float s=ok*(.55+aR.z*.75)*mix(1.,.35,smoothstep(.1,.4,b));float a=aR.w*6.28;vec3 o=position*s;o.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*o.xz;vec3 wi=windF(vec3(p.x,y,p.y));float k=position.y*position.y*s;o.xz+=wi.xz/(length(wi)+18.)*k*1.3+sin(uTime*3.+p.x*.6+p.y*.4)*.05*k;
 w=vec3(p.x,y,p.y)+o;u=uv;h=position.y;f=aR.w;gl_Position=s<.05?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec2 u;varying float h,f,b;varying vec3 w;uniform sampler2D tFol,tGrass;uniform vec3 uSunCol,uSunDir,uAmb,uFogCol;uniform float uFogD,uDry;void main(){vec4 t=texture2D(tFol,u);if(t.a<.45)discard;vec3 c=t.rgb/t.a*vec3(${gt});float m=texture2D(tGrass,w.xz*.013).b;c=mix(c*vec3(.50,.50,.34),vec3(.19,.165,.08)*(.5+c.g*1.6),clamp(smoothstep(.35,.75,m)*.45+uDry,0.,1.));c=mix(c,vec3(.015),smoothstep(.1,.4,b));c*=mix(.42,1.15,h);vec3 V=normalize(cameraPosition-w);float bl=pow(max(dot(-V,uSunDir),0.),4.);c*=uSunCol*(.42*max(uSunDir.y,.15)+.22+bl*.7)+uAmb*1.2;float d=distance(cameraPosition,w);gl_FragColor=vec4(c,1.);}`
    });
    // The lawn is a 110 metre square that repeats around the camera, cut into 25 patches so the ones behind you are skipped
    const K = 5, per = Math.ceil(n / 25); this.grass = new THREE.Group(); for (let c = 0; c < 25; c++) { const g = new THREE.InstancedBufferGeometry(), r = new Float32Array(per * 4); g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv); for (let i = 0; i < per; i++) r.set([(c % K + Math.random()) / K, ((c / K | 0) + Math.random()) / K, Math.random(), Math.random()], i * 4); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = per; const m = new THREE.Mesh(g, gm); m.frustumCulled = false; m.renderOrder = 1.5; m.userData.c = [(c % K + .5) / K * 110, ((c / K | 0) + .5) / K * 110]; this.grass.add(m); } this.group.add(this.grass);
  }

  write(t) {
    const m = _m, i = t.id; if (t.st === 9) { this.mx[i * 16 + 13] = -900; return; }
    const y = t.body ? t.body.y : this.T.height(t.x, t.z) - .1; _q.setFromAxisAngle(_v.set(0, 1, 0), t.a); if (t.ang) { _q2.setFromAxisAngle(_v.set(t.dz, 0, -t.dx), t.ang); _q.premultiply(_q2); }
    if (t.body) { _q.copy(t.body.q); _p.set(t.body.x, t.body.y, t.body.z).sub(_v.set(0, this.ht[t.k] * .4 * t.s, 0).applyQuaternion(_q)); } else _p.set(t.x, y, t.z);
    m.compose(_p, _q, _v.set(t.s, t.s * (.9 + t.hue * .25), t.s)); m.toArray(this.mx, i * 16); this.inf.set([t.burn, t.strip, t.st ? 1 : 0, (t.k === 2 ? 2 : 0) + t.hue * .99], i * 4);
  }
  // Pushes trees over or rips them out. v is wind speed or blast strength.
  hit(x, z, r, v, o = {}) {
    this.near(x, z, r, (t, d) => {
      if (t.st >= 2 && !o.lift) return; const f = v * (1 - d / r * .6) * rnd(.6, 1.35) / (t.k === 2 ? 1.5 : 1); if (f < 40) return; let dx = o.dx ?? (t.x - x), dz = o.dz ?? (t.z - z); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if (f > 92 && o.fly !== 0 && Math.random() < (o.fly ?? .5)) this.uproot(t, dx * f * .22, 9 + f * .09, dz * f * .22); else if (!t.st) { t.st = 1; t.dx = dx; t.dz = dz; t.w = f * .006; this.fall.push(t); this.gone(t); }
    });
  }
  uproot(t, vx, vy, vz) {
    if (t.body || t.st === 9) return; this.gone(t); t.st = 3; t.ang = 0; const h = this.ht[t.k] * .4 * t.s;
    t.body = this.ctx.bodies.add({ x: t.x, y: this.T.height(t.x, t.z) + h, z: t.z, vx, vy, vz, wx: rnd(-2, 2), wy: rnd(-2, 2), wz: rnd(-2, 2), r: 1.2 * t.s, drag: .011, float: .7, mass: 1.2, write: () => { this.write(t); this.dirty = true; }, done: () => { this.write(t); this.dirty = true; }, gone: () => { t.st = 9; this.write(t); this.dirty = true; } }); if (!t.body) { t.st = 9; this.write(t); this.dirty = true; }
  }
  update(dt, cam, frame) {
    for (const t of this.fall) { t.w += Math.sin(t.ang + .05) * 1.5 * dt; t.ang += t.w * dt; if (t.ang >= 1.5) { t.ang = 1.5; t.st = 2; this.ctx.fx.dust(t.x + t.dx * 5, this.T.height(t.x, t.z) + 1, t.z + t.dz * 5, 2, 1, [.3, .26, .19], 3, 3); } this.write(t); this.dirty = true; } if (this.fall.length) this.fall = this.fall.filter(t => t.st === 1);
    // A moving sample feels the local wind, water and sinking ground
    if (MAP.volc) for (let i = 0; i < 260; i++) {
      this.cur = (this.cur + 1) % this.n; const t = this.t[this.cur]; if (t.st > 1) continue; const w = _w; this.ctx.wind(t.x, this.T.height(t.x, t.z) + 6, t.z, w); const s = Math.hypot(w.x, w.z), lim = t.k === 2 ? 66 : 47; if (s > lim && Math.random() < (s - lim) * .02 + .05) { if (s > 82 && Math.random() < .5) this.uproot(t, w.x * .2, 7 + Math.max(0, w.y) * .3, w.z * .2); else if (!t.st) { t.st = 1; t.dx = w.x / s; t.dz = w.z / s; t.w = .5; this.fall.push(t); this.gone(t); } } else if (s > 38) { t.strip = Math.min(.9, t.strip + .05); this.write(t); this.dirty = true; }
      const k = this.ctx.water.idx(t.x, t.z), h = this.ctx.water.h[k]; if (h > 1.6 && !t.st) { const u = this.ctx.water.u[k], v = this.ctx.water.v[k], q = Math.hypot(u, v); if (q > 5 && Math.random() < .35) { if (Math.random() < .4) this.uproot(t, u, 1, v); else { t.st = 1; t.dx = u / q; t.dz = v / q; t.w = .7; this.fall.push(t); this.gone(t); } } }
      if (this.T.version !== this.ver) { if (this.T.st(t.x, t.z, 1) > .25 && t.burn < .3) this.burnTree(t); }
    }
    if (this.ver !== this.T.version && frame % 20 === 0) { this.ver = this.T.version; for (const t of this.t) if (!t.body && t.st !== 9) { const y = this.T.height(t.x, t.z); if (y < this.T.height0(t.x, t.z) - 5 && !t.st) { this.uproot(t, rnd(-3, 3), 3, rnd(-3, 3)); continue; } this.write(t); } this.dirty = true; }
  }
  gone(t) { if (!t.cnt) { t.cnt = true; this.lost++; } }
  burnTree(t) { t.burn = Math.max(t.burn, .05); if (!t.lit) { t.lit = true; this.burning.push(t); this.gone(t); } }
  tickBurn(dt) { for (const t of this.burning) { t.burn = Math.min(1, t.burn + dt * .11); this.inf[t.id * 4] = t.burn; } if (this.burning.length) { this.dirty = true; this.burning = this.burning.filter(t => t.burn < 1); } }
  stripNear(x, z, r, k) { this.near(x, z, r, t => { if (t.strip < .95) { t.strip = Math.min(.95, t.strip + k); if (t.strip > .8) this.gone(t); this.write(t); this.dirty = true; } }); }
  // Called every frame. Trees are sorted again only when the view has moved or a tree has changed.
  show(cam, frame) {
    const e = cam.matrixWorld.elements, c = this.cd, p = cam.position, mv = (p.x - c[3]) ** 2 + (p.y - c[4]) ** 2 + (p.z - c[5]) ** 2; if (this.dirty && frame % 2 === 0 || -e[8] * c[0] - e[9] * c[1] - e[10] * c[2] < .9988 || mv > 9 || cam.fov !== this.cf || cam.aspect !== this.ca || frame % 15 === 0) { this.dirty = false; this.cf = cam.fov; this.ca = cam.aspect; c.set([-e[8], -e[9], -e[10], p.x, p.y, p.z]); this.lod(cam); }
    const g = this.grass; if (!g) return; const x = p.x, z = p.z, y = this.T.height(clamp(x, -HALF, HALF), clamp(z, -HALF, HALF)); g.visible = p.y - y < 45; if (!g.visible) return;
    const B = 110, near = (v, c) => { const d = v - c + B / 2; return c + d - Math.floor(d / B) * B - B / 2; }; for (const m of g.children) { const cx = near(m.userData.c[0], x), cz = near(m.userData.c[1], z), h = this.T.height(clamp(cx, -HALF, HALF), clamp(cz, -HALF, HALF)), town = cx > GX + 3 && cz > GZ + 3 && cx < GX + NBX * BL - 3 && cz < GZ + NBZ * BL - 3; let on = !town && seen(cx, h, cz, 26); if (!town && !on) { const dx = cx - x, dz = cz - z; if (Math.abs(dx) > 44) on = seen(cx - Math.sign(dx) * B, h, cz, 26); if (!on && Math.abs(dz) > 44) on = seen(cx, h, cz - Math.sign(dz) * B, 26); } m.visible = on; }
  }
  lod(cam) {
    const R = this.q.treeDist, R1 = R * R, R2 = (R * 2.1) ** 2, p = cam.position, cx = p.x, cy = p.y, cz = p.z, S = this.mx, I = this.inf, K = this.kd, e = cam.matrixWorld.elements, vx = -e[8], vy = -e[9], vz = -e[10], t = Math.tan(cam.fov * Math.PI / 360), cut = Math.cos(Math.min(1.5, Math.atan(t * Math.sqrt(1 + cam.aspect * cam.aspect)) + .16)), n = [0, 0, 0, 0, 0, 0, 0, 0, 0], im = this.im;
    for (let i = 0, N = this.n; i < N; i++) {
      const q = i * 16, y = S[q + 13]; if (y < -500) continue; const dx = S[q + 12] - cx, dy = y - cy, dz = S[q + 14] - cz, d2 = dx * dx + dy * dy + dz * dz; let l = d2 < R1 ? 0 : d2 < R2 ? 1 : 2; if (dx * vx + dy * vy + dz * vz < cut * Math.sqrt(d2)) { if (d2 > 6400) continue; if (d2 > 900) l = 2; } // behind you: kept only for the shadow it may throw
      const k = K[i]; if (!l && n[k] >= im[0][k].userData.cap) l = 1; const m = im[l][k], c = n[l * 3 + k]++, D = m.instanceMatrix.array, o = c * 16, A = m.userData.a.array, a = c * 4, b = i * 4; for (let w = 0; w < 16; w++) D[o + w] = S[q + w]; A[a] = I[b]; A[a + 1] = I[b + 1]; A[a + 2] = I[b + 2]; A[a + 3] = I[b + 3];
    }
    for (let l = 0; l < 3; l++) for (let k = 0; k < 3; k++) { const m = im[l][k], c = n[l * 3 + k]; m.count = c; m.visible = c > 0; if (!c) continue; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; m.userData.a.clearUpdateRanges(); m.userData.a.addUpdateRange(0, c * 4); m.userData.a.needsUpdate = true; }
  }
  reset() { this.fall = []; this.burning = []; this.lost = 0; this.cur = 0; this.ver = this.T.version; for (const t of this.t) { t.st = 0; t.burn = 0; t.ang = 0; t.strip = 0; t.body = null; t.lit = t.cnt = false; this.write(t); } this.dirty = true; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _w = {};
