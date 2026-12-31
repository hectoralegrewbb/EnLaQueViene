import { tuning } from '../data/tuning.js';
import { passengerTypes, passengerWeights } from '../data/passengerTypes.js';
import { quirks, noBeard } from '../data/passengerTraits.js';
import { reactions, trouble, calmed } from '../data/dialogues/boarding.js';
import { createProfile, boardingLine, reasonBias } from './passengerProfile.js';
import { placeTags } from '../data/lines.js';
import { createLook, customLook } from '../art/peopleArt.js';
import { gameBus } from '../core/gameBus.js';
import { createRng } from '../core/rng.js';
import { addStat } from '../core/runState.js';
import { correctSectionIndex, sectionPrice } from './fareSystem.js';
import { sfx } from '../audio/sfx.js';

let nextId = 1;

// Pasajeros: quién sube en cada parada, adónde va y qué hace arriba del colectivo.
// destIndex es la parada del tramo donde baja; el que sigue más lejos tiene un índice que pasa la última.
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
    this.cityCrowd = r.range(0.85, 1.2);
    this.script = this.buildScript();
    this.guests = {};
    // las manías molestas no se pisan: una por vez y con aire entre una y otra
    this.annoyGap = 12;
  }

  get stops() {
    return this.state.route.stops;
  }

  // Eventos especiales al azar: puede haber inspector o no, y el colado o el borracho suben en cualquier parada.
  buildScript() {
    const last = this.stops.length - 1;
    const r = this.rng;
    const script = {};
    if (r.chance(0.5)) script.agresivo = r.int(1, Math.max(1, last - 2));
    if (r.chance(0.42)) script.borracho = r.int(1, Math.max(1, last - 2));
    if (r.chance(0.55)) script.colado = r.int(1, Math.max(1, last - 1));
    if (last > 3 && (r.chance(0.5) || this.state.rule.inspector)) script.inspector = r.int(Math.min(3, last - 1), last - 1);
    return script;
  }

  // El que sube sí o sí en una parada: los habitués.
  invite(stopIndex, passenger) {
    this.guests[stopIndex] = passenger;
  }

  create(type, boardIndex, dest, profile, look = null) {
    const def = passengerTypes[type];
    const prof = profile || this.profile(type);
    const base = look || createLook(this.lookRng, type, prof.age, this.state.weatherCold?.());
    const quirk = prof.quirk ? quirks[prof.quirk] : null;
    const km = Math.max(0.1, dest.km - this.stops[Math.max(0, boardIndex)].km);
    return {
      id: nextId++,
      type,
      def,
      look: !look && base.facial && noBeard(prof.name) ? customLook(base, { facial: null }) : base,
      profile: prof,
      tagLabel: prof.label,
      name: prof.name,
      slow: prof.slow,
      quirk,
      quirkTimer: quirk ? this.rng.range(...quirk.every) * 0.6 : 0,
      boardIndex,
      destIndex: dest.index,
      destName: dest.name,
      destG: dest.g,
      noBalanceRoll: this.rng.chance(def.noBalance),
      unregistered: this.rng.chance(tuning.fare.unregisteredChance),
      km,
      paid: 'pending',
      mood: prof.startMood,
      calm: 0,
      behaviorTimer: def.onboard ? this.rng.range(...def.onboard.every) : 0,
      asleep: false,
      sleepTimer: type === 'distraido' ? this.rng.range(5, 9) * (prof.sleepy ? 0.6 : 1) : 0,
      rang: false,
      flagged: false,
      leaveNext: false,
      line: boardingLine(this.rng, prof, type)
    };
  }

  profile(type) {
    return createProfile(this.rng, type, type !== 'inspector' && this.state.weatherMoodRoll ? this.state.weatherMoodRoll() : 'ok');
  }

  // Nuevo pasajero con su destino elegido según por qué viaja.
  spawn(type, boardIndex, minAhead) {
    const profile = this.profile(type);
    return this.create(type, boardIndex, this.pickDestination(boardIndex, minAhead, profile), profile);
  }

  localDest(index) {
    const stop = this.stops[index];
    return { index, name: stop.name, km: stop.km, g: this.state.route.first + index };
  }

  // Algunos bajan en este tramo y otros siguen viaje: por eso las secciones del boleto cambian.
  pickDestination(boardIndex, minAhead = 1, profile = null) {
    const { beyond, first } = this.state.route;
    const last = this.stops.length - 1;
    const options = [];
    const weigh = (stop, base) => {
      let w = base;
      stop.tags.forEach((tag) => { w *= (placeTags[tag]?.crowd || 1) * 0.5 + 0.5; });
      return (profile ? w * reasonBias(profile, stop.tags) : w) * this.rng.range(0.6, 1.4);
    };
    for (let i = Math.max(0, boardIndex + minAhead); i <= last; i++) options.push([this.localDest(i), weigh(this.stops[i], 6)]);
    beyond.forEach((stop, k) => {
      const base = 3.4 * Math.exp(-k / 14);
      if (base > 0.05) options.push([{ index: stop.g - first, name: stop.name, km: stop.km, g: stop.g }, weigh(stop, base)]);
    });
    if (!options.length) return this.localDest(last);
    const key = this.rng.weighted(Object.fromEntries(options.map(([, w], i) => [i, w])));
    return options[Number(key)][0];
  }

  // Cuando se arranca a mitad del recorrido el colectivo ya viene con gente.
  prefill(count) {
    for (let i = 0; i < count; i++) {
      const p = this.spawn(this.rng.chance(0.1) ? 'distraido' : 'normal', 0, 0);
      if (p.destIndex === 0 && this.rng.chance(0.6)) continue;
      p.paid = 'ok';
      p.boardIndex = -1;
      this.state.onboard.push(p);
    }
  }

  // Cola de gente esperando en una parada.
  generateQueue(stopIndex) {
    if (stopIndex >= this.stops.length - 1) return [];
    const stop = this.stops[stopIndex];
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
    const want = this.rng.range(0.9, 3.6) * Math.min(1.9, crowd) * this.cityCrowd * (this.state.crowdBoost || 1) * (this.state.weatherCrowd || 1) * (this.state.rule.crowd || 1);
    const count = Math.max(0, Math.min(room, this.state.rule.crowd ? 8 : 6, Math.round(want)));
    const queue = [];
    for (let i = 0; i < count; i++) {
      const weights = { ...this.cityWeights, borracho: drunk * 20 + (this.state.weatherDrunk || 0), agresivo: this.cityWeights.agresivo + aggressive * 30 };
      let type = this.rng.weighted(weights);
      if (type === 'borracho' && this.countType('borracho') > 0) type = 'normal';
      queue.push(this.spawn(type, stopIndex, type === 'distraido' ? 2 : 1));
    }
    Object.entries(this.script).filter(([, idx]) => idx === stopIndex).forEach(([type]) => {
      if (type === 'colado') return; // el colado entra por atrás, no hace la cola
      if (type === 'inspector') queue.push(this.create('inspector', stopIndex, this.localDest(stopIndex + 1)));
      else queue.unshift(this.spawn(type, stopIndex, 2));
    });
    if (this.guests[stopIndex]) queue.unshift(this.guests[stopIndex]);
    return queue;
  }

  shouldSneak(stopIndex) {
    if (this.script.colado === stopIndex) return true;
    return this.rng.chance(this.stops[stopIndex].tags.includes('shops') ? 0.16 : 0.05);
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

  say(passenger, text, trouble = false) {
    gameBus.emit('passengerSays', { passenger, text, trouble });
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
    this.say(giver, this.rng.pick(reactions.seat));
    this.stress.relieve(1, 'Le dejaron el asiento');
  }

  remove(passenger) {
    this.state.onboard = this.state.onboard.filter((p) => p !== passenger);
  }

  isStanding(passenger) {
    return this.state.onboard.indexOf(passenger) >= tuning.bus.seats;
  }

  // Quiénes se bajan solos al abrir la puerta. En la cabecera de verdad bajan todos.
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
      this.say(p, this.rng.pick(reactions.missed));
      gameBus.emit('forgotten', { passenger: p });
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

  update(dt) {
    this.annoyGap = Math.max(0, this.annoyGap - dt);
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
      this.misbehave(p, behavior);
    }
  }

  misbehave(p, behavior) {
    if (!trouble[p.type]) return;
    if (p.type === 'borracho') sfx.hic();
    this.say(p, this.rng.pick(trouble[p.type]), true);
    this.stress.add(behavior.stress, p.type === 'borracho' ? `${p.name} está pasado` : `${p.name} te grita`);
    p.mood = p.type === 'borracho' ? 'annoyed' : 'angry';
  }

  // Manías a bordo: el que habla por teléfono a los gritos, el de la música, el que charla...
  updateQuirk(p, dt) {
    p.quirkTimer -= dt;
    if (p.quirkTimer > 0) return;
    const q = p.quirk;
    if (q.stress > 0 && this.annoyGap > 0) {
      p.quirkTimer = this.annoyGap + this.rng.range(1, 7);
      return;
    }
    if (q.stress > 0) this.annoyGap = 13;
    p.quirkTimer = this.rng.range(...q.every);
    p.quirkActive = q.stress > 0;
    this.say(p, this.rng.pick(q.lines), q.stress > 0);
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
        this.say(p, this.rng.pick(reactions.brakedDrunk), true);
        p.calm = 0;
        p.behaviorTimer = Math.min(p.behaviorTimer, 2);
        complaints++;
      } else if (p.type === 'agresivo' && p.calm <= 0) {
        p.mood = 'angry';
        this.stress.add(p.def.onboard.onHardBrake, `${p.name} se golpeó`);
        this.say(p, this.rng.pick(reactions.braked), true);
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

  // ¿Qué se puede hacer con este pasajero ahora? null si está tranquilo.
  problemOf(p) {
    const s = this.state;
    if (p.type === 'colado' && p.flagged) return { kind: 'sneak', label: 'Se coló', urgent: true };
    if (p.asleep && s.doorsOpen && p.destIndex === s.stopIndex) return { kind: 'wake', label: 'Baja acá', urgent: true };
    if ((p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0 && p.mood !== 'ok') return { kind: 'calm', label: p.type === 'borracho' ? 'Pasado' : 'A los gritos' };
    if (p.quirkActive && p.calm <= 0) return { kind: 'quirk', label: 'Molesta' };
    return null;
  }

  // Tocar a un pasajero: hablarle, despertarlo, cobrarle o pedirle que la corte.
  interact(p, ctx) {
    if (p.type === 'colado' && p.flagged) return this.catchSneak(p);
    if (p.quirkActive && p.calm <= 0) return this.quietDown(p);
    if (p.type === 'distraido' && p.asleep) return this.wake(p, ctx);
    if ((p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0) return this.calmDown(p);
    return false;
  }

  catchSneak(p) {
    p.flagged = false;
    if (this.rng.chance(0.55)) {
      const price = sectionPrice(correctSectionIndex(p.km), p.unregistered);
      p.paid = 'ok';
      this.state.money += price;
      addStat(this.state, 'fares', price);
      sfx.sube();
      this.say(p, this.rng.pick(reactions.caught));
      gameBus.emit('money', { amount: price });
    } else {
      p.leaveNext = true;
      p.mood = 'angry';
      this.say(p, this.rng.pick(reactions.caughtNo));
    }
    return true;
  }

  quietDown(p) {
    p.quirkActive = false;
    p.calm = p.quirk.calmFor || 20;
    p.quirkTimer = Math.max(p.quirkTimer, p.calm);
    sfx.calm();
    this.say(p, this.rng.pick(p.quirk.calmed || ['Perdón.']));
    this.stress.relieve(1, 'Le pediste que pare');
    addStat(this.state, 'calmed');
    return true;
  }

  wake(p, ctx) {
    p.asleep = false;
    p.mood = 'ok';
    p.sleepTimer = this.rng.range(6, 10);
    const here = ctx.doorsOpen && ctx.stopIndex === p.destIndex;
    this.say(p, this.rng.pick(here ? reactions.wokeAtStop : reactions.wokeEarly));
    if (here) {
      ctx.requestAlight(p);
      gameBus.emit('tip', { passenger: p, amount: 500 });
    }
    return true;
  }

  calmDown(p) {
    p.calm = p.def.onboard.calmFor;
    p.mood = 'ok';
    sfx.calm();
    this.say(p, this.rng.pick(calmed[p.type]));
    this.stress.relieve(2, 'Lo calmaste');
    addStat(this.state, 'calmed');
    return true;
  }

  hasProblemAboard() {
    return this.state.onboard.some((p) => (p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0);
  }

  // Los que siguen viaje después de este tramo, con el índice corrido para el que viene.
  travellers() {
    const { last } = this.state.route;
    const shift = this.stops.length - 1;
    return this.state.onboard.filter((p) => p.type !== 'inspector' && p.destG > last && !p.leaveNext)
      .map((p) => { p.destIndex -= shift; p.boardIndex = -1; return p; });
  }
}
