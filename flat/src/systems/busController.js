import { tuning } from '../data/tuning.js';

// Física simple del colectivo: acelerar, frenar, doblar. El mundo avanza hacia y negativa.
export class BusController {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.speed = 0;
    this.lateral = 0;
    this.tilt = 0;
    this.braking = false;
    this.throttle = false;
    this.wobble = 0;
    this.bump = 0;
    const cfg = tuning.bus;
    this.halfW = cfg.width / 2;
    this.halfL = cfg.length / 2;

    this.shadow = scene.add.rectangle(x + 2, y + 3, cfg.width, cfg.length, 0x10121c, 0.25).setDepth(4);
    this.sprite = scene.add.image(x, y, 'bus').setDepth(5);
    this.doors = scene.add.image(x + this.halfW + 1, y, 'busDoors').setDepth(5).setVisible(false);
    this.brakeGlow = scene.add.image(x, y + this.halfL - 2, 'brakeGlow').setDepth(6).setVisible(false);
    this.blinkerL = scene.add.image(x - this.halfW + 1, y - this.halfL + 3, 'blinker').setDepth(6).setVisible(false);
    this.blinkerR = scene.add.image(x + this.halfW - 1, y - this.halfL + 3, 'blinker').setDepth(6).setVisible(false);
    this.blinkTimer = 0;
  }

  // input: {gas, brake, left, right, steer}. steer: volante analógico de -1 a 1 (táctil).
  // curvature: curvatura de la calle (con signo, positiva doblando a la derecha).
  update(dt, input, stressRatio, curvature = 0) {
    const cfg = tuning.bus;
    const events = { hardBrake: false, curbScrape: false, cornerFast: false };
    this.throttle = input.gas && !input.brake;
    this.braking = input.brake;
    const before = this.speed;
    // El acelerador entra de a poco (motor diésel) y el freno se endurece si lo mantenés.
    this.throttleLevel = approach(this.throttleLevel || 0, this.throttle ? 1 : 0, dt * (this.throttle ? 1.8 : 4));
    this.brakeHeld = input.brake ? (this.brakeHeld || 0) + dt : 0;
    const brakePower = Math.min(1, 0.4 + this.brakeHeld * 1.1);
    const top = (this.speedCap || cfg.maxSpeed) * (1 + stressRatio * 0.08);
    // Marcha atrás: parado, si mantenés el freno un momento, el colectivo retrocede despacio.
    this.stillTime = this.speed <= 0.5 && input.brake ? (this.stillTime || 0) + dt : 0;
    this.reversing = this.speed < -0.5 || (input.brake && this.canReverse !== false && this.stillTime > cfg.reverseDelay);
    if (this.speed < 0 || this.reversing) {
      if (input.gas) this.speed = Math.min(0, this.speed + cfg.brake * dt);
      else if (input.brake) this.speed = Math.max(-cfg.reverseSpeed, this.speed - cfg.reverseAccel * dt);
      else this.speed = Math.min(0, this.speed + cfg.drag * 3 * dt);
    } else if (input.brake) {
      this.speed = Math.max(0, this.speed - cfg.brake * (this.brakeGrip || 1) * brakePower * dt);
    } else {
      const push = cfg.accel * this.throttleLevel * Math.max(0, 1 - this.speed / (top * 1.25)) * 1.6;
      this.speed = Math.max(0, this.speed + (push - cfg.drag * (1 - this.throttleLevel)) * dt);
      if (this.speed > top) this.speed = Math.max(top, this.speed - cfg.brake * 0.5 * dt);
    }
    if (input.brake && before > 140 && brakePower >= 1) events.hardBrake = true;
    this.sinceHardBrake = events.hardBrake ? 0 : (this.sinceHardBrake ?? 99) + dt;

    // Volante: analógico (táctil) o con flechas. Gira y vuelve al centro de a poco.
    const digital = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const analog = input.steer || 0;
    const steerInput = analog !== 0 ? Phaser.Math.Clamp(analog, -1, 1) : digital;
    const steerSpeed = steerInput === 0 ? 5 : analog !== 0 ? 9 : 3.4;
    this.wheel = approach(this.wheel || 0, steerInput, dt * steerSpeed);
    const grip = Math.min(1, 0.12 + Math.abs(this.speed) / 140);
    let target = this.wheel * cfg.steerRate * grip * (this.steerGrip || 1);
    // Asistencia de carril: con el volante suelto, el colectivo se acomoda solo al carril más cercano.
    if (this.assistX != null && Math.abs(this.wheel) < 0.08 && this.speed > 12) {
      target = Phaser.Math.Clamp((this.assistX - this.x) * cfg.assistGain, -cfg.assistMax, cfg.assistMax) * grip;
    }
    this.lateral += (target - this.lateral) * Math.min(1, dt * (4.5 - stressRatio * 1.5));
    this.wobble += dt * 7;
    const jitter = stressRatio > 0.7 && this.speed > 40 ? Math.sin(this.wobble) * (stressRatio - 0.7) * 22 : 0;
    this.x += (this.lateral + jitter) * dt;
    // En la curva el colectivo se va hacia afuera: hay que doblar con el volante y bajar la velocidad.
    if (curvature !== 0) {
      this.x -= curvature * this.speed * this.speed * tuning.corners.drift * dt;
      if (this.speed > tuning.corners.fastSpeed) events.cornerFast = true;
    }

    const w = tuning.world;
    const lim = this.limits || { minX: w.roadLeft + this.halfW + 1, maxX: w.roadRight - this.halfW - 1, scrape: true };
    if (this.x < lim.minX || this.x > lim.maxX) {
      if (lim.scrape && this.speed > 40) events.curbScrape = true;
      this.x = Phaser.Math.Clamp(this.x, lim.minX, lim.maxX);
      this.lateral *= -0.15;
      this.wheel *= 0.5;
      this.speed *= lim.scrape && this.speed > 40 ? 0.985 : 1;
    }
    if (lim.minY !== undefined && this.y - this.speed * dt < lim.minY) {
      this.y = lim.minY;
      this.speed = 0;
    }

    this.y -= this.speed * dt;
    // el colectivo apunta hacia donde va: ángulo según el desplazamiento lateral y la velocidad
    const heading = Math.atan2(this.lateral, Math.max(60, Math.abs(this.speed))) * 0.9 * Math.sign(this.speed || 1);
    this.tilt = Phaser.Math.Linear(this.tilt, heading, Math.min(1, dt * 7));
    this.bump = Math.max(0, this.bump - dt * 3);
    this.blinkTimer += dt;
    this.steerShown = steerInput;
    this.render(steerInput);
    return events;
  }

  // Distancia que recorre hasta quedar parado si frena ahora (con el freno que se endurece de a poco).
  stoppingDistance() {
    const cfg = tuning.bus;
    const step = 1 / 60;
    if (this.speed <= 0) return 0;
    let v = this.speed;
    let held = this.braking ? this.brakeHeld || 0 : 0;
    let d = 0;
    for (let i = 0; i < 600 && v > 0; i++) {
      v = Math.max(0, v - cfg.brake * (this.brakeGrip || 1) * Math.min(1, 0.4 + held * 1.1) * step);
      d += v * step;
      held += step;
    }
    return d;
  }

  render(steerInput) {
    const shake = this.bump > 0 ? Math.sin(this.bump * 60) * this.bump * 2 : 0;
    const x = this.x + shake;
    const r = this.tilt;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    // piezas pegadas al colectivo: se giran con él
    const at = (obj, dx, dy) => obj.setPosition(x + dx * cos - dy * sin, this.y + dx * sin + dy * cos).setRotation(r);
    at(this.sprite, 0, 0);
    at(this.shadow, 2, 3);
    at(this.doors, this.halfW + 1, 0);
    at(this.brakeGlow, 0, this.halfL - 2).setVisible((this.braking && this.speed > 1) || this.speed < -0.5);
    if (this.speed < -0.5) this.brakeGlow.setTint(0xfff3b0); else this.brakeGlow.clearTint();
    const blinkOn = Math.floor(this.blinkTimer * 3) % 2 === 0;
    const signal = this.turnSignal || 0;
    at(this.blinkerL, -this.halfW + 1, -this.halfL + 3).setVisible((steerInput < -0.3 || signal < 0) && blinkOn);
    at(this.blinkerR, this.halfW - 1, -this.halfL + 3).setVisible((steerInput > 0.3 || signal > 0 || this.hazard) && blinkOn);
  }

  setDoorsOpen(open) {
    this.doors.setVisible(open);
  }

  hit(strength) {
    this.bump = Math.min(1, strength);
    this.speed *= 0.35;
  }

  getRect() {
    return { left: this.x - this.halfW + 2, right: this.x + this.halfW - 2, top: this.y - this.halfL + 2, bottom: this.y + this.halfL - 2 };
  }
}

function approach(value, target, step) {
  if (value < target) return Math.min(target, value + step);
  return Math.max(target, value - step);
}
