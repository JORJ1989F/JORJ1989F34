// Force Majeure - smoke, dust, spray, sparks, flames, rain, snow and lightning bolts.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { TAU, rnd, clamp } from './util.js';
import { HEIGHT_GLSL } from './terrain.js';

const FOG = 'uniform vec3 uFogCol;uniform float uFogD;';

// Kinds: 0 lit smoke or dust, 1 glowing ember, 2 water spray, 3 solid chip or leaf.
export class Particles {
  constructor(cap, tex, terrain, U) {
    this.cap = cap; this.n = 0; this.lo = cap; this.hi = -1; this.U = U; this.budget = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ['aP', 'aV', 'aS', 'aC'].map(k => { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
    this.arr = this.a.map(b => b.array); for (let i = 0; i < cap; i++) this.a[0].array[i * 4 + 3] = -1e4;
    g.instanceCount = cap;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      uniforms: { tHeight: { value: terrain.tHeight }, tN3: { value: tex.noise3 }, uTime: U.uTime, uWind: U.uWind, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uAmb: U.uAmb, uFogCol: U.uFogCol, uFogD: U.uFogD, uFire: U.uFire, uFireC: U.uFireC },
      vertexShader: /* glsl */`
attribute vec4 aP,aV,aS,aC; uniform float uTime; uniform vec3 uWind; varying vec2 u; varying vec4 c; varying vec4 k; varying vec3 w; varying vec3 rt,up;
void main(){ float a=uTime-aP.w; if(a<0.||a>aV.w){gl_Position=vec4(2.,2.,2.,1.);return;} float f=a/aV.w; float ty=floor(aS.w+.01); float dr=ty<.5?.9:ty<1.5?.6:ty<2.5?.5:.35;
 float m=(1.-exp(-dr*a))/dr; vec3 p=aP.xyz+aV.xyz*m+vec3(0.,-.5*aS.z*a*a*(ty<.5?exp(-a*.25):1.),0.)+uWind*(a-m)*(ty<.5?.75:.45);
 float sz=mix(aS.x,aS.y,1.-pow(1.-f,2.2)); float r=fract(sin(dot(aP.xyz,vec3(12.9,78.2,37.7)))*4375.5); float an=r*6.28+a*(r-.5)*(ty>2.5?14.:.9);
 vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Q=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*position.xy; if(ty>2.5)q.x*=abs(cos(an*1.7))*.9+.1; w=p+(R*q.x+Q*q.y)*sz; u=position.xy; c=aC; k=vec4(f,ty,r,sz); rt=R;up=Q;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: /* glsl */`
precision highp sampler3D; varying vec2 u; varying vec4 c; varying vec4 k; varying vec3 w; varying vec3 rt,up; uniform sampler3D tN3; uniform float uTime; uniform vec3 uSunDir,uSunCol,uAmb,uFire,uFireC; ${FOG} ${HEIGHT_GLSL}
void main(){ float r=length(u); if(r>1.)discard; float f=k.x; vec3 cam=cameraPosition-w; float d=length(cam); float fg=(1.-exp(-uFogD*.55*d))*.45;
 if(k.y>.5&&k.y<1.5){float g=pow(1.-r,2.2)*(1.-f)*c.a;gl_FragColor=vec4(c.rgb*g*(1.-fg*.7),0.);return;}
 if(k.y>2.5){if(r>.8)discard;vec3 l=c.rgb*(uSunCol*.4+uAmb);gl_FragColor=vec4(mix(l,uFogCol,fg),1.)*(1.-smoothstep(.85,1.,f));return;}
 vec3 q=vec3(u*.15+k.z*7.,k.z*3.+f*.26); vec4 t1=texture(tN3,q),t2=texture(tN3,q*2.7+.4); float n=clamp((t1.r*.50+t2.r*.28+t2.g*.22-.5)*1.25+.5,0.,1.); vec3 o=vec3(dot(uSunDir,rt),dot(uSunDir,up),0.)*.045; float n2=clamp((texture(tN3,q+o).r*.50+texture(tN3,(q+o)*2.7+.4).r*.28+t2.g*.22-.5)*1.25+.5,0.,1.);
 float a=smoothstep(1.,.15,r+(.62-n)*(k.y>1.5?2.3:1.25));if(k.y>1.5)a*=.62; a*=smoothstep(0.,.08,f)*pow(1.-f,1.25)*c.a; a*=smoothstep(0.,k.w*.45+.2,w.y-terrainH(w.xz)+k.w*.10); a*=smoothstep(1.,6.+k.w,d); if(a<.004)discard;
 vec3 N=normalize(rt*u.x+up*u.y+normalize(cam)*sqrt(max(0.,1.-r*r))); float sh=clamp(.50+.42*dot(N,uSunDir)+(n-n2)*3.8,.05,1.3); float ao=.45+.75*n; float bs=pow(max(dot(normalize(-cam),uSunDir),0.),5.)*(1.-a)*1.3;
 vec3 l=c.rgb*(uSunCol*(sh*.40+bs*.3)+uAmb*(.95+.40*N.y)*ao); vec3 fd=uFire-w; l+=c.rgb*uFireC*22./(dot(fd,fd)*.012+14.); if(k.y>1.5)l*=1.18;
 l=mix(l,uFogCol,fg); gl_FragColor=vec4(l*a,a);}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, kind = 0, grav = 0) {
    const i = this.n, q = i * 4; this.n = (i + 1) % this.cap; if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
    const [A, B, C, D] = this.arr; A[q] = x; A[q + 1] = y; A[q + 2] = z; A[q + 3] = this.U.uTime.value; B[q] = vx; B[q + 1] = vy; B[q + 2] = vz; B[q + 3] = life; C[q] = s0; C[q + 1] = s1; C[q + 2] = grav; C[q + 3] = kind; D[q] = r; D[q + 1] = g; D[q + 2] = b; D[q + 3] = a;
  }
  dust(x, y, z, s, n = 3, c = [.42, .38, .33], v = 5, life = 5) {
    for (let i = 0; i < n; i++) { const a = rnd(TAU), k = rnd(.4, 1) * v; this.emit(x + rnd(-s, s) * .5, y + rnd(0, s) * .4, z + rnd(-s, s) * .5, Math.cos(a) * k, rnd(.2, 1) * v * .6, Math.sin(a) * k, life * rnd(.7, 1.3), s * .6, s * rnd(2, 3.4), c[0] * rnd(.85, 1.1), c[1], c[2], rnd(.35, .6), 0, .25); }
  }
  sparks(x, y, z, n, v = 14, c = [6, 2.4, .6], life = 1.6) { for (let i = 0; i < n; i++) { const a = rnd(TAU), e = rnd(.1, 1.5), k = rnd(.3, 1) * v; this.emit(x, y, z, Math.cos(a) * Math.cos(e) * k, Math.sin(e) * k, Math.sin(a) * Math.cos(e) * k, rnd(.5, 1) * life, rnd(.15, .4), .05, ...c, 1, 1, 9.8); } }
  chips(x, y, z, n, v, c, s = .3) { for (let i = 0; i < n; i++) { const a = rnd(TAU), k = rnd(.2, 1) * v; this.emit(x, y, z, Math.cos(a) * k, rnd(.2, 1.2) * v, Math.sin(a) * k, rnd(1.4, 3), s * rnd(.5, 1.4), s, c[0] * rnd(.7, 1.2), c[1] * rnd(.8, 1.1), c[2], 1, 3, 9.8); } }
  spray(x, y, z, s, n, v, up = 1) { for (let i = 0; i < n; i++) { const a = rnd(TAU), k = rnd(.2, 1) * v; this.emit(x + rnd(-s, s), y, z + rnd(-s, s), Math.cos(a) * k, rnd(.5, 1.3) * v * up, Math.sin(a) * k, rnd(1.4, 3.2), s * .35, s * rnd(1, 1.9), .82, .88, .92, rnd(.35, .65), 2, 6); } }
  smoke(x, y, z, s, dark = .12, up = 7, life = 9, a = .55) { this.emit(x + rnd(-1, 1) * s * .3, y, z + rnd(-1, 1) * s * .3, rnd(-1, 1), up * rnd(.7, 1.2), rnd(-1, 1), life * rnd(.7, 1.2), s * .5, s * rnd(2.6, 4.2), dark, dark * .96, dark * .92, a, 0, -.35); }
  flush() {
    if (this.hi < 0) return; const s = this.lo * 4, c = (this.hi - this.lo + 1) * 4;
    for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(s, c); b.needsUpdate = true; } this.lo = this.cap; this.hi = -1;
  }
  clear() { for (let i = 0; i < this.cap; i++) this.a[0].array[i * 4 + 3] = -1e4; this.lo = 0; this.hi = this.cap - 1; }
}

// Standing flames: one card per burning spot, refilled each frame from the fire grid.
export class Flames {
  constructor(cap, tex, U) {
    this.cap = cap; this.n = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 2, 0, -1, 2, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.q = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    this.p.setUsage(THREE.DynamicDrawUsage); this.q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.p); g.setAttribute('aQ', this.q); g.instanceCount = 0; this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { tN3: { value: tex.noise3 }, uTime: U.uTime, uWind: U.uWind, uFogD: U.uFogD, uFireTint: U.uFireTint },
      vertexShader: `attribute vec4 aP;attribute vec2 aQ;uniform vec3 uWind;uniform float uTime;varying vec2 u;varying vec2 k;varying float d;
void main(){vec3 R=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float h=position.y*.5;u=vec2(position.x,h);k=aQ;float s=aP.w;vec3 w=aP.xyz+R*position.x*s*1.05+vec3(0.,h*s*2.5,0.);w+=vec3(uWind.x,0.,uWind.z)*h*h*s*.045;vec4 v=viewMatrix*vec4(w,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `precision highp sampler3D;uniform sampler3D tN3;uniform float uTime,uFogD;uniform vec3 uFireTint;varying vec2 u;varying vec2 k;varying float d;
void main(){float t=uTime*(.62+k.x*.2),h=u.y,sd=k.x*17.; float edge=smoothstep(1.,.45,abs(u.x)); vec2 b=vec2(u.x*1.15+sd,h);
 float w1=texture(tN3,vec3(b.x*.17,h*.13-t*.30,sd*.1)).r-.5; float tg=texture(tN3,vec3((b.x+w1*1.5)*.26,t*.10+h*.05,sd)).r; float n=texture(tN3,vec3((b.x+w1*.9)*.42,h*.30-t*.66,sd+t*.05)).r,n2=texture(tN3,vec3((b.x+w1*.7)*1.05,h*.62-t*1.25,sd)).g;
 float top=mix(.10,1.02,smoothstep(.34,.74,tg))*(.55+.45*edge); float body=(top-h)/max(top,.05)+(n-.5)*(1.1+h*1.3)+(n2-.5)*(.45+h*.7); float a=smoothstep(.04,.46,body)*edge*smoothstep(0.,.07,h)*k.y;if(a<.012)discard;
 float T=clamp(body*.95-h*.55+(n2-.5)*.5,0.,1.);vec3 c=mix(vec3(.42,.026,.002),vec3(2.1,.40,.030),smoothstep(.0,.42,T));c=mix(c,vec3(4.6,1.95,.38),smoothstep(.38,.95,T));c*=uFireTint;float fg=exp(-uFogD*.35*d);gl_FragColor=vec4(c*a*1.25*mix(.25,1.,fg),a*.5);}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  begin() { this.n = 0; }
  add(x, y, z, s, seed, i) { if (this.n >= this.cap) return; const P = this.p.array, Q = this.q.array, k = this.n * 4; P[k] = x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = s; Q[k / 2] = seed; Q[k / 2 + 1] = i; this.n++; }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.p.clearUpdateRanges(); this.q.clearUpdateRanges(); this.p.addUpdateRange(0, this.n * 4); this.q.addUpdateRange(0, this.n * 2); this.p.needsUpdate = this.q.needsUpdate = true; } }
}

// Rain streaks, snow, ash and hail in a box that travels with the camera.
export class Precip {
  constructor(cap, terrain, U) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const r = new Float32Array(cap * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = 0; this.g = g; this.cap = cap;
    this.u = { uTime: U.uTime, uWind: U.uWind, uRain: { value: 0 }, uSnowF: { value: 0 }, uAsh: { value: 0 }, uHail: { value: 0 }, uAmb: U.uAmb, uSunCol: U.uSunCol, uFogCol: U.uFogCol, uFall: { value: 0 }, uDrift: { value: new THREE.Vector2() }, tHeight: { value: terrain.tHeight } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 aR;uniform float uTime,uRain,uSnowF,uAsh,uHail,uFall;uniform vec3 uWind;uniform vec2 uDrift;varying vec2 u;varying vec3 k;
void main(){float tot=uRain+uSnowF+uAsh+uHail;float s=aR.w*tot;float m=s<uRain?0.:s<uRain+uSnowF?1.:s<uRain+uSnowF+uAsh?2.:3.;float B=m<.5?56.:m<2.5?40.:64.;float sp=m<.5?1.:m<1.5?.075:m<2.5?.045:1.25;
 vec3 p=aR.xyz*B;p.y-=uFall*sp;p.xz+=uDrift*(m<.5?.7:m<2.5?1.:.5);if(m>.5&&m<2.5){p.x+=sin(uTime*1.3+aR.w*90.)*1.1;p.z+=cos(uTime*1.1+aR.w*70.)*1.1;}
 vec3 c=cameraPosition;p=c+mod(p-c+B*.5,B)-B*.5;vec3 vel=m<.5?vec3(uWind.x*.7,-32.,uWind.z*.7):vec3(0.,-1.,0.);vec3 up=normalize(vel);vec3 V=normalize(p-c);vec3 rt=normalize(cross(up,V));float d=length(p-c);
 vec2 z=m<.5?vec2(.0028+d*.00026,.42+aR.w*.35):m<1.5?vec2(.022+d*.0011):m<2.5?vec2(.026+d*.0011):vec2(.05+d*.0012);if(m>.5){rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);}
 vec3 w=p+rt*position.x*z.x+up*position.y*z.y;u=position.xy;k=vec3(m,smoothstep(B*.5,B*.3,d)*smoothstep(.6,2.5,d),tot);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec2 u;varying vec3 k;uniform vec3 uAmb,uSunCol,uFogCol;void main(){float a=k.x<.5?(1.-abs(u.x))*(1.-u.y*u.y)*.24:smoothstep(1.,.25,length(u))*.85;vec3 l=uAmb*1.5+uSunCol*.28;vec3 c=k.x<.5?l*1.05+.02:k.x<1.5?l*1.15:k.x<2.5?l*.22:l*1.1;gl_FragColor=vec4(c,a*k.y*(k.x<.5?1.:.9));}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  update(dt, w, hail) {
    const u = this.u; u.uRain.value = w.rain; u.uSnowF.value = w.snow; u.uAsh.value = w.ash; u.uHail.value = hail; u.uFall.value = (u.uFall.value + dt * 34) % 71680; u.uDrift.value.x += u.uWind.value.x * dt; u.uDrift.value.y += u.uWind.value.z * dt;
    const t = w.rain + w.snow + w.ash + hail; this.g.instanceCount = Math.floor(this.cap * clamp(t)); this.mesh.visible = t > .02;
  }
}

// Branching lightning ribbons.
export class Bolts {
  constructor(U) {
    this.cap = 6000; this.g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(this.cap * 12), 3); this.oth = new THREE.BufferAttribute(new Float32Array(this.cap * 12), 3); this.inf = new THREE.BufferAttribute(new Float32Array(this.cap * 12), 3);
    const ix = []; for (let i = 0; i < this.cap; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    for (const [k, a] of [['position', this.pos], ['oth', this.oth], ['inf', this.inf]]) { a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, a); } this.g.setIndex(ix); this.g.setDrawRange(0, 0);
    this.list = [];
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 oth,inf;varying vec2 k;void main(){vec3 d=normalize(oth-position);vec3 r=normalize(cross(d,normalize(cameraPosition-position)));float dist=length(cameraPosition-position);k=vec2(inf.x,inf.z);gl_Position=projectionMatrix*viewMatrix*vec4(position+r*inf.x*inf.y*(.42+dist*.0016),1.);}`,
      fragmentShader: `varying vec2 k;void main(){float a=1.-abs(k.x);gl_FragColor=vec4((vec3(.42,.58,1.)*pow(a,2.6)*2.4+vec3(17.,18.,20.)*pow(a,9.))*k.y,1.);}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  strike(x0, y0, z0, x1, y1, z1, w = 1.7, br = .35, hold = .28) {
    // Halve the line over and over, pushing each middle point aside, so the kinks have every size the way real strokes do
    const seg = [], path = (a, b, w, depth) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let pts = [a, b], j = L * .13; const lv = clamp(Math.ceil(Math.log2(L / 7)), 2, 7);
      for (let k = 0; k < lv; k++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; o.push([(p[0] + q[0]) / 2 + rnd(-j, j), (p[1] + q[1]) / 2 + rnd(-j, j) * .55, (p[2] + q[2]) / 2 + rnd(-j, j)], q); } pts = o; j *= .54; }
      const n = pts.length - 1; for (let i = 1; i <= n; i++) {
        const p = pts[i - 1], q = pts[i], t = i / n; if (seg.length > 1400) return; seg.push([p, q, w * (1 - t * (depth ? .85 : .12))]);
        if (depth < 3 && i < n * .9 && Math.random() < br * 9 / n * (depth ? .8 : 1)) { const l = L * rnd(.12, .42) * (1 - t * .5), dx = b[0] - a[0], dz = b[2] - a[2]; path(q, [q[0] + rnd(-l, l) * .8 + dx * .08, q[1] - l * rnd(.35, 1), q[2] + rnd(-l, l) * .8 + dz * .08], w * .42, depth + 1); }
      }
    };
    path([x0, y0, z0], [x1, y1, z1], w, 0); this.list.push({ seg, t: 0, hold }); if (this.list.length > 14) this.list.shift(); this.build();
  }
  build() {
    let n = 0; for (const b of this.list) for (const [p, q, w] of b.seg) {
      if (n >= this.cap) break; const i = n * 12, a = Math.max(0, b.a ?? 1); const hot = Math.min(1, w * .75); const nx = [2 * q[0] - p[0], 2 * q[1] - p[1], 2 * q[2] - p[2]];
      this.pos.array.set([...p, ...p, ...q, ...q], i); this.oth.array.set([...q, ...q, ...nx, ...nx], i); this.inf.array.set([-1, w, a * hot, 1, w, a * hot, -1, w, a * hot, 1, w, a * hot], i); n++;
    }
    this.g.setDrawRange(0, n * 6); this.pos.needsUpdate = this.oth.needsUpdate = this.inf.needsUpdate = true; this.mesh.visible = n > 0;
  }
  update(dt) { if (!this.list.length) return; for (const b of this.list) { b.t += dt; b.a = b.t < b.hold ? (Math.random() < .3 ? .35 : 1) : 1 - (b.t - b.hold) / .16; } this.list = this.list.filter(b => b.a > 0); this.build(); }
}
