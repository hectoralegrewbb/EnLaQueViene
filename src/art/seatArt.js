import { makeTexture, shade, palette } from './pixelCanvas.js';

// Asientos del interior, 20x20 (la cara de 16x16 se sienta adelante): respaldo curvo con la manija cromada arriba y tela con
// dibujo de colectivo. Cada partida elige una tela y cada asiento trae su historia
// (un parche, cinta, un chicle, un tajo con la goma a la vista).

const fabrics = [
  { base: 0x2f4f9f, pattern: 0xf2c14e, kind: 'zigzag' },
  { base: 0x8f2f3a, pattern: 0x1e1b2e, kind: 'diamond' },
  { base: 0x2f6f5a, pattern: 0xe8e4d8, kind: 'dots' },
  { base: 0x6a3f8f, pattern: 0x4fa3b8, kind: 'stripes' },
  { base: 0x7a5a2f, pattern: 0xe08a1e, kind: 'zigzag' }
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

function drawSeat(p, fabric, wear, rng) {
  const ink = palette.ink;
  const { base } = fabric;
  // respaldo curvo: esquinas de arriba redondeadas en tres escalones
  p.rect(ink, 5, 1, 10, 16);
  p.rect(ink, 3, 2, 14, 15);
  p.rect(ink, 2, 4, 16, 13);
  p.rect(base, 6, 2, 8, 14);
  p.rect(base, 4, 3, 12, 13);
  p.rect(base, 3, 5, 14, 11);
  drawPattern(p, fabric);
  p.rect(shade(base, 34), 6, 2, 8, 1);
  p.rect(shade(base, 18), 4, 3, 2, 1);
  p.rect(shade(base, 18), 14, 3, 2, 1);
  p.rect(shade(base, -30), 3, 15, 14, 1);
  // manija cromada
  p.rect(ink, 6, 0, 8, 2);
  p.rect(0xc9ccd6, 7, 0, 6, 1);
  // almohadón, más oscuro y más ancho, con borde curvo
  p.rect(ink, 1, 16, 18, 4);
  p.rect(ink, 0, 17, 20, 2);
  p.rect(shade(base, -18), 2, 17, 16, 2);
  p.rect(shade(base, 10), 2, 17, 16, 1);
  drawWear(p, wear, base, rng);
}

function drawPattern(p, { pattern, kind }) {
  if (kind === 'zigzag') {
    for (let x = 4; x <= 15; x++) {
      p.dot(pattern, x, 5 + (x % 2));
      p.dot(pattern, x, 10 + (x % 2));
    }
  } else if (kind === 'diamond') {
    [[9, 4], [8, 5], [10, 5], [9, 6], [5, 9], [13, 9], [4, 10], [6, 10], [12, 10], [14, 10], [9, 12], [8, 13], [10, 13]].forEach(([x, y]) => p.dot(pattern, x, y));
  } else if (kind === 'dots') {
    for (let y = 4; y <= 14; y += 3) for (let x = 4 + (y % 2); x <= 15; x += 3) p.dot(pattern, x, y);
  } else {
    for (let x = 5; x <= 14; x += 3) p.rect(pattern, x, 3, 1, 12);
  }
}

function drawWear(p, wear, base, rng) {
  if (wear === 'patch') {
    const x = rng.int(4, 12);
    p.rect(0x5a5470, x, 6, 4, 3);
    p.dot(0xc9ccd6, x, 6);
    p.dot(0xc9ccd6, x + 3, 8);
  } else if (wear === 'tape') {
    p.rect(0xa9a39a, 3, rng.int(4, 7), 14, 2);
  } else if (wear === 'gum') {
    p.dot(0xe86aa6, rng.int(3, 16), 17);
  } else if (wear === 'rip') {
    const x = rng.int(4, 12);
    p.rect(palette.ink, x, 4, 3, 1);
    p.rect(0xe8d27a, x + 1, 4, 1, 1);
  } else if (wear === 'sticker') {
    const x = rng.int(4, 13);
    p.rect(0xf4f1e8, x, 3, 3, 2);
    p.dot(shade(base, -40), x + 1, 3);
  }
}

// Lugar para ir parado: caño con agarradera.
function drawStandSpot(p) {
  const ink = palette.ink;
  p.rect(ink, 9, 0, 3, 20);
  p.rect(0xc9ccd6, 10, 0, 1, 20);
  p.rect(ink, 4, 1, 5, 8);
  p.rect(0xe08a1e, 5, 2, 3, 6);
  p.rect(ink, 6, 4, 1, 3);
}
