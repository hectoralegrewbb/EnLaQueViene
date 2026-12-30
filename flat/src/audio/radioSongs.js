// Temas chiptune de la radio del colectivo, escritos para En La Que Viene (melodías originales).
// Notación del motor de Iluminary: ver src/audio/chip/chipSong.js.

const cumbia = {
  bpm: 96, gain: 0.5, order: ['a', 'a', 'b', 'a', 'b'], echoFeedback: 0.25, drumVolume: 0.42,
  voices: {
    lead: { wave: 'p25', volume: 0.16, env: 'soft', vibrato: 9, echo: 0.2, wide: 6 },
    bass: { wave: 'triangle', volume: 0.3, env: 'hold', octave: 2, sub: 0.3, pattern: '1:3 .:1 5:2 .:2 1:3 .:1 5:2 .:2' },
    chop: { wave: 'sawtooth', volume: 0.05, env: 'short', octave: 4, filter: 1600, pan: 0.3, pattern: '.:2 *:1 .:1 .:2 *:1 .:1 .:2 *:1 .:1 .:2 *:1 .:1' }
  },
  drums: { k: 'x.......x.......', h: 'x.xxx.xxx.xxx.xx', s: '......x.....x.x.' },
  sections: {
    a: {
      chords: 'Am | Dm | G | C | F | Dm | E7 | E7',
      lead: 'a4:2 c5:2 e5:4 d5:2 c5:2 b4:4 | a4:2 d5:2 f5:4 e5:2 d5:2 a4:4 | b4:2 d5:2 g5:4 f5:2 e5:2 d5:4 | e5:4 c5:4 g4:8 | f5:2 e5:2 f5:4 a5:4 g5:4 | f5:2 e5:2 d5:4 a4:8 | g#4:2 b4:2 d5:4 e5:4 d5:4 | b4:4 g#4:4 e4:8'
    },
    b: {
      chords: 'Am | G | F | E7 | Am | G | F E7 | Am',
      lead: 'e5:3 e5:1 e5:2 d5:2 c5:4 a4:4 | d5:3 d5:1 d5:2 c5:2 b4:4 g4:4 | c5:3 c5:1 c5:2 b4:2 a4:4 f4:4 | g#4:4 b4:4 e5:8 | a5:4 g5:2 e5:2 c5:4 e5:4 | g5:4 f5:2 d5:2 b4:8 | c5:4 a4:4 b4:4 g#4:4 | a4:16'
    }
  }
};

const cuarteto = {
  bpm: 124, gain: 0.5, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.2, drumVolume: 0.4,
  voices: {
    lead: { wave: 'sawtooth', volume: 0.12, env: 'hold', filter: 2300, wide: 8, vibrato: 6, echo: 0.15 },
    bass: { wave: 'triangle', volume: 0.3, env: 'hold', octave: 2, pattern: '1:4 5:4 1:4 5:4' },
    piano: { wave: 'p50', volume: 0.06, env: 'short', octave: 4, pan: -0.25, pattern: '.:2 *:2 .:2 *:2 .:2 *:2 .:2 *:2' }
  },
  drums: { k: 'x...x...x...x...', h: '..x...x...x...x.', s: '....x.......x...' },
  sections: {
    a: {
      chords: 'D | A | Bm | G | D | A | G A | D',
      lead: 'f#5:2 a5:2 f#5:2 e5:2 d5:4 a4:4 | e5:2 g5:2 e5:2 d5:2 c#5:4 a4:4 | d5:2 f#5:2 b5:4 a5:2 f#5:2 d5:4 | e5:4 d5:4 b4:8 | a5:2 f#5:2 a5:2 b5:2 a5:4 f#5:4 | g5:2 e5:2 c#5:4 e5:4 a5:4 | b5:4 a5:4 g5:4 e5:4 | d5:16'
    },
    b: {
      chords: 'Bm | F#m | G | A | Bm | F#m | G A | D',
      lead: 'b5:3 a5:1 f#5:4 d5:4 f#5:4 | a5:3 f#5:1 c#5:4 a4:4 c#5:4 | b4:2 d5:2 g5:4 f#5:2 e5:2 d5:4 | c#5:4 e5:4 a5:8 | b5:4 a5:2 f#5:2 d5:4 f#5:4 | c#6:4 a5:2 f#5:2 c#5:8 | d5:4 b4:4 e5:4 c#5:4 | d5:8 .:8'
    }
  }
};

const rock = {
  bpm: 144, gain: 0.46, order: ['a', 'b', 'a', 'b'], echoFeedback: 0.22, drumVolume: 0.48,
  voices: {
    lead: { wave: 'p25', volume: 0.14, env: 'hold', vibrato: 10, dirt: 0.25, echo: 0.2 },
    guitar: { wave: 'sawtooth', volume: 0.07, env: 'hold', octave: 3, filter: 1800, dirt: 0.55, pan: -0.3, pattern: '1:2 1:2 1:2 1:2 1:2 1:2 1:2 1:2' },
    guitar2: { wave: 'sawtooth', volume: 0.06, env: 'hold', octave: 3, filter: 1800, dirt: 0.55, pan: 0.3, pattern: '5:2 5:2 5:2 5:2 5:2 5:2 5:2 5:2' },
    bass: { wave: 'triangle', volume: 0.28, env: 'hold', octave: 2, pattern: '1:2 1:2 1:2 1:2 1:2 1:2 1:2 1:2' }
  },
  drums: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  sections: {
    a: {
      chords: 'E5 | E5 | C5 | D5 | E5 | E5 | C5 | B5',
      lead: 'e5:4 g5:2 a5:2 b5:6 a5:2 | g5:2 e5:2 d5:4 e5:8 | c5:4 e5:2 g5:2 c6:6 b5:2 | a5:4 f#5:4 d5:8 | e5:2 e5:2 g5:2 b5:2 e6:6 d6:2 | b5:4 a5:4 g5:8 | e5:2 g5:2 c6:4 b5:4 a5:4 | f#5:4 a5:4 b5:8'
    },
    b: {
      chords: 'G5 | D5 | A5 | C5 | G5 | D5 | C5 | B5',
      lead: 'd6:4 b5:4 g5:4 b5:4 | a5:4 f#5:4 d5:8 | e5:2 a5:2 c#6:4 e6:8 | e6:4 d6:2 c6:2 g5:8 | b5:2 d6:2 g6:4 f#6:4 d6:4 | a5:4 f#5:2 a5:2 d6:8 | c6:4 b5:4 a5:4 g5:4 | f#5:4 b5:4 d#6:8'
    }
  }
};

// Radios inventadas del dial del colectivo.
export const stations = [
  { id: 'cumbia', name: 'FM BONDI 98.1', genre: 'CUMBIA', song: cumbia },
  { id: 'cuarteto', name: 'RADIO FERNET 102.3', genre: 'CUARTETO', song: cuarteto },
  { id: 'rock', name: 'ROCK DEL PUENTE 95.5', genre: 'ROCK', song: rock }
];
