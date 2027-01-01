// Choques con cuerpo: nada se superpone. Cuando dos cosas se tocan se separan por el lado
// más corto, se reparten el golpe según la velocidad y queda un impacto para el juego.

function rectOf(o, halfW, halfL) {
  return { l: o.x - halfW, r: o.x + halfW, t: o.y - halfL, b: o.y + halfL };
}

function penetration(a, b) {
  const px = Math.min(a.r - b.l, b.r - a.l);
  const py = Math.min(a.b - b.t, b.b - a.t);
  return px > 0 && py > 0 ? { px, py } : null;
}

// Colectivo contra autos andando y estacionados. onImpact(car, strength, theirs) por cada golpe;
// theirs: el golpe lo dio el otro (de atrás, o tirándose encima de costado).
export function resolveBus(bus, obstacles, onImpact) {
  const bw = bus.halfW - 1.5;
  const bl = bus.halfL - 1.5;
  for (const c of obstacles) {
    if (c.ped || Math.abs(c.y - bus.y) > 80 || Math.abs(c.x - bus.x) > 40) continue;
    const pen = penetration(rectOf(bus, bw, bl), rectOf(c, c.w / 2 - 0.5, c.h / 2 - 0.5));
    if (!pen) continue;
    const heavy = c.parked;
    let strength;
    let theirs;
    if (pen.py <= pen.px) {
      const ahead = c.y < bus.y;
      theirs = !ahead;
      const sign = ahead ? 1 : -1;
      const busShare = heavy ? 1 : 0.65;
      bus.y += sign * pen.py * busShare;
      if (!heavy) c.y -= sign * pen.py * (1 - busShare);
      if (ahead) {
        strength = Math.max(0, bus.speed - c.speed);
        if (heavy) bus.speed = -Math.min(25, bus.speed * 0.15);
        else {
          const v = bus.speed;
          c.speed = Math.max(c.speed, v * 0.75);
          bus.speed = Math.max(0, Math.min(v, c.speed) - strength * 0.35);
        }
      } else {
        strength = Math.max(0, (c.speed || 0) - bus.speed);
        if (!heavy) c.speed = Math.min(c.speed, Math.max(0, bus.speed * 0.5));
        bus.speed += strength * 0.2;
      }
    } else {
      const dir = Math.sign(c.x - bus.x) || 1;
      theirs = !heavy && Math.abs(c.vx || 0) > Math.abs(bus.lateral || 0) + 4;
      strength = Math.abs((bus.lateral || 0) - (c.vx || 0)) + Math.abs(bus.speed - (c.speed || 0)) * 0.25;
      if (heavy) bus.x -= dir * pen.px;
      else {
        bus.x -= dir * pen.px * 0.4;
        c.x += dir * pen.px * 0.6;
        c.vx = dir * Math.max(30, Math.abs(c.vx || 0));
        c.spin = (c.spin || 0) + dir * 0.25;
      }
      bus.lateral = -dir * Math.min(40, Math.abs(bus.lateral || 0) * 0.5 + 10);
      bus.speed *= 0.96;
    }
    onImpact(c, strength, theirs);
  }
}

// Autos entre sí: si quedaron encimados (cambios de carril, empujones), se separan.
export function separateCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i];
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j];
      if (Math.abs(a.y - b.y) > 74 || Math.abs(a.x - b.x) > 26) continue;
      const pen = penetration(rectOf(a, a.w / 2 - 0.5, a.h / 2 - 0.5), rectOf(b, b.w / 2 - 0.5, b.h / 2 - 0.5));
      if (!pen) continue;
      if (pen.py <= pen.px) {
        // el de atrás retrocede y copia la velocidad del de adelante
        const [front, back] = a.y < b.y ? [a, b] : [b, a];
        if (back.parked) { front.y -= pen.py; front.speed = Math.min(front.speed, back.speed || 0); continue; }
        back.y += pen.py;
        back.speed = Math.min(back.speed, front.speed || 0);
      } else {
        // el que se estaba cambiando de carril vuelve al suyo
        const [mover, still] = Math.abs(a.targetX - a.x) > Math.abs((b.targetX ?? b.x) - b.x) ? [a, b] : [b, a];
        if (mover.parked) continue;
        const dir = Math.sign(mover.x - still.x) || 1;
        mover.x += dir * pen.px;
        mover.targetX = mover.fromX ?? mover.x;
        mover.vx = dir * 10;
      }
    }
  }
}
