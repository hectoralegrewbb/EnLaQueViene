import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { correctSectionIndex } from './fareSystem.js';

// Piloto automático para pruebas (?auto). Maneja, para en cada parada y cobra bien.
export class AutoPilot {
  // handlePeople: false para el manejo automático del jugador (los pasajeros los atiende él).
  constructor(scene, { handlePeople = true } = {}) {
    this.scene = scene;
    this.thinkTimer = 0;
    this.people = handlePeople;
  }

  input() {
    const sc = this.scene;
    const s = sc.state;
    const bus = sc.bus;
    const out = { gas: false, brake: false, left: false, right: false };
    if (this.people) this.handlePeople();
    if (s.phase === 'base') return this.leaveBase(bus, out);
    const nextIndex = s.nextStopIndex;
    const stopY = nextIndex < sc.world.stopYs.length ? sc.world.stopYs[nextIndex] : null;
    let targetX = tuning.world.laneCenters[2] - 4;
    const blocker = this.carAhead(bus.x, 150 + Math.max(0, bus.speed), true) || this.parkedNear(bus);
    const hold = sc.peds ? sc.peds.holdLine(bus) : null;
    // frenando por un rojo o un peatón no cambia de carril
    if (blocker && (blocker.parked || hold === null) && (stopY === null || bus.y - stopY > 260)) targetX = tuning.world.laneCenters[1];
    // no cambia de carril si hay un auto al lado en el carril de destino: se queda en el suyo
    const hereLane = sc.nearestLane(bus.x);
    if (Math.abs(sc.nearestLane(targetX) - hereLane) > 1 && this.laneBusy(sc.nearestLane(targetX))) targetX = hereLane;
    const predicted = bus.x + bus.lateral * 0.35;
    if (Math.abs(targetX - predicted) > 3) {
      out.left = targetX < predicted;
      out.right = targetX > predicted;
    }
    if (sc.stops.visit) {
      out.brake = !s.boardingDone || s.fareRequest !== null;
      out.gas = !out.brake && !sc.stops.visit.isTerminal;
      return out;
    }
    let wantStop = false;
    if (stopY !== null) {
      const dist = bus.y - stopY;
      // usa la misma cuenta que la guía de frenado: frena cuando la silueta llega al cartel
      // en manejo automático sigue de largo si nadie espera ni baja
      const needed = this.people || s.nextStopNeeded !== false;
      wantStop = needed && dist > -20 && (bus.braking || dist < 400) && bus.stoppingDistance() >= dist - 3;
    }
    const near = this.carAhead(bus.x, 70 + bus.stoppingDistance());
    // peatones cruzando y semáforos en rojo: frena antes
    const holdDist = hold === null ? Infinity : bus.y - bus.halfL - hold;
    const holdBrake = hold !== null && holdDist > -6 && bus.stoppingDistance() >= holdDist - 8;
    out.brake = wantStop || holdBrake || (near && near.speed < bus.speed + 10) || this.slowForCorner(bus);
    out.gas = !out.brake && bus.speed < tuning.bus.maxSpeed * 0.8;
    return out;
  }

  // Sale del playón: avanza despacio y dobla por el portón hacia el carril derecho.
  leaveBase(bus, out) {
    const b = tuning.base;
    const sNow = this.scene.world.path.sAt(bus.y);
    out.gas = bus.speed < 50;
    if (sNow - bus.halfL > b.gateFrom - 10) out.left = bus.x > tuning.world.laneCenters[2];
    return out;
  }

  // Llega a la esquina a menos de la velocidad segura y la dobla despacio.
  slowForCorner(bus) {
    const path = this.scene.world.path;
    const sNow = path.sAt(bus.y);
    const safe = tuning.corners.safeSpeed - 15;
    if (path.cornerAt(sNow) && path.cornerAt(sNow).turn) return bus.speed > safe;
    const next = path.nextTurn(sNow);
    if (!next || bus.speed <= safe) return false;
    const dist = next.sStart - sNow;
    return dist < (bus.speed * bus.speed - safe * safe) / (2 * tuning.bus.brake * (bus.brakeGrip || 1) * 0.5) + 30;
  }

  laneBusy(laneX) {
    const bus = this.scene.bus;
    return this.scene.traffic.obstacles().some((c) => Math.abs(c.x - laneX) < 16 && c.y - bus.y < bus.halfL * 2 + 60 && bus.y - c.y < bus.halfL * 2 + 30);
  }

  // Estacionados en el carril derecho desde el costado del colectivo hasta bien adelante: no volver todavía.
  parkedNear(bus) {
    const range = 220 + Math.max(0, bus.speed) * 1.4;
    return this.scene.traffic.parked.find((c) => c.y < bus.y + bus.halfL + 16 && bus.y - c.y < range);
  }

  carAhead(x, range, vehiclesOnly = false) {
    const bus = this.scene.bus;
    return this.scene.traffic.obstacles().find((c) => !(vehiclesOnly && c.ped) && Math.abs(c.x - x) < 20 && bus.y - c.y > 20 && bus.y - c.y < range);
  }

  handlePeople() {
    const s = this.scene.state;
    this.thinkTimer -= this.scene.stepDt || 1 / 60;
    if (this.thinkTimer > 0) return;
    this.thinkTimer = 0.6;
    const req = s.fareRequest;
    if (req && req.waited > 0.5) {
      if (req.mode === 'sections') gameBus.emit('action:answer', correctSectionIndex(req.passenger.km));
      else if (req.mode === 'noBalance') gameBus.emit('action:answer', 'pass');
      else gameBus.emit('action:answer', 'insist');
      return;
    }
    const target = s.onboard.find((p) => (p.type === 'colado' && p.flagged)
      || (p.quirkActive && p.calm <= 0)
      || ((p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0 && p.mood !== 'ok')
      || (p.type === 'distraido' && p.asleep && s.doorsOpen && p.destIndex === s.stopIndex));
    if (target) gameBus.emit('action:passenger', target);
  }
}
