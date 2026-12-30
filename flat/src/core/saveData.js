// Progreso del chofer guardado en el navegador: experiencia, nivel y mejor nota por línea.
const key = 'enLaQueViene.save.v1';

export function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && typeof data.xp === 'number') return data;
  } catch (e) { /* guardado roto: se empieza de cero */ }
  return { xp: 0, best: {}, sound: true, haptics: true };
}

export function writeSave(data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* modo privado */ }
}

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

// Título del chofer según nivel (gancho de progresión RPG).
export function rankName(level) {
  const ranks = ['Suplente', 'Chofer de franco', 'Chofer titular', 'Chofer de confianza', 'Leyenda de la línea'];
  return ranks[Math.min(ranks.length - 1, level - 1)];
}
