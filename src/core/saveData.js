// Progreso del chofer guardado en el navegador. La v2 suma tramos, plata, taller, álbum, habitués y servicio del día.
const key = 'enLaQueViene.save.v1';

const blank = () => ({
  xp: 0, best: {}, sound: true, haptics: true,
  money: 0, tramos: {}, stars: 0,
  career: { lines: [], missions: 0, perfect: 0, carried: 0, done: [] },
  upgrades: {}, decoOwned: [], decoOn: [], neonOwned: [], neon: '',
  album: [], regulars: {}, seen: {},
  daily: { last: '', streak: 0, bestStreak: 0, results: {} },
  // drive: manual | semi | auto (conducción). controls: lanes | wheel (dirección)
  drive: 'semi', controls: 'lanes', quality: 'auto', allOpen: false, last: null
});

// Lo que es del jugador y no de la partida: sobrevive a una partida nueva.
const ownSettings = ['sound', 'haptics', 'full', 'follow', 'drive', 'controls', 'quality', 'allOpen'];

export function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && typeof data.xp === 'number') return { ...blank(), drive: data.controls === 'wheel' ? 'manual' : 'semi', ...data, career: { ...blank().career, ...data.career }, daily: { ...blank().daily, ...data.daily } };
  } catch (e) { /* guardado roto: se empieza de cero */ }
  return blank();
}

export function writeSave(data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* modo privado */ }
}

// Lee, cambia y guarda en un paso.
export function updateSave(change) {
  const save = loadSave();
  change(save);
  writeSave(save);
  return save;
}

// Partida nueva: se borra todo lo ganado y quedan los ajustes.
export function resetProgress() {
  const old = loadSave();
  const save = blank();
  ownSettings.forEach((k) => { if (old[k] !== undefined) save[k] = old[k]; });
  writeSave(save);
  return save;
}

export const tramoKey = (line, leg, n) => `${line}-${leg}-${n}`;

export function levelFromXp(xp) {
  let level = 1;
  let need = 300;
  let left = xp;
  while (left >= need) {
    left -= need;
    level++;
    need = Math.round(need * 1.35);
  }
  return { level, into: left, need };
}

// Título del chofer según nivel.
export function rankName(level) {
  const ranks = ['Suplente', 'Chofer de franco', 'Chofer titular', 'Chofer de confianza', 'Maestro del freno', 'Dueño de la avenida', 'Leyenda de la línea'];
  return ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 1.5))];
}
