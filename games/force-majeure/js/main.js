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

const $ = id => document.getElementById(id), canvas = $('c');
const touch = matchMedia('(pointer:coarse)').matches, small = touch && Math.min(screen.width, screen.height) < 900;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('fm.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const save = store.get('save', {}); save.seen ||= []; save.fav ||= []; save.done ||= {}; save.recent ||= []; const seen = new Set(save.seen), byId = new Map(DISASTERS.map(d => [d.id, d]));
const persist = () => { save.seen = [...seen]; store.set('save', save); };
const opt = Object.assign({ res: 'auto', detail: small ? 0 : 1, vol: .8, shake: 1 }, store.get('opt', {}), window.FM_OPT || {});

// Line icons for the thirteen categories, drawn like signal-flag charges
const ICON = {
  tornado: 'M4 5h16M6 9h13M8 13h8M10 17h5M12 21h1', quake: 'M2 12h4l2-7 3 15 3-12 2 4h6', wave: 'M2 18c4 0 5-11 12-11 4 0 6 3 6 6-2-2-5-1-5 1 0 3 3 4 7 4M2 22h20', volcano: 'M3 21l6-11h6l6 11zM9 6l1-3M12 6V2M15 6l-1-3', storm: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 12c0-6 4-9 10-9-3 1-4 3-4 6M15 12c0 6-4 9-10 9 3-1 4-3 4-6', flood: 'M4 11l8-7 8 7M6 10v4M18 10v4M2 17c2-2 4-2 6 0s4 2 6 0 4-2 8 0M2 21c2-2 4-2 6 0s4 2 6 0 4-2 8 0', fire: 'M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 1-6 1-10z', slide: 'M2 21L15 4l7 17zM9 21l3-5 3 2 2-4', ice: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3', sky: 'M13 2L5 14h6l-1 8 9-13h-6z', impact: 'M14 14a4 4 0 1 0 .1 0M17 13l4-10M12 12l3-8M20 16l2-5', earth: 'M2 9h6l3 11h2l3-11h6M6 4v2M12 3v5M18 4v2', chain: 'M10 14a4 4 0 0 1 0-6l3-3a4 4 0 0 1 6 6l-2 2M14 10a4 4 0 0 1 0 6l-3 3a4 4 0 0 1-6-6l2-2'
};
const icon = c => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c]}"/></svg>`, flag = c => `<div class="flag"><i>${icon(c)}</i></div>`;

const U = Object.fromEntries(Object.entries({
  uTime: 0, uNight: 0, uPower: 1, uSnow: 0, uWet: 0, uAshG: 0, uDry: 0, uFreeze: 0, uRain: 0, uFogD: .0004, uWaveA: .35, tSky: null, tBlocks: null,
  uSunDir: new THREE.Vector3(0, 1, 0), uSunCol: new THREE.Vector3(1, 1, 1), uAmb: new THREE.Vector3(.3, .3, .3), uFogCol: new THREE.Vector3(), uWind: new THREE.Vector3(), uQuake: new THREE.Vector4(), uMark: new THREE.Vector4(), uMarkC: new THREE.Vector3(1, .12, .06), uFire: new THREE.Vector3(), uFireC: new THREE.Vector3(), uFireTint: new THREE.Vector3(1, 1, 1), uBloom: new THREE.Vector3()
}).map(([k, v]) => [k, { value: v }])); U.uTor = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }; U.skyRes = small ? 768 : 1280;

const camera = new THREE.PerspectiveCamera(46, 1, .5, 14000), scene = new THREE.Scene();
const ctx = { U, camera, scene, q: small ? { tex: 1024, rubble: 900, bodies: 520, trees: 3000, nearTrees: 260, treeDist: 90, grass: 0, cars: .5, people: 50, smoke: .8, fx: .6, parts: 3500 } : { tex: 2048, rubble: 3800, bodies: 1500, trees: 10500, nearTrees: 900, treeDist: 190, grass: 26000, cars: .72, people: 130, smoke: 1.5, fx: 1, parts: 9000 } };
Object.assign(ctx.q, window.FM_Q || {});
let R, post, sky, sim, flames, precip, tmesh, wmesh, sound, survive, frame = 0, mode = 'title', speed = 1, armed = byId.get('wedge-tornado'), power = 1, challenge = null;

const G = { ctx, save, persist, ui: {}, discover(id) { if (!seen.has(id)) { seen.add(id); persist(); listDirty = true; } }, fadeRebuild() { fade.want = 1; fade.then = rebuild; } };
const fade = { v: 1, want: 0, then: null };

// ---------- loading ----------
const step = (p, t) => new Promise(r => { $('lb').style.width = p + '%'; $('lt').textContent = t; setTimeout(r, 24); });
async function boot() {
  try { R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); } catch { $('lt').textContent = 'This game needs WebGL 2. Turn on hardware acceleration in your browser settings, or try another browser.'; return; }
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(1); R.info.autoReset = false; ctx.renderer = R;
  await step(8, 'Painting rock, brick and grass'); ctx.tex = makeTextures(R, Math.min(ctx.q.tex, R.capabilities.maxTextureSize));
  await step(26, 'Carving the island with rain'); const T = ctx.terrain = new Terrain();
  await step(46, 'Filling the sea'); ctx.water = new Water(T); sky = ctx.sky = new Sky(R, scene, ctx.tex, U);
  ctx.bodies = new Bodies(ctx.q.bodies, ctx); ctx.wind = (x, y, z, o) => { o.x = o.y = o.z = 0; return o; }; ctx.fx = new Particles(ctx.q.parts, ctx.tex, T, U); flames = new Flames(small ? 500 : 1500, ctx.tex, U); ctx.bolts = new Bolts(U); precip = new Precip(small ? 3500 : 13000, T, U);
  await step(58, 'Building Port Halvard'); ctx.city = new City(ctx, ctx.tex, ctx.q); ctx.water.reset();
  await step(74, 'Planting the forest'); ctx.flora = new Flora(ctx, ctx.tex, ctx.city.kind, ctx.q); ctx.fire = new Fire(ctx);
  post = ctx.post = new Post(R, ctx.tex, U); sim = new Sim(ctx); sound = ctx.audio = new Sound(camera); sound.vol = opt.vol; tmesh = terrainMesh(T, ctx.tex, U); wmesh = waterMesh(ctx.water, T, ctx.tex, U);
  scene.add(tmesh, wmesh, ctx.city.group, ctx.flora.group, ctx.fx.mesh, flames.mesh, ctx.bolts.mesh, precip.mesh); survive = new Survive(G); G.camera = camera;
  await step(88, 'Warming up the graphics card'); applyDetail(); resize(true); sky.hour = 17.75; T.update(); Object.assign(cam, { x: 170, y: 20, z: 130, d: 520, yaw: .95, pitch: .19 }); snapCam(); tick(0); await step(100, 'Ready'); bindUI(); goTitle(); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 950); last = performance.now(); requestAnimationFrame(loop); window.FM = { G, ctx, sim, sky, cam, cur, post, DISASTERS, launch, tick, setMode, survive, rebuild, resize, arm, opt, setRes(v) { opt.res = v; resize(true); }, get mode() { return mode; } };
}

// ---------- resolution and detail ----------
let scale = 1, slow = 0, fast = 0, resW = 0, resH = 0, ema = 16, hold = 0;
function targetH() { const css = innerHeight, dpr = Math.min(devicePixelRatio || 1, 3); if (opt.res !== 'auto') return +opt.res; return clamp(css * dpr * scale, 360, 2160); }
function resize(force) {
  const as = innerWidth / innerHeight; let h = Math.round(targetH()), w = Math.round(h * as); const mx = R.capabilities.maxTextureSize; if (w > 7680 || w > mx) { w = Math.min(7680, mx); h = Math.round(w / as); } if (as < 1 && opt.res !== 'auto') { w = +opt.res; h = Math.round(w / as); } if (!force && Math.abs(h - resH) < 6 && Math.abs(w - resW) < 6) return;
  resW = w; resH = h; R.setSize(w, h, false); post.size(w, h, opt.detail === 0 ? 0 : 4); camera.aspect = as; camera.updateProjectionMatrix(); $('res').textContent = `${w} \u00d7 ${h}${h >= 2160 || w >= 3840 ? '  4K' : ''}`;
}
function applyDetail() { const d = +opt.detail; sky.setShadow([1024, 2048, 4096][d]); Object.assign(post.opt, { ao: d > 0, volScale: [.34, .5, .6][d], steps: [22, 38, 56][d] }); ctx.q.treeDist = [70, 190, 320][d]; ctx.near = [130, 230, 420][d]; if (resW) resize(true); ctx.flora.dirty = true; }
function autoScale(ms) { // climb toward native or 4K when there is headroom, step down when there is not
  ema = lerp(ema, ms, .08); if (opt.res !== 'auto' || document.hidden) return; hold -= ms; if (hold > 0) return; const max = Math.min(2160 / (innerHeight * Math.min(devicePixelRatio || 1, 3)), small ? 1 : 2.2);
  if (ema > 34 && scale < .5 && opt.detail > 0 && !store.get('opt', {}).detail) { opt.detail--; scale = .75; ema = 18; hold = 2600; applyDetail(); $('sDet').value = opt.detail; return; } if (ema > 27) { scale = Math.max(.42, scale * .86); hold = 1400; ema = 18; resize(); } else if (ema < 17.6 && scale < max) { fast += ms; if (fast > 2600) { fast = 0; scale = Math.min(max, scale * 1.12); hold = 1600; resize(); } } else fast = 0;
}

// ---------- camera ----------
const cam = { x: 150, y: 10, z: 120, d: 420, yaw: .9, pitch: .42 }, cur = { ...cam }; let follow = true, idle = 0;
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
function pick(x, y) { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, camera); const o = ray.ray.origin, d = ray.ray.direction, T = ctx.terrain; let t = 0, pt = 0; for (let i = 0; i < 700; i++) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; const ins = Math.abs(px) < HALF && Math.abs(pz) < HALF, h = Math.max(0, ins ? T.height(px, pz) : 0); if (py < h) { let a = pt, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2, mx = o.x + d.x * m, mz = o.z + d.z * m, mh = Math.max(0, Math.abs(mx) < HALF && Math.abs(mz) < HALF ? T.height(mx, mz) : 0); if (o.y + d.y * m < mh) b = m; else a = m; } return [clamp(o.x + d.x * b, -740, 740), clamp(o.z + d.z * b, -740, 740)]; } pt = t; t += Math.max(1.2, (py - h) * .35); if (t > 4200) break; } return null; }

// ---------- setting things off ----------
let steering = false, uses = 0, chalT = 0;
function launch(d, x, z, m) { if (challenge) { if (uses <= 0) { toast('No launches left'); return; } uses--; } sound.start(); sim.launch(d, x, z, m); G.discover(d.id); idle = 1.2; save.recent = [d.id, ...save.recent.filter(i => i !== d.id)].slice(0, 12); persist(); drawQuick(); }
function fireAt(x, z) { if (steering && sim.tor.some(Boolean)) { sim.steer = [x, z]; return; } launch(armed, x, z, LEVELS[power][1]); ping = 1; }
let ping = 0; const DEF = { fire: [-60, -250], slide: [230, -190], volcano: [-230, -310], wave: [200, 400], flood: [-150, -40], default: [185, 120] };
function goNow() { const s = DEF[armed.cat] || DEF.default; let [x, z] = s; if (aimed(armed)) { x = clamp(cur.x + rnd(-40, 40), -300, 420); z = clamp(cur.z + rnd(-40, 40), -300, 380); if (['slide', 'fire'].includes(armed.cat)) [x, z] = s; if (armed.cat === 'tornado') { x -= 110; z -= 60; } } launch(armed, x, z, LEVELS[power][1]); }
function rebuild() { sim.reset(); ctx.terrain.reset(); ctx.bodies.clear(); ctx.city.reset(); ctx.water.reset(); ctx.flora.reset(); ctx.fire.reset(); ctx.fx.clear(); steering = false; sim.steer = null; if (challenge) { uses = challenge.uses; chalT = 0; } survive.places.forEach(p => p.dead = false); }

// ---------- input ----------
const keys = new Set(), ptr = new Map(); let pin = 0, moved = 0, look = [0, 0], stick = null, sx = 0, sy = 0, jump = false, runT = false;
const panBy = (dx, dy) => { const k = cur.d * .00125, c = Math.cos(cur.yaw), s = Math.sin(cur.yaw); cam.x += (-dx * s - dy * c) * k; cam.z += (dx * c - dy * s) * k; idle = -2; };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  sound.start(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic event */ } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = ptr.size > 1 ? 99 : 0;
  if (mode === 'survive') { if (e.pointerType === 'mouse') { if (document.pointerLockElement !== canvas) { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } } else if (e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; } }
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pin = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (mode === 'survive') { if (stick && stick.id === e.pointerId) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.max(48, Math.hypot(dx, dy)); sx = dx / l; sy = dy / l; } else if (document.pointerLockElement === canvas) { look[0] += e.movementX * .0024; look[1] += e.movementY * .0020; } else if (p) { look[0] += (e.clientX - p.x) * .006; look[1] += (e.clientY - p.y) * .0045; } if (p) { p.x = e.clientX; p.y = e.clientY; } return; }
  hover = [e.clientX, e.clientY, e.pointerType]; if (!p || mode === 'title') return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (ptr.size === 1) { moved += Math.hypot(dx, dy); if (moved > 5) { if (p.b === 2 || p.b === 1 || e.shiftKey) panBy(dx, dy); else { cam.yaw += dx * .0052; cam.pitch += dy * .0042; idle = -2; } } }
  else if (ptr.size === 2) { const o = [...ptr.values()], m0 = [(o[0].x + o[1].x) / 2, (o[0].y + o[1].y) / 2]; p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); cam.d *= pin / Math.max(20, d); pin = d; panBy((a.x + b.x) / 2 - m0[0], (a.y + b.y) / 2 - m0[1]); return; } p.x = e.clientX; p.y = e.clientY;
});
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (stick && stick.id === e.pointerId) { stick = null; sx = sy = 0; } if (e.type === 'pointerup' && p && moved <= 5 && p.b === 0 && (mode === 'sand' || mode === 'chal')) { const h = pick(e.clientX, e.clientY); if (h) fireAt(h[0], h[1]); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); let hover = null; canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode !== 'title' && mode !== 'survive') { cam.d *= Math.exp(clamp(e.deltaY, -120, 120) * .0016); idle = -2; } }, { passive: false });
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!closeAll() && mode !== 'title') { if (mode === 'survive' && document.pointerLockElement) return; goTitle(); } return; } if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); keys.add(k); if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && e.target === canvas) e.preventDefault(); if (e.repeat) return;
  if (mode === 'survive') { if (k === 'e') survive.use(); return; } if (mode === 'title') return; if (document.querySelector('.modal:not([hidden])')) return;
  ({ g: () => openGuide(), x: () => surprise(), h: () => clean(!document.body.classList.contains('clean')), c: () => $('tCam').click(), k: () => photo(), t: () => $('tHour').click(), p: () => $('tSpeed').click(), r: () => $('tReset').click(), f: () => goNow(), 1: () => setPower(0), 2: () => setPower(1), 3: () => setPower(2), 4: () => setPower(3) })[k]?.();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); }); addEventListener('resize', () => R && resize(true));
let padX = false, padA = false;
function readInput(dt) {
  const K = (...a) => a.some(k => keys.has(k)) ? 1 : 0; let x = K('d', 'arrowright') - K('a', 'arrowleft') + sx, y = K('s', 'arrowdown') - K('w', 'arrowup') + sy, run = !!K('shift') || runT, j = !!K(' ') || jump, lx = look[0], ly = look[1]; look = [0, 0]; jump = false;
  let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { /* not allowed in this frame */ } if (p) { const dz = v => Math.abs(v) > .16 ? v : 0; x += dz(p.axes[0]); y += dz(p.axes[1]); lx += dz(p.axes[2]) * dt * 2.7; ly += dz(p.axes[3]) * dt * 1.9; run ||= p.buttons[7]?.pressed || p.buttons[10]?.pressed; j ||= p.buttons[0]?.pressed; if (p.buttons[2]?.pressed && !padX && mode === 'survive') survive.use(); padX = !!p.buttons[2]?.pressed; }
  return { x, y, run, jump: j, lx, ly };
}

// ---------- interface ----------
let toastT; const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }; G.ui.toast = toast;
let listDirty = true, cat = 'all', lastFocus = null;
function arm(d) { armed = d; $('dfl').innerHTML = `<i>${icon(d.cat)}</i>`; $('dn').textContent = d.name; const a = aimed(d); $('df').textContent = facts(d, LEVELS[power][1]).join('. ') + (a ? '. Click the island to place it.' : '. Covers the whole island.'); if (!$('guide').hidden) document.querySelectorAll('.d').forEach(e => e.setAttribute('aria-current', e.dataset.id === d.id)); }
function setPower(i) { if (challenge?.max !== undefined && i > challenge.max) { toast('Standard power only in this challenge'); i = challenge.max; } power = i;[...$('pow').children].forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); arm(armed); }
const allowed = d => !challenge || !challenge.cats || challenge.cats.includes(d.cat);
function drawQuick() { const ids = [...new Set([...save.fav, ...save.recent, 'wedge-tornado', 'major-tsunami', 'plinian-eruption', 'major-quake', 'asteroid', 'category-5-hurricane', 'firestorm'])].filter(i => byId.has(i) && allowed(byId.get(i))).slice(0, 6); $('quick').innerHTML = ids.map(i => `<button data-id="${i}" title="${byId.get(i).name}" aria-label="${byId.get(i).name}">${flag(byId.get(i).cat)}</button>`).join(''); }
const STAR = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg>';
function drawList() {
  const q = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean), rows = DISASTERS.filter(d => allowed(d) && (cat === 'all' || cat === 'fav' && save.fav.includes(d.id) || cat === 'new' && !seen.has(d.id) || d.cat === cat) && (!q.length || q.every(w => (d.name + ' ' + d.cat + ' ' + CATS.find(c => c.id === d.cat).name + ' ' + d.n).toLowerCase().includes(w))));
  $('gs').textContent = `${seen.size} of 500 unleashed so far${rows.length < 500 ? `. Showing ${rows.length}.` : '.'}`; $('list').innerHTML = rows.length ? rows.map(d => `<div class="d" data-id="${d.id}" aria-current="${d === armed}">${flag(d.cat)}<button class="main"><b>${d.name}</b><small class="num">No. ${d.n}${seen.has(d.id) ? ' <span class="seen">Unleashed</span>' : ''}. ${facts(d, LEVELS[power][1]).join('. ')}</small></button><button class="fav" aria-pressed="${save.fav.includes(d.id)}" aria-label="Favorite ${d.name}">${STAR}</button></div>`).join('') : '<p id="none">Nothing matches that. Try a simpler word, such as fire, wave or ice.</p>'; listDirty = false;
}
function openGuide() { closeAll(); lastFocus = document.activeElement; $('guide').hidden = false; const cs = [['all', 'All'], ['fav', 'Favorites'], ['new', 'Not yet unleashed'], ...CATS.filter(c => !challenge?.cats || challenge.cats.includes(c.id)).map(c => [c.id, c.name])]; if (!cs.some(c => c[0] === cat)) cat = 'all'; $('cats').innerHTML = cs.map(([i, n]) => `<button data-c="${i}" aria-pressed="${cat === i}">${n}</button>`).join(''); drawList(); if (!touch) $('q').focus(); }
function closeAll() { let any = false; for (const e of [$('guide'), ...document.querySelectorAll('.modal')]) if (!e.hidden && e.id !== 'res2') { e.hidden = true; any = true; } if (any) (lastFocus && document.contains(lastFocus) ? lastFocus : canvas).focus({ preventScroll: true }); return any; }
function modal(id) { closeAll(); lastFocus = document.activeElement; $(id).hidden = false; $(id).querySelector('button')?.focus(); }
function surprise() { const pool = DISASTERS.filter(allowed), fresh = pool.filter(d => !seen.has(d.id)); arm((fresh.length ? fresh : pool)[Math.floor(rnd((fresh.length ? fresh : pool).length))]); goNow(); }
function clean(v) { document.body.classList.toggle('clean', v); $('show').hidden = !v; }
function setSpeed(v) { speed = v; $('tSpeed').textContent = v === 0 ? 'Paused' : v === .25 ? 'Slow' : v + '\u00d7'; }
function setMode(m) { mode = m; $('title').hidden = m !== 'title'; $('share').hidden = m !== 'title'; $('hud').hidden = !(m === 'sand' || m === 'chal'); $('sv2').hidden = m !== 'survive'; $('goal').hidden = m !== 'chal'; clean(false); keys.clear(); if (m !== 'survive') { survive.stop(); document.exitPointerLock?.(); } if (m !== 'chal') challenge = null; }
function goTitle() { setMode('title'); setSpeed(1); $('best').textContent = `${seen.size} of 500 unleashed${save.best ? `. Best survival score ${save.best.toLocaleString('en-US')}` : ''}`; }
function play(m, c) { sound.start(); $('res2').hidden = true; closeAll(); challenge = c || null; rebuild(); setMode(m); if (m === 'sand' || m === 'chal') { Object.assign(cam, { x: 190, z: 150, d: 430, yaw: cam.yaw, pitch: .36 }); if (!allowed(armed)) armed = DISASTERS.find(allowed); if (c) { challenge = c; uses = c.uses; chalT = 0; $('gn').textContent = c.name; } setPower(c?.max !== undefined ? Math.min(power, c.max) : power); drawQuick(); } if (m === 'survive') { sky.hour = 17; survive.start(); $('stick').hidden = $('bRun').hidden = $('bJump').hidden = !touch; } canvas.focus({ preventScroll: true }); }
G.ui.survive = () => { }; G.ui.warn = (e, advice, r) => { const w = $('warn'); w.hidden = !e; if (e) { w.children[0].textContent = `Warning: ${e.name}`; w.children[1].textContent = advice; } };
G.ui.result = (t, p) => { document.exitPointerLock?.(); $('rt').textContent = t; $('rp').textContent = p; $('res2').hidden = false; $('rAgain').focus(); };
async function photo() { // renders one frame at true 3840 x 2160 (or taller on a portrait screen)
  if (photo.busy) return; photo.busy = true; const o = opt.res; try { opt.res = '2160'; resize(true); post.mFin.uniforms.uFade.value = 0; const st = sim.trauma; tick(0); sim.trauma = st; const blob = await new Promise(r => { R.setRenderTarget(null); canvas.toBlob(r, 'image/png'); }); const name = `force-majeure-${armed.id}.png`; let dl = null; try { dl = await Promise.race([window.claude?.use?.('downloads') ?? null, new Promise(r => setTimeout(() => r(null), 4000))]); } catch { /* not available */ } if (dl) { await dl.save({ filename: name, data: blob }); toast('4K photo saved'); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast(`4K photo taken: ${resW} \u00d7 ${resH}`); } } catch { toast('The photo was not saved'); } opt.res = o; resize(true); photo.busy = false;
}
function bindUI() {
  $('pow').innerHTML = LEVELS.map(([n], i) => `<button role="radio" aria-checked="${i === 1}">${n}</button>`).join('');[...$('pow').children].forEach((b, i) => { b.onclick = () => setPower(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setPower((i + d + 4) % 4); $('pow').children[power].focus(); } }; });
  $('mSand').onclick = () => play('sand'); $('mSurv').onclick = () => play('survive'); $('mChal').onclick = () => { $('cl').innerHTML = CHALLENGES.map(c => `<button data-id="${c.id}"><b>${c.name}</b><span>${c.text} ${c.uses} launch${c.uses > 1 ? 'es' : ''}.</span><em>${save.done[c.id] ? 'Done' : ''}</em></button>`).join(''); modal('chal'); }; $('cl').onclick = e => { const b = e.target.closest('button'); if (b) play('chal', CHALLENGES.find(c => c.id === b.dataset.id)); };
  $('mGuide').onclick = openGuide; $('mSet').onclick = $('tSet').onclick = () => { $('sHour').value = sky.hour; modal('settings'); }; $('mHelp').onclick = () => modal('help'); document.querySelectorAll('[data-x]').forEach(b => b.onclick = closeAll); document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m && m.id !== 'res2') closeAll(); })); $('gx').onclick = closeAll;
  $('go').onclick = goNow; $('all').onclick = openGuide; $('rand').onclick = surprise; $('quick').onclick = e => { const b = e.target.closest('button'); if (b) arm(byId.get(b.dataset.id)); };
  $('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c;[...$('cats').children].forEach(x => x.setAttribute('aria-pressed', x === b)); drawList(); $('list').scrollTop = 0; }; $('q').oninput = () => { drawList(); $('list').scrollTop = 0; };
  $('list').onclick = e => { const r = e.target.closest('.d'); if (!r) return; const id = r.dataset.id, f = e.target.closest('.fav'); if (f) { const on = save.fav.includes(id); save.fav = on ? save.fav.filter(i => i !== id) : [id, ...save.fav]; f.setAttribute('aria-pressed', !on); persist(); drawQuick(); return; } arm(byId.get(id)); if (mode === 'title') play('sand'); else closeAll(); if (innerWidth < 760) $('guide').hidden = true; };
  $('tHour').onclick = () => { const h = [6.4, 12, 17.6, 18.9, 23]; sky.hour = h[(h.findIndex(v => v > sky.hour + .05) + h.length) % h.length] ?? h[0]; }; $('tSpeed').onclick = () => setSpeed({ 1: 2, 2: .25, .25: 0, 0: 1 }[speed]); $('tCam').onclick = () => { follow = !follow; $('tCam').setAttribute('aria-pressed', follow); toast(follow ? 'Camera follows the action' : 'Camera stays put'); }; $('tPhoto').onclick = photo; $('tReset').onclick = () => { fade.want = 1; fade.then = rebuild; }; $('tHide').onclick = () => clean(true); $('show').onclick = () => clean(false); $('tMenu').onclick = $('quit').onclick = goTitle;
  $('steer').onclick = () => { steering = !steering; if (!steering) sim.steer = null; $('steer').setAttribute('aria-pressed', steering); $('steer').textContent = steering ? 'Steering: click where it should go' : 'Steer the tornado'; };
  $('sRes').value = opt.res; $('sDet').value = opt.detail; $('sVol').value = opt.vol; $('sShake').value = opt.shake; const so = () => store.set('opt', opt); $('sRes').onchange = e => { opt.res = e.target.value; scale = 1; hold = 1500; resize(true); so(); }; $('sDet').onchange = e => { opt.detail = +e.target.value; applyDetail(); so(); }; $('sVol').oninput = e => { opt.vol = +e.target.value; sound.setVol(opt.vol); so(); }; $('sShake').oninput = e => { opt.shake = +e.target.value; so(); }; $('sHour').oninput = e => { sky.hour = +e.target.value; };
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
  frame++; U.uTime.value += dt; const T = ctx.terrain, inp = readInput(dt || .016);
  if (mode === 'title') { titleT -= dt; if (titleT <= 0 && !sim.busy) { titleT = 26; const s = [['wedge-tornado', 60, -40], ['category-3-hurricane', 0, 0], ['strombolian-eruption', 0, 0], ['multi-vortex-tornado', 330, 40], ['meteor-shower', 180, 120], ['lightning-siege', 160, 100]][demo++ % 6]; if (ctx.city.lostVal > ctx.city.totalVal * .25) rebuild(); if (byId.has(s[0])) sim.launch(byId.get(s[0]), s[1], s[2], 1); } }
  if (dt > 0) {
    sim.update(dt); ctx.water.update(dt); ctx.city.update(dt, clamp(Math.max(sim.trauma, (sim.want?.dark || 0) * .6, sim.busy ? .4 : 0)), sim.focus); ctx.bodies.update(dt); ctx.flora.update(dt, camera, frame); ctx.fire.update(dt); T.cool(dt); ctx.bolts.update(dt); if (mode === 'survive') survive.update(dt, inp); if (!Number.isFinite(sim.trauma)) sim.trauma = 0;
  }
  if (mode !== 'survive') { if (mode !== 'title') { const k = cur.d * .9 * (dt || 0) * (inp.run ? 2 : 1); if (inp.x || inp.y) { const c = Math.cos(cur.yaw), s = Math.sin(cur.yaw); cam.x += (inp.y * c + inp.x * s) * k; cam.z += (inp.y * s - inp.x * c) * k; idle = -2; } if (keys.has('q')) { cam.yaw += (dt || 0) * 1.2; idle = -2; } if (keys.has('e')) { cam.yaw -= (dt || 0) * 1.2; idle = -2; } cam.yaw += inp.lx; cam.pitch += inp.ly; } moveCam(dt || .016); }
  const s2 = mode === 'survive'; const fov = s2 ? 58 : 46; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } const nr = s2 ? .15 : clamp(cur.d * .008, .4, 5); if (Math.abs(camera.near - nr) > nr * .15) { camera.near = nr; camera.updateProjectionMatrix(); } if (dt > 0) shakeCam(dt); camera.updateMatrixWorld();
  if (s2) foc.set(survive.x, survive.y, survive.z); else foc.set(cur.x, cur.y, cur.z); const want = sim.want || sky.base(); sky.update(dt || .016, want, foc, s2 ? 120 : cur.d, frame); precip.update(dt, sky.w, sim.hail);
  // Aim marker
  if (hover && hover[2] === 'mouse' && (mode === 'sand' || mode === 'chal') && !ptr.size && !photo.busy) { const h = pick(hover[0], hover[1]); if (h) U.uMark.value.set(h[0], h[1], steering ? 9 : clamp((armed.steps[0].p.r || 16) * 1.2, 9, 60), 1); } else U.uMark.value.w = Math.max(0, U.uMark.value.w - (dt || 0) * 4);
  flames.begin(); ctx.fire.draw(flames, camera.position); flames.end(); tmesh.userData.lod(camera, ctx.near || 230); T.update(); wmesh.userData.sync(); ctx.fx.flush();
  fade.v = damp(fade.v, fade.want, 5, dt || .016); if (fade.want && fade.v > .97) { fade.then?.(); fade.then = null; fade.want = 0; } const F = post.mFin.uniforms; F.uFade.value = fade.v; F.uWhite.value = Math.min(.96, sim.white || 0); F.uRainL.value = s2 && !survive.in ? sky.w.rain : sky.w.rain * .45; F.uHurt.value = s2 ? Math.max(survive.hurt, survive.hp < 30 ? .35 + .1 * Math.sin(U.uTime.value * 6) : 0) : 0; F.uExp.value = lerp(1.28, 2.0, sky.night) * lerp(1, lerp(1.34, 1.75, sky.night), sky.w.dark * (1 - sky.w.ash)); const sh = sim.shocks[0]; if (sh) { const p = foc.set(sh.x, (sh.o.y ?? sh.y), sh.z).project(camera); F.uShockP.value.set(p.x * .5 + .5, p.y * .5 + .5, sh.R / Math.max(60, camera.position.distanceTo(new THREE.Vector3(sh.x, sh.y, sh.z))), p.z < 1 ? 1 - sh.R / sh.max : 0); } else F.uShockP.value.w = 0;
  R.info.reset(); post.render(scene, camera); if (dt > 0) { sound.update(dt, sky.w.wind, sky.w.rain, ctx.city.quake); hud(dt); }
}
let last = 0, demo = 0;
function loop(t) { requestAnimationFrame(loop); if (window.FM_STOP || document.hidden || photo.busy) { last = t; return; } const ms = Math.min(250, t - last); last = t; autoScale(ms); const dt = Math.min(.05, ms / 1000) * speed; tick(dt); }
boot().catch(e => { console.error(e); $('lt').textContent = 'The island could not be loaded. Reload the page to try again.'; });
