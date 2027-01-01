import { gameBus } from '../core/gameBus.js';
import { radio } from '../audio/radio.js';

const deco = [0xff6a5a, 0xffc94d, 0x4fd88a, 0x5fa8ff, 0xd97ae0];

// Lo que sale del colectivo: notas si hay radio, corazones, bronca, zetas; la luz de la puerta y las luces de colores.
export class BusEmotes {
  constructor(scene, state, bus) {
    this.scene = scene;
    this.state = state;
    this.bus = bus;
    this.pool = [];
    this.note = 0;
    this.sleep = 2;
    this.t = 0;
    const glow = (tint, scale) => scene.add.image(0, 0, 'glow').setDepth(8.7).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(scale).setVisible(false);
    this.door = glow(0xffd98a, 1.5);
    this.bulbs = scene.save.decoOn.includes('luces') ? [...Array(8)].map((_, i) => glow(deco[i % 5], 0.34)) : [];
    this.handlers = {
      passengerSays: ({ trouble }) => { if (trouble) this.pop('emoAnger'); },
      stress: ({ delta }) => { if (delta <= -4) this.pop('emoHeart', 2); },
      tipPaid: () => this.pop('coin', 3),
      perfectStop: () => this.pop('emoHeart', 2)
    };
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  pop(key, count = 1) {
    for (let i = 0; i < count; i++) this.scene.time.delayedCall(i * 130, () => this.spawn(key));
  }

  spawn(key) {
    let img = this.pool.find((p) => !p.visible);
    if (!img) {
      if (this.pool.length > 18) return;
      img = this.scene.add.image(0, 0, key).setDepth(9.9);
      this.pool.push(img);
    }
    const side = Math.random() < 0.5 ? -1 : 1;
    img.setTexture(key).setVisible(true).setAlpha(1).setScale(0.4);
    Object.assign(img, { dx: side * (8 + Math.random() * 8), dy: -14 + Math.random() * 30, vx: side * (7 + Math.random() * 10), age: 0, life: 1.3 + Math.random() * 0.4 });
  }

  update(dt) {
    this.t += dt;
    const { bus, state: s } = this;
    this.note -= dt;
    if (radio.station && this.note <= 0) {
      this.note = 1.1 + Math.random() * 1.1;
      this.spawn('emoNote');
    }
    this.sleep -= dt;
    if (this.sleep <= 0) {
      this.sleep = 2.4;
      if (s.onboard.some((p) => p.asleep)) this.spawn('emoZ');
    }
    this.pool.forEach((img) => {
      if (!img.visible) return;
      img.age += dt;
      img.dx += img.vx * dt;
      img.dy -= 24 * dt;
      const k = img.age / img.life;
      img.setPosition(bus.x + img.dx, bus.y + img.dy).setScale(Math.min(1, 0.4 + img.age * 3)).setAlpha(k < 0.7 ? 1 : (1 - k) / 0.3).setRotation(Math.sin(img.age * 5) * 0.2);
      if (k >= 1) img.setVisible(false);
    });
    this.updateLights(bus);
  }

  updateLights(bus) {
    const w = this.state.weather;
    // de noche, con lluvia o nublado las luces de colores se ven desde afuera
    const dark = w ? Math.max(w.dark, w.rain * 0.4, w.sky === 'cloud' ? 0.45 : 0) : 0;
    const lit = this.state.doorsOpen && dark > 0.25;
    this.door.setVisible(lit);
    if (lit) this.door.setPosition(bus.x + 21, bus.y - 20).setAlpha(dark * 0.8);
    const cos = Math.cos(bus.tilt);
    const sin = Math.sin(bus.tilt);
    this.bulbs.forEach((b, i) => {
      const dx = i % 2 ? 9 : -9;
      const dy = -18 + Math.floor(i / 2) * 14;
      b.setVisible(dark > 0.25).setPosition(bus.x + dx * cos - dy * sin, bus.y + dx * sin + dy * cos).setAlpha(dark * (Math.floor(this.t * 3 + i) % 3 ? 0.9 : 0.35));
    });
  }

  destroy() {
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.off(e, fn));
  }
}
