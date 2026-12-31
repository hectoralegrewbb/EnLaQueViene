import { decodePoints } from '../world/meshBuilder.js';

// Autos que cruzan por la calle transversal mientras tenemos rojo. Andan por la calle real del mapa.
// Si el colectivo pasa en rojo, se los puede llevar puestos.
export class CrossTraffic {
  constructor(scene, world, life, rng) {
    this.scene = scene;
    this.world = world;
    this.life = life;
    this.rng = rng;
    this.cars = [];
    this.streets = new Map();
    this.last = new Map();
    this.roads = world.data.rd.filter((r) => r[1] === 1 || r[1] === 2).map((r) => ({ half: r[0], pts: decodePoints(r, 2) }));
  }

  // Calle que pasa por el cruce: la más cercana a su centro que no vaya en nuestra dirección.
  streetOf(l) {
    if (this.streets.has(l)) return this.streets.get(l);
    const c = this.world.path.pointAt(-l.y);
    let best = null;
    this.roads.forEach((r) => {
      for (let i = 0; i + 3 < r.pts.length; i += 2) {
        const dx = r.pts[i + 2] - r.pts[i];
        const dy = r.pts[i + 3] - r.pts[i + 1];
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const t = Math.max(0, Math.min(1, ((c.x - r.pts[i]) * dx + (c.y - r.pts[i + 1]) * dy) / (len * len)));
        const x = r.pts[i] + dx * t;
        const y = r.pts[i + 1] + dy * t;
        const d = Math.hypot(x - c.x, y - c.y);
        const along = Math.abs((dx * Math.sin(c.h) - dy * Math.cos(c.h)) / len);
        if (d < 46 && along < 0.72 && (!best || d < best.d)) best = { d, x, y, ux: dx / len, uy: dy / len, half: r.half };
      }
    });
    this.streets.set(l, best);
    return best;
  }

  update(dt, bus) {
    let hit = null;
    for (const l of this.life.lights) {
      const was = this.last.get(l);
      this.last.set(l, l.state);
      if (l.rail || l.state !== 'r' || was === 'r' || was === undefined || Math.abs(l.y - bus.y) > 780) continue;
      const st = this.streetOf(l);
      if (!st) continue;
      const n = this.rng.int(1, 3);
      const dir = this.rng.chance(0.5) ? 1 : -1;
      for (let i = 0; i < n; i++) this.spawn(st, dir, 250 + i * this.rng.range(52, 90) + this.rng.range(0, 60));
      if (st.half > 34 && this.rng.chance(0.6)) this.spawn(st, -dir, 270 + this.rng.range(0, 90));
    }
    const busAt = this.world.path.toWorld(bus.x, bus.y);
    this.calm = Math.max(0, (this.calm || 0) - dt);
    this.cars = this.cars.filter((c) => {
      // si el colectivo quedó en el medio del cruce, frenan; al que pasa en rojo a fondo no llegan a esquivarlo
      const dx = busAt.x - c.sprite.x;
      const dy = busAt.y - c.sprite.y;
      const ahead = dx * c.ux + dy * c.uy;
      const wait = bus.speed < 105 && ahead > 0 && ahead < 95 && Math.abs(dx * c.uy - dy * c.ux) < 48;
      c.now = Math.max(0, Math.min(c.v, (c.now ?? c.v) + (wait ? -420 : 130) * dt));
      c.t += (c.stopped > 0 ? 0 : c.now) * dt;
      c.stopped = Math.max(0, c.stopped - dt);
      const x = c.x0 + c.ux * c.t;
      const y = c.y0 + c.uy * c.t;
      c.sprite.setPosition(x, y).setAlpha(Math.min(1, (c.t + c.from) / 60 + 0.2, (c.from + 60 - c.t) / 60));
      c.shadow.setPosition(x + 2, y + 3).setAlpha(0.28 * c.sprite.alpha);
      if (!c.hit && !this.calm && Math.hypot(x - busAt.x, y - busAt.y) < 30 && bus.speed > 60) {
        c.hit = true;
        this.calm = 4;
        c.stopped = 1.6;
        c.sprite.setTint(0xffb0a0).setRotation(c.sprite.rotation + 0.35);
        hit = c;
      }
      const gone = c.t > c.from + 40;
      if (gone) { c.sprite.destroy(); c.shadow.destroy(); }
      return !gone;
    });
    return hit;
  }

  spawn(st, dir, from) {
    const fleet = this.scene.fleet;
    const tex = this.rng.pick(this.rng.chance(0.2) ? fleet.taxi : this.rng.chance(0.14) ? fleet.moto : fleet.car);
    const frame = this.scene.textures.getFrame(tex);
    const ux = st.ux * dir;
    const uy = st.uy * dir;
    const side = Math.min(16, st.half * 0.4);
    const rot = Math.atan2(ux, -uy);
    const shadow = this.scene.add.image(0, 0, 'carShadow').setDepth(4).setRotation(rot).setDisplaySize(frame.realWidth, frame.realHeight);
    const sprite = this.scene.add.image(0, 0, tex).setDepth(4.8).setRotation(rot);
    sprite.__fixed = true;
    shadow.__fixed = true;
    this.cars.push({ x0: st.x - uy * side, y0: st.y + ux * side, ux, uy, t: -from, from, v: this.rng.range(150, 195), stopped: 0, sprite, shadow, hit: false });
  }
}
