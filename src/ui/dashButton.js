// Pulsador del tablero del colectivo: plástico negro con bisel, botón de un solo color
// y el ícono iluminado. Encendido (AUTO, radio), el ícono y el anillo de LED se prenden.
export const dash = {
  plate: 0x1b1922,
  body: 0x3a3546,
  bodyPressed: 0x2e2a38,
  rim: 0x0d0b12,
  shine: 0x58526a,
  led: 0xffb02e,
  ledOff: 0x8a6c3a
};

export class DashButton {
  constructor(scene, { icon, depth = 70, pedal = false }) {
    this.scene = scene;
    this.pedal = pedal;
    this.rect = { x: 0, y: 0, w: 10, h: 10 };
    this.pressed = false;
    this.lit = false;
    this.fill = 0;
    this.visible = true;
    this.g = scene.add.graphics().setDepth(depth);
    this.icon = scene.add.image(0, 0, `icon_${icon}`).setDepth(depth + 1);
  }

  setRect(rect) {
    this.rect = rect;
    this.redraw();
    return this;
  }

  setIcon(icon) {
    this.icon.setTexture(`icon_${icon}`);
    return this;
  }

  setVisible(v) {
    this.visible = v;
    this.g.setVisible(v);
    this.icon.setVisible(v);
    return this;
  }

  setPressed(v) {
    if (v === this.pressed) return;
    this.pressed = v;
    this.redraw();
  }

  setLit(v) {
    if (v === this.lit) return;
    this.lit = v;
    this.redraw();
  }

  // 0..1: el anillo se vacía mientras recarga (el termo del mate)
  setFill(v) {
    if (Math.abs(v - this.fill) < 0.02 && !(v === 0 && this.fill !== 0)) return;
    this.fill = v;
    this.redraw();
  }

  contains(px, py) {
    const r = this.rect;
    const pad = 6;
    return this.visible && px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
  }

  redraw() {
    const { x, y, w, h } = this.rect;
    const g = this.g;
    g.clear();
    // placa del tablero
    g.fillStyle(dash.rim, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(dash.plate, 1);
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    const press = this.pressed ? 2 : 0;
    if (this.pedal) this.drawPedal(g, x, y, w, h, press);
    else this.drawPush(g, x, y, w, h, press);
    const iconScale = Math.max(1, Math.floor(Math.min(w, h) / (this.pedal ? 22 : 20)));
    const on = this.lit || this.pressed;
    this.icon.setScale(iconScale).setPosition(Math.round(x + w / 2), Math.round(y + h / 2 + press))
      .setTint(on || this.pedal ? dash.led : dash.ledOff).setAlpha(this.fill > 0 ? 0.45 : 1);
  }

  // Pulsador redondo con anillo de LED.
  drawPush(g, x, y, w, h, press) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const r = Math.max(8, Math.min(w, h) / 2 - 5);
    g.fillStyle(dash.rim, 1);
    g.fillCircle(cx, cy + 2, r + 2);
    // anillo de LED (se vacía con la recarga)
    const ringOn = this.lit || this.pressed;
    g.fillStyle(ringOn ? dash.led : 0x2a2632, 1);
    g.fillCircle(cx, cy, r + 1);
    if (this.fill > 0) {
      g.fillStyle(0x2a2632, 1);
      g.slice(cx, cy, r + 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.fill, false);
      g.fillPath();
    }
    g.fillStyle(dash.rim, 1);
    g.fillCircle(cx, cy + press, r - 1);
    g.fillStyle(this.pressed ? dash.bodyPressed : dash.body, 1);
    g.fillCircle(cx, cy + press, r - 3);
    g.fillStyle(dash.shine, this.pressed ? 0.3 : 0.8);
    g.fillRect(cx - r * 0.45, cy - r * 0.62 + press, r * 0.9, 2);
  }

  // Pedal de goma con estrías.
  drawPedal(g, x, y, w, h, press) {
    const pw = w - 10;
    const ph = h - 10;
    const px = x + 5;
    const py = y + 5 + press;
    g.fillStyle(dash.rim, 1);
    g.fillRoundedRect(px, py + 2, pw, ph, 6);
    g.fillStyle(this.pressed ? dash.bodyPressed : dash.body, 1);
    g.fillRoundedRect(px, py, pw, ph - 2, 6);
    g.fillStyle(dash.rim, 0.55);
    const iconHalf = Math.min(w, h) * 0.3;
    for (let sy = py + 8; sy < py + ph - 8; sy += 7) {
      if (Math.abs(sy - (y + h / 2)) < iconHalf) continue;
      g.fillRect(px + 6, sy, pw - 12, 2);
    }
    g.fillStyle(dash.shine, this.pressed ? 0.3 : 0.7);
    g.fillRect(px + 6, py + 3, pw - 12, 2);
  }

  destroy() {
    this.g.destroy();
    this.icon.destroy();
  }
}
