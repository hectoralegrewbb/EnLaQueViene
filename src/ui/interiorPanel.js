import { ui, textStyle, drawPanel } from './widgets.js';
import { faceKey } from '../art/peopleArt.js';
import { gameBus } from '../core/gameBus.js';
import { tuning } from '../data/tuning.js';

// Interior del colectivo: caras de los pasajeros con su estado. Tocar una cara es hablarle.
export class InteriorPanel {
  constructor(scene) {
    this.scene = scene;
    this.bg = scene.add.graphics().setDepth(10);
    this.title = scene.add.text(0, 0, 'ADENTRO', textStyle(10, ui.muted, true)).setDepth(12);
    this.count = scene.add.text(0, 0, '', textStyle(10, ui.white, true)).setOrigin(1, 0).setDepth(12);
    this.slots = [];
    this.bubbles = [];
    this.badgeG = scene.add.graphics().setDepth(13);
    this.badges = [];
  }

  layout(layout) {
    this.l = layout;
    const r = layout.interior;
    const u = layout.unit;
    this.rect = r;
    const pad = u * 0.5;
    const headerH = u * 1.2;
    const areaW = r.w - pad * 2;
    const areaH = r.h - headerH - pad;
    // tamaño de cara que entra para mostrar hasta 24 pasajeros
    let size = Math.floor(Math.min(areaH / 2, areaW / 6));
    let cols = Math.floor(areaW / size);
    let rows = Math.floor(areaH / size);
    while (cols * rows < 24 && size > 18) {
      size -= 2;
      cols = Math.floor(areaW / size);
      rows = Math.floor(areaH / size);
    }
    this.cell = size;
    this.cols = cols;
    this.rows = rows;
    this.origin = { x: r.x + pad + (areaW - cols * size) / 2, y: r.y + headerH };
    this.title.setFontSize(Math.round(u * 0.62)).setPosition(r.x + pad, r.y + u * 0.3);
    this.count.setFontSize(Math.round(u * 0.62)).setPosition(r.x + r.w - pad, r.y + u * 0.3);
    this.drawBackground();
    this.rebuildSlots();
  }

  drawBackground() {
    const g = this.bg;
    const r = this.rect;
    g.clear();
    g.fillStyle(0x24212f, 1);
    g.fillRect(r.x, r.y, r.w, r.h);
    // piso con listones y asientos
    g.fillStyle(0x2b2838, 1);
    for (let y = r.y + 4; y < r.y + r.h; y += 8) g.fillRect(r.x, y, r.w, 2);
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const x = this.origin.x + col * this.cell;
        const y = this.origin.y + row * this.cell;
        const seat = row * this.cols + col < tuning.bus.seats;
        g.fillStyle(seat ? 0x3d5a8f : 0x3a3646, 1);
        g.fillRect(x + 3, y + this.cell * 0.55, this.cell - 6, this.cell * 0.38);
        if (!seat) {
          g.fillStyle(0x8a8f99, 1);
          g.fillRect(x + this.cell / 2 - 1, y + 2, 2, this.cell * 0.4);
        }
      }
    }
    g.fillStyle(ui.ink, 1);
    g.fillRect(r.x, r.y, r.w, 3);
  }

  rebuildSlots() {
    this.slots.forEach((s) => s.destroy());
    this.slots = [];
    const total = this.cols * this.rows;
    for (let i = 0; i < total; i++) {
      const col = i % this.cols;
      const row = Math.floor(i / this.cols);
      const x = this.origin.x + col * this.cell + this.cell / 2;
      const y = this.origin.y + row * this.cell + this.cell / 2;
      const img = this.scene.add.image(x, y, '__WHITE').setDepth(12).setVisible(false).setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => {
        if (img.passenger) gameBus.emit('action:passenger', img.passenger);
      });
      this.slots.push(img);
    }
  }

  update(state) {
    if (!this.l) return;
    const list = state.onboard;
    this.count.setText(`${list.length}/${tuning.bus.capacity}`);
    const g = this.badgeG;
    g.clear();
    this.badges.forEach((t) => t.setVisible(false));
    let badgeIndex = 0;
    const t = this.scene.time.now / 1000;
    this.slots.forEach((slot, i) => {
      const p = list[i];
      slot.passenger = p || null;
      if (!p) {
        slot.setVisible(false);
        return;
      }
      const mood = p.asleep ? 'asleep' : p.mood;
      const key = faceKey(this.scene, p.look, mood);
      const bob = p.type === 'borracho' && p.calm <= 0 ? Math.sin(t * 3 + i) * 2 : 0;
      slot.setTexture(key).setVisible(true).setScale((this.cell * 0.82) / 16);
      slot.setPosition(this.origin.x + (i % this.cols) * this.cell + this.cell / 2 + bob, this.origin.y + Math.floor(i / this.cols) * this.cell + this.cell / 2);
      const badge = this.badgeFor(p, state);
      if (badge) {
        const bx = slot.x + this.cell * 0.3;
        const by = slot.y - this.cell * 0.32;
        const r = Math.max(6, this.cell * 0.2);
        const blink = badge.blink && Math.floor(t * 4) % 2 === 0;
        g.fillStyle(ui.ink, 1);
        g.fillCircle(bx, by, r + 1);
        g.fillStyle(blink ? 0xffffff : badge.color, 1);
        g.fillCircle(bx, by, r);
        const label = this.badgeText(badgeIndex++);
        label.setText(badge.text).setPosition(bx, by).setFontSize(Math.round(r * 1.3)).setVisible(true);
      }
      if (p.type === 'inspector') {
        g.lineStyle(2, ui.blue, 1);
        g.strokeRect(slot.x - this.cell / 2 + 2, slot.y - this.cell / 2 + 2, this.cell - 4, this.cell - 4);
      }
    });
    this.updateBubbles();
  }

  badgeFor(p, state) {
    if (p.type === 'colado' && p.flagged) return { text: '!', color: ui.bad, blink: true };
    if (p.asleep && p.destIndex === state.stopIndex && state.doorsOpen) return { text: 'Z', color: ui.amber, blink: true };
    if (p.asleep) return { text: 'z', color: 0x8a8f99 };
    if ((p.type === 'borracho' || p.type === 'agresivo') && p.calm <= 0 && p.mood !== 'ok') return { text: p.type === 'borracho' ? '♪' : '#', color: ui.bad, blink: true };
    if (p.leaveNext) return { text: '↓', color: 0xc94f7c };
    if (p.rang) return { text: '♫', color: ui.amber };
    return null;
  }

  badgeText(i) {
    if (!this.badges[i]) {
      this.badges[i] = this.scene.add.text(0, 0, '', textStyle(10, '#14121f', true)).setOrigin(0.5).setDepth(14);
    }
    return this.badges[i];
  }

  slotOf(p) {
    return this.slots.find((s) => s.passenger === p && s.visible);
  }

  say(p, text, trouble) {
    const u = this.l.unit;
    const slot = this.slotOf(p);
    const r = this.rect;
    const x = slot ? Phaser.Math.Clamp(slot.x, r.x + u * 4, r.x + r.w - u * 4) : r.x + r.w / 2;
    const y = slot ? slot.y - this.cell * 0.55 : r.y + u * 1.4;
    const bubble = this.scene.add.text(x, y, text, textStyle(Math.round(u * 0.66), trouble ? '#14121f' : '#14121f', true, {
      backgroundColor: trouble ? '#ff8a73' : '#f4f1e8', padding: { x: 5, y: 3 }, wordWrap: { width: u * 9 }, align: 'center'
    })).setOrigin(0.5, 1).setDepth(40);
    bubble.life = 2.6;
    this.bubbles.push(bubble);
    if (this.bubbles.length > 3) this.bubbles.shift().destroy();
    this.scene.tweens.add({ targets: bubble, y: y - 4, duration: 200, ease: 'Back.out' });
  }

  updateBubbles() {
    const dt = this.scene.game.loop.delta / 1000;
    this.bubbles = this.bubbles.filter((b) => {
      b.life -= dt;
      if (b.life < 0.4) b.setAlpha(Math.max(0, b.life / 0.4));
      if (b.life <= 0) { b.destroy(); return false; }
      return true;
    });
  }
}
