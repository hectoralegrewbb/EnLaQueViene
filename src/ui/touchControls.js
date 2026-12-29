import { TouchButton, ui } from './widgets.js';
import { inputState } from '../core/inputState.js';
import { gameBus } from '../core/gameBus.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';

// Pedales, volante, bocina y mate en pantalla. Cada cuadro se leen todos los dedos apoyados,
// así un dedo perdido nunca deja un botón trabado.
export class TouchControls {
  constructor(scene, touch) {
    this.scene = scene;
    this.touch = touch;
    this.left = new TouchButton(scene, { label: '◀', color: 0x34304a, depth: 70 });
    this.right = new TouchButton(scene, { label: '▶', color: 0x34304a, depth: 70 });
    this.brake = new TouchButton(scene, { label: 'FRENO', color: 0x8f3d3d, depth: 70 });
    this.gas = new TouchButton(scene, { label: 'ACELERAR', color: 0x2f7f4f, depth: 70 });
    this.honk = new TouchButton(scene, { label: 'BOCINA', color: 0x3d5a8f, depth: 70 });
    this.mate = new TouchButton(scene, { label: 'MATE', sub: 'parado', color: 0x6a5a2f, depth: 70 });
    this.holdButtons = [this.left, this.right, this.brake, this.gas];
    this.tapButtons = [
      { button: this.honk, action: () => gameBus.emit('action:honk') },
      { button: this.mate, action: () => gameBus.emit('action:mate') }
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
      const bw = Math.min(u * 5.5, c.w * 0.2);
      this.honk.setVisible(true).setRect({ x: c.x + c.w - bw * 2 - gap * 2, y: c.y + gap, w: bw, h: c.h - gap * 2 }, fs);
      this.mate.setVisible(true).setRect({ x: c.x + c.w - bw - gap, y: c.y + gap, w: bw, h: c.h - gap * 2 }, fs);
      this.honk.setLabel('BOCINA', 'espacio');
      this.mate.setLabel('MATE', 'tecla M');
      this.showKeyboardHint(layout);
      return;
    }
    this.holdButtons.forEach((b) => b.setVisible(true));
    if (layout.portrait) {
      const h = c.h - gap * 2;
      const y = c.y + gap;
      const steerW = c.w * 0.21;
      this.left.setRect({ x: c.x + gap, y, w: steerW, h }, Math.round(u * 1.8));
      this.right.setRect({ x: c.x + gap * 2 + steerW, y, w: steerW, h }, Math.round(u * 1.8));
      const midX = c.x + gap * 3 + steerW * 2;
      const midW = c.w * 0.16;
      this.honk.setVisible(true).setRect({ x: midX, y, w: midW, h: h / 2 - gap / 2 }, Math.round(u * 0.7));
      this.mate.setVisible(true).setRect({ x: midX, y: y + h / 2 + gap / 2, w: midW, h: h / 2 - gap / 2 }, Math.round(u * 0.7));
      const pedalX = midX + midW + gap;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y, w: pedalW, h }, fs);
      this.gas.setRect({ x: pedalX + pedalW + gap, y, w: pedalW, h }, fs);
    } else {
      const s = layout.steer;
      const sw = (s.w - gap * 3) / 2;
      const sh = s.h - gap * 2;
      this.left.setRect({ x: s.x + gap, y: s.y + gap, w: sw, h: sh }, Math.round(u * 1.8));
      this.right.setRect({ x: s.x + gap * 2 + sw, y: s.y + gap, w: sw, h: sh }, Math.round(u * 1.8));
      const h = c.h - gap * 2;
      const smallW = c.w * 0.22;
      this.honk.setVisible(true).setRect({ x: c.x + gap, y: c.y + gap, w: smallW, h: h / 2 - gap / 2 }, Math.round(u * 0.7));
      this.mate.setVisible(true).setRect({ x: c.x + gap, y: c.y + gap + h / 2 + gap / 2, w: smallW, h: h / 2 - gap / 2 }, Math.round(u * 0.7));
      const pedalX = c.x + gap * 2 + smallW;
      const pedalW = (c.x + c.w - gap - pedalX - gap) / 2;
      this.brake.setRect({ x: pedalX, y: c.y + gap, w: pedalW, h }, fs);
      this.gas.setRect({ x: pedalX + pedalW + gap, y: c.y + gap, w: pedalW, h }, fs);
    }
    this.honk.setLabel('BOCINA', '');
    this.mate.setLabel('MATE', '');
  }

  showKeyboardHint(layout) {
    const u = layout.unit;
    const c = layout.controls;
    if (!this.hintText) {
      this.hintText = this.scene.add.text(0, 0, '', { fontFamily: 'Tiny5', color: ui.muted }).setDepth(70);
    }
    this.hintText.setFontSize(Math.round(u * 0.62)).setPosition(c.x + u * 0.5, c.y + u * 0.45)
      .setText('↑ acelerar  ↓ frenar  ← → doblar\n1-4 marcar sección · tocá caras para hablar');
  }

  update(state) {
    const pointers = this.scene.input.manager.pointers.filter((p) => p.isDown);
    const held = (b) => b.visible !== false && pointers.some((p) => b.contains(p.x, p.y));
    if (this.touch) {
      const was = { gas: inputState.touchGas, brake: inputState.touchBrake };
      inputState.touchLeft = held(this.left);
      inputState.touchRight = held(this.right);
      inputState.touchBrake = held(this.brake);
      inputState.touchGas = held(this.gas);
      if (inputState.touchBrake && !was.brake) haptics.pulse(8);
      if (inputState.touchGas && !was.gas) haptics.pulse(5);
      this.holdButtons.forEach((b) => b.setPressed(held(b)));
    }
    const cooldown = state.mateCooldown / 40;
    this.mate.setFill(Math.max(0, cooldown));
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
