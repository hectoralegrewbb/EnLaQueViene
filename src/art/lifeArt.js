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
  makeWeatherTextures(scene);
}

// Clima: íconos del tablero, haces de faros, brillo de faroles y salpicaduras de lluvia.
function makeWeatherTextures(scene) {
  makeTexture(scene, 'wx_sun', 16, 16, (p) => {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      p.line(0xffc94d, 8 + Math.cos(a) * 5, 8 + Math.sin(a) * 5, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, 1.3);
    }
    p.circle(0xffc94d, 8, 8, 3.8);
  });
  makeTexture(scene, 'wx_moon', 16, 16, (p) => {
    p.circle(0xf3efe4, 8, 8, 5.6);
    p.circle(0x1d2030, 10.6, 6.2, 4.6);
    p.circle(0xffffff, 13, 3, 0.6);
    p.circle(0xffffff, 3, 12.5, 0.5);
  });
  makeTexture(scene, 'wx_cloud', 16, 16, (p) => {
    p.circle(0xd8dee8, 6, 9.5, 3.4);
    p.circle(0xd8dee8, 9.5, 7.5, 4.2);
    p.round(0xd8dee8, 3, 9.5, 11, 3.6, 1.8);
  });
  makeTexture(scene, 'wx_rain', 16, 16, (p) => {
    p.circle(0xaab4c8, 6, 6.5, 3.2);
    p.circle(0xaab4c8, 9.5, 5, 3.8);
    p.round(0xaab4c8, 3, 6.5, 11, 3.4, 1.7);
    [[5, 12], [8.5, 13.5], [12, 12]].forEach(([x, y]) => p.line(0x6fa8e6, x, y - 1.6, x - 0.8, y + 1, 1.1));
  });
  // haz de luz de un faro: cono que se apaga hacia adelante (se dibuja con suma de luz)
  makeTexture(scene, 'beam', 24, 60, (p) => {
    const ctx = p.ctx;
    const grad = ctx.createLinearGradient(0, 60, 0, 0);
    grad.addColorStop(0, 'rgba(255,236,180,0.55)');
    grad.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(10, 60);
    ctx.lineTo(14, 60);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  });
  // brillo redondo (faroles, luces traseras)
  makeTexture(scene, 'glow', 32, 32, (p) => {
    const ctx = p.ctx;
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  });
  // salpicadura de una gota en el asfalto
  makeTexture(scene, 'splash', 10, 10, (p) => {
    const ctx = p.ctx;
    ctx.strokeStyle = 'rgba(220,232,245,0.9)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(5, 5, 4, 2.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
}
