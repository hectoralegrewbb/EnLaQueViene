import { ui } from './widgets.js';
import { SteeringWheel } from './steeringWheel.js';
import { DashButton } from './dashButton.js';
import { inputState } from '../core/inputState.js';
import { gameBus } from '../core/gameBus.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';

// Tablero en pantalla: volante, pedales y pulsadores, solo con íconos. Cada cuadro se leen
// todos los dedos apoyados, así un dedo perdido nunca deja un botón trabado.
export class TouchControls {
  constructor(scene, touch) {
    this.scene = scene;
    this.touch = touch;
    this.wheel = new SteeringWheel(scene, 70);
    this.brake = new DashButton(scene, { icon: 'brake', pedal: true });
    this.gas = new DashButton(scene, { icon: 'gas', pedal: true });
    this.honk = new DashButton(scene, { icon: 'horn' });
    this.mate = new DashButton(scene, { icon: 'mate' });
    this.auto = new DashButton(scene, { icon: 'auto' });
    this.radio = new DashButton(scene, { icon: 'radio' });
    this.pedals = [this.brake, this.gas];
    this.pushes = [this.honk, this.mate, this.auto, this.radio];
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
    if (!layout.touch) {
      // En PC los pedales y el volante van por teclado: quedan los pulsadores.
      this.pedals.forEach((b) => b.setVisible(false));
      this.wheel.setVisible(false);
      const bw = Math.min(c.h - gap * 2, c.w * 0.12);
      this.pushes.forEach((b, i) => {
        b.setVisible(true).setRect({ x: c.x + c.w - (bw + gap) * (4 - i), y: c.y + gap, w: bw, h: c.h - gap * 2 });
      });
      this.showKeyboardHint(layout);
      return;
    }
    this.pedals.forEach((b) => b.setVisible(true));
    this.wheel.setVisible(true);
    if (layout.portrait) {
      const h = c.h - gap * 2;
      const y = c.y + gap;
      const steerW = c.w * 0.42 + gap;
      this.wheel.setRect({ x: c.x + gap, y, w: steerW, h });
      // pulsadores en una grilla de 2x2, cuadrados
      const midX = c.x + gap * 2 + steerW;
      const cell = Math.min((h - gap) / 2, c.w * 0.12);
      this.pushes.forEach((b, i) => {
        b.setVisible(true).setRect({ x: midX + (i % 2) * (cell + gap), y: y + Math.floor(i / 2) * (cell + gap), w: cell, h: cell });
      });
      const pedalX = midX + cell * 2 + gap * 2;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y, w: pedalW, h });
      this.gas.setRect({ x: pedalX + pedalW + gap, y, w: pedalW, h });
    } else {
      const s = layout.steer;
      this.wheel.setRect({ x: s.x + gap, y: s.y + gap, w: s.w - gap * 2, h: s.h - gap * 2 });
      const h = c.h - gap * 2;
      const cell = Math.min((h - gap) / 2, c.w * 0.16);
      this.pushes.forEach((b, i) => {
        b.setVisible(true).setRect({ x: c.x + gap + (i % 2) * (cell + gap), y: c.y + gap + Math.floor(i / 2) * (cell + gap), w: cell, h: cell });
      });
      const pedalX = c.x + gap * 3 + cell * 2;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y: c.y + gap, w: pedalW, h });
      this.gas.setRect({ x: pedalX + pedalW + gap, y: c.y + gap, w: pedalW, h });
    }
  }

  showKeyboardHint(layout) {
    const u = layout.unit;
    const c = layout.controls;
    if (!this.hintText) {
      this.hintText = this.scene.add.text(0, 0, '', { fontFamily: 'Rubik', fontStyle: '500', color: ui.muted }).setDepth(70);
    }
    this.hintText.setFontSize(Math.round(u * 0.62)).setPosition(c.x + u * 0.5, c.y + u * 0.45)
      .setText('↑ acelerar  ↓ frenar (parado: atrás)  ← → doblar\nespacio bocina · M mate · T auto · R radio · 1-5 sección');
  }

  update(state, dt = 1 / 60) {
    const pointers = this.scene.input.manager.pointers.filter((p) => p.isDown);
    const held = (b) => b.visible && pointers.some((p) => b.contains(p.x, p.y));
    if (this.touch) {
      const was = { gas: inputState.touchGas, brake: inputState.touchBrake };
      const was0 = inputState.touchSteer || 0;
      inputState.touchSteer = this.wheel.update(pointers, dt);
      if (Math.abs(inputState.touchSteer) >= 0.98 && Math.abs(was0) < 0.98) haptics.pulse(4);
      inputState.touchBrake = held(this.brake);
      inputState.touchGas = held(this.gas);
      if (inputState.touchBrake && !was.brake) haptics.pulse(8);
      if (inputState.touchGas && !was.gas) haptics.pulse(5);
      this.pedals.forEach((b) => b.setPressed(held(b)));
    }
    this.mate.setFill(Math.max(0, state.mateCooldown / 40));
    this.auto.setLit(!!state.autoDrive);
    this.radio.setLit(!!radio.station);
    // parado, el freno es también la marcha atrás: el ícono cambia
    const brakeIcon = state.reversing ? 'reverse' : 'brake';
    if (this.brakeIcon !== brakeIcon) {
      this.brakeIcon = brakeIcon;
      this.brake.setIcon(brakeIcon);
    }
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
