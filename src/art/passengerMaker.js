import { makeTexture, shade, palette } from './pixelCanvas.js';

// Armador de pasajeros: cada uno sale de combinar cabeza, pelo, ropa y detalles al azar,
// con la semilla de la partida. Caras minimalistas (ojos de un píxel, cejas y boca)
// que cambian con el ánimo. El mismo "look" arma la cara del panel y la figura de la vereda.

const skins = [0xf4d3b5, 0xe8b48c, 0xcf9466, 0xa8714a, 0x7d4f33, 0x5c3a26];
const naturalHair = [0x2a1d17, 0x4a2f1e, 0x6e4a2a, 0x9a6a38, 0xd9b26a, 0x1b1b22, 0xa8452c];
const grayHair = [0xbab4ab, 0xdedad2, 0x8c8780];
const dyedHair = [0xe86aa6, 0x3fb8b0, 0x8a5ad6, 0xf0d070, 0x3f7fe0];
const shirts = [0x2f6fd6, 0xd9482b, 0x1f8a5b, 0xf2c14e, 0x7a3fb0, 0xe08a1e, 0x3a3a46, 0xe8e4d8, 0x4fa3b8, 0xc94f7c, 0x6b8f3a, 0x8a5a3c];
const frames = [palette.ink, 0x9c3a2a, 0x6e4a2a, 0x2f4f9f];

const headShapes = ['round', 'wide', 'long', 'square'];
const hairStyles = ['bald', 'buzz', 'side', 'bangs', 'long', 'afro', 'bun', 'mohawk', 'curly', 'mullet', 'ponytail'];
const tops = ['tee', 'collar', 'hoodie', 'stripes', 'jacket'];

export function createLook(rng, kind) {
  const old = rng.chance(0.2);
  const look = {
    kind,
    skin: rng.pick(skins),
    head: rng.pick(headShapes),
    hairStyle: old ? rng.pick(['bald', 'buzz', 'side', 'bun', 'curly']) : rng.pick(hairStyles),
    hair: old ? rng.pick(grayHair) : rng.chance(0.1) ? rng.pick(dyedHair) : rng.pick(naturalHair),
    shirt: rng.pick(shirts),
    shirt2: rng.pick(shirts),
    top: rng.pick(tops),
    hat: rng.chance(0.14) ? rng.pick(['cap', 'beanie']) : null,
    glasses: rng.chance(old ? 0.55 : 0.16) ? rng.pick(frames) : null,
    shades: false,
    facial: rng.chance(0.22) ? rng.pick(['mustache', 'beard', 'stubble']) : null,
    freckles: rng.chance(0.15),
    blush: rng.chance(0.2),
    earring: rng.chance(0.15),
    wrinkles: old
  };
  if (!look.glasses && rng.chance(0.07)) look.shades = true;
  applyKind(look, rng);
  look.id = [
    kind, look.skin, look.head, look.hairStyle, look.hair, look.shirt, look.shirt2, look.top, look.hat,
    look.glasses, look.shades, look.facial, look.freckles, look.blush, look.earring, look.wrinkles
  ].map(String).join('-');
  return look;
}

// Cada tipo de pasajero conserva una señal que lo delata, sobre una base al azar.
function applyKind(look, rng) {
  if (look.kind === 'inspector') {
    look.hat = 'inspector';
    look.shirt = 0x1e2a44;
    look.top = 'collar';
    look.shades = false;
  }
  if (look.kind === 'colado') {
    look.top = 'hoodUp';
    look.shirt = rng.pick([0x3a3a46, 0x2a2a33, 0x4a3f5a]);
    look.hat = null;
  }
  if (look.kind === 'borracho') {
    look.blush = true;
    look.shades = false;
    look.shirt = rng.pick([0x8a6a3a, 0x6b8f3a, 0x9c3a2a]);
  }
  if (look.kind === 'agresivo') look.facial = look.facial || 'stubble';
  if (look.kind === 'distraido') {
    look.phones = rng.pick([0xd9482b, 0xe8e4d8, 0x2f6fd6, 0xf2c14e]);
    if (look.hat === 'cap') look.hat = null;
  }
}

// ---------- cara de frente, 16x16 ----------

const faceCache = new Set();

export function faceKey(scene, look, mood) {
  const key = `face_${look.id}_${mood}`;
  if (faceCache.has(key) && scene.textures.exists(key)) return key;
  makeTexture(scene, key, 16, 16, (p) => drawFace(p, look, mood));
  faceCache.add(key);
  return key;
}

function headBox(shape) {
  if (shape === 'wide') return { x0: 3, x1: 12, top: 4, bottom: 12 };
  if (shape === 'long') return { x0: 5, x1: 10, top: 2, bottom: 12 };
  if (shape === 'square') return { x0: 4, x1: 11, top: 3, bottom: 12 };
  return { x0: 4, x1: 11, top: 3, bottom: 12 };
}

function drawFace(p, look, mood) {
  const ink = palette.ink;
  const h = headBox(look.head);
  const w = h.x1 - h.x0 + 1;
  drawHairBack(p, look, h, w);
  drawBody(p, look);
  // cabeza
  if (look.head === 'square') {
    p.rect(ink, h.x0 - 1, h.top - 1, w + 2, h.bottom - h.top + 2);
    p.rect(look.skin, h.x0, h.top, w, h.bottom - h.top);
  } else {
    p.pill(ink, h.x0 - 1, h.top - 1, w + 2, h.bottom - h.top + 2);
    p.pill(look.skin, h.x0, h.top, w, h.bottom - h.top);
  }
  p.rect(shade(look.skin, -22), h.x0 + 1, h.bottom - 1, w - 2, 1);
  drawHairFront(p, look, h, w);
  const eyeY = h.top + 3;
  const mouthY = Math.min(h.bottom - 2, eyeY + 4);
  drawCheeks(p, look, h, eyeY, mouthY);
  drawFacialHair(p, look, h, w, mouthY);
  drawExpression(p, look, mood, eyeY, mouthY);
  drawEyewear(p, look, eyeY, mood);
  drawHat(p, look, h, w);
  if (look.phones) {
    p.rect(ink, h.x0 - 2, eyeY, 2, 4);
    p.rect(look.phones, h.x0 - 2, eyeY + 1, 1, 2);
    p.rect(ink, h.x1 + 1, eyeY, 2, 4);
    p.rect(look.phones, h.x1 + 2, eyeY + 1, 1, 2);
    p.rect(ink, h.x0 - 1, h.top - 2, w + 2, 1);
  }
  if (look.earring && !look.phones) p.dot(palette.yellow, h.x0 - 1, eyeY + 3);
}

function drawBody(p, look) {
  const ink = palette.ink;
  const s = look.shirt;
  p.pill(ink, 1, 12, 14, 5);
  p.pill(s, 2, 13, 12, 4);
  p.rect(shade(s, 28), 3, 13, 10, 1);
  if (look.top === 'tee') p.rect(shade(look.skin, -15), 6, 13, 4, 1);
  if (look.top === 'collar') {
    p.dot(0xf4f1e8, 6, 13);
    p.dot(0xf4f1e8, 9, 13);
    p.rect(shade(s, -35), 7, 13, 2, 3);
  }
  if (look.top === 'stripes') {
    for (let x = 3; x <= 12; x += 3) p.rect(look.shirt2, x, 13, 1, 3);
  }
  if (look.top === 'jacket') {
    p.rect(look.shirt2, 2, 13, 4, 3);
    p.rect(look.shirt2, 10, 13, 4, 3);
    p.rect(ink, 6, 14, 1, 2);
    p.rect(ink, 9, 14, 1, 2);
  }
  if (look.top === 'hoodie') p.rect(shade(s, -25), 4, 12, 8, 1);
}

function drawHairBack(p, look, h, w) {
  const ink = palette.ink;
  const c = look.hair;
  const cx = h.x0 + w / 2 - 0.5;
  if (look.top === 'hoodUp') {
    p.pill(ink, h.x0 - 3, h.top - 3, w + 6, 14);
    p.pill(look.shirt, h.x0 - 2, h.top - 2, w + 4, 13);
    return;
  }
  if (look.hairStyle === 'afro') {
    p.disc(ink, Math.round(cx), h.top + 3, 7);
    p.disc(c, Math.round(cx), h.top + 3, 6);
    p.dot(shade(c, 30), Math.round(cx) - 3, h.top - 1);
  }
  if (look.hairStyle === 'bun') {
    p.disc(ink, Math.round(cx), h.top - 2, 3);
    p.disc(c, Math.round(cx), h.top - 2, 2);
  }
  if (look.hairStyle === 'long') {
    p.rect(ink, h.x0 - 2, h.top, w + 4, 11);
    p.rect(c, h.x0 - 1, h.top, w + 2, 10);
  }
  if (look.hairStyle === 'ponytail') {
    p.rect(ink, h.x1 + 1, h.top + 2, 3, 7);
    p.rect(c, h.x1 + 1, h.top + 3, 2, 5);
  }
}

function drawHairFront(p, look, h, w) {
  const ink = palette.ink;
  const c = look.hair;
  const light = shade(c, 30);
  const style = look.top === 'hoodUp' ? 'hood' : look.hairStyle;
  switch (style) {
    case 'hood':
      p.rect(look.shirt, h.x0, h.top, w, 2);
      p.rect(shade(look.shirt, -30), h.x0, h.top + 2, w, 1);
      break;
    case 'bald':
      p.dot(shade(look.skin, 30), h.x0 + 2, h.top + 1);
      break;
    case 'buzz':
      p.rect(c, h.x0, h.top, w, 1);
      break;
    case 'side':
      p.rect(c, h.x0 - 1, h.top - 1, w + 2, 2);
      p.rect(c, h.x0, h.top + 1, Math.ceil(w / 2), 1);
      p.dot(light, h.x0 + 1, h.top - 1);
      break;
    case 'bangs':
    case 'long':
    case 'ponytail':
      p.rect(c, h.x0 - 1, h.top - 1, w + 2, 3);
      p.dot(look.skin, h.x0 + 2, h.top + 1);
      p.dot(look.skin, h.x1 - 2, h.top + 1);
      p.rect(light, h.x0 + 1, h.top - 1, 2, 1);
      if (style !== 'bangs') {
        p.rect(c, h.x0, h.top + 2, 1, 5);
        p.rect(c, h.x1, h.top + 2, 1, 5);
      }
      break;
    case 'afro':
      p.rect(c, h.x0, h.top, w, 2);
      break;
    case 'bun':
      p.rect(c, h.x0 - 1, h.top - 1, w + 2, 2);
      p.rect(light, h.x0 + 1, h.top - 1, 2, 1);
      break;
    case 'mohawk':
      p.rect(ink, h.x0 + w / 2 - 2, h.top - 4, 4, 5);
      p.rect(c, h.x0 + w / 2 - 1, h.top - 3, 2, 4);
      p.rect(shade(look.skin, -12), h.x0, h.top, w, 1);
      break;
    case 'curly':
      p.rect(c, h.x0 - 1, h.top - 1, w + 2, 2);
      for (let x = h.x0 - 1; x <= h.x1 + 1; x += 2) p.dot(c, x, h.top - 2);
      for (let x = h.x0; x <= h.x1; x += 2) p.dot(ink, x, h.top - 3);
      p.dot(c, h.x0 - 1, h.top + 1);
      p.dot(c, h.x1 + 1, h.top + 1);
      break;
    case 'mullet':
      p.rect(c, h.x0 - 1, h.top - 1, w + 2, 2);
      p.rect(c, h.x0 - 1, h.top + 1, 1, 8);
      p.rect(c, h.x1 + 1, h.top + 1, 1, 8);
      break;
    default:
      break;
  }
}

function drawCheeks(p, look, h, eyeY, mouthY) {
  if (look.blush) {
    const red = look.kind === 'borracho' ? 0xe0605a : shade(look.skin, -18) | 0x401010;
    p.dot(red, h.x0, mouthY - 1);
    p.dot(red, h.x1, mouthY - 1);
  }
  if (look.freckles) {
    const f = shade(look.skin, -40);
    p.dot(f, h.x0 + 1, eyeY + 2);
    p.dot(f, h.x1 - 1, eyeY + 2);
    p.dot(f, h.x0 + 2, eyeY + 3);
  }
  if (look.wrinkles) {
    const f = shade(look.skin, -30);
    p.dot(f, h.x0, eyeY);
    p.dot(f, h.x1, eyeY);
  }
}

function drawFacialHair(p, look, h, w, mouthY) {
  const c = look.hair;
  if (look.facial === 'mustache') p.rect(c, 6, mouthY - 1, 4, 1);
  if (look.facial === 'beard') {
    p.rect(c, h.x0, mouthY - 1, 1, h.bottom - mouthY + 1);
    p.rect(c, h.x1, mouthY - 1, 1, h.bottom - mouthY + 1);
    p.rect(c, h.x0, h.bottom - 1, w, 1);
    p.rect(c, 6, mouthY + 1, 4, 1);
    p.rect(c, 6, mouthY - 1, 4, 1);
  }
  if (look.facial === 'stubble') {
    const s = shade(look.skin, -35);
    for (let x = h.x0 + 1; x < h.x1; x += 2) p.dot(s, x, h.bottom - 1);
  }
}

// Ojos de un píxel, cejas y boca: lo mínimo que sigue diciendo cómo está.
function drawExpression(p, look, mood, y, m) {
  const ink = palette.ink;
  const drunk = look.kind === 'borracho' && mood !== 'asleep';
  const angry = mood === 'angry' || (look.kind === 'agresivo' && mood === 'ok');
  if (mood === 'asleep' || mood === 'blink') {
    p.rect(ink, 5, y + 1, 2, 1);
    p.rect(ink, 9, y + 1, 2, 1);
  } else if (mood === 'happy') {
    p.dot(ink, 5, y + 1);
    p.dot(ink, 6, y);
    p.dot(ink, 9, y);
    p.dot(ink, 10, y + 1);
  } else if (drunk) {
    p.rect(ink, 5, y + 1, 2, 1);
    p.dot(ink, 9, y);
    p.dot(ink, 9, y + 1);
  } else if (mood === 'annoyed') {
    p.dot(ink, 6, y + 1);
    p.dot(ink, 9, y + 1);
    p.rect(ink, 5, y, 2, 1);
    p.rect(ink, 9, y, 2, 1);
  } else {
    p.rect(ink, 6, y, 1, 2);
    p.rect(ink, 9, y, 1, 2);
  }
  if (angry && mood !== 'asleep') {
    p.dot(ink, 5, y - 2);
    p.dot(ink, 6, y - 1);
    p.dot(ink, 10, y - 2);
    p.dot(ink, 9, y - 1);
  } else if (mood === 'ok' && !drunk) {
    p.rect(shade(look.hair, 0), 5, y - 2, 2, 1);
    p.rect(shade(look.hair, 0), 9, y - 2, 2, 1);
  }
  // boca
  if (mood === 'happy') {
    p.rect(ink, 6, m, 4, 2);
    p.rect(0xd8505a, 7, m + 1, 2, 1);
  } else if (angry) {
    p.rect(ink, 6, m, 4, 1);
    p.dot(ink, 5, m + 1);
    p.dot(ink, 10, m + 1);
  } else if (mood === 'annoyed') {
    p.rect(ink, 7, m, 3, 1);
    p.dot(ink, 6, m + 1);
  } else if (mood === 'asleep') {
    p.dot(ink, 8, m);
  } else if (drunk) {
    p.rect(ink, 6, m, 2, 1);
    p.rect(ink, 8, m + 1, 2, 1);
  } else {
    p.rect(ink, 7, m, 2, 1);
  }
}

function drawEyewear(p, look, y, mood) {
  if (look.shades) {
    p.rect(palette.ink, 5, y, 6, 2);
    p.dot(0x6f8abf, 5, y);
    p.dot(0x6f8abf, 9, y);
    return;
  }
  if (!look.glasses) return;
  const c = look.glasses;
  p.frame(c, 5, y - 1, 3, 4);
  p.frame(c, 8, y - 1, 3, 4);
}

function drawHat(p, look, h, w) {
  const ink = palette.ink;
  if (look.hat === 'cap') {
    p.rect(ink, h.x0 - 1, h.top - 3, w + 2, 4);
    p.rect(look.shirt2, h.x0, h.top - 2, w, 3);
    p.rect(ink, h.x0 - 2, h.top + 1, w + 4, 1);
    p.rect(shade(look.shirt2, 30), h.x0 + 1, h.top - 2, 2, 1);
  }
  if (look.hat === 'beanie') {
    p.pill(ink, h.x0 - 1, h.top - 4, w + 2, 6);
    p.rect(look.shirt2, h.x0, h.top - 3, w, 4);
    p.rect(shade(look.shirt2, -30), h.x0, h.top, w, 1);
    p.dot(0xf4f1e8, h.x0 + w / 2, h.top - 4);
  }
  if (look.hat === 'inspector') {
    p.rect(ink, h.x0 - 1, h.top - 3, w + 2, 4);
    p.rect(0x1e2a44, h.x0, h.top - 2, w, 3);
    p.rect(ink, h.x0 - 2, h.top + 1, w + 4, 1);
    p.rect(palette.yellow, h.x0 + w / 2 - 1, h.top - 2, 2, 1);
  }
}

// ---------- figura vista desde arriba (vereda), 8x9 ----------

const walkerCache = new Set();

export function walkerKey(scene, look) {
  const key = `walk_${look.id}`;
  if (walkerCache.has(key) && scene.textures.exists(key)) return key;
  makeTexture(scene, key, 8, 9, (p) => drawWalker(p, look));
  walkerCache.add(key);
  return key;
}

function drawWalker(p, look) {
  const ink = palette.ink;
  p.pill(ink, 0, 3, 8, 6);
  p.pill(look.shirt, 1, 4, 6, 4);
  p.rect(shade(look.shirt, -35), 1, 7, 6, 1);
  if (look.top === 'stripes') p.rect(look.shirt2, 2, 5, 4, 1);
  const big = look.hairStyle === 'afro' && look.top !== 'hoodUp';
  p.disc(ink, 4, 3, big ? 4 : 3);
  p.disc(look.skin, 4, 3, 2);
  const crown = look.top === 'hoodUp' ? look.shirt : look.hat && look.hat !== 'beanie' ? (look.hat === 'inspector' ? 0x1e2a44 : look.shirt2)
    : look.hat === 'beanie' ? look.shirt2 : look.hairStyle === 'bald' ? null : look.hair;
  if (big) p.disc(look.hair, 4, 3, 3);
  if (crown !== null) {
    p.rect(crown, 2, 1, 4, 3);
    p.rect(shade(crown, 30), 3, 1, 2, 1);
  }
  if (look.hat === 'inspector') p.dot(palette.yellow, 4, 1);
}
