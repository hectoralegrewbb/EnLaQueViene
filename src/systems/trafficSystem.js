import { tuning } from '../data/tuning.js';
import { resolveBus, separateCars } from './collisions.js';
import { changeLane, laneGuard, courtesy, avoidParked, motoFilter, startDelay, taxiPickup, giveWay } from './carBrain.js';

// Autos, taxis, motos y camionetas. Algunos manejan mal a propósito.

export class TrafficSystem {
  constructor(scene, rng, world) {
    this.scene = scene;
    this.rng = rng;
    this.world = world;
    this.cars = [];
    this.parked = [];
    this.spawnTimer = 0;
    this.crashCooldown = 0;
    this.t = 0;
    // Cada partida tiene su propio tránsito: cuánta gente maneja mal, qué mezcla de vehículos
    // y olas de autos que van y vienen (no siempre hay la misma cantidad).
    this.badFactor = rng.range(0.5, 1.7);
    this.mix = { car: rng.range(55, 70), taxi: rng.range(8, 24), van: rng.range(5, 12), moto: rng.range(6, 16), bus: rng.range(3, 7) };
    // por el Metrobús solo pasan colectivos (y algún vivo en moto)
    this.metroMix = { bus: 90, moto: 7, taxi: 3 };
    this.wavePhase = rng.range(0, 100);
    this.waveSpeed = rng.range(0.04, 0.09);
  }

  // Ola de tránsito: entre 0.6 y 1.35 de la cantidad normal, cambia de a poco.
  wave() {
    const t = this.t * this.waveSpeed + this.wavePhase;
    return 0.97 + 0.25 * Math.sin(t) + 0.13 * Math.sin(t * 2.7 + 1.3);
  }

  update(dt, bus) {
    const t = tuning.traffic;
    this.crashCooldown = Math.max(0, this.crashCooldown - dt);
    this.t += dt;
    // Siempre hay tránsito alrededor: autos que aparecen fuera de pantalla adelante
    // y otros que vienen de atrás y te pasan cuando vas parado o despacio.
    this.spawnTimer -= dt;
    const metro = this.world.segmentAt(bus.y - 300).metro;
    if (this.spawnTimer <= 0 && this.cars.length < t.population * this.wave() * (this.populationFactor || 1) * (this.weatherFactor || 1) * (metro ? 0.4 : 1)) {
      this.spawnTimer = 0.35;
      const view = this.scene.viewAhead || 420;
      const behind = bus.speed < 150 * this.world.zoneAt(bus.y).speed && this.rng.chance(0.45);
      const y = behind ? bus.y + this.rng.range(300, 420) : bus.y - this.rng.range(view + 90, t.spawnAhead);
      if (y > this.world.endY + 120) this.spawn(y, behind);
    }
    const events = { crash: null, strength: 0 };
    for (const car of this.cars) this.drive(car, dt, bus);
    // choques con cuerpo: el colectivo y los autos nunca quedan encimados
    resolveBus(bus, this.cars.concat(this.parked), (car, hit, theirs) => {
      // si te chocan de atrás o se te tiran encima no es culpa tuya: se ve y se siente, pero casi no suma
      const strength = theirs ? hit * 0.3 : hit;
      if ((car.hitCd || 0) > 0) return;
      if (strength < 12) return;
      car.hitCd = 1.2;
      if (strength > events.strength) { events.crash = car; events.strength = strength; }
      car.hazard = car.parked ? 0 : 5;
      car.stunned = strength > 40 ? 1.4 : 0.5;
      car.sprite.setTint(0xffb0a0);
      if (car.parked) this.scene.time.delayedCall(500, () => car.sprite.clearTint());
    });
    separateCars(this.cars.concat(this.parked));
    this.cars.forEach((car) => this.render(car, dt));
    this.cars = this.cars.filter((car) => {
      const gone = car.y > bus.y + t.despawnBehind || car.y < bus.y - t.spawnAhead - 260 || car.y < this.world.endY - 60;
      if (gone) this.removeCar(car);
      return !gone;
    });
    return events;
  }

  removeCar(car) {
    car.sprite.destroy();
    if (car.sigL) { car.sigL.destroy(); car.sigR.destroy(); }
    if (car.siren) car.siren.forEach((l) => l.destroy());
    if (car.shadow) car.shadow.destroy();
    if (car.fare && car.fare.hail) car.fare.hail.destroy();
  }

  // Dibuja el auto: posición, trompa hacia donde va, un poco de giro si lo chocaron, y los giros o balizas.
  render(car, dt) {
    car.spin = (car.spin || 0) * Math.max(0, 1 - dt * 3);
    car.hitCd = Math.max(0, (car.hitCd || 0) - dt);
    car.hazard = Math.max(0, (car.hazard || 0) - dt);
    car.signalT = Math.max(0, (car.signalT || 0) - dt);
    const rot = Math.atan2(car.vx || 0, Math.max(50, car.speed)) * 0.9 + car.spin;
    car.sprite.setPosition(car.x, car.y).setRotation(rot);
    car.shadow.setPosition(car.x + 2, car.y + 3).setRotation(rot);
    if (car.siren) this.flashSiren(car, rot);
    const blinkOn = Math.floor(this.t * 3 + car.zig) % 2 === 0;
    const sig = car.signal || 0;
    const showL = blinkOn && (car.hazard > 0 || sig < 0);
    const showR = blinkOn && (car.hazard > 0 || sig > 0);
    if (!showL && !showR && !car.sigL) return;
    if (!car.sigL) {
      car.sigL = this.scene.add.image(0, 0, 'blinker').setDepth(6).setScale(0.8);
      car.sigR = this.scene.add.image(0, 0, 'blinker').setDepth(6).setScale(0.8);
    }
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const at = (img, dx, dy) => img.setPosition(car.x + dx * cos - dy * sin, car.y + dx * sin + dy * cos);
    at(car.sigL, -car.w / 2 + 1, -car.h / 2 + 2).setVisible(showL);
    at(car.sigR, car.w / 2 - 1, -car.h / 2 + 2).setVisible(showR);
  }

  // Balizas de la ambulancia: rojo y azul que se turnan.
  flashSiren(car, rot) {
    const on = Math.floor(this.t * 7) % 2;
    car.siren.forEach((l, i) => l.setPosition(car.x + (i ? 5 : -5) * Math.cos(rot), car.y - 4 + (i ? 5 : -5) * Math.sin(rot)).setVisible(i === on));
  }

  // Autos estacionados contra el cordón derecho entre parada y parada (nunca en la parada ni en los cruces).
  placeParked(rng) {
    const cfg = tuning.parked;
    const world = this.world;
    const keys = this.fleet ? [...this.fleet.car, ...this.fleet.car, ...this.fleet.taxi, ...this.fleet.van] : ['car0', 'car1', 'car2', 'taxi', 'van'];
    for (let y = world.stopYs[0] - 420; y > world.endY + 700; y -= rng.range(560, 1050)) {
      if (!rng.chance(cfg.chance)) continue;
      const count = rng.int(cfg.groupMin, cfg.groupMax);
      for (let k = 0; k < count; k++) {
        const at = y - k * (cfg.gap + rng.range(0, 8));
        const seg = world.segmentAt(at);
        if (seg.metro || !world.zoneAt(at).parked || world.isNearCrossing(at, 70) || world.nearStop(at, 250) || world.path.nearCorner(-at, 110)) continue;
        const key = rng.pick(keys);
        const tex = this.scene.textures.getFrame(key);
        const shadow = this.scene.add.image(cfg.x + 2, at + 3, 'carShadow').setDepth(3.9).setAlpha(0.28).setDisplaySize(tex.realWidth, tex.realHeight);
        const sprite = this.scene.add.image(cfg.x, at, key).setDepth(4);
        this.parked.push({ x: cfg.x, y: at, w: tex.realWidth, h: tex.realHeight, speed: 0, parked: true, sprite, shadow });
      }
    }
  }

  // Todo lo que hay que esquivar: autos andando y estacionados.
  obstacles() {
    const list = this.parked.length ? this.cars.concat(this.parked) : this.cars;
    const peds = this.peds ? this.peds.onRoad() : null;
    return peds && peds.length ? list.concat(peds) : list;
  }

  spawn(y, behind = false) {
    const lanes = tuning.world.laneCenters;
    const seg = this.world.segmentAt(y);
    const zone = this.world.zoneAt(y);
    const laneIndex = zone.flow && behind ? this.rng.int(0, 1) : this.rng.int(0, 2);
    const lane = lanes[laneIndex];
    if (this.world.path.nearCorner(-y, 40)) return null;
    const key = this.rng.weighted(seg.metro ? this.metroMix : this.mix);
    const tex = key === 'bus' ? this.rng.pick(this.otherBuses) : this.rng.pick(this.fleet[key]);
    const frame = this.scene.textures.getFrame(tex);
    if (this.obstacles().some((c) => Math.abs(c.y - y) < 40 + frame.realHeight && Math.abs(c.x - lane) < 18)) return null;
    const bad = key !== 'bus' && this.rng.chance(tuning.traffic.badDriverChance * this.badFactor);
    let behavior = null;
    if (bad) behavior = key === 'moto' ? 'zigzag' : zone.flow ? this.rng.pick(['cutIn', 'weaver']) : key === 'taxi' ? 'brakeCheck' : this.rng.pick(['cutIn', 'brakeCheck', 'weaver']);
    // cada conductor tiene su ritmo: la abuela que va a 30 y el apurado que pasa a todos
    const temper = this.rng.chance(0.12) ? this.rng.range(0.6, 0.8) : this.rng.chance(0.15) ? this.rng.range(1.15, 1.35) : this.rng.range(0.9, 1.1);
    const pace = zone.flow
      ? this.rng.range(152, 172) * tuning.traffic.flowPace[laneIndex] * this.rng.range(0.95, 1.06)
      : this.rng.range(tuning.traffic.speedMin, tuning.traffic.speedMax) * temper * (key === 'moto' ? 1.25 : key === 'bus' ? 0.92 : 1);
    let speed = pace * (this.weatherSpeed || 1) * zone.speed;
    if (behind) speed = Math.max(speed, 195 * zone.speed);
    return this.addCar({ y, lane, key, tex, speed, behavior, zoneSpeed: zone.speed });
  }

  addCar({ y, lane, key, tex, speed, behavior, zoneSpeed = this.world.zoneAt(y).speed }) {
    const frame = this.scene.textures.getFrame(tex);
    const sprite = this.scene.add.image(lane, y, tex).setDepth(5);
    const shadow = this.scene.add.image(lane + 2, y + 3, 'carShadow').setDepth(4).setAlpha(0.28).setDisplaySize(frame.realWidth, frame.realHeight);
    const car = {
      x: lane, y, targetX: lane, speed, cruise: speed, zoneSpeed, key, sprite, shadow,
      w: frame.realWidth, h: frame.realHeight, behavior, used: false, stunned: 0, brakeTimer: 0, zig: this.rng.range(0, 6), honked: 0,
      weaveTimer: this.rng.range(2, 5), fromX: lane, vx: 0, spin: 0,
      polite: this.rng.chance(0.65), reactTime: this.rng.range(0.15, 0.7), wantsFare: key === 'taxi' && !behavior && this.rng.chance(0.55)
    };
    this.cars.push(car);
    return car;
  }

  // Ambulancia que viene de atrás pidiendo paso por el carril del colectivo.
  spawnAmbulance(bus) {
    const lane = tuning.world.laneCenters[bus.goalLane];
    const y = bus.y + 430;
    const car = this.addCar({ y, lane, key: 'ambulance', tex: 'ambulance', speed: 285 * this.world.zoneAt(y).speed, behavior: null });
    car.siren = [0xff4a3a, 0x4a8aff].map((tint) => this.scene.add.image(lane, y, 'glow').setDepth(9.2).setScale(0.95).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    return car;
  }

  drive(car, dt, bus) {
    const lanes = tuning.world.laneCenters;
    car.stunned = Math.max(0, car.stunned - dt);
    car.honked = Math.max(0, car.honked - dt);
    if (car.stunned <= 0) car.sprite.clearTint();
    const ahead = this.leader(car);
    // al entrar o salir de la autopista cada uno se acomoda a la velocidad de la zona
    const zone = this.world.zoneAt(car.y);
    if (zone.speed !== car.zoneSpeed) {
      car.cruise *= zone.speed / car.zoneSpeed;
      car.zoneSpeed = zone.speed;
    }
    let desired = car.cruise;
    // Distancia al de adelante (paragolpe a paragolpe): se acomoda a su velocidad y nunca se le encima.
    const gapAhead = ahead ? (car.y - car.h / 2) - (ahead.y + ahead.h / 2) : Infinity;
    if (ahead) {
      const stopDist = (car.speed * car.speed) / (2 * 260) + 12;
      if (gapAhead < 8) desired = 0;
      else if (gapAhead < stopDist + 24) desired = Math.min(desired, ahead.speed * (gapAhead < stopDist ? 0.85 : 1));
    }
    // en las esquinas también frenan
    const path = this.world.path;
    const sCar = path.sAt(car.y);
    desired = Math.min(desired, path.speedCapAt(sCar + 20) * 1.04);
    // semáforo en rojo adelante: frena antes de la línea
    const lineY = this.world.lights ? this.world.lights.stopLineAhead(car.y - car.h / 2) : null;
    if (lineY !== null) {
      const gap = car.y - car.h / 2 - lineY;
      const stopDist = (car.speed * car.speed) / (2 * 220) + 4;
      if (gap < 5) desired = 0;
      else if (gap < stopDist + 26) desired = Math.min(desired, Math.max(0, (gap - 4) * 2.2));
    }
    // con una sirena atrás, los de adelante se abren
    if (car.key !== 'ambulance') giveWay(this, car, bus);
    // Mal conductor: se mete adelante del colectivo.
    const dyBus = bus.y - car.y;
    const cutTo = Phaser.Math.Clamp(bus.x > car.x ? car.x + 32 : car.x - 32, lanes[0], lanes[2]);
    if (car.behavior === 'cutIn' && !car.used && dyBus > 70 && dyBus < 120 && Math.abs(car.x - bus.x) > 18
      && !this.cars.some((c) => c !== car && Math.abs(c.x - cutTo) < 18 && Math.abs(c.y - car.y) < 60)) {
      car.fromX = car.x;
      car.targetX = cutTo;
      car.used = true;
      car.cruise *= zone.flow ? 0.86 : 0.75;
      this.scene.events.emit('trafficEvent', { type: 'cutIn', car });
    }
    // Taxi que clava los frenos para levantar a alguien.
    if (car.behavior === 'brakeCheck' && !car.used && dyBus > 60 && dyBus < 110 && Math.abs(car.x - bus.x) < 18) {
      car.used = true;
      car.brakeTimer = 1.8;
      this.scene.events.emit('trafficEvent', { type: 'brakeCheck', car });
    }
    if (car.brakeTimer > 0) {
      car.brakeTimer -= dt;
      desired = 0;
      if (car.brakeTimer <= 0) car.cruise = Math.max(car.cruise, 150);
    }
    // Moto que zigzaguea entre carriles.
    if (car.behavior === 'zigzag') {
      car.zig += dt * 1.6;
      // no se mete encima del colectivo
      if (Math.abs(car.y - bus.y) > tuning.bus.length) car.targetX = lanes[1] + Math.sin(car.zig) * 34;
    }
    // El que va cambiando de carril cada tanto para ganar dos metros.
    if (car.behavior === 'weaver' && Math.abs(car.targetX - car.x) < 2) {
      car.weaveTimer -= dt;
      if (car.weaveTimer <= 0) {
        car.weaveTimer = this.rng.range(2.5, 5);
        const free = lanes.filter((lx) => Math.abs(lx - car.x) > 20 && Math.abs(lx - car.x) < 40).find((lx) => this.laneFree(lx, car, bus) && !(Math.abs(bus.x - lx) < 28 && Math.abs(bus.y - car.y) < 170));
        if (free !== undefined) changeLane(this, car, bus, free);
      }
    }
    // Si el colectivo está cerca atrás y toca bocina, se corre.
    if (car.honked > 0) desired = Math.max(desired, car.cruise + 40);
    // No chocar al colectivo de atrás para adelante: frena si lo tiene encima adelante y busca otro carril.
    const gapToBus = -dyBus - (car.h / 2 + tuning.bus.length / 2);
    const stuckBehindBus = dyBus < 0 && gapToBus < 140 && Math.abs(car.x - bus.x) < 26;
    if (stuckBehindBus) {
      const stopDist = (car.speed * car.speed) / (2 * 240) + 18;
      if (gapToBus < 14) desired = 0;
      else if (gapToBus < stopDist + 20) desired = Math.min(desired, bus.speed * 0.9);
    }
    // en ruta pasa apenas el de adelante va más despacio; en la calle recién cuando está casi parado
    const blocked = stuckBehindBus || (gapAhead < (zone.flow ? 110 : 60) && ahead.speed < car.cruise * (zone.flow ? 0.92 : 0.6));
    car.blockedFor = blocked && car.behavior !== 'zigzag' ? (car.blockedFor || 0) + dt : 0;
    if (car.blockedFor > 0.8 && Math.abs(car.targetX - car.x) < 2) {
      const free = lanes.filter((lx) => Math.abs(lx - car.x) > 20 && Math.abs(lx - car.x) < 40)
        .find((lx) => this.laneFree(lx, car, bus));
      if (free !== undefined) changeLane(this, car, bus, free);
      car.blockedFor = 0;
    }
    // lo que ve alrededor: dejar salir al colectivo, esquivar estacionados, levantar pasajeros, arrancar sin apuro
    [courtesy(car, bus), avoidParked(this, car, bus), taxiPickup(this, car, bus, dt)].forEach((cap) => {
      if (cap !== null) desired = Math.min(desired, cap);
    });
    const hold = startDelay(car, dt, desired);
    if (hold !== null) desired = hold;
    motoFilter(car, ahead, bus);
    if (car.behavior !== 'zigzag') laneGuard(this, car, bus);

    car.braking = desired < car.speed - 4;
    const accel = desired > car.speed ? 90 : 260;
    car.speed += Phaser.Math.Clamp(desired - car.speed, -accel * dt, accel * dt);
    car.speed = Math.max(0, car.speed);
    // cambio de carril suave: velocidad lateral con inercia y la trompa apuntando hacia donde va
    const wantVx = Phaser.Math.Clamp((car.targetX - car.x) * 2.4, -55, 55);
    car.vx = (car.vx || 0) + (wantVx - (car.vx || 0)) * Math.min(1, dt * 5);
    car.x += car.vx * dt;
    car.y -= car.speed * dt;
    if (ahead && (car.y - car.h / 2) - (ahead.y + ahead.h / 2) < 2) car.y = ahead.y + ahead.h / 2 + car.h / 2 + 2;
  }

  laneFree(lx, car, bus) {
    if (Math.min(Math.abs(bus.x - lx), Math.abs(tuning.world.laneCenters[bus.goalLane] - lx)) < 24 && Math.abs(bus.y - car.y) < bus.halfL + car.h / 2 + 34) return false;
    // cuenta también al que ya se está yendo para ese carril
    return !this.obstacles().some((c) => c !== car && Math.min(Math.abs(c.x - lx), Math.abs((c.targetX ?? c.x) - lx)) < 18 && Math.abs(c.y - car.y) < (c.h + car.h) / 2 + 32);
  }

  leader(car) {
    let best = null;
    for (const other of this.obstacles()) {
      const reach = (other.w + car.w) / 2 - 2;
      if (other === car || other.y >= car.y || Math.min(Math.abs(other.x - car.x), Math.abs(other.x - car.targetX)) > reach) continue;
      if (!best || other.y > best.y) best = other;
    }
    return best;
  }

  // Bocina: el auto de adelante en el mismo carril se corre o acelera.
  honk(bus) {
    const lanes = tuning.world.laneCenters;
    let target = null;
    for (const car of this.cars) {
      const dy = bus.y - car.y;
      if (dy > 20 && dy < 170 && Math.abs(car.x - bus.x) < 20 && (!target || car.y > target.y)) target = car;
    }
    if (!target) return null;
    target.honked = 2.5;
    target.brakeTimer = 0;
    const options = lanes.filter((lx) => Math.abs(lx - target.x) > 20 && Math.abs(lx - target.x) < 40);
    const free = options.find((lx) => !this.cars.some((c) => c !== target && Math.abs(c.x - lx) < 14 && Math.abs(c.y - target.y) < 50));
    if (free !== undefined) target.targetX = free;
    return target;
  }

  clear() {
    this.cars.forEach((c) => this.removeCar(c));
    this.parked.forEach((c) => { c.sprite.destroy(); c.shadow.destroy(); });
    this.cars = [];
    this.parked = [];
  }
}
