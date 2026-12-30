// Piezas de interfaz reutilizables: paneles, textos y botones táctiles con estilo de tablero de colectivo.

export const ui = {
  ink: 0x1d2030,
  panel: 0x323750,
  panelLight: 0x3f4562,
  border: 0x4a5172,
  amber: 0xffb84d,
  amberText: '#ffc96b',
  white: '#fbf8f1',
  muted: '#aab0c8',
  good: 0x4fc07a,
  goodText: '#7fe0a0',
  bad: 0xf0644e,
  badText: '#ff9a85',
  warnText: '#ffd36b',
  blue: 0x4a86d8
};

// Rubik para toda la interfaz: redonda y legible, en dos pesos (500 texto, 700 destacado).
export function textStyle(size, color = ui.white, bold = false, extra = {}) {
  return {
    fontFamily: 'Rubik',
    fontSize: `${Math.round(size)}px`,
    fontStyle: bold ? '700' : '500',
    color,
    ...extra
  };
}

export function titleStyle(size, color = ui.amberText) {
  return { fontFamily: 'Rubik', fontSize: `${Math.round(size)}px`, fontStyle: '800', color };
}

// Panel flat: tarjeta redondeada con una sombra corrida hacia abajo, sin borde.
// Si el borde pedido no es el de siempre, se dibuja como un aro fino de acento.
export function drawPanel(g, rect, fill = ui.panel, border = ui.border, cut = 4) {
  const { x, y, w, h } = rect;
  const r = Math.min(Math.max(6, cut * 2.5), w / 2, h / 2);
  g.fillStyle(0x10121c, 0.28);
  g.fillRoundedRect(x, y + 3, w, h, r);
  const plain = [ui.border, ui.ink, 0x000000, 0x262a3b, 0x2c3046, undefined, null];
  if (!plain.includes(border)) {
    g.fillStyle(border, 1);
    g.fillRoundedRect(x, y, w, h, r);
    g.fillStyle(fill, 1);
    g.fillRoundedRect(x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2));
  } else {
    g.fillStyle(fill, 1);
    g.fillRoundedRect(x, y, w, h, r);
  }
  g.fillStyle(0xffffff, 0.05);
  g.fillRoundedRect(x + 2, y + 2, w - 4, Math.min(h * 0.45, 18), { tl: r - 1, tr: r - 1, bl: 0, br: 0 });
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

  // Botón flat: píldora de color pleno con sombra que se achica al apretar.
  // El verde marca la acción principal; los demás son pizarra.
  redraw() {
    const { x, y, w, h } = this.rect;
    const g = this.g;
    g.clear();
    const accent = this.color === 0x2f7f4f;
    const remap = { 0x34304a: ui.panelLight, 0x3d5a8f: ui.blue, 0x8f3d3d: ui.bad, 0x2f4f7f: 0x4a5482 };
    const base = accent ? ui.good : remap[this.color] || this.color;
    const r = Math.min(h / 2, 14);
    const lift = this.pressed ? 1 : 3;
    g.fillStyle(0x10121c, 0.3);
    g.fillRoundedRect(x, y + 3, w, h - 3, r);
    g.fillStyle(this.enabled ? base : ui.panel, 1);
    g.fillRoundedRect(x, y + 3 - lift, w, h - 3, r);
    g.fillStyle(0xffffff, this.pressed ? 0.04 : 0.1);
    g.fillRoundedRect(x + 3, y + 5 - lift, w - 6, Math.min((h - 3) * 0.4, 14), { tl: r - 2, tr: r - 2, bl: 3, br: 3 });
    if (this.fill > 0) {
      g.fillStyle(0x000000, 0.3);
      g.fillRoundedRect(x, y + 3 - lift, w * this.fill, h - 3, r);
    }
    this.label.setColor(ui.white);
    const hasSub = this.sub.text.length > 0;
    const off = 3 - lift;
    this.label.setPosition(x + w / 2, y + off + (h - 3) / 2 - (hasSub ? this.fontSize * 0.42 : 0));
    this.sub.setPosition(x + w / 2, y + off + (h - 3) / 2 + this.fontSize * 0.5);
    this.sub.setColor(accent ? '#e6fff0' : ui.muted);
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
