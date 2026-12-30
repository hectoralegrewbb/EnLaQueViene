import { makeTexture, shade, mix } from '../art/pixelCanvas.js';

// Dados de peluche colgando del cartel del menú, como los del espejo de un colectivo.
// Se mecen muy suave, como con una brisa que entra por la ventanilla.
const red = 0xd23a44;
const pipsFront = { A: [[0.28, 0.28], [0.72, 0.72]], B: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]] };
const pipsSide = { A: [[0.5, 0.3], [0.5, 0.7]], B: [[0.5, 0.5]] };

function makeDie(scene, key, which) {
  const S = 40;
  makeTexture(scene, key, S, S, (p) => {
    const face = { x: 4, y: 7, s: 24 };
    // costado derecho, más oscuro, con un poco de perspectiva
    p.poly(shade(red, -46), [face.x + face.s, face.y, face.x + face.s + 9, face.y - 5, face.x + face.s + 9, face.y + face.s - 5, face.x + face.s, face.y + face.s]);
    // tapa de arriba
    p.poly(mix(red, 0xffffff, 0.12), [face.x, face.y, face.x + 9, face.y - 5, face.x + face.s + 9, face.y - 5, face.x + face.s, face.y]);
    // pelusa: bolitas alrededor de los bordes
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      p.circle(shade(red, -20), face.x + t * face.s, face.y + face.s + 0.4, 1.6);
      p.circle(red, face.x - 0.4, face.y + t * face.s, 1.5);
      p.circle(mix(red, 0xffffff, 0.12), face.x + t * face.s + 4.5 * (1 - t) * 0 , face.y - 0.3, 1.4);
    }
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      p.circle(shade(red, -46), face.x + face.s + 9 * t, face.y + face.s - 5 * t, 1.4);
      p.circle(shade(red, -46), face.x + face.s + 9.4, face.y - 5 + t * face.s, 1.3);
    }
    // mechones sueltos que rompen el borde
    let seed = which === 'A' ? 7 : 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 40; i++) {
      const side = i % 4;
      const t = rnd();
      const x = side === 0 ? face.x + t * face.s : side === 1 ? face.x + face.s + 0.6 : side === 2 ? face.x + t * face.s : face.x - 0.6;
      const y = side === 0 ? face.y - 0.6 : side === 1 ? face.y + t * face.s : side === 2 ? face.y + face.s + 0.6 : face.y + t * face.s;
      p.circle(shade(red, -8 - rnd() * 20), x, y, 1 + rnd() * 1.3);
    }
    p.round(red, face.x, face.y, face.s, face.s, 4);
    // textura de peluche: pelitos un poco más claros y más oscuros
    for (let i = 0; i < 60; i++) {
      const x = face.x + 1.5 + rnd() * (face.s - 3);
      const y = face.y + 1.5 + rnd() * (face.s - 3);
      p.alpha(0.35, () => p.line(rnd() < 0.5 ? shade(red, 22) : shade(red, -28), x, y, x + rnd() * 1.4 - 0.7, y + 1.2, 0.5));
    }
    // brillo de pelo
    p.alpha(0.18, () => p.round(0xffffff, face.x + 2, face.y + 2, face.s * 0.55, face.s * 0.3, 3));
    pipsFront[which].forEach(([u, v]) => {
      p.circle(0xe6e2ea, face.x + u * face.s, face.y + v * face.s, 2.6);
      p.circle(0xc9c4d0, face.x + u * face.s + 0.5, face.y + v * face.s + 0.6, 1.6);
    });
    pipsSide[which].forEach(([u, v]) => {
      p.ellipse(0xb9b4c2, face.x + face.s + 4.6, face.y - 2.5 + v * face.s, 1.6, 2.2);
    });
  });
}

export class FuzzyDice {
  constructor(scene, depth = 3.5) {
    this.scene = scene;
    makeDie(scene, 'fuzzyDieA', 'A');
    makeDie(scene, 'fuzzyDieB', 'B');
    this.t = 0;
    this.items = ['fuzzyDieA', 'fuzzyDieB'].map((key, i) => {
      const cord = scene.add.rectangle(0, 0, 1, 10, 0xd8d4dc).setOrigin(0.5, 0);
      const die = scene.add.image(0, 0, key).setOrigin(0.42, 0.12);
      const box = scene.add.container(0, 0, [cord, die]).setDepth(depth);
      return { box, cord, die, phase: i * 1.7, base: i === 0 ? 0.06 : -0.05 };
    });
  }

  // x, y: donde se atan (abajo del cartel); size: lado del dado en pantalla.
  layout(x, y, size, gap) {
    const scale = size / 26;
    const lengths = [gap * 0.14, gap * 0.44];
    this.items.forEach((it, i) => {
      it.box.setPosition(x + (i === 0 ? -size * 0.62 : size * 0.48), y);
      it.cord.setSize(Math.max(1, size / 26), lengths[i]);
      it.die.setScale(scale).setPosition(0, lengths[i] - size * 0.05);
    });
  }

  update(delta) {
    this.t += delta / 1000;
    const t = this.t;
    this.items.forEach((it) => {
      // brisa: dos ondas lentas que se mezclan, nunca un vaivén mecánico
      const sway = Math.sin(t * 0.9 + it.phase) * 0.05 + Math.sin(t * 0.37 + it.phase * 2) * 0.03;
      it.box.setRotation(it.base + sway);
      // giran apenas sobre el hilo
      it.die.setScale(it.die.scaleY * (1 - Math.abs(Math.sin(t * 0.5 + it.phase)) * 0.06), it.die.scaleY);
    });
  }
}
