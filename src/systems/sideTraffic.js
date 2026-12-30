// Tránsito de decorado al costado izquierdo: la mano contraria de la ruta (vienen de frente)
// o la autopista al lado de la colectora (pasan más rápido). No choca con nada: da vida al tramo.
const lanes = [13, 39];
const keys = ['car0', 'car1', 'car2', 'car3', 'car4', 'car5', 'car6', 'car7', 'taxi', 'van'];
const maxCars = 7;

export class SideTraffic {
  constructor(scene, world, rng) {
    this.scene = scene;
    this.world = world;
    this.rng = rng;
    this.cars = [];
    this.timer = 0;
  }

  update(dt, bus) {
    this.cars = this.cars.filter((c) => {
      c.y += c.vy * dt;
      c.sprite.y = c.y;
      const gone = Math.abs(c.y - bus.y) > 1000 || this.world.zoneAt(c.y).sideTraffic !== c.kind;
      if (gone) c.sprite.destroy();
      return !gone;
    });
    this.timer -= dt;
    if (this.timer > 0 || this.cars.length >= maxCars) return;
    this.timer = this.rng.range(0.5, 1.3);
    const kind = this.world.zoneAt(bus.y - 300).sideTraffic || this.world.zoneAt(bus.y).sideTraffic;
    if (!kind) return;
    const lane = this.rng.pick(lanes);
    // de frente aparecen adelante; en la autopista, unos atrás (te pasan) y otros adelante
    const ahead = kind === 'oncoming' || this.rng.chance(0.4);
    const y = ahead ? bus.y - this.rng.range(650, 850) : bus.y + this.rng.range(450, 600);
    if (this.world.zoneAt(y).sideTraffic !== kind) return;
    if (this.cars.some((c) => c.x === lane && Math.abs(c.y - y) < 70)) return;
    const vy = kind === 'oncoming' ? this.rng.range(150, 230) : -this.rng.range(260, 340);
    const sprite = this.scene.add.image(lane, y, this.rng.pick(this.scene.fleet ? this.scene.fleet.car : keys)).setDepth(4).setFlipY(kind === 'oncoming');
    this.cars.push({ x: lane, y, vy, kind, sprite });
  }
}
