// Sonidos chiptune generados por código (sin archivos). Se activan con el primer toque.

let ctx = null;
let master = null;
let engine = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone({ freq = 440, to = null, type = 'square', dur = 0.12, vol = 0.2, delay = 0 }) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.2, delay = 0, high = false }) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + delay;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = high ? 'highpass' : 'lowpass';
  filter.frequency.value = high ? 2500 : 900;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

// Para la música y la radio: comparten el mismo contexto de audio y el volumen general.
export function audioOut() {
  if (!ensure()) return null;
  return { ctx, master, muted };
}

export const sfx = {
  unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
  },
  setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.5;
  },
  isMuted: () => muted,
  engineStart() {
    if (!ensure() || engine) return;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.value = 38;
    osc2.frequency.value = 19;
    gain.gain.value = 0.03;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(master);
    osc.start();
    osc2.start();
    engine = { osc, osc2, gain };
  },
  engineSet(speedRatio, throttle) {
    if (!engine) return;
    const t = ctx.currentTime;
    engine.osc.frequency.setTargetAtTime(38 + speedRatio * 55 + (throttle ? 8 : 0), t, 0.15);
    engine.osc2.frequency.setTargetAtTime(19 + speedRatio * 27, t, 0.15);
    engine.gain.gain.setTargetAtTime(muted ? 0 : 0.025 + speedRatio * 0.025 + (throttle ? 0.01 : 0), t, 0.2);
  },
  engineStop() {
    if (!engine) return;
    engine.osc.stop();
    engine.osc2.stop();
    engine = null;
  },
  horn() {
    tone({ freq: 330, type: 'square', dur: 0.35, vol: 0.12 });
    tone({ freq: 415, type: 'square', dur: 0.35, vol: 0.1 });
  },
  bell() {
    tone({ freq: 1320, type: 'triangle', dur: 0.4, vol: 0.18 });
    tone({ freq: 1760, type: 'triangle', dur: 0.3, vol: 0.08, delay: 0.02 });
  },
  sube() {
    tone({ freq: 1568, type: 'square', dur: 0.09, vol: 0.12 });
    tone({ freq: 2093, type: 'square', dur: 0.12, vol: 0.12, delay: 0.1 });
  },
  subeError() {
    tone({ freq: 330, type: 'square', dur: 0.12, vol: 0.14 });
    tone({ freq: 247, type: 'square', dur: 0.22, vol: 0.14, delay: 0.13 });
  },
  door() {
    noise({ dur: 0.35, vol: 0.12, high: true });
  },
  crash() {
    noise({ dur: 0.4, vol: 0.4 });
    tone({ freq: 120, to: 40, type: 'square', dur: 0.3, vol: 0.2 });
  },
  scrape() {
    noise({ dur: 0.12, vol: 0.1, high: true });
  },
  coin() {
    tone({ freq: 988, type: 'square', dur: 0.06, vol: 0.1 });
    tone({ freq: 1319, type: 'square', dur: 0.12, vol: 0.1, delay: 0.06 });
  },
  whistle() {
    tone({ freq: 2200, to: 2600, type: 'sine', dur: 0.25, vol: 0.15 });
    tone({ freq: 2200, to: 2600, type: 'sine', dur: 0.35, vol: 0.15, delay: 0.3 });
  },
  complain() {
    tone({ freq: 220, to: 180, type: 'sawtooth', dur: 0.18, vol: 0.08 });
  },
  hic() {
    tone({ freq: 520, to: 760, type: 'triangle', dur: 0.08, vol: 0.12 });
  },
  calm() {
    tone({ freq: 523, type: 'triangle', dur: 0.15, vol: 0.1 });
    tone({ freq: 659, type: 'triangle', dur: 0.15, vol: 0.1, delay: 0.12 });
    tone({ freq: 784, type: 'triangle', dur: 0.25, vol: 0.1, delay: 0.24 });
  },
  reverse() {
    tone({ freq: 1500, type: 'square', dur: 0.14, vol: 0.06 });
  },
  thunder() {
    noise({ dur: 1.3, vol: 0.3 });
    tone({ freq: 70, to: 30, type: 'sine', dur: 1.1, vol: 0.22 });
  },
  railBell() {
    tone({ freq: 1180, type: 'triangle', dur: 0.16, vol: 0.1 });
    tone({ freq: 940, type: 'triangle', dur: 0.14, vol: 0.07, delay: 0.16 });
  },
  siren(high) {
    tone({ freq: high ? 960 : 720, type: 'square', dur: 0.42, vol: 0.05 });
  },
  // chillido de gomas
  screech() {
    tone({ freq: 1500, to: 900, type: 'sawtooth', dur: 0.32, vol: 0.05 });
    noise({ dur: 0.35, vol: 0.14, high: true });
  },
  // la bocina de un colega, más lejos
  hornFar() {
    [330, 415].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.16, vol: 0.05, delay: i * 0.18 }));
  },
  // bocina musical del taller: cinco notas propias
  hornSong() {
    [392, 523, 494, 392, 587].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.13, vol: 0.13, delay: i * 0.12 }));
  },
  star(i = 0) {
    [659, 784, 1047].slice(0, 2).forEach((f, k) => tone({ freq: f * (1 + i * 0.12), type: 'triangle', dur: 0.22, vol: 0.18, delay: k * 0.08 }));
  },
  click() {
    tone({ freq: 700, to: 500, type: 'triangle', dur: 0.05, vol: 0.12 });
  },
  lane() {
    noise({ dur: 0.09, vol: 0.05, high: true });
  },
  tick() {
    tone({ freq: 1900, type: 'square', dur: 0.03, vol: 0.05 });
  },
  chat() {
    tone({ freq: 620, type: 'triangle', dur: 0.05, vol: 0.09 });
    tone({ freq: 830, type: 'triangle', dur: 0.06, vol: 0.08, delay: 0.05 });
  },
  sticker() {
    [784, 988, 1175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.12, vol: 0.12, delay: i * 0.07 }));
  },
  heartbeat() {
    tone({ freq: 70, type: 'sine', dur: 0.1, vol: 0.25 });
    tone({ freq: 60, type: 'sine', dur: 0.12, vol: 0.2, delay: 0.16 });
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.16, vol: 0.1, delay: i * 0.12 }));
  },
  fail() {
    [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, type: 'square', dur: 0.2, vol: 0.1, delay: i * 0.16 }));
  }
};
