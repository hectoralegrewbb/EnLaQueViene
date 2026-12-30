import { ui, textStyle, drawPanel, TouchButton } from './widgets.js';
import { faceKey } from '../art/peopleArt.js';
import { makeTexture } from '../art/pixelCanvas.js';
import { gameBus } from '../core/gameBus.js';
import { tuning } from '../data/tuning.js';
import { formatMoney, sectionPrice, fareSections } from '../systems/fareSystem.js';

const altOptions = {
  noBalance: [{ value: 'pass', label: 'Pasá igual', sub: 'evasión', color: 0x3d5a8f }, { value: 'out', label: 'Bajate', sub: 'se enoja', color: 0x8f3d3d }],
  argue: [{ value: 'insist', label: 'Insistir', sub: 'más estrés', color: 0x8f3d3d }, { value: 'lower', label: 'Cobrarle menos', sub: 'riesgo de multa', color: 0x3d5a8f }]
};

// Máquina de cobro: el pasajero dice adónde va, el chofer marca la sección y el pasajero apoya la SUBE.
export class FarePanel {
  constructor(scene) {
    this.scene = scene;
    makeSubeTextures(scene);
    this.g = scene.add.graphics().setDepth(60);
    this.face = scene.add.image(0, 0, '__WHITE').setDepth(61);
    this.name = scene.add.text(0, 0, '', textStyle(12, ui.muted)).setDepth(61);
    this.speech = scene.add.text(0, 0, '', textStyle(15, ui.white, false, { wordWrap: { width: 200 } })).setDepth(61);
    this.machine = scene.add.image(0, 0, 'subeMachine').setDepth(61);
    this.screen = scene.add.text(0, 0, '', textStyle(10, ui.amberText, false, { align: 'center' })).setOrigin(0.5).setDepth(62);
    this.card = scene.add.image(0, 0, 'subeCard').setDepth(63).setVisible(false);
    this.sectionButtons = [0, 1, 2, 3, 4].map((i) => new TouchButton(scene, {
      label: '', sub: '', color: 0x2f4f7f, depth: 62,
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
    [this.g, this.face, this.name, this.speech, this.machine, this.screen].forEach((o) => o.setVisible(v));
    if (!v) this.card.setVisible(false);
    this.sectionButtons.forEach((b) => b.setVisible(false));
    this.altButtons.forEach((b) => b.setVisible(false));
  }

  show(request) {
    this.scene.tweens.killTweensOf(this.card);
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
    drawPanel(g, panel, 0x2c3046, ui.border, 6);
    const p = request.passenger;
    // Validador a la derecha: pantalla y lector de tarjeta.
    const machineH = Math.min(panel.h * 0.46, u * 5.4);
    const machineScale = machineH / 40;
    this.machine.setScale(machineScale).setPosition(panel.x + panel.w - u * 0.6 - 15 * machineScale, panel.y + u * 0.5 + machineH / 2);
    this.screen.setFontSize(Math.round(u * 0.55)).setPosition(this.machine.x, this.machine.y - machineH * 0.3)
      .setWordWrapWidth(24 * machineScale);
    this.cardTarget = { x: this.machine.x, y: this.machine.y + machineH * 0.18, scale: machineScale * 0.85 };
    this.card.setVisible(false);
    this.screen.setText(request.mode === 'noBalance' ? 'SALDO\nINSUF.' : 'MARCÁ\nSECCIÓN');
    const faceSize = Math.min(panel.h * 0.42, u * 4.2);
    this.face.setTexture(faceKey(this.scene, p.look, p.mood)).setScale(faceSize / 16)
      .setPosition(panel.x + u * 0.6 + faceSize / 2, panel.y + u * 0.6 + faceSize / 2);
    // la cara sale de un círculo de color, como un retrato de afiche
    g.fillStyle(0x464d6e, 1);
    g.fillCircle(this.face.x, this.face.y + faceSize * 0.04, faceSize * 0.5);
    const textX = panel.x + u * 1.2 + faceSize;
    const textRight = this.machine.x - 15 * machineScale - u * 0.5;
    const tag = p.unregistered ? ' · SUBE SIN REGISTRAR (paga doble)' : '';
    this.name.setFontSize(Math.round(u * 0.66)).setPosition(textX, panel.y + u * 0.55)
      .setText(`${p.name.toUpperCase()} · ${(p.tagLabel || p.def.label).toUpperCase()}${tag}`).setWordWrapWidth(textRight - textX);
    this.speech.setFontSize(Math.round(u * 0.95)).setPosition(textX, this.name.y + this.name.height + u * 0.3)
      .setText(`"${request.text}"`).setWordWrapWidth(textRight - textX);
    const minTop = panel.y + Math.max(faceSize + u * 1.1, machineH + u * 0.9, this.speech.y - panel.y + this.speech.height + u * 0.6);
    const btnH = Math.min(panel.y + panel.h - minTop - u * 0.6, u * 5);
    const btnTop = panel.y + panel.h - u * 0.6 - btnH;
    const gap = u * 0.4;
    const fs = Math.round(u * 0.95);
    if (request.mode === 'sections') {
      const sections = fareSections();
      const n = sections.length;
      const bw = (panel.w - u * 1.2 - gap * (n - 1)) / n;
      const sectionFs = n > 4 ? Math.round(fs * 0.82) : fs;
      this.sectionButtons.forEach((b, i) => {
        if (i >= n) return;
        b.setVisible(true).setRect({ x: panel.x + u * 0.6 + i * (bw + gap), y: btnTop, w: bw, h: btnH }, sectionFs);
        b.setLabel(sections[i].id, formatMoney(sectionPrice(i, p.unregistered)));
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

  // El pasajero apoya la tarjeta: animación corta antes de cerrar.
  resolve({ boarded, price }) {
    if (!this.visible || !boarded || price === undefined) {
      this.hide();
      return;
    }
    this.request = null;
    this.sectionButtons.forEach((b) => b.setVisible(false));
    this.altButtons.forEach((b) => b.setVisible(false));
    this.screen.setText(`${formatMoney(price)}\nOK`);
    const t = this.cardTarget;
    const u = this.l.unit;
    this.card.setVisible(true).setScale(t.scale).setPosition(t.x + u * 3, t.y + u * 2).setAlpha(0);
    this.scene.tweens.add({
      targets: this.card, x: t.x, y: t.y, alpha: 1, duration: 150, ease: 'Quad.out',
      onComplete: () => {
        this.scene.tweens.add({
          targets: this.card, alpha: 0, delay: 250, duration: 110,
          onComplete: () => { if (!this.request) this.hide(); }
        });
      }
    });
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
      if (index < fareSections().length) this.press(this.sectionButtons[index], index);
    } else if (index < 2) {
      this.press(this.altButtons[index], this.altButtons[index].value);
    }
  }

  choose(i) {
    gameBus.emit('action:answer', i);
  }
}

// Validador y tarjeta dibujados por código (genéricos: sin logos).
function makeSubeTextures(scene) {
  if (!scene.textures.exists('subeMachine')) {
    makeTexture(scene, 'subeMachine', 30, 40, (p) => {
      p.shadow(15.5, 37, 13, 3, 0.3);
      p.round(0x9aa3b8, 1, 1, 28, 37, 5);
      p.round(0xb6bfd2, 1, 1, 28, 33, 5);
      p.round(0x1d2030, 3.5, 3.5, 23, 14, 3);
      p.round(0x4a86d8, 5, 21, 20, 14, 4);
      p.round(0x6fa2e6, 6.5, 22.5, 17, 2, 1);
      // símbolo de pago sin contacto
      p.arc(0xfbf8f1, 12, 28, 2, -0.9, 0.9, 1);
      p.arc(0xfbf8f1, 12, 28, 4, -0.8, 0.8, 1);
      p.arc(0xfbf8f1, 12, 28, 6, -0.7, 0.7, 1);
    });
  }
  if (!scene.textures.exists('subeCard')) {
    makeTexture(scene, 'subeCard', 24, 15, (p) => {
      p.shadow(12.5, 14, 11, 1.6, 0.3);
      p.round(0x3a76d0, 0.5, 0.5, 23, 13.5, 2.5);
      p.round(0x6fa2e6, 0.5, 0.5, 23, 3.5, [2.5, 2.5, 0, 0]);
      p.round(0xfbf8f1, 2.5, 9, 19, 2, 1);
      p.round(0xf6c453, 3.5, 4.8, 4, 3, 0.8);
    });
  }
}
