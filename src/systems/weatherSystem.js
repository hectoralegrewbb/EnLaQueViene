import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { sfx } from '../audio/sfx.js';

// Clima del recorrido: hora (día, atardecer o noche) y cielo (sol, nublado o lluvia).
// Cambia cómo se ve la calle y también el juego:
// - lluvia: el piso resbala (frena y dobla peor), sube más gente y más de uno sube de mal humor.
// - sol de día: la paciencia vuelve más rápido y hay pasajeros contentos.
// - noche: menos gente y menos tránsito, pero más borrachos; se maneja con faros.
// ?clima=sol|nublado|lluvia|atardecer|noche|noche-lluvia elige uno para probar.
const presets = {
  sol: { time: 'day', sky: 'sun' },
  nublado: { time: 'day', sky: 'cloud' },
  lluvia: { time: 'day', sky: 'rain' },
  atardecer: { time: 'dusk', sky: 'sun' },
  noche: { time: 'night', sky: 'cloud' },
  'noche-lluvia': { time: 'night', sky: 'rain' }
};

export function rollWeather(rng) {
  const forced = presets[new URLSearchParams(location.search).get('clima')];
  if (forced) return { ...forced };
  // de noche en el reloj de quien juega, es más fácil que toque noche
  const hour = new Date().getHours();
  const nightNow = hour >= 20 || hour < 7;
  const r = rng.range(0, 1);
  const time = r < (nightNow ? 0.6 : 0.22) ? 'night' : r < (nightNow ? 0.75 : 0.38) ? 'dusk' : 'day';
  const s = rng.range(0, 1);
  const sky = s < 0.3 ? 'rain' : s < 0.55 ? 'cloud' : 'sun';
  return { time, sky: time === 'night' && sky === 'sun' ? 'cloud' : sky };
}

const describe = {
  rain: 'Llueve: el piso resbala, frená antes',
  night: 'De noche: menos gente, más trasnochados',
  dusk: 'Atardece: en un rato es de noche',
  sun: 'Día de sol: la paciencia vuelve más rápido',
  cloud: 'Nublado y tranquilo'
};

export class WeatherSystem {
  constructor(scene, state, rng) {
    this.scene = scene;
    this.state = state;
    this.rng = rng;
    // el tramo siguiente sigue con el mismo clima; si atardecía, ya es de noche
    const prev = scene.trip.weather;
    const w = prev ? { time: prev.next && prev.time === 'dusk' ? 'night' : prev.time, sky: prev.sky } : rollWeather(rng);
    this.time = w.time;
    this.sky = w.sky;
    this.rain = w.sky === 'rain' ? 1 : 0;
    this.dark = w.time === 'night' ? 1 : 0;
    this.rainTimer = rng.range(50, 90);
    state.weather = { time: this.time, sky: this.sky, rain: this.rain, dark: this.dark };
    state.weatherMoodRoll = () => this.moodRoll();
    state.weatherCold = () => this.rain > 0.4 || this.dark > 0.5;
    this.overlay = scene.add.rectangle(0, 0, 10, 10, 0x0a1030, 0).setDepth(7.5);
    this.overlay.__fixed = true;
    this.sunTint = scene.add.rectangle(0, 0, 10, 10, 0xffcf7a, 0).setDepth(13.5).setBlendMode(Phaser.BlendModes.ADD);
    this.sunTint.__fixed = true;
    this.beams = [];
    this.carBeams = new Map();
    this.splashes = [];
    this.tails = [-8, 8].map((dx) => ({ dx, img: this.makeTail() }));
    [-7, 7].forEach((dx) => this.beams.push({ dx, img: scene.add.image(0, 0, 'beam').setOrigin(0.5, 1).setDepth(8.6).setBlendMode(Phaser.BlendModes.ADD).setVisible(false) }));
    // el sol sale por el este: a la mañana las sombras van para un lado y a la tarde para el otro
    this.morning = rng.chance(0.5) ? -1 : 1;
    this.flash = 0;
    this.flashTimer = rng.range(6, 14);
    scene.time.delayedCall(2600, () => {
      const key = this.sky === 'rain' ? 'rain' : this.time !== 'day' ? this.time : this.sky;
      gameBus.emit('toast', { text: describe[key], tone: 'info' });
    });
  }

  makeTail() {
    return this.scene.add.image(0, 0, 'glow').setDepth(8.6).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3a2e).setVisible(false);
  }

  get label() {
    if (this.sky === 'rain') return this.time === 'night' ? 'Noche de lluvia' : 'Lluvia';
    if (this.time === 'night') return 'Noche';
    if (this.time === 'dusk') return 'Atardecer';
    return this.sky === 'sun' ? 'Soleado' : 'Nublado';
  }

  get icon() {
    if (this.rain > 0.5) return 'wx_rain';
    if (this.dark > 0.5) return 'wx_moon';
    return this.sky === 'sun' ? 'wx_sun' : 'wx_cloud';
  }

  // Ánimo con el que sube cada pasajero.
  moodRoll() {
    if (this.rain > 0.5 && this.rng.chance(0.3)) return 'annoyed';
    if (this.sky === 'sun' && this.dark < 0.5 && this.rng.chance(0.2)) return 'happy';
    return 'ok';
  }

  update(dt, bus, traffic, world) {
    this.updateSky(dt);
    this.applyRules(bus, traffic);
    this.updateStorm(dt);
    this.updateOverlay();
    this.updateCity(world);
    this.updateLights(bus, traffic);
    this.updateSplashes(dt, bus);
    const w = this.state.weather;
    w.rain = this.rain;
    w.dark = this.dark;
    w.sky = this.sky;
    w.flash = this.flash;
    w.label = this.label;
    w.icon = this.icon;
  }

  // La lluvia empieza o para cada tanto; el atardecer se hace noche a lo largo del recorrido.
  updateSky(dt) {
    this.rainTimer -= dt;
    if (this.rainTimer <= 0) {
      this.rainTimer = this.rng.range(50, 90);
      if (this.sky === 'rain' && this.rng.chance(0.4)) {
        this.sky = 'cloud';
        gameBus.emit('toast', { text: 'Paró de llover. El piso sigue mojado un rato.', tone: 'good' });
      } else if (this.sky !== 'rain' && this.rng.chance(this.sky === 'cloud' ? 0.35 : 0.15)) {
        this.sky = 'rain';
        gameBus.emit('toast', { text: 'Empezó a llover: frená antes.', tone: 'warn' });
      }
    }
    const target = this.sky === 'rain' ? 1 : 0;
    this.rain += Math.sign(target - this.rain) * Math.min(Math.abs(target - this.rain), dt / (target ? 6 : 20));
    if (this.time === 'dusk') {
      const total = Math.max(60, this.state.deadline || 180);
      this.dark = Math.min(1, 0.15 + (this.state.elapsed / total) * 1.1);
    }
  }

  // Lo que el clima le hace al juego, proporcional a cuánto llueve y a cuán de noche es.
  applyRules(bus, traffic) {
    const s = this.state;
    bus.brakeGrip = 1 - 0.28 * this.rain;
    bus.steerGrip = 1 - 0.15 * this.rain;
    s.weatherCrowd = (1 + 0.3 * this.rain) * (1 - 0.3 * this.dark);
    s.weatherDrunk = this.dark > 0.5 ? 5 : 0;
    const sunny = this.sky === 'sun' && this.dark < 0.5 ? 0.3 : 0;
    s.weatherCalm = (1 + sunny) * (1 - 0.25 * this.rain);
    traffic.weatherFactor = 1 - 0.4 * this.dark;
    traffic.weatherSpeed = 1 - 0.15 * this.rain;
  }

  // Con lluvia fuerte cada tanto un relámpago ilumina la calle.
  updateStorm(dt) {
    this.flash = Math.max(0, this.flash - dt * 2.6);
    if (this.rain < 0.8) return;
    this.flashTimer -= dt;
    if (this.flashTimer > 0) return;
    this.flashTimer = this.rng.range(9, 24);
    this.flash = 1;
    this.scene.time.delayedCall(this.rng.int(500, 1400), () => sfx.thunder());
  }

  updateOverlay() {
    const c = this.scene.view.center;
    const cam = this.scene.cameras.main;
    const size = (Math.max(cam.width, cam.height) / cam.zoom) * 2.4;
    // noche azul profundo, lluvia gris azulada; se suman
    const night = 0.56 * this.dark;
    const gray = 0.2 * this.rain * (1 - this.dark * 0.5);
    const alpha = Math.min(0.68, night + gray) * (1 - 0.75 * this.flash);
    const color = night >= gray ? 0x0a1030 : 0x2a3448;
    this.veil = { alpha, color };
    this.overlay.setPosition(c.x, c.y).setSize(size, size).setDisplayOrigin(size / 2, size / 2).setFillStyle(color, alpha);
    const warm = this.time === 'dusk' ? 0.2 * (1 - this.dark * 0.7) : this.sky === 'sun' ? 0.05 : 0;
    this.sunTint.setPosition(c.x, c.y).setSize(size, size).setDisplayOrigin(size / 2, size / 2).setFillStyle(this.time === 'dusk' ? 0xff8a4a : 0xffcf7a, warm * (1 - this.rain));
  }

  // Le pasa el momento a la ciudad: ventanas y vidrieras prendidas, piso mojado y largo de las sombras.
  updateCity(world) {
    const look = world.city.look;
    const { alpha, color } = this.veil;
    look.veil = [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, alpha];
    look.night = Math.min(1, Math.max(0, (this.dark - 0.12) * 1.5) + this.rain * 0.22);
    look.glow = Math.min(1, Math.max(0, (this.dark - 0.2) * 1.5));
    look.wet = this.rain;
    const low = this.time === 'dusk' ? 0.75 : this.sky === 'sun' ? 0.3 : 0.2;
    look.sun = [this.morning * (this.time === 'dusk' ? 0.62 : 0.26), low];
    const clear = this.sky === 'sun' ? 1 : this.sky === 'cloud' ? 0.5 : 0.3;
    look.shadow = 0.27 * clear * (1 - this.dark);
    this.scene.life.wet = this.rain;
  }

  // Faros del colectivo y de los autos, luz trasera y faroles de la vereda cuando oscurece.
  updateLights(bus, traffic) {
    const on = this.dark > 0.3 || this.rain > 0.6;
    const k = Math.min(1, (this.dark - 0.2) * 1.6 + this.rain * 0.4);
    // las luces van pegadas a la carrocería: se giran con ella alrededor de su centro
    // flip: los que vienen de frente
    const place = (img, sprite, dx, dy, flip = false) => {
      const r = sprite.rotation + (flip ? Math.PI : 0);
      const c = Math.cos(r);
      const n = Math.sin(r);
      return img.setPosition(sprite.x + dx * c - dy * n, sprite.y + dx * n + dy * c).setRotation(r);
    };
    // luces traseras: de noche van siempre prendidas (por reglamento) y al frenar se intensifican
    // de día solo se ven al frenar, para adivinar lo que hace el de adelante
    const tail = (img, sprite, dx, dy, braking, size, flip = false) => {
      place(img, sprite, dx, dy, flip).setVisible(on || braking)
        .setAlpha(on ? Math.min(1, (braking ? 1 : 0.6) * k + (braking ? 0.15 : 0)) : 0.8)
        .setScale((braking ? 0.8 : 0.5) * size);
    };
    const busBraking = (bus.braking && bus.speed > 1) || bus.speed < -0.5;
    this.beams.forEach((b) => place(b.img, bus.sprite, b.dx, -bus.halfL + 2).setVisible(on).setAlpha(k));
    this.tails.forEach((t) => tail(t.img, bus.sprite, t.dx, bus.halfL - 1, busBraking, 1));
    // autos: faros adelante y luces traseras atrás mientras están cerca
    const seen = new Set();
    traffic.cars.concat(this.scene.sideTraffic.cars).forEach((car) => {
      const braking = car.braking || car.speed < 4;
      if (Math.abs(car.y - bus.y) > 700 || (!on && !braking)) return;
      const flip = car.dir === 1;
      seen.add(car);
      let lights = this.carBeams.get(car);
      if (!lights) {
        lights = {
          beam: this.scene.add.image(0, 0, 'beam').setOrigin(0.5, 1).setDepth(8.6).setBlendMode(Phaser.BlendModes.ADD).setScale(0.75),
          tails: [-1, 1].map((side) => ({ side, img: this.makeTail() }))
        };
        this.carBeams.set(car, lights);
      }
      const half = car.h / 2;
      place(lights.beam, car.sprite, 0, -half + 1, flip).setVisible(on).setAlpha(k * 0.8 * car.sprite.alpha);
      lights.tails.forEach((t) => tail(t.img, car.sprite, t.side * (car.w / 2 - 3), half - 1, braking, 0.7, flip));
    });
    this.carBeams.forEach((lights, car) => {
      if (!seen.has(car)) {
        lights.beam.destroy();
        lights.tails.forEach((t) => t.img.destroy());
        this.carBeams.delete(car);
      }
    });
  }

  // Gotas que pican en el asfalto alrededor del colectivo.
  updateSplashes(dt, bus) {
    const w = tuning.world;
    const n = this.rain * 40 * dt;
    for (let i = 0; i < Math.floor(n) + (this.rng.chance(n % 1) ? 1 : 0); i++) {
      const img = this.splashes.find((s) => !s.visible) || this.scene.add.image(0, 0, 'splash').setDepth(4.5);
      if (!this.splashes.includes(img)) this.splashes.push(img);
      img.setVisible(true).setPosition(this.rng.range(w.roadLeft - 70, w.roadRight + 26), bus.y - this.rng.range(-160, 520)).setScale(0.3).setAlpha(0.8);
      img.life = 0.45;
    }
    this.splashes.forEach((img) => {
      if (!img.visible) return;
      img.life -= dt;
      img.setScale(0.3 + (0.45 - img.life) * 2.4).setAlpha(Math.max(0, img.life / 0.45) * 0.8);
      if (img.life <= 0) img.setVisible(false);
    });
  }

  destroy() {
    this.carBeams.forEach((l) => { l.beam.destroy(); l.tails.forEach((t) => t.img.destroy()); });
    this.carBeams.clear();
  }
}
