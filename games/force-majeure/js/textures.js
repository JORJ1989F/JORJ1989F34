// Force Majeure - every surface texture is painted on the graphics card at load time.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { RNG, TAU } from './util.js';

const NOISE = /* glsl */`
float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+vec2(.137,.713));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
vec2 hs2(vec2 p){return vec2(hs(p),hs(p+57.31));}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 float a=hs(mod(i,per)),b=hs(mod(i+vec2(1,0),per)),c=hs(mod(i+vec2(0,1),per)),d=hs(mod(i+1.,per));
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 u,float f,int o){float s=0.,a=.5,n=0.;for(int i=0;i<9;i++){if(i>=o)break;s+=a*vn(u*f,f);n+=a;f*=2.;a*=.5;}return s/n;}
float rg(vec2 u,float f,int o){float s=0.,a=.5,n=0.;for(int i=0;i<9;i++){if(i>=o)break;float v=1.-abs(vn(u*f,f)*2.-1.);s+=a*v*v;n+=a;f*=2.;a*=.55;}return s/n;}
vec3 wo(vec2 u,float f){vec2 p=u*f,i=floor(p),q=fract(p);float a=9.,b=9.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,f),o=hs2(c);float d=length(g+o-q);if(d<a){b=a;a=d;id=hs(c+3.7);}else if(d<b)b=d;}
 return vec3(a,b,id);}
`;
// Each returns (height, colour variation), both 0..1. Colour itself is mixed in the surface shaders.
const SURF = {
  grass: `float a=fb(u+vec2(fb(u,8.,3)*.02),16.,5);float b=vn(u*vec2(220.,70.),220.*0.+70.*0.+1024.);
    float s=rg(u+fb(u,6.,3)*.05,48.,4);float c=wo(u,64.).x;return vec2(s*.55+a*.3+(1.-c)*.35,a*.55+s*.3+c*.25);`,
  rock: `vec2 w=u+vec2(fb(u,4.,5),fb(u+.37,4.,5))*.13;float r=rg(w,5.,7);vec3 c=wo(w,9.);float k=smoothstep(.0,.09,c.y-c.x);
    float st=fb(vec2(u.x,u.y)+w*.1,24.,5);return vec2(r*.6+k*.22+st*.25,r*.45+st*.35+c.z*.2);`,
  sand: `float a=fb(u,12.,7);vec3 p=wo(u,70.);float peb=smoothstep(.32,.1,p.x)*step(.72,p.z);float rp=vn(u*vec2(40.,40.)+fb(u,5.,3)*3.,40.);
    return vec2(a*.45+peb*.45+rp*.14+vn(u*512.,512.)*.12,a*.6+p.z*peb*.4+vn(u*512.,512.)*.2);`,
  asphalt: `vec3 g=wo(u,190.);float a=fb(u,6.,6);vec2 w=u+vec2(fb(u,10.,4),fb(u+.5,10.,4))*.05;vec3 c=wo(w,5.);
    float cr=smoothstep(.0,.018,c.y-c.x)*.7+.3;float pa=step(.8,wo(u,4.).z);
    return vec2(((1.-g.x)*.35+a*.2+.35)*cr,(a*.6+g.z*.35)*cr-pa*.12);`,
  ripple: `vec2 w=u+vec2(fb(u,6.,3),fb(u+.4,6.,3))*.07;float a=fb(w,9.,5),b=1.-abs(fb(w+.31,14.,4)*2.-1.);return vec2(a*.6+b*.4,a);`,
  concrete: `float a=fb(u,5.,7);float s=fb(vec2(u.x,u.y*.25)+.2,32.,4);vec3 p=wo(u,90.);float h=smoothstep(.05,.2,p.x+step(p.z,.9));
    return vec2(.5+a*.2+h*.25,a*.6+s*.3+h*.1);`,
  brick: `vec2 b=u*vec2(16.,48.);float row=floor(b.y);b.x+=mod(row,2.)*.5;vec2 i=vec2(mod(floor(b.x),16.),row),f=fract(b);
    vec2 e=min(f,1.-f)*vec2(1.5,.5)/.5;float m=smoothstep(.06,.17,min(e.x*2.2,e.y*1.6));float r=hs(i+9.1);
    return vec2(m*(.62+r*.18)+fb(u,64.,4)*.2,mix(.92,r*.6+fb(u,32.,4)*.25,m));`,
  shingle: `vec2 b=u*vec2(20.,24.);float row=floor(b.y);b.x+=hs(vec2(row,3.))*7.;vec2 i=vec2(mod(floor(b.x),20.),row),f=fract(b);
    float r=hs(i+4.4);float gap=smoothstep(.0,.06,min(f.x,1.-f.x));return vec2((1.-f.y)*.6*gap+r*.18+vn(u*400.,400.)*.16,r*.6+fb(u,16.,5)*.4*gap);`
};

export function makeTextures(renderer, size) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const an = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const out = {};
  const depth = { grass: .010, rock: .024, sand: .006, asphalt: .004, concrete: .004, brick: .006, shingle: .010, ripple: .020 };
  for (const k in SURF) {
    const s = k === 'rock' || k === 'grass' || k === 'asphalt' ? size : size / 2;
    const rt = new THREE.WebGLRenderTarget(s, s, {
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: an
    });
    quad.material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;${NOISE}
vec2 M(vec2 u){u=fract(u);${SURF[k]}}
void main(){float e=${(1 / s).toFixed(7)};vec2 a=M(u);float hx=M(u+vec2(e,0.)).x,hy=M(u+vec2(0.,e)).x;
vec3 n=normalize(vec3((a.x-hx)*${depth[k].toFixed(4)}/e,(a.x-hy)*${depth[k].toFixed(4)}/e,1.));
gl_FragColor=vec4(n.xy*.5+.5,clamp(a.y,0.,1.),clamp(a.x,0.,1.));}`
    });
    renderer.setRenderTarget(rt); renderer.render(scene, cam);
    quad.material.dispose();
    out[k] = rt.texture;
  }
  renderer.setRenderTarget(null);
  out.foliage = foliage(size, an);
  out.noise3 = noise3();
  return out;
}

// 64-cubed tiling cloud noise: soft lumps in red, fine detail in green.
function noise3() {
  const N = 64, d = new Uint8Array(N * N * N * 2), r = new RNG(5);
  const lat = f => { const a = new Float32Array(f * f * f); for (let i = 0; i < a.length; i++) a[i] = r.next(); return a; };
  const vals = [4, 8, 16, 32].map(f => ({ f, a: lat(f) }));
  const pts = [4, 8].map(f => ({ f, x: lat(f), y: lat(f), z: lat(f) }));
  const s5 = t => t * t * (3 - 2 * t);
  const vn = (o, x, y, z) => {
    const f = o.f, X = x * f, Y = y * f, Z = z * f, i = X | 0, j = Y | 0, k = Z | 0, u = s5(X - i), v = s5(Y - j), w = s5(Z - k);
    const g = (a, b, c) => o.a[((c % f) * f + (b % f)) * f + (a % f)];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(g(i, j, k), g(i + 1, j, k), u), l(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), l(l(g(i, j, k + 1), g(i + 1, j, k + 1), u), l(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w);
  };
  const wo = (o, x, y, z) => {
    const f = o.f, X = x * f, Y = y * f, Z = z * f, i = X | 0, j = Y | 0, k = Z | 0; let m = 9;
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const q = (((k + c + f) % f) * f + ((j + b + f) % f)) * f + ((i + a + f) % f);
      const dx = i + a + o.x[q] - X, dy = j + b + o.y[q] - Y, dz = k + c + o.z[q] - Z, e = dx * dx + dy * dy + dz * dz;
      if (e < m) m = e;
    }
    return 1 - Math.min(1, Math.sqrt(m));
  };
  let n = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = x / N, b = y / N, c = z / N;
    const v = vn(vals[0], a, b, c) * .5 + vn(vals[1], a, b, c) * .28 + vn(vals[2], a, b, c) * .14 + vn(vals[3], a, b, c) * .08;
    const w = wo(pts[0], a, b, c) * .65 + wo(pts[1], a, b, c) * .35;
    d[n++] = Math.max(0, Math.min(255, (v * .55 + w * .5 - .02) * 255));
    d[n++] = Math.max(0, Math.min(255, (vn(vals[2], a, b, c) * .5 + vn(vals[3], a, b, c) * .3 + wo(pts[1], a, b, c) * .25) * 255));
  }
  const t = new THREE.Data3DTexture(d, N, N, N);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

// Leaf cluster, pine branch, palm frond and grass tuft, painted leaf by leaf into one sheet.
function foliage(size, an) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), h = size / 2, r = new RNG(9);
  const leaf = (x, y, l, w, a, col) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, col[0]); gr.addColorStop(.5, col[1]); gr.addColorStop(1, col[2]);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .4, -w, l, 0); g.quadraticCurveTo(l * .4, w, 0, 0); g.fill();
    g.strokeStyle = 'rgba(230,240,180,.35)'; g.lineWidth = size / 2048; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .95, 0); g.stroke(); g.restore();
  };
  const green = (b, hue = 92, s = 45) => [`hsl(${hue + r.r(-9, 9)} ${s}% ${b * 1.25}%)`, `hsl(${hue + r.r(-9, 9)} ${s}% ${b}%)`, `hsl(${hue} ${s}% ${b * .68}%)`];
  const clip = (qx, qy, f) => { g.save(); g.beginPath(); g.rect(qx * h, qy * h, h, h); g.clip(); g.translate(qx * h, qy * h); f(); g.restore(); };
  clip(0, 0, () => {
    g.strokeStyle = '#4a3a28'; g.lineWidth = h * .008;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(h * .5, h * .5); const a = r.r(0, TAU); g.quadraticCurveTo(h * (.5 + Math.cos(a) * .2), h * (.5 + Math.sin(a) * .2), h * (.5 + Math.cos(a + .3) * .4), h * (.5 + Math.sin(a + .3) * .4)); g.stroke(); }
    for (let i = 0; i < 260; i++) {
      const a = r.r(0, TAU), d = Math.sqrt(r.next()) * .4, b = 20 + 26 * (i / 260) + r.r(-4, 4);
      leaf(h * (.5 + Math.cos(a) * d), h * (.5 + Math.sin(a) * d), h * r.r(.07, .105), h * r.r(.022, .034), a + r.r(-1.1, 1.1), green(b));
    }
  });
  clip(1, 0, () => {
    g.strokeStyle = '#4b3826'; g.lineWidth = h * .012; g.beginPath(); g.moveTo(h * .5, h * .99); g.lineTo(h * .5, h * .05); g.stroke();
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) {
      const y = h * (.95 - i * .06), L = h * (.44 - i * .026);
      g.strokeStyle = '#4b3826'; g.lineWidth = h * .005; g.beginPath(); g.moveTo(h * .5, y); g.lineTo(h * .5 + s * L, y - L * .42); g.stroke();
      for (let k = 0; k < 34; k++) {
        const t = k / 34, x0 = h * .5 + s * L * t, y0 = y - L * .42 * t, n = h * .05 * (1.1 - t * .5);
        for (const v of [-1, 1]) {
          g.strokeStyle = `hsl(${112 + r.r(-14, 14)} ${32 + r.r(0, 12)}% ${17 + r.r(0, 17)}%)`; g.lineWidth = h * .0042;
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + s * n * .7, y0 - n * .25 + v * n * .75); g.stroke();
        }
      }
    }
  });
  clip(0, 1, () => {
    g.strokeStyle = '#8b8a4a'; g.lineWidth = h * .012; g.beginPath(); g.moveTo(h * .5, h); g.lineTo(h * .5, h * .02); g.stroke();
    for (let i = 0; i < 62; i++) for (const s of [-1, 1]) {
      const t = i / 62, y = h * (.97 - t * .93), L = h * .46 * Math.sin(Math.PI * Math.min(1, .12 + t * .86)) ** .6;
      leaf(h * .5, y, L, h * .013, s > 0 ? -.55 - t * .5 : Math.PI + .55 + t * .5, green(26 + r.r(0, 14), 84, 42));
    }
  });
  clip(1, 1, () => {
    for (let i = 0; i < 46; i++) {
      const x = h * r.r(.16, .84), H = h * r.r(.5, .95), b = h * r.r(-.18, .18), w = h * r.r(.008, .016);
      const gr = g.createLinearGradient(0, h, 0, h - H); gr.addColorStop(0, 'hsl(86 38% 16%)'); gr.addColorStop(1, `hsl(${r.r(66, 92)} 46% ${r.r(34, 50)}%)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, h); g.quadraticCurveTo(x, h - H * .6, x + b, h - H); g.quadraticCurveTo(x + w, h - H * .6, x + w, h); g.fill();
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = true;
  return t;
}
