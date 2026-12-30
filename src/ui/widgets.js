// Piezas de interfaz reutilizables: paneles, textos y botones táctiles con estilo de tablero de colectivo.
import { dash } from './dashButton.js';

export const ui = {
  ink: 0x0d0b12,
  panel: 0x1e1b2e,
  panelLight: 0x2b2740,
  border: 0x3d3858,
  amber: 0xffb02e,
  amberText: '#ffb02e',
  white: '#f4f1e8',
  muted: '#a9a3bf',
  good: 0x4fbf6a,
  goodText: '#7be08f',
  bad: 0xe0503a,
  badText: '#ff8a73',
  warnText: '#ffd166',
  blue: 0x2f6fd6
};

// Tiny5 para toda la interfaz (legible en tamaños chicos); Pixelify Sans solo para títulos grandes.
// Tiny5 tiene un solo peso: "bold" no se sintetiza para que los píxeles no se empasten.
export function textStyle(size, color = ui.white, bold = false, extra = {}) {
  return {
    fontFamily: 'Tiny5',
    fontSize: `${Math.round(size * tinyScale)}px`,
    fontStyle: 'normal',
    color,
    ...extra
  };
}

// Panel con borde de 2 px y esquinas recortadas, al estilo pixel.
// Tiny5 tiene ojo chico: todos los tamaños numéricos de interfaz se agrandan un 15 %.
const tinyScale = 1.15;
const baseSetFontSize = Phaser.GameObjects.Text.prototype.setFontSize;
Phaser.GameObjects.Text.prototype.setFontSize = function setFontSize(size) {
  const value = this.style && this.style.fontFamily === 'Tiny5' && typeof size === 'number' ? Math.round(size * tinyScale) : size;
  return baseSetFontSize.call(this, value);
};

export function titleStyle(size, color = ui.amberText) {
  return { fontFamily: 'Pixelify Sans', fontSize: `${Math.round(size)}px`, fontStyle: 'bold', color };
}

export function drawPanel(g, rect, fill = ui.panel, border = ui.border, cut = 4) {
  const { x, y, w, h } = rect;
  g.fillStyle(border, 1);
  g.fillRect(x + cut, y, w - cut * 2, h);
  g.fillRect(x, y + cut, w, h - cut * 2);
  g.fillRect(x + cut / 2, y + cut / 2, w - cut, h - cut);
  g.fillStyle(fill, 1);
  g.fillRect(x + cut, y + 2, w - cut * 2, h - 4);
  g.fillRect(x + 2, y + cut, w - 4, h - cut * 2);
  g.fillRect(x + cut / 2 + 1, y + cut / 2 + 1, w - cut - 2, h - cut - 2);
}

export class TouchButton {
  constructor(scene, { label, sub = '', color = ui.panelLight, textColor = ui.white, depth = 50, onPress = null, hold = false, icon = null }) {
    this.scene = scene;
    this.color = color;
    this.onPress = onPress;
    this.hold = hold;
    this.pressed = false;
    this.enabled = true;
    this.rect = { x: 0, y: 0, w: 10, h: 10 };
    this.g = scene.add.graphics().setDepth(depth);
    this.label = scene.add.text(0, 0, label, textStyle(14, textColor, true, { align: 'center' })).setOrigin(0.5).setDepth(depth + 1);
    this.sub = scene.add.text(0, 0, sub, textStyle(10, ui.muted, false, { align: 'center' })).setOrigin(0.5).setDepth(depth + 1);
    this.icon = icon;
    this.fill = 0;
  }

  setRect(rect, fontSize) {
    this.rect = rect;
    this.fontSize = fontSize;
    this.label.setFontSize(fontSize);
    this.sub.setFontSize(Math.max(9, Math.round(fontSize * 0.62)));
    this.redraw();
    return this;
  }

  setLabel(label, sub) {
    this.label.setText(label);
    if (sub !== undefined) this.sub.setText(sub);
    this.redraw();
  }

  setVisible(v) {
    this.g.setVisible(v);
    this.label.setVisible(v);
    this.sub.setVisible(v);
    this.visible = v;
    return this;
  }

  setEnabled(v) {
    this.enabled = v;
    this.redraw();
  }

  // fill: 0..1, barra de recarga (por ejemplo el termo del mate)
  setFill(v) {
    if (Math.abs(v - this.fill) > 0.01) {
      this.fill = v;
      this.redraw();
    }
  }

  setPressed(v) {
    if (v === this.pressed) return;
    this.pressed = v;
    this.redraw();
  }

  contains(px, py) {
    const r = this.rect;
    const pad = 6;
    return this.visible !== false && px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;
  }

  // Todos los botones comparten el estilo del tablero: plástico oscuro con bisel.
  // El color pedido solo marca la acción principal (verde) con el borde y la letra en ámbar.
  redraw() {
    const { x, y, w, h } = this.rect;
    const g = this.g;
    g.clear();
    const offset = this.pressed ? 2 : 0;
    const accent = this.color === 0x2f7f4f;
    g.fillStyle(dash.rim, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(dash.plate, 1);
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
    const inset = 4;
    drawPanel(g, { x: x + inset, y: y + inset + offset, w: w - inset * 2, h: h - inset * 2 - 2 },
      this.pressed ? dash.bodyPressed : dash.body, accent && this.enabled ? dash.led : dash.rim, 4);
    g.fillStyle(dash.shine, this.pressed ? 0.3 : 0.8);
    g.fillRect(x + inset + 5, y + inset + offset + 3, w - inset * 2 - 10, 2);
    if (this.fill > 0) {
      g.fillStyle(0x000000, 0.45);
      g.fillRect(x + inset + 3, y + inset + offset + 3, (w - inset * 2 - 6) * this.fill, h - inset * 2 - 8);
    }
    this.label.setColor(accent || this.pressed ? ui.amberText : ui.white);
    const hasSub = this.sub.text.length > 0;
    this.label.setPosition(x + w / 2, y + offset + h / 2 - (hasSub ? this.fontSize * 0.42 : 0) - 1);
    this.sub.setPosition(x + w / 2, y + offset + h / 2 + this.fontSize * 0.45);
    this.label.setAlpha(this.enabled ? 1 : 0.45);
    this.sub.setAlpha(this.enabled ? 1 : 0.45);
  }

  destroy() {
    this.g.destroy();
    this.label.destroy();
    this.sub.destroy();
  }
}

export function lighten(color, amount) {
  const r = Math.min(255, ((color >> 16) & 255) + amount);
  const g = Math.min(255, ((color >> 8) & 255) + amount);
  const b = Math.min(255, (color & 255) + amount);
  return (r << 16) | (g << 8) | b;
}
