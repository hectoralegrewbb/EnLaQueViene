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
    drawWalker(p, 0x26345a, 0x26345a, palette.skin[1]);
    p.circle(palette.yellow, 4, 2.4, 0.6);
  });
  makeTexture(scene, 'walkerDrunk', 8, 9, (p) => drawWalker(p, 0x8a6a3a, palette.hair[1], 0xf0a890));
  makeTexture(scene, 'walkerHood', 8, 9, (p) => {
    drawWalker(p, 0x4a4f5e, 0x4a4f5e, palette.skin[2]);
    p.ellipse(0x3a3f52, 4, 3.2, 2.4, 2);
  });
  return keys;
}

function drawWalker(p, shirt, hair, skin) {
  p.shadow(4.6, 5.6, 3.6, 3, 0.25);
  p.ellipse(shirt, 4, 5.8, 3.6, 2.4);
  p.circle(skin, 4, 3.6, 2.2);
  p.ellipse(hair, 4, 2.9, 2.3, 1.8);
}

// Las caras y el armador de pasajeros viven en passengerMaker.js.
export { faceKey, createLook, customLook, walkerKey } from './passengerMaker.js';
