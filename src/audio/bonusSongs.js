// Casetes que se desbloquean jugando: temas chiptune originales escritos para En La Que Viene
// (cumbia, reggaetón y rock). Misma notación que radioSongs.js. Se suman al dial de la radio.

const cumbiaVoices = {
  lead: { wave: 'p25', volume: 0.15, env: 'soft', vibrato: 10, echo: 0.2, wide: 6 },
  bass: { wave: 'triangle', volume: 0.3, env: 'hold', octave: 2, sub: 0.3, pattern: '1:3 .:1 5:2 .:2 1:3 .:1 5:2 .:2' },
  chop: { wave: 'sawtooth', volume: 0.05, env: 'short', octave: 4, filter: 1700, pan: -0.3, pattern: '.:2 *:1 .:1 .:2 *:1 .:1 .:2 *:1 .:1 .:2 *:1 .:1' }
};
const cumbiaDrums = { k: 'x.......x.......', r: 'x.xxx.xxx.xxx.xx', s: '....x.......x...' };

const cumbiaSemaforo = {
  bpm: 98, gain: 0.5, order: ['a', 'a', 'b', 'a', 'b'], echoFeedback: 0.25, drumVolume: 0.42,
  voices: cumbiaVoices,
  drums: cumbiaDrums,
  sections: {
    a: {
      chords: 'Dm | Dm | C | C | Bb | C | A7 | Dm',
      lead: 'd5:2 f5:2 a5:4 g5:2 f5:2 e5:4 | f5:2 e5:2 d5:4 a4:8 | c5:2 e5:2 g5:4 f5:2 e5:2 c5:4 | e5:2 d5:2 c5:4 g4:8 | bb4:2 d5:2 f5:4 bb5:4 a5:4 | g5:2 f5:2 e5:2 c5:2 e5:4 g5:4 | a5:3 g5:1 f5:2 e5:2 c#5:4 a4:4 | d5:4 f5:2 e5:2 d5:8'
    },
    b: {
      chords: 'Bb | C | Am | Dm | Gm | C | A7 | A7',
      lead: 'f5:4 f5:2 g5:2 a5:4 f5:4 | e5:4 e5:2 f5:2 g5:4 e5:4 | c5:2 e5:2 a5:4 g5:2 e5:2 c5:4 | d5:2 f5:2 a5:4 d6:8 | bb5:2 a5:2 g5:4 d5:4 g5:4 | g5:2 f5:2 e5:4 c5:4 e5:4 | c#5:2 e5:2 a5:4 g5:2 f5:2 e5:4 | a5:4 g5:2 f5:2 e5:4 c#5:4'
    }
  }
};

const cumbiaSube = {
  bpm: 100, gain: 0.5, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.22, drumVolume: 0.42,
  voices: { ...cumbiaVoices, lead: { wave: 'p50', volume: 0.12, env: 'soft', vibrato: 12, echo: 0.18, wide: 8 } },
  drums: cumbiaDrums,
  sections: {
    a: {
      chords: 'G | D | Em | C | G | D | C D | G',
      lead: 'b4:2 d5:2 g5:4 f#5:2 e5:2 d5:4 | a4:2 d5:2 f#5:4 e5:2 d5:2 a4:4 | g4:2 b4:2 e5:4 d5:2 b4:2 g4:4 | e5:4 g5:4 c5:8 | d5:2 g5:2 b5:4 a5:2 g5:2 d5:4 | f#5:2 a5:2 d6:4 c6:2 a5:2 f#5:4 | e5:2 g5:2 c6:4 a5:4 f#5:4 | g5:4 d5:4 g5:8'
    },
    b: {
      chords: 'C | D | Bm | Em | Am | D | G | G',
      lead: 'e5:3 e5:1 g5:4 c6:4 g5:4 | f#5:3 f#5:1 a5:4 d6:4 a5:4 | b5:2 a5:2 f#5:4 d5:4 f#5:4 | g5:2 f#5:2 e5:4 b4:8 | c5:2 e5:2 a5:4 g5:2 e5:2 c5:4 | d5:2 f#5:2 a5:4 c6:4 f#5:4 | g5:4 b5:4 d6:4 b5:4 | g5:12 .:4'
    }
  }
};

// reggaetón: bombo parejo, el "dembow" en palmas y caja, bajo en tresillo
const reggaetonVoices = {
  lead: { wave: 'p12', volume: 0.15, env: 'short', echo: 0.28, wide: 5 },
  pad: { wave: 'triangle', volume: 0.07, env: 'hold', octave: 4, pan: 0.2, pattern: '*:16' },
  bass: { wave: 'sawtooth', volume: 0.16, env: 'hold', octave: 2, filter: 420, sub: 0.5, pattern: '1:3 1:3 1:2 1:3 1:3 1:2' }
};
const dembow = { K: 'x...x...x...x...', p: '...x..x....x..x.', s: '...x..x....x..x.', h: '..x...x...x...x.' };

const perreoParada = {
  bpm: 92, gain: 0.5, order: ['a', 'a', 'b', 'a', 'b'], echoFeedback: 0.3, drumVolume: 0.46,
  voices: reggaetonVoices,
  drums: dembow,
  sections: {
    a: {
      chords: 'Am | F | C | G | Am | F | C | G',
      lead: 'e5:3 e5:3 c5:2 a4:4 c5:4 | c5:3 c5:3 a4:2 f4:4 a4:4 | g5:3 g5:3 e5:2 c5:4 e5:4 | d5:3 b4:3 g4:2 b4:4 d5:4 | a5:2 g5:2 e5:4 .:2 e5:2 g5:2 a5:2 | c6:2 a5:2 f5:4 .:2 f5:2 a5:2 c6:2 | b5:2 g5:2 e5:2 g5:2 c6:4 b5:4 | g5:4 d5:4 b4:8'
    },
    b: {
      chords: 'F | G | Am | Am | F | G | E7 | E7',
      lead: 'a5:4 c6:4 a5:2 g5:2 f5:4 | g5:4 b5:4 g5:2 f5:2 d5:4 | e5:2 a5:2 c6:4 b5:2 a5:2 e5:4 | a5:8 .:8 | f5:2 a5:2 c6:2 a5:2 f5:2 a5:2 c6:4 | g5:2 b5:2 d6:2 b5:2 g5:2 b5:2 d6:4 | e6:4 d6:2 b5:2 g#5:4 e5:4 | e5:8 g#5:4 b5:4'
    }
  }
};

const dembowConurbano = {
  bpm: 94, gain: 0.5, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.3, drumVolume: 0.46,
  voices: { ...reggaetonVoices, lead: { wave: 'p25', volume: 0.13, env: 'short', echo: 0.3, vibrato: 6, wide: 7 } },
  drums: dembow,
  sections: {
    a: {
      chords: 'Em | C | G | D | Em | C | G | D',
      lead: 'b4:2 e5:2 g5:2 e5:2 b5:4 a5:4 | g5:2 e5:2 c5:4 e5:4 g5:4 | d5:3 d5:3 g5:2 b5:4 d6:4 | c6:2 b5:2 a5:4 f#5:8 | e6:3 d6:3 b5:2 g5:4 b5:4 | c6:3 b5:3 g5:2 e5:4 g5:4 | b5:2 a5:2 g5:2 a5:2 b5:4 d6:4 | a5:4 f#5:4 d5:8'
    },
    b: {
      chords: 'C | D | Em | Em | C | D | B7 | B7',
      lead: 'g5:4 .:2 g5:2 e5:4 c5:4 | a5:4 .:2 a5:2 f#5:4 d5:4 | b5:2 g5:2 e5:2 g5:2 b5:4 e6:4 | e6:8 .:8 | e5:2 g5:2 c6:2 g5:2 e5:2 g5:2 c6:4 | f#5:2 a5:2 d6:2 a5:2 f#5:2 a5:2 d6:4 | d#6:4 b5:4 f#5:4 a5:4 | b5:12 .:4'
    }
  }
};

const rockVoices = {
  lead: { wave: 'p25', volume: 0.14, env: 'hold', vibrato: 10, dirt: 0.25, echo: 0.2 },
  guitar: { wave: 'sawtooth', volume: 0.07, env: 'hold', octave: 3, filter: 1800, dirt: 0.55, pan: -0.3, pattern: '1:2 1:2 1:2 1:2 1:2 1:2 1:2 1:2' },
  guitar2: { wave: 'sawtooth', volume: 0.06, env: 'hold', octave: 3, filter: 1800, dirt: 0.55, pan: 0.3, pattern: '5:2 5:2 5:2 5:2 5:2 5:2 5:2 5:2' },
  bass: { wave: 'triangle', volume: 0.28, env: 'hold', octave: 2, pattern: '1:2 1:2 1:2 1:2 1:2 1:2 1:2 1:2' }
};

const rockUltimoBondi = {
  bpm: 150, gain: 0.46, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.22, drumVolume: 0.48,
  voices: rockVoices,
  drums: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  sections: {
    a: {
      chords: 'A5 | A5 | D5 | E5 | A5 | A5 | F5 | G5',
      lead: 'a4:2 c5:2 e5:4 a5:4 e5:4 | g5:2 e5:2 d5:2 c5:2 a4:8 | d5:2 f#5:2 a5:4 d6:4 a5:4 | e5:4 g#5:4 b5:8 | a5:2 a5:2 c6:2 a5:2 e6:4 d6:4 | c6:2 a5:2 g5:2 e5:2 a5:8 | f5:2 a5:2 c6:4 f5:4 a5:4 | g5:2 b5:2 d6:4 b5:4 g5:4'
    },
    b: {
      chords: 'D5 | A5 | E5 | F#5 | D5 | A5 | E5 | E5',
      lead: 'f#5:4 a5:4 d6:8 | c#6:4 a5:4 e5:8 | b5:2 g#5:2 e5:4 b5:4 e6:4 | f#5:2 a5:2 c#6:4 f#6:8 | d6:4 c#6:2 b5:2 a5:4 f#5:4 | e5:2 a5:2 c#6:4 e6:4 c#6:4 | b5:4 e6:4 d6:4 b5:4 | g#5:4 b5:4 e6:8'
    }
  }
};

const rockCabecera = {
  bpm: 132, gain: 0.46, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.2, drumVolume: 0.5,
  voices: { ...rockVoices, lead: { wave: 'p50', volume: 0.12, env: 'hold', vibrato: 8, dirt: 0.35, echo: 0.18, wide: 6 } },
  drums: { k: 'x.......x.x.....', s: '....x.......x...', o: 'x...x...x...x...' },
  sections: {
    a: {
      chords: 'Em | G | D | A | Em | G | D | B',
      lead: 'e5:2 e5:2 g5:2 e5:2 b5:4 g5:4 | d5:2 g5:2 b5:4 d6:4 b5:4 | a5:2 f#5:2 d5:4 f#5:4 a5:4 | c#6:4 a5:4 e5:8 | b5:2 b5:2 e6:2 b5:2 g5:4 e5:4 | d6:4 b5:4 g5:8 | f#5:2 a5:2 d6:4 a5:4 f#5:4 | d#5:4 f#5:4 b5:8'
    },
    b: {
      chords: 'C | G | D | Em | C | G | B | B',
      lead: 'g5:4 e5:4 c5:4 e5:4 | d5:4 g5:4 b5:8 | a5:4 d6:4 f#5:8 | g5:2 f#5:2 e5:4 b4:8 | c6:2 b5:2 g5:2 e5:2 c6:4 e6:4 | d6:2 b5:2 g5:2 d5:2 g5:4 b5:4 | f#5:2 b5:2 d#6:4 f#6:8 | b5:16'
    }
  }
};

// Cada casete: qué tema es y qué hay que hacer para ganarlo (need mira los números de progress.unlockValues).
export const bonusStations = [
  { id: 'semaforo', name: 'CUMBIA DEL SEMÁFORO', genre: 'CUMBIA', talk: 'radioCumbia', song: cumbiaSemaforo, need: { key: 'perfect', n: 10, text: 'Hacé 10 paradas perfectas' } },
  { id: 'perreo', name: 'PERREO EN LA PARADA', genre: 'REGGAETÓN', talk: 'radioReggaeton', song: perreoParada, need: { key: 'missions', n: 5, text: 'Cumplí 5 misiones' } },
  { id: 'ultimoBondi', name: 'ROCK DEL ÚLTIMO BONDI', genre: 'ROCK', talk: 'radioRock', song: rockUltimoBondi, need: { key: 'stars', n: 10, text: 'Juntá 10 estrellas' } },
  { id: 'sube', name: 'CUMBIA DE LA SUBE', genre: 'CUMBIA', talk: 'radioCumbia', song: cumbiaSube, need: { key: 'carried', n: 250, text: 'Llevá 250 pasajeros' } },
  { id: 'conurbano', name: 'DEMBOW DEL CONURBANO', genre: 'REGGAETÓN', talk: 'radioReggaeton', song: dembowConurbano, need: { key: 'lines', n: 3, text: 'Manejá 3 líneas distintas' } },
  { id: 'cabecera', name: 'ROCK DE LA CABECERA', genre: 'ROCK', talk: 'radioRock', song: rockCabecera, need: { key: 'routes', n: 1, text: 'Completá la ida entera de una línea' } }
];
