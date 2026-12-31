import { el, esc, money } from './dom.js';
import { icon } from './icons.js';
import { gameBus } from '../core/gameBus.js';
import { starRules } from '../data/missions.js';
import { settingsPanel } from './settingsPanel.js';

// Pausa: qué falta para las tres estrellas, las misiones del tramo, ajustes rápidos y salir.
export class PauseSheet {
  constructor(parent) {
    this.parent = parent;
    this.node = null;
  }

  show(s) {
    this.close();
    const rules = starRules.map((r) => `<li class="${r.check({ ...s, lateSeconds: Math.max(0, s.elapsed - s.deadline) }) ? 'yes' : 'no'}">${icon('star')}<div><b>${esc(r.title)}</b><span>${esc(r.hint)}</span></div></li>`).join('');
    const missions = (s.missions || []).map((m) => `<li class="${m.done ? 'yes' : m.failed ? 'no' : ''}">${icon(m.done ? 'check' : m.failed ? 'cross' : 'clock')}<div><b>${esc(m.text)}</b><span>${m.n ? `${m.def.money ? money(m.progress) : m.progress} de ${m.def.money ? money(m.n) : m.n}` : m.failed ? 'Perdida' : 'Se define al llegar'}</span></div></li>`).join('');
    this.node = el('div', 'cover', `
      <div class="card pause-card"><h2>EN PAUSA</h2>
        <div class="acts"><button class="btn main" data-a="pause">${icon('play')} Seguir</button></div>
        <h4>Estrellas del tramo</h4><ul class="rules">${rules}</ul>
        <h4>Misiones</h4><ul class="rules">${missions}</ul>
        <h4>Ajustes</h4><div data-settings></div>
        <div class="acts two"><button class="btn" data-a="restart">${icon('retry')} Empezar de nuevo</button><button class="btn" data-a="quit">${icon('home')} Salir</button></div>
      </div>`);
    this.node.querySelector('[data-settings]').append(settingsPanel({ compact: true }));
    this.node.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => gameBus.emit(`action:${b.dataset.a}`)));
    this.parent.append(this.node);
  }

  close() {
    if (this.node) this.node.remove();
    this.node = null;
  }
}
