import { tuning } from '../data/tuning.js';
import { createLook, walkerKey } from '../art/passengerMaker.js';

// Cabeza de cada conductor: lo que ve alrededor y cómo reacciona según lo que maneja.
// Devuelven una velocidad tope (o null) o cambian el carril al que quiere ir.

const lanes = () => tuning.world.laneCenters;

// Empieza un cambio de carril con el giro puesto, solo si el carril está libre.
export function changeLane(traffic, car, bus, toX) {
  if (Math.abs(toX - car.x) < 2 || !traffic.laneFree(toX, car, bus)) return false;
  car.fromX = car.x;
  car.targetX = toX;
  car.signal = Math.sign(toX - car.x);
  car.signalT = 0.6;
  return true;
}

// Si mientras cruza de carril aparece algo al lado, aborta y vuelve.
export function laneGuard(traffic, car, bus) {
  if (Math.abs(car.targetX - car.x) < 2) { car.signal = car.hazard > 0 ? car.signal : 0; return; }
  const dir = Math.sign(car.targetX - car.x);
  const probeX = car.x + dir * 10;
  const hitBus = Math.abs(bus.x - probeX) < bus.halfW + car.w / 2 && Math.abs(bus.y - car.y) < bus.halfL + car.h / 2 + 6;
  const hitCar = traffic.obstacles().some((o) => o !== car && !o.ped && Math.abs(o.x - probeX) < (o.w + car.w) / 2 - 1 && Math.abs(o.y - car.y) < (o.h + car.h) / 2 + 4);
  if (hitBus || hitCar) {
    const back = car.fromX ?? lanes().reduce((b, l) => (Math.abs(l - car.x) < Math.abs(b - car.x) ? l : b), lanes()[0]);
    car.targetX = back;
    car.fromX = back;
    car.signal = 0;
  }
}

// Cortesía: si el colectivo sale de la parada con el giro a la izquierda, el de atrás en el carril del medio lo deja pasar.
export function courtesy(car, bus) {
  if (car.behavior) return null;
  const wantsOut = (bus.turnSignal < 0 || bus.steerShown < -0.3) && bus.speed < 80;
  if (!wantsOut || !car.polite) return null;
  const behind = car.y - bus.y;
  const inLane = Math.abs(car.x - (bus.x - 32)) < 14;
  if (behind > -20 && behind < 220 && inLane) return Math.max(0, bus.speed - 10);
  return null;
}

// Estacionados adelante en su carril: se abre con tiempo, y si no puede, frena y espera.
export function avoidParked(traffic, car, bus) {
  if (car.key === 'moto' || Math.abs(car.targetX - car.x) > 2) return null;
  const p = traffic.parked.find((c) => Math.abs(c.x - car.x) < (c.w + car.w) / 2 && c.y < car.y && car.y - c.y < 170);
  if (!p) return null;
  if (!changeLane(traffic, car, bus, lanes()[1])) {
    const gap = car.y - car.h / 2 - (p.y + p.h / 2);
    return gap < 12 ? 0 : Math.max(0, gap * 1.5);
  }
  return null;
}

// Motos: con el tránsito lento se meten entre los carriles y en el rojo se adelantan hasta la línea.
export function motoFilter(car, ahead, bus) {
  if (car.key !== 'moto' || car.behavior === 'zigzag') return;
  const slow = ahead && ahead.speed < 50 && car.y - ahead.y < 80;
  const gapX = (lanes()[0] + lanes()[1]) / 2;
  const nearBus = Math.abs(bus.y - car.y) < 90 && Math.abs(bus.x - gapX) < 24;
  if (slow && !nearBus && Math.abs(car.targetX - car.x) < 2) { car.fromX = car.x; car.targetX = gapX; car.signal = 0; }
  if (!slow && Math.abs(car.x - gapX) < 3 && (!ahead || ahead.speed > 90)) car.targetX = lanes()[1];
}

// Reacción al arrancar: cuando el de adelante sale, cada uno tarda un poquito distinto.
export function startDelay(car, dt, desired) {
  if (car.speed < 2 && desired > 10) {
    car.react = (car.react ?? car.reactTime) - dt;
    if (car.react > 0) return 0;
  } else if (car.speed > 10) car.react = car.reactTime;
  return null;
}

// Taxi libre que levanta a alguien que le hace señas en la vereda: se arrima, pone balizas y sube.
export function taxiPickup(traffic, car, bus, dt) {
  if (car.key !== 'taxi' || car.behavior || car.fare === 'done') return null;
  const scene = traffic.scene;
  const w = tuning.world;
  const dy = bus.y - car.y;
  if (!car.fare && car.wantsFare && dy > 140 && dy < 520 && Math.abs(car.x - lanes()[2]) < 4) {
    const y = car.y - 90;
    const world = traffic.world;
    if (!world.zoneAt(y).crossings || world.isNearCrossing(y, 50) || world.nearStop(y, 130)) return null;
    if (traffic.parked.some((c) => Math.abs(c.y - y) < 60)) return null;
    const look = createLook(traffic.rng, 'walker');
    const hail = scene.add.image(w.roadRight + 7, y, walkerKey(scene, look)).setDepth(3).setRotation(-Math.PI / 2);
    car.fare = { y, hail, wait: 0 };
    car.wantsFare = false;
    car.fromX = car.x;
    car.targetX = w.roadRight - car.w / 2 - 1;
    car.hazard = 6;
  }
  const f = car.fare;
  if (!f || f === 'done') return null;
  f.hail.setScale(1, 1 + Math.abs(Math.sin(traffic.t * 6)) * 0.12);
  const gap = car.y - f.y;
  if (gap > 4) return Math.max(0, Math.min(car.cruise, gap * 1.6));
  f.wait += dt;
  if (f.wait > 0.8) f.hail.setAlpha(Math.max(0, 1 - (f.wait - 0.8) * 2));
  if (f.wait > 2.2) {
    f.hail.destroy();
    car.fare = 'done';
    car.hazard = 0;
    changeLane(traffic, car, bus, lanes()[2]) || (car.targetX = lanes()[2]);
  }
  return 0;
}

// Sirena atrás en el mismo carril: se corre al de al lado, o acelera hasta que pueda.
export function giveWay(traffic, car, bus) {
  const amb = traffic.cars.find((c) => c.key === 'ambulance');
  if (!amb || Math.abs(car.targetX - car.x) > 2) return;
  const gap = amb.y - car.y;
  if (gap < 0 || gap > 260 || Math.abs(amb.x - car.x) > 16) return;
  const free = lanes().filter((l) => Math.abs(l - car.x) > 20 && Math.abs(l - car.x) < 40).find((l) => traffic.laneFree(l, car, bus));
  if (free !== undefined) changeLane(traffic, car, bus, free);
  else car.honked = Math.max(car.honked, 0.4);
}
