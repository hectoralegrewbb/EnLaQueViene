// Ayudas para dibujar las texturas por código en estilo flat: formas limpias, esquinas redondeadas,
// sin contornos. Cada textura se dibuja a artScale veces su tamaño y se muestra en su tamaño lógico,
// así el juego sigue midiendo todo en las mismas unidades y las formas se ven nítidas con zoom.

export const artScale = 4;

export function hex(color) {
  return '#' + color.toString(16).padStart(6, '0');
}

export function shade(color, amount) {
  const r = Math.max(0, Math.min(255, ((color >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((color >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (color & 255) + amount));
  return (r << 16) | (g << 8) | b;
}

// Mezcla dos colores (t = 0 da a, t = 1 da b).
export function mix(a, b, t) {
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// tile: la textura se repite en un tileSprite, que la escala con setTileScale(1 / artScale).
export function makeTexture(scene, key, width, height, draw, opts = {}) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const s = artScale;
  const canvasTexture = scene.textures.createCanvas(key, width * s, height * s);
  const ctx = canvasTexture.getContext();
  ctx.save();
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.imageSmoothingEnabled = true;
  draw(createPen(ctx), width, height);
  ctx.restore();
  canvasTexture.refresh();
  if (!opts.tile) shrinkFrame(scene, canvasTexture, width, height);
  return key;
}

// El cuadro de la textura mide lo lógico pero muestra todo el lienzo grande.
function shrinkFrame(scene, texture, w, h) {
  const frame = texture.get();
  frame.setSize(w, h);
  if (scene.sys.game.renderer.type === Phaser.WEBGL) {
    frame.updateUVs = fullUVs;
    frame.updateUVs();
  } else {
    frame.cutWidth = w * artScale;
    frame.cutHeight = h * artScale;
    frame.data.drawImage.width = w * artScale;
    frame.data.drawImage.height = h * artScale;
    frame.source.resolution = artScale;
  }
}

function fullUVs() {
  this.u0 = 0;
  this.v0 = 0;
  this.u1 = 1;
  this.v1 = 1;
  return this;
}

// Tamaño lógico de una textura (el lienzo real es artScale veces más grande).
export function textureSize(scene, key) {
  const frame = scene.textures.getFrame(key);
  return { width: frame.realWidth, height: frame.realHeight };
}

export const tileScale = 1 / artScale;

export function createPen(ctx) {
  const fill = (color) => {
    ctx.fillStyle = typeof color === 'string' ? color : hex(color);
  };
  return {
    ctx,
    rect(color, x, y, w, h) {
      fill(color);
      ctx.fillRect(x, y, w, h);
    },
    dot(color, x, y) {
      this.rect(color, x, y, 1, 1);
    },
    // Borde fino (líneas de pintura, marcos de cartel).
    frame(color, x, y, w, h, t = 0.5) {
      this.rect(color, x, y, w, t);
      this.rect(color, x, y + h - t, w, t);
      this.rect(color, x, y, t, h);
      this.rect(color, x + w - t, y, t, h);
    },
    disc(color, cx, cy, r) {
      fill(color);
      ctx.beginPath();
      ctx.arc(cx + 0.5, cy + 0.5, r + 0.5, 0, Math.PI * 2);
      ctx.fill();
    },
    circle(color, cx, cy, r) {
      fill(color);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    },
    ellipse(color, cx, cy, rx, ry, rot = 0) {
      fill(color);
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
      ctx.fill();
    },
    // Rectángulo con esquinas redondeadas; r puede ser un número o [tl, tr, br, bl].
    round(color, x, y, w, h, r = 2) {
      fill(color);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
      ctx.fill();
    },
    // Compatibilidad con el dibujo viejo: rectángulo apenas redondeado.
    pill(color, x, y, w, h) {
      this.round(color, x, y, w, h, Math.min(w, h) * 0.22);
    },
    poly(color, points) {
      fill(color);
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fill();
    },
    line(color, x1, y1, x2, y2, width = 1, cap = 'round') {
      ctx.strokeStyle = typeof color === 'string' ? color : hex(color);
      ctx.lineWidth = width;
      ctx.lineCap = cap;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    },
    arc(color, cx, cy, r, a0, a1, width = 1) {
      ctx.strokeStyle = typeof color === 'string' ? color : hex(color);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.stroke();
    },
    // Sombra suave debajo de un objeto (un óvalo oscuro y translúcido).
    shadow(cx, cy, rx, ry, alpha = 0.22) {
      ctx.save();
      ctx.globalAlpha = alpha;
      this.ellipse(0x10121c, cx, cy, rx, ry);
      ctx.restore();
    },
    alpha(a, drawFn) {
      ctx.save();
      ctx.globalAlpha = a;
      drawFn();
      ctx.restore();
    },
    clear() {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
  };
}

// Paleta flat: colores planos y suaves, sin negro puro.
export const palette = {
  ink: 0x2a2d3e,
  night: 0x262a3b,
  asphalt: 0x4a4f5e,
  asphaltDark: 0x434856,
  asphaltLight: 0x535867,
  laneWhite: 0xf3efe4,
  laneYellow: 0xf6c453,
  sidewalk: 0xd9cfbf,
  sidewalkDark: 0xcbc0ae,
  curb: 0xeee6d8,
  grass: 0x7fba6a,
  grassDark: 0x6aa85a,
  tree: 0x4f9a5a,
  treeLight: 0x8cc96a,
  treeDark: 0x3d7f52,
  roofs: [0xd9735a, 0x9fb3c8, 0xe0a86b, 0xa38bc0, 0xcf6157, 0x7fb6ad, 0xf0c98a, 0xb79c88],
  glass: 0x3b4a66,
  glassLight: 0x7f98b8,
  red: 0xe8604a,
  yellow: 0xf6c453,
  blue: 0x4a86d8,
  white: 0xfbf8f1,
  skin: [0xf4c7a6, 0xe3a880, 0xc98a62, 0x9a6346, 0xf8dcc6],
  hair: [0x2f2430, 0x6b4430, 0xa9773f, 0xe9e4dc, 0x1f2333, 0xc0553a],
  shirts: [0x4a86d8, 0xe8604a, 0x3aa37a, 0xf6c453, 0x8f63c9, 0xf08a3c, 0x4a4f5e, 0xf3efe4, 0x5fb7c9, 0xd9628f]
};
