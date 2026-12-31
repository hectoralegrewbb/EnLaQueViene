import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { correctSectionIndex } from './fareSystem.js';

// Manejo automático: elige carril, frena en paradas, rojos y peatones. Con handlePeople también cobra
// y contesta (piloto de pruebas, ?auto); sin eso, los pasajeros los atiende el jugador.
export class AutoPilot {
  constructor(scene, { handlePeople = true } = {}) {
    this.scene = scene;
    this.people = handlePeople;
    this.think = 0;
    this.laneWait = 0;
    this.leaveWait = 0;
  }

  input(dt) {
    const sc = this.scene;
    const s = sc.state;
    const bus = sc.bus;
    const out = { lanes: true, gas: false, brake: false, shift: 0, steer: 0, left: false, right: false };
    if (this.people) this.handlePeople(dt);
    if (sc.stops.visit) {
      this.leaveWait += dt;
      const ready = s.boardingDone && !s.fareRequest && !s.runner && !sc.stops.visit.isTerminal && !this.sleeperHere();
      if (ready && this.leaveWait > 0.8) gameBus.emit('action:depart');
      return out;
    }
    this.leaveWait = 0;
    const stopY = sc.world.stopYs[s.nextStopIndex];
    const dist = stopY === undefined ? Infinity : bus.y - stopY;
    const needed = this.people || s.nextStopNeeded !== false;
    out.shift = this.chooseLane(dt, bus, needed ? dist : Infinity);
    const reach = bus.stoppingDistance();
    const wantStop = needed && dist > -20 && (bus.braking || dist < 420 + Math.max(0, bus.speed - 180) * 1.6) && reach >= dist - 3;
    // al que va andando alcanza con acercarse de a poco; al que está parado hay que frenarle con todo el trecho
    const near = this.carAhead(bus.x, 20 + reach);
    const closing = near && near.speed < bus.speed + 8
      && bus.y - bus.halfL - (near.y + near.h / 2) < 14 + reach * Math.max(0, 1 - (Math.max(0, near.speed) / Math.max(1, bus.speed)) ** 2);
    // peatones cruzando y semáforos en rojo: frena antes
    const hold = sc.peds.holdLine(bus);
    const holdDist = hold === null ? Infinity : bus.y - bus.halfL - hold;
    out.brake = wantStop || (holdDist > -6 && reach >= holdDist - 8) || !!closing;
    return out;
  }

  // Va por la derecha cerca de una parada y por el medio el resto; esquiva estacionados y lentos.
  chooseLane(dt, bus, stopDist) {
    this.laneWait -= dt;
    const lanes = tuning.world.laneCenters;
    const here = bus.goalLane;
    if (this.laneWait > 0 || Math.abs(bus.x - lanes[here]) > 6) return 0;
    let want = stopDist < 560 + Math.max(0, bus.speed - 180) * 3 ? 2 : 1;
    const parked = this.scene.traffic.parked.some((c) => c.y < bus.y + bus.halfL + 20 && bus.y - c.y < 250 + Math.max(0, bus.speed));
    if (parked && stopDist > 200) want = 1;
    const slow = this.carAhead(lanes[here], 90 + Math.max(0, bus.speed) * 0.5, true);
    const wish = tuning.bus.cruiseSpeed * this.scene.world.zoneAt(bus.y).speed * 0.86;
    if (slow && slow.speed < wish && stopDist > 420) want = here === 1 ? (this.laneBusy(lanes[0]) ? 2 : 0) : 1;
    if (want === here) return 0;
    const dir = Math.sign(want - here);
    if (this.laneBusy(lanes[here + dir]) || (parked && here + dir === 2)) return 0;
    this.laneWait = 1.2;
    return dir;
  }

  laneBusy(laneX) {
    const bus = this.scene.bus;
    return this.scene.traffic.obstacles().some((c) => Math.min(Math.abs(c.x - laneX), Math.abs((c.targetX ?? c.x) - laneX)) < 18 && c.y - bus.y < bus.halfL * 2 + 60 && bus.y - c.y < bus.halfL * 2 + 34);
  }

  // El más cercano adelante en ese carril a menos de range, de paragolpe a paragolpe.
  carAhead(x, range, vehiclesOnly = false) {
    const { bus } = this.scene;
    let best = null;
    this.scene.traffic.obstacles().forEach((c) => {
      if (vehiclesOnly && c.ped) return;
      const gap = bus.y - bus.halfL - (c.y + c.h / 2);
      if (gap <= -20 || gap >= range || c.y >= bus.y || Math.min(Math.abs(c.x - x), Math.abs((c.targetX ?? c.x) - x)) >= 22) return;
      if (!best || c.y > best.y) best = c;
    });
    return best;
  }

  sleeperHere() {
    const s = this.scene.state;
    return s.onboard.some((p) => p.asleep && p.destIndex === s.stopIndex);
  }

  handlePeople(dt) {
    const s = this.scene.state;
    this.think -= dt;
    if (this.think > 0) return;
    this.think = 0.6;
    const req = s.fareRequest;
    if (req && req.waited > 0.5) {
      if (req.mode === 'sections') gameBus.emit('action:answer', correctSectionIndex(req.passenger.km));
      else gameBus.emit('action:answer', req.mode === 'noBalance' ? 'pass' : 'insist');
      return;
    }
    if (s.talk && s.talk.total - s.talk.left > 2) {
      gameBus.emit('action:talk', 0);
      return;
    }
    const target = s.onboard.find((p) => this.scene.passengers.problemOf(p));
    if (target) gameBus.emit('action:passenger', target);
  }
}
