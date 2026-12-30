import { tuning } from '../data/tuning.js';

// Guía de frenado: al acercarte a la parada, una silueta en la calle muestra dónde quedaría
// el colectivo si frenás ahora. Verde = parada perfecta, amarillo = bien, rojo = te pasás.
const colors = { perfect: 0x6ee07f, ok: 0xffd166, far: 0xff8a73, early: 0x8fb3ff };

export class BrakeGuide {
  constructor(scene) {
    this.ghost = scene.add.graphics().setDepth(3.5);
    this.zone = scene.add.graphics().setDepth(-1.5);
    this.alpha = 0;
  }

  update(dt, bus, state, stopY, visiting) {
    const cfg = tuning.bus;
    const dist = stopY === null ? Infinity : bus.y - stopY;
    const active = !visiting && state.phase === 'route' && dist < 560 && dist > -cfg.dockWindow && bus.speed > 6;
    this.alpha += ((active ? 1 : 0) - this.alpha) * Math.min(1, dt * 6);
    this.ghost.setVisible(this.alpha > 0.03);
    this.zone.setVisible(this.alpha > 0.03);
    if (!this.ghost.visible || stopY === null) return null;

    const predictedY = bus.y - bus.stoppingDistance();
    const err = predictedY - stopY;
    // err > 0: quedarías antes del cartel; err < 0: te pasarías
    let kind = 'far';
    if (Math.abs(err) <= cfg.perfectRange) kind = 'perfect';
    else if (Math.abs(err) <= cfg.dockRange) kind = 'ok';
    else if (err > 0) kind = 'early';
    const color = colors[kind];
    const a = this.alpha;

    const g = this.ghost;
    g.clear();
    g.setPosition(bus.x, predictedY);
    const w = cfg.width;
    const l = cfg.length;
    // silueta punteada del colectivo
    g.fillStyle(color, 0.16 * a);
    g.fillRect(-w / 2, -l / 2, w, l);
    g.fillStyle(color, 0.9 * a);
    for (let yy = -l / 2; yy < l / 2; yy += 6) {
      g.fillRect(-w / 2, yy, 2, 3);
      g.fillRect(w / 2 - 2, yy, 2, 3);
    }
    g.fillRect(-w / 2, -l / 2, w, 2);
    g.fillRect(-w / 2, l / 2 - 2, w, 2);

    // zona de parada perfecta en el carril derecho, al lado del cartel
    const z = this.zone;
    z.clear();
    z.setPosition(tuning.world.laneCenters[2], stopY);
    z.fillStyle(colors.perfect, 0.13 * a);
    z.fillRect(-w / 2 - 2, -cfg.perfectRange - l / 2, w + 4, cfg.perfectRange * 2 + l);
    z.fillStyle(colors.perfect, 0.55 * a);
    z.fillRect(-w / 2 - 2, -cfg.perfectRange - l / 2, w + 4, 2);
    z.fillRect(-w / 2 - 2, cfg.perfectRange + l / 2 - 2, w + 4, 2);
    return kind;
  }
}
