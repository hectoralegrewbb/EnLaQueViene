import { makeTexture } from './pixelCanvas.js';

// Lo que le da vida a la calle, en flat: semáforos, sombras de nubes y palomas.
export function makeLifeTextures(scene) {
  // Semáforo visto desde arriba con un poco de perspectiva: caja oscura y tres luces.
  [['tl_r', 0], ['tl_y', 1], ['tl_g', 2]].forEach(([key, on]) => {
    makeTexture(scene, key, 12, 20, (p) => {
      p.shadow(7.5, 17.5, 4, 2, 0.3);
      p.round(0x5a6075, 5.2, 12, 1.6, 6, 0.8);
      const colors = [0xff5a4a, 0xffc04d, 0x4fd88a];
      if (on >= 0) p.alpha(0.35, () => p.circle(colors[on], 6, 2.8 + on * 3.6, 4.4));
      p.round(0x2a2d3e, 3, 0.6, 6, 11.4, 2.4);
      colors.forEach((c, i) => {
        p.circle(i === on ? c : 0x454b60, 6, 2.8 + i * 3, 1.25);
        if (i === on) p.circle(0xffffff, 5.6, 2.4 + i * 3, 0.4);
      });
    });
  });
  // Sombra de nube que pasa: un óvalo blando y translúcido.
  makeTexture(scene, 'cloudShadow', 90, 54, (p) => {
    const blobs = [[30, 28, 22], [50, 22, 20], [64, 32, 18], [42, 36, 16], [20, 34, 12]];
    for (let k = 4; k >= 1; k--) {
      p.alpha(0.12, () => blobs.forEach(([x, y, r]) => p.circle(0x10121c, x, y, r * (0.7 + k * 0.1))));
    }
  });
  // Palomas: parada (vista de arriba) y volando con las alas en dos posiciones.
  makeTexture(scene, 'pigeon', 6, 6, (p) => {
    p.ellipse(0x9aa1b8, 3, 3.3, 1.6, 2.2);
    p.circle(0x6f7690, 3, 1.4, 1.1);
    p.circle(0xf6a84a, 3, 0.5, 0.35);
  });
  makeTexture(scene, 'pigeonFly0', 10, 6, (p) => {
    p.poly(0xb6bdd0, [5, 2.6, 0.2, 0.6, 1, 3.4]);
    p.poly(0xb6bdd0, [5, 2.6, 9.8, 0.6, 9, 3.4]);
    p.ellipse(0x9aa1b8, 5, 3.2, 1.3, 2.2);
    p.circle(0x6f7690, 5, 1.2, 0.9);
  });
  makeTexture(scene, 'pigeonFly1', 10, 6, (p) => {
    p.poly(0xb6bdd0, [5, 2.6, 1.2, 4.8, 2, 2.2]);
    p.poly(0xb6bdd0, [5, 2.6, 8.8, 4.8, 8, 2.2]);
    p.ellipse(0x9aa1b8, 5, 3.2, 1.3, 2.2);
    p.circle(0x6f7690, 5, 1.2, 0.9);
  });
}
