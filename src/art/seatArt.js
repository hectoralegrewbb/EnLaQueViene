import { makeTexture, shade, mix } from './pixelCanvas.js';

// Asientos del interior, 20x20 (la cara de 16x16 se sienta adelante): respaldo curvo con la manija cromada arriba y tela con
// dibujo de colectivo. Cada partida elige una tela y cada asiento trae su historia
// (un parche, cinta, un chicle, un tajo con la goma a la vista).

const fabrics = [
  { base: 0x4a6fc0, pattern: 0xf6c453, kind: 'zigzag' },
  { base: 0xc0505a, pattern: 0x8a2f3a, kind: 'diamond' },
  { base: 0x3a9a7a, pattern: 0xf3efe4, kind: 'dots' },
  { base: 0x8a63c0, pattern: 0x7fd0de, kind: 'stripes' },
  { base: 0xd08a4a, pattern: 0xfbe0a8, kind: 'zigzag' }
];
const wears = ['none', 'none', 'none', 'patch', 'tape', 'gum', 'rip', 'sticker'];

export function makeSeatTextures(scene, rng) {
  const fabric = rng.pick(fabrics);
  const keys = wears.map((wear, i) => {
    const key = `seat_${i}`;
    makeTexture(scene, key, 20, 20, (p) => drawSeat(p, fabric, wear, rng));
    return key;
  });
  makeTexture(scene, 'standSpot', 20, 20, (p) => drawStandSpot(p));
  return keys;
}

// Asiento flat: respaldo redondeado con brillo arriba, tela con dibujo y almohadón más oscuro.
function drawSeat(p, fabric, wear, rng) {
  const { base } = fabric;
  p.shadow(10.5, 18.5, 9, 2, 0.25);
  // manija cromada
  p.round(0xc9cfdc, 6, 0, 8, 2.4, 1.2);
  p.round(0xe9edf5, 7, 0.4, 6, 0.8, 0.4);
  // respaldo
  p.round(shade(base, -22), 2.5, 1.6, 15, 15.6, [6, 6, 2, 2]);
  p.round(base, 2.5, 1.6, 15, 14.6, [6, 6, 2, 2]);
  drawPattern(p, fabric);
  p.round(mix(base, 0xffffff, 0.22), 5, 2.6, 10, 1.2, 0.6);
  // almohadón
  p.round(shade(base, -30), 0.8, 15.6, 18.4, 4, 2);
  p.round(shade(base, -12), 0.8, 15.6, 18.4, 2.4, [2, 2, 1, 1]);
  drawWear(p, wear, base, rng);
}

function drawPattern(p, { pattern, kind }) {
  p.alpha(0.7, () => {
    if (kind === 'zigzag') {
      [5.5, 10.5].forEach((y) => {
        const pts = [];
        for (let x = 4; x <= 16; x += 2) pts.push(x, y + ((x / 2) % 2 ? 1 : 0));
        for (let i = 0; i + 3 < pts.length; i += 2) p.line(pattern, pts[i], pts[i + 1], pts[i + 2], pts[i + 3], 0.7);
      });
    } else if (kind === 'diamond') {
      [[10, 5.5], [5.6, 10], [14.4, 10], [10, 13]].forEach(([x, y]) => p.poly(pattern, [x, y - 1.4, x + 1.4, y, x, y + 1.4, x - 1.4, y]));
    } else if (kind === 'dots') {
      for (let y = 4.5; y <= 14; y += 3) for (let x = 4.5 + ((y / 3) % 2 ? 1.5 : 0); x <= 16; x += 3) p.circle(pattern, x, y, 0.6);
    } else {
      for (let x = 5.5; x <= 15; x += 3) p.round(pattern, x, 3.2, 1, 12, 0.5);
    }
  });
}

function drawWear(p, wear, base, rng) {
  if (wear === 'patch') {
    const x = rng.int(4, 12);
    p.round(shade(base, 30), x, 6, 4, 3, 0.8);
  } else if (wear === 'tape') {
    p.alpha(0.85, () => p.round(0xd8d2c4, 2.5, rng.int(4, 7), 15, 1.8, 0.3));
  } else if (wear === 'gum') {
    p.circle(0xf07ab0, rng.int(4, 16), 17.2, 0.8);
  } else if (wear === 'rip') {
    const x = rng.int(4, 12);
    p.ellipse(0xf0d888, x + 1.5, 5, 1.6, 0.6);
  } else if (wear === 'sticker') {
    const x = rng.int(4, 13);
    p.round(0xfbf8f1, x, 3.5, 3, 2.2, 0.6);
    p.circle(0xe8604a, x + 1.5, 4.6, 0.6);
  }
}

// Lugar para ir parado: caño con agarradera.
function drawStandSpot(p) {
  p.round(0xb6bfcc, 9.5, 0, 2, 20, 1);
  p.round(0xe9edf5, 10, 0, 0.6, 20, 0.3);
  p.round(0xf08a3c, 4.5, 1.5, 4, 7, 2);
  p.round(0x2f3242, 5.7, 3.4, 1.6, 3.2, 0.8);
}
