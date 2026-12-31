import { BootScene } from './scenes/bootScene.js';
import { LoadScene } from './scenes/loadScene.js';
import { TitleScene } from './scenes/titleScene.js';
import { TripScene } from './scenes/tripScene.js';
import { DriveScene } from './scenes/driveScene.js';
import { FxScene } from './scenes/fxScene.js';
import { SummaryScene } from './scenes/summaryScene.js';
import { gameBus } from './core/gameBus.js';
import { loadSave } from './core/saveData.js';
import { startViewport, scaleConfig, bindViewport, viewport } from './core/viewport.js';
import { showNoWebGl } from './ui/noWebGl.js';

// En La Que Viene: juego de manejo y gestión de pasajeros arriba de un colectivo argentino,
// sobre el mapa real de cada recorrido.
const params = new URLSearchParams(location.search);

function hasWebGl() {
  try { return !!document.createElement('canvas').getContext('webgl'); } catch (e) { return false; }
}

function start() {
  startViewport(loadSave().quality);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    backgroundColor: '#262a3b',
    antialias: true,
    // a 2x los bordes ya salen suaves; en pantallas comunes se pide suavizado a la placa
    antialiasGL: params.has('aa') || viewport.dpr < 1.5,
    roundPixels: false,
    powerPreference: 'high-performance',
    scale: scaleConfig(),
    input: { activePointers: 4 },
    scene: [BootScene, LoadScene, TitleScene, TripScene, DriveScene, FxScene, SummaryScene]
  });
  bindViewport(game);
  if (params.has('debug')) window.game = game;
  window.__enLaQueViene = game;
  game.bus = gameBus; // para pruebas automáticas
}

if (hasWebGl()) start();
else showNoWebGl();
