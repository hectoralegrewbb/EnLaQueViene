import { el } from './dom.js';
import { loadSave, updateSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';
import { gameBus } from '../core/gameBus.js';

// Pantalla completa: el navegador solo la da en respuesta a un toque.
export function goFull(on) {
  if (!document.fullscreenEnabled || on === !!document.fullscreenElement) return;
  const job = on ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen();
  if (job && job.catch) job.catch(() => { /* el navegador no quiso */ });
}

const onOff = [[true, 'Sí'], [false, 'No']];
const options = [
  {
    key: 'drive', label: 'Conducción', values: [['manual', 'Manual'], ['semi', 'Semi'], ['auto', 'Auto']],
    hints: {
      manual: 'Vos acelerás, frenás y elegís carril.',
      semi: 'Anda solo. Vos elegís carril, frenás y lo apurás con el botón verde.',
      auto: 'Maneja solo y vos atendés a la gente. La experiencia y el puntaje rinden menos.'
    },
    apply: (v) => gameBus.emit('driveMode', v)
  },
  { key: 'sound', label: 'Sonido', values: onOff, apply: (v) => { sfx.setMuted(!v); if (!v) radio.off(); } },
  { key: 'haptics', label: 'Vibración', values: onOff, apply: (v) => { haptics.enabled = v; haptics.pulse(20); } },
  { key: 'full', label: 'Pantalla completa', values: onOff, fallback: false, when: () => !!document.fullscreenEnabled, apply: (v) => goFull(v) },
  { key: 'follow', label: 'Freno asistido', hint: 'En semi, acompaña al auto de adelante. Con estacionados, rojos y peatones frenás vos.', values: onOff, fallback: true },
  { key: 'controls', label: 'Dirección', hint: 'Flechas: un toque, un carril. Volante: lo girás vos. Cambia en el próximo viaje.', values: [['lanes', 'Flechas'], ['wheel', 'Volante']], menuOnly: true },
  { key: 'quality', label: 'Calidad', hint: 'Si el celular se calienta o va lento, probá Liviana. Se aplica al volver a entrar.', values: [['auto', 'Automática'], ['low', 'Liviana'], ['high', 'Alta']], menuOnly: true },
  { key: 'allOpen', label: 'Modo tester', hint: 'Abre todas las líneas y todos los tramos para probar.', values: onOff, menuOnly: true }
];

// Ajustes guardados en el navegador. compact: los que se pueden tocar con el viaje en pausa.
export function settingsPanel({ compact = false } = {}) {
  const node = el('div', 'settings');
  options.filter((o) => (!compact || !o.menuOnly) && (!o.when || o.when())).forEach((o) => {
    const value = () => loadSave()[o.key] ?? o.fallback;
    const hint = () => (o.hints ? o.hints[value()] : compact ? '' : o.hint) || '';
    const row = el('div', 'setting', `<div><b>${o.label}</b>${hint() ? `<span>${hint()}</span>` : ''}</div>`);
    const seg = el('div', 'seg');
    const paint = () => {
      [...seg.children].forEach((b, i) => b.classList.toggle('on', o.values[i][0] === value()));
      if (o.hints) row.querySelector('span').textContent = hint();
    };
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
