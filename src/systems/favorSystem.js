import { tuning } from '../data/tuning.js';
import { favors } from '../data/dialogues/favors.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { radio } from '../audio/radio.js';

const honkWindow = 6;

// Favores: un pasajero pide algo hasta que se baja (no frenar fuerte, no tocar bocina, llegar rápido...).
// Se cumple o se rompe con lo que pasa en la calle, y se cobra al bajar.
export class FavorSystem {
  constructor({ state, rng, stress, world }) {
    this.state = state;
    this.rng = rng;
    this.stress = stress;
    this.world = world;
    this.active = null;
    this.waitingHonk = null;
    this.used = new Set();
    this.handlers = {
      hardBrake: () => this.breakIf('noBrake'),
      honked: () => this.onHonk(),
      laneChange: () => this.countLane(),
      crash: () => { this.breakIf('noCrash'); this.breakIf('noBrake'); },
      radio: ({ station }) => { if (this.active && this.active.def.kind === 'station' && (!station || station.id !== this.active.def.station)) this.fail(); },
      alighted: ({ passenger }) => { if (this.active && this.active.passenger === passenger) this.settle(); }
    };
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  // Propone un favor a alguien que baja en este tramo, al menos una parada después de la próxima.
  offer() {
    const s = this.state;
    if (this.active) return null;
    const last = s.route.stops.length - 1;
    const riders = s.onboard.filter((p) => p.type === 'normal' && !p.asleep && p.mood !== 'angry' && p.destIndex <= last && p.destIndex >= s.nextStopIndex);
    if (!riders.length) return null;
    const p = this.rng.pick(riders);
    const pool = favors.filter((f) => !this.used.has(f.id) && (f.kind !== 'hurry' || p.destIndex > s.nextStopIndex) && !(f.kind === 'honkAt' && (s.rule.noHonk || s.route.stops[p.destIndex].tags.includes('hospital'))));
    if (!pool.length) return null;
    const def = this.rng.pick(pool);
    this.used.add(def.id);
    return {
      passenger: p, favor: true, seconds: tuning.talk.answerSeconds + 1.5,
      text: def.text.replace('{parada}', p.destName),
      options: [def.yes, def.no],
      onAnswer: (i) => (i === 0 ? this.accept(p, def) : gameBus.emit('passengerSays', { passenger: p, text: def.no[1] }))
    };
  }

  accept(p, def) {
    const s = this.state;
    gameBus.emit('passengerSays', { passenger: p, text: def.yes[1] });
    this.active = { passenger: p, def, failed: false, lanes: 0, dest: p.destName, left: null };
    if (def.kind === 'hurry') {
      // el tiempo sale de los metros que faltan, las paradas del medio y un poco de aire
      const metres = Math.max(300, this.world.stopS[p.destIndex] + s.busY);
      const between = Math.max(0, p.destIndex - s.nextStopIndex);
      this.active.left = Math.round(metres / (tuning.schedule.unitsPerSecond * 1.02) + between * (tuning.schedule.secondsPerStop - 1.5) + 9);
    }
    if (def.kind === 'station' && (!radio.station || radio.station.id !== def.station)) gameBus.emit('action:station', def.station);
    p.favor = true;
    s.favor = this.active;
    gameBus.emit('favor', this.active);
  }

  update(dt) {
    const a = this.active;
    if (a && a.left !== null && !a.failed) {
      a.left -= dt;
      if (a.left <= 0) this.fail();
    }
    if (this.waitingHonk) {
      this.waitingHonk.time -= dt;
      if (this.waitingHonk.time <= 0) {
        const w = this.waitingHonk;
        this.waitingHonk = null;
        this.pay(w.fav, false);
      }
    }
  }

  breakIf(kind) {
    if (this.active && this.active.def.kind === kind) this.fail();
  }

  countLane() {
    const a = this.active;
    if (!a || a.def.kind !== 'lanes') return;
    a.lanes++;
    if (a.lanes > a.def.limit) this.fail();
  }

  fail() {
    if (!this.active || this.active.failed) return;
    this.active.failed = true;
    gameBus.emit('favorBroken', this.active);
  }

  onHonk() {
    this.breakIf('noHonk');
    if (!this.waitingHonk) return;
    const w = this.waitingHonk;
    this.waitingHonk = null;
    this.pay(w.fav, true);
  }

  settle() {
    const a = this.active;
    this.active = null;
    this.state.favor = null;
    a.passenger.favor = false;
    gameBus.emit('favorEnd', a);
    if (a.def.kind === 'honkAt') {
      this.waitingHonk = { fav: a, time: honkWindow };
      gameBus.emit('toast', { text: '¡Ahora! Tocá bocina', tone: 'good' });
      return;
    }
    this.pay(a, !a.failed);
  }

  pay(a, won) {
    gameBus.emit('passengerSays', { passenger: a.passenger, text: won ? a.def.win : a.def.lose });
    if (!won) return;
    addStat(this.state, 'kind');
    addStat(this.state, 'favors');
    this.stress.relieve(5, 'Cumpliste');
    gameBus.emit('tip', { passenger: a.passenger, amount: a.def.tip });
  }

  destroy() {
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.off(e, fn));
  }
}
