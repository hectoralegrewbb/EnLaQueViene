import { makeCityTextures } from '../art/cityArt.js';
import { createRng } from '../core/rng.js';

// Fondo de los menús: la avenida pasando de arriba, oscurecida para que el texto se lea.
export class MenuBackdrop {
  constructor(scene) {
    this.scene = scene;
    if (!scene.textures.exists('roadTile')) makeCityTextures(scene, createRng(1234));
    this.road = scene.add.tileSprite(0, 0, 96, 100, 'roadTile').setOrigin(0.5, 0).setDepth(0);
    this.walkL = scene.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0);
    this.walkR = scene.add.tileSprite(0, 0, 24, 100, 'sidewalkTile').setOrigin(0.5, 0).setDepth(0);
    this.shade = scene.add.graphics().setDepth(1);
  }

  layout() {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const z = Math.max(2, Math.round(Math.min(w, h) / 160));
    this.road.setPosition(w / 2, 0).setSize(96, h / z + 2).setScale(z);
    this.walkL.setPosition(w / 2 - 60 * z, 0).setSize(24, h / z + 2).setScale(z);
    this.walkR.setPosition(w / 2 + 60 * z, 0).setSize(24, h / z + 2).setScale(z);
    this.shade.clear();
    this.shade.fillStyle(0x14121f, 0.72);
    this.shade.fillRect(0, 0, w, h);
  }

  update(delta) {
    const step = (delta / 1000) * 40;
    this.road.tilePositionY -= step;
    this.walkL.tilePositionY -= step;
    this.walkR.tilePositionY -= step;
  }
}
