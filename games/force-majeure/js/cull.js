// Force Majeure - draws only what can be seen, and gives far-away things and shadows a lighter shape.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';

// The view, as four side planes. Anything wholly outside one of them is left out.
export const view = { p: new Float32Array(16), x: 0, y: 0, z: 0, v: 0, m: new Float32Array(16) };
const M = new THREE.Matrix4();
export function look(cam) {
  const e = M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, o = view.m; let same = true; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - o[i]) > 1e-6) { same = false; break; } if (same) return; o.set(e); view.v++;
  const c = cam.position, p = view.p; view.x = c.x; view.y = c.y; view.z = c.z; for (let k = 0; k < 4; k++) { const a = k >> 1, s = k & 1 ? -1 : 1, x = e[3] + s * e[a], y = e[7] + s * e[4 + a], z = e[11] + s * e[8 + a], w = e[15] + s * e[12 + a], l = Math.sqrt(x * x + y * y + z * z); p[k * 4] = x / l; p[k * 4 + 1] = y / l; p[k * 4 + 2] = z / l; p[k * 4 + 3] = w / l; }
}
export const seen = (x, y, z, r) => { const p = view.p; return p[0] * x + p[1] * y + p[2] * z + p[3] > -r && p[4] * x + p[5] * y + p[6] * z + p[7] > -r && p[8] * x + p[9] * y + p[10] * z + p[11] > -r && p[12] * x + p[13] * y + p[14] * z + p[15] > -r; };

// Puts several versions of a shape into one geometry, so a mesh can switch between them by range.
export function pack(list) {
  const g = new THREE.BufferGeometry(), at = []; let n = 0; for (const q of list) { at.push([n, q.attributes.position.count]); n += q.attributes.position.count; }
  for (const k of Object.keys(list[0].attributes)) { const a0 = list[0].attributes[k]; if (a0.isInstancedBufferAttribute) continue; const s = a0.itemSize, d = new Float32Array(n * s); list.forEach((q, i) => { if (q.attributes[k]) d.set(q.attributes[k].array.subarray(0, at[i][1] * s), at[i][0] * s); }); g.setAttribute(k, new THREE.BufferAttribute(d, s)); } g.userData.at = at; return g;
}
// The same shapes with room of its own for one group of instances
export function share(base, range, shadow) { const g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setDrawRange(...range); g.userData.main = range; g.userData.shade = shadow || range; return g; }
export function shades(mesh) { mesh.onBeforeShadow = (r, o, c, s, g) => { g.drawRange.start = g.userData.shade[0]; g.drawRange.count = g.userData.shade[1]; }; mesh.onAfterShadow = (r, o, c, s, g) => { g.drawRange.start = g.userData.main[0]; g.drawRange.count = g.userData.main[1]; }; return mesh; }

// A herd is a crowd of the same thing: cars, people, wreckage, boulders. `src` holds all of them and is never drawn itself.
export class Herd {
  constructor(src, { r = 2, lite = null, far = 150, extra = {} } = {}) {
    this.src = src; this.r = r; this.far = far * far; const n = src.instanceMatrix.count, col = src.instanceColor; this.ex = Object.entries(extra); const base = lite ? pack([src.geometry, lite]) : null, at = base?.userData.at;
    const make = (range, shade) => {
      const g = base ? share(base, range, shade) : new THREE.BufferGeometry(); if (!base) for (const k in src.geometry.attributes) if (!src.geometry.attributes[k].isInstancedBufferAttribute) g.setAttribute(k, src.geometry.attributes[k]); if (!base && src.geometry.index) g.setIndex(src.geometry.index);
      const ex = this.ex.map(([k, a]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * a.itemSize), a.itemSize); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }), m = new THREE.InstancedMesh(g, src.material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (col) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.frustumCulled = false; m.count = 0; m.visible = false; if (base) shades(m); if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial; m.userData.ex = ex; return m;
    };
    this.m = base ? [make(at[0], at[1]), make(at[1], at[1])] : [make()]; this.key = '';
  }
  update() {
    const s = this.src, S = s.instanceMatrix.array, C = s.instanceColor?.array; let key = view.v + '/' + s.instanceMatrix.version + '/' + s.count + '/' + (s.instanceColor?.version || 0); for (const e of this.ex) key += '/' + e[1].version; if (key === this.key) return; this.key = key;
    const n = s.count, L = this.m, two = L.length > 1, far = this.far, ex = this.ex, cx = view.x, cy = view.y, cz = view.z, r = this.r; let c0 = 0, c1 = 0;
    for (let i = 0; i < n; i++) {
      const q = i * 16, x = S[q + 12], y = S[q + 13], z = S[q + 14]; if (y < -400) continue; const dx = x - cx, dy = y - cy, dz = z - cz, d = dx * dx + dy * dy + dz * dz; if (d > 2500 && !seen(x, y, z, r + 24)) continue; // things just out of view still throw shadows into it
      const l = two && d > far ? 1 : 0, m = L[l], c = l ? c1++ : c0++, D = m.instanceMatrix.array, o = c * 16; for (let k = 0; k < 16; k++) D[o + k] = S[q + k]; if (C) { const E = m.instanceColor.array; E[c * 3] = C[i * 3]; E[c * 3 + 1] = C[i * 3 + 1]; E[c * 3 + 2] = C[i * 3 + 2]; }
      for (let k = 0; k < ex.length; k++) { const a = ex[k][1], w = a.itemSize, B = m.userData.ex[k].array; for (let j = 0; j < w; j++) B[c * w + j] = a.array[i * w + j]; }
    }
    for (let l = 0; l < L.length; l++) { const m = L[l], c = l ? c1 : c0; m.count = c; m.visible = c > 0; if (!c) continue; for (const a of [m.instanceMatrix, m.instanceColor, ...m.userData.ex]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, c * a.itemSize); a.needsUpdate = true; } }
  }
}
