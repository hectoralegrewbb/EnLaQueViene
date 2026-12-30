import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Calle, vereda, terrazas porteñas y los lugares reales del recorrido, vistos desde arriba, en flat:
// colores planos, esquinas redondeadas, volumen con un tono claro arriba y uno oscuro abajo.
export function makeCityTextures(scene, rng) {
  makeRoad(scene);
  makeSidewalk(scene);
  makeRoofs(scene, rng);
  makeStreetProps(scene);
  makePlaces(scene, rng);
}

function makeRoad(scene) {
  makeTexture(scene, 'roadTile', 96, 40, (p) => {
    p.rect(palette.asphalt, 0, 0, 96, 40);
    // carriles discontinuos
    p.round(palette.laneWhite, 31, 0, 2, 16, 1);
    p.round(palette.laneWhite, 63, 0, 2, 16, 1);
    // carril exclusivo: borde amarillo a la derecha, apenas más oscuro el carril
    p.alpha(0.18, () => p.rect(0x2a2d3e, 66, 0, 27, 40));
    p.rect(palette.laneYellow, 93, 0, 1.2, 40);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
  }, { tile: true });
  makeTexture(scene, 'zebra', 96, 12, (p) => {
    for (let x = 4; x < 92; x += 8) p.round(palette.laneWhite, x, 0, 5, 12, 1);
  });
  makeTexture(scene, 'stopLine', 96, 2, (p) => p.round(palette.laneWhite, 0, 0, 96, 2, 1));
  makeTexture(scene, 'busBox', 30, 80, (p) => {
    p.alpha(0.25, () => p.round(palette.laneYellow, 0, 0, 30, 80, 3));
    p.alpha(0.9, () => {
      p.round(palette.laneYellow, 0, 0, 30, 2, 1);
      p.round(palette.laneYellow, 0, 78, 30, 2, 1);
      p.round(palette.laneYellow, 0, 0, 2, 80, 1);
      p.round(palette.laneYellow, 28, 0, 2, 80, 1);
    });
    p.round(palette.laneYellow, 8, 34, 14, 12, 2);
    p.round(palette.asphalt, 10.5, 36.5, 9, 7, 1.5);
  });
}

function makeSidewalk(scene) {
  makeTexture(scene, 'sidewalkTile', 24, 16, (p) => {
    p.rect(palette.sidewalk, 0, 0, 24, 16);
    p.round(mix(palette.sidewalk, 0xffffff, 0.12), 0.5, 0.5, 10.5, 6.5, 1);
    p.round(mix(palette.sidewalk, 0xffffff, 0.12), 12.5, 0.5, 11, 6.5, 1);
    p.round(mix(palette.sidewalk, 0xffffff, 0.06), 0.5, 8.5, 4.5, 7, 1);
    p.round(mix(palette.sidewalk, 0xffffff, 0.06), 6.5, 8.5, 10.5, 7, 1);
    p.round(mix(palette.sidewalk, 0xffffff, 0.06), 18.5, 8.5, 5, 7, 1);
  }, { tile: true });
  makeTexture(scene, 'curbTile', 2, 16, (p) => {
    p.rect(palette.curb, 0, 0, 2, 16);
  }, { tile: true });
}

// Terrazas: losa de un color, pretil claro, tanques, equipos de aire, claraboyas o plantas.
function makeRoofs(scene, rng) {
  for (let i = 0; i < 10; i++) {
    const h = rng.int(44, 80);
    makeTexture(scene, `roof${i}`, 40, h, (p, w) => {
      const base = palette.roofs[i % palette.roofs.length];
      p.rect(shade(base, -26), 0, 0, w, h);
      p.round(base, 0.8, 0.8, w - 1.6, h - 2.4, 1.5);
      p.round(mix(base, 0xffffff, 0.22), 2.5, 2.5, w - 5, h - 6, 1);
      p.round(base, 3.5, 3.5, w - 7, h - 8, 1);
      // medianera a mitad de cuadra
      p.rect(shade(base, -18), 1, Math.floor(h / 2), w - 2, 1);
      const style = i % 4;
      if (style === 0) {
        tank(p, 12, 12, 5);
        acUnit(p, 24, h - 16);
      } else if (style === 1) {
        acUnit(p, 24, 8);
        acUnit(p, 6, h - 16);
        p.round(shade(base, -16), 8, 22, 14, 10, 1.5);
      } else if (style === 2) {
        for (let y = 7; y < h - 12; y += 10) {
          p.round(palette.glass, 7, y, 12, 6, 1.5);
          p.poly(palette.glassLight, [8, y + 1, 12, y + 1, 10, y + 5, 8, y + 5]);
        }
        tank(p, 30, h - 13, 4);
      } else {
        // terraza con baldosas, plantas y sombrilla
        p.round(0xd98a6a, 5, 5, w - 10, 16, 1.5);
        for (let x = 9; x < w - 6; x += 5) p.rect(0xc97a5c, x, 5, 0.6, 16);
        plant(p, 10, h - 12, 4);
        plant(p, 16, h - 9, 3);
        umbrella(p, 28, h - 18, rng.pick([0xe8604a, 0x4a86d8, 0x3aa37a]));
        p.round(0xfbf8f1, 7, 26, 18, 0.7, 0.3);
      }
      if (rng.chance(0.4)) p.round(0x9aa1b0, w - 7, 4, 3, 3, 1);
    });
  }
}

function tank(p, cx, cy, r) {
  p.shadow(cx + 1.5, cy + 1.5, r, r, 0.25);
  p.circle(0xb6bfcc, cx, cy, r);
  p.circle(0xd8dfe8, cx - r * 0.25, cy - r * 0.25, r * 0.55);
}

function acUnit(p, x, y) {
  p.shadow(x + 5.5, y + 4.5, 5, 3, 0.25);
  p.round(0xe4e8ef, x, y, 9, 6, 1.2);
  p.circle(0xb6bfcc, x + 3, y + 3, 2);
  p.round(0xc8ced8, x + 6, y + 1.5, 2, 3, 0.5);
}

function plant(p, cx, cy, r) {
  p.circle(0xb5654a, cx, cy, r * 0.75);
  p.circle(palette.treeDark, cx, cy - 0.5, r * 0.85);
  p.circle(palette.treeLight, cx - r * 0.3, cy - r * 0.4, r * 0.45);
}

function umbrella(p, cx, cy, color) {
  p.shadow(cx + 2, cy + 2, 6, 5, 0.2);
  p.circle(color, cx, cy, 6);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    p.poly(0xfbf8f1, [cx, cy, cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, cx + Math.cos(a + 0.6) * 6, cy + Math.sin(a + 0.6) * 6]);
  }
  p.circle(0xfbf8f1, cx, cy, 0.9);
}

// Árbol visto desde arriba: copa en bloques redondeados con dos verdes y brillos, como un arbusto flat.
export function drawCanopy(p, cx, cy, r, colors = {}) {
  const dark = colors.dark || palette.treeDark;
  const mid = colors.mid || palette.tree;
  const light = colors.light || palette.treeLight;
  p.shadow(cx + r * 0.35, cy + r * 0.45, r * 0.95, r * 0.8, 0.26);
  p.circle(dark, cx, cy + r * 0.1, r);
  p.circle(mid, cx - r * 0.25, cy - r * 0.15, r * 0.72);
  p.circle(mid, cx + r * 0.35, cy - r * 0.05, r * 0.55);
  p.circle(light, cx - r * 0.38, cy - r * 0.38, r * 0.36);
  p.circle(mix(light, 0xffffff, 0.35), cx - r * 0.1, cy - r * 0.5, r * 0.1);
  p.circle(mix(light, 0xffffff, 0.35), cx + r * 0.25, cy - r * 0.2, r * 0.08);
}

function makeStreetProps(scene) {
  makeTexture(scene, 'tree', 20, 20, (p) => drawCanopy(p, 9.5, 9.5, 8.2));
  makeTexture(scene, 'stopPole', 8, 16, (p) => {
    p.round(0x5a6075, 3.2, 4, 1.6, 12, 0.8);
    p.round(palette.blue, 0, 0, 8, 7, 2);
    p.round(0xfbf8f1, 1.8, 1.8, 4.4, 1, 0.5);
    p.round(0xfbf8f1, 1.8, 3.8, 3, 1, 0.5);
  });
  makeTexture(scene, 'shelter', 14, 34, (p) => {
    p.shadow(9, 18, 6, 16, 0.2);
    p.round(0xa9cde0, 0.5, 0.5, 13, 33, 2);
    p.round(0xcfe4ef, 2, 2, 4, 30, 1.5);
    p.round(palette.blue, 0.5, 0.5, 13, 3.5, [2, 2, 0, 0]);
  });
  makeTexture(scene, 'lamp', 6, 6, (p) => {
    p.circle(0x5a6075, 3, 3, 2.4);
    p.circle(0xfff1b8, 3, 3, 1.3);
  });
}

// Edificio genérico de los lugares: losa con borde claro y sombra hacia abajo.
function slab(p, w, h, color, inset = 0) {
  p.rect(shade(color, -24), inset, inset, w - inset * 2, h - inset * 2);
  p.round(color, inset + 0.8, inset + 0.8, w - inset * 2 - 1.6, h - inset * 2 - 2.4, 1.5);
  p.round(mix(color, 0xffffff, 0.18), inset + 2.5, inset + 2.5, w - inset * 2 - 5, h - inset * 2 - 6, 1);
  p.round(color, inset + 3.5, inset + 3.5, w - inset * 2 - 7, h - inset * 2 - 8, 1);
}

// Lugares reales. Cada uno es una textura de 40 px de ancho para la franja de edificios,
// salvo los que cruzan la avenida (puentes y arco), que miden todo el ancho del mundo.
function makePlaces(scene, rng) {
  makeTexture(scene, 'place_station', 40, 150, (p, w, h) => {
    slab(p, w, h, 0xe0b07a);
    for (let y = 30; y < h - 8; y += 14) {
      p.round(0x6f86a8, 4, y, w - 8, 9, 2);
      p.round(0xa9c2de, 5.5, y + 1.5, w - 11, 2, 1);
    }
    // torre del reloj
    p.round(0xf2dcb0, 10, 4, 20, 20, 3);
    p.circle(0xfbf8f1, 20, 14, 6);
    p.line(0x2a2d3e, 20, 14, 20, 10, 0.9);
    p.line(0x2a2d3e, 20, 14, 23, 14, 0.9);
  });
  makeTexture(scene, 'place_congreso', 40, 110, (p, w, h) => {
    slab(p, w, h, 0xeae0c8);
    p.shadow(22, 58, 15, 15, 0.22);
    p.circle(0x5fb39a, 20, 55, 14.5);
    p.circle(0x86cdb2, 17, 51, 8);
    p.circle(0xf6c453, 20, 55, 3);
    p.round(0xd9cdb0, 19, 38, 2, 34, 1);
  });
  makeTexture(scene, 'place_molino', 40, 64, (p, w, h) => {
    slab(p, w, h, 0xe6d3a8);
    p.circle(0x7fa8b5, 26, 22, 7.5);
    p.line(0x7a5a3c, 17, 13, 35, 31, 1.6);
    p.line(0x7a5a3c, 35, 13, 17, 31, 1.6);
    p.circle(0xf6c453, 26, 22, 2);
  });
  makeTexture(scene, 'place_theater', 40, 72, (p, w, h) => {
    slab(p, w, h, 0x9a5a86);
    p.round(0x7a4069, 5, 7, w - 14, h - 14, 2);
    p.round(0xe8604a, w - 6.5, 4, 5, h - 8, 2);
    for (let y = 7; y < h - 6; y += 4) p.circle(0xfff1b8, w - 4, y, 0.8);
  });
  makeTexture(scene, 'place_pizzeria', 40, 44, (p, w, h) => {
    slab(p, w, h, 0xd9735a);
    for (let y = 3; y < h - 3; y += 4) {
      p.rect(0xe8604a, 1, y, 6, 2);
      p.rect(0xfbf8f1, 1, y + 2, 6, 2);
    }
    p.circle(0xc9874a, 24, 22, 7.5);
    p.circle(0xf6c453, 24, 22, 6.2);
    p.circle(0xe8604a, 22, 20, 1.1);
    p.circle(0xe8604a, 26.5, 24, 1.1);
    p.circle(0xe8604a, 25.5, 18.5, 1.1);
    p.circle(0x3aa37a, 21, 24.5, 0.8);
  });
  makeTexture(scene, 'place_kiosco', 40, 26, (p, w, h) => {
    slab(p, w, h, 0x9fb3c8);
    const colors = [0xe8604a, 0xf6c453, 0x4a86d8, 0x3aa37a];
    for (let y = 2; y < h - 2; y += 3) p.round(colors[(y / 3) % 4 | 0], 1, y, 6, 2, 0.6);
    p.round(palette.yellow, 12, 6, 20, 12, 2);
    p.round(0x2a2d3e, 14.5, 9.5, 15, 1.2, 0.6);
    p.round(0x2a2d3e, 14.5, 12.5, 10, 1.2, 0.6);
  });
  makeTexture(scene, 'place_hospital', 40, 120, (p, w, h) => {
    slab(p, w, h, 0xf3efe4);
    p.round(palette.red, 16, 18, 8, 22, 1.5);
    p.round(palette.red, 9, 25, 22, 8, 1.5);
    p.circle(0x6f7486, 20, 82, 11.5);
    p.round(0xfbf8f1, 16, 76, 2, 12, 0.6);
    p.round(0xfbf8f1, 22, 76, 2, 12, 0.6);
    p.round(0xfbf8f1, 16, 81, 8, 2, 0.6);
  });
  makeTexture(scene, 'place_park', 40, 110, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    p.round(0xeadfc6, 18, 0, 4, h, 2);
    p.round(0xeadfc6, 0, 52, w, 4, 2);
    p.circle(0xeadfc6, 20, 54, 7.5);
    p.circle(0x7fc0de, 20, 54, 4.5);
    p.circle(0xbfe3f2, 19, 53, 1.5);
    drawCanopy(p, 9, 20, 6);
    drawCanopy(p, 31, 86, 6);
    drawCanopy(p, 30, 26, 4.5);
  });
  makeTexture(scene, 'place_ecoparque', 40, 140, (p, w, h) => {
    p.rect(palette.grassDark, 0, 0, w, h);
    p.ellipse(0x5f9fd0, 20, 70, 12, 13);
    p.ellipse(0x8fc3e6, 17, 66, 5, 4);
    p.round(0x9a7a50, w - 4, 0, 3, h, 1.5);
    p.round(0xeadfc6, w - 9, 60, 9, 20, 2);
    drawCanopy(p, 10, 22, 7);
    drawCanopy(p, 12, 116, 7);
  });
  makeTexture(scene, 'place_botanico', 40, 120, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    p.shadow(21, 57, 14, 16, 0.2);
    p.round(0xa9dbe3, 6, 40, 26, 30, 3);
    for (let x = 10; x < 30; x += 4) p.rect(0xe6f6f8, x, 41, 0.8, 28);
    drawCanopy(p, 12, 18, 6, { dark: 0x3d7f52, mid: 0x5fae62, light: 0xa6d97a });
    drawCanopy(p, 28, 96, 7, { dark: 0x3d7f52, mid: 0x5fae62, light: 0xa6d97a });
  });
  makeTexture(scene, 'place_rural', 40, 80, (p, w, h) => {
    slab(p, w, h, 0xcf6157);
    for (let y = 6; y < h - 6; y += 3) p.rect(shade(0xcf6157, -14), 4, y, w - 8, 0.8);
    p.round(0xfbf8f1, 6, 10, 1, 8, 0.5);
    p.round(palette.blue, 7, 10, 4, 3, 0.6);
    p.round(0xfbf8f1, 6, 50, 1, 8, 0.5);
    p.round(palette.blue, 7, 50, 4, 3, 0.6);
  });
  makeTexture(scene, 'place_shop', 40, 52, (p, w, h) => {
    slab(p, w, h, 0xb79c88);
    const colors = [0x3aa37a, 0xe8604a, 0x4a86d8];
    for (let i = 0; i < 3; i++) {
      const y = 2 + i * 16;
      for (let s = 0; s < 6; s += 2) p.rect(colors[i], w - 8, y + s * 2, 7, 2);
      p.rect(0xfbf8f1, w - 8, y + 2, 7, 2);
    }
  });
  makeTexture(scene, 'place_barrancas', 40, 120, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    for (let y = 0; y < h; y += 6) p.rect(palette.grassDark, 0, y, w, 1.2);
    // glorieta
    p.shadow(22, 62, 10, 10, 0.22);
    p.circle(0xf3efe4, 20, 60, 9.5);
    p.circle(0xc0634a, 20, 60, 6.5);
    p.circle(0xf6c453, 20, 60, 1.4);
    // réplica chica de la Estatua de la Libertad
    p.round(0x9aa1b0, 9, 92, 5, 5, 1);
    p.circle(0x7fcfb0, 11.5, 90, 2.2);
    p.round(0x7fcfb0, 13, 86, 1, 3, 0.5);
    p.circle(0xf6c453, 13.5, 85.5, 0.8);
  });
  // Cementerio de la Recoleta: grilla de mausoleos con techos y cruces.
  makeTexture(scene, 'place_cementerio', 40, 140, (p, w, h) => {
    slab(p, w, h, 0xe0d9cb);
    for (let y = 5; y < h - 8; y += 12) {
      p.rect(0xcfc6b4, 3, y + 9, w - 6, 2);
      for (let x = 4; x < w - 8; x += 9) {
        const tone = [0xf3efe4, 0xc7b9a0, 0xaab1bd, 0xe6d3a8][(x + y) % 4];
        p.round(shade(tone, -26), x, y, 7, 8, 1);
        p.round(tone, x, y, 7, 7, 1);
        if ((x + y) % 3 === 0) {
          p.rect(0x5a6075, x + 3, y - 2, 1, 3);
          p.rect(0x5a6075, x + 2, y - 1, 3, 1);
        }
      }
    }
  });
  // Basílica del Pilar: iglesia blanca colonial con campanario.
  makeTexture(scene, 'place_basilica', 40, 90, (p, w, h) => {
    slab(p, w, h, 0xfbf8f1);
    p.round(0xcf6a50, 6, 20, w - 18, h - 28, 2);
    for (let y = 23; y < h - 9; y += 3) p.rect(shade(0xcf6a50, -14), 6, y, w - 18, 0.8);
    p.round(0xf3efe4, w - 14, 6, 11, 14, 2);
    p.circle(0x5fb39a, w - 8.5, 12, 3.2);
    p.round(0x5a6075, w - 9, 1.5, 1, 5, 0.5);
    p.round(0x5a6075, w - 11, 3, 5, 1, 0.5);
  });
  makeTexture(scene, 'place_subte', 40, 40, (p, w, h) => {
    slab(p, w, h, 0x9fb3c8);
    p.round(0x5a6075, 6, 10, 18, 22, 2);
    for (let y = 13; y < 30; y += 3) p.rect(0x8a92a8, 8, y, 14, 1);
    p.round(0x3aa37a, 26, 12, 10, 10, 5);
    p.round(0xfbf8f1, 29, 14, 4, 6, 1);
    p.round(0x3aa37a, 30, 15, 2, 4, 0.5);
  });
  // Puente ferroviario de Pacífico: cruza la avenida por arriba.
  makeTexture(scene, 'over_railBridge', 224, 30, (p, w, h) => {
    p.alpha(0.25, () => p.rect(0x10121c, 0, h - 5, w, 5));
    p.round(0x7a6250, 0, 0, w, h - 4, 2);
    p.rect(0x9a8270, 0, 5, w, 2);
    p.rect(0x9a8270, 0, h - 11, w, 2);
    for (let x = 0; x < w; x += 6) p.round(0x5a4636, x, 8, 3, h - 20, 1);
    for (let x = 0; x < w; x += 24) p.rect(0xb6bfcc, x, 0, 2, h - 4);
  });
  // Arco del Barrio Chino.
  makeTexture(scene, 'over_chinaArch', 224, 22, (p, w, h) => {
    p.alpha(0.25, () => p.rect(0x10121c, 40, h - 3, w - 80, 3));
    p.round(0xd94a3a, 36, 2, w - 72, h - 5, 3);
    p.rect(0xf6c453, 38, 5, w - 76, 2);
    p.rect(0xf6c453, 38, h - 8, w - 76, 1);
    p.round(0xb73a2e, 30, 0, 12, h, 3);
    p.round(0xb73a2e, w - 42, 0, 12, h, 3);
    p.round(0x3aa37a, 100, 6, 24, 8, 2);
    p.round(0xf6c453, 102, 8, 20, 4, 1);
  });
  // Puente Saavedra (General Paz).
  makeTexture(scene, 'over_highwayBridge', 224, 46, (p, w, h) => {
    p.alpha(0.25, () => p.rect(0x10121c, 0, h - 6, w, 6));
    p.round(0x8a90a0, 0, 0, w, h - 5, 2);
    p.rect(0xaab0c0, 0, 0, w, 3);
    p.rect(0x6f7486, 0, 18, w, 1);
    for (let x = 0; x < w; x += 14) p.round(palette.laneWhite, x, 10, 7, 1.2, 0.6);
    for (let x = 4; x < w; x += 14) p.round(palette.laneWhite, x, 26, 7, 1.2, 0.6);
    p.rect(0x6f7486, 0, h - 8, w, 1);
  });
}
