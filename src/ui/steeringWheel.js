import { ui, drawPanel } from './widgets.js';
import { tuning } from '../data/tuning.js';

// Volante táctil: apoyás el dedo en la zona y la posición horizontal gira el volante
// (centro = derecho, bordes = todo el giro). Al soltar vuelve solo al centro.
export class SteeringWheel {
  constructor(scene, depth = 70) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(depth);
    this.wheel = scene.add.graphics().setDepth(depth + 1);
    this.rect = { x: 0, y: 0, w: 10, h: 10 };
    this.value = 0;
    this.shown = 0;
    this.pointerId = null;
    this.visible = true;
  }

  setRect(rect) {
    this.rect = rect;
    this.drawBase();
    return this;
  }

  setVisible(v) {
    this.visible = v;
    this.g.setVisible(v);
    this.wheel.setVisible(v);
    if (!v) this.release();
    return this;
  }

  contains(px, py) {
    const r = this.rect;
    return this.visible && px >= r.x - 6 && px <= r.x + r.w + 6 && py >= r.y - 6 && py <= r.y + r.h + 6;
  }

  release() {
    this.pointerId = null;
    this.value = 0;
  }

  // pointers: todos los dedos apoyados. Devuelve el giro de -1 a 1.
  update(pointers, dt) {
    let p = this.pointerId !== null ? pointers.find((q) => q.id === this.pointerId) : null;
    if (!p) {
      this.pointerId = null;
      p = pointers.find((q) => this.contains(q.downX, q.downY) && this.contains(q.x, q.y));
      if (p) this.pointerId = p.id;
    }
    if (p) {
      const r = this.rect;
      const rel = ((p.x - (r.x + r.w / 2)) / (r.w * 0.42));
      const dead = tuning.bus.steerDeadZone;
      const mag = Math.max(0, Math.abs(rel) - dead) / (1 - dead);
      this.value = Math.sign(rel) * Math.min(1, mag);
    } else {
      this.value = 0;
    }
    this.shown += (this.value - this.shown) * Math.min(1, dt * 14);
    this.drawWheel();
    return this.value;
  }

  drawBase() {
    const { x, y, w, h } = this.rect;
    const g = this.g;
    g.clear();
    g.fillStyle(ui.ink, 1);
    g.fillRect(x + 2, y + 4, w - 4, h - 2);
    drawPanel(g, { x, y, w, h: h - 2 }, 0x2a2638, ui.ink, 4);
    // flechas a los costados
    const cy = y + h / 2;
    const a = Math.max(5, Math.round(h * 0.07));
    g.fillStyle(0x8a84a3, 0.8);
    g.fillTriangle(x + a * 1.4, cy, x + a * 3, cy - a * 1.6, x + a * 3, cy + a * 1.6);
    g.fillTriangle(x + w - a * 1.4, cy, x + w - a * 3, cy - a * 1.6, x + w - a * 3, cy + a * 1.6);
    // marcas de la zona muerta
    g.fillStyle(0xffffff, 0.08);
    g.fillRect(x + w / 2 - w * 0.05, y + 6, w * 0.1, h - 12);
  }

  drawWheel() {
    const { x, y, w, h } = this.rect;
    const g = this.wheel;
    g.clear();
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.min(w * 0.3, h * 0.38);
    const angle = this.shown * 1.7;
    const active = this.pointerId !== null;
    // aro de goma y centro
    g.lineStyle(Math.max(4, Math.round(r * 0.22)), active ? 0x14121c : 0x1a1724, 1);
    g.strokeCircle(cx, cy, r);
    g.lineStyle(2, active ? 0xffb02e : 0x5a5470, 1);
    g.strokeCircle(cx, cy, r + Math.max(2, r * 0.11));
    // rayos: arriba-izquierda, arriba-derecha y abajo (el volante de un colectivo)
    g.lineStyle(Math.max(3, Math.round(r * 0.14)), 0x3d3858, 1);
    [-1.9, 1.9, Math.PI].forEach((base) => {
      const a = base + angle;
      g.lineBetween(cx, cy, cx + Math.sin(a) * r * 0.92, cy - Math.cos(a) * r * 0.92);
    });
    g.fillStyle(active ? 0xffb02e : 0x6a6480, 1);
    g.fillCircle(cx, cy, Math.max(4, r * 0.24));
    // marca de arriba para ver el giro
    const mx = cx + Math.sin(angle) * r;
    const my = cy - Math.cos(angle) * r;
    g.fillStyle(0xffb02e, 1);
    g.fillRect(Math.round(mx - 3), Math.round(my - 3), 6, 6);
  }
}
