import { makeLifeTextures } from '../art/lifeArt.js';
import { makeDoorTexture, makeLightTextures, makeBusTexture } from '../art/vehicleArt.js';
import { makeBusSideTexture, makeSideGroundTextures } from '../art/busModelArt.js';
import { makeStreetTextures } from '../art/streetArt.js';
import { lineCatalog } from '../data/lines.js';
import { loadSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';

// Genera las texturas por código y espera la fuente. ?play o ?auto van directo a manejar.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    const save = loadSave();
    sfx.setMuted(!save.sound);
    haptics.enabled = save.haptics;
    makeDoorTexture(this);
    makeLightTextures(this);
    makeStreetTextures(this);
    lineCatalog.forEach((line) => {
      makeBusTexture(this, `bus_${line.id}`, line.livery);
      makeBusSideTexture(this, `busSide_${line.id}`, line.livery);
    });
    makeSideGroundTextures(this);
    makeLifeTextures(this);
    const params = new URLSearchParams(location.search);
    const go = () => {
      if (params.has('play') || params.has('auto')) this.scene.start('trip', {});
      else this.scene.start(params.get('scene') || 'load');
    };
    const fonts = document.fonts && document.fonts.load ? Promise.all(['500', '700', '800'].map((w) => document.fonts.load(`${w} 16px "Rubik"`))) : Promise.resolve();
    fonts.then(go, go);
  }
}
