// Όλος ο ήχος παράγεται εδώ, χωρίς αρχεία: σπασίματα, κομμάτια που σκάνε κάτω και ένα μπουζούκι που επιταχύνει.

let ctx, master, music;
let muted = false;
const strings = new Map();
let crashes = [], tinks = [];
let tempo = 96, heat = 0, step = 0, nextTime = 0, timer = 0, lastSmash = -99, lastTink = 0;

function buffer(seconds, fill) {
  const rate = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.floor(rate * seconds), rate);
  fill(buf.getChannelData(0), rate);
  return buf;
}

function ceramic(seconds, partials, noise) {
  return buffer(seconds, (out, rate) => {
    for (let k = 0; k < partials; k++) {
      const f = 1500 + Math.random() ** 1.5 * 6500;
      const start = Math.random() ** 3 * seconds * 0.55;
      const decay = 14 + Math.random() * 46;
      const amp = (0.5 + Math.random()) / Math.sqrt(partials);
      for (let i = Math.floor(start * rate); i < out.length; i++) {
        const t = i / rate - start;
        out[i] += Math.sin(6.283 * f * t) * Math.exp(-decay * t) * amp;
      }
    }
    let last = 0;
    for (let i = 0; i < out.length; i++) {
      const white = Math.random() * 2 - 1;
      out[i] = (out[i] + (white - last) * noise * Math.exp((-i / rate) * 26)) * 0.6;
      last = white;
    }
  });
}

// Διπλή χορδή Karplus-Strong
function pluck(midi) {
  if (strings.has(midi)) return strings.get(midi);
  const buf = buffer(1.5, (out, rate) => {
    for (const detune of [0.9985, 1.0015]) {
      const period = Math.round(rate / (440 * 2 ** ((midi - 69) / 12) * detune));
      const line = Float32Array.from({ length: period }, () => Math.random() * 2 - 1);
      for (let i = 0; i < out.length; i++) {
        const j = i % period;
        out[i] += line[j] * 0.45;
        line[j] = (line[j] * 0.52 + line[(j + 1) % period] * 0.48) * 0.9965;
      }
    }
  });
  strings.set(midi, buf);
  return buf;
}

function play(buf, time, gain, out = master, rate = 1) {
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate;
  g.gain.value = gain;
  src.connect(g).connect(out);
  src.start(time);
}

// Δρόμος Χιτζάζ από Ρε. Φράσεις δύο μέτρων, σε όγδοα (null: παύση).
const SCALE = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79];
const PHRASES = [
  [4, null, 4, 5, 4, 3, 2, 3, 4, null, 3, 2, 1, null, 0, null],
  [0, 1, 2, 3, 4, null, 4, null, 5, 4, 3, 2, 3, null, 2, null],
  [7, null, 7, 8, 7, 6, 5, 4, 5, null, 5, 6, 5, 4, 3, 2],
  [4, 5, 4, 3, 2, 3, 2, 1, 0, 2, 1, 1, 0, null, 0, null],
];
const ORDER = [0, 1, 0, 3, 2, 1, 2, 3];
const CHORDS = [[50, 62, 66, 69], [50, 62, 66, 69], [43, 62, 67, 70], [48, 63, 67, 72]];

function schedule() {
  const idle = ctx.currentTime - lastSmash;
  heat = Math.max(0, heat - 0.0012);
  tempo += (96 + heat * 128 - tempo) * 0.02;
  music.gain.setTargetAtTime(idle > 18 ? 0 : 0.5, ctx.currentTime, idle > 18 ? 1.5 : 0.1);
  if (idle > 26) { clearInterval(timer); timer = 0; return; }
  while (nextTime < ctx.currentTime + 0.12) {
    const eighth = 60 / tempo / 2;
    const phrase = PHRASES[ORDER[Math.floor(step / 16) % ORDER.length]];
    const chord = CHORDS[[0, 0, 2, 0, 3, 0, 2, 0][Math.floor(step / 8) % 8]];
    if (step % 2 === 0) play(pluck(chord[0] - (step % 4 ? 5 : 0)), nextTime, 0.5, music);
    else for (const n of chord.slice(1)) play(pluck(n), nextTime + Math.random() * 0.012, 0.13, music);
    const degree = phrase[step % 16];
    if (degree !== null) {
      play(pluck(SCALE[degree] + 12), nextTime, 0.42, music);
      if (heat > 0.45) play(pluck(SCALE[degree] + 12), nextTime + eighth / 2, 0.26, music);
    }
    nextTime += eighth;
    step++;
  }
}

function start() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ctx = new Ctx();
  const limiter = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(limiter).connect(ctx.destination);
  music = ctx.createGain();
  music.connect(master);
  crashes = Array.from({ length: 4 }, () => ceramic(0.9, 26, 0.9));
  tinks = Array.from({ length: 4 }, () => ceramic(0.22, 4, 0.12));
}

export function smashSound(strength = 1) {
  start();
  if (!ctx) return;
  const now = ctx.currentTime;
  play(crashes[Math.floor(Math.random() * crashes.length)], now, 0.75 * strength, master, 0.8 + Math.random() * 0.35);
  lastSmash = now;
  heat = Math.min(1, heat + 0.13);
  if (!timer) { step = 0; nextTime = now + 0.25; timer = setInterval(schedule, 30); }
}

export function tinkSound(speed) {
  if (!ctx || ctx.currentTime - lastTink < 0.035) return;
  lastTink = ctx.currentTime;
  play(tinks[Math.floor(Math.random() * tinks.length)], ctx.currentTime, Math.min(0.3, speed * 0.035), master, 0.8 + Math.random() * 0.9);
}

export function clackSound() {
  if (ctx) play(tinks[0], ctx.currentTime, 0.35, master, 0.45 + Math.random() * 0.1);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03);
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else ctx.resume();
});
