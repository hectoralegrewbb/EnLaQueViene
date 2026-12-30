import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Colectivo de costado en estilo flat (garaje y pantalla de carga): mira a la derecha.
// Carrocería redondeada, franja de ventanillas, techo del color de la línea y ruedas aparte (giran).
export function makeBusSideTexture(scene, key, livery) {
  const w = 84;
  const h = 32;
  const body = livery.body;
  const glass = 0x3b4a66;
  makeTexture(scene, key, w, h, (p) => {
    // techo y equipo de aire
    p.round(livery.ac || shade(livery.roof, -16), 22, 0, 26, 3, [2, 2, 0, 0]);
    p.round(livery.roof, 1, 1.6, w - 4, 6, [6, 9, 0, 0]);
    // carrocería: arriba el color, la pollera apenas más oscura
    p.round(shade(body, -26), 0.5, 4, w - 1.5, h - 8.5, [6, 9, 3, 3]);
    p.round(body, 0.5, 4, w - 1.5, h - 11, [6, 9, 2, 2]);
    p.round(livery.roof, 1, 2.4, w - 3, 4.2, [6, 9, 0, 0]);
    // franja de ventanillas con parantes del color del colectivo
    p.round(glass, 3, 7.5, w - 18, 9, 2);
    for (let x = 4; x < w - 15; x += 9) p.round(mix(glass, 0xffffff, 0.08), x, 8.5, 7.4, 7, 1.5);
    p.poly(0x7f98b8, [5, 8.5, 8.5, 8.5, 6, 15.5, 4, 15.5]);
    p.poly(0x7f98b8, [41, 8.5, 43, 8.5, 41.5, 12, 40, 12]);
    // parabrisas y cartel de destino
    p.round(glass, w - 12.5, 5.5, 10, 13, [2, 6, 2, 2]);
    p.poly(0x7f98b8, [w - 10.5, 9, w - 7.5, 9, w - 9.5, 16, w - 11.5, 16]);
    p.round(0x2a2d3e, w - 12.5, 3.2, 10, 2.4, [1, 4, 0, 0]);
    p.round(0xffc94d, w - 11.5, 3.8, 7, 1.2, 0.6);
    // puertas: delantera y del medio
    p.round(shade(body, -40), w - 21, 7, 7, 17, 1.2);
    p.round(glass, w - 20, 8, 2.4, 13, 0.8);
    p.round(glass, w - 17.4, 8, 2.4, 13, 0.8);
    p.round(shade(body, -40), 38, 7, 7, 17, 1.2);
    p.round(glass, 39, 8, 2.4, 13, 0.8);
    p.round(glass, 41.6, 8, 2.4, 13, 0.8);
    // franja de la línea
    p.round(livery.stripe, 1, 18, w - 23, 2.4, 1.2);
    p.round(livery.stripe, w - 13.5, 18, 12, 2.4, 1.2);
    // paragolpes, faros y luces
    p.round(0xe6e8ee, w - 4.5, h - 10, 3.8, 2.5, 1);
    p.round(0xfff1b8, w - 3.2, 19.2, 2.4, 2.4, 1.2);
    p.round(0xf0584a, 0.8, 19, 1.8, 3, 0.8);
    // huecos de las ruedas
    [18, w - 26].forEach((x) => p.circle(shade(body, -60), x, h - 5, 6.4));
  });
  // ruedas: neumático oscuro y llanta clara con tuercas (dos cuadros iguales; se giran rotándolas)
  ['sideWheel0', 'sideWheel1'].forEach((wkey) => {
    makeTexture(scene, wkey, 12, 12, (p) => {
      p.circle(0x2f3242, 6, 6, 5.8);
      p.circle(0xeeeadf, 6, 6, 3.2);
      p.circle(0xc9c4b8, 6, 6, 1.6);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        p.circle(0x9a958a, 6 + Math.cos(a) * 2.3, 6 + Math.sin(a) * 2.3, 0.45);
      }
    });
  });
}

// Calle de costado: vereda, cordón y asfalto con línea punteada (se repite a lo ancho).
export function makeSideGroundTextures(scene) {
  makeTexture(scene, 'sideRoad', 32, 18, (p) => {
    p.rect(palette.curb, 0, 0, 32, 2);
    p.rect(palette.asphalt, 0, 2, 32, 16);
    p.round(palette.laneWhite, 4, 10, 12, 1.8, 0.9);
  }, { tile: true });
  makeTexture(scene, 'sideCity', 96, 48, (p) => {
    const tones = [0x323750, 0x3a4060, 0x2e3349];
    [[0, 22, 18], [18, 30, 14], [32, 18, 20], [52, 36, 16], [68, 26, 28]].forEach(([x, top, ww], i) => {
      p.round(tones[i % 3], x, 48 - top, ww, top + 2, [2, 2, 0, 0]);
      for (let wy = 48 - top + 3; wy < 46; wy += 5) {
        for (let wx = x + 2; wx < x + ww - 2; wx += 4) {
          if ((wx + wy) % 3) p.round((wx * 7 + wy) % 5 === 0 ? 0xffd88a : 0x4a5274, wx, wy, 2, 2.4, 0.5);
        }
      }
    });
  }, { tile: true });
}
