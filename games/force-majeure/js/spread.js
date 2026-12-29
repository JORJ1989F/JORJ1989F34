// Force Majeure - things that spread across the land: fire, and heavy flows (lava, mud, snow, rock).
// Produced by Jack Orville Rose Jr.
import { DOM, HALF, HN, HS, HC, clamp, rnd, noise2 } from './util.js';

// Fire lives on an 8 m grid. Fuel comes from trees, grass and buildings; wind, slope and rain steer it.
export class Fire {
  constructor(ctx) { this.ctx = ctx; this.N = 192; this.S = DOM / 192; const n = this.N * this.N; this.fuel0 = new Float32Array(n); this.fuel = new Float32Array(n); this.I = new Float32Array(n); this.kind = new Uint8Array(n); this.survey(); this.reset(); }
  survey() {
    const { terrain: T, city, flora } = this.ctx, N = this.N, S = this.S;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * S - HALF, z = (j + .5) * S - HALF, k = j * N + i, h = T.height(x, z); if (h < 1.5) continue; const vol = Math.hypot(x + 230, z + 310) < 110; this.fuel0[k] = vol ? 0 : .22 + T.reg(x, z, 2) * .3 + T.reg(x, z, 1) * .25; if (x > -66 && x < 426 && z > -66 && z < 390) this.fuel0[k] = .05; }
    for (const t of flora.t) { const k = this.key(t.x, t.z); this.fuel0[k] = Math.min(1.6, this.fuel0[k] + .3 * t.s); }
    for (const b of city.b) for (let x = b.x - b.w / 2; x <= b.x + b.w / 2; x += 6) for (let z = b.z - b.d / 2; z <= b.z + b.d / 2; z += 6) { const k = this.key(x, z); this.fuel0[k] = Math.max(this.fuel0[k], b.burnable * 2.2); this.kind[k] = 1; }
  }
  key(x, z) { return clamp((z + HALF) / this.S | 0, 0, this.N - 1) * this.N + clamp((x + HALF) / this.S | 0, 0, this.N - 1); }
  reset() { this.fuel.set(this.fuel0); this.I.fill(0); this.list = []; this.acc = 0; this.at = this.todo = 0; this.step = .2; this.count = 0; this.cx = this.cz = 0; this.rate = 1; this.spot = 0; }
  ignite(x, z, r = 6, i = .5) { const R = Math.ceil(r / this.S), c = (x + HALF) / this.S | 0, d = (z + HALF) / this.S | 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const q = c + a, w = d + b; if (q < 0 || w < 0 || q >= this.N || w >= this.N || Math.hypot(a, b) > R + .2) continue; this.light(w * this.N + q, i); } }
  light(k, i) { if (this.fuel[k] > .04 && this.I[k] <= 0) { this.I[k] = i; this.list.push(k); } }
  update(dt) {
    this.acc += dt; const { terrain: T, water: W, city, flora, U, fx } = this.ctx, N = this.N, S = this.S;
    // The whole fire is worked through five times a second, a slice in every frame, so a big one never stalls the picture.
    if (this.at >= this.todo && this.acc > .2) { this.step = Math.min(this.acc, .5); this.acc = 0; this.at = 0; this.todo = this.list.length; this.sx = this.sz = 0; if (!this.todo) this.count = 0; }
    if (this.at < this.todo) {
      const h = this.step, end = Math.min(this.todo, this.at + Math.max(24, Math.ceil(this.todo * Math.min(1, dt / .17)))), w = U.uWind.value, ws = Math.hypot(w.x, w.z), wx = w.x / (ws || 1), wz = w.z / (ws || 1), wet = U.uRain.value * .9 + U.uSnow.value * .6, dry = 1 + U.uDry.value * .9; let sx = 0, sz = 0;
      for (let e = this.at; e < end; e++) {
        const k = this.list[e], i = k % N, j = k / N | 0, x = (i + .5) * S - HALF, z = (j + .5) * S - HALF, y = T.height(x, z); sx += x; sz += z;
        const wd = W.depth(x, z) > .25 && y > .5; let I = this.I[k]; I += (wd ? -3 : (.32 - wet * .55) * dry) * h; if (this.fuel[k] <= 0) I -= .6 * h; I = clamp(I, 0, 1); this.I[k] = I; this.fuel[k] -= I * .052 * h * (this.kind[k] ? .75 : 1.5);
        if (I <= 0) continue; if (wd && Math.random() < .3) fx.smoke(x, y + 1, z, 4, .8, 6, 4, .4);
        T.paint(x, z, S * .95, 0, .16 * I, .6); if (this.kind[k]) { const b = city.at(x, z); if (b && !b.gone) { b.burning = true; b.heat = Math.min(1, (b.heat || 0) + I * h * .06); if (Math.random() < .5) city.damage(x, b.base + rnd(1, b.h * b.heat + 4), z, 8, 6.5 * h * I * (b.burnable + .2) * 2, { burn: .055 * h * 4 }); } }
        flora.near(x, z, S * .75, t => { if (t.st !== 9 && Math.random() < I * h * 1.4) flora.burnTree(t); });
        if (I > .35) for (let q = 0; q < 2; q++) { // spread to a neighbour, or throw an ember downwind
          let a = Math.floor(rnd(3)) - 1, b = Math.floor(rnd(3)) - 1; if (!a && !b) continue; if (Math.random() < (ws * .0009 + this.spot * .012) * I) { const l = rnd(3, 6 + ws * .3); a = Math.round(wx * l + rnd(-1.5, 1.5)); b = Math.round(wz * l + rnd(-1.5, 1.5)); }
          const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue; const m = nj * N + ni; if (this.I[m] > 0 || this.fuel[m] < .06) continue; const al = (a * wx + b * wz) / Math.hypot(a, b), up = (T.height((ni + .5) * S - HALF, (nj + .5) * S - HALF) - y) / S;
          const p = this.fuel[m] * .21 * h * 4 * I * this.rate * dry * Math.exp(al * Math.min(ws, 34) * .055) * (1 + clamp(up, -.5, .8)) * (1 - wet) * (1 - U.uWet.value * .4); if (Math.random() < p && W.depth((ni + .5) * S - HALF, (nj + .5) * S - HALF) < .2) this.light(m, .15);
        }
      }
      this.sx += sx; this.sz += sz; this.at = end; if (end >= this.todo) { this.cx = this.sx / this.todo; this.cz = this.sz / this.todo; this.list = this.list.filter(k => this.I[k] > 0); this.count = this.list.length; this.at = this.todo = 0; flora.tickBurn(h); }
    }
    if (this.count) { const n = Math.min(this.count, 5 + this.count * .05), em = this.ctx.q.smoke; for (let q = 0; q < n * em; q++) { if (Math.random() > dt * 9) continue; const k = this.list[Math.floor(rnd(this.count))], x = (k % N + .5) * S - HALF + rnd(-4, 4), z = ((k / N | 0) + .5) * S - HALF + rnd(-4, 4), I = this.I[k], y = T.height(x, z), b = this.kind[k] ? city.at(x, z) : null, y2 = b && !b.gone ? b.base + rnd(.3, 1) * b.h : y + 3; fx.smoke(x, y2, z, 5 + I * 5, rnd(.05, .16), 8 + I * 5, 10, .5 * I + .1); if (Math.random() < .55) fx.emit(x, y2, z, rnd(-3, 3), rnd(6, 15), rnd(-3, 3), rnd(1.5, 4), .28, .05, 7, 2.4, .5, 1, 1, -1.5); } }
  }
  draw(flames, cam) {
    const N = this.N, S = this.S, T = this.ctx.terrain, city = this.ctx.city, step = Math.max(1, Math.ceil(this.list.length * 2.2 / flames.cap));
    for (let q = 0; q < this.list.length; q += step) {
      const k = this.list[q], I = this.I[k]; if (I < .08) continue; const h = ((k * 2654435761) >>> 0) / 4294967296, x = (k % N + .5) * S - HALF, z = ((k / N | 0) + .5) * S - HALF, y = T.height(x, z), b = this.kind[k] ? city.at(x, z) : null, near = Math.abs(x - cam.x) + Math.abs(z - cam.z) < 420;
      const bh = b ? Math.min(b.h, (b.cut ?? 1e9) - b.base) : 0; if (b && !b.gone && bh > 2.5) { const top = Math.min(1, (b.heat || .1) * 1.6); for (let m = 0; m < (near ? 2 : 1); m++) { const u = (h * 7.3 + m * .37) % 1, side = (h * 13 + m) % 1 < .5, o = u - .5, f = side ? 1 : -1; const X = (h * 5 + m * .61) % 1 < .5; flames.add(X ? b.x + f * (b.w / 2 + .4) : b.x + o * b.w, b.base + 1 + ((h * 3.1 + m * .29) % 1) * bh * top * .92, X ? b.z + o * b.d : b.z + f * (b.d / 2 + .4), 1 + I * 1.7, u, I * .9); } if (top > .8) flames.add(b.x + (h - .5) * b.w * .8, Math.min(b.top, b.cut ?? 1e9) - .6, b.z + ((h * 9) % 1 - .5) * b.d * .8, 3 + I * 3, h, I); }
      else { const f = clamp(this.fuel0[k], .25, 1.5), s = (1.1 + f * 2.6) * (.4 + .6 * I); flames.add(x + (h - .5) * 7, y - .3, z + ((h * 7.7) % 1 - .5) * 7, s, h, I); if (near) flames.add(x + ((h * 3.3) % 1 - .5) * 8, y - .3, z + ((h * 5.9) % 1 - .5) * 8, s * .72, (h * 17) % 1, I); }
    }
  }
}

// One heavy flow. It creeps or races downhill, leaves its deposit in the ground, and buries what it meets.
// mat: lava, mud, snow, rock
export class Flow {
  constructor(ctx, mat, o = {}) {
    this.ctx = ctx; this.mat = mat; const n = HS * HS, p = this.pool = ctx.flowPool.pop() || { d: new Float32Array(n), on: new Uint8Array(n), z: new Uint8Array(n) }; this.d = p.d; this.on = p.on; this.z = p.z; this.d.fill(0); this.on.fill(0); this.list = []; this.len = this.at = 0; this.mv = this.sx = this.sz = 0; this.src = []; this.t = 0;
    this.k = { lava: .30, mud: .62, snow: .84, rock: .72 }[mat] * (o.speed || 1); this.min = { lava: .5, mud: .16, snow: .20, rock: .32 }[mat]; this.hz = { lava: 9, mud: 24, snow: 34, rock: 30 }[mat]; this.heat = o.heat || 1; this.moving = 0; this.fx = this.fz = 0;
  }
  // Adds material at a spot. With `carve`, it is taken from the slope itself.
  pour(x, z, r, amt, carve = false) {
    const T = this.ctx.terrain; T.each(x, z, r, (k, d, px, pz, i, j) => { if (i < 2 || j < 2 || i > HN - 2 || j > HN - 2) return; const a = amt * (1 - (d / r) ** 2) * (1 + .35 * noise2(px * .08, pz * .08)); if (a <= 0) return; if (carve) T.h[k] -= a * .92; this.d[k] += a; this.wake(k); if (!carve) T.h[k] += a; else T.h[k] += a; }); T.touch();
  }
  update(dt) {
    this.t += dt; for (const s of this.src) if (this.t < s.until) this.pour(s.x, s.z, s.r, s.rate * dt);
    // Every moving cell is visited `hz` times a second, an even share of them in each frame
    let n = Math.min(this.list.length * 2, Math.ceil(this.list.length * this.hz * dt)); while (n > 0 && this.list.length) { const a = this.at, e = Math.min(this.len, a + n); n -= e - a; this.sweep(a, e); this.at = e; if (e >= this.len) this.wrap(); }
  }
  wake(k) { if (!this.on[k]) { this.on[k] = 1; this.z[k] = 0; this.list.push(k); } }
  wrap() { const mv = this.mv, on = this.on; this.moving = mv; if (mv > .05) { this.fx = this.sx / mv; this.fz = this.sz / mv; } if (mv > .01 && (this._t = (this._t || 0) + 1) % 6 === 0) this.ctx.terrain.version++; this.mv = this.sx = this.sz = 0; let c = 0; const L = this.list; for (let q = 0; q < L.length; q++) if (on[L[q]]) L[c++] = L[q]; L.length = c; this.at = 0; this.len = c; }
  sweep(from, to) {
    const T = this.ctx.terrain, h = T.h, d = this.d, z8 = this.z, D = [1, -1, HS, -HS], lava = this.mat === 'lava', ch = { lava: 1, mud: 3, snow: 4, rock: 3 }[this.mat], N8 = [HS + 1, HS - 1, -HS + 1, -HS - 1], W = this.ctx.water; let mv = 0, sx = 0, sz = 0;
    for (let e = from; e < to; e++) {
      const k = this.list[e];
      const v = d[k]; if (v < .02) { this.on[k] = 0; continue; } const i = k % HS, j = k / HS | 0; if (i < 2 || j < 2 || i > HN - 2 || j > HN - 2) { d[k] = 0; this.on[k] = 0; continue; }
      let best = 0, bk = 0, sum = 0; const ds = this._ds || (this._ds = new Float32Array(8)); for (let q = 0; q < 8; q++) { const m = k + (q < 4 ? D[q] : N8[q - 4]), f = (h[k] - h[m]) * (q < 4 ? 1 : .707); ds[q] = f > 0 ? f : 0; sum += ds[q]; if (f > best) { best = f; bk = m; } }
      const x = i * HC - HALF, z = j * HC - HALF;
      if (best > this.min * (lava ? .5 : 1) * (v < .5 ? 1.4 : .7)) {
        const out = Math.min(v * this.k, best * .5); for (let q = 0; q < 8; q++) { if (!ds[q]) continue; const m = k + (q < 4 ? D[q] : N8[q - 4]), a = out * ds[q] / sum; if (a < .002) continue; d[m] += a; h[m] += a; d[k] -= a; h[k] -= a; this.wake(m); } z8[k] = 0; if (out > .02) for (let q = 0; q < 8; q++) { const m = k + (q < 4 ? D[q] : N8[q - 4]); if (d[m] >= .02) this.wake(m); } // the ground beside it may give way too
        mv += out; sx += x * out; sz += z * out; const sp = best * .33;
        if (!lava && out > .12) { if (Math.random() < .10) this.ctx.flora.near(x, z, 5, t => { if (t.st < 2) this.ctx.flora.uproot(t, (bk % HS - i) * 5, 3, ((bk / HS | 0) - j) * 5); }); const b = this.ctx.city.at(x, z); if (b) this.ctx.city.damage(x, h[k] + 1.5, z, 7, (this.mat === 'rock' ? 34 : 20) * Math.min(1.5, out + sp) * .55, { ix: (bk % HS - i) * 6, iz: ((bk / HS | 0) - j) * 6 }); if (Math.random() < (this.mat === 'snow' ? .055 : .02)) { const c = this.mat === 'snow' ? [.58, .62, .68] : this.mat === 'mud' ? [.20, .145, .10] : [.36, .33, .29]; this.ctx.fx.emit(x, h[k] + 1, z, (bk % HS - i) * 7, rnd(1, 5), ((bk / HS | 0) - j) * 7, rnd(3, 6), 3.5, rnd(9, 15), ...c, this.mat === 'mud' ? .22 : .5, 0, .2); } }
      }
      if (i < HN && j < HN) {
        if (lava) {
          const g = clamp(.30 + v * .24 + best * .35) * this.heat, q = (j * HN + i) * 4 + 1; if (T.state[q] < g * 255) T.state[q] = Math.min(255, T.state[q] + 40); T.dirtyS = true; const wd = W.h[W.idx(x, z)];
          if (wd > .3 && T.h0[k] < 1) { if (Math.random() < .03) this.ctx.fx.smoke(x, 1, z, 6, .85, 12, 8, .6); d[k] *= .985; } if (Math.random() < .004) this.ctx.fire.ignite(x, z, 7, .4); if (Math.random() < .005) { const b = this.ctx.city.at(x, z); if (b) this.ctx.city.damage(x, h[k] + 2, z, 7, 40, { burn: .4 }); } this.ctx.flora && Math.random() < .02 && this.ctx.flora.near(x, z, 4, t => this.ctx.flora.burnTree(t));
          d[k] -= .0016 * this.k; if (v < .25) d[k] -= .002;
        } else { T.set(Math.min(i, HN - 1), Math.min(j, HN - 1), ch, clamp(Math.max(T.st(x, z, ch & 3, ch < 4 ? T.state : T.state2), .25 + v * .6))); if (best < this.min && v > .02) d[k] *= .97; if (++z8[k] > 14) this.on[k] = 0; } // lain still for half a second: leave it be
      }
    }
    this.mv += mv; this.sx += sx; this.sz += sz; if (mv > .001) T.dirtyH = true;
  }
  free() { this.ctx.flowPool.push(this.pool); this.d = this.pool = this.on = this.z = null; this.list = []; }
}
