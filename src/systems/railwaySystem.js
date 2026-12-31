import { gameBus } from '../core/gameBus.js';
import { sfx } from '../audio/sfx.js';

// Pasos a nivel reales: suena la campana, bajan las barreras y pasa el tren por su vía de verdad.
const closing = 1.5;

export class RailwaySystem {
  constructor(scene, world, rng) {
    this.scene = scene;
    this.world = world;
    this.rng = rng;
    // cada cruce puede tocar cerrado o abierto; se decide al armar el tramo
    this.list = world.railways.map((r) => ({ ...r, rail: true, state: 'g', wave: true, zebras: [], farY: r.to - 6, will: rng.chance(0.6), phase: 'open', t: 0, cars: [] }));
    this.t = 0;
  }

  update(dt, bus) {
    this.t += dt;
    this.list.forEach((r) => {
      const ahead = bus.y - r.lineY;
      if (r.phase === 'open' && r.will && ahead > 60 && ahead < 520) this.close(r);
      if (r.phase === 'open') return;
      r.t += dt;
      const down = Math.min(1, r.t / closing);
      const up = r.phase === 'opening' ? Math.min(1, r.t2 / closing) : 0;
      const k = down - up;
      r.arms.forEach((arm) => arm.setScale(0.12 + k * 0.88, 1).setAlpha(0.35 + k * 0.65));
      const blink = Math.floor(this.t * 4) % 2;
      r.lights.forEach((l) => l.setTexture(`railSignal${up >= 1 ? 0 : 1 + blink}`));
      if (Math.floor(this.t * 2.4) !== Math.floor((this.t - dt) * 2.4) && Math.abs(ahead) < 620 && up === 0) sfx.railBell();
      if (r.phase === 'closed') this.runTrain(r, dt);
      if (r.phase === 'opening') {
        r.t2 += dt;
        r.state = r.t2 > 0.6 ? 'g' : 'r';
        if (r.t2 > closing) { r.phase = 'open'; r.will = false; r.lights.forEach((l) => l.setTexture('railSignal0')); }
      }
    });
  }

  close(r) {
    r.phase = 'closed';
    r.t = 0;
    r.t2 = 0;
    r.state = 'r';
    r.canStop = true;
    const track = r.tracks[this.rng.int(0, r.tracks.length - 1)];
    const reverse = this.rng.chance(0.5);
    const pts = [];
    for (let i = 0; i < track.length; i += 2) pts.push({ x: track[i], y: track[i + 1] });
    if (reverse) pts.reverse();
    r.line = pts;
    r.len = pts.reduce((a, p, i) => (i ? a + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);
    const n = this.rng.int(4, 6);
    const tone = this.rng.pick(['trainA', 'trainB']);
    r.cars = Array.from({ length: n }, (_, i) => {
      const img = this.scene.add.image(0, 0, i === 0 ? `${tone}Head` : tone).setDepth(7.1).setVisible(false);
      img.__fixed = true;
      return { img, d: -i * 158 - 260 };
    });
    r.passed = false;
    gameBus.emit('toast', { text: 'Barrera baja: viene el tren', tone: 'warn' });
    gameBus.emit('chatter', { topic: 'barrera' });
  }

  runTrain(r, dt) {
    if (r.t < closing + 0.6) return;
    let done = true;
    r.cars.forEach((c) => {
      c.d += 330 * dt;
      const p = pointOn(r.line, c.d);
      c.img.setVisible(!!p);
      if (p) c.img.setPosition(p.x, p.y).setRotation(p.h);
      if (c.d < r.len + 90) done = false;
    });
    if (!done) return;
    r.cars.forEach((c) => c.img.destroy());
    r.cars = [];
    r.phase = 'opening';
    r.t2 = 0;
  }
}

function pointOn(pts, d) {
  if (d < 0) return null;
  let left = d;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    const len = Math.hypot(dx, dy);
    if (left <= len) return { x: pts[i - 1].x + (dx * left) / len, y: pts[i - 1].y + (dy * left) / len, h: Math.atan2(dx, -dy) };
    left -= len;
  }
  return null;
}
