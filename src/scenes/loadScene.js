import { tileScale, artScale } from '../art/pixelCanvas.js';
import { lineCatalog } from '../data/lines.js';
import { loadSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { mountScreen } from '../ui/screen.js';
import { backdropPlan, prefetchBackdrop } from '../world/cityBackdrop.js';

// Pantalla de carga: un colectivo de costado andando mientras el piso y la ciudad pasan.
// Sube rápido hasta 90 % y el último 10 % tarda unos 2 s: la espera corta que se disfruta.
const fastTime = 0.6;
const slowTime = 2.0;
const phrases = ['Cargando la SUBE...', 'Calentando el motor...', 'Buscando el mapa de la ciudad...', 'Acomodando el espejo...'];

export class LoadScene extends Phaser.Scene {
  constructor() {
    super('load');
  }

  create() {
    this.t = 0;
    this.done = false;
    const save = loadSave();
    // mientras tanto va trayendo la ciudad que se ve en el menú
    prefetchBackdrop(backdropPlan(save)).catch(() => {});
    const line = lineCatalog.find((l) => l.id === save.last?.line) || lineCatalog[0];
    this.city = this.add.tileSprite(0, 0, 10, 48, 'sideCity').setOrigin(0, 1).setTileScale(tileScale);
    this.road = this.add.tileSprite(0, 0, 10, 18, 'sideRoad').setOrigin(0, 0).setTileScale(tileScale);
    this.bus = this.add.image(0, 0, `busSide_${line.id}`).setOrigin(0.5, 1);
    this.wheels = [0, 1].map(() => this.add.image(0, 0, 'sideWheel0'));
    this.spin = 0;
    this.node = mountScreen(this, 'loading', '<h1>EN LA QUE VIENE</h1><div class="progress"><p><span></span><b>0 %</b></p><div><i></i></div></div>');
    this.bar = this.node.querySelector('i');
    this.percent = this.node.querySelector('b');
    this.phrase = this.node.querySelector('span');
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const z = Math.max(2, Math.min(w, h * 1.4) / 150);
    this.z = z;
    this.groundY = Math.round(h * 0.56);
    this.city.setPosition(0, this.groundY).setScale(z).setSize(Math.ceil(w / z) + 2, 48);
    this.road.setPosition(0, this.groundY).setScale(z).setSize(Math.ceil(w / z) + 2, 18);
    this.busX = Math.round(w / 2);
    this.bus.setScale(z);
    this.wheels.forEach((wh) => wh.setScale(z));
  }

  progress() {
    if (this.t < fastTime) return 90 * (1 - Math.pow(1 - this.t / fastTime, 3));
    const k = Math.min(1, (this.t - fastTime) / slowTime);
    return 90 + 10 * (k * k * (3 - 2 * k));
  }

  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.t += dt;
    const pct = this.progress();
    const z = this.z;
    // el piso corre rápido y la ciudad atrás más lento
    const speed = 90 + pct * 0.6;
    this.road.tilePositionX += speed * dt * artScale;
    this.city.tilePositionX += speed * 0.25 * dt * artScale;
    this.bus.setPosition(this.busX, this.groundY + 8 * z + Math.sin(time / 90) * 0.25 * z);
    const halfW = 42 * z;
    this.wheels[0].setPosition(this.busX - halfW + 18 * z, this.groundY + z);
    this.wheels[1].setPosition(this.busX + halfW - 26 * z, this.groundY + z);
    this.spin += speed * dt * 0.08;
    this.wheels.forEach((wh) => wh.setRotation(this.spin * 1.6));
    if (this.done) return;
    this.phrase.textContent = phrases[Math.min(phrases.length - 1, Math.floor(this.t / 0.75))];
    this.percent.textContent = `${Math.floor(pct)} %`;
    this.bar.style.width = `${pct}%`;
    if (pct >= 100) this.finish();
  }

  finish() {
    this.done = true;
    this.phrase.textContent = '¡Listo! Arriba.';
    sfx.coin();
    haptics.pulse(15);
    this.time.delayedCall(420, () => {
      this.cameras.main.fadeOut(200, 38, 42, 59);
      this.time.delayedCall(210, () => this.scene.start('title'));
    });
  }
}
