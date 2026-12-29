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

    this.shadow = scene.add.rectangle(x + 2, y + 3, cfg.width, cfg.length, 0x000000, 0.3).setDepth(4);
    this.sprite = scene.add.image(x, y, 'bus').setDepth(5);
    this.doors = scene.add.image(x + this.halfW + 1, y, 'busDoors').setDepth(5).setVisible(false);
    this.brakeGlow = scene.add.image(x, y + this.halfL - 2, 'brakeGlow').setDepth(6).setVisible(false);
    this.blinkerL = scene.add.image(x - this.halfW + 1, y - this.halfL + 3, 'blinker').setDepth(6).setVisible(false);
    this.blinkerR = scene.add.image(x + this.halfW - 1, y - this.halfL + 3, 'blinker').setDepth(6).setVisible(false);
    this.blinkTimer = 0;
  }

  // input: {gas, brake, left, right}; locked: no se puede mover (cobrando con puertas abiertas también se puede, a propósito)
  // curvature: curvatura de la calle (con signo, positiva doblando a la derecha).
  update(dt, input, stressRatio, curvature = 0) {
    const cfg = tuning.bus;
    const events = { hardBrake: false, curbScrape: false, cornerFast: false };
    this.throttle = input.gas && !input.brake;
    this.braking = input.brake;
    const before = this.speed;
    // El freno entra suave y se endurece si lo mantenés: frenar con tiempo no molesta a nadie.
    this.brakeHeld = input.brake ? (this.brakeHeld || 0) + dt : 0;
    const brakePower = Math.min(1, 0.4 + this.brakeHeld * 1.1);
    if (input.brake) {
      this.speed = Math.max(0, this.speed - cfg.brake * brakePower * dt);
    } else if (input.gas) {
      const top = cfg.maxSpeed * (1 + stressRatio * 0.08);
      this.speed = Math.min(top, this.speed + cfg.accel * (1 - this.speed / (top * 1.25)) * dt * 1.6);
    } else {
      this.speed = Math.max(0, this.speed - cfg.drag * dt);
    }
    if (input.brake && before > 140 && brakePower >= 1) events.hardBrake = true;

    // Dirección: responde más rápido a mayor velocidad, con algo de nervio si estás estresado.
    const steerInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const grip = Math.min(1, 0.35 + this.speed / 160);
    const target = steerInput * cfg.steerRate * grip;
    this.lateral += (target - this.lateral) * Math.min(1, dt * (6 - stressRatio * 2.5));
    this.wobble += dt * 7;
    const jitter = stressRatio > 0.7 && this.speed > 40 ? Math.sin(this.wobble) * (stressRatio - 0.7) * 22 : 0;
    this.x += (this.lateral + jitter) * dt;
    // En la curva el colectivo se va hacia afuera: hay que doblar con el volante y bajar la velocidad.
    if (curvature !== 0) {
      this.x -= curvature * this.speed * this.speed * tuning.corners.drift * dt;
      if (this.speed > tuning.corners.fastSpeed) events.cornerFast = true;
    }

    const w = tuning.world;
    const minX = w.roadLeft + this.halfW + 1;
    const maxX = w.roadRight - this.halfW - 1;
    if (this.x < minX || this.x > maxX) {
      if (this.speed > 40) events.curbScrape = true;
      this.x = Phaser.Math.Clamp(this.x, minX, maxX);
      this.lateral *= -0.2;
      this.speed *= this.speed > 40 ? 0.985 : 1;
    }

    this.y -= this.speed * dt;
    this.tilt = Phaser.Math.Linear(this.tilt, (this.lateral / cfg.steerRate) * 0.06, Math.min(1, dt * 8));
    this.bump = Math.max(0, this.bump - dt * 3);
    this.blinkTimer += dt;
    this.render(steerInput);
    return events;
  }

  render(steerInput) {
    const shake = this.bump > 0 ? Math.sin(this.bump * 60) * this.bump * 2 : 0;
    const x = this.x + shake;
    this.sprite.setPosition(x, this.y).setRotation(this.tilt);
    this.shadow.setPosition(x + 2, this.y + 3).setRotation(this.tilt);
    this.doors.setPosition(x + this.halfW + 1, this.y).setRotation(this.tilt);
    this.brakeGlow.setPosition(x, this.y + this.halfL - 2).setVisible(this.braking && this.speed > 1);
    const blinkOn = Math.floor(this.blinkTimer * 3) % 2 === 0;
    const signal = this.turnSignal || 0;
    this.blinkerL.setPosition(x - this.halfW + 1, this.y - this.halfL + 3).setVisible((steerInput < 0 || signal < 0) && blinkOn);
    this.blinkerR.setPosition(x + this.halfW - 1, this.y - this.halfL + 3).setVisible((steerInput > 0 || signal > 0 || this.hazard) && blinkOn);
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
