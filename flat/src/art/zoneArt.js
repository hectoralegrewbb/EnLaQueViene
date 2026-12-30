import { makeTexture, shade, mix, palette } from './pixelCanvas.js';
import { drawCanopy } from './cityArt.js';

// Texturas de los tramos fuera de la ciudad, vistas desde arriba y en flat: ruta de cuatro carriles,
// colectora de autopista, barrios de casas con jardín, pueblos de locales bajos, galpones y campos.
// Todas de 40 px de ancho para la franja de edificios, como las terrazas de la ciudad.

const grass = palette.grass;
const grassDark = palette.grassDark;
const grassLight = 0x95c97c;
const terracotta = [0xd9735a, 0xc9634e, 0xe08a66];
const chapa = [0xaab4c2, 0xc6ced8, 0x93a0b2];

export function makeZoneTextures(scene, rng) {
  makeGround(scene, rng);
  makeHouses(scene, rng);
  makeShops(scene, rng);
  makeGalpones(scene, rng);
  makeFields(scene, rng);
  makeRoadside(scene);
}

function tuft(p, x, y, color) {
  p.ellipse(color, x, y, 1.6, 0.9);
}

function makeGround(scene, rng) {
  // pasto con matas suaves
  makeTexture(scene, 'grassTile', 24, 16, (p) => {
    p.rect(grass, 0, 0, 24, 16);
    for (let i = 0; i < 4; i++) tuft(p, rng.int(2, 22), rng.int(2, 14), rng.chance(0.5) ? grassDark : grassLight);
  }, { tile: true });
  // vereda de barrio: baldosas angostas y franja de pasto
  makeTexture(scene, 'vergeTile', 24, 16, (p) => {
    p.rect(grass, 0, 0, 24, 16);
    p.rect(palette.sidewalk, 0, 0, 12, 16);
    p.round(mix(palette.sidewalk, 0xffffff, 0.12), 0.5, 0.5, 11, 6.5, 1);
    p.round(mix(palette.sidewalk, 0xffffff, 0.06), 0.5, 8.5, 11, 7, 1);
    tuft(p, 17, 4, grassLight);
    tuft(p, 20, 11, grassDark);
  }, { tile: true });
  // banquina de ripio
  makeTexture(scene, 'gravelTile', 12, 16, (p) => {
    p.rect(0xb0a493, 0, 0, 12, 16);
    for (let i = 0; i < 6; i++) p.circle(rng.chance(0.5) ? 0x9c907e : 0xc4b9a8, rng.int(1, 11), rng.int(1, 15), 0.7);
  }, { tile: true });
  // nuestra mano de la ruta: dos carriles y banquina pavimentada donde para el colectivo
  makeTexture(scene, 'routeRoadTile', 96, 40, (p) => {
    p.rect(palette.asphalt, 0, 0, 64, 40);
    p.rect(0x575c6b, 64, 0, 32, 40);
    p.round(palette.laneWhite, 31, 0, 2, 16, 1);
    p.rect(palette.laneWhite, 63, 0, 2, 40);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
    for (let y = 4; y < 40; y += 10) p.round(0x646979, 70, y, 20, 1, 0.5);
  }, { tile: true });
  // mano contraria de la ruta: dos carriles con línea discontinua y borde blanco
  makeTexture(scene, 'oncomingTile', 52, 40, (p) => {
    p.rect(palette.asphaltDark, 0, 0, 52, 40);
    p.round(palette.laneWhite, 25, 0, 2, 16, 1);
    p.rect(palette.laneWhite, 2, 0, 1, 40);
    p.rect(palette.laneWhite, 49, 0, 1, 40);
  }, { tile: true });
  // autopista al costado de la colectora: carriles más claros
  makeTexture(scene, 'highwayTile', 52, 40, (p) => {
    p.rect(0x565b6a, 0, 0, 52, 40);
    p.round(palette.laneWhite, 25, 0, 2, 20, 1);
    p.rect(palette.laneYellow, 2, 0, 1.2, 40);
    p.rect(palette.laneWhite, 49, 0, 1, 40);
  }, { tile: true });
  // cantero central con cordones
  makeTexture(scene, 'medianTile', 12, 16, (p) => {
    p.rect(grass, 0, 0, 12, 16);
    p.rect(palette.curb, 0, 0, 2, 16);
    p.rect(palette.curb, 10, 0, 2, 16);
    tuft(p, 5, 3, grassLight);
    tuft(p, 7, 11, grassDark);
  }, { tile: true });
  // guardarraíl entre la autopista y la colectora
  makeTexture(scene, 'guardrailTile', 12, 16, (p) => {
    p.rect(grass, 0, 0, 12, 16);
    p.round(0xd8dee8, 4.5, 0, 3, 16, 0);
    p.rect(0x9aa1b0, 7, 0, 0.8, 16);
    p.round(0x7a8194, 4, 6, 4, 2.2, 0.8);
  }, { tile: true });
}

// Casas de barrio con techo de tejas o de chapa, jardín, a veces pileta o auto en la entrada.
function makeHouses(scene, rng) {
  for (let i = 0; i < 8; i++) {
    const h = rng.int(40, 56);
    makeTexture(scene, `house${i}`, 40, h, (p, w) => {
      p.rect(grass, 0, 0, w, h);
      for (let k = 0; k < 4; k++) tuft(p, rng.int(2, w - 2), rng.int(2, h - 2), rng.chance(0.5) ? grassDark : grassLight);
      // cerco al frente
      p.rect(0xf3efe4, w - 2, 0, 1, h);
      // techo a dos aguas: mitad iluminada y mitad en sombra
      const tw = rng.int(20, 26);
      const th = rng.int(20, Math.min(28, h - 10));
      const tx = rng.int(4, 8);
      const ty = rng.int(3, h - th - 4);
      const tile = i % 3 === 2 ? chapa[i % 3] : terracotta[i % 3];
      const half = Math.floor(th / 2);
      p.shadow(tx + tw / 2 + 2, ty + th / 2 + 2, tw / 2 + 1, th / 2 + 1, 0.22);
      p.round(tile, tx, ty, tw, half + 0.5, [2, 2, 0, 0]);
      p.round(shade(tile, -30), tx, ty + half, tw, th - half, [0, 0, 2, 2]);
      p.rect(mix(tile, 0xffffff, 0.3), tx, ty + half - 0.6, tw, 0.9);
      if (rng.chance(0.4)) p.round(0x8a5a48, tx + 3, ty + 3, 3, 3, 0.6);
      const freeY = ty + th + 3 < h - 8 ? ty + th + 3 : ty - 10;
      if (rng.chance(0.3) && freeY > 1) {
        // pileta
        p.round(0xf3efe4, tx + 2, freeY, 12, 7, 2);
        p.round(0x5fb7e6, tx + 3, freeY + 1, 10, 5, 1.5);
        p.round(0xbfe6f6, tx + 4, freeY + 2, 3, 0.8, 0.4);
      } else if (freeY > 1) {
        drawCanopy(p, tx + 6, freeY + 4, 4);
      }
      // entrada de auto
      p.round(0xcbc0ae, tx + tw + 2, ty + th - 8, w - tx - tw - 4, 6, 1);
      if (rng.chance(0.5)) p.round(rng.pick([0xe0675a, 0x5b8fd9, 0xf3efe4, 0x6f7486]), tx + tw + 3, ty + th - 7, 7, 4, 1.4);
    });
  }
}

// Locales de pueblo: techos bajos de chapa o losa, toldos de colores hacia la vereda.
function makeShops(scene, rng) {
  const awnings = [0xe8604a, 0x3aa37a, 0x4a86d8, 0xf6c453, 0xd9628f, 0xf08a3c];
  for (let i = 0; i < 6; i++) {
    const h = rng.int(30, 44);
    makeTexture(scene, `lowShop${i}`, 40, h, (p, w) => {
      const roof = i % 2 ? 0xe0d9cb : chapa[i % 3];
      p.rect(shade(roof, -24), 0, 0, w, h);
      p.round(roof, 0.8, 0.8, w - 1.6, h - 2.4, 1.5);
      for (let y = 5; y < h - 4; y += 4) p.rect(shade(roof, -10), 2, y, w - 10, 0.8);
      // toldo a rayas del lado de la vereda
      const a = awnings[i % awnings.length];
      p.round(a, w - 8, 1, 7, h - 2.4, 1.5);
      for (let y = 3; y < h - 2; y += 4) p.rect(0xfbf8f1, w - 8, y, 7, 2);
      if (rng.chance(0.5)) {
        p.shadow(11, 10, 5, 3, 0.2);
        p.round(0xe4e8ef, 6, 6, 9, 6, 1.2);
        p.circle(0xb6bfcc, 9, 9, 2);
      }
    });
  }
}

// Galpones industriales: chapa acanalada, a veces con un camión en la playa.
function makeGalpones(scene, rng) {
  for (let i = 0; i < 3; i++) {
    const h = rng.int(56, 84);
    makeTexture(scene, `galpon${i}`, 40, h, (p, w) => {
      p.rect(0x9ca3b2, 0, 0, w, h);
      const roof = chapa[i];
      p.shadow(w / 2 - 2, h / 2 + 2, (w - 10) / 2, (h - 4) / 2, 0.2);
      p.round(roof, 2, 2, w - 10, h - 4, 2);
      for (let x = 5; x < w - 9; x += 3) p.rect(shade(roof, -14), x, 3, 0.8, h - 6);
      p.round(mix(roof, 0xffffff, 0.3), 3, 3, w - 12, 1.5, 0.7);
      p.rect(0x4a86d8, 2, Math.floor(h / 2), w - 10, 2);
      // playa de maniobras con un camión
      if (rng.chance(0.6)) {
        const y = rng.int(6, h - 22);
        p.round(0xf3efe4, w - 7, y + 4, 5, 12, 1);
        p.round(palette.red, w - 7, y, 5, 4, 1);
      }
    });
  }
}

// Campos: cultivos en surcos, pasto con vacas o terreno arado. Sin altura.
function makeFields(scene, rng) {
  const kinds = ['soy', 'wheat', 'pasture', 'plowed'];
  kinds.forEach((kind, i) => {
    const h = rng.int(80, 120);
    makeTexture(scene, `field${i}`, 40, h, (p, w) => {
      const base = { soy: 0x7fba6a, wheat: 0xe6c46a, pasture: 0x8cc474, plowed: 0xa07a58 }[kind];
      p.rect(base, 0, 0, w, h);
      if (kind !== 'pasture') {
        for (let x = 1.5; x < w; x += 3) p.round(shade(base, kind === 'plowed' ? -18 : -14), x, 0, 1.2, h, 0.6);
      } else {
        for (let k = 0; k < 6; k++) tuft(p, rng.int(2, w - 2), rng.int(2, h - 2), rng.chance(0.5) ? grassDark : grassLight);
        for (let k = 0; k < rng.int(1, 3); k++) {
          const x = rng.int(5, w - 10);
          const y = rng.int(5, h - 8);
          p.shadow(x + 3.5, y + 3, 3.5, 2, 0.2);
          p.round(0xfbf8f1, x, y, 6, 4, 1.6);
          p.circle(0x3f4458, x + 2, y + 1.8, 1);
          p.circle(0xf2b8a8, x + 6, y + 2, 1.1);
        }
      }
      // alambrado
      p.rect(0x8a6e4a, w - 1, 0, 0.8, h);
      for (let y = 2; y < h; y += 8) p.round(0x6a5236, w - 2, y, 2, 1, 0.4);
    });
  });
  makeTexture(scene, 'treeTall', 20, 20, (p) => drawCanopy(p, 9.5, 9.5, 8, { dark: 0x3a7a66, mid: 0x579a80, light: 0x8cc2a6 }));
}

// Lo que aparece al costado de la ruta: estación de servicio y cartel.
function makeRoadside(scene) {
  makeTexture(scene, 'gasStation', 40, 70, (p, w, h) => {
    p.rect(palette.asphalt, 0, 0, w, h);
    p.shadow(19, 30, 16, 19, 0.25);
    p.round(0xfbf8f1, 2, 10, 30, 36, 2);
    p.round(0x4a86d8, 2, 10, 30, 3.5, [2, 2, 0, 0]);
    p.round(0x4a86d8, 2, 42.5, 30, 3.5, [0, 0, 2, 2]);
    for (let y = 18; y < 40; y += 10) {
      p.round(0x5a6075, 14, y, 6, 4, 1);
      p.round(palette.red, 15, y + 1, 4, 2, 0.6);
    }
    p.round(0xe6dccb, 4, 52, 26, 14, 2);
    p.round(palette.glass, 7, 55, 20, 3, 1);
  });
  makeTexture(scene, 'billboard', 12, 30, (p) => {
    p.shadow(7, 16, 5, 14, 0.2);
    p.round(0xf6c453, 0.5, 0.5, 11, 29, 2);
    p.round(palette.red, 3, 4, 6, 10, 1.5);
    p.round(0xfbf8f1, 3, 17, 6, 8, 1.5);
  });
}
