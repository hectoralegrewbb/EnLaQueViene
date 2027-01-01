import { inputState } from '../core/inputState.js';
import { gameBus } from '../core/gameBus.js';
import { sfx } from '../audio/sfx.js';

// Junta teclado, botones y gestos en un solo pedido por cuadro. En modo carriles cada flecha es un cambio de carril.
export class DriveInput {
  constructor(scene, { lanes }) {
    this.scene = scene;
    this.lanes = lanes;
    const k = scene.input.keyboard;
    this.keys = k.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    const on = (name, fn) => k.on(`keydown-${name}`, (e) => { if (!e.repeat) fn(); });
    on('SPACE', () => gameBus.emit('action:honk'));
    on('H', () => gameBus.emit('action:honk'));
    on('M', () => gameBus.emit('action:mate'));
    on('T', () => gameBus.emit('action:autoDrive'));
    on('R', () => gameBus.emit('action:radio'));
    on('ENTER', () => gameBus.emit('action:depart'));
    on('ESC', () => gameBus.emit('action:pause'));
    on('P', () => gameBus.emit('action:pause'));
    ['LEFT', 'A'].forEach((n) => on(n, () => this.lanes && inputState.shiftLane(-1)));
    ['RIGHT', 'D'].forEach((n) => on(n, () => this.lanes && inputState.shiftLane(1)));
    ['UP', 'W'].forEach((n) => on(n, () => scene.stops && scene.stops.visit && gameBus.emit('action:depart')));
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((n, i) => on(n, () => gameBus.emit('optionKey', i)));
    k.on('keydown', () => sfx.unlock());
  }

  read() {
    const k = this.keys;
    return {
      lanes: this.lanes,
      gas: k.UP.isDown || k.W.isDown || inputState.touchGas,
      brake: k.DOWN.isDown || k.S.isDown || inputState.touchBrake || inputState.holdBrake,
      left: k.LEFT.isDown || k.A.isDown,
      right: k.RIGHT.isDown || k.D.isDown,
      steer: inputState.touchSteer || 0,
      shift: this.lanes ? inputState.takeShift() : 0
    };
  }
}

export const frozenInput = { lanes: true, cruise: true, gas: false, brake: true, left: false, right: false, steer: 0, shift: 0 };
