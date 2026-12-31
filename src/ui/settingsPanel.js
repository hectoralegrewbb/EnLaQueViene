import { el } from './dom.js';
import { loadSave, updateSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';

// Pantalla completa: el navegador solo la da en respuesta a un toque.
export function goFull(on) {
  if (!document.fullscreenEnabled || on === !!document.fullscreenElement) return;
  const job = on ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen();
  if (job && job.catch) job.catch(() => { /* el navegador no quiso */ });
}

const onOff = [[true, 'Sí'], [false, 'No']];
const options = [
  { key: 'sound', label: 'Sonido', values: onOff, apply: (v) => { sfx.setMuted(!v); if (!v) radio.off(); } },
  { key: 'haptics', label: 'Vibración', values: onOff, apply: (v) => { haptics.enabled = v; haptics.pulse(20); } },
  { key: 'full', label: 'Pantalla completa', values: onOff, fallback: false, when: () => !!document.fullscreenEnabled, apply: (v) => goFull(v) },
  { key: 'follow', label: 'Freno asistido', hint: 'Acompaña al auto de adelante. Con estacionados, rojos y peatones frenás vos.', values: onOff, fallback: true },
  { key: 'controls', label: 'Manejo', hint: 'Carriles: un toque, un carril. Volante: lo llevás vos. Cambia en el próximo viaje.', values: [['lanes', 'Carriles'], ['wheel', 'Volante']], menuOnly: true },
  { key: 'quality', label: 'Calidad', hint: 'Si el celular se calienta o va lento, probá Liviana. Se aplica al volver a entrar.', values: [['auto', 'Automática'], ['low', 'Liviana'], ['high', 'Alta']], menuOnly: true },
  { key: 'allOpen', label: 'Modo tester', hint: 'Abre todas las líneas y todos los tramos para probar.', values: onOff, menuOnly: true }
];

// Ajustes guardados en el navegador. compact: los que se pueden tocar con el viaje en pausa.
export function settingsPanel({ compact = false } = {}) {
  const node = el('div', 'settings');
  options.filter((o) => (!compact || !o.menuOnly) && (!o.when || o.when())).forEach((o) => {
    const row = el('div', 'setting', `<div><b>${o.label}</b>${o.hint && !compact ? `<span>${o.hint}</span>` : ''}</div>`);
    const seg = el('div', 'seg');
    const value = () => loadSave()[o.key] ?? o.fallback;
    const paint = () => [...seg.children].forEach((b, i) => b.classList.toggle('on', o.values[i][0] === value()));
    o.values.forEach(([v, text]) => {
      const b = el('button', '', text);
      b.addEventListener('click', () => {
        updateSave((s) => { s[o.key] = v; });
        if (o.apply) o.apply(v);
        sfx.click();
        paint();
      });
      seg.append(b);
    });
    paint();
    row.append(seg);
    node.append(row);
  });
  return node;
}
