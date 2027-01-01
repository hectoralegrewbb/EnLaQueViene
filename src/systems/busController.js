import { tuning } from '../data/tuning.js';

// Física del colectivo. Dos cosas independientes:
// - velocidad: con crucero (semi y auto) anda solo y ACELERAR lo apura; sin crucero (manual) manda el pedal.
// - dirección: por carriles, un toque cambia de carril; con volante, asistencia para acomodarse en el carril.
// En las esquinas dobla solo: la calle ya viene doblada y el colectivo levanta el pie a tiempo.
export class BusController {
  constructor(scene, x, y, mods = {}) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    // mejoras del taller: multiplican aceleración, freno y suavidad
    this.mods = { accel: 1, brake: 1, soft: 1, top: 1, ...mods };
    this.speed = 0;
    this.lateral = 0;
    this.tilt = 0;
    this.braking = false;
    this.throttleLevel = 0;
    this.bump = 0;
    this.pitch = 0;
    this.goalLane = 2;
    this.signalTime = 0;
    this.turnSignal = 0;
    this.sinceHardBrake = 99;
    this.blinkTimer = 0;
    this.doorLevel = 0;
    this.brakeGrip = 1;
    this.steerGrip = 1;
    const cfg = tuning.bus;
    this.halfW = cfg.width / 2;
    this.halfL = cfg.length / 2;
    this.build(scene);
  }

  build(scene) {
    this.shadow = scene.add.image(this.x, this.y, 'busShadow').setDepth(4).setAlpha(0.34);
    this.sprite = scene.add.image(this.x, this.y, 'bus').setDepth(5);
    this.doors = scene.add.image(this.x, this.y, 'busDoors').setDepth(5.1).setVisible(false);
    this.brakeGlow = scene.add.image(this.x, this.y, 'brakeGlow').setDepth(6).setVisible(false);
    const blink = () => scene.add.image(this.x, this.y, 'blinker').setDepth(6).setVisible(false);
    this.blinkers = [blink(), blink(), blink(), blink()];
  }

  // input: {gas, brake, left, right, steer, shift, lanes, cruise}
  // road: {cap, speed, flow, hold, wait, stress} tope de velocidad, factor de la zona, ruta o autopista, puertas abiertas, espera el verde, estrés 0..1
  update(dt, input, road) {
    const events = { hardBrake: false, curbScrape: false, laneBlocked: false };
    this.updateSpeed(dt, input, road, events);
    if (input.lanes) this.steerByLane(dt, input, road);
    else this.steerFree(dt, input, road, events);
    this.y -= this.speed * dt;
    this.bump = Math.max(0, this.bump - dt * 3);
    this.blinkTimer += dt;
    this.signalTime = Math.max(0, this.signalTime - dt);
    if (this.signalTime <= 0) this.turnSignal = this.cornerSignal || 0;
    this.render(dt);
    return events;
  }

  updateSpeed(dt, input, road, events) {
    const cfg = tuning.bus;
    const before = this.speed;
    const held = road.hold || (road.wait && input.cruise && !input.gas);
    const push = input.gas && !input.brake && !held;
    const gas = input.cruise ? !input.brake && !held : push;
    this.braking = input.brake || held;
    this.footBrake = !!input.brake;
    this.throttleLevel = approach(this.throttleLevel, gas ? 1 : 0, dt * (gas ? 2 : 4));
    this.brakeHeld = this.braking ? (this.brakeHeld || 0) + dt : 0;
    const brakePower = Math.min(1, 0.42 + this.brakeHeld * 1.15);
    const brake = cfg.brake * this.mods.brake * this.brakeGrip;
    const lift = push || !input.cruise ? (road.flow ? cfg.boostFlow : cfg.boost) : 1;
    const wanted = cfg.cruiseSpeed * lift * road.speed * this.mods.top;
    const drag = input.cruise ? cfg.drag : cfg.coast;
    const top = Math.min(wanted, road.cap);
    this.stillTime = this.speed <= 0.5 && input.brake && !road.hold ? (this.stillTime || 0) + dt : 0;
    this.reversing = this.speed < -0.5 || (input.brake && this.canReverse !== false && this.stillTime > cfg.reverseDelay);
    if (this.speed < 0 || this.reversing) {
      if (gas && !input.brake) this.speed = Math.min(0, this.speed + brake * dt);
      else if (input.brake) this.speed = Math.max(-cfg.reverseSpeed, this.speed - cfg.reverseAccel * dt);
      else this.speed = Math.min(0, this.speed + cfg.drag * 3 * dt);
    } else if (this.braking) {
      this.speed = Math.max(0, this.speed - brake * (held ? 1.4 : brakePower) * dt);
    } else {
      const force = cfg.accel * this.mods.accel * this.throttleLevel * Math.max(0, 1 - this.speed / (Math.max(60, wanted) * 1.22)) * 1.7;
      this.speed = Math.max(0, this.speed + (force - drag * (1 - this.throttleLevel)) * dt);
      if (this.speed > top) this.speed = Math.max(top, this.speed - cfg.brake * 0.55 * dt);
    }
    // frenazo: freno a fondo viniendo rápido
    if (input.brake && !held && before > 138 / this.mods.soft && brakePower >= 1) events.hardBrake = true;
    this.sinceHardBrake = events.hardBrake ? 0 : this.sinceHardBrake + dt;
    const accel = (this.speed - before) / Math.max(dt, 0.001);
    this.pitch += (Math.max(-1, Math.min(1, accel / 200)) - this.pitch) * Math.min(1, dt * 7);
  }

  // Un toque, un carril: se corre con una curva suave y el giro puesto.
  steerByLane(dt, input, road) {
    const cfg = tuning.bus;
    const lanes = tuning.world.laneCenters;
    if (input.shift) {
      const next = Math.max(0, Math.min(lanes.length - 1, this.goalLane + input.shift));
      if (next !== this.goalLane) {
        this.goalLane = next;
        this.turnSignal = input.shift;
        this.signalTime = 0.9;
      }
    }
    const goal = lanes[this.goalLane] + (this.goalLane === 2 ? 1.5 : 0);
    // casi parado igual se corre: así se sale fácil de atrás de un estacionado
    const grip = Math.min(1, 0.34 + Math.abs(this.speed) / 110) * this.steerGrip;
    const sway = road.stress > 0.75 && this.speed > 60 ? Math.sin(this.blinkTimer * 5) * (road.stress - 0.75) * 26 : 0;
    const want = clamp((goal - this.x) * cfg.laneGain, -cfg.laneMax, cfg.laneMax) * grip + sway;
    this.lateral += (want - this.lateral) * Math.min(1, dt * 9);
    this.x = clamp(this.x + this.lateral * dt, tuning.world.roadLeft + this.halfW + 1, tuning.world.roadRight - this.halfW - 0.5);
    this.steerShown = Math.abs(goal - this.x) > 6 ? Math.sign(goal - this.x) : 0;
  }

  steerFree(dt, input, road, events) {
    const cfg = tuning.bus;
    const w = tuning.world;
    const digital = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const analog = input.steer || 0;
    const steer = analog !== 0 ? clamp(analog, -1, 1) : digital;
    this.wheel = approach(this.wheel || 0, steer, dt * (steer === 0 ? 5 : analog !== 0 ? 9 : 3.6));
    const grip = Math.min(1, 0.12 + Math.abs(this.speed) / 130);
    let target = this.wheel * cfg.steerRate * grip * this.steerGrip;
    if (this.assistX != null && Math.abs(this.wheel) < 0.08 && this.speed > 12) target = clamp((this.assistX - this.x) * cfg.assistGain, -cfg.assistMax, cfg.assistMax) * grip;
    this.lateral += (target - this.lateral) * Math.min(1, dt * (4.8 - road.stress * 1.5));
    this.x += this.lateral * dt;
    const min = w.roadLeft + this.halfW + 1;
    const max = w.roadRight - this.halfW - 0.5;
    if (this.x < min || this.x > max) {
      if (this.speed > 40 && Math.abs(this.lateral) > 14) events.curbScrape = true;
      this.x = clamp(this.x, min, max);
      this.lateral *= -0.15;
      this.wheel *= 0.5;
    }
    this.goalLane = nearest(w.laneCenters, this.x);
    this.steerShown = steer;
  }

  // Distancia que recorre hasta quedar parado si frena ahora (el freno se endurece de a poco).
  stoppingDistance() {
    if (this.speed <= 0) return 0;
    const step = 1 / 60;
    const brake = tuning.bus.brake * this.mods.brake * this.brakeGrip;
    let v = this.speed;
    let held = this.braking ? this.brakeHeld || 0 : 0;
    let d = 0;
    for (let i = 0; i < 600 && v > 0; i++) {
      v = Math.max(0, v - brake * Math.min(1, 0.42 + held * 1.15) * step);
      d += v * step;
      held += step;
    }
    return d;
  }

  render(dt = 0) {
    const shake = this.bump > 0 ? Math.sin(this.bump * 60) * this.bump * 2 : 0;
    const heading = Math.atan2(this.lateral, Math.max(70, Math.abs(this.speed))) * 0.85 * Math.sign(this.speed || 1);
    this.tilt += (heading - this.tilt) * Math.min(1, dt * 8);
    const x = this.x + shake;
    const r = this.tilt;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    // suspensión: cabecea al frenar y se mece apenas con el motor en marcha
    const idle = Math.sin(this.blinkTimer * 21) * 0.0022;
    const sy = 1 - Math.abs(this.pitch) * 0.022 + idle;
    const sx = 1 + Math.abs(this.pitch) * 0.012 - idle;
    const nose = this.pitch * -1.3;
    const at = (obj, dx, dy) => obj.setPosition(x + dx * cos - dy * sin, this.y + dx * sin + dy * cos).setRotation(r);
    at(this.shadow, 3.4, 4.6 - nose);
    at(this.sprite, 0, nose).setScale(sx, sy);
    this.doorLevel = approach(this.doorLevel, this.doorsAre ? 1 : 0, dt * 5);
    at(this.doors, this.halfW + 0.5 + this.doorLevel * 1.6, nose).setVisible(this.doorLevel > 0.02).setAlpha(this.doorLevel);
    const stopping = (this.braking && Math.abs(this.speed) > 1) || this.speed < -0.5 || this.doorsAre;
    at(this.brakeGlow, 0, this.halfL - 2 + nose).setVisible(!!stopping);
    if (this.speed < -0.5) this.brakeGlow.setTint(0xfff3b0); else this.brakeGlow.clearTint();
    const on = Math.floor(this.blinkTimer * 3.2) % 2 === 0;
    const side = this.turnSignal || 0;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sxn, syn], i) => {
      at(this.blinkers[i], sxn * (this.halfW - 1), syn * (this.halfL - 3)).setVisible(on && (this.hazard || side === sxn));
    });
  }

  setDoorsOpen(open) {
    this.doorsAre = open;
    this.hazard = open;
  }
}

function approach(value, target, step) {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function nearest(list, x) {
  return list.reduce((best, v, i) => (Math.abs(v - x) < Math.abs(list[best] - x) ? i : best), 0);
}
