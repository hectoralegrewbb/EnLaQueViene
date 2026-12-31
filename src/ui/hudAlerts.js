import { el, esc, faceUrl, press } from './dom.js';
import { gameBus } from '../core/gameBus.js';

const maxChips = 3;

// Caras al costado de los que necesitan atención ya: el colado, el dormido que baja acá, el que grita. Se tocan y listo.
export class HudAlerts {
  constructor(parent, scene) {
    this.scene = scene;
    this.node = el('div', 'alerts');
    parent.append(this.node);
    this.chips = new Map();
  }

  update(s, passengers) {
    const wanted = new Map();
    for (const p of s.onboard) {
      const problem = passengers.problemOf(p);
      if (problem) wanted.set(p, problem);
    }
    if (s.runner) wanted.set(s.runner, { kind: 'runner', label: '¡Viene corriendo!', urgent: true });
    this.chips.forEach((chip, p) => { if (!wanted.has(p) || wanted.get(p).kind !== chip.kind) { chip.node.remove(); this.chips.delete(p); } });
    // primero lo urgente
    [...wanted.entries()].sort((a, b) => (b[1].urgent ? 1 : 0) - (a[1].urgent ? 1 : 0)).forEach(([p, problem]) => {
      if (this.chips.has(p) || this.chips.size >= maxChips) return;
      const node = el('button', `chip${problem.urgent ? ' urgent' : ''}${problem.kind === 'quirk' || problem.kind === 'runner' ? ' soft' : ''}`,
        `<div class="face"><img src="${faceUrl(this.scene, p.look, p.asleep ? 'asleep' : p.mood)}" alt=""></div><span>${esc(problem.label)}</span>`);
      press(node, () => gameBus.emit('action:passenger', p));
      this.node.append(node);
      this.chips.set(p, { node, kind: problem.kind });
    });
  }
}
