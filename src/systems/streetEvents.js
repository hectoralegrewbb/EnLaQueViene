import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { sfx } from '../audio/sfx.js';

// Sorpresas de la calle: la ambulancia que pide paso y el saludo entre choferes.
export class StreetEvents {
  constructor({ state, rng, traffic, stress }) {
    this.state = state;
    this.rng = rng;
    this.traffic = traffic;
    this.stress = stress;
    this.wait = rng.chance(tuning.events.ambulanceChance) ? rng.range(35, 95) : Infinity;
    this.amb = null;
  }

  update(dt, bus) {
    this.updateAmbulance(dt, bus);
    this.updateGreeting(bus);
  }

  updateAmbulance(dt, bus) {
    if (!this.amb) {
      if (this.state.doorsOpen || bus.speed < 90) return;
      this.wait -= dt;
      if (this.wait > 0) return;
      this.wait = Infinity;
      this.amb = { car: this.traffic.spawnAmbulance(bus), siren: 0, high: false, blocked: 0, scolded: false };
      gameBus.emit('toast', { text: 'Ambulancia atrás: correte de carril', tone: 'warn' });
      return;
    }
    const a = this.amb;
    const car = a.car;
    const behind = car.y - bus.y;
    a.siren -= dt;
    if (a.siren <= 0 && Math.abs(behind) < 700) {
      a.siren = 0.46;
      a.high = !a.high;
      sfx.siren(a.high);
    }
    if (behind > 0 && behind < 210 && Math.abs(car.x - bus.x) < 18) a.blocked += dt;
    if (a.blocked > 5 && !a.scolded) {
      a.scolded = true;
      this.stress.add(5, 'No la dejaste pasar');
      gameBus.emit('toast', { text: 'La ambulancia sigue atrás tuyo', tone: 'bad' });
    }
    if (behind < -120 && !a.passed) {
      a.passed = true;
      if (!a.scolded) {
        addStat(this.state, 'kind');
        this.stress.relieve(5, 'Le diste paso');
        gameBus.emit('toast', { text: 'Le diste paso a la ambulancia', tone: 'good' });
        gameBus.emit('chatter', { topic: 'ambulance' });
      }
    }
    if (!this.traffic.cars.includes(car)) this.amb = null;
  }

  // Otro colectivo cerca: la bocina invita a saludar.
  updateGreeting(bus) {
    const mate = this.traffic.cars.find((c) => c.key === 'bus' && !c.greeted && Math.abs(c.y - bus.y) < 150);
    this.state.canGreet = mate || null;
  }

  // Devuelve true si el bocinazo fue un saludo entre colegas.
  greet() {
    const mate = this.state.canGreet;
    if (!mate) return false;
    mate.greeted = true;
    addStat(this.state, 'waves');
    setTimeout(() => sfx.hornFar(), 420);
    this.stress.relieve(3, 'Saludo entre colegas');
    gameBus.emit('greeted', { car: mate });
    return true;
  }
}
