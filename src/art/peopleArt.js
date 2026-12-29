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

// Caras de frente para el panel del interior (16x16), con estado de ánimo.
const faceCache = new Set();

export function faceKey(scene, look, mood) {
  const key = `face_${look.id}_${mood}`;
  if (faceCache.has(key) && scene.textures.exists(key)) return key;
  makeTexture(scene, key, 16, 16, (p) => drawFace(p, look, mood));
  faceCache.add(key);
  return key;
}

export function createLook(rng, kind) {
  const look = {
    kind,
    skin: rng.pick(palette.skin),
    hair: rng.pick(palette.hair),
    shirt: rng.pick(palette.shirts),
    hairStyle: rng.int(0, 3)
  };
  if (kind === 'borracho') { look.shirt = 0x8a6a3a; look.hairStyle = 2; }
  if (kind === 'agresivo') { look.shirt = 0xd9482b; look.hairStyle = 0; }
  if (kind === 'colado') { look.shirt = 0x3a3a46; look.hair = 0x3a3a46; }
  if (kind === 'inspector') { look.shirt = 0x1e2a44; }
  if (kind === 'distraido') { look.hair = 0xc9c2b8; }
  look.id = [kind, look.skin, look.hair, look.shirt, look.hairStyle].map(String).join('-');
  return look;
}

function drawFace(p, look, mood) {
  const { skin, hair, shirt, kind } = look;
  // hombros
  p.rect(palette.ink, 1, 12, 14, 4);
  p.rect(shirt, 2, 13, 12, 3);
  p.rect(shade(shirt, 30), 2, 13, 12, 1);
  // cabeza
  p.pill(palette.ink, 3, 1, 10, 13);
  p.pill(skin, 4, 2, 8, 11);
  p.rect(shade(skin, -25), 4, 12, 8, 1);
  // pelo
  if (kind === 'colado') {
    p.rect(hair, 3, 1, 10, 4);
    p.rect(hair, 3, 1, 2, 11);
    p.rect(hair, 11, 1, 2, 11);
    p.rect(shade(hair, 25), 5, 2, 6, 1);
  } else if (kind === 'inspector') {
    p.rect(0x1e2a44, 3, 1, 10, 3);
    p.rect(palette.ink, 2, 4, 12, 1);
    p.rect(palette.yellow, 7, 2, 2, 1);
  } else if (look.hairStyle === 0) {
    p.rect(hair, 4, 2, 8, 2);
  } else if (look.hairStyle === 1) {
    p.rect(hair, 3, 1, 10, 3);
    p.rect(hair, 3, 4, 1, 6);
    p.rect(hair, 12, 4, 1, 6);
  } else if (look.hairStyle === 2) {
    p.rect(hair, 4, 1, 8, 2);
    p.rect(hair, 3, 2, 2, 3);
    p.dot(hair, 11, 2);
  } else {
    p.rect(hair, 3, 1, 10, 3);
    p.rect(hair, 3, 4, 2, 9);
    p.rect(hair, 11, 4, 2, 9);
  }
  if (kind === 'distraido') {
    // auriculares
    p.rect(palette.ink, 3, 6, 1, 3);
    p.rect(palette.ink, 12, 6, 1, 3);
    p.rect(palette.red, 2, 6, 1, 3);
    p.rect(palette.red, 13, 6, 1, 3);
  }
  drawExpression(p, look, mood);
}

function drawExpression(p, look, mood) {
  const eye = palette.ink;
  const asleep = mood === 'asleep';
  const angry = mood === 'angry' || look.kind === 'agresivo';
  const drunk = look.kind === 'borracho';
  if (asleep) {
    p.rect(eye, 5, 7, 2, 1);
    p.rect(eye, 9, 7, 2, 1);
  } else if (drunk) {
    p.rect(eye, 5, 7, 2, 1);
    p.rect(eye, 9, 8, 2, 1);
    p.rect(0xe0605a, 5, 9, 1, 1);
    p.rect(0xe0605a, 10, 9, 1, 1);
    p.rect(0xe0605a, 7, 8, 2, 2);
  } else {
    p.rect(eye, 5, 6, 2, 2);
    p.rect(eye, 9, 6, 2, 2);
    p.dot(0xffffff, 5, 6);
    p.dot(0xffffff, 9, 6);
  }
  if (angry && !asleep) {
    p.rect(eye, 5, 5, 2, 1);
    p.rect(eye, 9, 5, 2, 1);
    p.dot(eye, 7, 6);
    p.dot(eye, 8, 6);
  }
  // boca
  if (mood === 'happy') {
    p.rect(eye, 6, 10, 4, 1);
    p.dot(eye, 5, 9);
    p.dot(eye, 10, 9);
  } else if (angry || mood === 'annoyed') {
    p.rect(eye, 6, 10, 4, 1);
    p.dot(eye, 5, 11);
    p.dot(eye, 10, 11);
  } else if (drunk) {
    p.rect(eye, 6, 11, 3, 1);
    p.dot(eye, 9, 10);
  } else if (asleep) {
    p.rect(eye, 7, 10, 2, 1);
  } else {
    p.rect(eye, 6, 10, 4, 1);
  }
}
