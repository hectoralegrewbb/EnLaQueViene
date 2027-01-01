import { tuning } from '../data/tuning.js';
import { decodePoints } from '../world/meshBuilder.js';

// Autos que salen de las calles transversales mientras tenemos rojo. Llegan por la calle real del mapa
// y en la esquina doblan hacia nuestra avenida: los de la derecha se suman a nuestra mano y los de la
// izquierda a la mano contraria (o a la nuestra si no hay). Así nadie sigue derecho hasta donde la calle
// del mapa se corta. Si el colectivo pasa en rojo, se los puede llevar puestos.
const margin = 18;
const merge = 34;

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
        if (d < 46 && along < 0.72 && (!best || d < best.d)) best = { d, x, y, ux: dx / len, uy: dy / len, half: r.half, s: -l.y };
      }
    });
    if (best) best.s = this.world.path.nearestS(best.x, best.y, -l.y).s;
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
      const ahead = dx * c.dirX + dy * c.dirY;
      const wait = bus.speed < 105 && ahead > 0 && ahead < 95 && Math.abs(dx * c.dirY - dy * c.dirX) < 48;
      const top = c.phase === 'turn' ? c.v * 0.55 : c.v;
      c.now = Math.max(0, Math.min(top, (c.now ?? c.v) + (wait ? -420 : 130) * dt));
      const step = (c.stopped > 0 ? 0 : c.now) * dt;
      c.stopped = Math.max(0, c.stopped - dt);
      const p = this.advance(c, step);
      c.sprite.setPosition(p.x, p.y).setRotation(p.rot).setAlpha(Math.min(1, (c.t + c.from) / 60 + 0.2));
      c.shadow.setPosition(p.x + 2, p.y + 3).setRotation(p.rot).setAlpha(0.28 * c.sprite.alpha);
      if (!c.hit && !this.calm && Math.hypot(p.x - busAt.x, p.y - busAt.y) < 30 && bus.speed > 60) {
        c.hit = true;
        this.calm = 4;
        c.stopped = 1.6;
        c.sprite.setTint(0xffb0a0);
        hit = c;
      }
      const done = c.phase === 'turn' && c.k >= 1;
      if (done) this.handOff(c);
      return !done;
    });
    return hit;
  }

  // Avanza por la calle y, al llegar al borde de la avenida, por la curva de la doblada.
  advance(c, step) {
    if (c.phase === 'in') {
      c.t += step;
      if (c.t >= c.tA) { c.phase = 'turn'; c.k = 0; }
      else return { x: c.x0 + c.ux * c.t, y: c.y0 + c.uy * c.t, rot: Math.atan2(c.ux, -c.uy) };
    }
    c.k = Math.min(1, c.k + step / c.arcLen);
    const k = c.k;
    const a = (1 - k) * (1 - k);
    const b = 2 * (1 - k) * k;
    const e = k * k;
    const tx = 2 * (1 - k) * (c.P.x - c.A.x) + 2 * k * (c.B.x - c.P.x);
    const ty = 2 * (1 - k) * (c.P.y - c.A.y) + 2 * k * (c.B.y - c.P.y);
    c.dirX = tx / (Math.hypot(tx, ty) || 1);
    c.dirY = ty / (Math.hypot(tx, ty) || 1);
    return { x: a * c.A.x + b * c.P.x + e * c.B.x, y: a * c.A.y + b * c.P.y + e * c.B.y, rot: Math.atan2(tx, -ty) };
  }

  // Terminada la doblada, el auto pasa a ser parte del tránsito de la avenida (mismo dibujo, mismo lugar).
  handOff(c) {
    const speed = Math.max(60, c.now || 0);
    if (c.join.side) this.scene.sideTraffic.adopt({ y: c.join.y, lane: c.join.lane, tex: c.tex, speed, cruise: c.v });
    else {
      const car = this.scene.traffic.addCar({ y: c.join.y, lane: c.join.x, key: c.key, tex: c.tex, speed: c.v });
      car.speed = speed;
    }
    c.sprite.destroy();
    c.shadow.destroy();
  }

  // Adónde dobla: de la derecha a nuestra mano (carril derecho); de la izquierda a la mano contraria
  // si la avenida tiene, y si no, a nuestro carril izquierdo.
  joinFor(st, fromRight) {
    const w = tuning.world;
    const seg = this.world.path.segmentAt(st.s);
    if (fromRight) return { side: false, x: w.laneCenters[2], forward: 1 };
    if (seg.kind === 1 && seg.lanes) return { side: true, lane: seg.lanes - 1, x: this.scene.sideTraffic.laneX(seg.lanes - 1), forward: -1 };
    if (seg.kind === 2 && seg.lanes) return { side: true, lane: seg.lanes - 1, x: this.scene.sideTraffic.laneX(seg.lanes - 1), forward: 1 };
    return { side: false, x: w.laneCenters[0], forward: 1 };
  }

  spawn(st, dir, from) {
    const w = tuning.world;
    const path = this.world.path;
    const fleet = this.scene.fleet;
    const key = this.rng.chance(0.2) ? 'taxi' : this.rng.chance(0.14) ? 'moto' : 'car';
    const tex = this.rng.pick(fleet[key]);
    const frame = this.scene.textures.getFrame(tex);
    const ux = st.ux * dir;
    const uy = st.uy * dir;
    const side = Math.min(16, st.half * 0.4);
    const x0 = st.x - uy * side;
    const y0 = st.y + ux * side;
    // marco de la avenida en el cruce: centro, costado (d) y hacia adelante (f)
    const o = path.pointAt(st.s);
    const ex = Math.cos(o.h);
    const ey = Math.sin(o.h);
    const fx = Math.sin(o.h);
    const fy = -Math.cos(o.h);
    const ue = ux * ex + uy * ey;
    if (Math.abs(ue) < 0.2) return;
    const d0 = (x0 - o.x) * ex + (y0 - o.y) * ey;
    const lineAt = (d) => (d - d0) / ue;
    const fromRight = d0 - from * ue > 0;
    const join = this.joinFor(st, fromRight);
    const centre = w.width / 2;
    const edge = fromRight ? w.roadRight + margin : path.leftEdgeAt(st.s) - margin;
    const tA = lineAt(edge - centre);
    const tP = lineAt(join.x - centre);
    if (tA <= -from || tP <= tA) return;
    const A = { x: x0 + ux * tA, y: y0 + uy * tA };
    const P = { x: x0 + ux * tP, y: y0 + uy * tP };
    const sP = st.s + (P.x - o.x) * fx + (P.y - o.y) * fy;
    const sB = sP + merge * join.forward;
    const B = path.toWorld(join.x, -sB);
    join.y = -sB;
    const arcLen = (Math.hypot(P.x - A.x, P.y - A.y) + Math.hypot(B.x - P.x, B.y - P.y)) * 0.85;
    const rot = Math.atan2(ux, -uy);
    const shadow = this.scene.add.image(0, 0, 'carShadow').setDepth(4).setRotation(rot).setDisplaySize(frame.realWidth, frame.realHeight);
    const sprite = this.scene.add.image(0, 0, tex).setDepth(4.8).setRotation(rot).setAlpha(0);
    sprite.__fixed = true;
    shadow.__fixed = true;
    this.cars.push({
      x0, y0, ux, uy, dirX: ux, dirY: uy, t: -from, from, tA, A, P, B, arcLen, join, key, tex,
      phase: 'in', k: 0, v: this.rng.range(150, 195), stopped: 0, sprite, shadow, hit: false
    });
  }
}
