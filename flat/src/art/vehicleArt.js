import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Vehículos vistos desde arriba en estilo flat, el frente mira hacia arriba (y = 0).
// Sin contornos: el volumen sale de dos o tres tonos del mismo color.

export function makeBusTexture(scene, key, livery) {
  const w = 26;
  const h = 66;
  makeTexture(scene, key, w, h, (p) => {
    const body = livery.body;
    const roof = livery.roof;
    // carrocería con el costado un poco más oscuro
    p.round(shade(body, -34), 0.5, 0.5, w - 1, h - 1, 5);
    p.round(body, 1.5, 1, w - 3, h - 2.5, 4.5);
    // franja lateral de color a lo largo de cada costado
    p.round(livery.stripe, 1.5, 13, 2.2, h - 22, 1);
    p.round(livery.stripe, w - 3.7, 13, 2.2, h - 22, 1);
    // parabrisas y cartel de destino
    p.round(palette.glass, 3, 2.2, w - 6, 5.5, [3, 3, 1, 1]);
    p.poly(palette.glassLight, [5, 3, 10, 3, 7, 7, 4.5, 7]);
    p.round(0x2a2d3e, 6, 7.2, w - 12, 2.6, 1);
    p.round(0xffc94d, 7, 7.9, w - 14, 1.2, 0.6);
    // techo y equipo de aire
    p.round(roof, 3.5, 11, w - 7, h - 17, 3);
    p.rect(mix(roof, 0xffffff, 0.25), 4.5, 11.5, w - 9, 1);
    const ac = livery.ac || shade(roof, -18);
    p.round(shade(ac, -26), 6.5, 17, w - 13, 11, 2.5);
    p.round(ac, 7, 17, w - 14, 9.8, 2.2);
    for (let y = 19; y < 26; y += 2.4) p.round(shade(ac, -24), 9, y, w - 18, 0.9, 0.4);
    p.round(shade(roof, -14), 9, 36, w - 18, 6, 1.5);
    p.round(shade(roof, -14), 9, 48, w - 18, 6, 1.5);
    // ventanillas laterales (se asoman al costado)
    for (let y = 13.5; y < h - 9; y += 6) {
      p.round(palette.glass, 1.2, y, 1.4, 4.4, 0.6);
      p.round(palette.glass, w - 2.6, y, 1.4, 4.4, 0.6);
    }
    // puertas del lado derecho
    p.rect(shade(body, -60), w - 2, 9, 1, 7);
    p.rect(shade(body, -60), w - 2, 38, 1, 8);
    // luces delanteras y traseras
    p.round(0xfff1b8, 2.5, 0.8, 4, 1.4, 0.7);
    p.round(0xfff1b8, w - 6.5, 0.8, 4, 1.4, 0.7);
    p.round(0xf0584a, 2.5, h - 2.2, 4, 1.4, 0.7);
    p.round(0xf0584a, w - 6.5, h - 2.2, 4, 1.4, 0.7);
    // espejos
    p.round(0x2a2d3e, -0.2, 5.5, 1.6, 2.6, 0.7);
    p.round(0x2a2d3e, w - 1.4, 5.5, 1.6, 2.6, 0.7);
  });
}

// Puertas abiertas: dos franjas claras a la derecha del colectivo.
export function makeDoorTexture(scene) {
  makeTexture(scene, 'busDoors', 6, 66, (p) => {
    p.round(0xfff1b8, 0, 9, 3, 7, 1);
    p.round(0xfff1b8, 0, 38, 3, 8, 1);
    p.round(0x2a2d3e, 3, 9, 1, 7, 0.5);
    p.round(0x2a2d3e, 3, 38, 1, 8, 0.5);
  });
}

// Luz de freno y de giro, se superponen al colectivo.
export function makeLightTextures(scene) {
  makeTexture(scene, 'brakeGlow', 26, 6, (p) => {
    p.alpha(0.35, () => {
      p.ellipse(0xff6a5a, 4.5, 3, 4.5, 2.8);
      p.ellipse(0xff6a5a, 21.5, 3, 4.5, 2.8);
    });
    p.round(0xff6a5a, 2, 2, 5, 2, 1);
    p.round(0xff6a5a, 19, 2, 5, 2, 1);
  });
  makeTexture(scene, 'blinker', 4, 4, (p) => {
    p.circle(0xffb84d, 2, 2, 1.6);
  });
  // Humo del escape: una nube redonda que se agranda y se desvanece.
  makeTexture(scene, 'puff', 10, 10, (p) => {
    p.circle(0xd6d8de, 5, 5, 4.6);
    p.circle(0xeceef2, 4, 4, 2.8);
  });
}

function drawCar(p, w, h, body, roof, extra) {
  p.round(shade(body, -36), 0.5, 0.5, w - 1, h - 1, 4);
  p.round(body, 1.2, 0.8, w - 2.4, h - 2, 3.5);
  // capó con brillo
  p.round(mix(body, 0xffffff, 0.18), 2.5, 2, w - 5, 4, 2);
  // parabrisas, techo y luneta
  p.round(palette.glass, 2, 7, w - 4, 4.2, [2, 2, 0.5, 0.5]);
  p.poly(palette.glassLight, [3.5, 7.6, 6.5, 7.6, 5, 10.6, 3, 10.6]);
  p.round(roof, 2.2, 11, w - 4.4, h - 19, 1.5);
  p.round(palette.glass, 2, h - 8, w - 4, 3.2, [0.5, 0.5, 2, 2]);
  p.round(0xfff1b8, 2, 0.6, 2.6, 1.2, 0.6);
  p.round(0xfff1b8, w - 4.6, 0.6, 2.6, 1.2, 0.6);
  p.round(0xf0584a, 2, h - 1.8, 2.6, 1.2, 0.6);
  p.round(0xf0584a, w - 4.6, h - 1.8, 2.6, 1.2, 0.6);
  if (extra) extra(p);
}

export function makeTrafficTextures(scene) {
  const carColors = [0xe0675a, 0x5b8fd9, 0xf3efe4, 0x6f7486, 0x7fbf6a, 0xf0b84a, 0x9a7ad0, 0x3f4458];
  carColors.forEach((color, index) => {
    makeTexture(scene, `car${index}`, 16, 28, (p, w, h) => drawCar(p, w, h, color, shade(color, -22)));
  });
  // Taxi porteño: negro con techo amarillo y su cartelito.
  makeTexture(scene, 'taxi', 16, 28, (p, w, h) => drawCar(p, w, h, 0x2f3242, 0xf6c453, (pp) => {
    pp.round(0x2a2d3e, 5, 13.5, 6, 2.4, 1);
    pp.round(0xfff1b8, 5.8, 14.1, 4.4, 1.2, 0.6);
  }));
  // Camioneta de reparto con franja roja.
  makeTexture(scene, 'van', 18, 36, (p, w, h) => {
    p.round(0xcfc8ba, 0.5, 0.5, w - 1, h - 1, 4);
    p.round(0xf3efe4, 1.2, 0.8, w - 2.4, h - 2, 3.5);
    p.round(palette.glass, 2, 3, w - 4, 4.2, [2, 2, 0.5, 0.5]);
    p.round(0xe2dccf, 2.5, 9, w - 5, h - 12, 2);
    p.rect(0xe8604a, 2.5, 16, w - 5, 2.2);
    p.round(0xf0584a, 2, h - 1.8, 3, 1.2, 0.6);
    p.round(0xf0584a, w - 5, h - 1.8, 3, 1.2, 0.6);
  });
  // Moto con casco naranja.
  makeTexture(scene, 'moto', 8, 16, (p) => {
    p.round(0x2a2d3e, 3, 0, 2, 16, 1);
    p.round(0x4a4f5e, 2, 3, 4, 10, 2);
    p.circle(0xf08a3c, 4, 7.5, 3);
    p.circle(0xf6b06a, 3.3, 6.6, 1.2);
    p.round(0xfff1b8, 3, 0, 2, 1, 0.5);
  });
}
