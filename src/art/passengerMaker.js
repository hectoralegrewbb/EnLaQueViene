import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Armador de pasajeros: cada uno sale de combinar cabeza, pelo, ropa y detalles al azar,
// con la semilla de la partida. Caras minimalistas (ojos de un píxel, cejas y boca)
// que cambian con el ánimo. El mismo "look" arma la cara del panel y la figura de la vereda.

const skins = [0xf4d3b5, 0xe8b48c, 0xcf9466, 0xa8714a, 0x7d4f33, 0x5c3a26];
const naturalHair = [0x2a1d17, 0x4a2f1e, 0x6e4a2a, 0x9a6a38, 0xd9b26a, 0x1b1b22, 0xa8452c];
const grayHair = [0xbab4ab, 0xdedad2, 0x8c8780];
const dyedHair = [0xe86aa6, 0x3fb8b0, 0x8a5ad6, 0xf0d070, 0x3f7fe0];
const shirts = [0x2f6fd6, 0xd9482b, 0x1f8a5b, 0xf2c14e, 0x7a3fb0, 0xe08a1e, 0x3a3a46, 0xe8e4d8, 0x4fa3b8, 0xc94f7c, 0x6b8f3a, 0x8a5a3c];
const frames = [0x2a2d3e, 0xc0504a, 0x8a5a3c, 0x4a6ad8];

const headShapes = ['round', 'wide', 'long', 'square'];
const hairStyles = ['bald', 'buzz', 'side', 'bangs', 'long', 'afro', 'bun', 'mohawk', 'curly', 'mullet', 'ponytail'];
const tops = ['tee', 'collar', 'hoodie', 'stripes', 'jacket'];

// Color de ropa al azar: cualquier tono, con saturación y luz que no desentonen con el resto.
function randomCloth(rng) {
  if (rng.chance(0.22)) return rng.pick(shirts);
  return hsl(rng.range(0, 360), rng.range(0.25, 0.75), rng.range(0.28, 0.7));
}

function hsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return (f(0) << 16) | (f(8) << 8) | f(4);
}

// age: teen, young, adult u old (sale del perfil del pasajero). cold: con frío o lluvia aparecen bufandas y gorros.
export function createLook(rng, kind, age = null, cold = false) {
  const old = age ? age === 'old' : rng.chance(0.2);
  const teen = age === 'teen';
  // la piel mezcla dos tonos vecinos: nunca hay dos iguales
  const si = rng.int(0, skins.length - 2);
  const skin = mix(skins[si], skins[si + 1], Math.round(rng.next() * 4) / 4);
  const look = {
    kind,
    skin,
    head: rng.pick(headShapes),
    hairStyle: old ? rng.pick(['bald', 'buzz', 'side', 'bun', 'curly']) : rng.pick(hairStyles),
    hair: old ? rng.pick(grayHair) : rng.chance(teen ? 0.25 : 0.1) ? rng.pick(dyedHair) : rng.pick(naturalHair),
    shirt: randomCloth(rng),
    shirt2: randomCloth(rng),
    top: teen ? rng.pick(['tee', 'hoodie', 'stripes', 'tee']) : rng.pick(tops),
    hat: rng.chance(cold ? 0.3 : teen ? 0.22 : 0.14) ? rng.pick(cold ? ['beanie', 'beanie', 'cap'] : ['cap', 'beanie', 'headband']) : null,
    glasses: rng.chance(old ? 0.55 : 0.16) ? rng.pick(frames) : null,
    shades: false,
    facial: !teen && rng.chance(0.22) ? rng.pick(['mustache', 'beard', 'stubble']) : null,
    freckles: rng.chance(0.15),
    blush: rng.chance(0.2),
    earring: rng.chance(0.15),
    piercing: !old && rng.chance(teen ? 0.12 : 0.05),
    scarf: rng.chance(cold ? 0.4 : 0.06) ? randomCloth(rng) : null,
    wrinkles: old
  };
  if (!look.glasses && rng.chance(0.07)) look.shades = true;
  applyKind(look, rng);
  return stamp(look);
}

// Retoca un look ya armado: los habitués tienen rasgos fijos y no a cualquiera le va una barba.
export function customLook(look, changes) {
  return stamp({ ...look, ...changes });
}

function stamp(look) {
  look.id = [
    look.kind, look.skin, look.head, look.hairStyle, look.hair, look.shirt, look.shirt2, look.top, look.hat,
    look.glasses, look.shades, look.facial, look.freckles, look.blush, look.earring, look.piercing, look.scarf, look.wrinkles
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
  if (shape === 'wide') return { x0: 3.4, x1: 12.6, top: 3.6, bottom: 12, r: 4 };
  if (shape === 'long') return { x0: 4.8, x1: 11.2, top: 2.2, bottom: 12, r: 3.2 };
  if (shape === 'square') return { x0: 4, x1: 12, top: 3, bottom: 12, r: 1.8 };
  return { x0: 4, x1: 12, top: 3, bottom: 12, r: 3.8 };
}

// Cara flat: formas geométricas sin contorno, ojos de punto y sonrisa grande, como un afiche.
function drawFace(p, look, mood) {
  const h = headBox(look.head);
  const w = h.x1 - h.x0;
  const cx = (h.x0 + h.x1) / 2;
  drawHairBack(p, look, h, w, cx);
  drawBody(p, look, cx);
  // orejas, cabeza y sombra de la pera
  const eyeY = h.top + 3.6;
  const mouthY = Math.min(h.bottom - 2.4, eyeY + 3.6);
  p.circle(shade(look.skin, -14), h.x0 - 0.2, eyeY + 1.4, 1.2);
  p.circle(shade(look.skin, -14), h.x1 + 0.2, eyeY + 1.4, 1.2);
  p.round(look.skin, h.x0, h.top, w, h.bottom - h.top, h.r);
  p.alpha(0.18, () => p.round(0x7a3a2a, h.x0, h.bottom - 2.2, w, 2.2, [0, 0, h.r, h.r]));
  p.round(look.skin, h.x0, h.top, w, h.bottom - h.top - 1.3, h.r);
  drawHairFront(p, look, h, w, cx);
  drawCheeks(p, look, h, eyeY, mouthY, cx);
  drawFacialHair(p, look, h, w, mouthY, cx);
  drawExpression(p, look, mood, eyeY, mouthY, cx);
  drawEyewear(p, look, eyeY, cx);
  drawHat(p, look, h, w, cx);
  if (look.phones) {
    p.arc(0x2a2d3e, cx, h.top + 3, w / 2 + 1.2, Math.PI * 1.05, Math.PI * 1.95, 1);
    p.round(look.phones, h.x0 - 1.8, eyeY - 0.2, 2, 3.6, 1);
    p.round(look.phones, h.x1 - 0.2, eyeY - 0.2, 2, 3.6, 1);
  }
  if (look.earring && !look.phones) p.circle(0xf6c453, h.x0 - 0.3, eyeY + 2.8, 0.6);
  if (look.piercing) p.circle(0xd8dde6, cx + 0.9, eyeY + 2.5, 0.35);
  if (look.scarf) {
    p.round(shade(look.scarf, -20), cx - 4.6, h.bottom - 0.8, 9.2, 2.8, 1.4);
    p.round(look.scarf, cx - 4.4, h.bottom - 1, 8.8, 2.2, 1.1);
    p.round(look.scarf, cx + 1.4, h.bottom + 0.8, 2, 3.4, 0.8);
  }
}

function drawBody(p, look, cx) {
  const s = look.shirt;
  // cuello y hombros
  p.rect(shade(look.skin, -18), cx - 1.6, 10.5, 3.2, 3);
  p.round(s, 1.5, 12.6, 13, 5, [4, 4, 0, 0]);
  if (look.top === 'tee') p.round(shade(look.skin, -18), cx - 1.8, 12.4, 3.6, 1.6, [0, 0, 1.8, 1.8]);
  if (look.top === 'collar') {
    p.poly(0xfbf8f1, [cx - 2.6, 12.4, cx, 14.2, cx - 1, 15.2, cx - 3, 13.3]);
    p.poly(0xfbf8f1, [cx + 2.6, 12.4, cx, 14.2, cx + 1, 15.2, cx + 3, 13.3]);
  }
  if (look.top === 'stripes') {
    for (let y = 13.6; y < 16; y += 1.6) p.rect(look.shirt2, 2, y, 12, 0.7);
  }
  if (look.top === 'jacket') {
    p.round(look.shirt2, 1.5, 12.6, 4.8, 5, [4, 0, 0, 0]);
    p.round(look.shirt2, 9.7, 12.6, 4.8, 5, [0, 4, 0, 0]);
  }
  if (look.top === 'hoodie') p.round(shade(s, -22), cx - 3, 12.4, 6, 1.6, 0.8);
}

function drawHairBack(p, look, h, w, cx) {
  const c = look.hair;
  if (look.top === 'hoodUp') {
    p.round(look.shirt, h.x0 - 2, h.top - 2, w + 4, 13, [6, 6, 2, 2]);
    p.round(shade(look.shirt, -22), h.x0 - 0.8, h.top - 0.8, w + 1.6, 12, [5, 5, 1, 1]);
    return;
  }
  if (look.hairStyle === 'afro') p.circle(c, cx, h.top + 3, 6.6);
  if (look.hairStyle === 'bun') p.circle(c, cx, h.top - 1.6, 2.6);
  if (look.hairStyle === 'long') p.round(c, h.x0 - 1.4, h.top - 0.6, w + 2.8, 11.5, [5, 5, 1, 1]);
  if (look.hairStyle === 'ponytail') p.ellipse(c, h.x1 + 1, h.top + 5, 1.6, 3.6, -0.3);
  if (look.hairStyle === 'mullet') p.round(c, h.x0 - 0.8, h.top + 2, w + 1.6, 9.5, 2);
}

function drawHairFront(p, look, h, w, cx) {
  const c = look.hair;
  const light = shade(c, 34);
  const style = look.top === 'hoodUp' ? 'hood' : look.hairStyle;
  const cap = (depth) => p.round(c, h.x0 - 0.5, h.top - 0.8, w + 1, depth + 0.8, [h.r + 0.5, h.r + 0.5, 0, 0]);
  switch (style) {
    case 'hood':
      p.round(look.shirt, h.x0, h.top - 0.2, w, 1.8, [h.r, h.r, 0, 0]);
      break;
    case 'bald':
      p.ellipse(mix(look.skin, 0xffffff, 0.35), h.x0 + 2.2, h.top + 1.3, 1.2, 0.7, -0.4);
      break;
    case 'buzz':
      cap(1.4);
      break;
    case 'side':
      cap(1.8);
      p.poly(c, [h.x0 - 0.5, h.top + 0.5, cx + 2.5, h.top + 0.5, h.x0 + 1.2, h.top + 3.6, h.x0 - 0.5, h.top + 3.2]);
      p.ellipse(light, cx + 1.5, h.top + 0.1, 1.6, 0.5);
      break;
    case 'bangs':
    case 'long':
    case 'ponytail':
      cap(2.6);
      p.ellipse(light, h.x0 + 2.4, h.top + 0.1, 1.5, 0.5);
      if (style !== 'bangs') {
        p.round(c, h.x0 - 0.6, h.top + 1.5, 1.6, 6, 0.8);
        p.round(c, h.x1 - 1, h.top + 1.5, 1.6, 6, 0.8);
      }
      break;
    case 'afro':
      cap(1.6);
      break;
    case 'bun':
      cap(1.8);
      break;
    case 'mohawk':
      p.round(c, cx - 1.4, h.top - 3.6, 2.8, 5, 1.4);
      p.round(shade(look.skin, -10), h.x0 + 0.5, h.top + 0.3, w - 1, 1, [h.r, h.r, 0, 0]);
      break;
    case 'curly':
      cap(1.6);
      for (let x = h.x0; x <= h.x1 + 0.1; x += 2) p.circle(c, x, h.top - 0.2, 1.5);
      p.circle(c, h.x0 - 0.4, h.top + 1.6, 1.3);
      p.circle(c, h.x1 + 0.4, h.top + 1.6, 1.3);
      break;
    case 'mullet':
      cap(2);
      break;
    default:
      break;
  }
}

function drawCheeks(p, look, h, eyeY, mouthY, cx) {
  if (look.blush) {
    const red = look.kind === 'borracho' ? 0xf0605a : 0xf08a80;
    p.alpha(0.55, () => {
      p.ellipse(red, h.x0 + 1.4, mouthY - 0.6, 1.2, 0.7);
      p.ellipse(red, h.x1 - 1.4, mouthY - 0.6, 1.2, 0.7);
    });
  }
  if (look.freckles) {
    const f = shade(look.skin, -40);
    [[-2.6, 1.6], [-1.8, 2.2], [2.6, 1.6], [1.8, 2.2]].forEach(([dx, dy]) => p.circle(f, cx + dx, eyeY + dy, 0.28));
  }
  if (look.wrinkles) {
    const f = shade(look.skin, -34);
    p.line(f, h.x0 + 0.6, eyeY - 0.2, h.x0 + 1.4, eyeY + 0.3, 0.35);
    p.line(f, h.x1 - 0.6, eyeY - 0.2, h.x1 - 1.4, eyeY + 0.3, 0.35);
  }
}

function drawFacialHair(p, look, h, w, mouthY, cx) {
  const c = look.hair;
  if (look.facial === 'mustache') p.round(c, cx - 2.2, mouthY - 1.2, 4.4, 1.3, 0.65);
  if (look.facial === 'beard') {
    p.round(c, h.x0, mouthY - 1.6, w, h.bottom - mouthY + 1.6, [1, 1, h.r, h.r]);
    p.round(look.skin, cx - 2, mouthY - 0.3, 4, 1.8, 0.9);
  }
  if (look.facial === 'stubble') p.alpha(0.25, () => p.round(shade(look.skin, -60), h.x0 + 0.5, mouthY - 1, w - 1, h.bottom - mouthY, [1, 1, h.r, h.r]));
}

// Ojos de punto, cejas y boca: lo mínimo que sigue diciendo cómo está.
function drawExpression(p, look, mood, y, m, cx) {
  const ink = 0x2a2d3e;
  const ex = 1.9;
  const drunk = look.kind === 'borracho' && mood !== 'asleep';
  const angry = mood === 'angry' || (look.kind === 'agresivo' && mood === 'ok');
  if (mood === 'asleep' || mood === 'blink') {
    p.arc(ink, cx - ex, y + 0.2, 0.8, 0.2, Math.PI - 0.2, 0.45);
    p.arc(ink, cx + ex, y + 0.2, 0.8, 0.2, Math.PI - 0.2, 0.45);
  } else if (mood === 'happy') {
    p.arc(ink, cx - ex, y + 0.8, 0.8, Math.PI + 0.2, -0.2, 0.5);
    p.arc(ink, cx + ex, y + 0.8, 0.8, Math.PI + 0.2, -0.2, 0.5);
  } else if (drunk) {
    p.line(ink, cx - ex - 0.7, y + 0.4, cx - ex + 0.7, y + 0.4, 0.45);
    p.circle(ink, cx + ex, y + 0.4, 0.62);
  } else if (mood === 'annoyed') {
    p.circle(ink, cx - ex, y + 0.6, 0.55);
    p.circle(ink, cx + ex, y + 0.6, 0.55);
    p.line(ink, cx - ex - 0.9, y - 0.1, cx - ex + 0.9, y - 0.1, 0.5);
    p.line(ink, cx + ex - 0.9, y - 0.1, cx + ex + 0.9, y - 0.1, 0.5);
  } else {
    p.circle(ink, cx - ex, y + 0.4, 0.62);
    p.circle(ink, cx + ex, y + 0.4, 0.62);
  }
  if (angry && mood !== 'asleep') {
    p.line(ink, cx - ex - 1, y - 1.5, cx - ex + 0.9, y - 0.8, 0.55);
    p.line(ink, cx + ex + 1, y - 1.5, cx + ex - 0.9, y - 0.8, 0.55);
  } else if (mood === 'ok' && !drunk) {
    p.line(shade(look.hair, -10), cx - ex - 0.8, y - 1.3, cx - ex + 0.8, y - 1.4, 0.5);
    p.line(shade(look.hair, -10), cx + ex - 0.8, y - 1.4, cx + ex + 0.8, y - 1.3, 0.5);
  }
  // boca
  if (mood === 'happy') {
    p.ctx.fillStyle = '#3a2430';
    p.ctx.beginPath();
    p.ctx.arc(cx, m - 0.4, 1.9, 0, Math.PI);
    p.ctx.fill();
    p.round(0xfbf8f1, cx - 1.6, m - 0.4, 3.2, 0.6, 0.3);
    p.ellipse(0xf07a80, cx, m + 1.05, 0.9, 0.4);
  } else if (angry) {
    p.arc(ink, cx, m + 1.6, 1.6, Math.PI + 0.5, -0.5, 0.55);
  } else if (mood === 'annoyed') {
    p.line(ink, cx - 1, m + 0.4, cx + 1.3, m, 0.5);
  } else if (mood === 'asleep') {
    p.circle(0x3a2430, cx, m + 0.3, 0.6);
  } else if (drunk) {
    p.arc(ink, cx - 0.8, m, 0.8, 0.2, Math.PI - 0.2, 0.45);
    p.arc(ink, cx + 0.8, m + 0.6, 0.8, Math.PI + 0.2, -0.2, 0.45);
  } else {
    p.arc(ink, cx, m - 0.6, 1.3, 0.35, Math.PI - 0.35, 0.5);
  }
}

function drawEyewear(p, look, y, cx) {
  if (look.shades) {
    p.round(0x2a2d3e, cx - 3.4, y - 0.6, 3, 2, [0.4, 0.4, 1.2, 1.2]);
    p.round(0x2a2d3e, cx + 0.4, y - 0.6, 3, 2, [0.4, 0.4, 1.2, 1.2]);
    p.rect(0x2a2d3e, cx - 0.5, y - 0.4, 1, 0.5);
    p.round(0x7f98b8, cx - 2.9, y - 0.3, 1.2, 0.5, 0.25);
    p.round(0x7f98b8, cx + 0.9, y - 0.3, 1.2, 0.5, 0.25);
    return;
  }
  if (!look.glasses) return;
  const c = look.glasses;
  const ctx = p.ctx;
  ctx.strokeStyle = '#' + c.toString(16).padStart(6, '0');
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.roundRect(cx - 3.3, y - 0.8, 2.8, 2.4, 0.8);
  ctx.roundRect(cx + 0.5, y - 0.8, 2.8, 2.4, 0.8);
  ctx.moveTo(cx - 0.5, y);
  ctx.lineTo(cx + 0.5, y);
  ctx.stroke();
}

function drawHat(p, look, h, w, cx) {
  if (look.hat === 'cap' || look.hat === 'inspector') {
    const c = look.hat === 'inspector' ? 0x26345a : look.shirt2;
    p.round(c, h.x0 - 0.4, h.top - 2.8, w + 0.8, 3.6, [h.r + 1, h.r + 1, 0, 0]);
    p.round(shade(c, -24), h.x0 - 1.6, h.top + 0.4, w + 3.2, 1.2, 0.6);
    if (look.hat === 'inspector') p.round(0xf6c453, cx - 0.9, h.top - 2, 1.8, 1.4, 0.4);
    else p.ellipse(mix(c, 0xffffff, 0.3), h.x0 + 2, h.top - 1.8, 1.2, 0.5);
  }
  if (look.hat === 'headband') {
    p.round(look.shirt2, h.x0 - 0.3, h.top + 0.6, w + 0.6, 1.3, 0.6);
  }
  if (look.hat === 'beanie') {
    p.round(look.shirt2, h.x0 - 0.4, h.top - 3.2, w + 0.8, 4.4, [h.r + 1, h.r + 1, 0.5, 0.5]);
    p.round(shade(look.shirt2, -26), h.x0 - 0.4, h.top, w + 0.8, 1.4, 0.6);
    p.circle(0xfbf8f1, cx, h.top - 3.4, 1);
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
  p.shadow(4.6, 5.6, 3.6, 3, 0.25);
  p.ellipse(look.shirt, 4, 5.8, 3.6, 2.4);
  if (look.top === 'stripes') p.rect(look.shirt2, 1.5, 5.4, 5, 0.8);
  const big = look.hairStyle === 'afro' && look.top !== 'hoodUp';
  p.circle(look.skin, 4, 3.6, 2.2);
  const crown = look.top === 'hoodUp' ? look.shirt : look.hat && look.hat !== 'beanie' && look.hat !== 'headband' ? (look.hat === 'inspector' ? 0x26345a : look.shirt2)
    : look.hat === 'beanie' ? look.shirt2 : look.hairStyle === 'bald' ? null : look.hair;
  if (big) p.circle(look.hair, 4, 3.2, 3);
  else if (crown !== null) p.ellipse(crown, 4, 2.9, 2.3, 1.8);
  if (look.hat === 'inspector') p.circle(0xf6c453, 4, 2.4, 0.6);
  if (look.scarf) p.round(look.scarf, 2, 4.6, 4, 1.2, 0.6);
}
