import { makeTexture, shade, palette } from './pixelCanvas.js';

// Texturas de los tramos fuera de la ciudad, vistas desde arriba: ruta de cuatro carriles,
// colectora de autopista, barrios de casas con jardín, pueblos de locales bajos, galpones y campos.
// Todas de 40 px de ancho para la franja de edificios, como las terrazas de la ciudad.

const grass = 0x5f9e4b;
const grassDark = 0x4a8040;
const grassLight = 0x77b45a;
const terracotta = [0xb7563f, 0xa44a36, 0xc0674a];
const chapa = [0x9aa3ad, 0xb9c0c6, 0x7d8691];

export function makeZoneTextures(scene, rng) {
  makeGround(scene, rng);
  makeHouses(scene, rng);
  makeShops(scene, rng);
  makeGalpones(scene, rng);
  makeFields(scene, rng);
  makeRoadside(scene);
}

function makeGround(scene, rng) {
  // pasto con matas: banquina y terrenos
  makeTexture(scene, 'grassTile', 24, 16, (p) => {
    p.rect(grass, 0, 0, 24, 16);
    for (let i = 0; i < 10; i++) p.dot(rng.chance(0.5) ? grassDark : grassLight, rng.int(0, 23), rng.int(0, 15));
  });
  // vereda de barrio: baldosas angostas y franja de pasto
  makeTexture(scene, 'vergeTile', 24, 16, (p) => {
    p.rect(grass, 0, 0, 24, 16);
    p.rect(palette.sidewalk, 0, 0, 12, 16);
    p.rect(palette.sidewalkDark, 0, 7, 12, 1);
    p.rect(palette.sidewalkDark, 5, 0, 1, 7);
    p.dot(grassLight, 16, 4);
    p.dot(grassDark, 20, 11);
  });
  // banquina de ripio
  makeTexture(scene, 'gravelTile', 12, 16, (p) => {
    p.rect(0x8a8072, 0, 0, 12, 16);
    for (let i = 0; i < 14; i++) p.dot(rng.chance(0.5) ? 0x6f6659 : 0xa39885, rng.int(0, 11), rng.int(0, 15));
  });
  // nuestra mano de la ruta: dos carriles y banquina pavimentada donde para el colectivo
  makeTexture(scene, 'routeRoadTile', 96, 40, (p) => {
    p.rect(palette.asphalt, 0, 0, 64, 40);
    p.rect(0x4a4a54, 64, 0, 32, 40);
    for (let i = 0; i < 50; i++) p.dot(rng.chance(0.5) ? palette.asphaltDark : palette.asphaltLight, rng.int(0, 95), rng.int(0, 39));
    p.rect(palette.laneWhite, 31, 0, 2, 16);
    p.rect(palette.laneWhite, 63, 0, 2, 40);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
    for (let y = 4; y < 40; y += 10) p.rect(0x5a5a64, 70, y, 20, 1);
  });
  // mano contraria de la ruta: dos carriles con línea discontinua y borde blanco
  makeTexture(scene, 'oncomingTile', 52, 40, (p) => {
    p.rect(palette.asphaltDark, 0, 0, 52, 40);
    for (let i = 0; i < 30; i++) p.dot(rng.chance(0.5) ? palette.asphalt : 0x2a2a33, rng.int(0, 51), rng.int(0, 39));
    p.rect(palette.laneWhite, 25, 0, 2, 16);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
    p.rect(palette.laneWhite, 49, 0, 1, 40);
  });
  // autopista al costado de la colectora: carriles más claros
  makeTexture(scene, 'highwayTile', 52, 40, (p) => {
    p.rect(0x4a4a56, 0, 0, 52, 40);
    for (let i = 0; i < 30; i++) p.dot(rng.chance(0.5) ? 0x42424d : 0x55555f, rng.int(0, 51), rng.int(0, 39));
    p.rect(palette.laneWhite, 25, 0, 2, 20);
    p.rect(palette.laneYellow, 2, 0, 1, 40);
    p.rect(palette.laneWhite, 49, 0, 1, 40);
  });
  // cantero central con cordones
  makeTexture(scene, 'medianTile', 12, 16, (p) => {
    p.rect(grass, 0, 0, 12, 16);
    p.rect(palette.curb, 0, 0, 2, 16);
    p.rect(palette.curb, 10, 0, 2, 16);
    p.dot(grassLight, 5, 3);
    p.dot(grassDark, 7, 11);
  });
  // guardarraíl entre la autopista y la colectora
  makeTexture(scene, 'guardrailTile', 12, 16, (p) => {
    p.rect(grass, 0, 0, 12, 16);
    p.rect(palette.ink, 4, 0, 4, 16);
    p.rect(0xc4ccd4, 5, 0, 2, 16);
    p.rect(0x6f7680, 4, 6, 4, 2);
  });
}

// Casas de barrio con techo de tejas o de chapa, jardín, a veces pileta o auto en la entrada.
function makeHouses(scene, rng) {
  for (let i = 0; i < 8; i++) {
    const h = rng.int(40, 56);
    makeTexture(scene, `house${i}`, 40, h, (p, w) => {
      p.rect(grass, 0, 0, w, h);
      for (let k = 0; k < 8; k++) p.dot(rng.chance(0.5) ? grassDark : grassLight, rng.int(0, w - 1), rng.int(0, h - 1));
      // cerco al frente
      p.rect(0xe8e4d8, w - 2, 0, 1, h);
      // techo a dos aguas
      const tw = rng.int(20, 26);
      const th = rng.int(20, Math.min(28, h - 10));
      const tx = rng.int(4, 8);
      const ty = rng.int(3, h - th - 4);
      const tile = i % 3 === 2 ? chapa[i % 3] : terracotta[i % 3];
      p.rect(palette.ink, tx - 1, ty - 1, tw + 2, th + 2);
      p.rect(tile, tx, ty, tw, th);
      p.rect(shade(tile, -28), tx, ty + Math.floor(th / 2), tw, th - Math.floor(th / 2));
      p.rect(shade(tile, 22), tx, ty, tw, 1);
      for (let y = ty + 2; y < ty + th; y += 3) p.rect(shade(tile, y > ty + th / 2 ? -40 : -12), tx, y, tw, 1);
      p.rect(palette.ink, tx, ty + Math.floor(th / 2) - 1, tw, 1);
      // chimenea
      if (rng.chance(0.4)) p.rect(0x7d4a3a, tx + 3, ty + 3, 3, 3);
      const freeY = ty + th + 3 < h - 8 ? ty + th + 3 : ty - 10;
      if (rng.chance(0.3) && freeY > 1) {
        // pileta
        p.rect(palette.ink, tx + 2, freeY, 12, 7);
        p.rect(0x4fa3d8, tx + 3, freeY + 1, 10, 5);
        p.rect(0x9fd6f0, tx + 4, freeY + 2, 3, 1);
      } else if (freeY > 1) {
        // árbol del fondo
        p.disc(palette.treeDark, tx + 6, freeY + 4, 4);
        p.disc(palette.tree, tx + 5, freeY + 3, 2);
      }
      // entrada de auto
      p.rect(0xa39885, tx + tw + 2, ty + th - 8, w - tx - tw - 4, 6);
      if (rng.chance(0.5)) p.rect(rng.pick([0xd9482b, 0x2f6fd6, 0xe8e4d8, 0x3a3a46]), tx + tw + 3, ty + th - 7, 7, 4);
    });
  }
}

// Locales de pueblo: techos bajos de chapa o losa, toldos de colores hacia la vereda.
function makeShops(scene, rng) {
  const awnings = [0xd9482b, 0x2f9e5a, 0x2f6fd6, 0xf2c14e, 0xc94f7c, 0xe08a1e];
  for (let i = 0; i < 6; i++) {
    const h = rng.int(30, 44);
    makeTexture(scene, `lowShop${i}`, 40, h, (p, w) => {
      const roof = i % 2 ? 0xc9c2b8 : chapa[i % 3];
      p.rect(palette.ink, 0, 0, w, h);
      p.rect(roof, 1, 1, w - 2, h - 2);
      p.rect(shade(roof, 20), 1, 1, w - 2, 1);
      for (let y = 4; y < h - 4; y += 4) p.rect(shade(roof, -14), 1, y, w - 8, 1);
      // toldo a rayas del lado de la vereda
      const a = awnings[i % awnings.length];
      for (let y = 1; y < h - 1; y += 4) {
        p.rect(a, w - 7, y, 6, 2);
        p.rect(0xf4f1e8, w - 7, y + 2, 6, 2);
      }
      if (rng.chance(0.5)) {
        p.rect(palette.ink, 6, 6, 8, 6);
        p.rect(0xd6d9dc, 7, 7, 6, 4);
      }
    });
  }
}

// Galpones industriales: chapa acanalada, a veces con un camión en la playa.
function makeGalpones(scene, rng) {
  for (let i = 0; i < 3; i++) {
    const h = rng.int(56, 84);
    makeTexture(scene, `galpon${i}`, 40, h, (p, w) => {
      p.rect(0x8a8f99, 0, 0, w, h);
      const roof = chapa[i];
      p.rect(palette.ink, 2, 2, w - 10, h - 4);
      p.rect(roof, 3, 3, w - 12, h - 6);
      for (let x = 4; x < w - 9; x += 3) p.rect(shade(roof, -22), x, 3, 1, h - 6);
      p.rect(shade(roof, 30), 3, 3, w - 12, 1);
      p.rect(0x2f6fd6, 3, Math.floor(h / 2), w - 12, 2);
      // playa de maniobras con un camión
      if (rng.chance(0.6)) {
        const y = rng.int(6, h - 22);
        p.rect(palette.ink, w - 7, y, 6, 16);
        p.rect(0xe8e4d8, w - 6, y + 4, 4, 11);
        p.rect(palette.red, w - 6, y + 1, 4, 3);
      }
    });
  }
}

// Campos: cultivos en surcos, pasto con vacas o terreno con eucaliptos. Sin altura.
function makeFields(scene, rng) {
  const kinds = ['soy', 'wheat', 'pasture', 'plowed'];
  kinds.forEach((kind, i) => {
    const h = rng.int(80, 120);
    makeTexture(scene, `field${i}`, 40, h, (p, w) => {
      const base = { soy: 0x5f9e4b, wheat: 0xc9a94a, pasture: 0x6faa52, plowed: 0x7a5a3c }[kind];
      p.rect(base, 0, 0, w, h);
      if (kind !== 'pasture') {
        for (let x = 1; x < w; x += 3) p.rect(shade(base, kind === 'plowed' ? -22 : -18), x, 0, 1, h);
      } else {
        for (let k = 0; k < 14; k++) p.dot(rng.chance(0.5) ? grassDark : grassLight, rng.int(0, w - 1), rng.int(0, h - 1));
        for (let k = 0; k < rng.int(1, 3); k++) {
          const x = rng.int(4, w - 10);
          const y = rng.int(4, h - 8);
          p.rect(palette.ink, x, y, 6, 4);
          p.rect(0xf4f1e8, x + 1, y + 1, 4, 2);
          p.dot(palette.ink, x + 2, y + 1);
        }
      }
      // alambrado
      p.rect(0x6f5a3c, w - 1, 0, 1, h);
      for (let y = 2; y < h; y += 8) p.rect(0x4a3a28, w - 2, y, 2, 1);
    });
  });
  makeTexture(scene, 'treeTall', 20, 20, (p) => {
    p.disc(0x1c3a2a, 10, 11, 8);
    p.disc(0x3f6f5a, 10, 10, 7);
    p.disc(0x5a8f73, 8, 8, 4);
    p.dot(0x8fbfa0, 7, 6);
  });
}

// Lo que aparece al costado de la ruta: estación de servicio y cartel.
function makeRoadside(scene) {
  makeTexture(scene, 'gasStation', 40, 70, (p, w, h) => {
    p.rect(palette.asphalt, 0, 0, w, h);
    p.rect(palette.ink, 2, 10, 30, 36);
    p.rect(0xf4f1e8, 3, 11, 28, 34);
    p.rect(0x2f6fd6, 3, 11, 28, 3);
    p.rect(0x2f6fd6, 3, 42, 28, 3);
    for (let y = 18; y < 40; y += 10) {
      p.rect(palette.ink, 14, y, 6, 4);
      p.rect(palette.red, 15, y + 1, 4, 2);
    }
    p.rect(palette.ink, 4, 52, 26, 14);
    p.rect(0xd8d0c0, 5, 53, 24, 12);
    p.rect(palette.glass, 7, 55, 20, 3);
  });
  makeTexture(scene, 'billboard', 12, 30, (p) => {
    p.rect(palette.ink, 0, 0, 12, 30);
    p.rect(0xf2c14e, 1, 1, 10, 28);
    p.rect(palette.red, 3, 4, 6, 10);
    p.rect(0xf4f1e8, 3, 17, 6, 8);
  });
}
