import { makeTexture, shade, palette } from './pixelCanvas.js';

// Colectivo visto desde arriba, el frente mira hacia arriba (y = 0).
export function makeBusTexture(scene, key, livery) {
  const w = 26;
  const h = 66;
  makeTexture(scene, key, w, h, (p) => {
    const body = livery.body;
    const dark = shade(body, -48);
    // sombra y contorno
    p.pill(palette.ink, 0, 0, w, h);
    p.pill(body, 1, 1, w - 2, h - 2);
    // franja lateral de color
    p.rect(livery.stripe, 1, 14, 2, h - 22);
    p.rect(livery.stripe, w - 3, 14, 2, h - 22);
    // parabrisas
    p.rect(palette.glass, 3, 2, w - 6, 5);
    p.rect(palette.glassLight, 4, 3, 6, 1);
    // cartel de destino
    p.rect(palette.ink, 6, 7, w - 12, 3);
    p.rect(palette.yellow, 7, 8, w - 14, 1);
    // techo claro con equipos de aire
    p.rect(livery.roof, 3, 11, w - 6, h - 17);
    p.rect(shade(livery.roof, -30), 3, 11, w - 6, 1);
    // equipo de aire: del color del techo o del suyo propio (la 203 lo tiene blanco sobre techo amarillo)
    const ac = livery.ac || shade(livery.roof, -22);
    p.rect(livery.ac ? shade(ac, -40) : ac, 7, 17, w - 14, 11);
    p.rect(ac, 8, 18, w - 16, 9);
    p.rect(shade(ac, -30), 9, 19, w - 18, 1);
    p.rect(shade(ac, -30), 9, 21, w - 18, 1);
    p.rect(shade(ac, -30), 9, 23, w - 18, 1);
    p.rect(shade(livery.roof, -16), 9, 36, w - 18, 6);
    p.rect(shade(livery.roof, -16), 9, 48, w - 18, 6);
    // ventanillas laterales
    for (let y = 13; y < h - 8; y += 6) {
      p.rect(palette.glass, 1, y, 1, 4);
      p.rect(palette.glass, w - 2, y, 1, 4);
    }
    // puertas (lado derecho): delantera y trasera
    p.rect(dark, w - 2, 9, 1, 7);
    p.rect(dark, w - 2, 38, 1, 8);
    // luces
    p.rect(0xfff3b0, 2, 1, 3, 1);
    p.rect(0xfff3b0, w - 5, 1, 3, 1);
    p.rect(0xe23b3b, 2, h - 2, 3, 1);
    p.rect(0xe23b3b, w - 5, h - 2, 3, 1);
    // espejos
    p.rect(palette.ink, 0, 6, 1, 2);
    p.rect(palette.ink, w - 1, 6, 1, 2);
  });
}

// Puertas abiertas: dos rectángulos claros a la derecha del colectivo.
export function makeDoorTexture(scene) {
  makeTexture(scene, 'busDoors', 6, 66, (p) => {
    p.rect(0xfff3b0, 0, 9, 3, 7);
    p.rect(0xfff3b0, 0, 38, 3, 8);
    p.rect(palette.ink, 3, 9, 1, 7);
    p.rect(palette.ink, 3, 38, 1, 8);
  });
}

// Luz de freno y de giro, se superponen al colectivo.
export function makeLightTextures(scene) {
  makeTexture(scene, 'brakeGlow', 26, 6, (p) => {
    p.rect(0xff5a4a, 1, 2, 5, 2);
    p.rect(0xff5a4a, 20, 2, 5, 2);
  });
  makeTexture(scene, 'blinker', 4, 4, (p) => {
    p.disc(0xffb02e, 2, 2, 1);
  });
}

function drawCar(p, w, h, body, roof, extra) {
  p.pill(palette.ink, 0, 0, w, h);
  p.pill(body, 1, 1, w - 2, h - 2);
  p.rect(shade(body, 30), 2, 2, w - 4, 4);
  p.rect(palette.glass, 2, 7, w - 4, 4);
  p.rect(palette.glassLight, 3, 8, 3, 1);
  p.rect(roof, 2, 11, w - 4, h - 19);
  p.rect(palette.glass, 2, h - 8, w - 4, 3);
  p.rect(0xfff3b0, 2, 1, 2, 1);
  p.rect(0xfff3b0, w - 4, 1, 2, 1);
  p.rect(0xe23b3b, 2, h - 2, 2, 1);
  p.rect(0xe23b3b, w - 4, h - 2, 2, 1);
  if (extra) extra(p);
}

export function makeTrafficTextures(scene) {
  const carColors = [0xc94f4f, 0x4f7fc9, 0xe8e4d8, 0x5a5a66, 0x6fae5a, 0xd0a040, 0x8a5ac9, 0x2c2c38];
  carColors.forEach((color, index) => {
    makeTexture(scene, `car${index}`, 16, 28, (p, w, h) => drawCar(p, w, h, color, shade(color, -25)));
  });
  // Taxi porteño: negro con techo amarillo.
  makeTexture(scene, 'taxi', 16, 28, (p, w, h) => drawCar(p, w, h, 0x1c1c22, palette.yellow, (pp) => {
    pp.rect(palette.ink, 5, 14, 6, 2);
    pp.rect(0xfff3b0, 6, 14, 4, 1);
  }));
  // Camioneta de reparto.
  makeTexture(scene, 'van', 18, 36, (p, w, h) => {
    p.pill(palette.ink, 0, 0, w, h);
    p.pill(0xe8e4d8, 1, 1, w - 2, h - 2);
    p.rect(palette.glass, 2, 3, w - 4, 4);
    p.rect(0xcfc8b8, 2, 9, w - 4, h - 12);
    p.rect(palette.red, 2, 16, w - 4, 2);
    p.rect(0xe23b3b, 2, h - 2, 3, 1);
    p.rect(0xe23b3b, w - 5, h - 2, 3, 1);
  });
  // Moto con casco.
  makeTexture(scene, 'moto', 8, 16, (p) => {
    p.rect(palette.ink, 3, 0, 2, 16);
    p.rect(0x3a3a46, 2, 3, 4, 10);
    p.disc(palette.ink, 4, 7, 3);
    p.disc(0xe08a1e, 4, 7, 2);
    p.rect(0xfff3b0, 3, 0, 2, 1);
  });
}
