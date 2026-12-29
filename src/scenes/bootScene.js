import { makeTrafficTextures, makeDoorTexture, makeLightTextures, makeBusTexture } from '../art/vehicleArt.js';
import { makeWalkerTextures } from '../art/peopleArt.js';
import { lineCatalog } from '../data/lines.js';

// Genera todas las texturas por código y espera la fuente pixel.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    makeTrafficTextures(this);
    makeDoorTexture(this);
    makeLightTextures(this);
    makeWalkerTextures(this);
    lineCatalog.forEach((line) => makeBusTexture(this, `bus_${line.id}`, line.livery));
    const params = new URLSearchParams(location.search);
    const go = () => (params.has('play') || params.has('auto') ? this.scene.start('drive', {}) : this.scene.start('title'));
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('16px "Tiny5"'), document.fonts.load('bold 16px "Pixelify Sans"')]).then(go, go);
    } else {
      go();
    }
  }
}
