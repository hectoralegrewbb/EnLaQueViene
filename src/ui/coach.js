import { el } from './dom.js';
import { icon } from './icons.js';
import { gameBus } from '../core/gameBus.js';
import { loadSave, updateSave } from '../core/saveData.js';

// Primer viaje: un consejo por vez, justo cuando hace falta, y se va cuando lo hacés.
// solo: lo que se agrega adelante si el colectivo anda solo (semi y auto).
const steps = {
  pedals: { icon: 'gas', at: 'low', text: 'Mantené apretado el botón verde para andar. Al soltarlo se va frenando solo.', pc: 'Mantené ↑ para andar. Al soltarlo se va frenando solo.', until: ['boost'], seconds: 9 },
  lane: { icon: 'right', at: 'low', solo: 'El colectivo anda solo.', text: 'Tocá las flechas o deslizá el dedo por la calle para cambiar de carril.', pc: 'Con ← y → cambiás de carril.', until: ['laneChange'], seconds: 9 },
  stop: { icon: 'brake', at: 'low', text: 'Se viene la parada. Mantené el freno: la silueta en la calle muestra dónde vas a quedar. Verde es perfecta.', pc: 'Se viene la parada. Mantené ↓: la silueta muestra dónde vas a quedar. Verde es perfecta.', until: ['stopArrived', 'stopSkipped'], seconds: 12 },
  fare: { icon: 'coin', at: 'high', text: 'Mirá los kilómetros y marcá la sección donde entran. Los primeros te los marco yo.', until: ['fareResolved'], seconds: 12 },
  go: { icon: 'doors', at: 'high', text: 'Ya subieron todos. Cerrá las puertas y salí.', until: ['stopLeft'], seconds: 12 },
  red: { icon: 'brake', at: 'high', text: 'Rojo adelante: frená antes de la senda y esperá el verde.', until: ['stopArrived'], seconds: 6 },
  gas: { icon: 'gas', at: 'low', text: '¿Vas atrasado? Mantené apretado el botón verde y recuperás tiempo.', pc: '¿Vas atrasado? Mantené ↑ y recuperás tiempo.', until: ['boost'], seconds: 7 },
  alert: { icon: 'person', at: 'mid', text: 'Cuando alguien da trabajo aparece su cara a la izquierda. Tocala para hablarle.', until: ['action:passenger'], seconds: 9 },
  talk: { icon: 'heart', at: 'high', text: 'Te están hablando. Elegí una respuesta: una buena charla baja el estrés y deja propina.', until: ['talkEnd'], seconds: 9 }
};

export class Coach {
  constructor(parent, touch, isManual) {
    this.parent = parent;
    this.touch = touch;
    this.isManual = isManual;
    this.seen = { ...(loadSave().seen.coach || {}) };
    this.node = null;
    this.current = null;
    this.left = 0;
    this.off = [];
  }

  tell(id) {
    if (this.seen[id] || this.current) return;
    const step = steps[id];
    this.current = id;
    this.left = step.seconds;
    this.node = el('div', `coach ${step.at}`, `${icon(step.icon)}<p>${step.solo && !this.isManual() ? `${step.solo} ` : ''}${!this.touch && step.pc ? step.pc : step.text}</p>`);
    this.parent.append(this.node);
    const done = () => this.finish();
    step.until.forEach((e) => { gameBus.on(e, done); this.off.push(() => gameBus.off(e, done)); });
  }

  update(dt) {
    if (!this.current) return;
    this.left -= dt;
    if (this.left <= 0) this.finish();
  }

  finish() {
    if (!this.current) return;
    this.seen[this.current] = true;
    updateSave((s) => { s.seen.coach = { ...(s.seen.coach || {}), [this.current]: true }; });
    this.clear();
  }

  clear() {
    this.off.forEach((fn) => fn());
    this.off = [];
    if (this.node) this.node.remove();
    this.node = null;
    this.current = null;
  }
}
