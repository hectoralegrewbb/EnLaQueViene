import { lineCatalog } from '../data/lines.js';
import { makeCityTextures } from '../art/cityArt.js';
import { createRng } from '../core/rng.js';
import { loadSave, writeSave, levelFromXp, rankName } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { ui, textStyle, titleStyle, drawPanel, TouchButton } from '../ui/widgets.js';

const howTo = [
  'Tenés horario: parar o seguir de largo lo decidís vos.',
  'Sacá el colectivo de la base por el portón. En las paradas frená pegado al cordón.',
  'Marcá la sección según los km hasta su parada y que apoye la SUBE.',
  'Tocá a los pasajeros para calmarlos, despertarlos o cobrarles.',
  'Sin paciencia no perdés, pero te peleás con todos.'
];

// Pantalla de título: cartel de destino, elección de línea y arranque.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create() {
    this.save = loadSave();
    sfx.setMuted(!this.save.sound);
    haptics.enabled = this.save.haptics;
    makeCityTextures(this, createRng(1234));
    this.selected = lineCatalog[0];
    this.bgRoad = this.add.tileSprite(0, 0, 96, 100, 'roadTile').setOrigin(0.5, 0).setDepth(0);
    this.bgWalkL = this.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0);
    this.bgWalkR = this.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0);
    this.bus = this.add.image(0, 0, `bus_${this.selected.id}`).setDepth(1);
    this.shade = this.add.graphics().setDepth(2);
    this.g = this.add.graphics().setDepth(3);
    this.title = this.add.text(0, 0, 'EN LA QUE VIENE', titleStyle(32)).setOrigin(0.5).setDepth(4);
    this.subtitle = this.add.text(0, 0, 'Chofer de colectivo porteño', textStyle(14, ui.white)).setOrigin(0.5).setDepth(4);
    this.lineInfo = this.add.text(0, 0, '', textStyle(12, ui.muted, false, { align: 'center' })).setOrigin(0.5, 0).setDepth(4);
    this.rankText = this.add.text(0, 0, '', textStyle(12, ui.white, true)).setOrigin(0.5).setDepth(4);
    this.howText = this.add.text(0, 0, howTo.map((l) => `· ${l}`).join('\n'), textStyle(12, ui.white, false, { lineSpacing: 4 })).setOrigin(0.5, 0).setDepth(4);
    this.chips = lineCatalog.map((line) => {
      const chip = new TouchButton(this, { label: line.id, sub: line.playable ? 'jugar' : 'pronto', color: line.playable ? line.livery.body : 0x3a3646, depth: 5 });
      chip.line = line;
      return chip;
    });
    this.start = new TouchButton(this, { label: 'ARRANCAR', sub: 'Constitución > Puente Saavedra', color: 0x2f7f4f, depth: 5 });
    this.soundBtn = new TouchButton(this, { label: '', color: 0x34304a, depth: 5 });
    this.hapticBtn = new TouchButton(this, { label: '', color: 0x34304a, depth: 5 });
    this.input.on('pointerdown', (p) => this.onPointer(p));
    this.input.keyboard.on('keydown-ENTER', () => this.go());
    this.input.keyboard.on('keydown-SPACE', () => this.go());
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const u = Math.max(11, Math.min(w, h) / 30);
    this.u = u;
    const zoom = Math.max(2, Math.round(Math.min(w, h) / 160));
    this.zoom = zoom;
    this.bgRoad.setPosition(w / 2, 0).setSize(96, h / zoom + 2).setScale(zoom);
    this.bgWalkL.setPosition(w / 2 - 60 * zoom, 0).setSize(24, h / zoom + 2).setScale(zoom);
    this.bgWalkR.setPosition(w / 2 + 60 * zoom, 0).setSize(24, h / zoom + 2).setScale(zoom);
    this.bus.setScale(zoom).setPosition(w / 2 + 32 * zoom, h * 0.62);
    this.shade.clear();
    this.shade.fillStyle(0x14121f, 0.55);
    this.shade.fillRect(0, 0, w, h);
    const g = this.g;
    g.clear();
    const signW = Math.min(w - u * 2, u * 26);
    const signH = u * 4.6;
    const signY = h * 0.08;
    drawPanel(g, { x: w / 2 - signW / 2, y: signY, w: signW, h: signH }, 0x0d0b12, 0x000000, 6);
    g.fillStyle(ui.amber, 0.07);
    for (let y = signY + 5; y < signY + signH - 4; y += 3) g.fillRect(w / 2 - signW / 2 + 6, y, signW - 12, 1);
    this.title.setFontSize(Math.round(Math.min(u * 2.3, signW / 9))).setPosition(w / 2, signY + signH * 0.42);
    this.subtitle.setFontSize(Math.round(u * 0.85)).setPosition(w / 2, signY + signH * 0.8).setColor(ui.white);
    const lv = levelFromXp(this.save.xp);
    this.rankText.setFontSize(Math.round(u * 0.75)).setPosition(w / 2, signY + signH + u * 0.9)
      .setText(`${rankName(lv.level)} · nivel ${lv.level} · ${lv.into}/${lv.need} XP`);
    const chipsY = signY + signH + u * 2;
    const chipW = Math.min(u * 4.4, (w - u * 2) / 5 - u * 0.4);
    const totalW = chipW * 5 + u * 0.4 * 4;
    this.chips.forEach((chip, i) => {
      chip.setRect({ x: w / 2 - totalW / 2 + i * (chipW + u * 0.4), y: chipsY, w: chipW, h: u * 2.8 }, Math.round(u * 1.1));
      chip.setPressed(chip.line === this.selected);
    });
    this.lineInfo.setFontSize(Math.round(u * 0.72)).setPosition(w / 2, chipsY + u * 3.2).setWordWrapWidth(Math.min(w - u * 2, u * 26));
    this.updateLineInfo();
    const startY = Math.min(h - u * 9.2, this.lineInfo.y + this.lineInfo.height + u * 1.2);
    const startW = Math.min(w - u * 2, u * 18);
    this.start.setRect({ x: w / 2 - startW / 2, y: startY, w: startW, h: u * 3.4 }, Math.round(u * 1.4));
    this.howText.setFontSize(Math.round(u * 0.72)).setPosition(w / 2, startY + u * 4.1).setWordWrapWidth(Math.min(w - u * 2, u * 26));
    const tw = u * 6.5;
    this.soundBtn.setRect({ x: w - tw * 2 - u * 0.9, y: h - u * 2.6, w: tw, h: u * 2 }, Math.round(u * 0.7));
    this.hapticBtn.setRect({ x: w - tw - u * 0.5, y: h - u * 2.6, w: tw, h: u * 2 }, Math.round(u * 0.7));
    this.refreshToggles();
  }

  updateLineInfo() {
    const l = this.selected;
    const best = this.save.best[l.id];
    this.lineInfo.setText(`Línea ${l.id}: ${l.terminals.join(' ↔ ')}\n${l.corridor}${l.playable ? '' : '\n(en preparación)'}${best ? `\nMejor nota: ${'★'.repeat(best)}` : ''}`);
  }

  refreshToggles() {
    this.soundBtn.setLabel(`SONIDO ${this.save.sound ? 'SÍ' : 'NO'}`, '');
    this.hapticBtn.setLabel(`VIBRAR ${this.save.haptics ? 'SÍ' : 'NO'}`, '');
  }

  onPointer(p) {
    sfx.unlock();
    const chip = this.chips.find((c) => c.contains(p.x, p.y));
    if (chip) {
      this.selected = chip.line;
      this.bus.setTexture(`bus_${chip.line.id}`);
      this.chips.forEach((c) => c.setPressed(c === chip));
      this.updateLineInfo();
      this.start.setEnabled(chip.line.playable);
      haptics.pulse(8);
      sfx.coin();
      this.layout();
      return;
    }
    if (this.start.contains(p.x, p.y)) this.go();
    if (this.soundBtn.contains(p.x, p.y)) {
      this.save.sound = !this.save.sound;
      sfx.setMuted(!this.save.sound);
      writeSave(this.save);
      this.refreshToggles();
    }
    if (this.hapticBtn.contains(p.x, p.y)) {
      this.save.haptics = !this.save.haptics;
      haptics.enabled = this.save.haptics;
      writeSave(this.save);
      haptics.pulse(30);
      this.refreshToggles();
    }
  }

  go() {
    if (!this.selected.playable) {
      this.cameras.main.shake(120, 0.004);
      return;
    }
    sfx.unlock();
    sfx.door();
    haptics.pulse(20);
    this.start.setPressed(true);
    this.cameras.main.fadeOut(250, 20, 18, 31);
    this.time.delayedCall(260, () => this.scene.start('drive', { leg: 'ida' }));
  }

  update(time, delta) {
    const speed = delta / 1000 * 60;
    this.bgRoad.tilePositionY -= speed;
    this.bgWalkL.tilePositionY -= speed;
    this.bgWalkR.tilePositionY -= speed;
    this.bus.y = this.scale.height * 0.62 + Math.sin(time / 300) * 1.5;
  }
}
