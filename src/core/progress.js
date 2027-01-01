import { lineCatalog } from '../data/lines.js';
import { careerGoals } from '../data/missions.js';
import { regulars } from '../data/dialogues/regulars.js';
import { tramoKey } from './saveData.js';
import { bonusStations } from '../audio/bonusSongs.js';

const forceOpen = new URLSearchParams(window.location.search).has('todo');

export const allOpen = (save) => forceOpen || !!save.allOpen;

export const totalStars = (save) => Object.values(save.tramos).reduce((a, t) => a + t.stars, 0);

// Una línea se abre con estrellas; el que ya la manejaba antes de esta versión la conserva.
export function lineOpen(save, line) {
  return allOpen(save) || totalStars(save) >= line.stars || !!save.best[line.id] || save.career.lines.includes(line.id);
}

export const tramoDone = (save, line, leg, n) => !!save.tramos[tramoKey(line, leg, n)];

export function tramoOpen(save, line, leg, n) {
  return n === 0 || allOpen(save) || tramoDone(save, line, leg, n - 1) || tramoDone(save, line, leg, n);
}

// Adónde seguir: el tramo de al lado; al final de la ida, la vuelta.
export function nextTramo(line, leg, n, count) {
  if (n + 1 < count) return { line, leg, tramo: n + 1 };
  return { line, leg: leg === 'ida' ? 'vuelta' : 'ida', tramo: 0 };
}

// La próxima línea que falta abrir.
export function nextLine(save) {
  return lineCatalog.filter((l) => !lineOpen(save, l)).sort((a, b) => a.stars - b.stars)[0] || null;
}

export function goalValues(save) {
  const c = save.career;
  return {
    lines: c.lines.length, missions: c.missions, perfect: c.perfect, carried: c.carried, album: save.album.length,
    stories: regulars.filter((r) => (save.regulars[r.id] || 0) >= r.chapters.length).length,
    route60: (c.routes || []).length, streak: save.daily.bestStreak
  };
}

// Números que miran los casetes para desbloquearse.
export function unlockValues(save) {
  const c = save.career;
  return { perfect: c.perfect, missions: c.missions, carried: c.carried, lines: c.lines.length, routes: (c.routes || []).length, stars: totalStars(save) };
}

// Casetes ganados: suenan en la radio del colectivo junto a las tres radios de siempre.
export function unlockedSongs(save) {
  const v = unlockValues(save);
  return bonusStations.filter((st) => allOpen(save) || v[st.need.key] >= st.need.n);
}

// Anota el tramo terminado: estrellas, experiencia, plata y metas de carrera. Devuelve lo nuevo para mostrarlo.
export function recordTrip(save, { route, stats, stars, score, pay, xp, missionsDone, service }) {
  const key = tramoKey(route.lineId, route.leg, route.tramo);
  const starsBefore = totalStars(save);
  const songsBefore = unlockedSongs(save).map((st) => st.id);
  const closed = lineCatalog.filter((l) => !lineOpen(save, l));
  if (!service) {
    const old = save.tramos[key] || { stars: 0, score: 0, runs: 0 };
    save.tramos[key] = { stars: Math.max(old.stars, stars), score: Math.max(old.score, score), runs: old.runs + 1 };
  }
  save.xp += xp;
  save.money += pay;
  const c = save.career;
  if (!service && !c.lines.includes(route.lineId)) c.lines.push(route.lineId);
  c.missions += missionsDone;
  c.perfect += stats.perfectStops;
  c.carried += stats.carried;
  c.routes = c.routes || [];
  const legKey = `${route.lineId}-${route.leg}`;
  const whole = Array.from({ length: route.tramoCount }, (_, n) => tramoDone(save, route.lineId, route.leg, n)).every(Boolean);
  if (whole && !c.routes.includes(legKey)) c.routes.push(legKey);
  const values = goalValues(save);
  const goals = careerGoals.filter((g) => !c.done.includes(g.id) && values[g.id] >= g.target);
  goals.forEach((g) => { c.done.push(g.id); save.xp += g.xp; save.money += g.money; });
  const songs = unlockedSongs(save).filter((st) => !songsBefore.includes(st.id));
  return { newStars: totalStars(save) - starsBefore, lines: closed.filter((l) => lineOpen(save, l)), goals, songs, whole: whole ? legKey : null };
}
