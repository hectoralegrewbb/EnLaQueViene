import { makeTexture, shade, palette } from './pixelCanvas.js';

// Personas vistas desde arriba (vereda y paradas), 8x9 px.
export function makeWalkerTextures(scene) {
  const keys = [];
  palette.shirts.forEach((shirt, i) => {
    const hair = palette.hair[i % palette.hair.length];
    const key = `walker${i}`;
    makeTexture(scene, key, 8, 9, (p) => drawWalker(p, shirt, hair, palette.skin[i % palette.skin.length]));
    keys.push(key);
  });
  makeTexture(scene, 'walkerInspector', 8, 9, (p) => {
    drawWalker(p, 0x1e2a44, 0x1e2a44, palette.skin[1]);
    p.rect(palette.yellow, 3, 1, 2, 1);
  });
  makeTexture(scene, 'walkerDrunk', 8, 9, (p) => drawWalker(p, 0x8a6a3a, palette.hair[1], 0xf0a890));
  makeTexture(scene, 'walkerHood', 8, 9, (p) => {
    drawWalker(p, 0x3a3a46, 0x3a3a46, palette.skin[2]);
    p.rect(0x2c2c38, 2, 1, 4, 2);
  });
  return keys;
}

function drawWalker(p, shirt, hair, skin) {
  p.pill(palette.ink, 0, 3, 8, 6);
  p.pill(shirt, 1, 4, 6, 4);
  p.rect(shade(shirt, -35), 1, 7, 6, 1);
  p.disc(palette.ink, 4, 3, 3);
  p.disc(skin, 4, 3, 2);
  p.rect(hair, 2, 1, 4, 3);
  p.rect(shade(hair, 30), 3, 1, 2, 1);
}

// Las caras y el armador de pasajeros viven en passengerMaker.js.
export { faceKey, createLook, walkerKey } from './passengerMaker.js';
