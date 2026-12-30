import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { evaluateFare, sectionPrice } from './fareSystem.js';
import { sfx } from '../audio/sfx.js';
import { haptics } from '../core/haptics.js';
import { walkerKey } from '../art/passengerMaker.js';

// Paradas: frenar, abrir, bajar, subir, cobrar y arrancar. También detecta paradas salteadas.
export class StopSystem {
  constructor(scene, state, world, passengers, stress, inspection) {
    this.scene = scene;
    this.state = state;
    this.world = world;
    this.passengers = passengers;
    this.stress = stress;
    this.inspection = inspection;
    this.served = state.route.stops.map(() => false);
    this.queues = state.route.stops.map(() => null);
    this.waitingSprites = state.route.stops.map(() => []);
    this.visit = null;
    this.dockTimer = 0;
    this.boardedTotal = 0;
    this.prepareQueue(0);
    this.prepareQueue(1);
  }

  get stops() {
    return this.state.route.stops;
  }

  prepareQueue(index) {
    if (index >= this.stops.length || this.queues[index]) return;
    const queue = this.passengers.generateQueue(index);
    this.queues[index] = queue;
    const y = this.world.stopYs[index];
    const x0 = tuning.world.roadRight + 8;
    this.waitingSprites[index] = queue.map((p, i) => {
      const key = walkerKey(this.scene, p.look);
      const sprite = this.scene.add.image(x0 + (i % 2) * 9 + 2, y + 18 - Math.floor(i / 2) * 9, key).setDepth(6);
      if (p.type === 'borracho') {
        this.scene.tweens.add({ targets: sprite, x: sprite.x + 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      p.sprite = sprite;
      return sprite;
    });
  }

  // Arranque: el colectivo empieza en la cabecera con las puertas abiertas.
  startDocked(bus) {
    this.beginVisit(0, bus);
  }

  update(dt, bus) {
    const s = this.state;
    const index = s.nextStopIndex;
    if (this.visit) {
      this.updateVisit(dt, bus);
      return;
    }
    if (index >= this.stops.length) return;
    const stopY = this.world.stopYs[index];
    const dy = bus.y - stopY;
    const cfg = tuning.bus;
    // Se puede parar un poco antes o después: lo que cuenta es no pasarse de largo.
    const inRange = Math.abs(dy) < cfg.dockWindow;
    s.docked = inRange && Math.abs(bus.speed) < cfg.dockSpeed;
    s.nearStop = Math.abs(dy) < 260 && dy > -cfg.dockWindow;
    s.stopHint = inRange && !s.docked ? (bus.x < cfg.dockMinX ? 'arrimate' : 'frena') : null;
    s.nextStopNeeded = this.needsStop(index);
    if (s.docked) {
      this.dockTimer += dt;
      if (this.dockTimer >= tuning.boarding.doorOpenDelay) this.beginVisit(index, bus);
    } else {
      this.dockTimer = 0;
    }
    if (dy < -cfg.dockWindow - 10 && !this.served[index]) this.skip(index);
  }

  // ¿Alguien espera o baja en esta parada? Si no, se puede seguir de largo sin castigo.
  needsStop(index) {
    const waiting = (this.queues[index] || []).some((p) => p.type !== 'inspector');
    return waiting || this.state.onboard.some((p) => p.destIndex === index && p.type !== 'inspector') || index === this.stops.length - 1;
  }

  beginVisit(index, bus) {
    const isTerminal = index === this.stops.length - 1;
    this.state.stopIndex = index;
    this.state.doorsOpen = true;
    this.state.boardingDone = false;
    this.state.stopHint = null;
    bus.setDoorsOpen(true);
    sfx.door();
    haptics.pulse(15);
    this.judgeParking(index, bus);
    const alighting = this.passengers.autoAlighting(index, isTerminal);
    this.visit = {
      index,
      isTerminal,
      phase: 'alighting',
      timer: 0,
      alighting,
      queue: this.queues[index] ? [...this.queues[index]] : [],
      current: null,
      sneakTimer: !isTerminal && index > 0 && this.passengers.shouldSneak(index) ? 1.2 : -1,
      boarded: 0,
      dockY: bus.y
    };
    gameBus.emit('stopArrived', { index, stop: this.stops[index], isTerminal });
  }

  // Estacionar mal: lejos del cordón (la gente sube por la calle) o muy corrido de la parada.
  judgeParking(index, bus) {
    if (this.parkingJudged === undefined) this.parkingJudged = {};
    if (this.parkingJudged[index]) return;
    this.parkingJudged[index] = true;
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
    const text = farFromCurb ? 'Paraste lejos del cordón: suben por la calle' : 'Paraste corrido: tuvieron que caminar hasta la puerta';
    this.stress.add(tuning.stress.badParking * (farFromCurb && offMark ? 1.5 : 1), farFromCurb ? 'Lejos del cordón' : 'Lejos de la parada');
    gameBus.emit('toast', { text, tone: 'warn' });
  }

  // Parada perfecta: justo en el cartel, pegado al cordón y sin frenazo. Seguidas forman racha.
  perfectStop() {
    const s = this.state;
    const cfg = tuning.stress;
    s.perfectStreak = (s.perfectStreak || 0) + 1;
    addStat(s, 'perfectStops');
    s.stats.bestStreak = Math.max(s.stats.bestStreak || 0, s.perfectStreak);
    const bonus = cfg.perfectStop + Math.min(4, s.perfectStreak - 1) * cfg.perfectStreakBonus;
    this.stress.relieve(bonus, s.perfectStreak > 1 ? `Parada perfecta x${s.perfectStreak}` : 'Parada perfecta');
    sfx.coin();
    haptics.pattern([12, 30, 18]);
    gameBus.emit('perfectStop', { streak: s.perfectStreak });
  }

  requestAlight(p) {
    if (this.visit && !this.visit.alighting.includes(p)) this.visit.alighting.push(p);
    if (this.visit && this.visit.phase === 'ready') this.visit.phase = 'alighting';
  }

  updateVisit(dt, bus) {
    const v = this.visit;
    const s = this.state;
    const cfg = tuning.bus;
    const left = Math.abs(bus.speed) > cfg.dockSpeed + 6 || Math.abs(bus.y - v.dockY) > 24;
    if (left && !v.isTerminal) {
      this.depart(bus);
      return;
    }
    v.timer -= dt;
    if (v.sneakTimer > 0) {
      v.sneakTimer -= dt;
      if (v.sneakTimer <= 0 && s.onboard.length < cfg.capacity) {
        const colado = this.passengers.createColado(v.index);
        this.passengers.board(colado);
        addStat(s, 'evasions');
        gameBus.emit('toast', { text: '¡Se coló uno por la puerta de atrás!', tone: 'bad' });
        gameBus.emit('passengerSays', { passenger: colado, text: '...', trouble: true });
      }
    }
    if (v.phase === 'alighting') {
      if (v.timer > 0) return;
      const p = v.alighting.shift();
      if (p) {
        this.passengers.remove(p);
        this.walkOff(bus, p);
        if (p.type === 'distraido' && v.isTerminal && p.asleep) gameBus.emit('passengerSays', { passenger: p, text: '¿Terminal? Uh, gracias por despertarme.' });
        v.timer = tuning.boarding.alightTime * (p.slow || 1);
        return;
      }
      if (v.isTerminal) {
        v.phase = 'done';
        this.served[v.index] = true;
        s.boardingDone = true;
        gameBus.emit('legComplete');
        return;
      }
      v.phase = 'boarding';
    }
    if (v.phase === 'boarding') {
      if (s.fareRequest || this.inspection.active) return;
      if (v.timer > 0) return;
      const p = v.queue.shift();
      if (!p) {
        v.phase = 'ready';
        s.boardingDone = true;
        gameBus.emit('boardingDone');
        return;
      }
      if (s.onboard.length >= cfg.capacity) {
        gameBus.emit('toast', { text: 'Colectivo lleno: no entra nadie más.', tone: 'warn' });
        v.queue.unshift(p);
        v.phase = 'ready';
        s.boardingDone = true;
        return;
      }
      this.walkOn(p, bus);
      v.current = p;
      v.timer = tuning.boarding.walkInTime * (p.slow || 1);
      if (p.type === 'inspector') {
        this.passengers.board(p);
        this.inspection.start(p);
        return;
      }
      s.fareRequest = { passenger: p, mode: 'sections', text: p.line.replace('{stop}', this.stops[p.destIndex].name), waited: 0, km: p.km };
      gameBus.emit('fareRequest', s.fareRequest);
    }
  }

  // Respuesta del chofer al pedido de cobro.
  answer(value) {
    const s = this.state;
    const req = s.fareRequest;
    if (!req) return;
    const p = req.passenger;
    if (req.mode === 'sections') {
      const result = evaluateFare(p, value);
      if (result.kind === 'noBalance') {
        sfx.subeError();
        s.fareRequest = { passenger: p, mode: 'noBalance', text: 'Uy, la SUBE dice "saldo insuficiente". ¿Me dejás pasar?', chosen: value, waited: 0 };
        gameBus.emit('fareRequest', s.fareRequest);
        return;
      }
      if (result.kind === 'argue') {
        sfx.complain();
        s.fareRequest = { passenger: p, mode: 'argue', text: '¿¡Cómo que eso!? ¡Si es acá nomás!', chosen: value, waited: 0 };
        gameBus.emit('fareRequest', s.fareRequest);
        return;
      }
      this.charge(p, value, result.kind);
    } else if (req.mode === 'noBalance') {
      if (value === 'pass') {
        p.paid = 'none';
        addStat(s, 'evasions');
        this.finishBoarding(p, 'Gracias, jefe. Sos un capo.');
      } else {
        this.kickOut(p);
      }
    } else if (req.mode === 'argue') {
      if (value === 'insist') {
        this.stress.add(tuning.stress.insistAggressive, `${p.name} se enojó`);
        p.mood = 'angry';
        this.charge(p, req.chosen, req.chosen > p.correctSection ? 'over' : 'ok', true);
      } else {
        const lower = Math.max(0, req.chosen - 1);
        this.charge(p, lower, lower < p.correctSection ? 'under' : 'ok', true);
      }
    }
  }

  charge(p, sectionIndex, kind, quiet = false) {
    const s = this.state;
    const price = sectionPrice(sectionIndex, p.unregistered);
    s.money += price;
    addStat(s, 'fares', price);
    sfx.sube();
    haptics.pulse(10);
    gameBus.emit('money', { amount: price });
    if (kind === 'under') {
      p.paid = 'under';
      addStat(s, 'evasions');
      this.finishBoarding(p, quiet ? 'Así me gusta.' : 'Gracias.', price);
    } else if (kind === 'over') {
      p.paid = 'over';
      addStat(s, 'overcharged');
      this.stress.add(tuning.stress.overcharge, `${p.name}: "me cobraste de más"`);
      if (p.mood !== 'angry') p.mood = 'annoyed';
      this.finishBoarding(p, '¡Eh! Me cobraste de más.', price);
    } else {
      p.paid = 'ok';
      this.finishBoarding(p, null, price);
    }
  }

  kickOut(p) {
    addStat(this.state, 'kicked');
    const extra = p.type === 'agresivo' || p.type === 'borracho' ? 1.6 : 1;
    this.stress.add(tuning.stress.kickOut * extra, `Bajaste a ${p.name}`);
    gameBus.emit('passengerSays', { passenger: p, text: '¡Qué mal tipo! Espero el que viene.', trouble: true });
    if (p.sprite) p.sprite.destroy();
    this.state.fareRequest = null;
    gameBus.emit('fareResolved', { passenger: p, boarded: false });
    if (this.visit) this.visit.timer = 0.2;
  }

  finishBoarding(p, text, price) {
    this.passengers.board(p);
    this.visit.boarded++;
    this.boardedTotal++;
    this.state.fareRequest = null;
    if (text) gameBus.emit('passengerSays', { passenger: p, text });
    gameBus.emit('fareResolved', { passenger: p, boarded: true, price });
    if (p.destIndex === this.state.stopIndex + 1) this.passengers.ringForNext(this.state.stopIndex + 1);
    this.visit.timer = price === undefined ? 0.15 : 0.5;
  }

  depart(bus) {
    const v = this.visit;
    const s = this.state;
    if (s.fareRequest) {
      const p = s.fareRequest.passenger;
      if (p.sprite) p.sprite.destroy();
      s.fareRequest = null;
      gameBus.emit('fareResolved', { passenger: p, boarded: false });
      v.queue.unshift(p);
    }
    const remaining = v.queue.filter((p) => p.type !== 'inspector');
    if (v.phase !== 'ready' || remaining.length > 0) {
      this.stress.add(tuning.stress.leftWithDoorsOpen, 'Arrancaste con gente subiendo');
      haptics.pattern([30, 40, 30]);
      if (remaining.length) {
        addStat(s, 'leftWaiting', remaining.length);
        this.stress.add(remaining.length * tuning.stress.leftPeopleWaiting, `Dejaste ${remaining.length} en la parada`);
      }
    } else {
      this.stress.relieve(tuning.stress.stopServed, 'Parada limpia');
    }
    v.queue.forEach((p) => p.sprite && p.sprite.destroy());
    this.served[v.index] = true;
    this.inspection.onStopPassed(v.index);
    this.passengers.checkForgotten(v.index);
    this.closeVisit(bus, v.index);
  }

  closeVisit(bus, index) {
    const s = this.state;
    s.doorsOpen = false;
    s.docked = false;
    s.boardingDone = true;
    bus.setDoorsOpen(false);
    sfx.door();
    this.visit = null;
    this.dockTimer = 0;
    s.stopIndex = index;
    s.nextStopIndex = index + 1;
    this.passengers.ringForNext(index + 1);
    this.prepareQueue(index + 2);
    gameBus.emit('stopLeft', { index });
  }

  skip(index) {
    const s = this.state;
    const waiting = (this.queues[index] || []).filter((p) => p.type !== 'inspector');
    // Seguir de largo está bien si nadie espera ni baja: el jugador elige para cumplir el horario.
    const getsOff = s.onboard.some((p) => p.destIndex === index && p.type !== 'inspector');
    const empty = !waiting.length && !getsOff;
    if (empty) {
      gameBus.emit('toast', { text: `Nadie en ${this.stops[index].name}: seguiste de largo`, tone: 'good' });
    } else {
      addStat(s, 'skippedStops');
      this.stress.add(tuning.stress.skippedStop, `Te pasaste ${this.stops[index].name}`);
      haptics.pattern([40, 40, 40]);
    }
    if (waiting.length) {
      addStat(s, 'leftWaiting', waiting.length);
      this.stress.add(waiting.length * tuning.stress.leftPeopleWaiting, `Dejaste ${waiting.length} esperando`);
    }
    this.waitingSprites[index].forEach((sp) => sp.destroy());
    this.served[index] = true;
    this.inspection.onStopPassed(index);
    this.passengers.checkForgotten(index);
    s.stopIndex = index;
    s.nextStopIndex = index + 1;
    this.passengers.ringForNext(index + 1);
    this.prepareQueue(index + 2);
    if (!empty) gameBus.emit('stopSkipped', { index });
    else gameBus.emit('stopLeft', { index });
  }

  walkOn(p, bus) {
    if (!p.sprite) return;
    const sprite = p.sprite;
    p.sprite = null;
    this.scene.tweens.add({
      targets: sprite, x: bus.x + 12, y: bus.y - 20, alpha: 0.2, duration: tuning.boarding.walkInTime * 900,
      onComplete: () => sprite.destroy()
    });
  }

  walkOff(bus, p) {
    const key = p && p.look ? walkerKey(this.scene, p.look) : `walker${Phaser.Math.Between(0, 9)}`;
    const sprite = this.scene.add.image(bus.x + 12, bus.y + 8, key).setDepth(6).setAlpha(0.3);
    this.scene.tweens.add({
      targets: sprite, x: tuning.world.roadRight + 20 + Phaser.Math.Between(0, 8), y: bus.y + Phaser.Math.Between(10, 40), alpha: 1,
      duration: 500, onComplete: () => {
        this.scene.tweens.add({ targets: sprite, y: sprite.y + 80, alpha: 0, duration: 2500, onComplete: () => sprite.destroy() });
      }
    });
  }

  progress(busY) {
    return (this.world.stopYs[0] - busY) / tuning.world.stopSpacing;
  }
}
