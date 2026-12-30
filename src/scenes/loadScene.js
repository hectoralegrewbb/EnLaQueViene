import { ui, textStyle, titleStyle, drawPanel } from '../ui/widgets.js';
import { tileScale, artScale } from '../art/pixelCanvas.js';
import { lineCatalog } from '../data/lines.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';

// Pantalla de carga: un colectivo de costado andando mientras el piso y la ciudad pasan.
// Sube rápido hasta 90 % y el último 10 % tarda unos 2 s: la espera corta que se disfruta.
const fastTime = 0.6;
const slowTime = 2.0;
const phrases = ['Cargando la SUBE...', 'Calentando el motor...', 'Buscando monedas para el mate...', 'Acomodando el espejo...'];

export class LoadScene extends Phaser.Scene {
  constructor() {
    super('load');
  }

  create() {
    this.t = 0;
    this.done = false;
    const line = lineCatalog[0];
    this.city = this.add.tileSprite(0, 0, 10, 48, 'sideCity').setOrigin(0, 1).setTileScale(tileScale);
    this.road = this.add.tileSprite(0, 0, 10, 18, 'sideRoad').setOrigin(0, 0).setTileScale(tileScale);
    this.bus = this.add.image(0, 0, `busSide_${line.id}`).setOrigin(0.5, 1);
    this.wheels = [this.add.image(0, 0, 'sideWheel0'), this.add.image(0, 0, 'sideWheel0')];
    this.spin = 0;
    this.g = this.add.graphics();
    this.title = this.add.text(0, 0, 'EN LA QUE VIENE', titleStyle(24)).setOrigin(0.5);
    this.percent = this.add.text(0, 0, '0 %', textStyle(14, ui.amberText)).setOrigin(1, 0.5);
    this.phrase = this.add.text(0, 0, phrases[0], textStyle(12, ui.muted)).setOrigin(0, 0.5);
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const z = Math.max(2, Math.round(Math.min(w, h * 1.4) / 150));
    this.z = z;
    const groundY = Math.round(h * 0.56);
    this.groundY = groundY;
    this.city.setPosition(0, groundY).setScale(z).setSize(Math.ceil(w / z) + 2, 48);
    this.road.setPosition(0, groundY).setScale(z).setSize(Math.ceil(w / z) + 2, 18);
    this.busX = Math.round(w / 2);
    this.bus.setScale(z);
    this.wheels.forEach((wh) => wh.setScale(z));
    const u = Math.max(11, Math.min(w, h) / 30);
    this.u = u;
    this.title.setFontSize(Math.round(Math.min(u * 2, w / 11))).setPosition(w / 2, h * 0.2);
    this.barW = Math.min(w - u * 4, u * 22);
    this.barY = groundY + 18 * z + u * 2.2;
    this.percent.setFontSize(Math.round(u * 0.95)).setPosition(w / 2 + this.barW / 2, this.barY - u * 1.1);
    this.phrase.setFontSize(Math.round(u * 0.75)).setPosition(w / 2 - this.barW / 2, this.barY - u * 1.1);
  }

  progress() {
    if (this.t < fastTime) {
      const k = this.t / fastTime;
      return 90 * (1 - Math.pow(1 - k, 3));
    }
    const k = Math.min(1, (this.t - fastTime) / slowTime);
    return 90 + 10 * (k * k * (3 - 2 * k));
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.t += dt;
    const pct = this.progress();
    const z = this.z;
    // el piso corre rápido y la ciudad atrás más lento (parallax)
    const speed = 90 + pct * 0.6;
    this.road.tilePositionX += speed * dt * artScale;
    this.city.tilePositionX += speed * 0.25 * dt * artScale;
    const bounce = Math.sin(time / 90) * 0.25 * z;
    const by = this.groundY + 8 * z + bounce;
    this.bus.setPosition(this.busX, by);
    const halfW = 42 * z;
    this.wheels[0].setPosition(this.busX - halfW + 18 * z, this.groundY + z);
    this.wheels[1].setPosition(this.busX + halfW - 26 * z, this.groundY + z);
    this.spin += speed * dt * 0.08;
    this.wheels.forEach((wh) => wh.setRotation(this.spin * 1.6));
    this.phrase.setText(phrases[Math.min(phrases.length - 1, Math.floor(this.t / 0.75))]);
    this.drawBar(pct);
    if (pct >= 100 && !this.done) this.finish();
  }

  drawBar(pct) {
    const g = this.g;
    const u = this.u;
    const x = this.scale.width / 2 - this.barW / 2;
    const y = this.barY;
    const hgt = Math.round(u * 1.3);
    g.clear();
    drawPanel(g, { x, y, w: this.barW, h: hgt }, 0x1d2030, 0x000000, 4);
    // barra redondeada que se llena
    g.fillStyle(0x3f4562, 1);
    g.fillRoundedRect(x + 5, y + 5, this.barW - 10, hgt - 10, (hgt - 10) / 2);
    const fillW = (this.barW - 10) * Math.min(1, pct / 100);
    if (fillW > hgt - 10) {
      g.fillStyle(ui.amber, 1);
      g.fillRoundedRect(x + 5, y + 5, fillW, hgt - 10, (hgt - 10) / 2);
    }
    this.percent.setText(`${Math.floor(pct)} %`).setColor(pct >= 100 ? ui.goodText : ui.amberText);
  }

  finish() {
    this.done = true;
    this.phrase.setText('¡Listo! Arriba.');
    sfx.coin();
    haptics.pulse(15);
    this.tweens.add({ targets: this.percent, scale: 1.3, duration: 120, yoyo: true });
    this.time.delayedCall(450, () => {
      this.cameras.main.fadeOut(220, 20, 18, 31);
      this.time.delayedCall(230, () => this.scene.start('title'));
    });
  }
}
