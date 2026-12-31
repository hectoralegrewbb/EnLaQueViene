import { gameBus } from '../core/gameBus.js';
import { viewport } from '../core/viewport.js';
import { RainLayer } from '../ui/rainLayer.js';

const papers = [0xffc94d, 0xee6049, 0x46b872, 0x4a86d8, 0xd97ae0, 0xfbf8f1];

// Efectos pegados a la pantalla, encima de la calle: lluvia, relámpago, borde rojo del estrés, papelitos y monedas.
export class FxScene extends Phaser.Scene {
  constructor() {
    super('fx');
  }

  create() {
    this.rain = new RainLayer(this, 2);
    this.flash = this.add.rectangle(0, 0, 10, 10, 0xdfe8ff, 0).setOrigin(0).setDepth(3);
    this.edge = this.add.image(0, 0, this.makeEdge()).setOrigin(0).setDepth(4).setAlpha(0);
    this.fades = [0, 1].map((i) => this.add.image(0, 0, this.makeFade()).setOrigin(i, 0).setFlipX(i === 1).setDepth(1));
    this.bits = [];
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.handlers = {
      perfectStop: ({ streak }) => { if (streak > 1) this.confetti(10 + streak * 8, 0.5, 0.6); },
      arrived: () => this.confetti(90, 0.5, 0.35),
      sticker: () => this.confetti(26, 0.5, 0.4),
      missionDone: () => this.confetti(24, 0.3, 0.25),
      tipPaid: ({ amount }) => this.coins(Math.min(9, 2 + Math.round(amount / 400)))
    };
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
    this.events.once('shutdown', () => {
      Object.entries(this.handlers).forEach(([e, fn]) => gameBus.off(e, fn));
      this.scale.off('resize', this.layout, this);
    });
  }

  // Borde rojo suave que aparece cuando la paciencia se termina.
  makeEdge() {
    if (this.textures.exists('stressEdge')) return 'stressEdge';
    const size = 128;
    const tex = this.textures.createCanvas('stressEdge', size, size);
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.36, size / 2, size / 2, size * 0.72);
    g.addColorStop(0, 'rgba(238,70,50,0)');
    g.addColorStop(1, 'rgba(238,70,50,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
    return 'stressEdge';
  }

  // En apaisado se ve más allá de lo que trae el mapa: los costados se funden con el fondo.
  makeFade() {
    if (this.textures.exists('sideFade')) return 'sideFade';
    // 65 x 3 a propósito: con medidas potencia de 2 la textura se repite y deja una línea en el borde
    const tex = this.textures.createCanvas('sideFade', 65, 3);
    const ctx = tex.getContext();
    const g = ctx.createLinearGradient(0, 0, 65, 0);
    g.addColorStop(0, 'rgba(38,42,59,1)');
    g.addColorStop(0.45, 'rgba(38,42,59,0.72)');
    g.addColorStop(1, 'rgba(38,42,59,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 65, 3);
    tex.refresh();
    return 'sideFade';
  }

  // shift: cuántos píxeles está corrida la vista; el lado donde se acaba el mapa se tapa más.
  placeFades(shift) {
    this.shift = shift;
    this.fades.forEach((f, i) => {
      const size = this.spare + (i ? shift : -shift);
      f.setPosition(i ? this.scale.width : 0, 0).setDisplaySize(Math.max(1, size), this.scale.height).setVisible(this.spare > 20 && size > 20);
    });
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const spare = Math.max(0, w - h * 1.05) / 2;
    this.spare = spare;
    this.placeFades(0);
    this.rain.layout({ x: 0, y: 0, w, h });
    this.flash.setSize(w, h);
    this.edge.setDisplaySize(w, h);
  }

  confetti(count, kx, ky) {
    const s = viewport.dpr;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = (180 + Math.random() * 330) * s;
      this.add1('paper', kx, ky, Math.cos(a) * v, Math.sin(a) * v, 1.5 + Math.random(), papers[i % papers.length], 0.75 * s);
    }
  }

  coins(count) {
    const s = viewport.dpr;
    for (let i = 0; i < count; i++) this.add1('coin', 0.5, 0.58, (Math.random() - 0.5) * 200 * s, -(260 + Math.random() * 160) * s, 0.9 + Math.random() * 0.3, 0xffffff, 1.3 * s);
  }

  add1(key, kx, ky, vx, vy, life, tint, scale) {
    if (this.bits.length > 160) return;
    const img = this.add.image(this.scale.width * kx, this.scale.height * ky, key).setDepth(5).setTint(tint).setScale(scale).setRotation(Math.random() * 6);
    this.bits.push({ img, vx, vy, life, spin: (Math.random() - 0.5) * 12, scale });
  }

  update(time, delta) {
    const run = this.registry.get('run');
    if (!run || run.paused) return;
    const dt = Math.min(0.05, delta / 1000);
    const s = viewport.dpr;
    const w = run.weather || {};
    if (Math.abs((run.viewShift || 0) - this.shift) > 1) this.placeFades(run.viewShift || 0);
    this.rain.update(dt, w.rain || 0);
    this.flash.setAlpha((w.flash || 0) * 0.34);
    const heat = Math.max(0, (run.stress - 68) / 32);
    this.edge.setAlpha(heat * (0.62 + Math.sin(time / 190) * 0.22));
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      b.vy += 620 * s * dt;
      b.vx *= 1 - dt * 0.9;
      b.img.x += b.vx * dt;
      b.img.y += b.vy * dt;
      b.img.rotation += b.spin * dt;
      b.img.setScale(b.scale * Math.abs(Math.cos(b.img.rotation * 0.7)) + 0.05, b.scale).setAlpha(Math.min(1, b.life * 2.4));
      if (b.life <= 0) b.img.destroy();
      return b.life > 0;
    });
  }
}
