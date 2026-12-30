import { makeLifeTextures } from '../art/lifeArt.js';
import { makeTrafficTextures, makeDoorTexture, makeLightTextures, makeBusTexture } from '../art/vehicleArt.js';
import { makeWalkerTextures } from '../art/peopleArt.js';
import { lineCatalog } from '../data/lines.js';
import { makeBusSideTexture, makeSideGroundTextures } from '../art/busModelArt.js';
import { makeIconTextures } from '../art/iconArt.js';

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
    lineCatalog.forEach((line) => {
      makeBusTexture(this, `bus_${line.id}`, line.livery);
      makeBusSideTexture(this, `busSide_${line.id}`, line.livery);
    });
    makeSideGroundTextures(this);
    makeIconTextures(this);
    makeLifeTextures(this);
    const params = new URLSearchParams(location.search);
    const go = () => (params.has('play') || params.has('auto') ? this.scene.start('drive', {}) : this.scene.start(params.get('scene') || 'load'));
    if (document.fonts && document.fonts.load) {
      Promise.all(['500', '700', '800'].map((w) => document.fonts.load(`${w} 16px "Rubik"`))).then(go, go);
    } else {
      go();
    }
  }
}
