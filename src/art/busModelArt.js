import { makeTexture, shade, palette } from './pixelCanvas.js';

// Colectivo en capas para el pseudo 3D ("sprite stacking"): cada capa es un corte horizontal
// del colectivo visto desde arriba, de las ruedas al techo. Apiladas y giradas dan volumen.
const W = 26;
const H = 66;

// Devuelve la lista de claves de textura, de abajo hacia arriba.
export function makeBusLayers(scene, line) {
  const id = line.id;
  const lv = line.livery;
  const body = lv.body;
  const dark = shade(body, -48);
  const keys = [];
  const layer = (name, draw, repeat = 1) => {
    const key = `busLayer_${id}_${name}`;
    makeTexture(scene, key, W, H, draw);
    for (let i = 0; i < repeat; i++) keys.push(key);
  };
  const wheels = (p, hub) => {
    [[9, 9], [47, 10]].forEach(([y, len]) => {
      p.rect(palette.ink, 0, y, 3, len);
      p.rect(palette.ink, W - 3, y, 3, len);
      if (hub) {
        p.rect(0x8a8f99, 0, y + Math.floor(len / 2) - 1, 1, 2);
        p.rect(0x8a8f99, W - 1, y + Math.floor(len / 2) - 1, 1, 2);
      }
    });
  };
  // Capas macizas (sin contorno en cada una, si no se ven rayas al apilarlas).
  const solid = (color) => (p) => p.pill(color, 0, 0, W, H);
  // ruedas y chasis
  layer('chassis', (p) => { p.rect(0x2b2834, 3, 4, W - 6, H - 8); wheels(p, false); }, 2);
  layer('hub', (p) => { p.rect(0x2b2834, 3, 4, W - 6, H - 8); wheels(p, true); }, 1);
  layer('chassisTop', (p) => { p.rect(0x2b2834, 2, 3, W - 4, H - 6); wheels(p, false); }, 1);
  // paragolpes y faros
  layer('bumper', (p) => {
    solid(shade(body, -60))(p);
    p.rect(0xfff3b0, 2, 0, 4, 1);
    p.rect(0xfff3b0, W - 6, 0, 4, 1);
    p.rect(0xe23b3b, 2, H - 1, 4, 1);
    p.rect(0xe23b3b, W - 6, H - 1, 4, 1);
  }, 2);
  // pollera con la franja de color de la línea
  layer('skirtLow', solid(shade(body, -22)), 1);
  layer('skirt', solid(body), 1);
  layer('stripe', solid(lv.stripe), 2);
  layer('skirtUp', (p) => {
    solid(body)(p);
    // puertas a la derecha (más oscuras)
    p.rect(dark, W - 1, 9, 1, 7);
    p.rect(dark, W - 1, 38, 1, 8);
  }, 2);
  // banda de ventanillas: vidrio con parantes del color de la línea
  layer('windows', (p) => {
    solid(palette.glass)(p);
    for (let y = 12; y < H - 6; y += 6) {
      p.rect(body, 0, y, 1, 1);
      p.rect(body, W - 1, y, 1, 1);
    }
    p.rect(body, 0, 6, 1, 2);
    p.rect(body, W - 1, 6, 1, 2);
    p.rect(palette.glassLight, 6, 0, 5, 1);
  }, 7);
  // cartel de destino adelante y techo
  layer('sign', (p) => {
    solid(body)(p);
    p.rect(palette.ink, 5, 0, W - 10, 1);
    p.rect(0xffb02e, 7, 0, W - 14, 1);
  }, 2);
  layer('roofEdge', solid(shade(lv.roof, -20)), 1);
  keys.push(`bus_${id}`);
  return keys;
}

// Colectivo de costado para la pantalla de carga: mira a la derecha. Las ruedas van aparte (giran).
export function makeBusSideTexture(scene, key, livery) {
  const w = 84;
  const h = 32;
  const body = livery.body;
  makeTexture(scene, key, w, h, (p) => {
    p.pill(palette.ink, 0, 0, w, h - 4);
    p.pill(body, 1, 1, w - 2, h - 6);
    p.rect(livery.roof, 2, 1, w - 4, 2);
    // ventanillas con parantes
    p.rect(palette.ink, 3, 5, w - 14, 9);
    for (let x = 4; x < w - 12; x += 9) p.rect(palette.glass, x, 6, 7, 7);
    p.rect(palette.glassLight, 5, 6, 2, 1);
    // parabrisas y cartel
    p.rect(palette.ink, w - 10, 3, 9, 13);
    p.rect(palette.glass, w - 9, 6, 7, 9);
    p.rect(palette.glassLight, w - 8, 7, 1, 3);
    p.rect(0xffb02e, w - 9, 4, 7, 1);
    // puerta delantera
    p.rect(shade(body, -48), w - 19, 5, 7, 18);
    p.rect(palette.glass, w - 18, 6, 5, 8);
    // franja y paragolpes
    p.rect(livery.stripe, 2, 16, w - 4, 2);
    p.rect(shade(body, -48), 1, h - 8, w - 2, 3);
    p.rect(0xfff3b0, w - 2, h - 9, 1, 2);
    p.rect(0xe23b3b, 0, h - 9, 1, 2);
    // huecos de las ruedas
    [18, w - 26].forEach((x) => p.rect(palette.ink, x - 6, h - 10, 13, 6));
  });
  // dos cuadros de la rueda (rayos derechos y cruzados): alternarlos la hace girar sin rotar píxeles
  [['sideWheel0', 0], ['sideWheel1', 1]].forEach(([wkey, frame]) => {
    makeTexture(scene, wkey, 12, 12, (p) => {
      p.disc(palette.ink, 6, 6, 5);
      p.disc(0x5a5470, 6, 6, 3);
      p.disc(0x8a8f99, 6, 6, 1);
      if (frame === 0) {
        p.rect(palette.ink, 6, 3, 1, 1);
        p.rect(palette.ink, 6, 9, 1, 1);
        p.rect(palette.ink, 3, 6, 1, 1);
        p.rect(palette.ink, 9, 6, 1, 1);
      } else {
        p.rect(palette.ink, 4, 4, 1, 1);
        p.rect(palette.ink, 8, 8, 1, 1);
        p.rect(palette.ink, 4, 8, 1, 1);
        p.rect(palette.ink, 8, 4, 1, 1);
      }
    });
  });
}

// Calle de costado: vereda, cordón y asfalto con línea punteada (se repite a lo ancho).
export function makeSideGroundTextures(scene) {
  makeTexture(scene, 'sideRoad', 32, 18, (p) => {
    p.rect(palette.curb, 0, 0, 32, 2);
    p.rect(palette.asphalt, 0, 2, 32, 16);
    p.rect(palette.asphaltLight, 0, 2, 32, 1);
    p.rect(palette.laneWhite, 4, 10, 12, 2);
    p.rect(palette.asphaltDark, 22, 14, 3, 1);
  });
  makeTexture(scene, 'sideCity', 96, 48, (p) => {
    const tones = [0x2b2838, 0x332f44, 0x272435];
    [[0, 22, 18], [18, 30, 14], [32, 18, 20], [52, 36, 16], [68, 26, 28]].forEach(([x, top, ww], i) => {
      p.rect(tones[i % 3], x, 48 - top, ww, top);
      for (let wy = 48 - top + 3; wy < 46; wy += 5) {
        for (let wx = x + 2; wx < x + ww - 2; wx += 4) if ((wx + wy) % 3) p.rect(0x4a4560, wx, wy, 2, 2);
      }
    });
  });
}
