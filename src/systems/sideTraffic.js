import { tuning } from '../data/tuning.js';

// Tránsito de los carriles del costado izquierdo: la mano contraria de una avenida o los demás
// carriles de una ancha. Respeta los semáforos y al de adelante; no choca con el colectivo.
// Cuando su calle se angosta se acomoda al carril de adentro, y cuando se termina dobla
// en la esquina y se va: nunca desaparece de golpe a la vista.
const maxCars = 9;
const lookAhead = 70;
const exitTime = 0.8;

export class SideTraffic {
  constructor(scene, world, rng) {
    this.scene = scene;
    this.world = world;
    this.rng = rng;
    this.cars = [];
    this.timer = 0;
  }

  laneX(k) {
    const w = tuning.world;
    return w.roadLeft - w.divider - (k + 0.5) * w.sideLane;
  }

  update(dt, bus) {
    this.cars.forEach((c) => this.drive(c, dt));
    this.cars = this.cars.filter((c) => {
      const gone = Math.abs(c.y - bus.y) > 1150 || (c.exiting && c.exitT >= exitTime);
      if (gone) this.remove(c);
      return !gone;
    });
    this.timer -= dt;
    if (this.timer > 0 || this.cars.length >= maxCars) return;
    this.timer = this.rng.range(0.35, 1);
    this.spawn(bus);
  }

  remove(c) {
    c.sprite.destroy();
    c.shadow.destroy();
  }

  // ¿La calle sigue igual un buen trecho hacia donde va? Si no, el auto no nace ahí.
  roadHolds(y, dir, kind, lane, reach) {
    for (let d = 0; d <= reach; d += 40) {
      const seg = this.world.segmentAt(y + dir * d);
      if (seg.kind !== kind || lane >= seg.lanes) return false;
    }
    return true;
  }

  spawn(bus) {
    // de frente aparecen adelante; en nuestra mano, unos de atrás y otros adelante
    const seg0 = this.world.segmentAt(bus.y - 400);
    const ahead = seg0.kind === 1 || this.rng.chance(0.5);
    const y = ahead ? bus.y - this.rng.range(720, 980) : bus.y + this.rng.range(360, 520);
    const seg = this.world.segmentAt(y);
    if (!seg.lanes) return;
    const lane = this.rng.int(0, seg.lanes - 1);
    const dir = seg.kind === 1 ? 1 : -1;
    if (!this.roadHolds(y, dir, seg.kind, lane, 240)) return;
    if (this.cars.some((c) => c.lane === lane && Math.abs(c.y - y) < 84)) return;
    const fleet = this.scene.fleet;
    const tex = this.rng.pick(this.rng.chance(0.12) ? fleet.van : this.rng.chance(0.18) ? fleet.taxi : fleet.car);
    const frame = this.scene.textures.getFrame(tex);
    const x = this.laneX(lane);
    const cruise = this.rng.range(150, 215) * this.world.zoneAt(y).speed;
    const shadow = this.scene.add.image(x + 2, y + 3, 'carShadow').setDepth(4).setAlpha(0.28).setDisplaySize(frame.realWidth, frame.realHeight);
    const sprite = this.scene.add.image(x, y, tex).setDepth(4.6).setFlipY(dir > 0);
    this.cars.push({ x, y, vx: 0, lane, kind: seg.kind, dir, cruise, speed: cruise, h: frame.realHeight, w: frame.realWidth, sprite, shadow, exiting: false, exitT: 0 });
  }

  // Auto que dobló desde una calle transversal y se suma a estos carriles.
  adopt({ y, lane, tex, speed, cruise }) {
    const seg = this.world.segmentAt(y);
    if (!seg.lanes || lane >= seg.lanes) return null;
    const frame = this.scene.textures.getFrame(tex);
    const x = this.laneX(lane);
    const dir = seg.kind === 1 ? 1 : -1;
    const shadow = this.scene.add.image(x + 2, y + 3, 'carShadow').setDepth(4).setAlpha(0.28).setDisplaySize(frame.realWidth, frame.realHeight);
    const sprite = this.scene.add.image(x, y, tex).setDepth(4.6).setFlipY(dir > 0);
    const car = { x, y, vx: 0, lane, kind: seg.kind, dir, cruise: cruise * this.world.zoneAt(y).speed, speed, h: frame.realHeight, w: frame.realWidth, sprite, shadow, exiting: false, exitT: 0 };
    this.cars.push(car);
    return car;
  }

  // Mira la calle un poco más adelante: si pierde su carril se corre adentro, si se termina dobla.
  planAhead(c) {
    if (c.exiting) return;
    const next = this.world.segmentAt(c.y + c.dir * lookAhead);
    if (next.kind === c.kind && c.lane < next.lanes) return;
    const inner = next.kind === c.kind && next.lanes ? next.lanes - 1 : -1;
    const blocked = inner >= 0 && this.cars.some((o) => o !== c && o.lane === inner && Math.abs(o.y - c.y) < (o.h + c.h) / 2 + 20);
    if (inner >= 0 && !blocked) c.lane = inner;
    else { c.exiting = true; c.exitT = 0; }
  }

  drive(c, dt) {
    this.planAhead(c);
    let want = c.cruise;
    const front = c.y + c.dir * c.h / 2;
    // el de adelante en su carril
    this.cars.forEach((o) => {
      if (o === c || o.lane !== c.lane || o.kind !== c.kind || o.exiting) return;
      const gap = (o.y - c.y) * c.dir - (o.h + c.h) / 2;
      if (gap > -4 && gap < 60) want = Math.min(want, gap < 8 ? 0 : o.speed * 0.95);
    });
    // semáforos: la línea del que viene de frente está del otro lado del cruce
    if (!c.exiting) {
      (this.world.lights ? this.world.lights.lights : []).forEach((l) => {
        if (l.state === 'g') return;
        const line = c.dir < 0 ? l.lineY : (l.farY ?? l.y - 40);
        const gap = (line - front) * c.dir;
        if (gap > -2 && gap < 90) want = Math.min(want, gap < 6 ? 0 : gap * 2);
      });
    }
    const cap = this.world.path.speedCapAt(-c.y);
    want = Math.min(want, cap * 1.05);
    if (c.exiting) want = Math.min(want, 70);
    c.braking = want < c.speed - 6;
    c.speed += Math.max(-280 * dt, Math.min(110 * dt, want - c.speed));
    c.speed = Math.max(0, c.speed);
    c.y += c.dir * c.speed * dt;
    this.steer(c, dt);
  }

  // Movimiento de costado: cambio de carril suave o la doblada hacia afuera de nuestra calle.
  steer(c, dt) {
    let wantVx;
    if (c.exiting) {
      c.exitT += dt;
      wantVx = -95;
      const fade = Math.max(0, 1 - Math.max(0, c.exitT - exitTime * 0.35) / (exitTime * 0.65));
      c.sprite.setAlpha(fade);
      c.shadow.setAlpha(0.28 * fade);
    } else {
      wantVx = Math.max(-45, Math.min(45, (this.laneX(c.lane) - c.x) * 2.6));
    }
    c.vx += (wantVx - c.vx) * Math.min(1, dt * 6);
    c.x += c.vx * dt;
    const vy = c.dir * Math.max(30, c.speed);
    const rot = c.dir > 0 ? -Math.atan2(c.vx, vy) : Math.atan2(c.vx, -vy);
    c.sprite.setPosition(c.x, c.y).setRotation(rot);
    c.shadow.setPosition(c.x + 2, c.y + 3).setRotation(rot);
  }
}
