import { tuning } from '../data/tuning.js';
import { passengerTypes, passengerWeights, firstNames } from '../data/passengerTypes.js';
import { placeTags } from '../data/lines.js';
import { createLook } from '../art/peopleArt.js';
import { gameBus } from '../core/gameBus.js';
import { createRng } from '../core/rng.js';
import { addStat } from '../core/runState.js';
import { correctSectionIndex, sectionPrice } from './fareSystem.js';
import { sfx } from '../audio/sfx.js';

let nextId = 1;

// Pasajeros: quién sube en cada parada, adónde va y qué hace arriba del colectivo.
export class PassengerSystem {
  constructor(state, rng, stress) {
    this.state = state;
    this.rng = rng;
    // azar aparte para las caras: no cambia quién sube ni adónde va
    this.lookRng = createRng(rng.int(1, 1e9));
    this.stress = stress;
    this.script = this.buildScript();
  }

  // Eventos garantizados para que el primer recorrido muestre cada sistema.
  buildScript() {
    const last = this.state.route.stops.length - 1;
    if (this.state.leg === 'ida') {
      return { agresivo: 1, borracho: 2, colado: 5, inspector: this.rng.int(6, 8) };
    }
    return { colado: 1, borracho: this.rng.int(2, 3), agresivo: this.rng.int(4, 5), inspector: this.rng.int(5, Math.min(7, last - 1)) };
  }

  create(type, boardIndex, destIndex) {
    const def = passengerTypes[type];
    const look = createLook(this.lookRng, type);
    return {
      id: nextId++,
      type,
      def,
      look,
      name: this.rng.pick(firstNames),
      boardIndex,
      destIndex,
      noBalanceRoll: this.rng.chance(def.noBalance),
      unregistered: this.rng.chance(tuning.fare.unregisteredChance),
      km: this.state.route.kmAt[destIndex] - this.state.route.kmAt[boardIndex],
      paid: 'pending',
      mood: type !== 'inspector' && this.state.weatherMoodRoll ? this.state.weatherMoodRoll() : 'ok',
      calm: 0,
      behaviorTimer: def.onboard ? this.rng.range(...def.onboard.every) : 0,
      asleep: false,
      sleepTimer: type === 'distraido' ? this.rng.range(5, 9) : 0,
      rang: false,
      flagged: false,
      leaveNext: false,
      line: this.rng.pick(def.lines)
    };
  }

  pickDestination(boardIndex, minAhead = 1) {
    const stops = this.state.route.stops;
    const weights = {};
    for (let i = boardIndex + minAhead; i < stops.length; i++) {
      const distance = i - boardIndex;
      let w = distance <= 6 ? 7 - distance * 0.6 : 2;
      stops[i].tags.forEach((tag) => { w *= (placeTags[tag]?.crowd || 1) * 0.5 + 0.5; });
      weights[i] = w;
    }
    if (Object.keys(weights).length === 0) return stops.length - 1;
    return Number(this.rng.weighted(weights));
  }

  // Cola de gente esperando en una parada.
  generateQueue(stopIndex) {
    const stops = this.state.route.stops;
    if (stopIndex >= stops.length - 1) return [];
    const stop = stops[stopIndex];
    let crowd = 1;
    let drunk = 0;
    let aggressive = 0;
    stop.tags.forEach((tag) => {
      const t = placeTags[tag];
      if (!t) return;
      crowd *= t.crowd || 1;
      drunk = Math.max(drunk, t.drunk || 0);
      aggressive = Math.max(aggressive, t.aggressive || 0);
    });
    const room = tuning.bus.capacity - this.state.onboard.length;
    const count = Math.max(0, Math.min(room, Math.round(this.rng.range(1.5, 3.4) * crowd * (this.state.crowdBoost || 1) * (this.state.weatherCrowd || 1))));
    const queue = [];
    for (let i = 0; i < count; i++) {
      const weights = { ...passengerWeights, borracho: drunk * 20 + (this.state.weatherDrunk || 0), agresivo: passengerWeights.agresivo + aggressive * 30 };
      let type = this.rng.weighted(weights);
      if (type === 'borracho' && this.countType('borracho') > 0) type = 'normal';
      queue.push(this.create(type, stopIndex, this.pickDestination(stopIndex, type === 'distraido' ? 2 : 1)));
    }
    const forced = Object.entries(this.script).filter(([, idx]) => idx === stopIndex).map(([type]) => type);
    forced.forEach((type) => {
      if (type === 'colado') return; // el colado entra por atrás, no hace la cola
      if (type === 'inspector') {
        queue.push(this.create('inspector', stopIndex, Math.min(stopIndex + 1, stops.length - 1)));
        return;
      }
      queue.unshift(this.create(type, stopIndex, this.pickDestination(stopIndex, 2)));
    });
    return queue;
  }

  shouldSneak(stopIndex) {
    const stop = this.state.route.stops[stopIndex];
    if (this.script.colado === stopIndex) return true;
    const shops = stop.tags.includes('shops') ? placeTags.shops.colado : 0.08;
    return this.rng.chance(shops);
  }

  createColado(stopIndex) {
    const p = this.create('colado', stopIndex, this.pickDestination(stopIndex, 1));
    p.unregistered = false;
    p.paid = 'none';
    p.flagged = true;
    return p;
  }

  countType(type) {
    return this.state.onboard.filter((p) => p.type === type).length;
  }

  board(passenger) {
    this.state.onboard.push(passenger);
    if (passenger.type !== 'inspector') addStat(this.state, 'carried');
  }

  remove(passenger) {
    this.state.onboard = this.state.onboard.filter((p) => p !== passenger);
  }

  isStanding(passenger) {
    return this.state.onboard.indexOf(passenger) >= tuning.bus.seats;
  }

  // Quiénes se bajan solos al abrir la puerta en esta parada.
  autoAlighting(stopIndex, isTerminal) {
    return this.state.onboard.filter((p) => {
      if (isTerminal) return true;
      if (p.leaveNext) return true;
      if (p.destIndex !== stopIndex) return false;
      return !p.asleep;
    });
  }

  // Al salir de una parada: los que tenían que bajar y no bajaron quedaron olvidados.
  checkForgotten(stopIndex) {
    const forgotten = this.state.onboard.filter((p) => p.destIndex === stopIndex && p.type !== 'inspector');
    forgotten.forEach((p) => {
      p.mood = 'angry';
      p.asleep = false;
      p.leaveNext = true;
      p.destIndex = stopIndex + 1;
      addStat(this.state, 'forgotten');
      this.stress.add(tuning.stress.forgotPassenger, `Te olvidaste a ${p.name}`);
      gameBus.emit('passengerSays', { passenger: p, text: '¡Era acá! ¡Me pasé!' });
    });
    return forgotten;
  }

  // Timbre: los que bajan en la próxima parada avisan.
  ringForNext(nextIndex) {
    this.state.onboard.forEach((p) => {
      if (p.destIndex === nextIndex && p.def.ringsBell && !p.rang && p.type !== 'colado') {
        p.rang = true;
        gameBus.emit('bell', { passenger: p });
      }
    });
  }

  update(dt, ctx) {
    for (const p of this.state.onboard) {
      p.calm = Math.max(0, p.calm - dt);
      if (p.type === 'distraido' && !p.asleep) {
        p.sleepTimer -= dt;
        if (p.sleepTimer <= 0) {
          p.asleep = true;
          p.mood = 'asleep';
        }
      }
      const behavior = p.def.onboard;
      if (!behavior || p.calm > 0) continue;
      p.behaviorTimer -= dt;
      if (p.behaviorTimer > 0) continue;
      p.behaviorTimer = this.rng.range(...behavior.every);
      this.misbehave(p, behavior, ctx);
    }
  }

  misbehave(p, behavior, ctx) {
    if (p.type === 'borracho') {
      const lines = ['¡Y dale alegría, alegría a mi corazón!', '¿Me prestás el volante, maestro?', 'Hic... ¿ya llegamos?', '¡Chofer, sos mi ídolo!'];
      sfx.hic();
      gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(lines), trouble: true });
      this.stress.add(behavior.stress, `${p.name} está pasado`);
      p.mood = 'annoyed';
    } else if (p.type === 'agresivo') {
      const lines = ['¡Dale que no llego!', '¿Aprendiste a manejar ayer?', '¡Esto es una vergüenza!'];
      gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(lines), trouble: true });
      this.stress.add(behavior.stress, `${p.name} te grita`);
      p.mood = 'angry';
    }
    ctx?.onMisbehave?.(p);
  }

  onHardBrake() {
    let complaints = 0;
    this.state.onboard.forEach((p) => {
      if (p.type === 'borracho') {
        gameBus.emit('passengerSays', { passenger: p, text: '¡Uuuh! Me fui al piso...', trouble: true });
        p.calm = 0;
        p.behaviorTimer = Math.min(p.behaviorTimer, 2);
        complaints++;
      } else if (p.type === 'agresivo' && p.calm <= 0) {
        p.mood = 'angry';
        this.stress.add(p.def.onboard.onHardBrake, `${p.name} se golpeó`);
        gameBus.emit('passengerSays', { passenger: p, text: '¡Pero frená despacio!', trouble: true });
      } else if (this.isStanding(p) && this.rng.chance(0.35)) {
        p.mood = 'annoyed';
        complaints++;
      }
    });
    if (complaints) sfx.complain();
    return complaints;
  }

  onCrash() {
    this.state.onboard.forEach((p) => {
      if (p.type !== 'inspector') p.mood = p.type === 'agresivo' ? 'angry' : 'annoyed';
      if (p.asleep) { p.asleep = false; p.sleepTimer = this.rng.range(4, 7); }
    });
  }

  // Tocar a un pasajero en el panel del interior.
  interact(p, ctx) {
    if (p.type === 'colado' && p.flagged) {
      p.flagged = false;
      if (this.rng.chance(0.55)) {
        const price = sectionPrice(correctSectionIndex(p.km), p.unregistered);
        p.paid = 'ok';
        this.state.money += price;
        sfx.sube();
        gameBus.emit('passengerSays', { passenger: p, text: 'Uh, bueno... ahí apoyo la SUBE.' });
        gameBus.emit('money', { amount: price });
      } else {
        p.leaveNext = true;
        p.mood = 'angry';
        gameBus.emit('passengerSays', { passenger: p, text: 'Ufa... me bajo en la próxima.' });
      }
      return true;
    }
    if (p.type === 'distraido' && p.asleep) {
      p.asleep = false;
      p.mood = 'ok';
      p.sleepTimer = this.rng.range(6, 10);
      const atHisStop = ctx.doorsOpen && ctx.stopIndex === p.destIndex;
      gameBus.emit('passengerSays', { passenger: p, text: atHisStop ? '¡Ah, es acá! Gracias, querido.' : '¿Eh? ¿Ya llegamos? Ah, no...' });
      if (atHisStop) ctx.requestAlight(p);
      return true;
    }
    if ((p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0) {
      p.calm = p.def.onboard.calmFor;
      p.mood = 'ok';
      sfx.calm();
      const lines = p.type === 'borracho'
        ? ['Tenés razón, maestro. Me quedo piola.', 'Ssshh... ya me callo.']
        : ['Bueno, está bien. Perdón.', 'Ok, ok. Es que vengo de un día largo.'];
      gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(lines) });
      this.stress.relieve(2, 'Lo calmaste');
      return true;
    }
    return false;
  }

  hasProblemAboard() {
    return this.state.onboard.some((p) => (p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0);
  }
}
