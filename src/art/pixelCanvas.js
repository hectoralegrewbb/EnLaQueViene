// Ayudas para dibujar texturas pixel art por código, píxel a píxel, sin suavizado.

export function hex(color) {
  return '#' + color.toString(16).padStart(6, '0');
}

export function shade(color, amount) {
  const r = Math.max(0, Math.min(255, ((color >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((color >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (color & 255) + amount));
  return (r << 16) | (g << 8) | b;
}

export function makeTexture(scene, key, width, height, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvasTexture = scene.textures.createCanvas(key, width, height);
  const ctx = canvasTexture.getContext();
  ctx.imageSmoothingEnabled = false;
  const pen = createPen(ctx);
  draw(pen, width, height);
  canvasTexture.refresh();
  return key;
}

export function createPen(ctx) {
  return {
    ctx,
    rect(color, x, y, w, h) {
      ctx.fillStyle = typeof color === 'string' ? color : hex(color);
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    dot(color, x, y) {
      this.rect(color, x, y, 1, 1);
    },
    // Contorno de 1 px alrededor de un rectángulo.
    frame(color, x, y, w, h) {
      this.rect(color, x, y, w, 1);
      this.rect(color, x, y + h - 1, w, 1);
      this.rect(color, x, y, 1, h);
      this.rect(color, x + w - 1, y, 1, h);
    },
    // Círculo relleno por filas (sin antialias).
    disc(color, cx, cy, r) {
      for (let y = -r; y <= r; y++) {
        const half = Math.floor(Math.sqrt(r * r - y * y) + 0.35);
        this.rect(color, cx - half, cy + y, half * 2 + 1, 1);
      }
    },
    // Rectángulo con esquinas recortadas de 1 px.
    pill(color, x, y, w, h) {
      this.rect(color, x + 1, y, w - 2, h);
      this.rect(color, x, y + 1, w, h - 2);
    },
    clear() {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
  };
}

export const palette = {
  ink: 0x14121f,
  night: 0x1e1b2e,
  asphalt: 0x3a3a46,
  asphaltDark: 0x30303b,
  asphaltLight: 0x45454f,
  laneWhite: 0xe8e4d8,
  laneYellow: 0xf2c14e,
  sidewalk: 0xb9ae9c,
  sidewalkDark: 0xa39885,
  curb: 0xd8d0c0,
  grass: 0x5f9e4b,
  grassDark: 0x4a8040,
  tree: 0x3f7f3a,
  treeLight: 0x5aa04a,
  treeDark: 0x2c5e2c,
  roofs: [0x9c6b52, 0x8a8f99, 0xb08a5a, 0x7d6a8a, 0xa45a4a, 0x6f8a86, 0xc2a27a, 0x8e7b6b],
  glass: 0x2a3550,
  glassLight: 0x4f6a8f,
  red: 0xd9482b,
  yellow: 0xf2c14e,
  blue: 0x2f6fd6,
  white: 0xf4f1e8,
  skin: [0xf1c7a0, 0xd9a47a, 0xb97c55, 0x8a5a3c, 0xf5d6bd],
  hair: [0x2b1d16, 0x5a3a22, 0x8a6a3a, 0xc9c2b8, 0x1a1a1a, 0xa8452c],
  shirts: [0x2f6fd6, 0xd9482b, 0x1f8a5b, 0xf2c14e, 0x7a3fb0, 0xe08a1e, 0x3a3a46, 0xe8e4d8, 0x4fa3b8, 0xc94f7c]
};
