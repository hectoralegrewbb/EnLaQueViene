import { el, esc, faceUrl } from './dom.js';
import { icon } from './icons.js';
import { gameBus } from '../core/gameBus.js';
import { tuning } from '../data/tuning.js';

const tags = { sneak: 'hide', wake: 'sleep', calm: 'anger', quirk: 'anger' };

// Espejo: los que van adentro, con su destino y su ánimo. El viaje queda en pausa mientras se mira.
export class SeatsSheet {
  constructor(parent, scene) {
    this.parent = parent;
    this.scene = scene;
    this.node = null;
  }

  get open() {
    return !!this.node;
  }

  show(state, passengers) {
    this.close();
    this.state = state;
    this.passengers = passengers;
    this.node = el('div', 'sheet seats', '<h3>Los que van con vos<small></small></h3><div class="grid"></div><button class="btn main" data-close>Seguir manejando</button>');
    this.node.querySelector('[data-close]').addEventListener('click', () => gameBus.emit('action:seats'));
    this.parent.append(this.node);
    this.fill();
  }

  fill() {
    const { state: s, passengers } = this;
    this.node.querySelector('small').textContent = `${s.onboard.length} de ${tuning.bus.capacity} · ${Math.max(0, s.onboard.length - tuning.bus.seats)} parados`;
    const grid = this.node.querySelector('.grid');
    if (!s.onboard.length) { grid.innerHTML = '<p>Todavía no subió nadie. Disfrutá el silencio.</p>'; return; }
    grid.replaceChildren(...s.onboard.map((p) => {
      const problem = passengers.problemOf(p);
      const tag = problem ? tags[problem.kind] : p.asleep ? 'sleep' : p.favor ? 'heart' : '';
      const b = el('button', `seat${problem ? ' alert' : ''}${p.destIndex === s.nextStopIndex ? ' next' : ''}`,
        `${tag ? `<i class="tag">${icon(tag)}</i>` : ''}<img src="${faceUrl(this.scene, p.look, p.asleep ? 'asleep' : p.mood)}" alt=""><b>${esc(p.name)}</b><span>${p.type === 'inspector' ? 'Inspector' : esc(p.destName)}</span>`);
      b.addEventListener('click', () => { gameBus.emit('action:passenger', p); this.fill(); });
      return b;
    }));
  }

  close() {
    if (this.node) this.node.remove();
    this.node = null;
  }
}
