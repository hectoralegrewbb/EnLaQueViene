import { TouchButton, ui } from './widgets.js';
import { SteeringWheel } from './steeringWheel.js';
import { inputState } from '../core/inputState.js';
import { gameBus } from '../core/gameBus.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';

// Pedales, volante, bocina y mate en pantalla. Cada cuadro se leen todos los dedos apoyados,
// así un dedo perdido nunca deja un botón trabado.
export class TouchControls {
  constructor(scene, touch) {
    this.scene = scene;
    this.touch = touch;
    this.wheel = new SteeringWheel(scene, 70);
    this.brake = new TouchButton(scene, { label: 'FRENO', color: 0x8f3d3d, depth: 70 });
    this.gas = new TouchButton(scene, { label: 'ACELERAR', color: 0x2f7f4f, depth: 70 });
    this.honk = new TouchButton(scene, { label: 'BOCINA', color: 0x3d5a8f, depth: 70 });
    this.mate = new TouchButton(scene, { label: 'MATE', sub: 'parado', color: 0x6a5a2f, depth: 70 });
    this.auto = new TouchButton(scene, { label: 'AUTO', color: 0x34304a, depth: 70 });
    this.radio = new TouchButton(scene, { label: 'RADIO', color: 0x34304a, depth: 70 });
    this.holdButtons = [this.brake, this.gas];
    this.tapButtons = [
      { button: this.honk, action: () => gameBus.emit('action:honk') },
      { button: this.mate, action: () => gameBus.emit('action:mate') },
      { button: this.auto, action: () => gameBus.emit('action:autoDrive') },
      { button: this.radio, action: () => gameBus.emit('action:radio') }
    ];
    this.hintText = null;
    scene.input.on('pointerdown', (p) => this.onTap(p));
  }

  layout(layout) {
    const u = layout.unit;
    const c = layout.controls;
    const gap = u * 0.4;
    const fs = Math.round(u * 0.95);
    if (!layout.touch) {
      // En PC solo se muestran bocina y mate; el resto va por teclado.
      this.holdButtons.forEach((b) => b.setVisible(false));
      this.wheel.setVisible(false);
      const bw = Math.min(u * 5.5, c.w * 0.14);
      [this.honk, this.mate, this.auto, this.radio].forEach((b, i) => {
        b.setVisible(true).setRect({ x: c.x + c.w - (bw + gap) * (4 - i), y: c.y + gap, w: bw, h: c.h - gap * 2 }, fs);
      });
      this.honk.setLabel('BOCINA', 'espacio');
      this.mate.setLabel('MATE', 'tecla M');
      this.auto.setLabel('AUTO', 'tecla T');
      this.radioSub = 'tecla R';
      this.showKeyboardHint(layout);
      return;
    }
    this.holdButtons.forEach((b) => b.setVisible(true));
    this.wheel.setVisible(true);
    if (layout.portrait) {
      const h = c.h - gap * 2;
      const y = c.y + gap;
      const steerW = c.w * 0.42 + gap;
      this.wheel.setRect({ x: c.x + gap, y, w: steerW, h });
      const midX = c.x + gap * 2 + steerW;
      const midW = c.w * 0.16;
      const quarter = (h - gap * 3) / 4;
      [this.honk, this.mate, this.auto, this.radio].forEach((b, i) => {
        b.setVisible(true).setRect({ x: midX, y: y + (quarter + gap) * i, w: midW, h: quarter }, Math.round(u * 0.66));
      });
      const pedalX = midX + midW + gap;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y, w: pedalW, h }, fs);
      this.gas.setRect({ x: pedalX + pedalW + gap, y, w: pedalW, h }, fs);
    } else {
      const s = layout.steer;
      this.wheel.setRect({ x: s.x + gap, y: s.y + gap, w: s.w - gap * 2, h: s.h - gap * 2 });
      const h = c.h - gap * 2;
      const smallW = c.w * 0.22;
      const quarter = (h - gap * 3) / 4;
      [this.honk, this.mate, this.auto, this.radio].forEach((b, i) => {
        b.setVisible(true).setRect({ x: c.x + gap, y: c.y + gap + (quarter + gap) * i, w: smallW, h: quarter }, Math.round(u * 0.66));
      });
      const pedalX = c.x + gap * 2 + smallW;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y: c.y + gap, w: pedalW, h }, fs);
      this.gas.setRect({ x: pedalX + pedalW + gap, y: c.y + gap, w: pedalW, h }, fs);
    }
    this.honk.setLabel('BOCINA', '');
    this.mate.setLabel('MATE', '');
    this.auto.setLabel('AUTO', '');
    this.radioSub = '';
  }

  showKeyboardHint(layout) {
    const u = layout.unit;
    const c = layout.controls;
    if (!this.hintText) {
      this.hintText = this.scene.add.text(0, 0, '', { fontFamily: 'Tiny5', color: ui.muted }).setDepth(70);
    }
    this.hintText.setFontSize(Math.round(u * 0.62)).setPosition(c.x + u * 0.5, c.y + u * 0.45)
      .setText('↑ acelerar  ↓ frenar (parado: atrás)  ← → doblar\n1-4 marcar sección · tocá caras para hablar');
  }

  update(state, dt = 1 / 60) {
    const pointers = this.scene.input.manager.pointers.filter((p) => p.isDown);
    const held = (b) => b.visible !== false && pointers.some((p) => b.contains(p.x, p.y));
    if (this.touch) {
      const was = { gas: inputState.touchGas, brake: inputState.touchBrake };
      const was0 = inputState.touchSteer || 0;
      inputState.touchSteer = this.wheel.update(pointers, dt);
      if (Math.abs(inputState.touchSteer) >= 0.98 && Math.abs(was0) < 0.98) haptics.pulse(4);
      inputState.touchBrake = held(this.brake);
      inputState.touchGas = held(this.gas);
      if (inputState.touchBrake && !was.brake) haptics.pulse(8);
      if (inputState.touchGas && !was.gas) haptics.pulse(5);
      this.holdButtons.forEach((b) => b.setPressed(held(b)));
    }
    const cooldown = state.mateCooldown / 40;
    this.mate.setFill(Math.max(0, cooldown));
    if (this.autoOn !== !!state.autoDrive) {
      this.autoOn = !!state.autoDrive;
      this.auto.color = this.autoOn ? 0xb07a1e : 0x34304a;
      this.auto.redraw();
    }
    const station = radio.station;
    const radioKey = station ? station.genre : 'apagada';
    if (this.radioShown !== radioKey) {
      this.radioShown = radioKey;
      this.radio.setLabel('RADIO', station ? station.genre : (this.radioSub || ''));
      this.radio.color = station ? 0x6a3f8f : 0x34304a;
      this.radio.redraw();
    }
    // el pedal de freno avisa que, parado, también es la marcha atrás
    const reverseLabel = state.reversing ? 'ATRÁS' : 'FRENO';
    if (this.brake.label.text !== reverseLabel) this.brake.setLabel(reverseLabel, '');
  }

  onTap(pointer) {
    sfx.unlock();
    this.tapButtons.forEach(({ button, action }) => {
      if (button.contains(pointer.x, pointer.y)) {
        button.setPressed(true);
        this.scene.time.delayedCall(110, () => button.setPressed(false));
        action();
      }
    });
  }
}
