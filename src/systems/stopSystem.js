import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { evaluateFare, sectionPrice } from './fareSystem.js';
import { StopPeople } from './stopPeople.js';
import { reactions } from '../data/dialogues/boarding.js';
import { sfx } from '../audio/sfx.js';
import { haptics } from '../core/haptics.js';

// Paradas: frenar, abrir, bajar, subir, cobrar y arrancar cuando el chofer lo decide.
export class StopSystem {
  constructor({ scene, state, world, passengers, stress, inspection, rng }) {
    this.scene = scene;
    this.state = state;
    this.world = world;
    this.passengers = passengers;
    this.stress = stress;
    this.inspection = inspection;
    this.rng = rng;
    this.people = new StopPeople(scene, world, rng);
    this.served = this.stops.map(() => false);
    this.queues = this.stops.map(() => null);
    this.judged = {};
    this.visit = null;
    this.dockTimer = 0;
    this.prepareQueue(0);
    this.prepareQueue(1);
    this.refreshNeed();
  }

  get stops() {
    return this.state.route.stops;
  }

  get last() {
    return this.stops.length - 1;
  }

  get isLineEnd() {
    return this.state.route.tramo === this.state.route.tramoCount - 1;
  }

  prepareQueue(index) {
    if (index > this.last || this.queues[index]) return;
    this.queues[index] = this.passengers.generateQueue(index);
    this.people.place(index, this.queues[index]);
  }

  update(dt, bus) {
    if (this.visit) {
      this.updateVisit(dt, bus);
      return;
    }
    const s = this.state;
    const index = s.nextStopIndex;
    if (index > this.last) return;
    const cfg = tuning.bus;
    const dy = bus.y - this.world.stopYs[index];
    // Se puede parar un poco antes o después: lo que cuenta es no pasarse de largo.
    const inRange = Math.abs(dy) < cfg.dockWindow;
    const still = inRange && Math.abs(bus.speed) < cfg.dockSpeed;
    const atCurb = bus.x >= cfg.dockMinX;
    this.stillTime = still ? (this.stillTime || 0) + dt : 0;
    s.docked = still && this.mayOpen(dy, atCurb, bus);
    s.stopDistance = dy;
    s.nearStop = dy < 420 && dy > -cfg.dockWindow;
    s.stopHint = inRange && !s.docked ? (atCurb ? 'frena' : 'arrimate') : null;
    this.dockTimer = s.docked ? this.dockTimer + dt : 0;
    if (this.dockTimer >= tuning.boarding.doorOpenDelay) this.beginVisit(index, bus);
    else if (dy < -cfg.dockWindow - 10 && !this.served[index]) this.skip(index);
  }

  // Cuándo se abren las puertas. En automático, solo arrimado y en la parada. Manejando vos, también si frenaste a propósito
  // un poco corrido o en otro carril (se cobra como mal estacionado); parado por el tránsito o por un rojo, no.
  mayOpen(dy, atCurb, bus) {
    const inPlace = atCurb && Math.abs(dy) < tuning.bus.dockRange;
    if (inPlace) return true;
    if (this.state.autoDrive || this.scene.autoPilot) return atCurb && this.stillTime > 12;
    return bus.footBrake && (atCurb || (this.stillTime > 1.6 && !this.state.redAhead));
  }

  // ¿Alguien espera o baja en la próxima? Si no, se puede seguir de largo sin castigo.
  refreshNeed() {
    const s = this.state;
    const index = s.nextStopIndex;
    if (index > this.last) return;
    s.nextWaiting = (this.queues[index] || []).filter((p) => p.type !== 'inspector').length;
    s.nextAlighting = s.onboard.filter((p) => p.destIndex === index && p.type !== 'inspector').length;
    s.nextStopNeeded = s.nextWaiting + s.nextAlighting > 0 || index === this.last;
  }

  beginVisit(index, bus) {
    const isTerminal = index === this.last;
    const s = this.state;
    s.stopIndex = index;
    s.doorsOpen = true;
    s.boardingDone = false;
    s.stopHint = null;
    s.nearStop = false;
    bus.setDoorsOpen(true);
    sfx.door();
    haptics.pulse(15);
    this.judgeParking(index, bus);
    this.visit = {
      index,
      isTerminal,
      phase: 'alighting',
      timer: 0.1,
      alighting: this.passengers.autoAlighting(index, isTerminal && this.isLineEnd),
      queue: this.queues[index] ? [...this.queues[index]] : [],
      sneakTimer: !isTerminal && index > 0 && this.passengers.shouldSneak(index) ? 1.2 : -1,
      runner: !isTerminal && this.rng.chance(tuning.runner.chance)
    };
    gameBus.emit('stopArrived', { index, stop: this.stops[index], isTerminal });
  }

  // Estacionar mal: lejos del cordón (la gente sube por la calle) o muy corrido de la parada.
  judgeParking(index, bus) {
    if (this.judged[index]) return;
    this.judged[index] = true;
    const cfg = tuning.bus;
    const s = this.state;
    const farFromCurb = bus.x < cfg.dockMinX;
    const offBy = Math.abs(bus.y - this.world.stopYs[index]);
    const offMark = offBy > cfg.dockRange;
    if (!farFromCurb && !offMark) {
      if (offBy <= cfg.perfectRange && bus.sinceHardBrake > 2.5 && !s.autoDrive) this.perfectStop();
      else s.perfectStreak = 0;
      return;
    }
    s.perfectStreak = 0;
    addStat(s, 'badParking');
    this.stress.add(tuning.stress.badParking * (farFromCurb && offMark ? 1.5 : 1), farFromCurb ? 'Lejos del cordón' : 'Lejos de la parada');
    gameBus.emit('toast', { text: farFromCurb ? 'Lejos del cordón: suben por la calle' : 'Paraste corrido: vienen caminando', tone: 'warn' });
  }

  // Parada perfecta: justo en el cartel, pegado al cordón y sin frenazo. Seguidas forman racha.
  perfectStop() {
    const s = this.state;
    const cfg = tuning.stress;
    s.perfectStreak = (s.perfectStreak || 0) + 1;
    addStat(s, 'perfectStops');
    s.stats.bestStreak = Math.max(s.stats.bestStreak, s.perfectStreak);
    const bonus = cfg.perfectStop + Math.min(4, s.perfectStreak - 1) * cfg.perfectStreakBonus;
    this.stress.relieve(bonus, null);
    sfx.coin();
    haptics.pattern([12, 30, 18]);
    gameBus.emit('perfectStop', { streak: s.perfectStreak });
  }

  requestAlight(p) {
    if (!this.visit) return;
    if (!this.visit.alighting.includes(p)) this.visit.alighting.push(p);
    if (this.visit.phase === 'ready') this.visit.phase = 'alighting';
  }

  updateVisit(dt, bus) {
    const v = this.visit;
    v.timer -= dt;
    this.updateSneak(dt, v);
    if (v.phase === 'alighting') this.stepAlighting(v, bus);
    else if (v.phase === 'boarding') this.stepBoarding(v, bus);
    else if (v.phase === 'ready') this.stepReady(dt, v, bus);
  }

  updateSneak(dt, v) {
    if (v.sneakTimer <= 0) return;
    v.sneakTimer -= dt;
    if (v.sneakTimer > 0 || this.state.onboard.length >= tuning.bus.capacity) return;
    const colado = this.passengers.createColado(v.index);
    this.passengers.board(colado);
    addStat(this.state, 'evasions');
    gameBus.emit('toast', { text: '¡Se coló uno por la puerta de atrás!', tone: 'bad' });
  }

  stepAlighting(v, bus) {
    if (v.timer > 0) return;
    const p = v.alighting.shift();
    if (p) {
      this.passengers.remove(p);
      this.people.walkOff(bus, p);
      gameBus.emit('alighted', { passenger: p, index: v.index });
      v.timer = tuning.boarding.alightTime * (p.slow || 1);
      return;
    }
    if (!v.isTerminal) {
      v.phase = 'boarding';
      return;
    }
    v.phase = 'done';
    this.served[v.index] = true;
    this.state.boardingDone = true;
    gameBus.emit('legComplete');
  }

  stepBoarding(v, bus) {
    const s = this.state;
    if (s.fareRequest || this.inspection.active || v.timer > 0) return;
    const p = v.queue[0];
    if (!p || s.onboard.length >= tuning.bus.capacity) {
      if (p) gameBus.emit('toast', { text: 'Colectivo lleno: no entra nadie más', tone: 'warn' });
      this.setReady(v);
      return;
    }
    v.queue.shift();
    this.people.walkOn(p, bus);
    this.people.advance(v.index, v.queue);
    v.timer = tuning.boarding.walkInTime * (p.slow || 1);
    if (p.type === 'inspector') {
      this.passengers.board(p);
      this.inspection.start(p);
      return;
    }
    s.fareRequest = { passenger: p, mode: 'sections', text: p.line.replace('{stop}', p.destName), waited: 0, km: p.km };
    gameBus.emit('fareRequest', s.fareRequest);
  }

  setReady(v) {
    v.phase = 'ready';
    this.state.boardingDone = true;
    gameBus.emit('boardingDone');
    // a veces, justo cuando cerrabas, aparece uno corriendo
    if (v.runner && !v.runnerSeen) {
      v.runnerSeen = true;
      v.runnerTime = tuning.runner.seconds;
      v.runnerPassenger = this.passengers.spawn('normal', v.index, 1);
      v.runnerPassenger.line = `${this.rng.pick(reactions.runnerOn)} Hasta {stop}.`;
      this.people.startRunner(v.index, v.runnerPassenger, tuning.runner.seconds);
      this.state.runner = v.runnerPassenger;
      gameBus.emit('runner', { passenger: v.runnerPassenger });
    }
  }

  stepReady(dt, v) {
    if (!v.runnerTime) return;
    v.runnerTime -= dt;
    if (v.runnerTime > 0) return;
    v.runnerTime = 0;
    const p = v.runnerPassenger;
    this.state.runner = null;
    v.queue.push(p);
    v.phase = 'boarding';
    this.state.boardingDone = false;
    addStat(this.state, 'kind');
    this.stress.relieve(3, 'Lo esperaste');
    gameBus.emit('runnerCaught', { passenger: p });
  }

  // Respuesta del chofer al pedido de cobro.
  answer(value) {
    const s = this.state;
    const req = s.fareRequest;
    if (!req) return;
    const p = req.passenger;
    if (req.mode === 'noBalance') {
      if (value === 'pass') {
        p.paid = 'none';
        addStat(s, 'evasions');
        this.finishBoarding(p, this.rng.pick(reactions.letPass));
      } else this.kickOut(p);
      return;
    }
    if (req.mode === 'argue') {
      if (value === 'insist') {
        this.stress.add(tuning.stress.insistAggressive, `${p.name} se enojó`);
        p.mood = 'angry';
        this.charge(p, req.chosen, req.chosen > p.correctSection ? 'over' : 'ok');
      } else {
        const lower = Math.max(0, req.chosen - 1);
        this.charge(p, lower, lower < p.correctSection ? 'under' : 'ok');
      }
      return;
    }
    const result = evaluateFare(p, value);
    if (result.kind === 'noBalance') {
      sfx.subeError();
      this.ask(p, 'noBalance', 'Uy, la SUBE dice "saldo insuficiente". ¿Me dejás pasar?', value);
    } else if (result.kind === 'argue') {
      sfx.complain();
      this.ask(p, 'argue', '¿¡Cómo que eso!? ¡Si es acá nomás!', value);
    } else this.charge(p, value, result.kind);
  }

  ask(passenger, mode, text, chosen) {
    this.state.fareRequest = { passenger, mode, text, chosen, waited: 0, km: passenger.km };
    gameBus.emit('fareRequest', this.state.fareRequest);
  }

  charge(p, sectionIndex, kind) {
    const s = this.state;
    const price = sectionPrice(sectionIndex, p.unregistered);
    s.money += price;
    addStat(s, 'fares', price);
    sfx.sube();
    haptics.pulse(10);
    gameBus.emit('money', { amount: price });
    p.paid = kind;
    if (kind === 'under') {
      addStat(s, 'evasions');
      this.finishBoarding(p, this.rng.pick(reactions.undercharged), price);
    } else if (kind === 'over') {
      addStat(s, 'overcharged');
      this.stress.add(tuning.stress.overcharge, `${p.name}: "me cobraste de más"`);
      if (p.mood !== 'angry') p.mood = 'annoyed';
      this.finishBoarding(p, this.rng.pick(reactions.overcharged), price);
    } else {
      addStat(s, 'fareCount');
      this.finishBoarding(p, null, price);
    }
  }

  kickOut(p) {
    addStat(this.state, 'kicked');
    this.stress.add(tuning.stress.kickOut, `Bajaste a ${p.name}`);
    this.passengers.say(p, this.rng.pick(reactions.kicked), true);
    this.state.fareRequest = null;
    gameBus.emit('fareResolved', { passenger: p, boarded: false });
    if (this.visit) this.visit.timer = 0.2;
  }

  finishBoarding(p, text, price) {
    this.passengers.board(p);
    this.state.fareRequest = null;
    if (text) this.passengers.say(p, text);
    gameBus.emit('fareResolved', { passenger: p, boarded: true, price });
    if (p.destIndex === this.state.stopIndex + 1) this.passengers.ringForNext(this.state.stopIndex + 1);
    if (this.visit) this.visit.timer = price === undefined ? 0.15 : 0.35;
  }

  // El chofer cierra y arranca. Si todavía suben, el primer toque avisa y el segundo se va igual.
  requestDepart(bus) {
    const v = this.visit;
    if (!v || v.phase === 'done' || v.isTerminal) return false;
    if (v.phase !== 'ready' && !(v.warned && this.scene.time.now - v.warned < 2400)) {
      v.warned = this.scene.time.now;
      gameBus.emit('toast', { text: 'Todavía están subiendo. Tocá de nuevo para irte igual', tone: 'warn' });
      return false;
    }
    this.depart(bus);
    return true;
  }

  depart(bus) {
    const v = this.visit;
    const s = this.state;
    const inHurry = v.phase !== 'ready';
    if (s.fareRequest) {
      const p = s.fareRequest.passenger;
      s.fareRequest = null;
      gameBus.emit('fareResolved', { passenger: p, boarded: false });
      v.queue.unshift(p);
    }
    const remaining = v.queue.filter((p) => p.type !== 'inspector');
    if (inHurry || remaining.length) {
      this.stress.add(tuning.stress.leftWithDoorsOpen, 'Arrancaste con gente subiendo');
      haptics.pattern([30, 40, 30]);
      this.leaveBehind(remaining.length);
    } else this.stress.relieve(tuning.stress.stopServed, null);
    if (v.runnerTime > 0) {
      s.runner = null;
      this.people.stopRunner(v.runnerPassenger);
      this.stress.add(1, 'Lo dejaste corriendo');
      this.passengers.say(v.runnerPassenger, this.rng.pick(reactions.runnerOff), true);
    }
    this.people.clear(v.index);
    s.doorsOpen = false;
    s.docked = false;
    s.boardingDone = true;
    bus.setDoorsOpen(false);
    sfx.door();
    this.visit = null;
    this.dockTimer = 0;
    this.passed(v.index);
    gameBus.emit('stopLeft', { index: v.index });
  }

  leaveBehind(count) {
    if (!count) return;
    addStat(this.state, 'leftWaiting', count);
    this.stress.add(count * tuning.stress.leftPeopleWaiting, `Dejaste ${count} en la parada`);
  }

  passed(index) {
    const s = this.state;
    this.served[index] = true;
    this.inspection.onStopPassed(index);
    this.passengers.checkForgotten(index);
    s.stopIndex = index;
    s.nextStopIndex = index + 1;
    this.passengers.ringForNext(index + 1);
    this.prepareQueue(index + 1);
    this.prepareQueue(index + 2);
    this.refreshNeed();
  }

  // Seguir de largo está bien si nadie espera ni baja: el jugador elige para cumplir el horario.
  skip(index) {
    const s = this.state;
    const waiting = (this.queues[index] || []).filter((p) => p.type !== 'inspector');
    const getsOff = s.onboard.some((p) => p.destIndex === index && p.type !== 'inspector');
    const empty = !waiting.length && !getsOff;
    if (!empty) {
      addStat(s, 'skippedStops');
      this.stress.add(tuning.stress.skippedStop, `Te pasaste ${this.stops[index].name}`);
      haptics.pattern([40, 40, 40]);
      this.leaveBehind(waiting.length);
    }
    this.people.shout(index);
    this.passed(index);
    s.nearStop = false;
    s.stopHint = null;
    gameBus.emit('stopSkipped', { index, empty, waiting: waiting.length });
  }

  destroy() {
    this.people.destroy();
  }
}
