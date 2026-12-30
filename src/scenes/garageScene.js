import { lineCatalog, getRouteForLeg } from '../data/lines.js';
import { RouteMapCard } from '../ui/routeMapCard.js';
import { loadSave, levelFromXp, rankName } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { ui, textStyle, titleStyle, drawPanel, TouchButton } from '../ui/widgets.js';
import { BusStack } from '../ui/busStack.js';

// Selector de línea en carrusel: el colectivo elegido en el centro, los otros esperan a los costados.
export class GarageScene extends Phaser.Scene {
  constructor() {
    super('garage');
  }

  create() {
    this.save = loadSave();
    this.index = Math.max(0, lineCatalog.findIndex((l) => l.playable));
    this.pos = this.index;
    this.angle = -0.6;
    this.floor = this.add.graphics().setDepth(1);
    this.stacks = lineCatalog.map((line) => new BusStack(this, line, 5));
    this.g = this.add.graphics().setDepth(8);
    this.kicker = this.add.text(0, 0, 'ELEGÍ TU LÍNEA', textStyle(12, ui.muted)).setOrigin(0.5).setDepth(9);
    this.rank = this.add.text(0, 0, '', textStyle(11, ui.muted)).setOrigin(1, 0.5).setDepth(9);
    this.number = this.add.text(0, 0, '', titleStyle(40)).setOrigin(0.5).setDepth(9);
    this.terminals = this.add.text(0, 0, '', textStyle(13, ui.white, false, { align: 'center' })).setOrigin(0.5, 0).setDepth(9);
    this.tagline = this.add.text(0, 0, '', textStyle(12, ui.amberText, false, { align: 'center' })).setOrigin(0.5, 0).setDepth(9);
    this.best = this.add.text(0, 0, '', textStyle(12, ui.amberText)).setOrigin(0.5, 0).setDepth(9);
    this.mapCard = new RouteMapCard(this, 9);
    this.prev = new TouchButton(this, { label: '◀', color: 0x34304a, depth: 10 });
    this.next = new TouchButton(this, { label: '▶', color: 0x34304a, depth: 10 });
    this.start = new TouchButton(this, { label: 'ARRANCAR', color: 0x2f7f4f, depth: 10 });
    this.back = new TouchButton(this, { label: '◀ MENÚ', color: 0x3f4562, depth: 10 });
    this.input.on('pointerdown', (p) => this.onDown(p));
    this.input.on('pointerup', (p) => this.onUp(p));
    const k = this.input.keyboard;
    k.on('keydown-LEFT', () => this.select(-1));
    k.on('keydown-RIGHT', () => this.select(1));
    k.on('keydown-ENTER', () => this.go());
    k.on('keydown-SPACE', () => this.go());
    k.on('keydown-ESC', () => this.leave());
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.stacks.forEach((s) => s.destroy());
    });
    this.cameras.main.fadeIn(200, 20, 18, 31);
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const u = Math.max(11, Math.min(w, h) / 30);
    this.u = u;
    const portrait = h >= w;
    // el colectivo grande pero sin pisar el cartel ni el botón de abajo
    this.zoom = Math.max(2, Math.floor(Math.min(w / (portrait ? 100 : 260), (h - u * 17) / 80)));
    this.centerY = Math.round(Math.max(u * 3.5 + 50 * this.zoom, h * (portrait ? 0.36 : 0.33)));
    this.spacing = Math.min(w * 0.42, 112 * this.zoom * 0.95);
    this.kicker.setFontSize(Math.round(u * 0.8)).setPosition(w / 2, u * 1.7);
    const lv = levelFromXp(this.save.xp);
    this.rank.setFontSize(Math.round(u * 0.7)).setPosition(w - u, u * 1.7).setText(`${rankName(lv.level)} · nivel ${lv.level}`);
    this.back.setRect({ x: u * 0.6, y: u * 0.8, w: u * 5.2, h: u * 1.9 }, Math.round(u * 0.75));
    const infoY = this.centerY + 112 * this.zoom * 0.42 + u * 0.4;
    this.infoY = infoY;
    this.number.setFontSize(Math.round(u * 2.6)).setPosition(w / 2, infoY + u * 1.9);
    const colW = Math.min(w - u * 3, u * 24);
    this.terminals.setFontSize(Math.round(u * 0.85)).setPosition(w / 2, infoY + u * 3.8).setWordWrapWidth(colW);
    this.tagline.setFontSize(Math.round(u * 0.85)).setWordWrapWidth(colW);
    this.best.setFontSize(Math.round(u * 0.85));
    const arrowW = u * 3;
    this.prev.setRect({ x: u * 0.6, y: this.centerY - u * 1.8, w: arrowW, h: u * 3.6 }, Math.round(u * 1.4));
    this.next.setRect({ x: w - arrowW - u * 0.6, y: this.centerY - u * 1.8, w: arrowW, h: u * 3.6 }, Math.round(u * 1.4));
    const bw = Math.min(w - u * 4, u * 16);
    this.start.setRect({ x: w / 2 - bw / 2, y: h - u * 4.8, w: bw, h: u * 3.8 }, Math.round(u * 1.3));
    this.refreshInfo();
    this.drawFloor();
  }

  // Escenario flat: un sol grande detrás, la vereda y una plataforma con sombra.
  drawFloor() {
    const g = this.floor;
    const w = this.scale.width;
    const h = this.scale.height;
    const z = this.zoom;
    const line = lineCatalog[this.index];
    g.clear();
    g.fillStyle(0x262a3b, 1);
    g.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = this.centerY + 14 * z;
    const sun = Math.min(w * 0.42, 40 * z);
    g.fillStyle(line.livery.body, 0.1);
    g.fillCircle(cx, this.centerY - 4 * z, sun * 1.25);
    g.fillStyle(line.livery.body, 0.14);
    g.fillCircle(cx, this.centerY - 4 * z, sun);
    g.fillStyle(0x2c3046, 1);
    g.fillRect(0, cy - 2 * z, w, h);
    g.fillStyle(0x3a4060, 1);
    g.fillEllipse(cx, cy, 120 * z, 18 * z);
    g.fillStyle(0x464d6e, 1);
    g.fillEllipse(cx, cy - 1.5 * z, 110 * z, 15 * z);
  }

  refreshInfo() {
    const line = lineCatalog[this.index];
    const u = this.u;
    const w = this.scale.width;
    this.number.setText(`LÍNEA ${line.id}`).setColor(line.playable ? ui.amberText : ui.muted);
    this.terminals.setText(line.terminals.join('  ↔  '));
    this.tagline.setText(`“${line.tagline}”`).setPosition(w / 2, this.terminals.y + this.terminals.height + u * 0.6);
    const stars = this.save.best[line.id];
    this.best.setText(stars ? `Mejor nota ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : '').setPosition(w / 2, this.tagline.y + this.tagline.height + u * 0.5);
    const ida = line.playable ? getRouteForLeg(line.id, 'ida') : null;
    this.start.setLabel(line.playable ? 'ARRANCAR' : 'PRONTO', ida ? `${ida.from} > ${ida.to}` : '');
    this.start.setEnabled(line.playable);
    this.showMap(line, ida);
    this.prev.setEnabled(this.index > 0);
    this.next.setEnabled(this.index < lineCatalog.length - 1);
    const g = this.g;
    g.clear();
    const signW = Math.min(w - u * 4, u * 14);
    drawPanel(g, { x: w / 2 - signW / 2, y: this.infoY, w: signW, h: u * 3.6 }, 0x1d2030, 0x000000, 5);
    g.fillStyle(ui.amber, 0.06);
    for (let y = this.infoY + 4; y < this.infoY + u * 3.6 - 3; y += 3) g.fillRect(w / 2 - signW / 2 + 5, y, signW - 10, 1);
  }

  select(dir) {
    const nextIndex = Phaser.Math.Clamp(this.index + dir, 0, lineCatalog.length - 1);
    if (nextIndex === this.index) {
      this.cameras.main.shake(80, 0.003);
      return;
    }
    this.index = nextIndex;
    sfx.coin();
    haptics.pulse(8);
    this.refreshInfo();
    this.drawFloor();
  }

  onDown(p) {
    sfx.unlock();
    this.downX = p.x;
    if (this.back.contains(p.x, p.y)) this.leave();
    else if (this.prev.contains(p.x, p.y)) this.select(-1);
    else if (this.next.contains(p.x, p.y)) this.select(1);
    else if (this.start.contains(p.x, p.y)) this.go();
  }

  // Deslizar el dedo también cambia de línea.
  onUp(p) {
    if (this.downX === undefined) return;
    const dx = p.x - this.downX;
    this.downX = undefined;
    if (Math.abs(dx) > this.u * 3) this.select(dx < 0 ? 1 : -1);
  }

  go() {
    const line = lineCatalog[this.index];
    if (!line.playable) {
      this.cameras.main.shake(120, 0.004);
      haptics.pulse(30);
      return;
    }
    sfx.door();
    haptics.pulse(20);
    this.start.setPressed(true);
    this.cameras.main.fadeOut(250, 20, 18, 31);
    this.time.delayedCall(260, () => this.scene.start('drive', { leg: 'ida', line: line.id }));
  }

  // Mapa del recorrido entre la frase y el botón, si entra.
  showMap(line, ida) {
    const u = this.u;
    const w = this.scale.width;
    if (!ida) return this.mapCard.setVisible(false);
    const h = this.scale.height;
    let rect;
    if (h >= w) {
      const top = Math.round((this.best.text ? this.best.y + this.best.height : this.tagline.y + this.tagline.height) + u * 0.8);
      const bottom = Math.round(this.start.rect.y - u * 0.8);
      const mw = Math.min(w - u * 4, u * 22);
      rect = { x: w / 2 - mw / 2, y: top, w: mw, h: bottom - top };
    } else {
      // apaisado: abajo a la derecha, al lado del cartel de la línea
      const x = Math.round(w * 0.68);
      rect = { x, y: Math.round(this.infoY + u * 0.6), w: w - x - u, h: Math.round(h - this.infoY - u * 1.6) };
    }
    const px = Math.max(2, Math.floor(Math.min(rect.w, rect.h) / 70));
    return this.mapCard.show(ida, line.livery, rect, px, Math.round(u * 0.62));
  }

  leave() {
    sfx.door();
    this.cameras.main.fadeOut(150, 20, 18, 31);
    this.time.delayedCall(160, () => this.scene.start('title'));
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.pos += (this.index - this.pos) * Math.min(1, dt * 9);
    this.angle += dt * 0.7;
    const w = this.scale.width;
    this.stacks.forEach((stack, i) => {
      const d = i - this.pos;
      const far = Math.abs(d);
      if (far > 1.6) {
        stack.setVisible(false);
        return;
      }
      stack.setVisible(true);
      const zoom = this.zoom * (1 - Math.min(1, far) * 0.45);
      stack.angle = this.angle;
      stack.place(w / 2 + d * this.spacing, this.centerY, zoom, 1 - Math.min(1, far) * 0.6);
      stack.rt.setDepth(5 - far);
      stack.draw();
    });
  }
}
