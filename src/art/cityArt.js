import { makeTexture, shade, palette } from './pixelCanvas.js';

// Calle, vereda, terrazas porteñas y los lugares reales del recorrido, vistos desde arriba.
export function makeCityTextures(scene, rng) {
  makeRoad(scene, rng);
  makeSidewalk(scene);
  makeRoofs(scene, rng);
  makeStreetProps(scene);
  makePlaces(scene, rng);
}

function makeRoad(scene, rng) {
  makeTexture(scene, 'roadTile', 96, 40, (p) => {
    p.rect(palette.asphalt, 0, 0, 96, 40);
    for (let i = 0; i < 60; i++) {
      p.dot(rng.chance(0.5) ? palette.asphaltDark : palette.asphaltLight, rng.int(0, 95), rng.int(0, 39));
    }
    // líneas de carril discontinuas
    p.rect(palette.laneWhite, 31, 0, 2, 16);
    p.rect(palette.laneWhite, 63, 0, 2, 16);
    // carril exclusivo: borde amarillo a la derecha
    p.rect(palette.laneYellow, 93, 0, 1, 40);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
  });
  makeTexture(scene, 'zebra', 96, 12, (p) => {
    for (let x = 4; x < 92; x += 8) p.rect(palette.laneWhite, x, 0, 5, 12);
  });
  makeTexture(scene, 'stopLine', 96, 2, (p) => p.rect(palette.laneWhite, 0, 0, 96, 2));
  makeTexture(scene, 'busBox', 30, 80, (p) => {
    p.frame(palette.laneYellow, 0, 0, 30, 80);
    for (let y = 4; y < 78; y += 8) p.rect(palette.laneYellow, 2, y, 26, 1);
    p.rect(palette.asphalt, 2, 30, 26, 20);
  });
}

function makeSidewalk(scene) {
  makeTexture(scene, 'sidewalkTile', 24, 16, (p) => {
    p.rect(palette.sidewalk, 0, 0, 24, 16);
    p.rect(palette.sidewalkDark, 0, 7, 24, 1);
    p.rect(palette.sidewalkDark, 11, 0, 1, 7);
    p.rect(palette.sidewalkDark, 5, 8, 1, 8);
    p.rect(palette.sidewalkDark, 17, 8, 1, 8);
  });
  makeTexture(scene, 'curbTile', 2, 16, (p) => {
    p.rect(palette.curb, 0, 0, 2, 16);
    p.rect(shade(palette.curb, -40), 0, 15, 2, 1);
  });
}

function makeRoofs(scene, rng) {
  for (let i = 0; i < 10; i++) {
    const h = rng.int(44, 80);
    makeTexture(scene, `roof${i}`, 40, h, (p, w) => {
      const base = palette.roofs[i % palette.roofs.length];
      p.rect(palette.ink, 0, 0, w, h);
      p.rect(base, 1, 1, w - 2, h - 2);
      p.rect(shade(base, 25), 1, 1, w - 2, 1);
      p.rect(shade(base, -30), 1, h - 2, w - 2, 1);
      // medianeras
      p.rect(shade(base, -40), 1, Math.floor(h / 2), w - 2, 1);
      // tanque de agua, aire acondicionado, claraboyas o terraza
      const style = i % 4;
      if (style === 0) {
        p.disc(palette.ink, 12, 12, 5);
        p.disc(0x9aa3ad, 12, 12, 4);
        p.disc(0xc4ccd4, 11, 11, 1);
      } else if (style === 1) {
        p.rect(palette.ink, 24, 8, 9, 6);
        p.rect(0xd6d9dc, 25, 9, 7, 4);
        p.rect(0x9aa3ad, 26, 10, 5, 1);
        p.rect(palette.ink, 6, h - 16, 9, 6);
        p.rect(0xd6d9dc, 7, h - 15, 7, 4);
      } else if (style === 2) {
        for (let y = 6; y < h - 10; y += 9) {
          p.rect(palette.glass, 8, y, 10, 5);
          p.rect(palette.glassLight, 9, y + 1, 3, 1);
        }
        p.disc(palette.ink, 30, h - 12, 4);
        p.disc(0x9aa3ad, 30, h - 12, 3);
      } else {
        p.rect(0xb7563f, 4, 4, w - 8, 14);
        for (let x = 6; x < w - 6; x += 4) p.rect(shade(0xb7563f, -25), x, 4, 1, 14);
        p.disc(palette.treeDark, 10, h - 12, 4);
        p.disc(palette.treeLight, 9, h - 13, 2);
        p.rect(0xe8e4d8, 22, h - 16, 10, 1);
      }
      if (rng.chance(0.4)) {
        p.rect(0x5c3b2a, w - 6, 4, 2, 2);
        p.rect(0x8a8f99, w - 6, 3, 2, 1);
      }
    });
  }
}

function makeStreetProps(scene) {
  makeTexture(scene, 'tree', 20, 20, (p) => {
    p.disc(0x1c3a1c, 10, 11, 9);
    p.disc(palette.treeDark, 10, 10, 8);
    p.disc(palette.tree, 9, 9, 6);
    p.disc(palette.treeLight, 7, 7, 3);
    p.dot(0x8fcf6a, 6, 6);
  });
  makeTexture(scene, 'stopPole', 8, 16, (p) => {
    p.rect(palette.ink, 3, 0, 2, 16);
    p.rect(palette.ink, 0, 0, 8, 7);
    p.rect(palette.blue, 1, 1, 6, 5);
    p.rect(palette.white, 2, 2, 4, 1);
    p.rect(palette.white, 2, 4, 3, 1);
  });
  makeTexture(scene, 'shelter', 14, 34, (p) => {
    p.rect(palette.ink, 0, 0, 14, 34);
    p.rect(0x8fb3c9, 1, 1, 12, 32);
    p.rect(0xb7d2e2, 2, 2, 4, 30);
    p.rect(palette.blue, 1, 1, 12, 3);
  });
  makeTexture(scene, 'lamp', 6, 6, (p) => {
    p.disc(palette.ink, 3, 3, 2);
    p.dot(0xfff3b0, 3, 3);
  });
}

// Lugares reales. Cada uno es una textura de 40 px de ancho para la franja de edificios,
// salvo los que cruzan la avenida (puentes y arco), que miden todo el ancho del mundo.
function makePlaces(scene, rng) {
  makeTexture(scene, 'place_station', 40, 150, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xb08a5a, 1, 1, w - 2, h - 2);
    for (let y = 30; y < h - 6; y += 14) {
      p.rect(0x5a6a80, 4, y, w - 8, 9);
      p.rect(0x8fa6c2, 5, y + 1, w - 10, 2);
    }
    // torre del reloj
    p.rect(palette.ink, 10, 4, 20, 20);
    p.rect(0xd8c7a0, 11, 5, 18, 18);
    p.disc(palette.ink, 20, 14, 6);
    p.disc(palette.white, 20, 14, 5);
    p.rect(palette.ink, 20, 10, 1, 4);
    p.rect(palette.ink, 20, 14, 3, 1);
  });
  makeTexture(scene, 'place_congreso', 40, 110, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xd8cfb8, 1, 1, w - 2, h - 2);
    p.rect(0xbfb59c, 4, 6, w - 8, h - 12);
    p.disc(palette.ink, 20, 55, 15);
    p.disc(0x4f9a7a, 20, 55, 14);
    p.disc(0x6fbf9a, 18, 52, 8);
    p.disc(0xd8b040, 20, 55, 3);
    p.rect(palette.ink, 19, 38, 2, 34);
  });
  makeTexture(scene, 'place_molino', 40, 64, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xcab78f, 1, 1, w - 2, h - 2);
    p.disc(palette.ink, 26, 22, 8);
    p.disc(0x6a8f9a, 26, 22, 7);
    // aspas del molino
    for (let i = -9; i <= 9; i++) {
      p.dot(0x5a3a22, 26 + i, 22 + i);
      p.dot(0x5a3a22, 26 + i, 22 - i);
    }
    p.disc(0xd8b040, 26, 22, 2);
  });
  makeTexture(scene, 'place_theater', 40, 72, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0x7d4a6a, 1, 1, w - 2, h - 2);
    p.rect(0x5e3550, 4, 6, w - 12, h - 12);
    p.rect(0xd9482b, w - 6, 4, 5, h - 8);
    for (let y = 6; y < h - 6; y += 4) p.dot(0xfff3b0, w - 4, y);
  });
  makeTexture(scene, 'place_pizzeria', 40, 44, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xa45a4a, 1, 1, w - 2, h - 2);
    for (let y = 3; y < h - 3; y += 4) {
      p.rect(0xd9482b, 1, y, 6, 2);
      p.rect(palette.white, 1, y + 2, 6, 2);
    }
    p.disc(palette.ink, 24, 22, 7);
    p.disc(0xf2c14e, 24, 22, 6);
    p.dot(0xd9482b, 22, 20); p.dot(0xd9482b, 26, 24); p.dot(0xd9482b, 25, 19);
  });
  makeTexture(scene, 'place_kiosco', 40, 26, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0x8a8f99, 1, 1, w - 2, h - 2);
    const colors = [0xd9482b, 0xf2c14e, 0x2f6fd6, 0x1f8a5b];
    for (let y = 2; y < h - 2; y += 3) p.rect(colors[(y / 3) % 4 | 0], 1, y, 6, 2);
    p.rect(palette.yellow, 12, 6, 20, 12);
    p.rect(palette.ink, 14, 10, 16, 1);
    p.rect(palette.ink, 14, 13, 12, 1);
  });
  makeTexture(scene, 'place_hospital', 40, 120, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xe8e4d8, 1, 1, w - 2, h - 2);
    p.rect(0xcfc8b8, 4, 4, w - 8, h - 8);
    p.rect(palette.red, 16, 18, 8, 22);
    p.rect(palette.red, 9, 25, 22, 8);
    p.disc(palette.ink, 20, 82, 12);
    p.disc(0x5a5a66, 20, 82, 11);
    p.rect(palette.white, 16, 76, 2, 12);
    p.rect(palette.white, 22, 76, 2, 12);
    p.rect(palette.white, 16, 81, 8, 2);
  });
  makeTexture(scene, 'place_park', 40, 110, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    for (let i = 0; i < 50; i++) p.dot(palette.grassDark, rng.int(0, w - 1), rng.int(0, h - 1));
    p.rect(0xd8c7a0, 18, 0, 4, h);
    p.rect(0xd8c7a0, 0, 52, w, 4);
    p.disc(0xd8c7a0, 20, 54, 7);
    p.disc(0x8fb3c9, 20, 54, 4);
  });
  makeTexture(scene, 'place_ecoparque', 40, 140, (p, w, h) => {
    p.rect(palette.grassDark, 0, 0, w, h);
    p.disc(0x4f8fb8, 20, 70, 12);
    p.disc(0x7ab3d6, 18, 67, 5);
    p.rect(palette.ink, w - 4, 0, 3, h);
    p.rect(0x8a6a3a, w - 3, 0, 1, h);
    p.rect(0xd8c7a0, w - 8, 60, 8, 20);
  });
  makeTexture(scene, 'place_botanico', 40, 120, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    p.rect(palette.ink, 6, 40, 26, 30);
    p.rect(0x9fd0d8, 7, 41, 24, 28);
    for (let x = 9; x < 31; x += 4) p.rect(0xe8f4f6, x, 41, 1, 28);
  });
  makeTexture(scene, 'place_rural', 40, 80, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xb7563f, 1, 1, w - 2, h - 2);
    for (let y = 4; y < h - 4; y += 3) p.rect(shade(0xb7563f, -20), 1, y, w - 2, 1);
    p.rect(palette.white, 6, 10, 1, 8); p.rect(palette.blue, 7, 10, 4, 3);
    p.rect(palette.white, 6, 50, 1, 8); p.rect(palette.blue, 7, 50, 4, 3);
  });
  makeTexture(scene, 'place_shop', 40, 52, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0x8e7b6b, 1, 1, w - 2, h - 2);
    const colors = [0x1f8a5b, 0xd9482b, 0x2f6fd6];
    for (let i = 0; i < 3; i++) {
      const y = 2 + i * 16;
      for (let s = 0; s < 6; s += 2) p.rect(colors[i], w - 8, y + s * 2, 7, 2);
      p.rect(palette.white, w - 8, y + 2, 7, 2);
    }
  });
  makeTexture(scene, 'place_barrancas', 40, 120, (p, w, h) => {
    p.rect(palette.grass, 0, 0, w, h);
    for (let y = 0; y < h; y += 6) p.rect(palette.grassDark, 0, y, w, 1);
    // glorieta
    p.disc(palette.ink, 20, 60, 10);
    p.disc(0xe8e4d8, 20, 60, 9);
    p.disc(0xa45a4a, 20, 60, 6);
    p.disc(0xd8b040, 20, 60, 1);
    // réplica chica de la Estatua de la Libertad
    p.rect(palette.ink, 9, 92, 5, 5);
    p.rect(0x8a8f99, 10, 93, 3, 3);
    p.disc(0x6fbfa0, 11, 90, 2);
    p.rect(0x6fbfa0, 13, 86, 1, 3);
    p.dot(0xf2c14e, 13, 85);
  });
  // Cementerio de la Recoleta: grilla de mausoleos con techos y cruces.
  makeTexture(scene, 'place_cementerio', 40, 140, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xcfc8b8, 1, 1, w - 2, h - 2);
    for (let y = 4; y < h - 8; y += 12) {
      p.rect(0xb7b0a0, 1, y + 9, w - 2, 2);
      for (let x = 3; x < w - 8; x += 9) {
        const tone = [0xe8e4d8, 0xa39885, 0x8a8f99, 0xd8c7a0][(x + y) % 4];
        p.rect(palette.ink, x, y, 7, 8);
        p.rect(tone, x + 1, y + 1, 5, 6);
        p.rect(shade(tone, -30), x + 1, y + 1, 5, 1);
        if ((x + y) % 3 === 0) { p.rect(palette.ink, x + 3, y - 2, 1, 3); p.rect(palette.ink, x + 2, y - 1, 3, 1); }
      }
    }
  });
  // Basílica del Pilar: iglesia blanca colonial con campanario.
  makeTexture(scene, 'place_basilica', 40, 90, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0xf4f1e8, 1, 1, w - 2, h - 2);
    p.rect(0xb7563f, 6, 20, w - 18, h - 28);
    for (let y = 22; y < h - 8; y += 3) p.rect(shade(0xb7563f, -20), 6, y, w - 18, 1);
    p.rect(palette.ink, w - 14, 6, 11, 14);
    p.rect(0xe8e4d8, w - 13, 7, 9, 12);
    p.disc(0x4f9a7a, w - 9, 12, 3);
    p.rect(palette.ink, w - 9, 2, 1, 5);
    p.rect(palette.ink, w - 11, 3, 5, 1);
  });
  makeTexture(scene, 'place_subte', 40, 40, (p, w, h) => {
    p.rect(palette.ink, 0, 0, w, h);
    p.rect(0x8a8f99, 1, 1, w - 2, h - 2);
    p.rect(palette.ink, 6, 10, 18, 22);
    p.rect(0x5a5a66, 7, 11, 16, 20);
    for (let y = 12; y < 30; y += 3) p.rect(0x8a8f99, 8, y, 14, 1);
    p.rect(0x1f8a5b, 26, 12, 10, 10);
    p.rect(palette.white, 29, 14, 4, 6);
    p.rect(0x1f8a5b, 30, 15, 2, 4);
  });
  // Puente ferroviario de Pacífico: cruza la avenida por arriba.
  makeTexture(scene, 'over_railBridge', 224, 30, (p, w, h) => {
    p.rect(0x000000, 0, h - 4, w, 4);
    p.rect(palette.ink, 0, 0, w, h - 4);
    p.rect(0x5a4a3a, 0, 2, w, h - 8);
    p.rect(0x8a7a6a, 0, 6, w, 2);
    p.rect(0x8a7a6a, 0, h - 12, w, 2);
    for (let x = 0; x < w; x += 6) p.rect(0x3a2a1a, x, 8, 3, h - 20);
    for (let x = 0; x < w; x += 24) p.rect(0x9aa3ad, x, 0, 2, h - 4);
  });
  // Arco del Barrio Chino.
  makeTexture(scene, 'over_chinaArch', 224, 22, (p, w, h) => {
    p.rect(0x000000, 40, h - 3, w - 80, 3);
    p.rect(palette.ink, 36, 2, w - 72, h - 5);
    p.rect(0xc2302a, 37, 3, w - 74, h - 7);
    p.rect(0xd8b040, 37, 5, w - 74, 2);
    p.rect(0xd8b040, 37, h - 8, w - 74, 1);
    p.rect(palette.ink, 30, 0, 12, h);
    p.rect(0xc2302a, 31, 1, 10, h - 2);
    p.rect(palette.ink, w - 42, 0, 12, h);
    p.rect(0xc2302a, w - 41, 1, 10, h - 2);
    p.rect(0x1f8a5b, 100, 6, 24, 8);
    p.rect(0xd8b040, 102, 8, 20, 4);
  });
  // Puente Saavedra (General Paz).
  makeTexture(scene, 'over_highwayBridge', 224, 46, (p, w, h) => {
    p.rect(0x000000, 0, h - 5, w, 5);
    p.rect(palette.ink, 0, 0, w, h - 5);
    p.rect(0x7a7a84, 0, 2, w, h - 9);
    p.rect(0x9a9aa4, 0, 2, w, 2);
    p.rect(0x5a5a66, 0, 18, w, 1);
    for (let x = 0; x < w; x += 14) p.rect(palette.laneWhite, x, 10, 7, 1);
    for (let x = 4; x < w; x += 14) p.rect(palette.laneWhite, x, 26, 7, 1);
    p.rect(0x5a5a66, 0, h - 8, w, 1);
  });
}
