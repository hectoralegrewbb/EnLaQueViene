import { viewport } from '../core/viewport.js';

// Lluvia sobre la vista de la calle: rayitas que caen en diagonal, más o menos según cuánto llueve.
const maxDrops = 90;

export class RainLayer {
  constructor(scene, depth = 4) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(depth);
    this.drops = [];
    this.rect = null;
  }

  layout(rect) {
    this.rect = rect;
    this.drops = [];
  }

  update(dt, amount) {
    const g = this.g;
    g.clear();
    const r = this.rect;
    if (!r || amount <= 0.02) return;
    const want = Math.round(maxDrops * amount);
    while (this.drops.length < want) this.drops.push(this.spawn(true));
    if (this.drops.length > want) this.drops.length = want;
    g.lineStyle(1.3 * viewport.dpr, 0xdce8f5, 0.35 + amount * 0.2);
    this.drops.forEach((d, i) => {
      d.y += d.v * dt;
      d.x -= d.v * 0.18 * dt;
      if (d.y > r.y + r.h || d.x < r.x) this.drops[i] = Object.assign(d, this.spawn(false));
      const len = d.len;
      g.lineBetween(d.x, d.y, d.x + len * 0.18, d.y - len);
    });
  }

  spawn(anywhere) {
    const r = this.rect;
    return {
      x: r.x + Math.random() * (r.w + r.h * 0.2),
      y: anywhere ? r.y + Math.random() * r.h : r.y - Math.random() * 40,
      v: (620 + Math.random() * 300) * viewport.dpr,
      len: (9 + Math.random() * 11) * viewport.dpr
    };
  }
}
