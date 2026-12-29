// Force Majeure - all sound is made live from filtered noise and tones; there are no audio files.
// Produced by Jack Orville Rose Jr.
import { clamp, rnd } from './util.js';

export class Sound {
  constructor(camera) { this.cam = camera; this.vol = .8; this.last = {}; this.lv = { wind: 0, rain: 0, roar: 0, rumble: 0, fire: 0 }; this.want = { roar: 0, fire: 0 }; }
  start() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.out = c.createGain(); this.out.gain.value = this.vol; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 8; this.out.connect(lim).connect(c.destination);
    const n = c.sampleRate * 4, b = this.buf = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const br = this.brown = c.createBuffer(1, n, c.sampleRate), d = br.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * .02) / 1.02; d[i] = v * 3.4; }
    const loop = (buf, type, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, rnd(3)); return { f: fl.frequency, g: g.gain }; };
    this.ch = { wind: loop(b, 'bandpass', 380, .8), howl: loop(b, 'bandpass', 720, 7), rain: loop(b, 'highpass', 2600, .3), roar: loop(br, 'lowpass', 420, .4), rumble: loop(br, 'lowpass', 74, .8), fire: loop(b, 'bandpass', 1300, .5) };
  }
  sleep(h) { if (this.c) h ? this.c.suspend() : this.c.resume(); }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  far(x, y, z) { const p = this.cam.position; return Math.hypot(p.x - x, p.y - y, p.z - z); }
  ok(k, gap) { if (!this.c || this.c.state !== 'running') return false; const t = this.c.currentTime; if (t - (this.last[k] || -9) < gap) return false; this.last[k] = t; return true; }
  // A burst of filtered noise: the building block for thunder, impacts and blasts
  puff(f0, f1, dur, vol, delay = 0, type = 'lowpass', at = .005, buf = this.buf) { if (this.n > 46) return; const c = this.c, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rnd(.8, 1.2); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + at); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(this.out); this.n = (this.n || 0) + 1; s.onended = () => { this.n--; s.disconnect(); f.disconnect(); g.disconnect(); }; s.start(t, rnd(2)); s.stop(t + dur + .05); }
  tone(f0, f1, dur, vol, delay = 0, type = 'sine') { const c = this.c, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(this.out); o.onended = () => { o.disconnect(); g.disconnect(); }; o.start(t); o.stop(t + dur + .05); }
  thunder(x, y, z, p) { if (!this.ok('th', .10)) return; const d = this.far(x, y, z), dl = Math.min(2.2, d / 420), v = clamp(1.1 - d / 1500, .15, 1) * p; if (d < 420) this.puff(6500, 700, .16, .55 * v, dl, 'highpass'); this.puff(1800, 90, 1.2, .9 * v, dl); for (let i = 0; i < 4; i++) this.puff(rnd(240, 480), 50, rnd(1, 2.2), .55 * v, dl + .25 + i * rnd(.25, .5), 'lowpass', .1); }
  boom(x, y, z, p) { if (!this.ok('bm' + (p > .4 ? 1 : 0), p > .4 ? .12 : .09)) return; const d = this.far(x, y, z), dl = Math.min(1.6, d / 500), v = clamp(1.15 - d / 1700, .12, 1) * p; this.puff(2600, 60, .8 + p * 1.8, 1.1 * v, dl); this.tone(92, 24, .9 + p, .9 * v, dl); if (p > .5) this.puff(300, 40, 3.6, .7 * v, dl + .2, 'lowpass', .2); }
  hit(x, y, z, p) { if (!this.ok('ht', .045)) return; const d = this.far(x, y, z), v = clamp(1 - d / 900) * p; if (v < .03) return; this.puff(rnd(500, 1500), 90, rnd(.18, .5), .42 * v, d / 700); if (Math.random() < .35) this.puff(rnd(2600, 5200), 1500, .22, .14 * v, d / 700, 'bandpass'); }
  collapse(x, y, z, p) { if (!this.ok('cl', .3)) return; const d = this.far(x, y, z), v = clamp(1.1 - d / 1300, .08, 1) * (.4 + p * .6); this.puff(700, 80, 3.4, .75 * v, d / 700, 'lowpass', .6); for (let i = 0; i < 9; i++) this.puff(rnd(400, 1900), 120, rnd(.2, .6), .32 * v, d / 700 + rnd(2.6)); }
  whoosh(x, y, z, p) { if (!this.ok('wh', .2)) return; this.puff(260, 1500, 1.8, .6 * p, 0, 'bandpass', 1.4); }
  zap(x, y, z) { if (!this.ok('zp', .12)) return; const v = clamp(1 - this.far(x, y, z) / 800) * .3; if (v < .02) return; this.tone(rnd(90, 140), 60, .3, v, 0, 'sawtooth'); this.puff(6000, 2500, .2, v, 0, 'highpass'); }
  siren(t) { if (!this.ok('si', 14)) return; const c = this.c, s = c.currentTime + .3; for (const [k, det] of [[.032, 1], [.022, 1.012]]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1100; o.frequency.setValueAtTime(190, s); for (let i = 0; i < t; i += 4) { o.frequency.linearRampToValueAtTime(455 * det, s + i + 2); o.frequency.linearRampToValueAtTime(285 * det, s + i + 4); } g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(k * 1.6, s + 1.2); g.gain.setValueAtTime(k * 1.6, s + t - 1); g.gain.linearRampToValueAtTime(0, s + t); o.connect(f).connect(g).connect(this.out); o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); }; o.start(s); o.stop(s + t + .1); } }
  beep(f = 853, d = .12, v = .05, delay = 0) { if (this.c?.state === 'running') this.tone(f, f, d, v, delay, 'square'); }
  alert() { if (!this.ok('al', 1)) return; for (let i = 0; i < 3; i++) { this.beep(853, .22, .028, i * .3); this.beep(960, .22, .028, i * .3); } }
  rumble(p, t) { this.rb = Math.max(this.rb || 0, p); this.rt = t; }
  roar(v) { this.want.roar = Math.max(this.want.roar, v); } crackle(v) { this.want.fire = Math.max(this.want.fire, v); }
  update(dt, wind, rain, quake) {
    if (!this.ch) return; const t = this.c.currentTime, s = (p, v) => p.setTargetAtTime(v, t, .18), w = clamp((wind - 4) / 70); const gu = .75 + .25 * Math.sin(t * .9) + .15 * Math.sin(t * 2.3);
    s(this.ch.wind.g, .03 + w * .62 * gu); s(this.ch.wind.f, 260 + w * 520 * gu); s(this.ch.howl.g, Math.max(0, w - .22) * .30 * gu); s(this.ch.howl.f, 520 + w * 620 * gu); s(this.ch.rain.g, rain * .17); this.rt = (this.rt || 0) - dt; if (this.rt < 0) this.rb = Math.max(0, (this.rb || 0) - dt * .4);
    s(this.ch.rumble.g, Math.min(1.5, quake * 1.6 + (this.rb || 0) * .35)); s(this.ch.roar.g, this.want.roar * .9 + Math.max(0, w - .5) * .5); s(this.ch.fire.g, this.want.fire * .16 * (.6 + .4 * Math.random())); this.want.roar *= Math.exp(-dt * 2); this.want.fire *= Math.exp(-dt * 2);
  }
}
