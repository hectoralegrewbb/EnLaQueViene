import { ui, textStyle, drawPanel, TouchButton } from './widgets.js';
import { faceKey } from '../art/peopleArt.js';
import { gameBus } from '../core/gameBus.js';
import { tuning } from '../data/tuning.js';

const altOptions = {
  noBalance: [{ value: 'pass', label: 'Pasá igual', sub: 'evasión', color: 0x3d5a8f }, { value: 'out', label: 'Bajate', sub: 'se enoja', color: 0x8f3d3d }],
  argue: [{ value: 'insist', label: 'Insistir', sub: 'más estrés', color: 0x8f3d3d }, { value: 'lower', label: 'Cobrarle menos', sub: 'riesgo de multa', color: 0x3d5a8f }]
};

// Máquina de cobro: aparece cuando un pasajero sube y dice adónde va.
export class FarePanel {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(60);
    this.face = scene.add.image(0, 0, '__WHITE').setDepth(61);
    this.name = scene.add.text(0, 0, '', textStyle(12, ui.muted, true)).setDepth(61);
    this.speech = scene.add.text(0, 0, '', textStyle(15, ui.white, true, { wordWrap: { width: 200 } })).setDepth(61);
    this.sectionButtons = tuning.fare.sections.map((section, i) => new TouchButton(scene, {
      label: section.id, sub: `${section.label} $${section.price}`, color: 0x2f4f7f, depth: 62,
      onPress: () => this.choose(i)
    }));
    this.altButtons = [0, 1].map(() => new TouchButton(scene, { label: '', sub: '', depth: 62 }));
    this.request = null;
    this.setVisible(false);
    scene.input.on('pointerdown', (pointer) => this.onPointer(pointer));
  }

  layout(layout) {
    this.l = layout;
    if (this.request) this.show(this.request);
  }

  setVisible(v) {
    this.visible = v;
    this.g.setVisible(v);
    this.face.setVisible(v);
    this.name.setVisible(v);
    this.speech.setVisible(v);
    this.sectionButtons.forEach((b) => b.setVisible(false));
    this.altButtons.forEach((b) => b.setVisible(false));
  }

  show(request) {
    this.request = request;
    const l = this.l;
    const u = l.unit;
    const r = l.fare;
    this.setVisible(true);
    const g = this.g;
    g.clear();
    g.fillStyle(0x000000, 0.35);
    g.fillRect(r.x, r.y, r.w, r.h);
    const panel = { x: r.x + u * 0.4, y: r.y + u * 0.4, w: r.w - u * 0.8, h: r.h - u * 0.8 };
    drawPanel(g, panel, 0x1e1b2e, ui.amber, 5);
    const p = request.passenger;
    const faceSize = Math.min(panel.h * 0.42, u * 4.2);
    this.face.setTexture(faceKey(this.scene, p.look, p.mood)).setScale(faceSize / 16)
      .setPosition(panel.x + u * 0.6 + faceSize / 2, panel.y + u * 0.6 + faceSize / 2);
    const textX = panel.x + u * 1.2 + faceSize;
    this.name.setFontSize(Math.round(u * 0.66)).setPosition(textX, panel.y + u * 0.55)
      .setText(`${p.name.toUpperCase()} · ${p.def.label.toUpperCase()}`);
    this.speech.setFontSize(Math.round(u * 0.95)).setPosition(textX, panel.y + u * 1.4)
      .setText(`"${request.text}"`).setWordWrapWidth(panel.x + panel.w - textX - u * 0.6);
    const minTop = panel.y + Math.max(faceSize + u * 1.1, this.speech.y - panel.y + this.speech.height + u * 0.6);
    const btnH = Math.min(panel.y + panel.h - minTop - u * 0.6, u * 5);
    const btnTop = panel.y + panel.h - u * 0.6 - btnH;
    const gap = u * 0.4;
    const fs = Math.round(u * 1.05);
    if (request.mode === 'sections') {
      const n = this.sectionButtons.length;
      const bw = (panel.w - u * 1.2 - gap * (n - 1)) / n;
      this.sectionButtons.forEach((b, i) => {
        b.setVisible(true).setRect({ x: panel.x + u * 0.6 + i * (bw + gap), y: btnTop, w: bw, h: btnH }, fs);
      });
    } else {
      const options = altOptions[request.mode];
      const bw = (panel.w - u * 1.2 - gap) / 2;
      this.altButtons.forEach((b, i) => {
        const o = options[i];
        b.color = o.color;
        b.value = o.value;
        b.setVisible(true).setRect({ x: panel.x + u * 0.6 + i * (bw + gap), y: btnTop, w: bw, h: btnH }, fs);
        b.setLabel(o.label, o.sub);
      });
    }
  }

  hide() {
    this.request = null;
    this.setVisible(false);
  }

  onPointer(pointer) {
    if (!this.visible || !this.request) return;
    if (this.request.mode === 'sections') {
      const i = this.sectionButtons.findIndex((b) => b.contains(pointer.x, pointer.y));
      if (i >= 0) this.press(this.sectionButtons[i], i);
    } else {
      const b = this.altButtons.find((btn) => btn.contains(pointer.x, pointer.y));
      if (b) this.press(b, b.value);
    }
  }

  press(button, value) {
    button.setPressed(true);
    this.scene.time.delayedCall(90, () => button.setPressed(false));
    gameBus.emit('action:answer', value);
  }

  // Atajo de teclado 1-4.
  key(index) {
    if (!this.request) return;
    if (this.request.mode === 'sections') {
      if (this.sectionButtons[index]) this.press(this.sectionButtons[index], index);
    } else if (index < 2) {
      this.press(this.altButtons[index], this.altButtons[index].value);
    }
  }

  choose(i) {
    gameBus.emit('action:answer', i);
  }
}
