import { makeTexture } from './pixelCanvas.js';

// Íconos de los botones de mando, 12x12, blancos y redondeados (se tiñen al usarlos).
const white = 0xffffff;

const icons = {
  // bocina: trompeta con ondas
  horn(p) {
    p.poly(white, [1.5, 4.5, 4, 4.5, 8.5, 1.8, 8.5, 10.2, 4, 7.5, 1.5, 7.5]);
    p.round(white, 1, 4, 3.5, 4, 1);
    p.arc(white, 8.6, 6, 2.2, -0.9, 0.9, 1.1);
    p.arc(white, 8.6, 6, 3.6, -0.8, 0.8, 1.1);
  },
  // mate con bombilla
  mate(p) {
    p.line(white, 6.5, 6, 9.8, 0.8, 1.1);
    p.ellipse(white, 5.2, 7.6, 3.8, 3.4);
    p.round(white, 3.2, 10, 4, 1.6, 0.8);
    p.ellipse(0x000000, 5.2, 5, 2.6, 0.7);
  },
  // AUTO: volante
  auto(p) {
    p.arc(white, 6, 6, 4.6, 0, Math.PI * 2, 1.6);
    p.circle(white, 6, 6, 1.5);
    p.line(white, 1.6, 6, 10.4, 6, 1.4);
    p.line(white, 6, 6, 6, 10.4, 1.4);
  },
  // radio con antena
  radio(p) {
    p.line(white, 3.5, 4, 8.8, 0.8, 1);
    p.round(white, 0.8, 3.6, 10.4, 7, 2);
    p.circle(0x000000, 3.8, 7.1, 1.9);
    p.round(0x000000, 6.8, 5.6, 2.6, 1, 0.5);
    p.round(0x000000, 6.8, 7.6, 2.6, 1, 0.5);
  },
  // acelerador: doble flecha hacia arriba
  gas(p) {
    p.line(white, 2.6, 5, 6, 1.8, 1.7);
    p.line(white, 6, 1.8, 9.4, 5, 1.7);
    p.line(white, 2.6, 8.8, 6, 5.6, 1.7);
    p.line(white, 6, 5.6, 9.4, 8.8, 1.7);
  },
  // freno: círculo con signo de exclamación
  brake(p) {
    p.arc(white, 6, 6, 4.4, 0, Math.PI * 2, 1.5);
    p.round(white, 5.25, 3.2, 1.5, 3.6, 0.75);
    p.circle(white, 6, 8.5, 0.85);
  },
  // marcha atrás: flecha hacia abajo
  reverse(p) {
    p.line(white, 6, 1.6, 6, 9.4, 1.7);
    p.line(white, 2.8, 6.6, 6, 9.8, 1.7);
    p.line(white, 9.2, 6.6, 6, 9.8, 1.7);
  }
};

export function makeIconTextures(scene) {
  Object.entries(icons).forEach(([name, draw]) => {
    makeTexture(scene, `icon_${name}`, 12, 12, (p) => {
      // los huecos en negro se recortan para que el ícono quede calado
      draw(p);
      const ctx = p.ctx;
      const img = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] < 128 && d[i + 3] > 0) d[i + 3] = 0;
      }
      ctx.putImageData(img, 0, 0);
    });
  });
}
