// Force Majeure - the towns: layout, buildings that break floor by floor, traffic, boats and landmarks.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { DOM, HALF, HN, HC, SN, SC, GX, GZ, BL, NBX, NBZ, RNG, TAU, clamp, lerp, smooth, noise2, polyDist, rnd } from './util.js';
import { MAP, ROADS } from './maps.js';
import { facadeMaterial, FLOOR } from './facade.js';
import { writeInst, join, mat4 } from './bodies.js';
import { Herd } from './cull.js';

const Q0 = new THREE.Quaternion(), QT = new THREE.Quaternion(), V = new THREE.Vector3(), AX = new THREE.Vector3();
const DUST = [.40, .37, .33];

// What each block holds: 0 none, .3 houses, .5 paved, .8 park
export function blockTypes() {
  const K = { H: 'house', M: 'mid', T: 'tower', P: 'park', O: 'hotel', D: 'port', S: 'shop' }, t = new Uint8Array(NBX * NBZ), kind = [];
  for (let j = 0; j < NBZ; j++) for (let i = 0; i < NBX; i++) { const k = K[MAP.rows[j][i]]; kind.push(k); t[j * NBX + i] = { house: 76, park: 204 }[k] || 128; }
  return { t, kind };
}

export class City {
  constructor(ctx, tex, q) {
    this.ctx = ctx; this.T = ctx.terrain; this.U = ctx.U; this.q = q; this.group = new THREE.Group();
    this.b = []; this.c = []; this.groups = []; this.dirty = new Set(); this.map = new Int16Array(HN * HN).fill(-1); this.props = [];
    this.buildLayout(); this.buildMeshes(tex); this.buildStreet(tex); this.buildLandmarks(tex); this.buildCars(); this.buildBoats(); this.buildPeople();
    this.reset(true);
  }
  // ---------- layout ----------
  add(o) {
    const T = this.T, id = this.b.length, w = o.tiers[0].w, d = o.tiers[0].d; let y = 1e9;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.min(y, T.h0 ? T.height0(o.x + a * w / 2, o.z + b * d / 2) : T.height(o.x + a * w / 2, o.z + b * d / 2));
    const b = { id, x: o.x, z: o.z, w, d, y, base: y, style: o.style, levels: [], n: 0, str: o.str || 1, color: o.color, seed: this.R.next(), kind: o.kind || '', burnable: o.burn ?? .6 };
    const fh = FLOOR[o.style] || 3.4, col = new THREE.Color(o.color); let ty = 0; const total = o.tiers.reduce((s, t) => s + t.floors, 0); b.h = total * fh; b.fpc = o.fpc || (total > 24 ? 3 : total > 10 ? 2 : 1);
    o.tiers.forEach((t, ti) => {
      const nx = clamp(Math.round(t.w / 11), 1, 3), nz = clamp(Math.round(t.d / 11), 1, 3), cw = t.w / nx, cd = t.d / nz, ox = o.x + (t.ox || 0) - t.w / 2, oz = o.z + (t.oz || 0) - t.d / 2, topY = ty + t.floors * fh;
      for (let f = 0; f < t.floors; f += b.fpc) {
        const n = Math.min(b.fpc, t.floors - f), hh = n * fh, l = b.levels.length, ext = l === 0 ? 2 : 0, L = [];
        for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) L.push(this.chunk(b, l, 0, ox + (i + .5) * cw, y + ty + hh / 2 - ext / 2, oz + (k + .5) * cd, cw, hh + ext, cd, i * cw, ty - ext, k * cd, t.w, topY, t.d, o.style, col));
        b.levels.push(L); b.n += L.length;
        if (o.style === 9) for (let e = 1; e <= n; e++) this.aux(b, l, o.x + (t.ox || 0), y + ty + e * fh - .1, o.z + (t.oz || 0), t.w + 2.6, .28, t.d + 2.6, 11, '#d9d6cf');
        ty += hh;
      }
      if (o.style < 3 || o.style === 9) this.aux(b, b.levels.length - 1, o.x + (t.ox || 0), y + ty + .45, o.z + (t.oz || 0), t.w + .7, .95, t.d + .7, 11, o.style === 0 ? '#7b8288' : '#' + new THREE.Color(o.color).lerp(_grey, .78).getHexString());
    });
    b.top = y + ty; b.h = ty;
    if (o.roof) {
      const rh = o.roof.h, L = b.levels.length - 1, rw = w + (o.roof.over ?? 1.1), rd = d + (o.roof.over ?? 1.1), n = Math.max(1, Math.round(w / 9)), rc = new THREE.Color(o.roof.color);
      const turn = o.roof.turn; const list = [];
      for (let i = 0; i < n; i++) list.push(this.chunk(b, L + 1, 1, o.x - rw / 2 + (i + .5) * rw / n, y + ty + rh / 2, o.z, rw / n, rh, rd, i * rw / n, 0, 0, rw, rh, rd, o.roof.style, rc, turn));
      b.levels.push(list); b.n += list.length; b.top += rh;
    }
    if (o.extra) o.extra(b, y + ty);
    b.val = (o.val || 1) * b.w * b.d * b.h * 1.1e-3; b.L0 = b.levels.length; // millions of dollars
    this.b.push(b);
    const i0 = Math.floor((o.x - w / 2 + HALF) / HC), i1 = Math.floor((o.x + w / 2 + HALF) / HC), j0 = Math.floor((o.z - d / 2 + HALF) / HC), j1 = Math.floor((o.z + d / 2 + HALF) / HC);
    b.cells = []; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (i >= 0 && j >= 0 && i < HN && j < HN) b.cells.push(j * HN + i);
    return b;
  }
  chunk(b, l, mesh, x, y, z, sx, sy, sz, ox, oy, oz, dw, dh, dd, style, col, aux = false) {
    this.c.push({ b: b.id, l, m: mesh, x, y, z, sx, sy, sz, ox, oy, oz, dw, dh, dd, style, col, aux, hp: 1, st: 0, dmg: 0, burn: 0, slot: 0 }); return this.c.length - 1;
  }
  aux(b, l, x, y, z, sx, sy, sz, style, color) { const id = this.chunk(b, l, 0, x, y, z, sx, sy, sz, 0, y - b.y - sy / 2, 0, sx, 1e3, sz, style, new THREE.Color(color), true); (b.auxs || (b.auxs = [])).push(id); return id; }

  buildLayout() {
    const R = this.R = new RNG(1207), { t, kind } = blockTypes(); this.kind = kind;
    this.U.tBlocks.value = new THREE.DataTexture(t, NBX, NBZ, THREE.RedFormat, THREE.UnsignedByteType); this.U.tBlocks.value.unpackAlignment = 1; this.U.tBlocks.value.needsUpdate = true;
    const F = MAP.floors, HS = { h: [2.3, 3.6], over: 1.1, two: .45, ...MAP.house }, PL = MAP.pal || {}; let glass = ['#7d939f', '#647d8d', '#8f9a9d', '#56707b', '#6f8885', '#857f72'], stone = ['#b9ad98', '#a39a8c', '#c9c2b4', '#8f8a82', '#ad8f74'], brick = ['#7f4a3a', '#6b3d32', '#8d6350', '#7a584a', '#96755f', '#5f4239', '#a08a74'];
    let side = ['#b9bcb6', '#93a0a3', '#c4baa2', '#9aa08c', '#ab9684', '#828f99', '#c8c4ba', '#8d5a50', '#76827a', '#b3a077'], roofs = ['#5a4a42', '#6b4b40', '#43474c', '#7a4a3a', '#4d5650', '#39404a'], hotels = ['#e3ddd0', '#d9c9b2', '#cfd8d8', '#e6cfc0']; stone = PL.stone || stone; brick = PL.brick || brick; side = PL.side || side; roofs = PL.roofs || roofs; hotels = PL.hotel || hotels;
    const hvac = (n) => (b, y) => { const L = b.levels.length - 1, sc = b.style ? 1 : .55, X = () => b.x + R.r(-.34, .34) * b.w * sc, Z = () => b.z + R.r(-.34, .34) * b.d * sc;
      this.aux(b, L, X(), y + 1.7, Z(), R.r(3, 4.2), 2.9, R.r(3, 5), 11, R.pick(['#8c857a', '#7a6a5d', '#8f9190'])); for (let i = 0; i < 4; i++) this.aux(b, L, X(), y + 1.1, Z(), .5, 1.4, .5, 12, '#8b9093'); { const h = R.chance(.5), l = R.r(4, 8); this.aux(b, L, X(), y + .95, Z(), h ? l : .8, .7, h ? .8 : l, 12, '#9a9fa1'); } for (let i = 0; i < n; i++) { const w = R.r(2, 4.5), h = R.r(1.4, 2.8), d = R.r(2, 4); this.aux(b, b.levels.length - 1, b.x + R.r(-.32, .32) * b.w * (b.style ? 1 : .55), y + h / 2 + .8, b.z + R.r(-.32, .32) * b.d * (b.style ? 1 : .55), w, h, d, 5, R.pick(['#9a9c9d', '#7f8588', '#a8a294'])); } };
    const house = (x, z, turn = false) => {
      const w = R.r(8.4, 9.8), d = R.r(8, 10.5), fl = R.chance(HS.two) ? 2 : 1, rc = R.pick(roofs), sc = R.pick(side);
      this.add({
        x, z, style: 3, color: sc, tiers: [{ w: turn ? d : w, d: turn ? w : d, floors: fl }], str: .55, burn: 1, val: 5, kind: 'house', roof: { h: R.r(HS.h[0], HS.h[1]), style: 7, color: rc, over: HS.over },
        extra: (b, y) => { this.aux(b, b.levels.length - 1, x + R.r(-3, 3), y + 1.9, z + R.r(.8, 2.4), .74, 3.4, .66, 11, R.pick(['#6a4d43', '#7a6a60', '#5d5550'])); if (R.chance(.55)) this.aux(b, 0, x + b.w / 2 - 1.6, b.y + 1.15, z + b.d / 2 + 1, 2.8, .16, 2.4, 11, '#cfcac0'); if (HS.over < 2) for (const e of [-1.2, 1.2]) this.aux(b, 0, x + b.w / 2 - 1.6 + e, b.y + .1, z + b.d / 2 + 2, .13, 2.1, .13, 11, '#d8d4ca'); }
      });
    };
    let tallest = false;
    for (let j = 0; j < NBZ; j++) for (let i = 0; i < NBX; i++) {
      const cx = GX + (i + .5) * BL, cz = GZ + (j + .5) * BL, k = kind[j * NBX + i];
      if (k === 'tower') {
        const n = R.chance(.45) ? 1 : 2;
        for (let m = 0; m < n; m++) {
          const x = n === 1 ? cx : cx + (m ? 11.5 : -11.5), s = R.chance(.58) ? 0 : 1, w = n === 1 ? R.r(26, 34) : R.r(17, 20), d = n === 1 ? R.r(26, 34) : R.r(24, 36);
          let f = R.i(F.tower[0], F.tower[1]), tiers; const big = !tallest && i === 4 && j === 3 && m === 0; if (big) { tallest = true; f = F.big; }
          if (f > 17) { const a = Math.round(f * R.r(.15, .3)), c = big && F.big > 30 ? Math.round(F.big / 3) : 0; tiers = [{ w, d, floors: a }, { w: w * .78, d: d * .78, floors: f - a - c }]; if (c) tiers.push({ w: w * .55, d: d * .55, floors: c }); } else tiers = [{ w, d, floors: f }];
          this.add({ x, z: cz, style: big ? 0 : s, color: R.pick(s && !big ? stone : glass), tiers, str: s ? 1.9 : 1.5, burn: .35, val: 9, kind: 'tower', extra: (b, y) => { hvac(3)(b, y); if (big || R.chance(.3)) { const h = big ? F.big * .74 : R.r(9, 18); this.aux(b, b.levels.length - 1, x, y + h / 2, cz, big ? 1.5 : .7, h, big ? 1.5 : .7, 12, '#b9bec2'); b.spire = [x, y + h, cz]; } } });
        }
      } else if (k === 'mid') {
        for (const [ax, az] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
          if (R.chance(.08)) continue; const s = R.chance(.66) ? 2 : 1;
          this.add({ x: cx + ax, z: cz + az, style: s, color: R.pick(s === 2 ? brick : stone), tiers: [{ w: R.r(17, 21), d: R.r(17, 21), floors: R.i(F.mid[0], F.mid[1]) }], str: s === 2 ? .95 : 1.35, burn: .65, val: 6, kind: 'mid', extra: hvac(2) });
        }
      } else if (k === 'house') for (let m = 0; m < 4; m++) for (const s of [-1, 1]) { if (!R.chance(.07)) house(cx - 16.9 + m * 11.25, cz + s * (15.6 + R.r(-1, 1))); }
      else if (k === 'hotel') this.add({ x: cx, z: cz + 3, style: 9, color: R.pick(hotels), tiers: [{ w: R.r(34, 40), d: 16, floors: R.i(F.hotel[0], F.hotel[1]) }], fpc: 2, str: 1.4, burn: .5, val: 8, kind: 'hotel', ...(MAP.shopRoof ? { roof: { h: 5.5, style: 7, color: R.pick(roofs), over: 2.8 } } : { extra: hvac(3) }) });
      else if (k === 'shop') for (const s of [-1, 1]) { let x = cx - 22; while (x < cx + 14) { const w = R.r(8.5, 14), d = R.r(15, 19), st = R.chance(.6) ? 2 : 1; if (x + w > cx + 23) break; if (!R.chance(.07)) this.add({ x: x + w / 2, z: cz + s * 12.2, style: MAP.shopRoof ? 3 : st, color: R.pick(MAP.shopRoof ? side : st === 2 ? brick : stone), tiers: [{ w: w - .35, d, floors: R.i(F.shop[0], F.shop[1]) }], str: .85, burn: .75, val: 6, kind: 'mid', ...(MAP.shopRoof ? { roof: { h: R.r(3.2, 4.6), style: 7, color: R.pick(roofs), over: 1.6 } } : { extra: (b, y) => { for (let q = 0; q < 2; q++) this.aux(b, b.levels.length - 1, b.x + R.r(-.3, .3) * b.w, y + 1.4, b.z + R.r(-.3, .3) * b.d, R.r(1.5, 2.6), 1.5, R.r(1.5, 2.6), 5, '#9a9c9d'); } }) }); x += w; } }
      else if (k === 'port') for (const s of [-1, 1]) this.add({ x: cx, z: cz + s * 11.8, style: 4, color: R.pick(['#8a9aa3', '#a3927b', '#7d8f86', '#a55a44', '#c2c2ba']), tiers: [{ w: R.r(36, 42), d: 19, floors: 1 }], str: .75, burn: .55, val: 7, kind: 'warehouse', roof: { h: 2.6, style: 8, color: R.pick(['#8d959a', '#6f7a80', '#9d6a55']), over: .8 } });
    }
    // Countryside: farmsteads and hillside houses along the roads
    for (const [x, z] of MAP.farms) {
      if (this.T.height(x, z) < 2) continue; house(x, z);
      this.add({ x: x + 22, z: z + 7, style: 10, color: R.pick(['#8e2f22', '#7a3a26', '#a89c88']), tiers: [{ w: 17, d: 11, floors: 1 }], str: .5, burn: 1, val: 3, kind: 'barn', roof: { h: 4.6, style: 8, color: '#7e8588' } });
      this.add({ x: x + 36, z: z + 3, style: 11, color: '#b4b7b6', tiers: [{ w: 4.4, d: 4.4, floors: 4 }], str: .8, burn: .1, val: 3, kind: 'silo' });
    }
    for (let r = 0; r < ROADS.length; r++) { const p = ROADS[r]; for (let i = 8; i < p.length - 6; i += 7) { if (R.chance(.35)) continue; const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = R.chance(.5) ? 1 : -1, x = a[0] - (b[1] - a[1]) / L * 17 * s, z = a[1] + (b[0] - a[0]) / L * 17 * s, g = this.T.grad(x, z, {}); const h = this.T.height(x, z); if (h > MAP.low && h < 120 && Math.hypot(g.x, g.z) < .34 && !(x > -75 && x < 435 && z > -75 && z < 375) && !this.b.some(q => Math.hypot(q.x - x, q.z - z) < 22) && ROADS.every(q => polyDist(x, z, q).d > 13) && !(MAP.pond && Math.hypot(x - MAP.pond[0], z - MAP.pond[1]) < 52) && !(MAP.ice && this.T.reg(x, z, 1) > .1) && (MAP.id === 'plains' ? R.chance(.3) : this.T.reg(x, z, 1) < .3)) house(x, z, R.chance(.5)); } }
    // Stacked containers on the apron: loose cargo, not a building
if (MAP.marks.includes('ship')) { const Q = MAP.quay; const yard = { id: this.b.length, x: 330, z: 373, w: 190, d: 8, y: Q, base: Q, top: Q + 8.8, h: 9, style: 6, levels: [], n: 1, val: 0, str: .5, seed: .3, kind: 'yard', burnable: 0, cells: [], fpc: 1, L0: 0 }; this.b.push(yard);
    const cc = ['#a63a2a', '#2f5f7a', '#c98b2b', '#4a7a55', '#8a8f92', '#d8d4c8']; for (let i = 0; i < 26; i++) { const x = 246 + (i % 13) * 13.2, z = 371 + (i > 12 ? 3.4 : 0); for (let y = 0; y < R.i(1, 4); y++) { const id = this.aux(yard, 0, x + R.r(-.2, .2), Q + 1.28 + y * 2.6, z, 12.2, 2.55, 2.44, 6, R.pick(cc)); this.c[id].oy = y * 2.6; } } }
    this.map.fill(-1); this.b.forEach(b => b.cells.forEach(k => this.map[k] = b.id)); this.total = this.b.filter(b => b.kind !== 'yard').length;
    this.totalVal = this.b.reduce((s, b) => s + b.val, 0);
  }

  buildMeshes(tex) {
    const { mat, dep } = facadeMaterial(tex, this.U), boxG = new THREE.BoxGeometry(1, 1, 1), pr = [];
    { // unit gable roof, ridge along x
      const A = [-.5, -.5, -.5], B = [.5, -.5, -.5], C = [.5, -.5, .5], D = [-.5, -.5, .5], E = [-.5, .5, 0], F = [.5, .5, 0], tri = (n, ...p) => p.forEach(v => pr.push([v, n])); const s = Math.SQRT1_2;
      tri([0, s, s], D, C, F, D, F, E); tri([0, s, -s], B, A, E, B, E, F); tri([-1, 0, 0], A, D, E); tri([1, 0, 0], C, B, F); tri([0, -1, 0], A, B, C, A, C, D);
    }
    const roofG = new THREE.BufferGeometry(); roofG.setAttribute('position', new THREE.Float32BufferAttribute(pr.flatMap(p => p[0]), 3)); roofG.setAttribute('normal', new THREE.Float32BufferAttribute(pr.flatMap(p => p[1]), 3));
    this.m = [boxG, roofG].map((g, mi) => {
      const ids = this.c.map((c, i) => i).filter(i => this.c[i].m === mi), n = ids.length, at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); g.setAttribute(k, a); return a; };
      const O = at('aOrg', 3), S = at('aSize', 3), D = at('aDim', 3), I = at('aInfo', 4), mesh = new THREE.InstancedMesh(g, mat, n); I.setUsage(THREE.DynamicDrawUsage); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      ids.forEach((id, s) => { const c = this.c[id]; c.slot = s; O.array.set([c.ox, c.oy, c.oz], s * 3); S.array.set([c.sx, c.sy, c.sz], s * 3); D.array.set([c.dw, c.dh, c.dd], s * 3); I.array.set([c.style, c.aux ? this.b[c.b].seed * .37 : this.b[c.b].seed, 0, 0], s * 4); mesh.setColorAt(s, c.col); });
      mesh.customDepthMaterial = dep; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh); return { mesh, I };
    });
    // Rubble
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, seen = {}, R = new RNG(4);
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); const o = seen[k] || (seen[k] = [R.r(-.17, .17), R.r(-.17, .17), R.r(-.17, .17)]); p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]); }
    const rg = g.toNonIndexed(); rg.computeVertexNormals(); const cap = this.q.rubble;
    const rm = new THREE.MeshStandardMaterial({ roughness: .93 });
    rm.onBeforeCompile = s => {
      s.uniforms.tC = { value: tex.rock }; s.uniforms.uSnow = this.U.uSnow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vLN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=(mat3(instanceMatrix)*position)*.22+instanceMatrix[3].xyz*.013;vLN=normalize(mat3(instanceMatrix)*normal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vLN;uniform sampler2D tC;uniform float uSnow;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 an=abs(vLN);vec4 k=texture2D(tC,an.y>.6?vL.xz:an.x>.6?vL.zy:vL.xy);diffuseColor.rgb*=.45+.85*k.b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),smoothstep(.3,.8,vLN.y)*uSnow);').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3((k.rg-.5)*1.3,0.));');
    };
    this.rub = new THREE.InstancedMesh(rg, rm, cap); this.rub.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.rub.castShadow = this.rub.receiveShadow = true; this.rub.frustumCulled = false; this.rub.count = 0; this.rub.setColorAt(0, new THREE.Color(1, 1, 1)); { const lg = new THREE.BoxGeometry(1, 1, 1), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const o = seen[[lp.getX(i), lp.getY(i), lp.getZ(i)].map(v => v.toFixed(2)).join()]; lp.setXYZ(i, lp.getX(i) + o[0], lp.getY(i) + o[1], lp.getZ(i) + o[2]); } const l2 = lg.toNonIndexed(); l2.computeVertexNormals(); this.herd(this.rub, { r: 2, lite: l2, far: 110 }); } this.rubN = 0; this.rubRef = new Array(cap).fill(null);
  }

  // ---------- streetlights and other street furniture ----------
  buildStreet() {
    const cyl = (r, h, s = 8) => new THREE.CylinderGeometry(r * .7, r, h, s), pts = [];
    for (let i = 0; i <= NBX; i++) for (let j = 0; j < NBZ; j++) { pts.push([GX + i * BL + 6.2, GZ + j * BL + 15, Math.PI], [GX + i * BL - 6.2, GZ + j * BL + 45, 0]); }
    for (let j = 0; j <= NBZ; j++) for (let i = 0; i < NBX; i++) { pts.push([GX + i * BL + 15, GZ + j * BL + 6.2, Math.PI / 2], [GX + i * BL + 45, GZ + j * BL - 6.2, -Math.PI / 2]); }
    const g = join([{ g: cyl(.11, 7.4), m: mat4(0, 3.7, 0) }, { g: cyl(.2, .8), m: mat4(0, .4, 0) }, { g: new THREE.BoxGeometry(2.2, .09, .09), m: mat4(1, 7.35, 0) }, { g: new THREE.BoxGeometry(.85, .12, .3), m: mat4(1.95, 7.33, 0) }, { g: new THREE.BoxGeometry(.7, .05, .24), m: mat4(1.95, 7.25, 0), part: 1 }]);
    const m = new THREE.MeshStandardMaterial({ color: '#3b4146', roughness: .5, metalness: .6 });
    m.onBeforeCompile = s => { s.uniforms.uNight = this.U.uNight; s.uniforms.uPower = this.U.uPower; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aPart;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;uniform float uNight,uPower;').replace('#include <emissivemap_fragment>', 'if(vP>.5)totalEmissiveRadiance+=vec3(1.,.66,.33)*16.*uNight*uPower;'); };
    this.lampPts = pts; this.lamps = new THREE.InstancedMesh(g, m, pts.length); this.lamps.castShadow = true; this.lamps.frustumCulled = false; this.lampSt = new Uint8Array(pts.length); this.herd(this.lamps, { r: 7 });
  }
  setLamp(i, st, q = null) { const [x, z, a] = this.lampPts[i]; this.lampSt[i] = st; if (!q) q = QT.setFromAxisAngle(V.set(0, 1, 0), a); writeInst(this.lamps, i, x, this.T.height(x, z), z, q, 1, 1, 1); }

  // ---------- landmarks ----------
  buildLandmarks(tex) {
    const M = (c, r = .7, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e || 0, emissiveIntensity: e ? 4 : 1 }), mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
    const steel = M('#c9ced1', .45, .5), white = M('#e6e6e2', .55), red = M('#b3261c', .5), dark = M('#2c3134', .6, .4), yel = M('#d08a16', .5, .2), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s);
    const prop = (name, x, z, h, r, str, val, build, o = {}) => { const g = new THREE.Group(), p = { name, x, z, h, r, str, val, g, hp: 1, st: 0, ...o }; build(g, p); merge(g); if (p.rotor) merge(p.rotor, true); if (p.wheel) merge(p.wheel, false, new Set(p.cabs.map(c => c[0]))); this.group.add(g); this.props.push(p); return p; };
    const has = k => MAP.marks.includes(k);
    // Wind turbines on the ridge
    for (const [x, z] of MAP.turbines) prop('Wind turbine', x, z, 62, 2.4, .9, 4, (g, p) => {
      g.add(mesh(cyl(1.1, 2.1, 58, 20), white, 0, 29, 0), mesh(box(6.5, 2.7, 2.7), white, .8, 59, 0)); const r = new THREE.Group(); r.position.set(-3, 59, 0); r.add(mesh(new THREE.SphereGeometry(1.4, 16, 12), white));
      for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.bezierCurveTo(-1.3, 5, -1, 12, -.12, 27); s.lineTo(.18, 27); s.bezierCurveTo(.6, 14, .7, 5, .5, 0); const b = mesh(new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false, curveSegments: 8 }), white); b.rotation.set(0, Math.PI / 2, 0); const h = new THREE.Group(); h.add(b); h.rotation.x = i * TAU / 3; r.add(h); } g.add(r); p.rotor = r; p.w = .6;
    });
    if (has('lighthouse')) prop('Lighthouse', 438, 384, 34, 4, 1.7, 14, (g, p) => {
      const pr = [[4.2, 0], [3.6, 8], [3, 17], [2.55, 26], [2.5, 26.4], [3.5, 26.6], [3.5, 27], [2, 27]].map(v => new THREE.Vector2(...v)); const c = document.createElement('canvas'); c.width = 8; c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#ece9e1'; q.fillRect(0, 0, 8, 256); q.fillStyle = '#b2241b'; q.fillRect(0, 60, 8, 46); q.fillRect(0, 150, 8, 46); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      g.add(mesh(new THREE.LatheGeometry(pr, 40), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })), mesh(cyl(1.9, 1.9, 3.2, 12), M('#bcd', .05, .3), 0, 28.6, 0), mesh(new THREE.ConeGeometry(2.7, 2.6, 24), red, 0, 31.5, 0), mesh(box(9, 4, 6), white, 0, 1.6, -5));
      p.lamp = mesh(new THREE.SphereGeometry(.8, 12, 8), M('#fff', .5, 0, '#ffe2a8'), 0, 28.6, 0); p.lamp.castShadow = false; g.add(p.lamp);
      p.beam = new THREE.Mesh(new THREE.ConeGeometry(13, 190, 24, 1, true).translate(0, -95, 0).rotateZ(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 p;varying vec3 n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 p;varying vec3 n,v;uniform float k;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.85,.6)*k*pow(f,1.6)*exp(-abs(p.x)*.017)*.4,1.);}' })); p.beam.position.y = 28.6; g.add(p.beam);
    });
    if (has('cranes')) for (const x of [262, 330, 398]) prop('Harbour crane', x, 383, 40, 6, 1.1, 9, g => {
      for (const a of [-7, 7]) for (const b of [-5, 5]) g.add(mesh(box(1.1, 30, 1.1), yel, a, 15, b)); for (const b of [-5, 5]) g.add(mesh(box(15, 1.2, 1), yel, 0, 12, b), mesh(box(15, 1.6, 1.2), yel, 0, 30, b)); for (const a of [-7, 7]) g.add(mesh(box(1, 1.2, 11), yel, a, 30, 0));
      g.add(mesh(box(2.4, 1.6, 62), yel, 0, 31.6, 13), mesh(box(1, 12, 1), yel, 0, 38, -4), mesh(box(4.6, 3.4, 5), dark, 0, 29, 18)); const s = mesh(box(.3, .3, 40), dark, 0, 38, 14); s.rotation.x = .29; g.add(s); g.add(mesh(box(.12, 18, .12), dark, 1, 21, 24), mesh(box(6, .5, 2.4), dark, 0, 12, 24));
    });
    if (has('watertower')) for (const [wx, wz] of [[-28, -92], ...(MAP.water2 ? [MAP.water2] : [])]) prop('Water tower', wx, wz, 30, 5, .9, 3, g => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, l = mesh(cyl(.28, .34, 21, 8), steel, Math.cos(a) * 4.6, 10.5, Math.sin(a) * 4.6); l.rotation.set(Math.sin(a) * .06, 0, -Math.cos(a) * .06 * -1); g.add(l); } g.add(mesh(new THREE.SphereGeometry(6, 32, 20).scale(1, .82, 1), M('#7f9fae', .4, .2), 0, 24.5, 0), mesh(cyl(.8, .8, 21), steel, 0, 10.5, 0), mesh(new THREE.TorusGeometry(6.1, .16, 8, 40).rotateX(Math.PI / 2), dark, 0, 23, 0)); });
    if (has('mast')) prop('Radio mast', MAP.mast[0], MAP.mast[1], 66, 2, .8, 4, g => { for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) { const l = mesh(cyl(.14, .2, 66, 6), red, a, 33, b); g.add(l); } for (let y = 2; y < 66; y += 3) { const r = mesh(new THREE.TorusGeometry(1.2, .07, 4, 3).rotateX(Math.PI / 2).rotateY(.5), y % 12 < 6 ? red : white, 0, y, 0); g.add(r); } g.add(mesh(new THREE.SphereGeometry(.5, 8, 6), M('#f00', .5, 0, '#ff2010'), 0, 66.5, 0)); for (const y of [44, 52]) { const d = mesh(new THREE.SphereGeometry(1.8, 20, 10, 0, TAU, 0, 1.1), white, 1.4, y, 0); d.rotation.z = -1.57; g.add(d); } });
    if (has('observatory')) prop('Observatory', MAP.observatory[0], MAP.observatory[1], 12, 9, 1.2, 12, g => g.add(mesh(cyl(8, 8.6, 7, 32), white, 0, 3, 0), mesh(new THREE.SphereGeometry(7.8, 36, 18, 0, TAU, 0, Math.PI / 2), M('#cfd6da', .3, .7), 0, 6.5, 0), mesh(box(1.8, 8.4, 3), dark, 4.6, 10, 0), mesh(box(13, 4, 7), white, -10, 2, 3)));
    // Bridge over the river
    if (has('bridge')) prop('River bridge', -124, 121, 26, 12, 1.5, 22, g => {
      g.add(mesh(box(74, 1.3, 12), M('#77797a', .9), 0, 6.4, 0)); const big = !!MAP.volc || MAP.id === 'coast'; for (const s of [-1, 1]) { g.add(mesh(box(74, 1, .3), steel, 0, 7.6, s * 5.8)); if (!big) { for (const x of [-19, 0, 19]) g.add(mesh(box(1.6, 12, 1.4), M('#8d8a82', .9), x, 0, s * 4)); for (let i = 0; i < 12; i++) { const m = mesh(box(.25, 5.4, .25), steel, -30 + i * 5.4, 10, s * 5.8); m.rotation.z = i % 2 ? .55 : -.55; g.add(m); } g.add(mesh(box(66, .4, .4), steel, 0, 12.2, s * 5.8)); continue; } for (const x of [-19, 19]) { g.add(mesh(box(2, 32, 1.6), red, x, 10, s * 6.6)); } for (let i = 0; i < 40; i++) { const x = -37 + i * 1.9, y = Math.abs(x) < 19 ? 11 + ((x / 19) ** 2) * 14 : 25 - (Math.abs(x) - 19) * .98; if (i % 2 === 0 && y > 8.4) g.add(mesh(box(.12, y - 7, .12), dark, x, 7 + (y - 7) / 2, s * 6.6)); const x2 = x + 1.9, y2 = Math.abs(x2) < 19 ? 11 + ((x2 / 19) ** 2) * 14 : 25 - (Math.abs(x2) - 19) * .98, L = Math.hypot(1.9, y2 - y), c = mesh(box(L, .3, .3), dark, x + .95, (y + y2) / 2, s * 6.6); c.rotation.z = Math.atan2(y2 - y, 1.9); if (y > 7) g.add(c); } } if (big) for (const x of [-19, 19]) g.add(mesh(box(2, 1.6, 13), red, x, 22, 0));
    }, { drop: true, baseY: 0 });
    // Big wheel on the promenade: when it breaks loose, it rolls
    if (has('wheel')) prop('Big wheel', 12, 384, 46, 8, .8, 11, (g, p) => {
      const w = new THREE.Group(); w.position.y = 24; for (const s of [-1.4, 1.4]) w.add(mesh(new THREE.TorusGeometry(20, .35, 8, 72), white, 0, 0, s), mesh(new THREE.TorusGeometry(12, .2, 6, 48), white, 0, 0, s)); const sp = [];
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; for (const s of [-1.4, 1.4]) { const m = mesh(box(20, .16, .16), white, Math.cos(a) * 10, Math.sin(a) * 10, s); m.rotation.z = a; w.add(m); } const c = mesh(new THREE.CapsuleGeometry(1.1, .8, 6, 14), M(['#c8322b', '#e0a021', '#2f7f8f', '#e8e4da'][i % 4], .4), Math.cos(a) * 20, Math.sin(a) * 20 - 1.6, 0); w.add(c); sp.push([c, a]); }
      g.add(w); for (const s of [-3.4, 3.4]) for (const a of [-8, 8]) { const m = mesh(cyl(.4, .5, 26, 10), steel, a / 2, 12, s); m.rotation.z = a / 26; g.add(m); } p.wheel = w; p.cabs = sp; p.ang = 0;
    });
    // Harbour: piers, breakwater, container ship
    const wood = new THREE.MeshStandardMaterial({ color: '#6d5a45', roughness: .95 }); if (has('piers')) for (const x of MAP.piersAt || [70, 130, 190]) { this.group.add(mesh(box(5, .5, 88), wood, x, 1.7, 440)); for (let z = 400; z < 484; z += 12) for (const s of [-2.2, 2.2]) this.group.add(mesh(cyl(.3, .3, 10, 8), wood, x + s, -3, z)); for (let i = 0; i < 4; i++) this.group.add(mesh(box(14, .35, 1.6), wood, x, 1.3, 414 + i * 19)); }
    const cream = M(MAP.ice ? '#e9e5da' : '#ece6d6', .7), slate = M('#3a3f45', .7);
    const gable = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); };
    if (has('church')) prop('Church', MAP.church[0], MAP.church[1], 34, 7, .85, 5, g => { g.add(mesh(box(9, 9, 20), cream, 0, 3.5, 0), mesh(gable(10.4, 6, 21), slate, 0, 8, 0), mesh(box(5.4, 21, 5.4), cream, 0, 9.5, 12), mesh(new THREE.ConeGeometry(4.1, 12, 4).rotateY(Math.PI / 4), slate, 0, 26, 12), mesh(box(.18, 2.4, .18), dark, 0, 33, 12), mesh(box(1.2, .18, .18), dark, 0, 33.2, 12)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(mesh(box(.2, 4, 1.3), dark, s * 4.55, 4.4, -7 + i * 4.4)); });
    if (has('elevator')) prop('Grain elevator', MAP.elevator[0], MAP.elevator[1], 38, 12, 1.2, 10, g => { const c = M('#c9c4b6', .85); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.add(mesh(cyl(3.6, 3.6, 28, 28), c, -14 + i * 7, 13, s * 3.6)); g.add(mesh(box(36, 3.4, 9), c, 0, 28.6, 0), mesh(box(9, 11, 9), c, 10, 34, 0), mesh(box(6, 24, 8), M('#9aa0a2', .5, .3), 21, 11, 0), mesh(box(.7, .7, 26), steel, 21, 26, -14)); for (const s of [-9, 9]) g.add(mesh(cyl(4.4, 4.4, 9, 28), steel, -26, 3.5, s), mesh(new THREE.ConeGeometry(4.6, 2.2, 28), steel, -26, 9, s)); });
    if (has('jacks')) for (const [i, [x, z]] of MAP.jacks.entries()) prop('Oil pumpjack', x, z, 8, 3, .8, 1, (g, p) => { const c = [red, dark, M('#2f5f7a', .5), yel][i % 4]; g.add(mesh(box(8, .4, 2.6), dark, 0, .1, 0), mesh(box(2.4, 1.8, 1.8), dark, 3.4, 1.2, 0)); for (const s of [-.8, .8]) for (const a of [-1, 1]) { const m = mesh(box(.24, 5.6, .24), c, a * .8, 2.8, s); m.rotation.z = a * .28; g.add(m); } const b = new THREE.Group(); b.position.y = 5.5; b.add(mesh(box(8.4, .6, .5), c, 0, 0, 0), mesh(cyl(1.5, 1.5, .6, 20).rotateX(Math.PI / 2), c, -3.9, -.35, 0), mesh(box(1.2, 1.9, .9), dark, 3.8, -.3, 0), mesh(box(.07, 5, .07), steel, -4.7, -2.9, 0)); g.add(b); p.beam2 = b; p.ph = i * 1.7; });
    if (has('radome')) prop('Radar dome', MAP.radome[0], MAP.radome[1], 16, 9, 1.1, 8, g => g.add(mesh(new THREE.IcosahedronGeometry(8, 3), M('#eceeee', .6), 0, 9, 0), mesh(cyl(6, 6.6, 5, 24), steel, 0, 1.5, 0), mesh(box(14, 3.6, 7), cream, 12, 1.6, 2)));
    if (has('tanks')) for (const [x, z] of MAP.tanks) prop('Fuel tank', x, z, 9, 7, 1, 2, g => { g.add(mesh(cyl(6.5, 6.5, 9, 40), white, 0, 4, 0), mesh(new THREE.ConeGeometry(6.6, 1, 40), steel, 0, 9, 0)); });
    if (has('lift')) { // cable car from the village to the ridge
      const A = [235, -84], B = [215, -470], n = 7, tops = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t); tops.push([x, this.T.height(x, z) + 17, z]); prop('Lift tower', x, z, 18, 1.5, .9, 1, g => g.add(mesh(cyl(.35, .6, 18, 12), steel, 0, 8.4, 0), mesh(box(6, .4, .5), steel, 0, 17, 0))); }
      const cab = M('#c8322b', .4), P = []; for (let i = 0; i < n - 1; i++) for (const s of [-2.8, 2.8]) { const a = tops[i], b = tops[i + 1]; let p = null; for (let k = 0; k <= 10; k++) { const t = k / 10, q = new THREE.Vector3(lerp(a[0], b[0], t) + s, lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 3.2, lerp(a[2], b[2], t)); if (p) { const d = q.clone().sub(p), m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)); P.push({ g: new THREE.CylinderGeometry(.05, .05, 1, 5), m }); } if (k === 5) { const c = mesh(box(1.8, 2.2, 2.4), cab, q.x, q.y - 2.6, q.z); this.group.add(c, mesh(box(.1, 1.6, .1), dark, q.x, q.y - .9, q.z)); } p = q; } }
      this.group.add(new THREE.Mesh(join(P), dark));
    }
    if (has('bergs')) { // ice that never leaves the sound
      const im = new THREE.MeshStandardMaterial({ color: '#dfeef5', roughness: .45, flatShading: true }), Q = new RNG(88); for (let i = 0; i < 15; i++) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, sx = Q.r(7, 34), sy = Q.r(5, 19), sz = Q.r(7, 30), o = Q.r(0, 99); for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 1 + noise2(x * 1.3 + o, z * 1.3 + y) * .45; p.setXYZ(k, x * sx * f, Math.max(-.45, y * f) * sy * (y > .5 ? .8 + noise2(x * 2 + o, z * 2) * .5 : 1), z * sz * f); } const m = mesh(g, im, Q.r(-420, 700), 0, Q.r(560, 1150)); m.geometry.computeVertexNormals(); m.rotation.y = Q.r(0, TAU); this.group.add(m); }
    }
  }

  herd(src, o) { const h = new Herd(src, o); (this.herds ||= []).push(h); this.group.add(...h.m); return h; }
  show() { for (const h of this.herds) h.update(); }

  // ---------- cars ----------
  buildCars() {
    const prof = (p, w, z0) => { const s = new THREE.Shape(); p.forEach((v, i) => i ? s.lineTo(v[0], v[1]) : s.moveTo(v[0], v[1])); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 1, curveSegments: 3 }).translate(0, 0, -w / 2 + z0); };
    const wh = new THREE.CylinderGeometry(.34, .34, .24, 12).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(.2, .2, .26, 6).rotateX(Math.PI / 2), P = [
      { g: prof([[-2.15, .34], [2.12, .34], [2.18, .62], [1.95, .82], [.95, .93], [-1.75, .95], [-2.15, .86]], 1.62, 0) }, { g: prof([[-1.55, .93], [.92, .93], [.28, 1.42], [-1.1, 1.44]], 1.36, 0), part: 1 }, { g: prof([[-1.05, 1.42], [.25, 1.41], [.2, 1.47], [-1, 1.49]], 1.34, 0) }, { g: new THREE.BoxGeometry(4.1, .16, 1.6), m: mat4(0, .3, 0), part: 2 }];
    for (const x of [-1.32, 1.36]) for (const z of [-.8, .8]) P.push({ g: wh, m: mat4(x, .34, z), part: 2 }, { g: hub, m: mat4(x, .34, z), part: 5 }); for (const z of [-.62, .62]) P.push({ g: new THREE.BoxGeometry(.08, .14, .38), m: mat4(2.2, .68, z), part: 3 }, { g: new THREE.BoxGeometry(.08, .13, .36), m: mat4(-2.22, .78, z), part: 4 });
    const g = join(P), m = new THREE.MeshPhysicalMaterial({ roughness: .32, metalness: .25, clearcoat: 1, clearcoatRoughness: .08 });
    m.onBeforeCompile = s => { s.uniforms.uNight = this.U.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aPart;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;uniform float uNight;').replace('#include <color_fragment>', '#include <color_fragment>\nif(vP>.5&&vP<1.5)diffuseColor.rgb=vec3(.012,.016,.02);else if(vP>1.5&&vP<2.5)diffuseColor.rgb=vec3(.016);else if(vP>4.5)diffuseColor.rgb=vec3(.45);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vP>1.5&&vP<2.5?.9:vP>.5&&vP<1.5?.06:roughness;').replace('#include <emissivemap_fragment>', 'if(vP>2.5&&vP<3.5)totalEmissiveRadiance+=vec3(1.,.93,.8)*(.6+14.*uNight);if(vP>3.5&&vP<4.5)totalEmissiveRadiance+=vec3(1.,.03,.02)*(.35+5.*uNight);'); };
    const R = this.R, cols = ['#c9ccce', '#17191b', '#8c1d18', '#1f3c63', '#e4e2dc', '#5a5f63', '#2d4a3a', '#a3a8aa', '#b88a2a', '#3a3f46']; this.cars = [];
    for (let i = 0; i <= NBX; i++) for (let j = 0; j < NBZ; j++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) if (R.chance(this.q.cars)) this.cars.push({ x: GX + i * BL + s * 4.0, z: GZ + j * BL + 15 + k * 6 + (s > 0 ? 24 - 12 : 12) * .5, a: s > 0 ? Math.PI / 2 : -Math.PI / 2, park: true });
    for (let n = 0; n < 78; n++) { const h = R.chance(.5), i = R.i(0, h ? NBX - 1 : NBX), j = R.i(0, h ? NBZ : NBZ - 1); this.cars.push({ h, i, j, dir: R.chance(.5) ? 1 : -1, t: R.next(), sp: R.r(9, 14), park: false }); }
    this.carM = new THREE.InstancedMesh(g, m, this.cars.length); this.carM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.carM.castShadow = this.carM.receiveShadow = true; this.carM.frustumCulled = false; const c = new THREE.Color();
    this.cars.forEach((o, i) => { o.id = i; o.c0 = R.pick(cols); o.sz = R.chance(.35) ? 1.22 : 1; this.carM.setColorAt(i, c.set(o.c0)); o.init = { ...o }; });
    // Far off, a car is a plain body, a cabin and four dark blocks for wheels
    const flat = (p, w) => { const s = new THREE.Shape(); p.forEach((v, i) => i ? s.lineTo(v[0], v[1]) : s.moveTo(v[0], v[1])); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2); }, L = [{ g: flat([[-2.22, .30], [2.2, .30], [2.24, .62], [1.98, .88], [.95, 1], [-1.75, 1.02], [-2.22, .9]], 1.8) }, { g: flat([[-1.62, 1], [.99, 1], [.30, 1.48], [-1.14, 1.5]], 1.52), part: 1 }, { g: new THREE.PlaneGeometry(1.32, 1.4).rotateX(-Math.PI / 2), m: mat4(-.41, 1.515, 0) }];
    for (const x of [-1.32, 1.36]) L.push({ g: new THREE.BoxGeometry(.62, .62, 1.86), m: mat4(x, .33, 0), part: 2 }); for (const z of [-.62, .62]) L.push({ g: new THREE.PlaneGeometry(.38, .15).rotateY(Math.PI / 2), m: mat4(2.27, .68, z), part: 3 }, { g: new THREE.PlaneGeometry(.36, .14).rotateY(-Math.PI / 2), m: mat4(-2.27, .78, z), part: 4 }); this.herd(this.carM, { r: 3, lite: join(L), far: 150 });
  }
  carPlace(o) { // lane position on the street grid
    const L = BL * o.t, x0 = GX + o.i * BL, z0 = GZ + o.j * BL, f = o.dir > 0 ? L : BL - L;
    if (o.h) { o.x = x0 + f; o.z = z0 + 2.2 * o.dir; o.ta = o.dir > 0 ? 0 : Math.PI; } else { o.x = x0 - 2.2 * o.dir; o.z = z0 + f; o.ta = o.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }
  carWrite(o) { QT.setFromAxisAngle(V.set(0, 1, 0), o.a); writeInst(this.carM, o.id, o.x, this.T.height(o.x, o.z) + .02, o.z, QT, 1, o.sz, 1); }
  loosenCar(o, v = [0, 0, 0]) {
    if (o.st) return; o.st = 1; const q = new THREE.Quaternion().setFromAxisAngle(V.set(0, 1, 0), o.a);
    this.ctx.bodies.add({ x: o.x, y: this.T.height(o.x, o.z) + .75, z: o.z, vx: v[0], vy: v[1], vz: v[2], q, wx: rnd(-1, 1) * v[1] * .3, wy: rnd(-1, 1), wz: rnd(-1, 1) * v[1] * .3, r: .75, drag: .0085, float: .75, mass: 3, hit: (b, s) => { if (s > 9) { this.ctx.audio?.hit(b.x, b.y, b.z, .5); this.ctx.fx.sparks(b.x, b.y, b.z, 6, 7); } return false; }, write: b => { o.x = b.x; o.z = b.z; writeInst(this.carM, o.id, b.x, b.y - .72, b.z, b.q, 1, o.sz, 1); }, gone: () => writeInst(this.carM, o.id, 0, -500, 0, Q0, 0, 0, 0), done: () => { o.st = 2; } }); this.carLost++;
  }
  updateCars(dt, alarm) {
    for (const o of this.cars) {
      if (o.st) continue;
      if (!o.park && this.quake < .35) {
        o.t += o.sp * (1 + alarm * .8) * dt / BL;
        if (o.t >= 1) { // next junction: straight on or turn
          const jx = o.h ? o.i + (o.dir > 0 ? 1 : 0) : o.i, jz = o.h ? o.j : o.j + (o.dir > 0 ? 1 : 0), op = [];
          if (jx < NBX) op.push([true, jx, jz, 1]); if (jx > 0) op.push([true, jx - 1, jz, -1]); if (jz < NBZ) op.push([false, jx, jz, 1]); if (jz > 0) op.push([false, jx, jz - 1, -1]);
          const ok = op.filter(p => !(p[0] === o.h && p[3] === -o.dir)), p = ok[Math.floor(Math.random() * ok.length)]; [o.h, o.i, o.j, o.dir] = p; o.t = .06;
        }
        const px = o.x, pz = o.z; this.carPlace(o); if (o.a === undefined) o.a = o.ta; if (px !== undefined) { const k = 1 - Math.exp(-dt * 9), tx = o.x, tz = o.z; o.x = px + (tx - px) * k; o.z = pz + (tz - pz) * k; } let d = o.ta - o.a; d = Math.atan2(Math.sin(d), Math.cos(d)); o.a += d * (1 - Math.exp(-dt * 6)); this.carWrite(o);
      }
      if ((o.id + this.tick) % 8 === 0) {
        const w = {}; this.ctx.wind(o.x, 2, o.z, w); const s = Math.hypot(w.x, w.y, w.z), i = this.ctx.water.idx(o.x, o.z), wd = this.ctx.water.h[i];
        if (s > 48 + (o.id % 7) * 4) this.loosenCar(o, [w.x * .25, 4 + w.y * .2, w.z * .25]); else if (wd > .75) this.loosenCar(o, [this.ctx.water.u[i], .5, this.ctx.water.v[i]]); else if (this.T.height(o.x, o.z) < this.T.height0(o.x, o.z) - 1.2) this.loosenCar(o);
      }
    }
  }

  // ---------- boats ----------
  buildBoats() {
    const s = new THREE.Shape(); s.moveTo(-4, -1.15); s.lineTo(2, -1.2); s.quadraticCurveTo(4, -.9, 5, 0); s.quadraticCurveTo(4, .9, 2, 1.2); s.lineTo(-4, 1.15); s.closePath(); const hull = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: .16, bevelThickness: .2, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, -.5, 0), sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(-3.4, .2); sail.quadraticCurveTo(-1, 4, 0, 9); sail.closePath();
    const g = join([{ g: hull, c: '#f1efe9' }, { g: new THREE.BoxGeometry(3, .9, 1.5), m: mat4(-.5, 1.1, 0), c: '#e8e2d4' }, { g: new THREE.BoxGeometry(2.4, .35, 1.56), m: mat4(-.5, 1.2, 0), c: '#1b2a33' }, { g: new THREE.CylinderGeometry(.06, .08, 11, 8), m: mat4(.8, 6, 0), c: '#c9ced1' }, { g: new THREE.BoxGeometry(3.8, .1, .1), m: mat4(-1.1, 1.95, 0), c: '#c9ced1' }, { g: new THREE.CylinderGeometry(.16, .16, 3.5, 8).rotateZ(Math.PI / 2), m: mat4(-1.1, 2.1, 0), c: '#24506b' }]);
    this.boats = []; if (MAP.marks.includes('boats')) for (const x of MAP.piersAt || [70, 130, 190]) for (let i = 0; i < 4; i++) for (const k of [-1, 1]) if (this.R.chance(.86)) this.boats.push({ x: x + k * 9.5, z: 418 + i * 19, a: k > 0 ? Math.PI : 0 });
    if (MAP.marks.includes('boats')) for (let i = 0; i < 9; i++) this.boats.push({ x: this.R.r(-120, 420), z: this.R.r(505, 660), a: this.R.r(0, TAU), sea: true });
    this.boatM = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 }), Math.max(1, this.boats.length)); this.boatM.count = this.boats.length; this.boatM.castShadow = true; this.boatM.frustumCulled = false; this.boatM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(this.boatM); this.boats.forEach((o, i) => { o.id = i; o.init = { ...o }; });
    this.ship = null; if (!MAP.marks.includes('ship')) return;
    const col = ['#a63a2a', '#2f5f7a', '#c98b2b', '#4a7a55', '#8a8f92', '#d8d4c8'], P = [], hs = new THREE.Shape(); hs.moveTo(-38, -7); hs.lineTo(24, -7); hs.quadraticCurveTo(36, -5, 41, 0); hs.quadraticCurveTo(36, 5, 24, 7); hs.lineTo(-38, 7); hs.closePath();
    P.push({ g: new THREE.ExtrudeGeometry(hs, { depth: 6, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, -3, 0), c: '#23364a' }, { g: new THREE.ExtrudeGeometry(hs, { depth: 2.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -3.2, 0), c: '#7e2219' }, { g: new THREE.BoxGeometry(8, 13, 12.5), m: mat4(-31, 9.5, 0), c: '#e9e6dd' }, { g: new THREE.BoxGeometry(8.1, 1.2, 12.6), m: mat4(-31, 14, 0), c: '#16222a' }, { g: new THREE.CylinderGeometry(1.2, 1.4, 6, 12), m: mat4(-33, 18, 0), c: '#7e2219' });
    for (let x = -24; x < 26; x += 6.4) for (let z = -5; z <= 5; z += 2.55) for (let y = 0; y < this.R.i(2, 4); y++) P.push({ g: new THREE.BoxGeometry(6.05, 2.5, 2.4), m: mat4(x, 4.8 + y * 2.55, z), c: this.R.pick(col) });
    this.ship = { m: new THREE.Mesh(join(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1 })), x: 332, z: 408 }; this.ship.m.castShadow = this.ship.m.receiveShadow = true; this.group.add(this.ship.m);
  }
  freeBoat(o, big) {
    if (o.st) return; o.st = 1; const q = new THREE.Quaternion().setFromAxisAngle(V.set(0, 1, 0), o.a || 0);
    this.ctx.bodies.add({ x: o.x, y: 1, z: o.z, q, r: big ? 3.4 : .9, drag: big ? .0004 : .003, float: 1, mass: big ? 26 : 3, keep: true, big, write: b => { if (big) { o.m.position.set(b.x, b.y, b.z); o.m.quaternion.copy(b.q); } else writeInst(this.boatM, o.id, b.x, b.y, b.z, b.q, 1, 1, 1); }, gone: () => { if (big) o.m.visible = false; else writeInst(this.boatM, o.id, 0, -500, 0, Q0, 0, 0, 0); } }); this.boatLost++;
  }

  // ---------- people ----------
  buildPeople() {
    const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 2, 6), g = join([{ g: cap(.2, .42), m: mat4(0, 1.12, 0), part: 0 }, { g: new THREE.SphereGeometry(.14, 8, 6), m: mat4(0, 1.62, 0), part: 1 }, { g: cap(.085, .6), m: mat4(0, .42, .1), part: 2 }, { g: cap(.085, .6), m: mat4(0, .42, -.1), part: 3 }, { g: cap(.06, .42), m: mat4(0, 1.12, .27), part: 3 }, { g: cap(.06, .42), m: mat4(0, 1.12, -.27), part: 2 }]);
    const m = new THREE.MeshStandardMaterial({ roughness: .9 }); m.onBeforeCompile = s => { s.uniforms.uTime = this.U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;attribute float aWalk,aId;uniform float uTime;varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aPart;if(aPart>1.5){float hy=position.y>.85?1.35:.82;float an=sin(uTime*7.*max(aWalk,.01)+aId*1.7)*.75*min(aWalk,1.)*(aPart>2.5?1.:-1.);float dy=position.y-hy;transformed.y=hy+dy*cos(an);transformed.x=position.x-dy*sin(an);}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;').replace('#include <color_fragment>', 'vec3 cc=vColor.rgb;diffuseColor.rgb=vP<.5?cc:vP<1.5?mix(vec3(.62,.42,.30),vec3(.20,.11,.07),fract(cc.r*7.3)):(vP>1.5?mix(vec3(.03,.04,.07),vec3(.09,.075,.06),fract(cc.g*9.1)):cc);'); };
    const n = this.q.people, R = this.R; this.walk = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aWalk', this.walk); this.pplM = new THREE.InstancedMesh(g, m, n); this.pplM.castShadow = true; this.pplM.frustumCulled = false; this.pplM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.ppl = []; const c = new THREE.Color();
    for (let i = 0; i < n; i++) { this.ppl.push({ id: i }); this.pplM.setColorAt(i, c.setHSL(R.next(), R.r(.15, .65), R.r(.25, .6))); }
    const cy = (r, h) => new THREE.CylinderGeometry(r, r, h, 4, 1, true), L = join([{ g: cy(.21, .8), m: mat4(0, 1.12, 0), part: 0 }, { g: new THREE.SphereGeometry(.15, 5, 3), m: mat4(0, 1.62, 0), part: 1 }, { g: cy(.09, .76), m: mat4(0, .42, .1), part: 2 }, { g: cy(.09, .76), m: mat4(0, .42, -.1), part: 3 }, { g: cy(.065, .54), m: mat4(0, 1.12, .27), part: 3 }, { g: cy(.065, .54), m: mat4(0, 1.12, -.27), part: 2 }]);
    this.herd(this.pplM, { r: 1.5, lite: L, far: 70, extra: { aWalk: this.walk, aId: new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1) } });
  }
  spawnPerson(p) { const h = Math.random() < .5, i = Math.floor(rnd(h ? NBX : NBX + 1)), j = Math.floor(rnd(h ? NBZ + 1 : NBZ)), s = Math.random() < .5 ? 1 : -1; p.h = h; p.x = GX + i * BL + (h ? rnd(8, 52) : s * 6.4); p.z = GZ + j * BL + (h ? s * 6.4 : rnd(8, 52)); p.d = Math.random() < .5 ? 1 : -1; p.sp = rnd(1.1, 1.7); p.a = h ? (p.d > 0 ? 0 : Math.PI) : (p.d > 0 ? -Math.PI / 2 : Math.PI / 2); p.st = 0; p.t = 0; }
  updatePeople(dt, threat, alarm) {
    const T = this.T, w = this.ctx.water; let safe = 0;
    for (const p of this.ppl) {
      if (p.st === 2) { safe++; continue; }
      let vx = 0, vz = 0;
      if (alarm > .25) { // run from danger, or to the nearest door
        p.t += dt; let tx = p.d, tz = .2; if (threat) { tx = p.x - threat.x; tz = p.z - threat.z; } const l = Math.hypot(tx, tz) || 1; const near = threat && l < 230;
        if (near) { vx = tx / l; vz = tz / l; } else { if (p.h) vx = p.d; else vz = p.d; if (p.t > 4 + (p.id % 9)) { p.st = 2; writeInst(this.pplM, p.id, 0, -500, 0, Q0, 0, 0, 0); continue; } } if (this.at(p.x + vx * 1.6, p.z + vz * 1.6)) { const s = p.id & 1 ? 1 : -1, q = vx; vx = -vz * s; vz = q * s; } p.v = 4.6;
        if (Math.hypot(p.x - 180, p.z - 150) > 330) { p.st = 2; writeInst(this.pplM, p.id, 0, -500, 0, Q0, 0, 0, 0); continue; }
      } else { if (p.h) vx = p.d; else vz = p.d; const e = p.h ? p.x : p.z, lo = p.h ? GX : GZ, hi = lo + (p.h ? NBX : NBZ) * BL; if (e < lo + 4) p.d = 1; if (e > hi - 4) p.d = -1; p.v = p.sp; p.t = 0; }
      p.x += vx * p.v * dt; p.z += vz * p.v * dt; const wd = w.depth(p.x, p.z); if (wd > .7 && T.height(p.x, p.z) > 0) { p.st = 2; writeInst(this.pplM, p.id, 0, -500, 0, Q0, 0, 0, 0); continue; }
      let d = Math.atan2(-vz, vx) - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d * Math.min(1, dt * 8); QT.setFromAxisAngle(V.set(0, 1, 0), p.a); writeInst(this.pplM, p.id, p.x, T.height(p.x, p.z), p.z, QT, 1, 1, 1); this.walk.array[p.id] = p.v > 3 ? 1.7 : 1;
    }
    this.walk.needsUpdate = true; this.safe = safe;
  }

  // ---------- breaking things ----------
  at(x, z) { const i = (x + HALF) / HC | 0, j = (z + HALF) / HC | 0; if (i < 0 || j < 0 || i >= HN || j >= HN) return null; const k = this.map[j * HN + i]; return k < 0 ? null : this.b[k]; }
  writeC(id) { const c = this.c[id]; writeInst(this.m[c.m].mesh, c.slot, c.x, c.y, c.z, Q0, c.sx, c.sy, c.sz); }
  hideC(id) { const c = this.c[id]; writeInst(this.m[c.m].mesh, c.slot, 0, -900, 0, Q0, 0, 0, 0); }
  info(id) { const c = this.c[id], a = this.m[c.m].I; a.array[c.slot * 4 + 2] = c.dmg; a.array[c.slot * 4 + 3] = c.burn; a.needsUpdate = true; }

  // Hurts everything within r. o: ix,iy,iz push; low/high limit the heights touched; soft leaves walls standing.
  damage(x, y, z, r, amt, o = {}) {
    let hit = 0;
    for (const b of this.b) {
      if (b.gone) continue; const dx = Math.max(Math.abs(b.x - x) - b.w / 2, 0), dz = Math.max(Math.abs(b.z - z) - b.d / 2, 0); if (dx * dx + dz * dz > r * r || y - r > b.top + 4 || y + r < b.base - 4) continue;
      for (const L of b.levels) for (const id of L) this.hurt(id, b, x, y, z, r, amt, o) && hit++; if (b.auxs) for (const id of b.auxs) this.hurt(id, b, x, y, z, r, amt * 1.4, o);
    }
    for (const p of this.props) { if (p.st) continue; const d = Math.hypot(p.x - x, p.z - z); if (d > r + p.r || y - r > (p.gy || 0) + p.h) continue; p.hp -= amt / 100 * (1 - d / (r + p.r) * .6) / p.str; if (p.hp <= 0) this.topple(p, p.x - x || rnd(-1, 1), p.z - z || rnd(-1, 1)); }
    return hit;
  }
  hurt(id, b, x, y, z, r, amt, o) {
    const c = this.c[id]; if (c.st) return false; const dx = Math.max(Math.abs(c.x - x) - c.sx / 2, 0), dy = Math.max(Math.abs(c.y - y) - c.sy / 2, 0), dz = Math.max(Math.abs(c.z - z) - c.sz / 2, 0), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > r) return false;
    const a = amt / 100 * (1 - d / r * .75) / b.str * (c.m === 1 || c.aux ? 1.8 : 1) * rnd(.6, 1.3); c.hp -= a; c.dmg = clamp(Math.max(c.dmg, 1 - c.hp) * .95); if (o.burn) c.burn = clamp(c.burn + o.burn); this.info(id);
    if (c.hp <= 0) { this.loosen(id, o); return true; } return false;
  }
  loosen(id, o = {}) {
    const c = this.c[id]; if (c.st) return; const b = this.b[c.b]; const vol = c.sx * c.sy * c.sz; if (!c.aux) { b.lost = (b.lost || 0) + 1; this.lostVal += b.val / b.n; if (!b.hit && b.lost > b.n * .5) { b.hit = true; this.down++; } } this.dirty.add(b.id);
    const vx = (o.ix || 0) + rnd(-2, 2), vy = (o.iy || 0) + rnd(0, 2), vz = (o.iz || 0) + rnd(-2, 2);
    if (this.ctx.bodies.list.length > this.q.bodies * .72 && !c.aux) { this.shatter(id, c.x, c.y, c.z, vx, vy, vz); return; }
    c.st = 1; if (c.l === 0 && !c.aux) this.openMap(b);
    // Wall-size blocks fly thinner than they stood, so they read as slabs rather than bricks
    const thin = vol > 60 && b.kind !== 'yard' ? rnd(.28, .5) : 1, big = Math.max(c.sx, c.sy, c.sz);
    if (vol > 220) this.rubble(c.x, c.y, c.z, vx, vy, vz, 3, clamp(Math.cbrt(vol) * .22, .5, 2.2), c.col, c.sx * .4); this.ctx.fx.dust(c.x, c.y, c.z, clamp(big * .5, 1.5, 7), 2, DUST);
    this.ctx.bodies.add({ x: c.x, y: c.y, z: c.z, vx, vy, vz, wx: rnd(-1, 1) * 1.4 + vz * .06, wy: rnd(-.6, .6), wz: rnd(-1, 1) * 1.4 - vx * .06, r: clamp(big * .22, .3, 3), drag: c.m === 1 || c.aux ? .011 : .0062, float: b.style === 3 || b.style === 10 || b.kind === 'yard' ? .8 : .1, mass: clamp(vol * .02, .3, 8), from: b, ref: id,
      write: q => writeInst(this.m[c.m].mesh, c.slot, q.x, q.y, q.z, q.q, c.sx * .97, c.sy * thin, c.sz * .97), hit: (q, s) => { if (vol > 25 && b.kind !== 'yard' && (s > 16 || Math.random() < .6)) { this.shatter(id, q.x, q.y, q.z, q.vx * .3, Math.abs(q.vy) * .22, q.vz * .3); return true; } this.ctx.audio?.hit(q.x, q.y, q.z, .3); return false; }, gone: () => { c.st = 3; this.hideC(id); } });
  }
  shatter(id, x, y, z, vx = 0, vy = 0, vz = 0) {
    const c = this.c[id], first = c.st === 0; if (c.st === 3) return; if (c.l === 0 && !c.aux) this.openMap(this.b[c.b]); c.st = 3; this.hideC(id); const vol = c.sx * c.sy * c.sz, s = clamp(Math.cbrt(vol) * .30, .4, 2.6);
    this.rubble(x, y, z, vx, vy, vz, clamp(Math.round(vol / 45), 1, 6), s, c.col, Math.min(c.sx, c.sz) * .45); this.ctx.fx.dust(x, y, z, clamp(Math.cbrt(vol) * .8, 1.5, 8), vol > 200 ? 3 : 1, DUST, 7, 6.5); this.ctx.audio?.hit(x, y, z, clamp(vol / 400, .2, 1));
    if (this.b[c.b].burning) this.ctx.fx.sparks(x, y, z, 5, 9);
  }
  rubble(x, y, z, vx, vy, vz, n, s, col, spread = 3) {
    const cap = this.q.rubble;
    for (let k = 0; k < n; k++) {
      const i = this.rubN % cap; this.rubN++; this.rub.count = Math.min(cap, Math.max(this.rub.count, i + 1)); const old = this.rubRef[i]; if (old) old.dead = true;
      const s0 = s > 1.9 ? 1.9 + (s - 1.9) * .25 : s, sx = s0 * rnd(.5, 1.6), sy = s0 * rnd(.3, .95), sz = s0 * rnd(.5, 1.4), m = rnd(.55, 1); const cc = this._c || (this._c = new THREE.Color()); cc.copy(col).lerp(_grey, rnd(.35, .85)).multiplyScalar(m); this.rub.setColorAt(i, cc); this.rub.instanceColor.needsUpdate = true;
      const q = new THREE.Quaternion().set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); const px = x + rnd(-spread, spread), py = y + rnd(-1, 1), pz = z + rnd(-spread, spread); writeInst(this.rub, i, px, py, pz, q, sx, sy, sz);
      this.rubRef[i] = this.ctx.bodies.add({ x: px, y: py, z: pz, vx: vx + rnd(-4, 4), vy: vy + rnd(0, 4), vz: vz + rnd(-4, 4), q, wx: rnd(-4, 4), wy: rnd(-2, 2), wz: rnd(-4, 4), r: sy * .42, drag: .004 / Math.max(.5, s), float: .05, write: b => writeInst(this.rub, i, b.x, b.y, b.z, b.q, sx, sy, sz), gone: () => writeInst(this.rub, i, 0, -900, 0, Q0, 0, 0, 0), done: () => { if (this.rubRef[i]) this.rubRef[i] = null; } });
    }
  }
  openMap(b) { if (b.gone) return; const L = b.levels[0]; let n = 0; for (const id of L) if (this.c[id].st === 0) n++; if (n <= L.length * .5 + (L.length < 3 ? .5 : 0)) { b.gone = n === 0 || b.levels.length < 3; b.cells.forEach(k => { if (this.map[k] === b.id) this.map[k] = -1; }); this.block(b, 0); } }
  block(b, v) { const w = this.ctx.water; for (const k of b.cells) { const i = k % HN, j = k / HN | 0; w.blocked[(j >> 1) * SN + (i >> 1)] = v; } w.bedVersion = -1; }

  // If too much of a floor is gone, everything above comes down toward the gap.
  support(b) {
    for (let l = 0; l < b.levels.length; l++) {
      const L = b.levels[l]; let n = 0, mx = 0, mz = 0, any = false; for (const id of L) { const c = this.c[id]; if (c.st === 0) { n++; any = true; } else { mx += c.x - b.x; mz += c.z - b.z; } }
      if (b.auxs && n < L.length * .55) for (const id of b.auxs) { const c = this.c[id]; if (c.st === 0 && c.l === l) this.loosen(id); }
      if (n > L.length * .5 && L.length > 1 || n === L.length) continue;
      let above = false; for (let m = l + 1; m < b.levels.length; m++) if (b.levels[m].some(id => this.c[id].st === 0)) { above = true; break; }
      if (!above) { if (any && n < L.length * .5) continue; continue; }
      const h = Math.hypot(mx, mz); this.collapse(b, l + 1, h > .5 ? mx / h : Math.cos(b.seed * 20), h > .5 ? mz / h : Math.sin(b.seed * 20), h > .5 ? 1 : .35); return;
    }
  }
  collapse(b, l, dx, dz, tilt = 1, sink = 0) {
    const ids = []; for (let m = l; m < b.levels.length; m++) for (const id of b.levels[m]) if (this.c[id].st === 0) ids.push(id); if (b.auxs) for (const id of b.auxs) if (this.c[id].st === 0 && this.c[id].l >= l) ids.push(id); if (!ids.length) return;
    let y0 = 1e9, y1 = 0; for (const id of ids) { const c = this.c[id]; c.st = 2; y0 = Math.min(y0, c.y - c.sy / 2); y1 = Math.max(y1, c.y + c.sy / 2); if (!c.aux) { b.lost = (b.lost || 0) + 1; this.lostVal += b.val / b.n; } } if (!b.hit && b.lost > b.n * .5) { b.hit = true; this.down++; }
    const H = y1 - y0; b.cut = Math.min(b.cut ?? 1e9, y0); this.last = { x: b.x, y: (y0 + y1) / 2, z: b.z, h: H, tick: this.tick, big: H * b.w > 160 }; this.groups.push({ b, ids, px: b.x + dx * b.w * .42, pz: b.z + dz * b.d * .42, py: y0, ax: dz, az: -dx, dx, dz, a: .008, w: .02, H, drop: 0, v: sink ? 2 : 0, t: 0, tilt, y0 }); if (l === 0) { b.gone = true; b.cells.forEach(k => { if (this.map[k] === b.id) this.map[k] = -1; }); this.block(b, 0); }
    this.ctx.shake?.(b.x, y0, b.z, clamp(H * b.w * .0006, .05, .8)); this.ctx.audio?.collapse(b.x, y0, b.z, clamp(H / 60, .2, 1));
  }
  updateGroups(dt) {
    for (const g of this.groups) {
      g.t += dt; g.w += (13.5 / Math.max(9, g.H)) * Math.sin(g.a + .015) * dt * 1.25 * g.tilt; g.a = Math.min(g.a + g.w * dt, 1.62); const crush = g.tilt < .5 ? 5.5 : clamp((g.a - .10) * 8, 0, 6.5); g.v += crush * dt; g.v = Math.min(g.v, 21); g.drop += g.v * dt;
      QT.setFromAxisAngle(AX.set(g.ax, 0, g.az), g.a); let left = 0; const cut = g.a > .62 && g.H > 20;
      for (const id of g.ids) {
        const c = this.c[id]; if (c.st !== 2) continue; left++; V.set(c.x - g.px, c.y - g.py, c.z - g.pz).applyQuaternion(QT); const x = V.x + g.px, y = V.y + g.py - g.drop, z = V.z + g.pz; const r = lerp(c.sy * .5, Math.max(c.sx, c.sz) * .4, Math.sin(g.a));
        const v = g.w * Math.hypot(c.x - g.px, c.y - g.py, c.z - g.pz), vx = g.dx * v * Math.cos(g.a), vz = g.dz * v * Math.cos(g.a), vy = -g.v - v * Math.sin(g.a);
        const gy = this.T.height(clamp(x, -HALF, HALF), clamp(z, -HALF, HALF)); if (y - r * .75 < gy + (c.aux ? 0 : .5)) { this.shatter(id, x, Math.max(y, gy + 1), z, vx * .5, 1.5, vz * .5); if (!c.aux) this.ctx.shake?.(x, gy, z, .05); continue; }
        if (g.a > .16 && (id + this.tick) % 3 === 0) { const o = this.at(x, z); if (o && o !== g.b && y - r < o.top) { this.damage(x, y, z, 9, 95 * clamp(v / 9, .3, 1.6), { ix: vx * .4, iz: vz * .4 }); if (Math.random() < .6) { this.shatter(id, x, y, z, vx * .3, 1, vz * .3); continue; } } }
        if (cut && Math.random() < dt * 1.4) { c.st = 0; const s = [c.x, c.y, c.z]; c.x = x; c.y = y; c.z = z; this.shatter(id, x, y, z, vx * .8, vy * .5, vz * .8); [c.x, c.y, c.z] = s; continue; }
        writeInst(this.m[c.m].mesh, c.slot, x, y, z, QT, c.sx, c.sy, c.sz); if (Math.random() < dt * .22) this.ctx.fx.dust(x, y, z, 5, 1, DUST, 3, 5);
      }
      g.left = left; if (g.t > 14) for (const id of g.ids) if (this.c[id].st === 2) this.shatter(id, g.px, this.T.height(g.px, g.pz) + 2, g.pz);
    }
    this.groups = this.groups.filter(g => g.left > 0);
  }
  topple(p, dx, dz) {
    if (p.st) return; const l = Math.hypot(dx, dz) || 1; p.st = 1; p.dx = dx / l; p.dz = dz / l; p.a = .01; p.wv = .05; this.propLost++; this.lostVal += p.val; this.ctx.audio?.collapse(p.x, 10, p.z, .6);
    if (p.wheel) { p.st = 3; p.vx = (dx > 0 ? 1 : -1) * 7; p.wx = p.x; p.wt = 0; }
  }
  updateProps(dt, wind) {
    const T = this.T, t = this.U.uTime.value;
    for (const p of this.props) {
      if (p.st === 0) {
        const gy = p.drop ? 0 : T.height(p.x, p.z); p.gy = gy; p.g.position.set(p.x, gy, p.z); const w = {}; wind(p.x, gy + p.h * .7, p.z, w); const s = Math.hypot(w.x, w.y, w.z);
        if (p.rotor) { p.w = lerp(p.w, clamp(s * .11, .2, 9), dt * .5); p.rotor.rotation.x += p.w * dt; if (s > 58) p.hp -= dt * (s - 55) * .006; } else if (s > 62) p.hp -= dt * (s - 60) * .009 / p.str;
        if (p.beam2) p.beam2.rotation.z = Math.sin(t * 1.1 + p.ph) * .28;
        if (p.wheel) { p.ang += dt * .06 * this.U.uPower.value; p.wheel.rotation.z = p.ang; for (const [c] of p.cabs) c.rotation.z = -p.ang; }
        if (p.beam) { const n = this.U.uNight.value; p.beam.rotation.y = t * .55; p.beam.material.uniforms.k.value = n; p.beam.visible = n > .05; p.lamp.material.emissiveIntensity = 2 + n * 14; }
        const q = this.quake; if (q > .35) p.hp -= dt * (q - .3) * .11 / p.str * rnd(.3, 1.7); const wi = this.ctx.water.idx(p.x, p.z), wd = this.ctx.water.h[wi]; if (T.height(p.x, p.z) > 1 && wd > 2) p.hp -= dt * wd * .035 / p.str * (1 + Math.hypot(this.ctx.water.u[wi], this.ctx.water.v[wi]) * .12); if (p.drop && this.ctx.water.surface(p.x, p.z) > 7) p.hp -= dt * .3;
        if (!p.drop && T.height(p.x, p.z) < T.height0(p.x, p.z) - 3) p.hp = 0; if (T.st(p.x, p.z, 1) > .3) p.hp -= dt * .5; if (p.hp <= 0) this.topple(p, w.x || rnd(-1, 1), w.z || rnd(-1, 1));
      } else if (p.st === 1) {
        if (p.beam) p.beam.visible = false; if (p.drop) { p.wv += 9 * dt; p.g.position.y -= p.wv * dt; p.g.rotation.x = Math.min(.3, p.g.rotation.x + dt * .12); if (p.g.position.y < -9) { p.st = 2; this.ctx.fx.spray(p.x, 2, p.z, 9, 40, 14); } continue; }
        p.wv += 14 / p.h * Math.sin(p.a + .02) * 1.4 * dt; p.a += p.wv * dt; const g = Math.atan2(p.gy - T.height(clamp(p.x + p.dx * p.h, -HALF, HALF), clamp(p.z + p.dz * p.h, -HALF, HALF)), p.h) + Math.PI / 2 - .03; p.g.quaternion.setFromAxisAngle(AX.set(p.dz, 0, -p.dx), p.a);
        if (p.a >= g) { p.st = 2; for (let i = 1; i < 7; i++) { const x = p.x + p.dx * p.h * i / 6, z = p.z + p.dz * p.h * i / 6; this.ctx.fx.dust(x, T.height(x, z) + 1, z, 5, 4, DUST, 9); this.damage(x, T.height(x, z) + 4, z, 8, 120); } this.ctx.shake?.(p.x, p.gy, p.z, .4); this.ctx.audio?.hit(p.x, 5, p.z, 1); }
      } else if (p.st === 3) { // the wheel rolls along the waterfront
        p.wt += dt; p.wx += p.vx * dt; const x = clamp(p.wx, -HALF, HALF), y = T.height(x, p.z); p.vx += -(T.height(x + 4, p.z) - T.height(x - 4, p.z)) / 8 * 9 * dt; p.vx *= Math.exp(-dt * .035); p.ang -= p.vx * dt / 20.5; p.wheel.position.set(p.wx - p.x, y - p.gy + 20.4, 0); p.wheel.rotation.z = p.ang; if (Math.random() < dt * 14) this.ctx.fx.dust(p.wx, y + .5, p.z, 2, 1, DUST, 4); if ((this.tick & 7) === 0) this.damage(p.wx, y + 8, p.z, 11, 60, { ix: p.vx * .5 });
        if (y < -1 || p.wt > 22 || Math.abs(p.vx) < 1.2 && p.wt > 6) { p.st = 4; p.a = 0; p.wv = .1; }
      } else if (p.st === 4) { p.wv += dt * .9 * Math.sin(p.a + .05) * 1.4; p.a = Math.min(p.a + p.wv * dt, 1.5); p.wheel.rotation.set(p.a, 0, p.ang); p.wheel.position.y = T.height(clamp(p.wx, -HALF, HALF), p.z) - p.gy + 20.4 * Math.cos(p.a) + 1; if (p.a >= 1.5) { p.st = 2; this.ctx.fx.dust(p.wx, 4, p.z, 8, 14, DUST, 12); this.ctx.audio?.hit(p.wx, 5, p.z, 1); } }
    }
  }

  // ---------- each frame ----------
  update(dt, alarm, threat) {
    this.tick++; const { water: W, T } = { water: this.ctx.water, T: this.T }, wv = {}; let n = 0;
    for (const id of this.dirty) { this.dirty.delete(id); this.support(this.b[id]); if (++n > 14) break; }
    if (this.groups.length) this.updateGroups(dt); this.updateProps(dt, this.ctx.wind);
    // Slow pressure on a slice of the buildings each frame: water, wind, quake, sinking ground, lava
    const N = 24, B = this.b.length; for (let k = this.tick % N; k < B; k += N) {
      const b = this.b[k], h = dt * N; if (b.gone) continue;
      if (b.kind === 'yard') { for (const id of b.auxs) { const c = this.c[id]; if (c.st) continue; const i = W.idx(c.x, c.z); this.ctx.wind(c.x, c.y, c.z, wv); const s = Math.hypot(wv.x, wv.y, wv.z); if (W.h[i] > .6 + (c.y - 5.2) || s > 62 || this.quake > .8 && Math.random() < .1) this.loosen(id, { ix: W.u[i] * .6 + wv.x * .2, iz: W.v[i] * .6 + wv.z * .2 }); } continue; }
      if (W.active) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = b.x + a * (b.w / 2 + 5), z = b.z + c * (b.d / 2 + 5), i = W.idx(x, z), d = W.h[i]; if (d > .8 && T.height(x, z) > .5) { const s = Math.hypot(W.u[i], W.v[i]), p = d * (.03 + s * s * .085) * h * 1.5; if (p > .1) this.damage(b.x + a * b.w * .5, b.base + d * .5, b.z + c * b.d * .5, 6 + d * .5, p * 3.4, { ix: W.u[i] * .7, iz: W.v[i] * .7 }); } }
      this.ctx.wind(b.x, b.top, b.z, wv); const s = Math.hypot(wv.x, wv.y, wv.z), lim = 30 + b.str * 17; if (s > lim && Math.random() < .34) { const L = b.levels, l = Math.random() < .6 ? L[L.length - 1] : L[Math.floor(rnd(L.length))]; const id = l[Math.floor(rnd(l.length))], c = this.c[id]; if (c && c.st === 0) this.damage(c.x, c.y, c.z, 6, (s - lim) * .95 * h, { ix: wv.x * .35, iy: 4 + wv.y * .4, iz: wv.z * .35 }); else if (b.auxs) { const a = b.auxs[Math.floor(rnd(b.auxs.length))]; if (this.c[a].st === 0 && s > lim + 6) this.loosen(a, { ix: wv.x * .4, iy: 5, iz: wv.z * .4 }); } }
      if (this.quake > .24) { const q = (this.quakeAt(b.x, b.z) - .23) * 1.05; if (q > 0 && Math.random() < q * h * .36 / Math.pow(b.str, 1.2)) { const l = Math.random() < .55 ? 0 : Math.floor(rnd(b.levels.length)); for (const id of b.levels[l]) if (Math.random() < .35 + q * .42 && this.c[id].st === 0) { this.c[id].hp = 0; this.loosen(id); } else if (this.c[id].st === 0) { this.c[id].dmg = Math.min(.9, this.c[id].dmg + q * .4); this.info(id); } } }
      let sunk = 0, mx = 0, mz = 0; for (const [a, c] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = b.x + a * b.w * .45, z = b.z + c * b.d * .45, q = T.height0(x, z) - T.height(x, z); if (q > 2.2) { sunk++; mx += a; mz += c; } } if (sunk > 1) { const l = Math.hypot(mx, mz) || 1; this.collapse(b, 0, mx / l, mz / l, sunk > 3 ? .4 : 1, sunk > 3 ? 1 : 0); } else if (T.st(b.x + b.w * .5 + 3, b.z, 1) > .3 || T.st(b.x - b.w * .5 - 3, b.z, 1) > .3 || T.st(b.x, b.z + b.d * .5 + 3, 1) > .3) { this.damage(b.x, b.base + 3, b.z, 12, 46 * h, { burn: .5 * h }); this.ctx.fire?.ignite(b.x, b.z, 8, 1); }
      if (this.U.uSnow.value > .85 && b.str < .8 && Math.random() < h * .012 && b.levels.length) { const L = b.levels[b.levels.length - 1]; for (const id of L) if (this.c[id].st === 0) this.loosen(id, { iy: -3 }); }
    }
    // Boats and ship ride the water until something tears them loose
    if ((this.tick & 1) === 0) { const t = this.U.uTime.value; for (const o of this.boats) { if (o.st) continue; const i = W.idx(o.x, o.z), y = W.active ? W.surface(o.x, o.z) : 0, v = Math.hypot(W.u[i], W.v[i]); if (v > 2.6 || y < -30) { this.freeBoat(o); continue; } const a = this.U.uWaveA.value; QT.setFromEuler(_e.set(Math.sin(t * 1.1 + o.id) * .05 * (1 + a), o.a, Math.cos(t * .9 + o.id * 2) * .035 * (1 + a))); writeInst(this.boatM, o.id, o.x, y + Math.sin(t * .8 + o.x) * .16 * (1 + a), o.z, QT, 1, 1, 1); } const s = this.ship; if (s && !s.st) { const i = W.idx(s.x, s.z + 9), y = W.active ? W.surface(s.x, s.z + 9) : 0; if (Math.hypot(W.u[i], W.v[i]) > 4.5) this.freeBoat(s, true); else s.m.position.set(s.x, (y < -30 ? 0 : y) + Math.sin(t * .4) * .12, s.z); } }
    this.updateCars(dt, alarm); if ((this.tick & 1) === 0) this.updatePeople(dt * 2, threat, alarm);
  }
  quakeAt(x, z) { const q = this.U.uQuake.value, d = Math.hypot(x - q.x, z - q.y); return d < q.z ? this.quake * clamp(1.15 - d / 1500) : 0; }

  reset(first) {
    this.tick = 0; this.last = null; this.quake = 0; this.groups.length = 0; this.dirty.clear(); this.lostVal = 0; this.down = 0; this.carLost = this.boatLost = this.propLost = 0; this.safe = 0;
    this.map.fill(-1); for (const b of this.b) { b.gone = b.hit = b.burning = false; b.lost = 0; b.cut = 1e9; b.cells.forEach(k => this.map[k] = b.id); }
    this.ctx.water.blocked.fill(0); for (const b of this.b) this.block(b, 1);
    this.c.forEach((c, i) => { c.st = 0; c.hp = 1; c.dmg = c.burn = 0; this.writeC(i); if (!first) this.info(i); }); this.rub.count = 0; this.rubN = 0; this.rubRef.fill(null);
    for (let i = 0; i < this.lampPts.length; i++) this.setLamp(i, 0);
    for (const o of this.cars) { for (const k of ['h', 'i', 'j', 'dir', 't', 'x', 'z', 'a']) o[k] = o.init[k]; o.st = 0; if (!o.park) this.carPlace(o), o.a = o.ta; this.carWrite(o); }
    for (const o of this.boats) { o.st = 0; } const s = this.ship; if (s) { s.st = 0; s.m.visible = true; s.m.quaternion.identity(); s.m.position.set(s.x, 0, s.z); }
    for (const p of this.props) { p.st = 0; p.hp = 1; p.g.quaternion.identity(); p.g.rotation.set(0, 0, 0); if (p.wheel) { p.wheel.position.set(0, 24, 0); p.wheel.rotation.set(0, 0, 0); } }
    for (const p of this.ppl) this.spawnPerson(p);
  }
}
// Fuses a landmark's still parts into one mesh per material
function merge(g, deep = false, skip = new Set()) {
  const by = new Map(), gone = []; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert();
  const take = o => { if (!o.isMesh || skip.has(o) || o.material.isShaderMaterial || o.material.emissiveIntensity > 3) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push({ g: o.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); gone.push(o); };
  if (deep) g.traverse(take); else g.children.forEach(take); gone.forEach(o => o.removeFromParent());
  for (const [m, parts] of by) { const q = join(parts); q.deleteAttribute('color'); q.deleteAttribute('aPart'); const k = new THREE.Mesh(q, m); k.castShadow = k.receiveShadow = true; g.add(k); }
}
const _grey = new THREE.Color('#7d7970'), _e = new THREE.Euler();
