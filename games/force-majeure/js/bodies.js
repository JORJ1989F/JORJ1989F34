// Force Majeure - loose-object physics: wreckage, cars, trees and boats under gravity, wind and water.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { HALF, clamp, rnd } from './util.js';

const Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(), W = { x: 0, y: 0, z: 0 };

export class Bodies {
  constructor(cap, ctx) { this.cap = cap; this.ctx = ctx; this.list = []; }
  // o: x,y,z, vx,vy,vz, r (half height), drag (how easily wind takes it), float (0 sinks, 1 floats), write(body), hit(body,speed)
  add(o) {
    if (this.list.length >= this.cap) { const i = this.list.findIndex(b => !b.keep); if (i < 0) return null; this.rest(this.list[i]); this.list.splice(i, 1); }
    const b = Object.assign({ vx: 0, vy: 0, vz: 0, q: new THREE.Quaternion(), wx: 0, wy: 0, wz: 0, r: 1, drag: .01, float: 0, t: 0, still: 0, keep: false, dead: false, bounce: .25 }, o);
    this.list.push(b); return b;
  }
  rest(b) { b.asleep = true; b.done && b.done(b); }
  clear() { this.list.length = 0; }
  update(dt) {
    const { terrain: T, water, wind, city } = this.ctx; let n = 0;
    for (const b of this.list) {
      if (b.dead) continue; b.t += dt;
      const gy = Math.abs(b.x) < HALF && Math.abs(b.z) < HALF ? T.height(b.x, b.z) : -44, grounded = b.y - b.r <= gy + .25;
      wind(b.x, b.y, b.z, W);
      let rx = W.x - b.vx, ry = W.y - b.vy, rz = W.z - b.vz; const sp = Math.sqrt(rx * rx + ry * ry + rz * rz), k = Math.min(b.drag * sp, 4);
      const hold = grounded ? .45 : 1;
      b.vx += rx * k * dt * hold; b.vy += (ry * k - 9.81 * 1.25) * dt; b.vz += rz * k * dt * hold;
      if (sp > 25 && !grounded) { b.wx += rnd(-1, 1) * dt * sp * .12; b.wz += rnd(-1, 1) * dt * sp * .12; }
      // Water carries, lifts and slows
      const ws = water.surface(b.x, b.z);
      if (ws > -900 && b.y - b.r < ws) {
        const sub = clamp((ws - b.y + b.r) / (2 * b.r)), i = water.idx(b.x, b.z), g = 2.6 * sub;
        b.vx += (water.u[i] * 1.5 - b.vx) * Math.min(1, g * dt); b.vz += (water.v[i] * 1.5 - b.vz) * Math.min(1, g * dt);
        b.vy += 9.81 * 1.25 * sub * (b.float * 2.2 + .25) * dt; b.vy *= 1 - Math.min(1, 2.6 * sub * dt);
        b.wx *= 1 - Math.min(1, 2 * dt); b.wz *= 1 - Math.min(1, 2 * dt); if (b.float > .4) this.level(b, dt);
        b.still = 0; b.wet = true;
      }
      const px = b.x, pz = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const w = Math.hypot(b.wx, b.wy, b.wz);
      if (w > .001) { const c = Math.min(w, 9) * dt; Q.setFromAxisAngle(V.set(b.wx / w, b.wy / w, b.wz / w), c); b.q.premultiply(Q); }
      const g2 = Math.abs(b.x) < HALF && Math.abs(b.z) < HALF ? T.height(b.x, b.z) : -44;
      if (b.y - b.r < g2) {
        const imp = -b.vy, spd = Math.hypot(b.vx, b.vy, b.vz); b.y = g2 + b.r;
        if (imp > 3 && b.hit && b.hit(b, spd)) { b.dead = true; continue; }
        if (b.vy < 0) b.vy = imp > 2 ? imp * b.bounce : 0;
        const f = Math.exp(-dt * (b.roll ? .5 : 3.4)); b.vx *= f; b.vz *= f;
        const sx = T.height(b.x + 2, b.z) - T.height(b.x - 2, b.z), sz = T.height(b.x, b.z + 2) - T.height(b.x, b.z - 2), sl = Math.hypot(sx, sz) / 4;
        if (sl > .35 || b.roll) { b.vx -= sx / 4 * 9 * dt * (b.roll ? 1.6 : 1); b.vz -= sz / 4 * 9 * dt * (b.roll ? 1.6 : 1); }
        if (b.roll) { b.wx = b.vz / b.r; b.wz = -b.vx / b.r; } else { const a = Math.exp(-dt * 5); b.wx *= a; b.wy *= a; b.wz *= a; }
      }
      // Running into standing buildings
      if (b.mass && city) {
        const o = city.at(b.x, b.z); if (o && b.y < o.top && o !== b.from) {
          const v = Math.hypot(b.vx, b.vz); if (v > 5) city.damage(b.x, b.y, b.z, 7 + b.r, b.mass * v * .9, { ix: b.vx * .4, iz: b.vz * .4 });
          if (city.at(b.x, b.z)) { b.x = px; b.z = pz; b.vx *= -.25; b.vz *= -.25; if (b.hit && v > 9 && b.hit(b, v)) { b.dead = true; continue; } }
        }
      }
      if (!(b.x + b.y + b.z + b.vx + b.vy + b.vz < 1e9 && b.x + b.y + b.z > -1e9)) { b.dead = true; b.gone && b.gone(b); continue; }
      if (b.y < -46 || Math.abs(b.x) > 1500 || Math.abs(b.z) > 1500) { b.dead = true; b.gone && b.gone(b); continue; }
      const mv = Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vz); b.still = mv < .7 ? b.still + dt : 0;
      b.write && b.write(b); if (b.still > 1.1 && !b.keep) { b.dead = true; this.rest(b); } n++;
    }
    if (this.list.length && this.list.some(b => b.dead)) this.list = this.list.filter(b => !b.dead);
    this.active = n;
  }
  level(b, dt) { V.set(0, 1, 0).applyQuaternion(b.q); const k = 1.4 * dt; Q.set(-V.z * k, 0, V.x * k, 1).normalize(); b.q.premultiply(Q); }
}
export function writeInst(mesh, i, x, y, z, q, sx, sy, sz) { M.compose(V.set(x, y, z), q, S.set(sx, sy, sz)); M.toArray(mesh.instanceMatrix.array, i * 16); mesh.instanceMatrix.needsUpdate = true; }

// Joins simple shapes into one mesh and remembers which part each came from.
export function join(parts) {
  let n = 0; const gs = parts.map(p => { let g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); if (p.m) g.applyMatrix4(p.m); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), pa = new Float32Array(n), col = new Float32Array(n * 3).fill(1); let o = 0; const c = new THREE.Color();
  gs.forEach((g, i) => {
    const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, k * 2), o * 2);
    pa.fill(parts[i].part || 0, o, o + k); if (parts[i].c !== undefined) { c.set(parts[i].c); for (let q = 0; q < k; q++) col.set([c.r, c.g, c.b], (o + q) * 3); } o += k;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
export const mat4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
