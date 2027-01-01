import { neonById } from '../data/workshop.js';

// Neón debajo del colectivo: ilumina la calle alrededor de la carrocería con el color elegido en el taller.
// Va por encima del velo de la noche (como los faros) para que se vea desde afuera.
const depth = 8.45;

export class BusNeon {
  constructor(scene, state, bus, id) {
    this.state = state;
    this.bus = bus;
    this.neon = neonById(id);
    this.t = 0;
    if (!this.neon) return;
    const glow = (sx, sy, alpha) => ({ alpha, img: scene.add.image(0, 0, 'glow').setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setScale(sx, sy).setVisible(false) });
    const halfW = bus.halfW;
    const halfL = bus.halfL;
    const long = (halfL * 2.3) / 32;
    // dos tiras largas a los costados, una adelante y otra atrás, y un halo suave que abarca todo
    this.parts = [
      { ...glow(1.25, long, 1), dx: -halfW - 6, dy: 0 },
      { ...glow(1.25, long, 1), dx: halfW + 6, dy: 0 },
      { ...glow(0.9, long * 0.9, 0.7), dx: -halfW - 2, dy: 0 },
      { ...glow(0.9, long * 0.9, 0.7), dx: halfW + 2, dy: 0 },
      { ...glow(2, 0.8, 0.8), dx: 0, dy: -halfL - 5 },
      { ...glow(2, 0.8, 0.8), dx: 0, dy: halfL + 5 },
      { ...glow((halfW * 6) / 32, (halfL * 3.4) / 32, 0.32), dx: 0, dy: 0 }
    ];
  }

  // Cuánto se ve según la hora y el cielo.
  visibility() {
    const w = this.state.weather;
    if (!w) return 0;
    return Math.min(1, Math.max(w.dark, w.rain * 0.75, w.sky === 'cloud' ? 0.8 : 0, w.time === 'dusk' ? 0.65 : 0, 0.14));
  }

  color() {
    if (this.neon.rgb !== null) return this.neon.rgb;
    return Phaser.Display.Color.HSVToRGB((this.t * 0.08) % 1, 0.75, 1).color;
  }

  update(dt) {
    if (!this.neon) return;
    this.t += dt;
    const bus = this.bus;
    const vis = this.visibility() * (0.85 + 0.15 * Math.sin(this.t * 2.2));
    const tint = this.color();
    const cos = Math.cos(bus.tilt);
    const sin = Math.sin(bus.tilt);
    this.parts.forEach((p) => {
      p.img.setVisible(vis > 0.02).setTint(tint).setAlpha(vis * p.alpha).setRotation(bus.tilt)
        .setPosition(bus.x + p.dx * cos - p.dy * sin, bus.y + p.dx * sin + p.dy * cos);
    });
  }

  destroy() {
    if (this.parts) this.parts.forEach((p) => p.img.destroy());
  }
}
