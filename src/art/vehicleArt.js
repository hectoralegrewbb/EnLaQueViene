import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Vehículos vistos desde arriba en estilo flat, el frente mira hacia arriba (y = 0).
// Sin contornos: el volumen sale de dos o tres tonos del mismo color.

// deco: adornos del taller (fileteado, luces, banderín, estrella, nombre).
export function makeBusTexture(scene, key, livery, deco = []) {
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
    deco.forEach((id) => busDeco[id] && busDeco[id](p, w, h, livery));
  });
}

// Adornos que se pintan sobre el techo.
const busDeco = {
  // fileteado: volutas de color en las puntas del techo
  filete(p, w, h) {
    const gold = 0xffd36b;
    [[6, 31, 1], [w - 6, 31, -1], [6, 58, 1], [w - 6, 58, -1]].forEach(([x, y, d]) => {
      p.arc(gold, x + 1.5 * d, y, 2.4, 0.4, 4.6, 0.8);
      p.arc(0xe8604a, x + 4.6 * d, y + 1.4, 1.5, 3.2, 7.4, 0.7);
      p.circle(0x4fc07a, x + 1.4 * d, y, 0.8);
    });
    p.circle(0xe8604a, w / 2, 33, 1.7);
    p.circle(gold, w / 2, 33, 0.8);
  },
  // tira de luces de colores alrededor del techo
  luces(p, w, h) {
    const tones = [0xff6a5a, 0xffc94d, 0x4fd88a, 0x5fa8ff, 0xd97ae0];
    for (let i = 0, y = 13; y < h - 7; y += 3.6, i++) {
      p.circle(tones[i % 5], 4.2, y, 0.9);
      p.circle(tones[(i + 2) % 5], w - 4.2, y, 0.9);
    }
  },
  // banderín celeste y blanco cruzado
  bandera(p, w) {
    p.rect(0x7ec3ee, 4, 43.4, w - 8, 1.5);
    p.rect(0xfbf8f1, 4, 44.9, w - 8, 1.5);
    p.rect(0x7ec3ee, 4, 46.4, w - 8, 1.5);
    p.circle(0xffc94d, w / 2, 45.6, 0.9);
  },
  // estrella grande en el techo
  estrella(p, w) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 1.9 : 4.4;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(w / 2 + Math.cos(a) * r, 51 + Math.sin(a) * r);
    }
    p.poly(0xffd36b, pts);
  },
  // techo a rayas, bien de barrio
  rayas(p, w, h, livery) {
    [32, 55].forEach((y) => { p.rect(livery.stripe, 4, y, w - 8, 1.6); p.rect(0xfbf8f1, 4, y + 2.4, w - 8, 0.9); });
  }
};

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
