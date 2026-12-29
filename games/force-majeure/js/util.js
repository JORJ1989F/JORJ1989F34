// Force Majeure - shared constants, maths and noise.
// Produced by Jack Orville Rose Jr.

// The island sits in a 1536 m square. Terrain has 3 m cells, water has 6 m cells.
export const DOM = 1536, HALF = 768;
export const HN = 512, HS = 513, HC = 3;
export const SN = 256, SC = 6;
// Street grid: first line, block length, and number of blocks each way.
export const GX = -60, GZ = -60, BL = 60, NBX = 8, NBZ = 7;
export const VOLC = { x: -230, z: -310, r: 360, rim: 40 };
export const RIVER = [[-165, -70], [-150, 0], [-125, 90], [-108, 190], [-126, 300], [-118, 400], [-100, 520]];

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;

export class RNG {
  constructor(seed = 1) { this.s = seed >>> 0; }
  next() {
    let t = this.s += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  r(a, b) { return a + (b - a) * this.next(); }
  i(a, b) { return Math.floor(this.r(a, b + 1)); }
  pick(a) { return a[Math.floor(this.next() * a.length)]; }
  chance(p) { return this.next() < p; }
}
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

const P = new Uint8Array(512);
{
  const r = new RNG(77), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const G2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [.707, .707], [-.707, .707], [.707, -.707], [-.707, -.707]];
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, X = xi & 255, Y = yi & 255;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (h, a, b) => { const q = G2[h & 7]; return q[0] * a + q[1] * b; };
  const a = g(P[P[X] + Y], fx, fy), b = g(P[P[X + 1] + Y], fx - 1, fy);
  const c = g(P[P[X] + Y + 1], fx, fy - 1), d = g(P[P[X + 1] + Y + 1], fx - 1, fy - 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v) * 1.45;
}
export function fbm(x, y, o = 5) {
  let s = 0, a = .5;
  for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; }
  return s;
}
export function ridged(x, y, o = 5) {
  let s = 0, a = .5, w = 1;
  for (let i = 0; i < o; i++) {
    let n = 1 - Math.abs(noise2(x, y)); n *= n * w; w = clamp(n * 1.6);
    s += n * a; x = x * 2.07 + 3.1; y = y * 2.07 + 11.3; a *= .5;
  }
  return s;
}
// Distance from a point to a polyline, with the distance travelled along it and the signed side.
export function polyDist(x, z, pts) {
  let best = 1e9, along = 0, side = 1, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L));
    const ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez);
    if (d < best) { best = d; along = acc + t * L; side = dx * ez - dz * ex >= 0 ? 1 : -1; }
    acc += L;
  }
  return { d: best, s: along, side };
}
export function spline(ctrl, step = 6) {
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push([...ctrl[ctrl.length - 1]]);
  return out;
}
