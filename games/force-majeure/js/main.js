// Force Majeure - starts the game, runs the camera, input, interface and frame loop.
// Produced by Jack Orville Rose Jr.
import * as THREE from 'three';
import { HALF, TAU, clamp, lerp, damp, rnd } from './util.js';
import { makeTextures } from './textures.js';
import { Terrain, terrainMesh } from './terrain.js';
import { Water, waterMesh } from './water.js';
import { Sky } from './sky.js';
import { Particles, Flames, Precip, Bolts } from './fx.js';
import { Bodies } from './bodies.js';
import { City } from './city.js';
import { Flora } from './flora.js';
import { Fire } from './spread.js';
import { Post } from './post.js';
import { Sim } from './disasters.js';
import { Sound } from './audio.js';
import { Survive, CHALLENGES } from './modes.js';
import { DISASTERS, CATS, LEVELS, facts, aimed } from './catalog.js';
import { MAPS, MAP, VOLC, setMap, possible, natural, homes } from './maps.js';
import { Director } from './director.js';

const $ = id => document.getElementById(id), canvas = $('c'), Box = window.Box;
const touch = matchMedia('(pointer:coarse)').matches, small = touch && Math.min(screen.width, screen.height) < 900;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('fm.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const save = store.get('save', {}); save.seen ||= []; save.fav ||= []; save.done ||= {}; save.recent ||= []; const seen = new Set(save.seen), byId = new Map(DISASTERS.map(d => [d.id, d]));
const persist = () => { save.seen = [...seen]; store.set('save', save); };
const opt = Object.assign({ res: 'auto', detail: small ? 0 : 1, vol: .8, shake: 1, win: 'cozy', fps: 60 }, store.get('opt', {}), window.FM_OPT || {});
// A setting that was saved wrong goes back to its usual value. If the graphics card stopped last time, start gently.
{ const n = (k, a, b, d) => { opt[k] = Number.isFinite(+opt[k]) && opt[k] !== null ? clamp(+opt[k], a, b) : d; }; n('detail', 0, 2, 1); n('vol', 0, 1, .8); n('shake', 0, 1, 1); n('fps', 0, 240, 60); if (opt.res !== 'auto' && !(+opt.res >= 180 && +opt.res <= 4320)) opt.res = 'auto'; if (!Array.isArray(save.fav)) save.fav = []; if (!Array.isArray(save.recent)) save.recent = []; }
const fell = store.get('live', 0); if (fell) { opt.detail = 0; if (opt.res !== 'auto') opt.res = 'auto'; } store.set('live', 1);

// Line icons for the thirteen categories, drawn like signal-flag charges
const ICON = {
  tornado: 'M4 5h16M6 9h13M8 13h8M10 17h5M12 21h1', quake: 'M2 12h4l2-7 3 15 3-12 2 4h6', wave: 'M2 18c4 0 5-11 12-11 4 0 6 3 6 6-2-2-5-1-5 1 0 3 3 4 7 4M2 22h20', volcano: 'M3 21l6-11h6l6 11zM9 6l1-3M12 6V2M15 6l-1-3', storm: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 12c0-6 4-9 10-9-3 1-4 3-4 6M15 12c0 6-4 9-10 9 3-1 4-3 4-6', flood: 'M4 11l8-7 8 7M6 10v4M18 10v4M2 17c2-2 4-2 6 0s4 2 6 0 4-2 8 0M2 21c2-2 4-2 6 0s4 2 6 0 4-2 8 0', fire: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 1-6 1-10z', slide: 'M2 21L15 4l7 17zM9 21l3-5 3 2 2-4', ice: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3', sky: 'M13 2L5 14h6l-1 8 9-13h-6z', impact: 'M14 14a4 4 0 1 0 .1 0M17 13l4-10M12 12l3-8M20 16l2-5', earth: 'M2 9h6l3 11h2l3-11h6M6 4v2M12 3v5M18 4v2', chain: 'M10 14a4 4 0 0 1 0-6l3-3a4 4 0 0 1 6 6l-2 2M14 10a4 4 0 0 1 0 6l-3 3a4 4 0 0 1-6-6l2-2'
};
const icon = c => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c]}"/></svg>`, flag = c => `<div class="flag"><i>${icon(c)}</i></div>`;

const U = Object.fromEntries(Object.entries({
  uTime: 0, uNight: 0, uPower: 1, uSnow: 0, uWet: 0, uAshG: 0, uDry: 0, uFreeze: 0, uRain: 0, uFogD: .0004, uWaveA: .35, tSky: null, tBlocks: null, uCover: .4, uCType: 0, uCDk: 0, uWd: new THREE.Vector2(),
  uSunDir: new THREE.Vector3(0, 1, 0), uSunCol: new THREE.Vector3(1, 1, 1), uAmb: new THREE.Vector3(.3, .3, .3), uFogCol: new THREE.Vector3(), uWind: new THREE.Vector3(), uQuake: new THREE.Vector4(), uMark: new THREE.Vector4(), uMarkC: new THREE.Vector3(1, .12, .06), uFire: new THREE.Vector3(), uFireC: new THREE.Vector3(), uFireTint: new THREE.Vector3(1, 1, 1), uBloom: new THREE.Vector3()
}).map(([k, v]) => [k, { value: v }])); U.uTor = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }; U.skyRes = small ? 640 : 1024;

const camera = new THREE.PerspectiveCamera(46, 1, .5, 14000), scene = new THREE.Scene();
const ctx = { U, camera, scene, q: small ? { tex: 1024, rubble: 900, bodies: 520, trees: 3000, nearTrees: 260, treeDist: 90, grass: 0, cars: .5, people: 50, smoke: .8, fx: .6, parts: 3500 } : { tex: 2048, rubble: 3400, bodies: 1500, trees: 10500, nearTrees: 900, treeDist: 190, grass: 26000, cars: .72, people: 130, smoke: 1.5, fx: 1, parts: 9000 } };
Object.assign(ctx.q, window.FM_Q || {});
let R, post, sky, sim, flames, precip, tmesh, wmesh, sound, survive, dir, frame = 0, mode = 'title', speed = 1, armed = byId.get('wedge-tornado'), power = 1, challenge = null;

const G = { ctx, save, persist, ui: {}, discover(id) { if (!seen.has(id)) { seen.add(id); persist(); listDirty = true; } }, fadeRebuild() { fade.want = 1; fade.then = rebuild; } };
const fade = { v: 1, want: 0, then: null };

// ---------- loading ----------
const step = (p, t) => new Promise(r => { $('lb').style.width = p + '%'; $('lt').textContent = t; setTimeout(r, 24); });
async function boot() {
  try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); } catch { $('lt').textContent = 'This game needs WebGL 2. Turn on hardware acceleration in your browser settings, or try another browser.'; return; }
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(1); R.info.autoReset = false; ctx.renderer = R;
  await step(8, 'Painting rock, brick and grass'); ctx.tex = makeTextures(R, Math.min(ctx.q.tex, R.capabilities.maxTextureSize));
  sky = ctx.sky = new Sky(R, scene, ctx.tex, U); post = ctx.post = new Post(R, ctx.tex, U); sound = ctx.audio = new Sound(camera); sound.vol = opt.vol; G.camera = camera; setMap(window.FM_MAP || opt.map || 'island'); keep = new Set(scene.children);
  await build(26); applyDetail(); bindUI(); goTitle(); resize(); tick(0); await step(100, 'Ready'); shown(); last = performance.now(); if (fell) setTimeout(() => toast('Started on Fast, because the graphics stopped last time'), 1500); requestAnimationFrame(loop);
  window.FM = { G, ctx, cam, cur, DISASTERS, MAPS, launch, tick, setMode, rebuild, resize, arm, opt, travel, watch, slow: () => slowmo * (speed || 1), dir2: () => dir, setRes(v) { opt.res = v; resize(); }, frame: safeFrame, get sky() { return sky; }, get post() { return post; }, get sim() { return sim; }, get survive() { return survive; }, get mode() { return mode; }, get map() { return MAP; }, get moving() { return moving; } };
}
// Everything that belongs to one place. Dropping it hands all of its memory back to the graphics card.
let keep, moving = false;
async function build(p) {
  await step(p, `Shaping ${MAP.name}`); const T = ctx.terrain = new Terrain(); await step(p + (100 - p) * .3, 'Filling rivers and sea'); ctx.water = new Water(T);
  ctx.bodies = new Bodies(ctx.q.bodies, ctx); ctx.wind = (x, y, z, o) => { o.x = o.y = o.z = 0; return o; }; ctx.fx = new Particles(ctx.q.parts, ctx.tex, T, U); flames = new Flames(small ? 500 : 1500, ctx.tex, U); ctx.bolts = new Bolts(U); precip = new Precip(small ? 3500 : 13000, T, U);
  await step(p + (100 - p) * .5, `Building ${MAP.name}`); ctx.city = new City(ctx, ctx.tex, ctx.q); ctx.water.reset();
  await step(p + (100 - p) * .7, MAP.id === 'arctic' ? 'Setting the ice adrift' : 'Planting trees'); ctx.flora = new Flora(ctx, ctx.tex, ctx.city.kind, ctx.q); ctx.fire = new Fire(ctx);
  sim = new Sim(ctx); tmesh = terrainMesh(T, ctx.tex, U); wmesh = waterMesh(ctx.water, T, ctx.tex, U); scene.add(tmesh, wmesh, ctx.city.group, ctx.flora.group, ctx.fx.mesh, flames.mesh, ctx.bolts.mesh, precip.mesh); survive = new Survive(G); dir = new Director(ctx);
  await step(p + (100 - p) * .88, 'Warming up the graphics card'); sky.hour = MAP.hour; for (const [k, v] of [['uSnow', MAP.snow], ['uFreeze', MAP.freeze], ['uDry', MAP.dry], ['uWet', 0], ['uAshG', 0]]) U[k].value = v || 0; sky.w = sky.base(); sky.airH = -99; sky.paints = 0; post.fresh = 3; T.update(); Object.assign(cam, { x: 170, y: 20, z: 130, d: 520, yaw: .95, pitch: .19 }); snapCam(); titleT = 2; if (!possible(armed)) armed = DISASTERS.find(d => natural(d) && aimed(d)) || armed;
}
function dropWorld() {
  sim.reset(); ctx.shake = ctx.wind = null; const tex = new Set([ctx.terrain.tHeight, ctx.terrain.tState, ctx.terrain.tState2, ctx.terrain.tRegion, ctx.terrain.tRoad, ctx.water.tex, U.tBlocks.value]), shared = new Set(Object.values(ctx.tex));
  for (const o of [...scene.children]) { if (keep.has(o)) continue; scene.remove(o); o.traverse(m => { m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); if (m.shadow) m.shadow.dispose?.(); for (const q of [].concat(m.material || [], m.customDepthMaterial || [])) { if (q.map && !shared.has(q.map)) q.map.dispose(); q.dispose(); } }); }
  tex.forEach(t => t?.dispose()); U.tBlocks.value = null; for (const k of ['terrain', 'water', 'bodies', 'fx', 'bolts', 'city', 'flora', 'fire', 'sim', 'flowPool']) ctx[k] = null; sim = survive = tmesh = wmesh = flames = precip = dir = null; R.renderLists.dispose();
}
let hideT; function shown() { const l = $('load'); l.style.opacity = 0; clearTimeout(hideT); hideT = setTimeout(() => { l.hidden = true; }, 700); }
// Move to another place, then carry on with `then`
async function travel(id, then) {
  if (moving) return; if (id === MAP.id) { then?.(); return; } moving = true; clearTimeout(hideT); closeAll(); const l = $('load'), m = MAPS.find(q => q.id === id); $('ln').textContent = m.name; $('lk').textContent = m.kind; l.hidden = false; l.style.opacity = 1; document.exitPointerLock?.();
  try { await step(2, `On the way to ${m.name}`); await new Promise(r => setTimeout(r, 700)); dropWorld(); setMap(id); opt.map = id; store.set('opt', opt); await build(12); if (resW) { force = true; resize(); } listDirty = true; moving = false; then ? then() : goTitle(); tick(0); await step(100, 'Ready'); shown(); last = performance.now(); } catch (e) { console.error(e); moving = false; lost('That place did not load. Reload to carry on.'); }
}

// ---------- resolution and detail ----------
// The inner picture moves between fixed steps, and only when it has to: every change makes the card set aside new memory.
const STEPS = [.5, .6, .72, .85, 1, 1.25, 1.5]; let si = small ? 2 : 4, ceil = 6, resW = 0, resH = 0, ema = 16, hold = 3000, good = 0;
function resize() {
  const as = Box.w / Box.h, dpr = Math.min(devicePixelRatio || 1, 3), mx = Math.min(R.capabilities.maxTextureSize, 7680); let h = opt.res === 'auto' ? clamp((Box.mode === 'cozy' && !Box.coarse ? Math.min(Box.h, Math.max(360, Math.round(screen.height / 3))) : Box.h) * dpr * STEPS[si], 300, 2160) : +opt.res, w = h * as; if (as < 1 && opt.res !== 'auto') { w = +opt.res; h = w / as; } if (w > mx) { w = mx; h = w / as; } if (h > mx) { h = mx; w = h * as; } w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
  const cw = Math.max(Math.round(Box.w * dpr), w), ch = Math.max(Math.round(Box.h * dpr), h); if (canvas.width !== cw || canvas.height !== ch) R.setSize(cw, ch, false);
  if (w !== resW || h !== resH || post.sm === undefined || force) { resW = w; resH = h; force = false; post.size(w, h, +opt.detail === 0 ? 0 : h > 1500 ? 2 : 4); } camera.aspect = as; camera.updateProjectionMatrix(); $('res').textContent = `${w} \u00d7 ${h}${h >= 2160 || w >= 3840 ? '  4K' : ''}`;
}
let force = false;
function applyDetail() { const d = +opt.detail; sky.setShadow([1024, 2048, 4096][d]); Object.assign(post.opt, { ao: d > 0, ssr: d > 0, rays: d > 0, volScale: [.34, .5, .6][d], steps: [22, 36, 52][d] }); post.mFin.uniforms.uCrisp.value = [.35, .5, .6][d]; ctx.q.treeDist = [70, 190, 320][d]; ctx.near = [130, 230, 420][d]; if (resW) { force = true; resize(); } ctx.flora.dirty = true; }
function autoScale(ms, want) { // ms is how long the frame took, want is how long it may take
  if (opt.res !== 'auto' || document.hidden || photo.busy) return; ema = lerp(ema, Math.min(ms, 120), .06); hold -= ms; if (hold > 0) return;
  if (ema > want * 1.55 && si > 0) { si--; ceil = Math.max(si, 1); hold = 2500; ema = want; good = 0; resize(); } else if (ema > 60 && si === 0 && opt.detail > 0) { opt.detail--; $('sDet').value = opt.detail; hold = 5000; ema = want; applyDetail(); } else if (ema < want * 1.12 && si < Math.min(ceil, small ? 4 : 5)) { good += ms; if (good > 6000) { good = 0; si++; hold = 4000; resize(); } } else good = 0;
}

// ---------- camera ----------
const cam = { x: 150, y: 10, z: 120, d: 420, yaw: .9, pitch: .42 }, cur = { ...cam }; let follow = true, idle = 0, camMode = 0; // 0 follow, 1 cut between views, 2 stay put
const snapCam = () => Object.assign(cur, cam);
function moveCam(dt) {
  const T = ctx.terrain; idle += dt; const f = sim.focus; if (mode === 'title') { cam.yaw += dt * .022; if (f) { cam.x = damp(cam.x, lerp(170, f.x, .3), .4, dt); cam.z = damp(cam.z, lerp(130, f.z, .3), .4, dt); } }
  else if (follow && f && idle > 1.4) { cam.x = damp(cam.x, f.x, 1.1, dt); cam.z = damp(cam.z, f.z, 1.1, dt); cam.d = damp(cam.d, clamp(f.d, 90, 620), .7, dt); cam.yaw += dt * .035; if (f.yaw !== undefined && !f.used) { let d = f.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * (1 - Math.exp(-dt * .5)); } cam.lift = damp(cam.lift || 0, clamp(f.y - Math.max(0, T.height(clamp(f.x, -HALF, HALF), clamp(f.z, -HALF, HALF))), 0, 130), 1, dt); } else cam.lift = damp(cam.lift || 0, 0, .8, dt);
  cam.x = clamp(cam.x, -680, 680); cam.z = clamp(cam.z, -700, 700); cam.d = clamp(cam.d, 16, 1500); cam.pitch = clamp(cam.pitch, .02, 1.5); cam.y = Math.max(0, T.height(cam.x, cam.z)) + 4 + (cam.lift || 0); const k = 1 - Math.exp(-dt * 7.5); for (const q of ['x', 'y', 'z', 'yaw', 'pitch']) cur[q] += (cam[q] - cur[q]) * k; cur.d *= Math.pow(cam.d / cur.d, k);
  const c = Math.cos(cur.pitch), p = camera.position.set(cur.x + Math.cos(cur.yaw) * c * cur.d, cur.y + Math.sin(cur.pitch) * cur.d, cur.z + Math.sin(cur.yaw) * c * cur.d); const g = Math.max(Math.abs(p.x) < HALF && Math.abs(p.z) < HALF ? T.height(p.x, p.z) : -40, ctx.water.surface(p.x, p.z), 0) + 3.2; if (p.y < g) p.y = g; camera.lookAt(cur.x, cur.y, cur.z);
}
function shakeCam(dt) { const t = U.uTime.value, s = Math.min(1.3, sim.trauma) ** 1.6 * opt.shake; if (s < .001) return; const n = (a, b) => Math.sin(t * a) * .6 + Math.sin(t * b + 1.3) * .4; camera.position.x += n(41, 67) * s * 1.1; camera.position.y += n(53, 79) * s * 1.3; camera.position.z += n(47, 71) * s * 1.1; camera.rotation.z += n(37, 61) * s * .016; camera.rotation.x += n(43, 59) * s * .012; }

// ---------- pointing at the ground ----------
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
function pick(x, y) { v2.set((x - Box.x) / Box.w * 2 - 1, 1 - (y - Box.y) / Box.h * 2); ray.setFromCamera(v2, camera); const o = ray.ray.origin, d = ray.ray.direction, T = ctx.terrain; let t = 0, pt = 0; for (let i = 0; i < 700; i++) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; const ins = Math.abs(px) < HALF && Math.abs(pz) < HALF, h = Math.max(0, ins ? T.height(px, pz) : 0); if (py < h) { let a = pt, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2, mx = o.x + d.x * m, mz = o.z + d.z * m, mh = Math.max(0, Math.abs(mx) < HALF && Math.abs(mz) < HALF ? T.height(mx, mz) : 0); if (o.y + d.y * m < mh) b = m; else a = m; } return [clamp(o.x + d.x * b, -740, 740), clamp(o.z + d.z * b, -740, 740)]; } pt = t; t += Math.max(1.2, (py - h) * .35); if (t > 4200) break; } return null; }

// ---------- setting things off ----------
let steering = false, uses = 0, chalT = 0;
function launch(d, x, z, m) { if (challenge) { if (uses <= 0) { toast('No launches left'); return; } uses--; } sound.start(); sim.launch(d, x, z, m); G.discover(d.id); idle = 1.2; save.recent = [d.id, ...save.recent.filter(i => i !== d.id)].slice(0, 12); persist(); drawQuick(); }
function fireAt(x, z) { if (steering && sim.tor.some(Boolean)) { sim.steer = [x, z]; return; } launch(armed, x, z, LEVELS[power][1]); ping = 1; }
let ping = 0; const DEF = { fire: [-60, -250], slide: [230, -190], get volcano() { return [VOLC.x, VOLC.z]; }, wave: [200, 400], flood: [-150, -40], tornado: [70, 40], default: [185, 120] };
function goNow() { const s = DEF[armed.cat] || DEF.default; let [x, z] = s; if (aimed(armed)) { x = clamp(cur.x + rnd(-40, 40), -300, 420); z = clamp(cur.z + rnd(-40, 40), -300, 380); if (['slide', 'fire'].includes(armed.cat)) [x, z] = s; if (armed.cat === 'tornado') { x -= 110; z -= 60; } } launch(armed, x, z, LEVELS[power][1]); }
function rebuild() { sim.reset(); ctx.terrain.reset(); ctx.bodies.clear(); ctx.city.reset(); ctx.water.reset(); ctx.flora.reset(); ctx.fire.reset(); ctx.fx.clear(); steering = false; sim.steer = null; if (challenge) { uses = challenge.uses; chalT = 0; } survive.places.forEach(p => p.dead = false); }

// ---------- input ----------
const keys = new Set(), ptr = new Map(); let pin = 0, moved = 0, look = [0, 0], stick = null, sx = 0, sy = 0, jump = false, runT = false;
const panBy = (dx, dy) => { const k = cur.d * .00125, c = Math.cos(cur.yaw), s = Math.sin(cur.yaw); cam.x += (-dx * s - dy * c) * k; cam.z += (dx * c - dy * s) * k; idle = -2; };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  sound.start(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = ptr.size > 1 ? 99 : 0;
  if (mode === 'survive') { if (e.pointerType === 'mouse') { if (document.pointerLockElement !== canvas) { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } } else if (e.clientX - Box.x < Box.w * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; } }
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (mode === 'survive') { if (stick && stick.id === e.pointerId) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.max(48, Math.hypot(dx, dy)); sx = dx / l; sy = dy / l; } else if (document.pointerLockElement === canvas) { look[0] += e.movementX * .0024; look[1] += e.movementY * .0020; } else if (p) { look[0] += (e.clientX - p.x) * .006; look[1] += (e.clientY - p.y) * .0045; } if (p) { p.x = e.clientX; p.y = e.clientY; } return; }
  hover = [e.clientX, e.clientY, e.pointerType]; if (!p || mode === 'title' || mode === 'watch') return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (ptr.size === 1) { moved += Math.hypot(dx, dy); if (moved > 5) { if (p.b === 2 || p.b === 1 || e.shiftKey) panBy(dx, dy); else { if (camMode === 1 && mode === 'sand') setCam(0, true); cam.yaw += dx * .0052; cam.pitch += dy * .0042; idle = -2; } } }
  else if (ptr.size === 2) { const o = [...ptr.values()], m0 = [(o[0].x + o[1].x) / 2, (o[0].y + o[1].y) / 2]; p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); cam.d *= pin / Math.max(20, d); pin = d; panBy((a.x + b.x) / 2 - m0[0], (a.y + b.y) / 2 - m0[1]); return; } p.x = e.clientX; p.y = e.clientY;
});
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (stick && stick.id === e.pointerId) { stick = null; sx = sy = 0; } if (e.type === 'pointerup' && p && moved <= 5 && p.b === 0 && (mode === 'sand' || mode === 'chal')) { const h = pick(e.clientX, e.clientY); if (h) fireAt(h[0], h[1]); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); let hover = null; canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode !== 'title' && mode !== 'survive' && mode !== 'watch') { cam.d *= Math.exp(clamp(e.deltaY, -120, 120) * .0016); idle = -2; } }, { passive: false });
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!closeAll() && mode !== 'title') { if (mode === 'survive' && document.pointerLockElement) return; goTitle(); } return; } if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); keys.add(k); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && e.target === canvas) e.preventDefault(); if (e.repeat) return;
  if (mode === 'survive') { if (k === 'e') survive.use(); return; } if (mode === 'title') return; if (mode === 'watch' && !document.querySelector('.modal:not([hidden])')) { wake(); ({ n: () => $('wCut').click(), v: () => $('wHold').click(), arrowright: () => $('wNext').click(), enter: () => $('wNext').click(), ' ': () => $('wPause').click(), p: () => $('wPause').click(), f: () => $('wSize').click(), k: () => photo(), g: () => openGuide(), u: () => $('wTake').click() })[k]?.(); return; } if (document.querySelector('.modal:not([hidden])')) return;
  ({ g: () => openGuide(), x: () => surprise(), h: () => clean(!document.body.classList.contains('clean')), f: () => setWin(Box.mode === 'full' ? 'cozy' : 'full'), c: () => $('tCam').click(), k: () => photo(), t: () => $('tHour').click(), p: () => $('tSpeed').click(), r: () => $('tReset').click(), enter: () => goNow(), 1: () => setPower(0), 2: () => setPower(1), 3: () => setPower(2), 4: () => setPower(3) })[k]?.();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); }); addEventListener('resize', () => { if (R && post) resize(); });
let padX = false, padA = false;
function readInput(dt) {
  const K = (...a) => a.some(k => keys.has(k)) ? 1 : 0; let x = K('d', 'arrowright') - K('a', 'arrowleft') + sx, y = K('s', 'arrowdown') - K('w', 'arrowup') + sy, run = !!K('shift') || runT, j = !!K(' ') || jump, lx = look[0], ly = look[1]; look = [0, 0]; jump = false;
  let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { /* not allowed in this frame */ } if (p) { const dz = v => Math.abs(v) > .16 ? v : 0; x += dz(p.axes[0]); y += dz(p.axes[1]); lx += dz(p.axes[2]) * dt * 2.7; ly += dz(p.axes[3]) * dt * 1.9; run ||= p.buttons[7]?.pressed || p.buttons[10]?.pressed; j ||= p.buttons[0]?.pressed; if (p.buttons[2]?.pressed && !padX && mode === 'survive') survive.use(); padX = !!p.buttons[2]?.pressed; }
  return { x, y, run, jump: j, lx, ly };
}

// ---------- interface ----------
let toastT; const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }; G.ui.toast = toast;
let listDirty = true, cat = 'all', lastFocus = null;
function arm(d) { armed = d; $('dfl').innerHTML = `<i>${icon(d.cat)}</i>`; $('dn').textContent = d.name; const a = aimed(d); $('df').textContent = facts(d, LEVELS[power][1]).join('. ') + (a ? '. Click the ground to place it.' : '. Covers everything in sight.'); if (!$('guide').hidden) document.querySelectorAll('.d').forEach(e => e.setAttribute('aria-current', e.dataset.id === d.id)); }
function setPower(i) { if (challenge?.max !== undefined && i > challenge.max) { toast('Standard power only in this challenge'); i = challenge.max; } power = i;[...$('pow').children].forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); arm(armed); }
const allowed = d => possible(d) && (!challenge || !challenge.cats || challenge.cats.includes(d.cat));
function drawQuick() { const ids = [...new Set([...save.fav, ...save.recent, ...MAP.title, 'wedge-tornado', 'major-tsunami', 'plinian-eruption', 'major-quake', 'asteroid', 'category-5-hurricane', 'firestorm'])].filter(i => byId.has(i) && allowed(byId.get(i))).slice(0, 6); $('quick').innerHTML = ids.map(i => `<button data-id="${i}" title="${byId.get(i).name}" aria-label="${byId.get(i).name}">${flag(byId.get(i).cat)}</button>`).join(''); }
const STAR = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg>';
function drawList() {
  const q = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean), rows = DISASTERS.filter(d => (challenge ? allowed(d) : true) && (cat === 'all' || cat === 'fav' && save.fav.includes(d.id) || cat === 'here' && natural(d) || cat === 'new' && !seen.has(d.id) || d.cat === cat) && (!q.length || q.every(w => (d.name + ' ' + d.cat + ' ' + CATS.find(c => c.id === d.cat).name + ' ' + d.n).toLowerCase().includes(w))));
  $('gs').textContent = `${seen.size} of 500 unleashed so far${rows.length < 500 ? `. Showing ${rows.length}.` : '.'}`; $('list').innerHTML = rows.length ? rows.map(d => `<div class="d" data-id="${d.id}" aria-current="${d === armed}">${flag(d.cat)}<button class="main"><b>${d.name}</b><small class="num">No. ${d.n}${seen.has(d.id) ? ' <span class="seen">Unleashed</span>' : ''}. ${facts(d, LEVELS[power][1]).join('. ')}${possible(d) ? '' : `. <span class="go">Travel to ${homes(d)[0].name}</span>`}</small></button><button class="fav" aria-pressed="${save.fav.includes(d.id)}" aria-label="Favorite ${d.name}">${STAR}</button></div>`).join('') : '<p id="none">Nothing matches that. Try a simpler word, such as fire, wave or ice.</p>'; listDirty = false;
}
function openGuide() { closeAll(); lastFocus = document.activeElement; $('guide').hidden = false; const cs = [['all', 'All'], ['here', `Common in ${MAP.name}`], ['fav', 'Favorites'], ['new', 'Not yet unleashed'], ...CATS.filter(c => !challenge?.cats || challenge.cats.includes(c.id)).map(c => [c.id, c.name])]; if (!cs.some(c => c[0] === cat)) cat = 'all'; $('cats').innerHTML = cs.map(([i, n]) => `<button data-c="${i}" aria-pressed="${cat === i}">${n}</button>`).join(''); drawList(); if (!touch) $('q').focus(); }
function closeAll() { let any = false; for (const e of [$('guide'), ...document.querySelectorAll('.modal')]) if (!e.hidden && e.id !== 'res2') { e.hidden = true; any = true; } if (any) (lastFocus && document.contains(lastFocus) ? lastFocus : canvas).focus({ preventScroll: true }); return any; }
function modal(id) { closeAll(); lastFocus = document.activeElement; $(id).hidden = false; $(id).querySelector('button')?.focus(); }
function surprise() { const near = DISASTERS.filter(d => allowed(d) && natural(d)), pool = near.length ? near : DISASTERS.filter(allowed), fresh = pool.filter(d => !seen.has(d.id)); arm((fresh.length ? fresh : pool)[Math.floor(rnd((fresh.length ? fresh : pool).length))]); goNow(); }
function clean(v) { document.body.classList.toggle('clean', v); $('show').hidden = !v; }
function setCam(m, say) { camMode = m; follow = m === 0; $('tCam').setAttribute('aria-pressed', m < 2); if (m === 1) dir.cut(); if (say) toast(['Camera follows the action', 'Camera cuts between views', 'Camera stays put'][m]); }
function setSpeed(v) { speed = v; $('tSpeed').textContent = v === 0 ? 'Paused' : v === .25 ? 'Slow' : v + '\u00d7'; }
function setMode(m) { mode = m; $('title').hidden = m !== 'title'; $('share').hidden = m !== 'title'; $('hud').hidden = !(m === 'sand' || m === 'chal'); $('wat').hidden = m !== 'watch'; if (m !== 'sand') setCam(0); $('sv2').hidden = m !== 'survive'; $('goal').hidden = m !== 'chal'; clean(false); keys.clear(); if (m !== 'survive') { survive.stop(); document.exitPointerLock?.(); } if (m !== 'chal') challenge = null; if (m !== 'watch') W = null; }
function goTitle() { setMode('title'); setSpeed(1); $('mPlace').querySelector('b').textContent = MAP.name; $('best').textContent = `${seen.size} of 500 unleashed${save.best ? `. Best survival score ${save.best.toLocaleString('en-US')}` : ''}`; }
function play(m, c) { sound.start(); $('res2').hidden = true; closeAll(); challenge = c || null; rebuild(); setMode(m); if (m === 'sand' || m === 'chal') { Object.assign(cam, { x: 190, z: 150, d: 430, yaw: cam.yaw, pitch: .36 }); if (!allowed(armed)) armed = DISASTERS.find(allowed); if (c) { challenge = c; uses = c.uses; chalT = 0; $('gn').textContent = c.name; } setPower(c?.max !== undefined ? Math.min(power, c.max) : power); drawQuick(); } if (m === 'survive') { sky.hour = MAP.hour > 16 ? 17 : MAP.hour; survive.start(); $('stick').hidden = $('bRun').hidden = $('bJump').hidden = !touch; } canvas.focus({ preventScroll: true }); }
G.ui.survive = () => { }; G.ui.warn = (e, advice, r) => { const w = $('warn'); w.hidden = !e; if (e) { w.children[0].textContent = `Warning: ${e.name}`; w.children[1].textContent = advice; } };
G.ui.result = (t, p) => { document.exitPointerLock?.(); $('rt').textContent = t; $('rp').textContent = p; $('res2').hidden = false; $('rAgain').focus(); };
// ---------- just watch ----------
let W = null, wakeT = 0; const DULL = /^(micro|light tremor|pea hail|diamond dust|black ice|killing frost|slow soil|frost heave|fair-weather|king tide|harbor seiche|lake seiche|leaf devil|dust devil$|steam devil|snow devil|solar flare|minor geo|ground fire|peat fire|slow subsidence|dense fog|drought|upward|single light|coal seam|micrometeor|rootless|pumice raft|lava dome growth)/i;
const tell = (a, b) => { $('wN').textContent = a; $('wP').textContent = b; };
function wake() { wakeT = 3.2; $('wat').classList.remove('idle'); }
function watch(d) { if (d && !possible(d)) { travel(homes(d)[0].id, () => watch(d)); return; } sound.start(); closeAll(); setSpeed(1); rebuild(); setMode('watch'); W = { acts: 0, used: W?.used || [], cats: W?.cats || [], been: [...(W?.been || []), MAP.id].slice(-4), stay: store.get('stay', false) }; $('wStay').setAttribute('aria-pressed', W.stay); $('wHold').setAttribute('aria-pressed', false); $('wPause').setAttribute('aria-pressed', false); act(d); wake(); canvas.focus({ preventScroll: true }); }
function act(d) {
  if (!d) { let P = DISASTERS.filter(q => natural(q) && !DULL.test(q.name) && !W.used.includes(q.id)); if (P.length < 4) { W.used = W.used.slice(-6); P = DISASTERS.filter(q => natural(q) && !W.used.includes(q.id)); } const F = P.filter(q => !W.cats.includes(q.cat)); d = (F.length ? F : P)[Math.floor(rnd((F.length ? F : P).length))]; }
  W.used.push(d.id); W.cats = [...W.cats, d.cat].slice(-2); W.d = d; W.st = 'open'; W.t = 0; const q = DEF[d.cat] || DEF.default; W.x = clamp(q[0] + rnd(-90, 90), -420, 470); W.z = clamp(q[1] + rnd(-70, 70), -560, 330); if (d.cat === 'volcano' || d.cat === 'slide') { W.x = q[0] + rnd(-25, 25); W.z = q[1] + rnd(-25, 25); } if (d.cat === 'fire' && /city|town|night|firestorm$/i.test(d.name)) { W.x = 180 + rnd(-90, 90); W.z = 120 + rnd(-80, 80); }
  const dark = /aurora|geomagnetic|solar|coronal|supernova|gamma/i.test(d.name), H = [8.2, 10.5, 13.5, 15.8, 17.1, 17.9, 20.5]; sky.hour = dark ? 22.5 : /night/i.test(d.name) ? 21 : H[Math.floor(rnd(H.length))]; dir.cat = null; dir.hold = false; dir.last = []; dir.poi = { x: W.x * .5 + 90, y: 16, z: W.z * .5 + 60, d: 330 }; dir.poiT = 30; dir.cut(Math.random() < .5 ? 'far' : 'heli'); tell(d.name, facts(d, 1).slice(0, 2).join('. ')); G.discover(d.id); W.n = -1;
}
function watchStep(dt) {
  if (!W) return; W.t += dt; if ((wakeT -= 1 / 60) < 0) $('wat').classList.add('idle'); const d = W.d;
  if (W.st === 'open') { if (W.t > 5) { sim.launch(d, W.x, W.z, Math.random() < .25 ? 1.35 : 1); W.st = 'run'; W.t = 0; W.max = clamp(Math.max(...d.steps.map(s => (s.p.t || 26) + (s.at || 0))) + 8, 24, 80); dir.cat = d.cat; dir.last = []; dir.cut(); } return; }
  if (!dir.shot) dir.cut(); if (dir.cutN !== W.n) { W.n = dir.cutN; if (W.st === 'run') tell(d.name, `${dir.shot.name}, ${MAP.name}`); }
  if (W.st === 'run' && (W.t > W.max || W.t > 14 && !sim.busy && !(sim.flows || []).some(f => f.moving > 3) && ctx.fire.count < 6)) { W.st = 'after'; W.t = 0; dir.cat = null; dir.cut('heli'); W.n = dir.cutN; const C = ctx.city, v = C.lostVal + ctx.flora.lost * .002 + C.carLost * .035; tell(d.name, v < .1 ? `${MAP.name} came through without a scratch` : `${money(v)} in damage. ${C.down} of ${C.total} buildings destroyed`); }
  if (W.st === 'after' && W.t > 9 && !fade.want) nextAct();
}
function nextAct(d) { // everything is put back together, or the show moves on
  if (!W || fade.want || moving) return; W.acts++; const go = !d && !W.stay && W.acts % 2 === 0; fade.want = 1; fade.then = () => { if (go) { const L = MAPS.filter(m => !W.been.includes(m.id)), P = L.length ? L : MAPS.filter(m => m !== MAP), m = P[Math.floor(rnd(P.length))]; W.been = [...W.been, m.id].slice(-4); const keepW = W; setTimeout(() => travel(m.id, () => { setMode('watch'); W = keepW; act(); wake(); })); } else { rebuild(); act(d); } };
}
async function photo() { // renders one frame at true 3840 x 2160 (or taller on a portrait screen)
  if (photo.busy) return; photo.busy = true; const o = opt.res; try { opt.res = '2160'; resize(); post.mFin.uniforms.uFade.value = 0; const st = sim.trauma; tick(0); sim.trauma = st; const blob = await new Promise(r => { R.setRenderTarget(null); canvas.toBlob(r, 'image/png'); }); const name = `force-majeure-${armed.id}.png`; let dl = null; try { dl = await Promise.race([window.claude?.use?.('downloads') ?? null, new Promise(r => setTimeout(() => r(null), 4000))]); } catch { /* not available */ } if (dl) { await dl.save({ filename: name, data: blob }); toast('4K photo saved'); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast(`4K photo taken: ${resW} \u00d7 ${resH}`); } } catch { toast('The photo was not saved'); } opt.res = o; resize(); photo.busy = false;
}
function setWin(m) { opt.win = m; store.set('opt', opt); $('sWin').value = m; Box.set(m); hold = 2500; }
document.documentElement.addEventListener('click', e => { if (e.target === document.documentElement && document.documentElement.classList.contains('boxed')) setWin('full'); });
function drawPlaces() { $('pl').innerHTML = MAPS.map(m => `<button data-id="${m.id}" aria-current="${m === MAP}"><img src="./art/${m.id}.jpg" alt="" width="320" height="180" loading="lazy"><b>${m.name}</b><i>${m.kind}</i><span>${m.real}</span></button>`).join(''); }
function places() { drawPlaces(); modal('place'); $('pl').querySelector('[aria-current=true]')?.focus(); }
function bindUI() {
  $('mWatch').onclick = () => watch(); $('mPlace').onclick = $('tPlace').onclick = places; $('pl').onclick = e => { const b = e.target.closest('button'); if (!b) return; const m = mode; closeAll(); if (b.dataset.id !== MAP.id) travel(b.dataset.id, m === 'sand' || m === 'chal' ? () => play('sand') : undefined); };
  $('wNext').onclick = () => nextAct(); $('wCut').onclick = () => { dir.hold = false; $('wHold').setAttribute('aria-pressed', false); dir.cut(); }; $('wHold').onclick = () => { dir.hold = !dir.hold; $('wHold').setAttribute('aria-pressed', dir.hold); }; $('wStay').onclick = () => { W.stay = !W.stay; store.set('stay', W.stay); $('wStay').setAttribute('aria-pressed', W.stay); }; $('wPause').onclick = () => { setSpeed(speed ? 0 : 1); $('wPause').setAttribute('aria-pressed', !speed); }; $('wTake').onclick = () => { const d = W.d; setSpeed(1); setMode('sand'); arm(d); setPower(power); drawQuick(); idle = 3; toast('You have the controls'); }; $('wSize').onclick = () => $('tSize').click(); $('wSize').hidden = Box.coarse; $('wMenu').onclick = goTitle;
  for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, () => { if (mode === 'watch') wake(); }, { passive: true });
  $('tSize').onclick = () => setWin(Box.mode === 'full' ? 'cozy' : 'full'); $('tSize').hidden = Box.coarse; $('sWin').value = Box.mode; $('sWin').hidden = document.querySelector('label[for=sWin]').hidden = Box.coarse; $('sWin').onchange = e => setWin(e.target.value); $('sFps').value = opt.fps; $('sFps').onchange = e => { opt.fps = +e.target.value; store.set('opt', opt); };
  $('sFull').onclick = () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); p?.catch?.(() => toast('Full screen is not allowed here')); };
  $('pow').innerHTML = LEVELS.map(([n], i) => `<button role="radio" aria-checked="${i === 1}">${n}</button>`).join('');[...$('pow').children].forEach((b, i) => { b.onclick = () => setPower(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setPower((i + d + 4) % 4); $('pow').children[power].focus(); } }; });
  $('mSand').onclick = () => play('sand'); $('mSurv').onclick = () => play('survive'); $('mChal').onclick = () => { $('cl').innerHTML = CHALLENGES.map(c => `<button data-id="${c.id}"><b>${c.name}</b><span>${c.text} ${c.uses} launch${c.uses > 1 ? 'es' : ''}.</span><em>${save.done[c.id] ? 'Done' : ''}</em></button>`).join(''); modal('chal'); }; $('cl').onclick = e => { const b = e.target.closest('button'), c = b && CHALLENGES.find(c => c.id === b.dataset.id); if (c) travel(c.map || 'island', () => play('chal', c)); };
  $('mGuide').onclick = openGuide; $('mSet').onclick = $('tSet').onclick = () => { $('sHour').value = sky.hour; modal('settings'); }; $('mHelp').onclick = () => modal('help'); document.querySelectorAll('[data-x]').forEach(b => b.onclick = closeAll); document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && m.id !== 'res2') closeAll(); })); $('gx').onclick = closeAll;
  $('go').onclick = goNow; $('all').onclick = openGuide; $('rand').onclick = surprise; $('quick').onclick = e => { const b = e.target.closest('button'); if (b) arm(byId.get(b.dataset.id)); };
  $('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c;[...$('cats').children].forEach(x => x.setAttribute('aria-pressed', x === b)); drawList(); $('list').scrollTop = 0; }; $('q').oninput = () => { drawList(); $('list').scrollTop = 0; };
  $('list').onclick = e => { const r = e.target.closest('.d'); if (!r) return; const id = r.dataset.id, D = byId.get(id), f = e.target.closest('.fav'); if (f) { const on = save.fav.includes(id); save.fav = on ? save.fav.filter(i => i !== id) : [id, ...save.fav]; f.setAttribute('aria-pressed', !on); persist(); drawQuick(); return; } if (mode === 'watch') { closeAll(); if (possible(D)) nextAct(D); else watch(D); return; } if (!possible(D)) { travel(homes(D)[0].id, () => { play('sand'); arm(D); }); return; } arm(D); if (mode === 'title') play('sand'); else closeAll(); };
  $('tHour').onclick = () => { const h = [6.4, 12, 17.6, 18.9, 23]; sky.hour = h[(h.findIndex(v => v > sky.hour + .05) + h.length) % h.length] ?? h[0]; }; $('tSpeed').onclick = () => setSpeed({ 1: 2, 2: .25, .25: 0, 0: 1 }[speed]); $('tCam').onclick = () => setCam((camMode + 1) % 3, true); $('tPhoto').onclick = photo; $('tReset').onclick = () => { fade.want = 1; fade.then = rebuild; }; $('tHide').onclick = () => clean(true); $('show').onclick = () => clean(false); $('tMenu').onclick = $('quit').onclick = goTitle;
  $('steer').onclick = () => { steering = !steering; if (!steering) sim.steer = null; $('steer').setAttribute('aria-pressed', steering); $('steer').textContent = steering ? 'Steering: click where it should go' : 'Steer the tornado'; };
  $('sRes').value = opt.res; $('sDet').value = opt.detail; $('sVol').value = opt.vol; $('sShake').value = opt.shake; const so = () => store.set('opt', opt); $('sRes').onchange = e => { opt.res = e.target.value; si = 4; ceil = 6; hold = 2500; resize(); so(); }; $('sDet').onchange = e => { opt.detail = +e.target.value; applyDetail(); so(); }; $('sVol').oninput = e => { opt.vol = +e.target.value; sound.setVol(opt.vol); so(); }; $('sShake').oninput = e => { opt.shake = +e.target.value; so(); }; $('sHour').oninput = e => { sky.hour = +e.target.value; };
  $('rAgain').onclick = () => play(mode, challenge); $('rMenu').onclick = () => { $('res2').hidden = true; goTitle(); }; $('use').onclick = () => survive.use(); $('bJump').onpointerdown = () => { jump = true; }; $('bRun').onclick = () => { runT = !runT; $('bRun').setAttribute('aria-pressed', runT); };
  if (touch) { $('stick').hidden = false; } setPower(1); drawQuick();
}
const sx2 = $('seis').getContext('2d'); let seisX = 0, seisY = 46, hudT = 0;
function drawSeis(dt) { const c = sx2, w = 464, h = 92, n = Math.max(1, Math.round(dt * 90)); for (let i = 0; i < n; i++) { const a = clamp(Math.max(sim.trace, ctx.city.quake * 1.1, sim.trauma * .5)), y = h / 2 + (Math.random() - .5) * (1.5 + a * h * .92); c.fillStyle = '#f3efe2'; c.fillRect(seisX, 0, 9, h); if (Math.floor(seisX) % 58 === 0) { c.fillStyle = '#e6b9ad'; c.fillRect(seisX, 0, 1, h); } c.strokeStyle = '#15191c'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(seisX - 1, seisY); c.lineTo(seisX, y); c.stroke(); seisY = y; seisX++; if (seisX >= w) seisX = 0; } c.fillStyle = '#d62a1e'; c.fillRect(seisX + 1, 0, 2, h); }
const money = v => v >= 999.5 ? `$${(v / 1000).toFixed(2)} billion` : v >= 1 ? `$${v.toFixed(v < 10 ? 1 : 0)} million` : '$0';
function hud(dt) {
  hudT -= dt; if (mode === 'sand' || mode === 'chal') { drawSeis(dt); if (hudT > 0) return; hudT = .15; const C = ctx.city; $('sv').textContent = money(C.lostVal + ctx.flora.lost * .002 + C.carLost * .035); $('sb').textContent = `${C.down} of ${C.total}`; $('st').textContent = ctx.flora.lost.toLocaleString('en-US'); $('sc').textContent = Math.floor(C.carLost); $('sp').textContent = Math.round(U.uPower.value * 100) + '%'; const h = Math.floor(sky.hour); $('tHour').textContent = `${(h + 11) % 12 + 1}:${String(Math.floor(sky.hour % 1 * 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; const tr = sim.tor.some(Boolean); if ($('steer').hidden === tr) { $('steer').hidden = !tr; if (!tr) { steering = false; sim.steer = null; $('steer').setAttribute('aria-pressed', false); $('steer').textContent = 'Steer the tornado'; } }
    if (challenge && $('res2').hidden) { const [a, b] = challenge.goal(G); $('gb').style.width = clamp(a / b) * 100 + '%'; $('gt').textContent = `${Math.min(a, b).toLocaleString('en-US')} of ${b.toLocaleString('en-US')}. ${uses} launch${uses === 1 ? '' : 'es'} left.`; if (a >= b) { save.done[challenge.id] = true; persist(); G.ui.result('Challenge complete', `${challenge.name}. ${challenge.text}`); } else if (uses <= 0 && !sim.busy && !(sim.flows || []).length && ctx.fire.count < 3) { chalT += .15; if (chalT > 6) G.ui.result('Not quite', `You reached ${a.toLocaleString('en-US')} of ${b.toLocaleString('en-US')}.`); } else chalT = 0; } }
  if (mode === 'survive' && hudT <= 0) { hudT = .05; const s = survive; if (touch) $('stick').firstElementChild.style.transform = `translate(${sx * 38}px,${sy * 38}px)`; $('vh').style.width = s.hp + '%'; $('vs').style.width = s.st + '%'; $('vo').style.width = clamp(s.breath, 0, 100) + '%'; $('vo').parentNode.hidden = !s.swim; $('vp').textContent = s.in ? (s.in.kind === 'tower' ? 'On the evacuation tower' : 'Inside the shelter') : `Health ${Math.ceil(s.hp)}`; const rt = s.phase === 'warn' ? `Hits in ${Math.ceil(s.time)} s` : s.phase === 'live' ? s.e.name : `Next warning in ${Math.max(0, Math.ceil(s.time))} s`; $('rnd').innerHTML = `Round ${Math.max(1, s.round)} of 10<small></small>`; $('rnd').lastChild.textContent = `${rt}. ${Math.round(s.score).toLocaleString('en-US')} points`; const u = $('use'); u.hidden = !(s.in || s.nearP) || s.over; u.textContent = (s.in ? 'Leave' : s.nearP?.kind === 'tower' ? 'Climb the tower' : 'Enter the shelter') + (touch ? '' : ' (E)');
    let b = null, bd = 1e9; const want = s.e && s.phase !== 'calm' && s.e.steps.some(q => ['wave', 'flood'].includes(q.k) || q.k === 'storm' && q.p.s > 3) ? 'tower' : 'shelter'; for (const p of s.places) { if (p.dead || p.kind !== want) continue; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; b = p; } } const A = $('arrow'); A.hidden = !b || !!s.in || s.over || bd < 8; if (b) { const a = Math.atan2(b.z - s.z, b.x - s.x), f = Math.atan2(-Math.sin(s.yaw), -Math.cos(s.yaw)); A.firstElementChild.style.transform = `rotate(${(a - f) * 57.3}deg)`; A.lastElementChild.textContent = `${want === 'tower' ? 'Blue tower' : 'Red shelter'} ${Math.round(bd * 3.281 / 10) * 10} ft`; } }
}

// ---------- the frame ----------
const foc = new THREE.Vector3(); let titleT = 2;
function tick(dt) {
  if (!survive) return; // between places
  frame++; U.uTime.value += dt; const T = ctx.terrain, inp = readInput(dt || .016);
  if (mode === 'title') { titleT -= dt; if (titleT <= 0 && !sim.busy) { titleT = 26; const id = MAP.title[demo++ % MAP.title.length], q = DEF[byId.get(id)?.cat] || DEF.default, s = [id, q[0] + rnd(-60, 60), q[1] + rnd(-50, 50)]; if (ctx.city.lostVal > ctx.city.totalVal * .25) rebuild(); if (byId.has(s[0])) sim.launch(byId.get(s[0]), s[1], s[2], 1); } }
  if (dt > 0) {
    sim.update(dt); ctx.water.update(dt); ctx.city.update(dt, clamp(Math.max(sim.trauma, (sim.want?.dark || 0) * .6, sim.busy ? .4 : 0)), sim.focus); ctx.bodies.update(dt); ctx.flora.update(dt, camera, frame); ctx.fire.update(dt); T.cool(dt); ctx.bolts.update(dt); if (mode === 'survive') survive.update(dt, inp); if (!Number.isFinite(sim.trauma)) sim.trauma = 0;
  }
  const cuts = mode === 'watch' || mode === 'sand' && camMode === 1; if (mode === 'watch') watchStep(dt); else if (cuts && dir.cat !== armed.cat) dir.cat = armed.cat; if (cuts) { slowmo = dir.update(dt || .016, camera); Object.assign(cam, { x: dir.look.x, z: dir.look.z, d: clamp(dir.pos.distanceTo(dir.look), 16, 1500), yaw: Math.atan2(dir.pos.z - dir.look.z, dir.pos.x - dir.look.x), pitch: clamp(Math.asin(clamp((dir.pos.y - dir.look.y) / Math.max(1, dir.pos.distanceTo(dir.look)), -1, 1)), .05, 1.4) }); snapCam(); cur.y = dir.look.y; } else slowmo = 1;
  if (mode !== 'survive' && !cuts) { if (mode !== 'title') { const k = cur.d * .9 * (dt || 0) * (inp.run ? 2 : 1); if (inp.x || inp.y) { const c = Math.cos(cur.yaw), s = Math.sin(cur.yaw); cam.x += (inp.y * c + inp.x * s) * k; cam.z += (inp.y * s - inp.x * c) * k; idle = -2; } if (keys.has('q')) { cam.yaw += (dt || 0) * 1.2; idle = -2; } if (keys.has('e')) { cam.yaw -= (dt || 0) * 1.2; idle = -2; } cam.yaw += inp.lx; cam.pitch += inp.ly; } moveCam(dt || .016); }
  const s2 = mode === 'survive'; const fov = s2 ? 58 : cuts ? dir.fov : 46; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } const nr = s2 ? .15 : cuts ? clamp(dir.pos.y * .02, .2, 3) : clamp(cur.d * .008, .4, 5); if (Math.abs(camera.near - nr) > nr * .15) { camera.near = nr; camera.updateProjectionMatrix(); } if (dt > 0) shakeCam(dt); camera.updateMatrixWorld();
  if (s2) foc.set(survive.x, survive.y, survive.z); else if (cuts) { const d = Math.min(cur.d, 260); foc.copy(dir.look).sub(dir.pos).setLength(d * .72).add(dir.pos); foc.y = Math.max(0, Math.min(foc.y, 200)); } else foc.set(cur.x, cur.y, cur.z); const want = sim.want || sky.base(); sky.update(dt || .016, want, foc, s2 ? 120 : cuts ? Math.min(cur.d * .8, 430) : cur.d, frame, camera.position); precip.update(dt, sky.w, sim.hail);
  // Aim marker
  if (hover && hover[2] === 'mouse' && (mode === 'sand' || mode === 'chal') && !ptr.size && !photo.busy) { const h = pick(hover[0], hover[1]); if (h) U.uMark.value.set(h[0], h[1], steering ? 9 : clamp((armed.steps[0].p.r || 16) * 1.2, 9, 60), 1); } else U.uMark.value.w = Math.max(0, U.uMark.value.w - (dt || 0) * 4);
  flames.begin(); ctx.fire.draw(flames, camera.position); flames.end(); tmesh.userData.lod(camera, ctx.near || 230); T.update(); wmesh.userData.sync(); ctx.fx.flush();
  fade.v = damp(fade.v, fade.want, 5, dt || .016); if (fade.want && fade.v > .97) { fade.then?.(); fade.then = null; fade.want = 0; } const F = post.mFin.uniforms; F.uFade.value = fade.v; F.uWhite.value = Math.min(.96, sim.white || 0); F.uRainL.value = s2 && !survive.in ? sky.w.rain : sky.w.rain * .45; F.uHurt.value = s2 ? Math.max(survive.hurt, survive.hp < 30 ? .35 + .1 * Math.sin(U.uTime.value * 6) : 0) : 0; F.uExp.value = lerp(1.74, 1.18, sky.night) * lerp(MAP.ev || 1, 1, sky.night); const wv = U.uWind.value, yw = camera.matrixWorld.elements; F.uSlant.value = clamp((wv.x * yw[0] + wv.z * yw[2]) / 34, -1.6, 1.6); F.uRainV.value = sky.w.rain; F.uSnowV.value = sky.w.snow; F.uDarkS.value = sky.w.dark; F.uHz.value = sky.w.haze; F.uNt.value = sky.night; F.uCSh.value = .42 * (1 - sky.night) * (1 - sky.w.dark) * clamp(sky.w.cover * 1.6) * (+opt.detail > 0 ? 1 : 0); const sh = sim.shocks[0]; if (sh) { const p = foc.set(sh.x, (sh.o.y ?? sh.y), sh.z).project(camera); F.uShockP.value.set(p.x * .5 + .5, p.y * .5 + .5, sh.R / Math.max(60, camera.position.distanceTo(new THREE.Vector3(sh.x, sh.y, sh.z))), p.z < 1 ? 1 - sh.R / sh.max : 0); } else F.uShockP.value.w = 0;
  R.info.reset(); post.render(scene, camera, dt || .016); if (dt > 0) { sound.update(dt, sky.w.wind, sky.w.rain, ctx.city.quake); hud(dt); }
}
let last = 0, demo = 0, due = 0, bad = 0, okFor = 0;
let slowmo = 1; const menuUp = () => mode === 'title' || !$('guide').hidden || !!document.querySelector('.modal:not([hidden])');
// One frame that fails is logged and skipped. If frames keep failing, the game says so instead of freezing.
function safeFrame(dt) { try { tick(dt); bad = 0; } catch (e) { if (bad++ < 3) console.error(e); if (bad === 90) lost('Something went wrong and the picture stopped. Reload to carry on.'); } }
function loop(t) {
  requestAnimationFrame(loop); if (window.FM_STOP || document.hidden || photo.busy || gone || moving) { last = due = t; return; }
  const menu = menuUp(), cap = menu ? Math.min(30, opt.fps || 30) : opt.fps; if (cap && t < due - 1.5) return; const step = cap ? 1000 / cap : 0; due = Math.max(due + step, t - step); const ms = Math.min(250, t - last); last = t; if (!(ms > 0)) return;
  const t0 = performance.now(); safeFrame(Math.min(.05, ms / 1000) * speed * slowmo); autoScale(Math.max(ms, performance.now() - t0), Math.max(step, 16.7)); if ((okFor += ms) > 12000 && okFor < 1e8) { okFor = 1e9; store.set('live', 0); }
}
// Graphics card lost: say so, then start again by itself if it comes back
let gone = false; function lost(t) { gone = true; document.exitPointerLock?.(); $('lostp').textContent = t; $('lost').hidden = false; $('lostb').onclick = () => location.reload(); $('lostb').focus(); }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); persist(); lost('This happens when the card runs out of memory or its driver restarts. Your progress is saved. The game will start again on the Fast setting.'); });
canvas.addEventListener('webglcontextrestored', () => location.reload());
addEventListener('pagehide', () => { if (!gone) store.set('live', 0); }); document.addEventListener('visibilitychange', () => { sound?.sleep(document.hidden); if (document.hidden && !gone) store.set('live', 0); });
boot().catch(e => { console.error(e); $('lt').textContent = 'The game could not be loaded. Reload the page to try again.'; });
