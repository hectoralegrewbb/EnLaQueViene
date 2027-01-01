import { viewport } from './viewport.js';
import { loadSave } from './saveData.js';
import { totalStars } from './progress.js';

export const version = '2.2';

let lastTrip = null;

// Guarda lo del último viaje para el informe que mandan los que prueban.
export function noteTrip(trip) {
  lastTrip = trip;
}

// Texto para pegar en un chat: versión, equipo, fluidez y cómo salió el viaje. No lleva datos personales.
export function testReport() {
  const save = loadSave();
  const lines = [
    `En La Que Viene v${version}`,
    `Pantalla ${viewport.width}x${viewport.height} a ${viewport.dpr}x (equipo ${window.devicePixelRatio || 1}x)`,
    `Fluidez: ${viewport.frameMs ? `${Math.round(1000 / viewport.frameMs)} cuadros por segundo` : 'sin medir'}`,
    `Navegador: ${navigator.userAgent}`,
    `Conducción: ${save.drive}, con ${save.controls === 'wheel' ? 'volante' : 'flechas'} · Estrellas: ${totalStars(save)} · Viajes: ${Object.values(save.tramos).reduce((a, t) => a + t.runs, 0)}`
  ];
  if (lastTrip) lines.push(`Último viaje: ${lastTrip}`);
  lines.push('Lo que más me gustó: ', 'Lo que me trabó o me confundió: ');
  return lines.join('\n');
}

// Comparte por el celular o copia al portapapeles. Devuelve qué pudo hacer.
export async function shareText(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch (e) { return 'failed'; }
}
