import { tileScale, artScale } from '../art/pixelCanvas.js';
import { makeCityTextures } from '../art/cityArt.js';
import { createRng } from '../core/rng.js';

// Fondo de los menús: la avenida pasando de arriba con un colectivo andando, su humo y algún auto
// que lo pasa, oscurecida para que el texto se lea.
const busKeys = ['bus_60', 'bus_203', 'bus_365', 'bus_228', 'bus_520'];

export class MenuBackdrop {
  constructor(scene) {
    this.scene = scene;
    if (!scene.textures.exists('roadTile')) makeCityTextures(scene, createRng(1234));
    this.road = scene.add.tileSprite(0, 0, 96, 100, 'roadTile').setOrigin(0.5, 0).setDepth(0).setTileScale(tileScale);
    this.walkL = scene.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0).setTileScale(tileScale);
    this.walkR = scene.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0).setTileScale(tileScale);
    const key = busKeys.find((k) => scene.textures.exists(k) && Math.random() < 0.4) || busKeys.find((k) => scene.textures.exists(k));
    this.bus = key ? scene.add.image(0, 0, key).setDepth(0.6) : null;
    this.car = scene.add.image(0, -999, `car${Math.floor(Math.random() * 8)}`).setDepth(0.6);
    this.carTimer = 2;
    this.puffs = [];
    this.puffTimer = 0;
    this.t = 0;
    this.shade = scene.add.graphics().setDepth(1);
  }

  layout() {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const z = Math.max(2, Math.round(Math.min(w, h) / 160));
    this.z = z;
    this.road.setPosition(w / 2, 0).setSize(96, h / z + 2).setScale(z);
    this.walkL.setPosition(w / 2 - 60 * z, 0).setSize(24, h / z + 2).setScale(z);
    this.walkR.setPosition(w / 2 + 60 * z, 0).setSize(24, h / z + 2).setScale(z);
    if (this.bus) this.bus.setScale(z).setPosition(w / 2 + 32 * z, h * 0.8);
    this.car.setScale(z);
    this.shade.clear();
    this.shade.fillStyle(0x262a3b, 0.55);
    this.shade.fillRect(0, 0, w, h);
  }

  update(delta) {
    const dt = delta / 1000;
    this.t += dt;
    const step = dt * 40 * artScale;
    this.road.tilePositionY -= step;
    this.walkL.tilePositionY -= step;
    this.walkR.tilePositionY -= step;
    const z = this.z || 2;
    const h = this.scene.scale.height;
    const w = this.scene.scale.width;
    if (this.bus) {
      // el colectivo se mece apenas en su carril
      this.bus.x = w / 2 + 32 * z + Math.sin(this.t * 0.7) * z;
      this.bus.rotation = Math.sin(this.t * 0.7 + 1) * 0.01;
      this.puffTimer -= dt;
      if (this.puffTimer <= 0) {
        this.puffTimer = 0.18;
        const p = this.scene.add.image(this.bus.x - 8 * z, this.bus.y + 34 * z, 'puff').setDepth(0.55).setScale(z * 0.4).setAlpha(0.5);
        this.puffs.push({ p, life: 1.2 });
      }
    }
    this.puffs = this.puffs.filter((o) => {
      o.life -= dt;
      o.p.y += 40 * z * dt;
      o.p.setScale(z * (0.4 + (1.2 - o.life) * 1.1)).setAlpha(Math.max(0, o.life / 1.2) * 0.5);
      if (o.life <= 0) o.p.destroy();
      return o.life > 0;
    });
    // un auto que pasa por el carril de al lado cada tanto
    this.carTimer -= dt;
    if (this.carTimer <= 0 && this.car.y < -40 * z) {
      this.carTimer = 3 + Math.random() * 3;
      this.car.setTexture(`car${Math.floor(Math.random() * 8)}`).setPosition(w / 2 + (Math.random() < 0.5 ? 0 : -32) * z, h + 30 * z);
    }
    this.car.y -= 60 * z * dt;
  }
}
