import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Objetos sueltos de la calle: postes de parada, refugios, señales de tren, trenes, ambulancia y sombras.
export function makeStreetTextures(scene) {
  if (scene.textures.exists('railArm')) return;
  makeStopProps(scene);
  makeRailProps(scene);
  makeTrain(scene, 'trainA', 0xeef0f4, 0x2f6fc8);
  makeTrain(scene, 'trainB', 0xd9dce4, 0xd8322e);
  makeAmbulance(scene);
  makeShadows(scene);
  makeMarks(scene);
}

function makeStopProps(scene) {
  makeTexture(scene, 'stopPole', 8, 16, (p) => {
    p.round(0x5a6075, 3.2, 4, 1.6, 12, 0.8);
    p.round(palette.blue, 0, 0, 8, 7, 2);
    p.round(0xfbf8f1, 1.8, 1.8, 4.4, 1, 0.5);
    p.round(0xfbf8f1, 1.8, 3.8, 3, 1, 0.5);
  });
  // refugio visto de arriba: techo vidriado con la viga y el banco que se adivina
  makeTexture(scene, 'shelter', 14, 38, (p) => {
    p.shadow(9, 20, 6, 18, 0.2);
    p.round(0x2f3b52, 0.5, 0.5, 13, 37, 2);
    p.round(0x8fb8cc, 1.6, 1.6, 10.8, 34.8, 1.6);
    p.round(0xb9d7e4, 2.4, 2.4, 3.6, 33, 1.2);
    for (let y = 9; y < 36; y += 9) p.rect(0x2f3b52, 1.6, y, 10.8, 0.8);
    p.round(0xffc94d, 0.5, 0.5, 13, 2.6, [2, 2, 0, 0]);
  });
}

function makeRailProps(scene) {
  // cruz de San Andrés con las dos luces rojas; 0 apagada, 1 y 2 se turnan
  [0, 1, 2].forEach((on) => makeTexture(scene, `railSignal${on}`, 16, 20, (p) => {
    p.shadow(9, 17.5, 4, 2, 0.3);
    p.round(0x5a6075, 7.2, 9, 1.6, 9, 0.8);
    p.line(0xfbf8f1, 3, 2, 13, 8, 2.2);
    p.line(0xfbf8f1, 13, 2, 3, 8, 2.2);
    [[4, 1], [12, 2]].forEach(([x, k]) => {
      if (on === k) p.alpha(0.4, () => p.circle(0xff3a2a, x, 12, 4));
      p.circle(0x2a2d3e, x, 12, 2.6);
      p.circle(on === k ? 0xff5a4a : 0x6a3038, x, 12, 1.7);
    });
  }));
  // brazo de la barrera, rojo y blanco
  makeTexture(scene, 'railArm', 54, 5, (p) => {
    p.round(0x10121c, 0, 1.6, 54, 3, 1.5);
    p.round(0xfbf8f1, 0, 0.6, 54, 3, 1.5);
    for (let x = 4; x < 52; x += 12) p.rect(0xe0503a, x, 0.6, 6, 3);
  });
}

function makeTrain(scene, key, body, stripe) {
  const w = 24;
  const h = 150;
  const car = (p, head) => {
    p.round(shade(body, -40), 0.5, 0.5, w - 1, h - 1, head ? [9, 9, 2, 2] : 2);
    p.round(body, 1.5, 1, w - 3, h - 2.4, head ? [8, 8, 2, 2] : 2);
    p.rect(stripe, 1.5, head ? 16 : 3, 2.6, h - (head ? 20 : 6));
    p.rect(stripe, w - 4.1, head ? 16 : 3, 2.6, h - (head ? 20 : 6));
    if (head) {
      p.round(palette.glass, 5, 3.4, w - 10, 6, [5, 5, 2, 2]);
      p.round(0xfff1b8, 4, 1.2, 3.4, 1.6, 0.8);
      p.round(0xfff1b8, w - 7.4, 1.2, 3.4, 1.6, 0.8);
    }
    for (let y = head ? 26 : 14; y < h - 24; y += 34) {
      p.round(shade(body, -22), 6, y, w - 12, 20, 2);
      p.round(shade(body, -34), 7.5, y + 2, w - 15, 16, 1.4);
    }
    p.rect(mix(body, 0xffffff, 0.5), 5, head ? 18 : 5, 0.9, h - (head ? 24 : 10));
  };
  makeTexture(scene, key, w, h, (p) => car(p, false));
  makeTexture(scene, `${key}Head`, w, h, (p) => car(p, true));
}

function makeAmbulance(scene) {
  makeTexture(scene, 'ambulance', 19, 40, (p) => {
    const w = 19;
    const h = 40;
    p.round(0xc9ccd4, 0.5, 0.5, w - 1, h - 1, 4);
    p.round(0xfbf8f1, 1.2, 0.8, w - 2.4, h - 2, 3.5);
    p.round(palette.glass, 2.4, 3.4, w - 4.8, 4.4, [2.4, 2.4, 0.5, 0.5]);
    p.round(0x2a2d3e, 2.6, 9, w - 5.2, 3, 1);
    p.round(0xff5a4a, 3.2, 9.6, 5.4, 1.8, 0.8);
    p.round(0x4a8aff, w - 8.6, 9.6, 5.4, 1.8, 0.8);
    p.rect(0xe0503a, 1.2, 15, 1.8, h - 20);
    p.rect(0xe0503a, w - 3, 15, 1.8, h - 20);
    // cruz en el techo
    p.round(0xe0503a, w / 2 - 1.6, 19, 3.2, 10, 0.6);
    p.round(0xe0503a, w / 2 - 5, 22.4, 10, 3.2, 0.6);
    p.round(0xf0584a, 2, h - 1.8, 3, 1.2, 0.6);
    p.round(0xf0584a, w - 5, h - 1.8, 3, 1.2, 0.6);
  });
}

// Sombras blandas debajo de los vehículos: se estiran al tamaño de cada uno.
function makeShadows(scene) {
  const soft = (p, w, h, r) => {
    for (let k = 0; k < 5; k++) p.alpha(0.34, () => p.round(0x10121c, k * 0.7, k * 0.7, w - k * 1.4, h - k * 1.4, r + 3 - k * 0.6));
  };
  makeTexture(scene, 'carShadow', 18, 30, (p) => soft(p, 18, 30, 4));
  makeTexture(scene, 'busShadow', 32, 72, (p) => soft(p, 32, 72, 6));
}

// Señales chicas: flecha de la parada, corazón, enojo, nota, zeta, moneda y papelitos.
function makeMarks(scene) {
  makeTexture(scene, 'stopArrow', 20, 14, (p) => {
    p.poly(0xffc94d, [2, 11, 10, 2, 18, 11, 14.5, 12.6, 10, 7.6, 5.5, 12.6]);
  });
  makeTexture(scene, 'emoHeart', 12, 12, (p) => {
    p.circle(0xf0644e, 4, 4.4, 2.9);
    p.circle(0xf0644e, 8, 4.4, 2.9);
    p.poly(0xf0644e, [1.6, 5.8, 10.4, 5.8, 6, 11]);
    p.circle(0xff9a85, 3.6, 3.8, 1);
  });
  makeTexture(scene, 'emoAnger', 12, 12, (p) => {
    [[2, 4.4, 4.4, 4.4], [4.4, 4.4, 4.4, 2], [10, 4.4, 7.6, 4.4], [7.6, 4.4, 7.6, 2], [2, 7.6, 4.4, 7.6], [4.4, 7.6, 4.4, 10], [10, 7.6, 7.6, 7.6], [7.6, 7.6, 7.6, 10]]
      .forEach(([a, b, c, d]) => p.line(0xf0503a, a, b, c, d, 1.5));
  });
  makeTexture(scene, 'emoNote', 12, 12, (p) => {
    p.ellipse(0xffc94d, 3.6, 9.2, 2.2, 1.7, -0.3);
    p.line(0xffc94d, 5.4, 9, 5.4, 2, 1.1);
    p.line(0xffc94d, 5.4, 2, 9.4, 3.4, 1.8);
  });
  makeTexture(scene, 'emoZ', 12, 12, (p) => {
    p.line(0xcfe0ff, 3, 3, 9, 3, 1.6);
    p.line(0xcfe0ff, 9, 3, 3, 9.4, 1.6);
    p.line(0xcfe0ff, 3, 9.4, 9, 9.4, 1.6);
  });
  makeTexture(scene, 'coin', 12, 12, (p) => {
    p.circle(0xc98a1c, 6, 6.6, 5);
    p.circle(0xffc94d, 6, 5.8, 5);
    p.circle(0xffe08a, 6, 5.8, 3.3);
    p.round(0xc98a1c, 5.3, 3.4, 1.4, 4.8, 0.7);
  });
  makeTexture(scene, 'paper', 6, 9, (p) => p.round(0xffffff, 0.5, 0.5, 5, 8, 1));
  makeTexture(scene, 'spark', 8, 8, (p) => {
    const ctx = p.ctx;
    const g = ctx.createRadialGradient(4, 4, 0, 4, 4, 4);
    g.addColorStop(0, 'rgba(255,240,190,1)');
    g.addColorStop(0.4, 'rgba(255,190,90,0.8)');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 8);
  });
}
