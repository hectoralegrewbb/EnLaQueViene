import { tuning } from '../data/tuning.js';
import { createLook, walkerKey } from '../art/passengerMaker.js';

// Peatones que cruzan la avenida: por la senda cuando el semáforo corta, y muy de vez en cuando
// alguno que cruza por la mitad de la cuadra. Son obstáculos para el colectivo y para los autos.
const jayRate = 1 / 420;
const pedW = 6;

export class Pedestrians {
  constructor(scene, world, life, rng) {
    this.scene = scene;
    this.world = world;
    this.life = life;
    this.rng = rng;
    this.peds = [];
    this.lastLight = new Map();
    this.jayCooldown = rng.range(35, 70);
    this.warnedRed = false;
  }

  update(dt, bus) {
    const events = { hit: null, nearMiss: null, redRun: false, redAhead: false, barrier: null };
    if (!this.life) return events;
    this.spawnAtLights(bus);
    this.spawnJaywalker(dt, bus);
    const w = tuning.world;
    const front = bus.y - bus.halfL;
    this.peds = this.peds.filter((p) => {
      this.walk(p, dt, bus, front);
      if (!p.dodging) {
        const touching = Math.abs(p.x - bus.x) < bus.halfW + 1 && p.y > bus.y - bus.halfL && p.y < bus.y + bus.halfL;
        // de frente es culpa del chofer; si el peatón se lleva puesto el costado, solo se asusta
        const byFront = p.y < front + 16;
        if (touching && Math.abs(bus.speed) > 4) {
          if (byFront && bus.speed > 25) events.hit = p;
          this.dodge(p, bus);
        } else if (!p.scared && !p.done && bus.speed > 60 && Math.abs(p.x - bus.x) < bus.halfW - 2 && front - p.y > 0 && front - p.y < 16) {
          events.nearMiss = p;
          this.dodge(p, bus);
        }
      }
      const off = p.x < this.edge(p.y) - 14 || p.x > w.roadRight + 14;
      const gone = (p.done && off) || p.y > bus.y + 500 || p.y < bus.y - 1400;
      if (gone) p.img.destroy();
      return !gone;
    });
    this.checkRed(dt, bus, front, events);
    return events;
  }

  edge(y) {
    return this.world.leftEdgeAt(y);
  }

  // ---------- por la senda, con el semáforo ----------

  spawnAtLights(bus) {
    for (const l of this.life.lights) {
      const prev = this.lastLight.get(l);
      this.lastLight.set(l, l.state);
      if (l.rail || l.state !== 'r' || prev === 'r' || prev === undefined) continue;
      if (Math.abs(l.y - bus.y) > 900) continue;
      // cruzan por las sendas reales; a veces nadie, a veces un montón
      l.zebras.forEach((zy) => {
        const n = this.rng.weighted({ 0: 3, 1: 4, 2: 3, 3: 2, 4: 1 });
        for (let i = 0; i < Number(n); i++) {
          const fromLeft = this.rng.chance(0.5);
          this.add(fromLeft, zy + this.rng.range(-7, 7), this.rng.range(24, 34) * Math.min(1.6, (tuning.world.roadRight - this.edge(zy)) / 96), { delay: this.rng.range(0.6, 1.6) });
        }
      });
    }
  }

  // ---------- el que cruza por la mitad de la cuadra (muy de vez en cuando) ----------

  spawnJaywalker(dt, bus) {
    this.jayCooldown -= dt;
    if (this.jayCooldown > 0 || bus.speed < 40 || !this.rng.chance(jayRate * dt * 60)) return;
    const y = bus.y - this.rng.range(480, 640);
    const world = this.world;
    if (!world.zoneAt(y).crossings || world.segmentAt(y).metro || world.nearStop(y, 150)) return;
    const near = world.isNearCrossing(y, 70);
    if (world.isNearCrossing(y, 30)) return;
    this.jayCooldown = this.rng.range(90, 160);
    const style = this.rng.weighted({ phone: 3, runner: 2, between: 3, diagonal: near ? 3 : 0 });
    const fromLeft = style === 'between' ? false : this.rng.chance(0.4);
    const speed = style === 'runner' ? this.rng.range(42, 52) : style === 'phone' ? this.rng.range(10, 14) : this.rng.range(18, 24);
    this.add(fromLeft, y, speed, { jay: true, style, waitBus: true, vy: style === 'diagonal' ? this.rng.range(-14, -8) : 0 });
  }

  add(fromLeft, y, speed, opts = {}) {
    const w = tuning.world;
    const look = createLook(this.rng, 'walker', this.rng.weighted({ teen: 2, young: 4, adult: 4, old: 2 }));
    const x = fromLeft ? this.edge(y) - 8 : w.roadRight + 8;
    const dir = fromLeft ? 1 : -1;
    const img = this.scene.add.image(x, y, walkerKey(this.scene, look)).setDepth(3.4).setRotation(dir * Math.PI / 2);
    const p = {
      x, y, w: pedW, h: pedW, speed: 0, ped: true, img, dir, walk: speed * (look.wrinkles ? 0.75 : 1),
      delay: opts.delay || 0, jay: !!opts.jay, style: opts.style || 'zebra', waitBus: !!opts.waitBus, vy: opts.vy || 0,
      step: this.rng.range(0, 6), pause: opts.style === 'phone' ? this.rng.range(0.4, 1) : 0, paused: false,
      done: false, scared: false, dodging: false
    };
    this.peds.push(p);
    return p;
  }

  walk(p, dt, bus, front) {
    const w = tuning.world;
    if (p.delay > 0) { p.delay -= dt; return; }
    // el que cruza mal espera en el cordón a que el colectivo se acerque lo justo para poder frenar
    if (p.waitBus) {
      const dist = front - p.y;
      if (dist < 0) { p.done = true; p.waitBus = false; }
      else if (dist < bus.stoppingDistance() * 1.3 + 70) p.waitBus = false;
      else return;
    }
    let speed = p.walk;
    if (p.dodging) speed = 70;
    // si se puso verde antes de bajar a la calle, se queda en la vereda
    const left = this.edge(p.y);
    const curb = p.x < left - 2 || p.x > w.roadRight + 2;
    if (!p.jay && !p.done && !p.dodging && curb && !p.started && this.lightGreenAt(p.y)) { p.done = true; p.dir = -p.dir; }
    if (!curb) p.started = true;
    // con verde apuran el paso
    if (!p.jay && !p.dodging && this.lightGreenAt(p.y)) speed *= 1.7;
    // el del celular se frena en el medio a mirar la pantalla
    if (p.style === 'phone' && !p.paused && !p.dodging && Math.abs(p.x - (w.roadLeft + w.roadRight) / 2) < 10) {
      p.paused = true;
      p.pauseLeft = p.pause;
    }
    if (p.pauseLeft > 0) { p.pauseLeft -= dt; speed = 0; }
    // mira antes de pisar el carril siguiente: si viene un auto cerca, espera en la línea
    if (!p.dodging && speed > 0 && !this.laneClear(p)) speed = 0;
    p.x += p.dir * speed * dt;
    p.y += p.vy * dt * (speed > 0 ? 1 : 0);
    if ((p.dir > 0 && p.x > w.roadRight + 8) || (p.dir < 0 && p.x < left - 8)) p.done = true;
    p.step += dt * speed * 0.6;
    p.img.setPosition(p.x, p.y).setScale(1 + Math.sin(p.step) * 0.05, 1 - Math.abs(Math.sin(p.step)) * 0.06);
  }

  // ¿Puede pisar el próximo carril? Mira los autos que vienen (el colectivo lo tiene que ver el chofer).
  laneClear(p) {
    const lanes = tuning.world.laneCenters;
    const nextX = p.x + p.dir * 7;
    // carriles del costado: espera a que frenen los autos
    const side = this.scene.sideTraffic;
    if (side && side.cars.some((c) => c.speed > 25 && Math.abs(c.x - nextX) < 15 && (p.y - c.y) * c.dir > -8 && (p.y - c.y) * c.dir < c.speed * 1.1)) return false;
    const lane = lanes.find((l) => Math.abs(l - nextX) < 16);
    if (lane === undefined || Math.abs(lane - p.x) < 15) return true;
    const cars = this.scene.traffic ? this.scene.traffic.cars : [];
    return !cars.some((c) => c.speed > 15 && Math.abs(c.x - lane) < 14 && c.y > p.y - 6 && (c.y - p.y - c.h / 2) / Math.max(20, c.speed) < 1.4);
  }

  // Se asusta y vuelve corriendo a la vereda más cercana.
  dodge(p, bus) {
    const w = tuning.world;
    p.scared = true;
    p.dodging = true;
    p.pauseLeft = 0;
    const mid = (w.roadLeft + w.roadRight) / 2;
    p.dir = p.x < bus.x ? -1 : p.x > bus.x ? 1 : (p.x < mid ? -1 : 1);
    p.vy = 0;
    p.img.setRotation(p.dir * Math.PI / 2);
    this.scene.tweens.add({ targets: p.img, scaleX: 1.35, scaleY: 1.35, yoyo: true, duration: 140 });
  }

  lightGreenAt(y) {
    const l = this.life.lights.find((li) => !li.rail && y < li.from + 50 && y > li.to - 50);
    return l ? l.state === 'g' : true;
  }

  // La bocina los apura a todos los que están en la calle cerca.
  scare(bus) {
    this.peds.forEach((p) => {
      if (Math.abs(p.y - bus.y) < 260 && !p.done && !p.waitBus) p.walk = Math.max(p.walk, 34);
    });
  }

  // Los que están pisando la calle: los autos y el colectivo los esquivan o frenan.
  onRoad() {
    const w = tuning.world;
    return this.peds.filter((p) => p.delay <= 0 && !p.waitBus && p.x > w.roadLeft - 4 && p.x < w.roadRight + 4);
  }

  // Dónde tiene que frenar el colectivo: delante de un peatón en su camino o de un semáforo en rojo.
  holdLine(bus) {
    const front = bus.y - bus.halfL;
    let best = null;
    for (const p of this.onRoad()) {
      const ahead = front - p.y;
      if (ahead < -4 || ahead > 280) continue;
      const soon = p.x + p.dir * p.walk * Math.min(3, ahead / Math.max(30, bus.speed) + 0.5);
      const inPath = Math.abs(p.x - bus.x) < bus.halfW + 8 || (Math.min(p.x, soon) < bus.x + bus.halfW && Math.max(p.x, soon) > bus.x - bus.halfW);
      if (!inPath) continue;
      const y = p.y + 14;
      if (best === null || y > best) best = y;
    }
    const red = this.redLineAhead(bus);
    if (red !== null && (best === null || red > best)) best = red;
    return best;
  }

  // Semáforo fuera de la onda verde en rojo adelante (o amarillo si todavía se puede frenar).
  redLineAhead(bus) {
    const front = bus.y - bus.halfL;
    let best = null;
    for (const l of this.life.lights) {
      if (l.state === 'g') continue;
      const lineY = l.lineY;
      const dist = front - lineY;
      if (dist < -2 || dist > 320) continue;
      // amarillo, o rojo que cambió cuando ya no se podía frenar: se pasa
      if (!l.rail && (l.state === 'y' || !l.canStop) && bus.stoppingDistance() > dist - 4) continue;
      if (best === null || lineY > best) best = lineY;
    }
    return best;
  }

  checkRed(dt, bus, front, events) {
    for (const l of this.life.lights) {
      // se cuenta cuando la trompa ya entró a la senda, no por pasarse un poquito de la línea
      const lineY = l.lineY - 13;
      l.redFor = l.state === 'r' ? (l.redFor || 0) + dt : 0;
      if (l.state === 'r' && l.redFor <= dt) l.canStop = front - lineY > bus.stoppingDistance() + 6;
      const was = l.busBefore;
      l.busBefore = front > lineY;
      // cuenta como rojo solo si cuando cambió todavía se podía frenar (entrar en amarillo vale)
      if (was && !l.busBefore && l.state === 'r' && l.canStop) { if (l.rail) events.barrier = l; else events.redRun = true; }
      if (!this.warnedRed && !l.rail && l.state === 'r' && front - lineY > 0 && front - lineY < 300) {
        this.warnedRed = true;
        events.redAhead = true;
      }
    }
  }

  destroy() {
    this.peds.forEach((p) => p.img.destroy());
    this.peds = [];
  }
}
