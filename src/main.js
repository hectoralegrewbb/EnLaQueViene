import { BootScene } from './scenes/bootScene.js';
import { TitleScene } from './scenes/titleScene.js';
import { DriveScene } from './scenes/driveScene.js';
import { UiScene } from './scenes/uiScene.js';
import { SummaryScene } from './scenes/summaryScene.js';
import { gameBus } from './core/gameBus.js';

// En La Que Viene: juego de manejo y gestión de pasajeros arriba de un colectivo porteño.
const params = new URLSearchParams(location.search);
const renderType = params.has('canvas') ? Phaser.CANVAS : params.has('gl') ? Phaser.WEBGL : Phaser.AUTO;

const game = new Phaser.Game({
  type: renderType,
  parent: 'game',
  backgroundColor: '#14121f',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight
  },
  input: { activePointers: 5 },
  scene: [BootScene, TitleScene, DriveScene, UiScene, SummaryScene]
});

if (params.has('debug')) window.game = game;
window.__enLaQueViene = game;
game.bus = gameBus; // para pruebas automáticas
