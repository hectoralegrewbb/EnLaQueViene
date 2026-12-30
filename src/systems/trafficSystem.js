import { tuning } from '../data/tuning.js';

// Autos, taxis, motos y camionetas. Algunos manejan mal a propósito.
const behaviors = ['cutIn', 'brakeCheck', 'zigzag'];

export class TrafficSystem {
  constructor(scene, rng, world) {
    this.scene = scene;
    this.rng = rng;
    this.world = world;
    this.cars = [];
    this.parked = [];
    this.spawnTimer = 0;
    this.crashCooldown = 0;
  }

  update(dt, bus) {
    const t = tuning.traffic;
    this.crashCooldown = Math.max(0, this.crashCooldown - dt);
    // Siempre hay tránsito alrededor: autos que aparecen fuera de pantalla adelante
    // y otros que vienen de atrás y te pasan cuando vas parado o despacio.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.cars.length < t.population * (this.populationFactor || 1) * (this.weatherFactor || 1)) {
      this.spawnTimer = 0.35;
      const view = this.scene.viewH || 300;
      const behind = bus.speed < 150 && this.rng.chance(0.45);
      const y = behind ? bus.y + this.rng.range(170, 260) : bus.y - this.rng.range(view * 0.85 + 40, t.spawnAhead);
      if (y > this.world.endY + 120) this.spawn(y, behind);
    }
    const events = { crash: null };
    for (const car of this.cars) {
      this.drive(car, dt, bus);
      if (!events.crash && this.crashCooldown <= 0 && overlaps(bus.getRect(), carRect(car))) {
        events.crash = car;
        this.crashCooldown = 1.4;
        car.speed = Math.max(car.speed, bus.speed + 60);
        car.stunned = 1.6;
        car.sprite.setTint(0xffb0a0);
      }
    }
    // estacionados: chocarlos también es choque
    if (!events.crash && this.crashCooldown <= 0) {
      const hit = this.parked.find((c) => Math.abs(c.y - bus.y) < 80 && overlaps(bus.getRect(), carRect(c)));
      if (hit) {
        events.crash = hit;
        this.crashCooldown = 1.4;
        hit.sprite.setTint(0xffb0a0);
        this.scene.time.delayedCall(600, () => hit.sprite.clearTint());
      }
    }
    this.cars = this.cars.filter((car) => {
      const gone = car.y > bus.y + t.despawnBehind || car.y < bus.y - t.spawnAhead - 260 || car.y < this.world.endY - 60;
      if (gone) car.sprite.destroy();
      return !gone;
    });
    return events;
  }

  // Autos estacionados contra el cordón derecho entre parada y parada (nunca en la parada ni en los cruces).
  placeParked(rng) {
    const cfg = tuning.parked;
    const world = this.world;
    const keys = ['car0', 'car1', 'car2', 'car3', 'car4', 'car5', 'car6', 'car7', 'taxi', 'van'];
    for (let i = 0; i < world.stopYs.length - 1; i++) {
      if (!rng.chance(cfg.chance)) continue;
      const from = world.stopYs[i] - 240;
      const to = world.stopYs[i + 1] + 300;
      const count = rng.int(cfg.groupMin, cfg.groupMax);
      let y = rng.range(to + count * cfg.gap, from);
      for (let k = 0; k < count && y > to; k++, y -= cfg.gap + rng.range(0, 10)) {
        const s = world.path.sAt(y);
        if (world.isNearCrossing(y, 40) || world.path.nearCorner(s, 40) || !world.zoneAt(y).parked) continue;
        const key = rng.pick(keys);
        const tex = this.scene.textures.getFrame(key);
        const sprite = this.scene.add.image(cfg.x, y, key).setDepth(4);
        this.parked.push({ x: cfg.x, y, w: tex.realWidth, h: tex.realHeight, speed: 0, parked: true, sprite });
      }
    }
  }

  // Todo lo que hay que esquivar: autos andando y estacionados.
  obstacles() {
    return this.parked.length ? this.cars.concat(this.parked) : this.cars;
  }

  spawn(y, behind = false) {
    const lanes = tuning.world.laneCenters;
    // en la ruta el tercer carril es banquina: los autos van por los dos de la izquierda
    const laneIndex = this.rng.int(0, this.world.zoneAt(y).road ? 1 : 2);
    const lane = lanes[laneIndex];
    if (this.obstacles().some((c) => Math.abs(c.y - y) < 60 && Math.abs(c.x - lane) < 16)) return;
    if (this.world.path.nearCorner(this.world.path.sAt(y))) return;
    const roll = this.rng.next();
    let key = `car${this.rng.int(0, 7)}`;
    if (roll < 0.22) key = 'taxi';
    else if (roll < 0.3) key = 'van';
    else if (roll < 0.4) key = 'moto';
    const bad = this.rng.chance(tuning.traffic.badDriverChance);
    let behavior = null;
    if (bad) behavior = key === 'moto' ? 'zigzag' : key === 'taxi' ? 'brakeCheck' : this.rng.pick(behaviors.slice(0, 2));
    let speed = this.rng.range(tuning.traffic.speedMin, tuning.traffic.speedMax) * (key === 'moto' ? 1.25 : 1) * (this.weatherSpeed || 1);
    if (behind) speed = Math.max(speed, 175);
    const sprite = this.scene.add.image(lane, y, key).setDepth(5);
    const tex = this.scene.textures.getFrame(key);
    this.cars.push({
      x: lane, y, lane: laneIndex, targetX: lane, speed, cruise: speed, key, sprite,
      w: tex.realWidth, h: tex.realHeight, behavior, used: false, stunned: 0, brakeTimer: 0, zig: this.rng.range(0, 6), honked: 0
    });
  }

  drive(car, dt, bus) {
    const lanes = tuning.world.laneCenters;
    car.stunned = Math.max(0, car.stunned - dt);
    car.honked = Math.max(0, car.honked - dt);
    if (car.stunned <= 0) car.sprite.clearTint();
    const ahead = this.leader(car);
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
    if (path.curvatureAt(sCar) !== 0 || path.curvatureAt(sCar + 90) !== 0) desired = Math.min(desired, tuning.corners.safeSpeed - 10);
    // semáforo en rojo adelante: frena antes de la línea
    const lineY = this.world.lights ? this.world.lights.stopLineAhead(car.y - car.h / 2) : null;
    if (lineY !== null) {
      const gap = car.y - car.h / 2 - lineY;
      const stopDist = (car.speed * car.speed) / (2 * 220) + 4;
      if (gap < 5) desired = 0;
      else if (gap < stopDist + 26) desired = Math.min(desired, Math.max(0, (gap - 4) * 2.2));
    }
    // Mal conductor: se mete adelante del colectivo.
    const dyBus = bus.y - car.y;
    const cutTo = Phaser.Math.Clamp(bus.x > car.x ? car.x + 32 : car.x - 32, lanes[0], lanes[2]);
    if (car.behavior === 'cutIn' && !car.used && dyBus > 70 && dyBus < 120 && Math.abs(car.x - bus.x) > 18
      && !this.cars.some((c) => c !== car && Math.abs(c.x - cutTo) < 18 && Math.abs(c.y - car.y) < 60)) {
      car.targetX = cutTo;
      car.used = true;
      car.cruise *= 0.75;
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
      car.targetX = lanes[1] + Math.sin(car.zig) * 34;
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
    const blocked = stuckBehindBus || (gapAhead < 60 && ahead.speed < car.cruise * 0.6);
    car.blockedFor = blocked && car.behavior !== 'zigzag' ? (car.blockedFor || 0) + dt : 0;
    if (car.blockedFor > 0.8 && Math.abs(car.targetX - car.x) < 2) {
      const free = lanes.filter((lx) => Math.abs(lx - car.x) > 20 && Math.abs(lx - car.x) < 40)
        .find((lx) => this.laneFree(lx, car, bus));
      if (free !== undefined) car.targetX = free;
      car.blockedFor = 0;
    }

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
    car.sprite.setPosition(car.x, car.y);
    car.sprite.setRotation(Math.atan2(car.vx, Math.max(50, car.speed)) * 0.9);
  }

  laneFree(lx, car, bus) {
    if (Math.abs(bus.x - lx) < 24 && Math.abs(bus.y - car.y) < 90) return false;
    return !this.obstacles().some((c) => c !== car && Math.abs(c.x - lx) < 18 && Math.abs(c.y - car.y) < 70);
  }

  leader(car) {
    let best = null;
    for (const other of this.obstacles()) {
      const reach = (other.w + car.w) / 2 - 2;
      if (other === car || Math.abs(other.x - car.x) > reach || other.y >= car.y) continue;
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
    this.cars.forEach((c) => c.sprite.destroy());
    this.parked.forEach((c) => c.sprite.destroy());
    this.cars = [];
    this.parked = [];
  }
}

function carRect(car) {
  return { left: car.x - car.w / 2 + 1, right: car.x + car.w / 2 - 1, top: car.y - car.h / 2 + 1, bottom: car.y + car.h / 2 - 1 };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
