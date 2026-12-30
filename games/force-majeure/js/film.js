// Force Majeure - turns the show into an MP4 file. Loaded only when somebody asks for a film.
// Produced by Jack Orville Rose Jr.
// A film is drawn one finished frame at a time, so it is smooth and sharp however slow the computer is.
import { Muxer, StreamTarget } from './vendor/mp4-muxer.js';

const nap = ms => new Promise(r => setTimeout(r, ms)), ch = new MessageChannel(); let woke = null; ch.port1.onmessage = () => { const w = woke; woke = null; w?.(); };
const breathe = () => new Promise(r => { woke = r; ch.port2.postMessage(0); }); // lets the page answer clicks, and is not slowed down in a background tab
const even = v => Math.max(2, Math.round(v / 2) * 2);
export const SHAPES = { wide: [16, 9], tall: [9, 16], square: [1, 1] };
export const sizeOf = (short, shape) => { const [a, b] = SHAPES[shape] || SHAPES.wide, k = short / Math.min(a, b); return [even(a * k), even(b * k)]; };
export const canFilm = () => typeof VideoEncoder === 'function' && typeof VideoFrame === 'function';
export const liveType = () => typeof MediaRecorder === 'function' && HTMLCanvasElement.prototype.captureStream ? ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || null : null;
export const rate = (w, h, fps) => Math.round(w * h * 30 * (w * h > 5e6 ? .14 : .2) * (fps > 30 ? 1.6 : 1));

// The first format this browser can really write at this size. H.264 plays everywhere, so it is tried first.
async function pickVideo(w, h, fps) {
  const mb = Math.ceil(w / 16) * Math.ceil(h / 16), L = [[3600, 108e3, '1f'], [5120, 216e3, '20'], [8192, 245760, '28'], [8704, 522240, '2a'], [36864, 983040, '33'], [1e9, 1e12, '34']].find(l => mb <= l[0] && mb * fps <= l[1])[2];
  for (const [kind, codec] of [['avc', 'avc1.6400' + L], ['avc', 'avc1.4d00' + L], ['avc', 'avc1.4200' + L], ['hevc', 'hvc1.1.6.L153.B0'], ['vp9', 'vp09.00.51.08'], ['av1', 'av01.0.12M.08']]) {
    const c = { codec, width: w, height: h, framerate: fps, bitrate: rate(w, h, fps), latencyMode: 'quality', ...(kind === 'avc' ? { avc: { format: 'avc' } } : kind === 'hevc' ? { hevc: { format: 'hevc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return [kind, c]; } catch { /* try the next one */ }
  } return null;
}
async function pickSound() { if (typeof AudioEncoder !== 'function' || typeof OfflineAudioContext !== 'function') return null; for (const [kind, codec] of [['aac', 'mp4a.40.2'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) return [kind, c]; } catch { /* try the next one */ } } return null; }

// Keeps the file as it grows. Big stretches are handed to the browser as blobs, which it can keep on disk instead of in memory.
class Shelf {
  constructor() { this.head = null; this.parts = []; this.buf = []; this.n = 0; this.end = 0; }
  put(d, at) { const c = d.slice(); if (at === this.end) { this.end += c.length; if (!this.head) { this.head = c; return; } if (this.head.length < 4096) { const m = new Uint8Array(this.head.length + c.length); m.set(this.head); m.set(c, this.head.length); this.head = m; return; } this.buf.push(c); this.n += c.length; if (this.n > 1.6e7) this.flush(); } else if (at + c.length <= this.head.length) this.head.set(c, at); else throw new Error('out of order'); }
  flush() { if (this.buf.length) this.parts.push(new Blob(this.buf)); this.buf = []; this.n = 0; }
  done() { this.flush(); return new Blob([this.head, ...this.parts], { type: 'video/mp4' }); }
}

// The name of the disaster and where the camera is, drawn into the picture the way Just watch shows them
class Words {
  constructor(w, h) { this.c = document.createElement('canvas'); this.w = this.c.width = w; this.h = this.c.height = Math.round(h * .5); this.g = this.c.getContext('2d'); this.was = null; const u = this.u = w > h ? Math.min(w, h * 1.4) / 1500 : w / 1000; this.pad = Math.round(46 * u); this.big = Math.round(66 * u); this.sub = Math.round(27 * u); }
  wrap(t, font) { const g = this.g, out = ['']; g.font = font; for (const w of t.split(' ')) { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > this.w - this.pad * 2) out.push(w); else out[out.length - 1] = n; } return out; }
  draw(a, b) {
    if (this.was === a + '\n' + b) return this.c; this.was = a + '\n' + b; const g = this.g, F = 'Overpass, Arial, sans-serif', f1 = `900 ${this.big}px ${F}`, f2 = `600 ${this.sub}px ${F}`, A = a ? this.wrap(a, f1) : [], B = b ? this.wrap(b, f2) : []; g.clearRect(0, 0, this.w, this.h); g.textBaseline = 'alphabetic'; g.fillStyle = '#f7f6f2'; let y = this.h - this.pad;
    const line = (t, f, sp, blur) => { g.font = f; if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = blur * 5; g.fillText(t, this.pad, y); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = blur; g.shadowOffsetY = Math.max(1, blur * .3); g.fillText(t, this.pad, y); g.shadowOffsetY = 0; };
    for (const t of B.reverse()) { line(t, f2, 0, 5 * this.u); y -= this.sub * 1.28; } if (B.length) y -= this.sub * .25; for (const t of A.reverse()) { line(t, f1, -this.big * .03, 7 * this.u); y -= this.big * 1.03; } return this.c;
  }
}

// o: w, h, fps, names, sound   F: { stop, cancel } switches   S: what the game hands over
//   S.canvas, S.frame(dt), S.busy(), S.dark() 0 to 1, S.words() [name, line], S.gone(), S.tape (the sound engine), S.say({ secs, frames, size, fps })
export async function record(o, F, S) {
  const V = await pickVideo(o.w, o.h, o.fps); if (V && o.long) V[1].bitrate = Math.round(V[1].bitrate * .5); if (!V) throw new Error('size'); const A = o.sound ? await pickSound() : null; try { await Promise.all(['900 40px Overpass', '600 20px Overpass'].map(f => document.fonts.load(f))); } catch { /* the fallback font is fine */ }
  const shelf = new Shelf(), mux = new Muxer({ target: new StreamTarget({ onData: (d, at) => shelf.put(d, at) }), video: { codec: V[0], width: o.w, height: o.h, frameRate: o.fps }, ...(A ? { audio: { codec: A[0], numberOfChannels: 2, sampleRate: 48000 } } : {}), fastStart: false }); let bad = null, sent = 0;
  const ve = new VideoEncoder({ output: (c, m) => { try { sent += c.byteLength; mux.addVideoChunk(c, m); } catch (e) { bad ||= e; } }, error: e => { bad ||= e; } }); ve.configure(V[1]);
  const ae = A && new AudioEncoder({ output: (c, m) => { try { sent += c.byteLength; mux.addAudioChunk(c, m); } catch (e) { bad ||= e; } }, error: e => { bad ||= e; } }); ae?.configure(A[1]); let at = 0;
  const pour = async two => { const n = two[0].length; for (let i = 0; i < n; i += 4800) { const m = Math.min(4800, n - i), d = new Float32Array(m * 2); d.set(two[0].subarray(i, i + m)); d.set(two[1].subarray(i, i + m), m); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(at / 48000 * 1e6), data: d }); ae.encode(a); a.close(); at += m; } while (ae.encodeQueueSize > 40 && !bad) await nap(4); };
  const mix = document.createElement('canvas'), g = o.names ? mix.getContext('2d', { alpha: false }) : null, words = o.names ? new Words(o.w, o.h) : null; if (g) { mix.width = o.w; mix.height = o.h; g.imageSmoothingQuality = 'high'; } let n = 0, told = 0, t0 = performance.now(), idle = 0; if (A) S.tape.tapeOn();
  try {
    while (!F.cancel && !F.over) {
      if (S.gone()) throw new Error('card'); if (bad) throw bad; if (S.busy()) { const a = performance.now(); await nap(4); idle += performance.now() - a; continue; }
      if (A) { S.tape.tape.t = n / o.fps; if (S.tape.full) await pour(await S.tape.cut()); } S.frame(1 / o.fps); let src = S.canvas; if (g) { g.globalAlpha = 1; g.drawImage(src, 0, 0, o.w, o.h); const [a, b] = S.words(), k = 1 - S.dark(); if ((a || b) && k > .02) { g.globalAlpha = k; const c = words.draw(a, b); g.drawImage(c, 0, o.h - c.height); } src = mix; }
      const f = new VideoFrame(src, { timestamp: Math.round(n * 1e6 / o.fps), duration: Math.round(1e6 / o.fps), alpha: 'discard' }); ve.encode(f, { keyFrame: n % (o.fps * 2) === 0 }); f.close(); n++; while (ve.encodeQueueSize > 4 && !bad && !F.cancel) await nap(2); await breathe();
      const now = performance.now(); if (now - told > 200) { told = now; S.say({ secs: n / o.fps, size: sent, speed: n / o.fps / Math.max(.2, (now - t0 - idle) / 1000) }); }
    }
    if (F.cancel || !n) return null; if (A) { S.tape.tape.t = n / o.fps; await pour(await S.tape.cut(n / o.fps)); await ae.flush(); } await ve.flush(); if (bad) throw bad; mux.finalize(); return { blob: shelf.done(), secs: n / o.fps, sound: !!A, kind: V[0] };
  } finally { if (A) S.tape.tapeOff(); for (const e of [ve, ae]) if (e && e.state !== 'closed') e.close(); }
}

// Live recording: whatever is on the screen, as it is played
export function live(canvas, tape, o) {
  const type = liveType(), st = canvas.captureStream(o.fps), tap = o.sound ? tape.tap() : null, bits = []; tap?.stream.getAudioTracks().forEach(t => st.addTrack(t)); const rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: rate(canvas.width, canvas.height, o.fps), audioBitsPerSecond: 192000 }), t0 = performance.now(); let end; const done = new Promise((r, j) => { end = r; rec.onerror = e => j(e.error || e); }); rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); };
  rec.onstop = () => { tap?.off(); st.getTracks().forEach(t => t.stop()); end({ blob: new Blob(bits, { type: 'video/mp4' }), secs: (performance.now() - t0) / 1000, sound: !!tap }); }; rec.start(1000); return { stop() { if (rec.state !== 'inactive') rec.stop(); return done; }, done, secs: () => (performance.now() - t0) / 1000 };
}
