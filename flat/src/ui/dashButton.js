// Botón de mando flat: círculo o pedal de color pleno con el ícono blanco encima.
// Encendido (AUTO, radio) se pinta de ámbar y el ícono pasa a oscuro.
export const dash = {
  plate: 0x2c3046,
  body: 0x454b69,
  bodyPressed: 0x3a4059,
  rim: 0x1d2030,
  shine: 0xffffff,
  led: 0xffb84d,
  ledOff: 0xe9ecf5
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
    // placa del tablero: tarjeta redondeada apenas más clara que el fondo
    g.fillStyle(dash.plate, 1);
    g.fillRoundedRect(x + 2, y + 2, w - 4, h - 4, Math.min(14, w / 4, h / 4));
    const press = this.pressed ? 2 : 0;
    if (this.pedal) this.drawPedal(g, x, y, w, h, press);
    else this.drawPush(g, x, y, w, h, press);
    const on = this.lit || this.pressed;
    const iconScale = Math.min(w, h) / (this.pedal ? 24 : 22);
    this.icon.setScale(iconScale).setPosition(x + w / 2, y + h / 2 + press - 1)
      .setTint(on ? 0x2a2d3e : dash.ledOff).setAlpha(this.fill > 0 ? 0.5 : 1);
  }

  // Botón redondo: sombra, cuerpo de color y un aro que se vacía mientras recarga.
  drawPush(g, x, y, w, h, press) {
    const cx = x + w / 2;
    const cy = y + h / 2 - 1;
    const r = Math.max(8, Math.min(w, h) / 2 - 6);
    const on = this.lit || this.pressed;
    g.fillStyle(0x10121c, 0.35);
    g.fillCircle(cx, cy + 3, r);
    g.fillStyle(on ? dash.led : this.pressed ? dash.bodyPressed : dash.body, 1);
    g.fillCircle(cx, cy + press, r);
    g.fillStyle(0xffffff, on ? 0.18 : 0.08);
    g.fillEllipse(cx, cy + press - r * 0.45, r * 1.2, r * 0.6);
    if (this.fill > 0) {
      g.lineStyle(3, dash.led, 1);
      g.beginPath();
      g.arc(cx, cy + press, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - this.fill), false);
      g.strokePath();
    }
  }

  // Pedal: rectángulo alto y redondeado con estrías suaves.
  drawPedal(g, x, y, w, h, press) {
    const pw = w - 14;
    const ph = h - 14;
    const px = x + 7;
    const py = y + 7 + press;
    const on = this.pressed;
    g.fillStyle(0x10121c, 0.35);
    g.fillRoundedRect(px, py + 3 - press, pw, ph, 12);
    g.fillStyle(on ? dash.led : dash.body, 1);
    g.fillRoundedRect(px, py, pw, ph - 2, 12);
    g.fillStyle(0x000000, 0.12);
    const iconHalf = Math.min(w, h) * 0.3;
    for (let sy = py + 12; sy < py + ph - 12; sy += 9) {
      if (Math.abs(sy - (y + h / 2)) < iconHalf) continue;
      g.fillRoundedRect(px + 8, sy, pw - 16, 3, 1.5);
    }
  }

  destroy() {
    this.g.destroy();
    this.icon.destroy();
  }
}
