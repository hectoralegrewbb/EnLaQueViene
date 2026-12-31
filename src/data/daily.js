import { createRng } from '../core/rng.js';
import { lineCatalog } from './lines.js';

// Servicio del día: el mismo tramo, el mismo clima y la misma regla para todos los que juegan esa fecha.
export const dailyRules = [
  { id: 'pico', name: 'Hora pico', text: 'suben muchos más en cada parada.', crowd: 1.55 },
  { id: 'propinas', name: 'Día generoso', text: 'las propinas valen el doble.', tips: 2 },
  { id: 'bocina', name: 'Bocina rota', text: 'hoy no suena. A frenar.', noHonk: true },
  { id: 'apuro', name: 'Diagrama ajustado', text: 'hay menos tiempo para llegar.', time: 0.92 },
  { id: 'charla', name: 'Día de charla', text: 'todos tienen algo para contarte.', talk: 0.5 },
  { id: 'inspector', name: 'Inspección segura', text: 'el inspector sube sí o sí.', inspector: true },
  { id: 'lluvia', name: 'Alerta por lluvia', text: 'piso mojado todo el viaje.', weather: { time: 'day', sky: 'rain' } },
  { id: 'nocturno', name: 'Servicio nocturno', text: 'de noche y con lluvia.', weather: { time: 'night', sky: 'rain' } },
  { id: 'atardecer', name: 'Sol de frente', text: 'sale de día y llega de noche.', weather: { time: 'dusk', sky: 'sun' } }
];

export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// ?dia=2027-01-05 permite probar el servicio de otra fecha.
export function dailyService(date = new Date()) {
  const key = new URLSearchParams(window.location.search).get('dia') || dayKey(date);
  const seed = Number(key.replace(/-/g, '')) * 7 + 13;
  const rng = createRng(seed);
  for (let i = 0; i < 8; i++) rng.next();
  const line = rng.pick(lineCatalog);
  const leg = rng.chance(0.5) ? 'ida' : 'vuelta';
  const rule = rng.pick(dailyRules);
  return { key, seed, line: line.id, leg, pick: rng.next(), rule, weather: rule.weather || rng.pick([{ time: 'day', sky: 'sun' }, { time: 'day', sky: 'cloud' }, { time: 'dusk', sky: 'sun' }]) };
}

// Entre los tramos de esa línea se elige uno con paradas suficientes para que haya juego.
export function dailyTramo(service, doc) {
  const list = doc.legs[service.leg].tramos.map(([a, b], n) => ({ n, stops: b - a + 1 })).filter((t) => t.stops >= 6);
  return list[Math.floor(service.pick * list.length)].n;
}

// Anota el resultado de hoy y la racha de días seguidos.
export function recordDaily(save, service, score, stars) {
  const d = save.daily;
  const old = d.results[service.key];
  const better = !old || score > old.score;
  if (better) d.results[service.key] = { score, stars };
  if (d.last !== service.key) {
    const yesterday = dayKey(new Date(Date.now() - 864e5));
    d.streak = d.last === yesterday ? d.streak + 1 : 1;
    d.last = service.key;
    d.bestStreak = Math.max(d.bestStreak, d.streak);
  }
  const keys = Object.keys(d.results).sort();
  while (keys.length > 40) delete d.results[keys.shift()];
  return { better, first: !old };
}

// La racha que se muestra: si ayer no se jugó, ya se cortó.
export function currentStreak(save) {
  const d = save.daily;
  return d.last === dayKey() || d.last === dayKey(new Date(Date.now() - 864e5)) ? d.streak : 0;
}
