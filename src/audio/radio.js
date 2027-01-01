import { audioOut } from './sfx.js';
import { compileSong } from './chip/chipSong.js';
import { ChipPlayer } from './chip/chipPlayer.js';
import { makeChipEngine } from './chip/chipEngine.js';
import { stations as baseStations } from './radioSongs.js';

// Radio del colectivo: apagada o una de las tres estaciones. Toca su tema chiptune en loop
// con el reproductor de Iluminary (agenda las notas un poco antes de que suenen).
const tickMs = 90;
const lookAhead = 0.32;
const musicVolume = 0.75;

let engine = null;
let out = null;
let player = null;
let timer = 0;
let index = -1;
const compiled = new Map();
// dial actual: las tres radios de siempre más los casetes ganados
let stations = baseStations;

function ensureOut() {
  const audio = audioOut();
  if (!audio) return null;
  if (!engine) {
    engine = makeChipEngine(audio.ctx);
    out = audio.ctx.createGain();
    out.gain.value = musicVolume;
    out.connect(audio.master);
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio;
}

function stopPlayer() {
  if (player) player.stop(0.3);
  player = null;
  if (timer) clearInterval(timer);
  timer = 0;
}

// Ruidito de dial entre estación y estación.
function tuneNoise(ctx) {
  const len = Math.floor(ctx.sampleRate * 0.18);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.25 * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  src.connect(f).connect(out);
  src.start();
}

export const radio = {
  get stations() {
    return stations;
  },

  // Arma el dial con los casetes que ya se ganaron. Si lo que sonaba ya no está, se apaga.
  setStations(extra = []) {
    const current = this.station;
    stations = [...baseStations, ...extra];
    index = current ? stations.findIndex((st) => st.id === current.id) : -1;
    if (current && index < 0) stopPlayer();
  },

  get index() {
    return index;
  },

  get station() {
    return index >= 0 ? stations[index] : null;
  },

  play(i) {
    const audio = ensureOut();
    stopPlayer();
    index = i;
    if (!audio || i < 0) return;
    tuneNoise(audio.ctx);
    const st = stations[i];
    if (!compiled.has(st.id)) compiled.set(st.id, compileSong(st.song, st.id));
    player = new ChipPlayer(engine, st.song, compiled.get(st.id), out, 0);
    player.start(audio.ctx.currentTime + 0.25);
    timer = setInterval(() => {
      if (player) player.schedule(audio.ctx.currentTime + lookAhead);
    }, tickMs);
    player.schedule(audio.ctx.currentTime + lookAhead);
  },

  // Apagada > cumbia > cuarteto > rock > casetes ganados > apagada.
  next() {
    const i = index + 1 >= stations.length ? -1 : index + 1;
    if (i < 0) this.off();
    else this.play(i);
    return this.station;
  },

  // Deja puesta una radio por su id (cumbia, cuarteto, rock).
  tune(id) {
    const i = stations.findIndex((st) => st.id === id);
    if (i >= 0 && i !== index) this.play(i);
    return this.station;
  },

  off() {
    const audio = ensureOut();
    if (audio && index >= 0) tuneNoise(audio.ctx);
    stopPlayer();
    index = -1;
  }
};
