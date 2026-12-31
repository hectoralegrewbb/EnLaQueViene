import { tuning } from '../data/tuning.js';

// Tránsito de los carriles del costado izquierdo: la mano contraria de una avenida o los demás
// carriles de una ancha. Respeta los semáforos y al de adelante; no choca con el colectivo.
const maxCars = 9;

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
      const seg = this.world.segmentAt(c.y);
      const gone = Math.abs(c.y - bus.y) > 1150 || seg.kind !== c.kind || c.lane >= seg.lanes;
      if (gone) { c.sprite.destroy(); c.shadow.destroy(); }
      return !gone;
    });
    this.timer -= dt;
    if (this.timer > 0 || this.cars.length >= maxCars) return;
    this.timer = this.rng.range(0.35, 1);
    this.spawn(bus);
  }

  spawn(bus) {
    // de frente aparecen adelante; en nuestra mano, unos de atrás y otros adelante
    const seg0 = this.world.segmentAt(bus.y - 400);
    const ahead = seg0.kind === 1 || this.rng.chance(0.5);
    const y = ahead ? bus.y - this.rng.range(720, 980) : bus.y + this.rng.range(360, 520);
    const seg = this.world.segmentAt(y);
    if (!seg.lanes) return;
    const lane = this.rng.int(0, seg.lanes - 1);
    if (this.cars.some((c) => c.lane === lane && Math.abs(c.y - y) < 84)) return;
    const fleet = this.scene.fleet;
    const tex = this.rng.pick(this.rng.chance(0.12) ? fleet.van : this.rng.chance(0.18) ? fleet.taxi : fleet.car);
    const frame = this.scene.textures.getFrame(tex);
    const x = this.laneX(lane);
    const dir = seg.kind === 1 ? 1 : -1;
    const cruise = this.rng.range(150, 215) * this.world.zoneAt(y).speed;
    const shadow = this.scene.add.image(x + 2, y + 3, 'carShadow').setDepth(4).setAlpha(0.28).setDisplaySize(frame.realWidth, frame.realHeight);
    const sprite = this.scene.add.image(x, y, tex).setDepth(4.6).setFlipY(dir > 0);
    this.cars.push({ x, y, lane, kind: seg.kind, dir, cruise, speed: cruise, h: frame.realHeight, w: frame.realWidth, sprite, shadow });
  }

  drive(c, dt) {
    let want = c.cruise;
    const front = c.y + c.dir * c.h / 2;
    // el de adelante en su carril
    this.cars.forEach((o) => {
      if (o === c || o.lane !== c.lane || o.kind !== c.kind) return;
      const gap = (o.y - c.y) * c.dir - (o.h + c.h) / 2;
      if (gap > -4 && gap < 60) want = Math.min(want, gap < 8 ? 0 : o.speed * 0.95);
    });
    // semáforos: la línea del que viene de frente está del otro lado del cruce
    (this.world.lights ? this.world.lights.lights : []).forEach((l) => {
      if (l.state === 'g') return;
      const line = c.dir < 0 ? l.lineY : (l.farY ?? l.y - 40);
      const gap = (line - front) * c.dir;
      if (gap > -2 && gap < 90) want = Math.min(want, gap < 6 ? 0 : gap * 2);
    });
    const cap = this.world.path.speedCapAt(-c.y);
    want = Math.min(want, cap * 1.05);
    c.braking = want < c.speed - 6;
    c.speed += Math.max(-280 * dt, Math.min(110 * dt, want - c.speed));
    c.speed = Math.max(0, c.speed);
    c.y += c.dir * c.speed * dt;
    c.sprite.y = c.y;
    c.shadow.y = c.y + 3;
  }
}
