import { tuning } from '../data/tuning.js';
import { createLook, walkerKey } from '../art/passengerMaker.js';

// Vida de la calle: humo de los escapes, semáforos con onda verde, sombras de nubes,
// palomas que vuelan cuando pasa el colectivo, gente caminando y árboles que se mecen.
// Todo es decorado: lo único que toca el juego es que los autos frenan en rojo.
const cycle = { green: 7, yellow: 2, red: 5 };
const period = cycle.green + cycle.yellow + cycle.red;
const greenWave = 480;

export class StreetLife {
  constructor(scene, world, rng) {
    this.scene = scene;
    this.world = world;
    this.rng = rng;
    this.t = 0;
    this.puffs = [];
    this.pool = [];
    // Algunos semáforos van en onda verde con el colectivo; los otros cortan y dejan cruzar a la gente.
    const waveChance = rng.range(0.45, 0.75);
    this.lights = (world.trafficLights || []).map((l) => ({ ...l, phase: rng.range(0, period), state: '', wave: rng.chance(waveChance) }));
    this.trees = (world.trees || []).map((obj) => ({ obj, base: obj.rotation, phase: rng.range(0, 6.28) }));
    this.birds = [];
    this.walkers = [];
    this.clouds = [0, 1, 2].map(() => scene.add.image(0, 0, 'cloudShadow').setDepth(13).setScale(rng.range(2.6, 3.6)).setAlpha(0.4));
    this.cloudsPlaced = false;
    this.carPuff = new Map();
    world.lights = this;
  }

  update(dt, bus, traffic) {
    this.t += dt;
    this.updateLights(bus);
    this.emitExhaust(dt, bus, traffic);
    this.updatePuffs(dt);
    this.updateClouds(dt, bus);
    this.updateBirds(dt, bus);
    this.updateWalkers(dt, bus);
    this.swayTrees();
  }

  // Pedacitos de vidrio y plástico que saltan en un choque.
  debris(x, y, k) {
    const n = Math.round(6 + k * 8);
    for (let i = 0; i < n; i++) {
      const img = this.scene.add.rectangle(x + this.rng.range(-8, 8), y, this.rng.range(1, 2.4), this.rng.range(1, 2.4), this.rng.pick([0xcfe3f0, 0xe8604a, 0x2a2d3e, 0xfff1b8])).setDepth(7);
      const a = this.rng.range(0, Math.PI * 2);
      const d = this.rng.range(8, 26) * (0.6 + k * 0.5);
      this.scene.tweens.add({ targets: img, x: img.x + Math.cos(a) * d, y: img.y + Math.sin(a) * d - 6, angle: this.rng.range(-200, 200), alpha: 0, duration: this.rng.range(350, 700), ease: 'Quad.easeOut', onComplete: () => img.destroy() });
    }
  }

  // ---------- semáforos ----------

  updateLights(bus) {
    this.lights.forEach((l) => {
      const lineY = l.y + 27;
      const ahead = bus.y - lineY;
      let state;
      if (l.wave && ahead > 0 && ahead < greenWave) state = 'g';
      else {
        const k = (this.t + l.phase) % period;
        state = k < cycle.green ? 'g' : k < cycle.green + cycle.yellow ? 'y' : 'r';
      }
      if (state !== l.state) {
        l.state = state;
        l.imgs.forEach((img) => img.setTexture(`tl_${state}`));
      }
    });
  }

  // Línea de frenado del semáforo en rojo o amarillo más cercano adelante de un auto.
  stopLineAhead(frontY) {
    let best = null;
    for (const l of this.lights) {
      if (l.state === 'g') continue;
      const lineY = l.y + 27;
      if (lineY < frontY && frontY - lineY < 140 && (best === null || lineY > best)) best = lineY;
    }
    return best;
  }

  // ---------- humo de los escapes ----------

  emitExhaust(dt, bus, traffic) {
    // el colectivo larga más humo al acelerar, sobre todo arrancando
    const push = bus.throttleLevel || 0;
    const rate = 2.5 + push * 10 + (push > 0.3 && bus.speed < 60 ? 14 : 0);
    if (this.rng.chance(Math.min(1, rate * dt))) {
      const big = push > 0.3 && bus.speed < 60;
      this.puff(bus.x - 8, bus.y + bus.halfL + 1, big ? 1.3 : 0.9, push > 0.2 ? 0x8a90a0 : 0xb6bcc8);
    }
    traffic.cars.forEach((car) => {
      if (Math.abs(car.y - bus.y) > 500) return;
      const slow = car.speed < 70;
      if (this.rng.chance((slow ? 2.4 : 0.7) * dt)) this.puff(car.x - 4, car.y + car.h / 2 + 1, slow ? 0.7 : 0.5, 0xc4c9d4);
    });
  }

  puff(x, y, size, tint) {
    const img = this.pool.pop() || this.scene.add.image(0, 0, 'puff').setDepth(4.6);
    img.setVisible(true).setPosition(x, y).setTint(tint).setAlpha(0.6).setScale(size * 0.4);
    this.puffs.push({ img, life: 1.1 * size + 0.3, max: 1.1 * size + 0.3, size, vx: this.rng.range(-10, 6), vy: this.rng.range(14, 30) });
  }

  updatePuffs(dt) {
    this.puffs = this.puffs.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) {
        p.img.setVisible(false);
        this.pool.push(p.img);
        return false;
      }
      const k = 1 - p.life / p.max;
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt;
      p.vx *= 1 - dt * 1.5;
      p.vy *= 1 - dt * 1.5;
      p.img.setScale(p.size * (0.4 + k * 1.4)).setAlpha(0.6 * (1 - k));
      return true;
    });
  }

  // ---------- sombras de nubes ----------

  updateClouds(dt, bus) {
    const w = tuning.world.width;
    this.clouds.forEach((c, i) => {
      if (!this.cloudsPlaced || c.y > bus.y + 600) {
        c.setPosition(this.rng.range(-60, w + 60), bus.y - (this.cloudsPlaced ? this.rng.range(900, 1300) : 200 + i * 420));
      }
      c.x += 7 * dt;
      c.y -= 3 * dt;
    });
    this.cloudsPlaced = true;
  }

  // ---------- palomas ----------

  sidewalkX(right) {
    const w = tuning.world;
    return right ? this.rng.range(w.roadRight + 6, w.roadRight + 18) : this.rng.range(w.roadLeft - 18, w.roadLeft - 6);
  }

  // Una vereda de ciudad o barrio, lejos de cruces y paradas.
  goodSpot(y) {
    const world = this.world;
    return world.zoneAt(y).crossings && !world.isNearCrossing(y, 40) && !world.stopYs.some((sy) => Math.abs(sy - y) < 110);
  }

  updateBirds(dt, bus) {
    const flocksAhead = new Set(this.birds.filter((b) => b.y < bus.y - 150).map((b) => b.flock)).size;
    if (flocksAhead < 2 && this.rng.chance(dt * 0.8)) {
      const y = bus.y - this.rng.range(600, 950);
      if (this.goodSpot(y)) {
        const right = this.rng.chance(0.5);
        const x = this.sidewalkX(right);
        const flock = this.t;
        for (let k = 0; k < this.rng.int(3, 5); k++) {
          const img = this.scene.add.image(x + this.rng.range(-6, 6), y + this.rng.range(-10, 10), 'pigeon').setDepth(3)
            .setRotation(this.rng.range(-3, 3));
          this.birds.push({ img, x: img.x, y: img.y, flock, right, flying: false, t: 0, hop: this.rng.range(0, 3) });
        }
      }
    }
    this.birds = this.birds.filter((b) => {
      const dy = b.y - bus.y;
      if (!b.flying && dy > -110 && dy < 60 && Math.abs(b.x - bus.x) < 80) this.launch(b);
      if (b.flying) {
        b.t += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.img.setTexture(Math.floor(b.t * 14) % 2 ? 'pigeonFly1' : 'pigeonFly0');
        b.img.setScale(1 + Math.min(1, b.t) * 0.9).setAlpha(Math.max(0, 1 - Math.max(0, b.t - 0.9) * 1.6));
      } else {
        // picotean: saltito cada tanto
        b.hop -= dt;
        if (b.hop <= 0) {
          b.hop = this.rng.range(0.6, 2.4);
          b.x += this.rng.range(-1.5, 1.5);
          b.y += this.rng.range(-1.5, 1.5);
          b.img.setRotation(b.img.rotation + this.rng.range(-0.8, 0.8));
        }
      }
      b.img.setPosition(b.x, b.y);
      const gone = dy > 500 || (b.flying && b.t > 1.6);
      if (gone) b.img.destroy();
      return !gone;
    });
  }

  launch(b) {
    b.flying = true;
    b.t = 0;
    const out = b.right ? 1 : -1;
    b.vx = out * this.rng.range(35, 70);
    b.vy = this.rng.range(-70, 20);
    b.img.setRotation(Math.atan2(b.vx, -b.vy));
  }

  // La bocina espanta a las palomas cercanas.
  scare(bus, radius = 220) {
    this.birds.forEach((b) => {
      if (!b.flying && Math.abs(b.y - bus.y) < radius) this.launch(b);
    });
  }

  // ---------- gente caminando por la vereda ----------

  updateWalkers(dt, bus) {
    if (this.walkers.length < 7 && this.rng.chance(dt * 1.2)) {
      const y = bus.y - this.rng.range(500, 1000);
      if (this.goodSpot(y)) {
        const right = this.rng.chance(0.55);
        const dir = this.rng.chance(0.5) ? -1 : 1;
        const look = createLook(this.rng, 'walker', this.rng.weighted({ teen: 2, young: 4, adult: 4, old: 2 }));
        const img = this.scene.add.image(this.sidewalkX(right), y, walkerKey(this.scene, look)).setDepth(3)
          .setRotation(dir > 0 ? Math.PI : 0);
        this.walkers.push({ img, dir, speed: this.rng.range(12, 22), step: this.rng.range(0, 6) });
      }
    }
    this.walkers = this.walkers.filter((p) => {
      p.img.y += p.dir * p.speed * dt;
      p.step += dt * p.speed * 0.55;
      // vaivén de los pasos: los hombros se balancean
      p.img.setScale(1 + Math.sin(p.step) * 0.05, 1 - Math.abs(Math.sin(p.step)) * 0.06);
      const gone = p.img.y > bus.y + 450 || p.img.y < bus.y - 1400;
      if (gone) p.img.destroy();
      return !gone;
    });
  }

  // ---------- árboles ----------

  swayTrees() {
    const t = this.t;
    this.trees.forEach((tr) => {
      if (!tr.obj.visible) return;
      tr.obj.rotation = tr.base + Math.sin(t * 1.1 + tr.phase) * 0.05;
      tr.obj.setScale(1 + Math.sin(t * 0.8 + tr.phase) * 0.025);
    });
  }

  destroy() {
    this.world.lights = null;
  }
}
