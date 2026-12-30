import { tuning } from '../data/tuning.js';
import { passengerTypes, passengerWeights } from '../data/passengerTypes.js';
import { quirks } from '../data/passengerTraits.js';
import { createProfile, boardingLine, reasonBias } from './passengerProfile.js';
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
    // Cada partida tiene su propio humor de ciudad: más o menos gente, más o menos problemas.
    const r = this.rng;
    this.cityWeights = {
      normal: passengerWeights.normal * r.range(0.8, 1.2),
      distraido: passengerWeights.distraido * r.range(0.4, 1.8),
      agresivo: passengerWeights.agresivo * r.range(0.3, 2.2)
    };
    this.cityCrowd = r.range(0.8, 1.25);
    this.script = this.buildScript();
  }

  // Eventos especiales al azar: puede haber inspector o no, y el colado o el borracho suben en cualquier parada.
  buildScript() {
    const last = this.state.route.stops.length - 1;
    const r = this.rng;
    const script = {};
    if (r.chance(0.55)) script.agresivo = r.int(1, Math.max(1, last - 2));
    if (r.chance(0.5)) script.borracho = r.int(1, Math.max(1, last - 2));
    if (r.chance(0.6)) script.colado = r.int(1, Math.max(1, last - 1));
    if (last > 3 && r.chance(0.6)) script.inspector = r.int(Math.min(3, last - 1), last - 1);
    return script;
  }

  create(type, boardIndex, destIndex, profile) {
    const def = passengerTypes[type];
    const prof = profile || createProfile(this.rng, type, type !== 'inspector' && this.state.weatherMoodRoll ? this.state.weatherMoodRoll() : 'ok');
    const look = createLook(this.lookRng, type, prof.age, this.state.weatherCold?.());
    const quirk = prof.quirk ? quirks[prof.quirk] : null;
    return {
      id: nextId++,
      type,
      def,
      look,
      profile: prof,
      tagLabel: prof.label,
      name: prof.name,
      slow: prof.slow,
      quirk,
      quirkTimer: quirk ? this.rng.range(...quirk.every) * 0.6 : 0,
      boardIndex,
      destIndex,
      noBalanceRoll: this.rng.chance(def.noBalance),
      unregistered: this.rng.chance(tuning.fare.unregisteredChance),
      km: this.state.route.kmAt[destIndex] - this.state.route.kmAt[boardIndex],
      paid: 'pending',
      mood: prof.startMood,
      calm: 0,
      behaviorTimer: def.onboard ? this.rng.range(...def.onboard.every) : 0,
      asleep: false,
      sleepTimer: type === 'distraido' ? this.rng.range(5, 9) * (prof.sleepy ? 0.6 : 1) : 0,
      rang: false,
      flagged: false,
      leaveNext: false,
      line: boardingLine(this.rng, prof, def.lines, type)
    };
  }

  // Nuevo pasajero con su destino elegido según por qué viaja.
  spawn(type, boardIndex, minAhead) {
    const profile = createProfile(this.rng, type, type !== 'inspector' && this.state.weatherMoodRoll ? this.state.weatherMoodRoll() : 'ok');
    return this.create(type, boardIndex, this.pickDestination(boardIndex, minAhead, profile), profile);
  }

  pickDestination(boardIndex, minAhead = 1, profile = null) {
    const stops = this.state.route.stops;
    const weights = {};
    for (let i = boardIndex + minAhead; i < stops.length; i++) {
      const distance = i - boardIndex;
      let w = distance <= 6 ? 7 - distance * 0.6 : 2;
      stops[i].tags.forEach((tag) => { w *= (placeTags[tag]?.crowd || 1) * 0.5 + 0.5; });
      if (profile) w *= reasonBias(profile, stops[i].tags);
      weights[i] = w * this.rng.range(0.6, 1.4);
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
    const count = Math.max(0, Math.min(room, Math.round(this.rng.range(1.2, 3.8) * crowd * this.cityCrowd * (this.state.crowdBoost || 1) * (this.state.weatherCrowd || 1))));
    const queue = [];
    for (let i = 0; i < count; i++) {
      const weights = { ...this.cityWeights, borracho: drunk * 20 + (this.state.weatherDrunk || 0), agresivo: this.cityWeights.agresivo + aggressive * 30 };
      let type = this.rng.weighted(weights);
      if (type === 'borracho' && this.countType('borracho') > 0) type = 'normal';
      queue.push(this.spawn(type, stopIndex, type === 'distraido' ? 2 : 1));
    }
    const forced = Object.entries(this.script).filter(([, idx]) => idx === stopIndex).map(([type]) => type);
    forced.forEach((type) => {
      if (type === 'colado') return; // el colado entra por atrás, no hace la cola
      if (type === 'inspector') {
        queue.push(this.create('inspector', stopIndex, Math.min(stopIndex + 1, stops.length - 1)));
        return;
      }
      queue.unshift(this.spawn(type, stopIndex, 2));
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
    const p = this.spawn('colado', stopIndex, 1);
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
    this.offerSeat(passenger);
  }

  // Un mayor que queda parado: a veces alguien joven sentado le deja el asiento.
  offerSeat(p) {
    const list = this.state.onboard;
    if (p.profile?.age !== 'old' || !this.isStanding(p)) return;
    const seated = list.slice(0, tuning.bus.seats).filter((q) => ['teen', 'young'].includes(q.profile?.age) && q.type === 'normal');
    if (!seated.length || !this.rng.chance(0.6)) return;
    const giver = this.rng.pick(seated);
    const a = list.indexOf(giver);
    const b = list.indexOf(p);
    list[a] = p;
    list[b] = giver;
    gameBus.emit('passengerSays', { passenger: giver, text: this.rng.pick(['Siéntese, por favor.', 'Tome mi lugar, señora.', 'Vaya, siéntese tranquilo.']) });
    this.stress.relieve(1, 'Le dejaron el asiento');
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
      if (p.quirk && p.calm <= 0) this.updateQuirk(p, dt);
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

  // Manías a bordo: el que habla por teléfono a los gritos, el de la música, el que charla...
  updateQuirk(p, dt) {
    p.quirkTimer -= dt;
    if (p.quirkTimer > 0) return;
    const q = p.quirk;
    p.quirkTimer = this.rng.range(...q.every);
    p.quirkActive = q.stress > 0;
    gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(q.lines), trouble: q.stress > 0 });
    if (q.stress > 0) {
      this.stress.add(q.stress, `${p.name} molesta a todos`);
      if (p.mood === 'happy') p.mood = 'ok';
    } else if (q.stress < 0) {
      this.stress.relieve(-q.stress, `${p.name} te tira buena onda`);
      p.mood = 'happy';
    }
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
      } else if (this.isStanding(p) && this.rng.chance(0.15 + 0.4 * (1 - (p.profile?.patience ?? 0.5)))) {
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
    if (p.quirkActive && p.calm <= 0) {
      p.quirkActive = false;
      p.calm = p.quirk.calmFor || 20;
      p.quirkTimer = Math.max(p.quirkTimer, p.calm);
      sfx.calm();
      gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(p.quirk.calmed || ['Perdón.']) });
      this.stress.relieve(1, 'Le pediste que pare');
      addStat(this.state, 'calmed');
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
      addStat(this.state, 'calmed');
      return true;
    }
    return false;
  }

  hasProblemAboard() {
    return this.state.onboard.some((p) => (p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0);
  }
}
