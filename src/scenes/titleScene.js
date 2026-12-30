import { makeCityTextures } from '../art/cityArt.js';
import { createRng } from '../core/rng.js';
import { loadSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { ui, textStyle, titleStyle, drawPanel, TouchButton } from '../ui/widgets.js';
import { MenuBackdrop } from '../ui/menuBackdrop.js';
import { radio } from '../audio/radio.js';

// Menú de inicio: cartel con el nombre y tres botones. Nada más.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create() {
    const save = loadSave();
    sfx.setMuted(!save.sound);
    haptics.enabled = save.haptics;
    makeCityTextures(this, createRng(1234));
    radio.off();
    this.backdrop = new MenuBackdrop(this);
    this.g = this.add.graphics().setDepth(3);
    this.title = this.add.text(0, 0, 'EN LA QUE VIENE', titleStyle(32)).setOrigin(0.5).setDepth(4);
    this.subtitle = this.add.text(0, 0, 'Chofer de colectivo', textStyle(14, ui.white)).setOrigin(0.5).setDepth(4);
    this.buttons = [
      { btn: new TouchButton(this, { label: 'JUGAR', color: 0x2f7f4f, depth: 5 }), go: () => this.open('garage') },
      { btn: new TouchButton(this, { label: 'OPCIONES', color: 0x34304a, depth: 5 }), go: () => this.open('menuPage', { page: 'options' }) },
      { btn: new TouchButton(this, { label: 'FAQ', color: 0x34304a, depth: 5 }), go: () => this.open('menuPage', { page: 'faq' }) }
    ];
    this.focus = 0;
    this.input.on('pointerdown', (p) => {
      sfx.unlock();
      const hit = this.buttons.find((b) => b.btn.contains(p.x, p.y));
      if (hit) hit.go();
    });
    const k = this.input.keyboard;
    k.on('keydown-UP', () => this.moveFocus(-1));
    k.on('keydown-DOWN', () => this.moveFocus(1));
    k.on('keydown-ENTER', () => this.buttons[this.focus].go());
    k.on('keydown-SPACE', () => this.buttons[this.focus].go());
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.cameras.main.fadeIn(250, 20, 18, 31);
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const u = Math.max(11, Math.min(w, h) / 30);
    this.backdrop.layout();
    const g = this.g;
    g.clear();
    const signW = Math.min(w - u * 2, u * 26);
    const signH = u * 5;
    const signY = h * 0.16;
    drawPanel(g, { x: w / 2 - signW / 2, y: signY, w: signW, h: signH }, 0x0d0b12, 0x000000, 6);
    g.fillStyle(ui.amber, 0.07);
    for (let y = signY + 5; y < signY + signH - 4; y += 3) g.fillRect(w / 2 - signW / 2 + 6, y, signW - 12, 1);
    this.title.setFontSize(Math.round(Math.min(u * 2.4, signW / 9))).setPosition(w / 2, signY + signH * 0.42);
    this.subtitle.setFontSize(Math.round(u * 0.85)).setPosition(w / 2, signY + signH * 0.8);
    const bw = Math.min(w - u * 4, u * 18);
    const bh = u * 3.4;
    const top = Math.max(signY + signH + u * 3, h * 0.48);
    this.buttons.forEach(({ btn }, i) => {
      btn.setRect({ x: w / 2 - bw / 2, y: top + i * (bh + u * 0.9), w: bw, h: bh }, Math.round(u * (i === 0 ? 1.5 : 1.15)));
    });
    this.moveFocus(0);
  }

  moveFocus(dir) {
    this.focus = (this.focus + dir + this.buttons.length) % this.buttons.length;
    this.buttons.forEach(({ btn }, i) => btn.setPressed(i === this.focus && dir !== 0));
    if (dir !== 0) sfx.coin();
  }

  open(key, data) {
    haptics.pulse(10);
    sfx.door();
    this.cameras.main.fadeOut(160, 20, 18, 31);
    this.time.delayedCall(170, () => this.scene.start(key, data));
  }

  update(time, delta) {
    this.backdrop.update(delta);
  }
}
