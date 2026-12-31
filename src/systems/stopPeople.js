import { tuning } from '../data/tuning.js';
import { walkerKey } from '../art/peopleArt.js';

// La gente de la parada que se ve en la vereda: espera, sube en fila, baja caminando y a veces llega corriendo.
export class StopPeople {
  constructor(scene, world, rng) {
    this.scene = scene;
    this.world = world;
    this.rng = rng;
    this.sprites = new Map();
    this.byStop = {};
  }

  slot(index, i) {
    const x0 = tuning.world.roadRight + 9;
    return { x: x0 + (i % 2) * 9, y: this.world.stopYs[index] - 24 + Math.floor(i / 2) * 11 + (i % 2) * 4 };
  }

  place(index, queue) {
    this.byStop[index] = queue.slice();
    queue.forEach((p, i) => {
      const at = this.slot(index, i);
      const sprite = this.scene.add.image(at.x, at.y, walkerKey(this.scene, p.look)).setDepth(6);
      this.sprites.set(p, sprite);
      // se balancean apenas; el pasado de copas, bastante
      const drunk = p.type === 'borracho';
      this.scene.tweens.add({ targets: sprite, angle: { from: drunk ? -14 : -4, to: drunk ? 14 : 4 }, duration: drunk ? 620 : this.rng.int(900, 1600), yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: this.rng.int(0, 700) });
    });
  }

  take(p) {
    const sprite = this.sprites.get(p);
    this.sprites.delete(p);
    if (sprite) this.scene.tweens.killTweensOf(sprite);
    return sprite;
  }

  // La fila avanza un lugar cada vez que sube uno.
  advance(index, queue) {
    queue.forEach((p, i) => {
      const sprite = this.sprites.get(p);
      if (!sprite) return;
      const at = this.slot(index, i);
      this.scene.tweens.add({ targets: sprite, x: at.x, y: at.y, duration: 260, ease: 'Sine.out' });
    });
  }

  walkOn(p, bus) {
    const sprite = this.take(p);
    if (!sprite) return;
    this.scene.tweens.add({
      targets: sprite, x: bus.x + 13, y: bus.y - 21, angle: 0, alpha: { from: 1, to: 0.1 }, duration: tuning.boarding.walkInTime * 900,
      onComplete: () => sprite.destroy()
    });
  }

  walkOff(bus, p) {
    const sprite = this.scene.add.image(bus.x + 13, bus.y + 9, walkerKey(this.scene, p.look)).setDepth(6).setAlpha(0.2);
    const down = this.rng.chance(0.5) ? 1 : -1;
    const x = tuning.world.roadRight + this.rng.range(12, 21);
    this.scene.tweens.add({
      targets: sprite, x, y: bus.y + this.rng.range(6, 26), alpha: 1, duration: 480,
      onComplete: () => this.scene.tweens.add({ targets: sprite, y: sprite.y + down * 120, alpha: { from: 1, to: 0 }, duration: 3600, onComplete: () => sprite.destroy() })
    });
  }

  // Viene corriendo desde atrás para alcanzar el colectivo.
  startRunner(index, p, seconds) {
    const y = this.world.stopYs[index];
    const sprite = this.scene.add.image(tuning.world.roadRight + 14, y + 190, walkerKey(this.scene, p.look)).setDepth(6);
    this.sprites.set(p, sprite);
    this.scene.tweens.add({ targets: sprite, y: y - 20, x: tuning.world.roadRight + 9, duration: seconds * 1000, ease: 'Linear' });
    this.scene.tweens.add({ targets: sprite, angle: { from: -12, to: 12 }, duration: 130, yoyo: true, repeat: -1 });
  }

  stopRunner(p) {
    const sprite = this.take(p);
    if (!sprite) return;
    this.scene.tweens.add({ targets: sprite, angle: 0, duration: 200 });
    this.scene.tweens.add({ targets: sprite, alpha: 0, delay: 3500, duration: 600, onComplete: () => sprite.destroy() });
  }

  // Se pasó de largo: los que esperaban saltan de bronca y se van.
  shout(index) {
    (this.byStop[index] || []).forEach((p) => {
      const sprite = this.take(p);
      if (!sprite) return;
      this.scene.tweens.add({ targets: sprite, scale: 1.25, duration: 140, yoyo: true, repeat: 3 });
      this.scene.tweens.add({ targets: sprite, alpha: 0, delay: 2600, duration: 600, onComplete: () => sprite.destroy() });
    });
  }

  clear(index) {
    this.shout(index);
  }

  destroy() {
    this.sprites.clear();
  }
}
